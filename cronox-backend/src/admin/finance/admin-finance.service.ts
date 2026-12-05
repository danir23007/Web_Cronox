import { attachAfterSales } from '../register/after-sale-finance';
import { applyOrderHistoricalCosts } from './order-historical-cost';
import { countsInStatistics } from '../../common/statistics-eligibility';
import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { FinanceQuery } from './admin-finance.controller';
import { calculateFinance, FinanceEvent, FinanceOrder, financePaymentDate, madridDate, sortProducts, validateRange } from './financial-calculations';
import { calculatePoints } from '../points/point-calculations';
import { mergePartialAmounts } from '../points/point-partial-cost';
import { pointLedger, pointOrderIds } from '../points/point-report';
import { archiveUtcDate } from './historical-cost';
import { financePeriodCandidates } from './finance-period-candidates';
import { addOrderPayments, addPointPayments, emptyPayments, orderPaymentCategories } from './payment-breakdown';

@Injectable()
export class AdminFinanceService {
  constructor(private readonly prisma: PrismaService) {}

  async getReport(query: FinanceQuery) {
    validateRange(query.from, query.to);
    if (query.pointId && ['web', 'manual'].includes(query.source)) throw new BadRequestException('Selecciona el origen Puntos de venta para filtrar un punto.');
    // Independent archives survive operational deletes. Keyset batches bound raw
    // memory; only period buckets and product aggregates are retained in memory.
    const { result, currencies, points, externalTotals, salesCount, registerPayments } = await this.prisma.$transaction(async tx => {
      const result = calculateFinance([], [], query.from, query.to, query.aggregation);
      const products = new Map<number, typeof result.products[number]>();
      const warnings = new Set<string>();
      const merge = (target: typeof result.totals, value: typeof result.totals) => {
        mergePartialAmounts(target,value);
        for (const field of ['revenueCents', 'costCents', 'profitCents'] as const) {
          target[field] = target[field] === null || value[field] === null ? null : target[field]! + value[field]!;
        }
        target.unitsSold += value.unitsSold; target.unitsReturned += value.unitsReturned;
        if (Object.values(target).some(v => typeof v === 'number' && !Number.isSafeInteger(v))) throw new Error('El total supera la precisión admitida.');
      };
      let cursor = 0;
      const linkedOrders=await pointOrderIds(tx);
      const periodCandidates=await financePeriodCandidates(tx,query.from,query.to);
      let salesCount = 0;
      const registerPayments = emptyPayments();
      while (query.source !== 'points' && !query.pointId) {
        const batch = await tx.financeArchive.findMany({
          where: { currency: query.currency, orderId: { gt: cursor }, ...periodCandidates },
          orderBy: { orderId: 'asc' }, take: 200,
        });
        if (!batch.length) break;
        cursor = batch[batch.length - 1].orderId;
        const eventRows = await tx.financeEventArchive.findMany({ where: { paymentIntentId: { in: batch.flatMap(row => row.providerRef ? [row.providerRef] : []) } } });
        const stockRows = await tx.financeStockArchive.findMany({ where: { orderId: { in: batch.map(row => row.orderId) } } });
        const orders = batch.map(row => {
          const order = row.snapshot as unknown as FinanceOrder;
          for (const field of ['paidAt', 'purchasedAt', 'createdAt', 'voidedAt'] as const) if (order[field]) order[field] = archiveUtcDate(order[field]!);
          order.stockMovements = stockRows.filter(stock => stock.orderId === row.orderId).map(stock => {
            const value = stock.snapshot as unknown as FinanceOrder['stockMovements'][number];
            return { ...value, createdAt: archiveUtcDate(value.createdAt) };
          });
          return order;
        }).filter(order=>!linkedOrders.has(order.id)).filter(countsInStatistics).filter(order => !query.source || query.source === 'all' || (query.source === 'manual' ? order.source === 'IN_PERSON_ADMIN' : order.source === 'ONLINE'));
        const events = eventRows.map(row => ({ ...(row.snapshot as unknown as FinanceEvent), occurredAt: row.occurredAt }));
        const valuedOrders = await Promise.all(orders.map(order => applyOrderHistoricalCosts(tx, order)));
        const afterSales = await attachAfterSales(tx,valuedOrders,events);
        const categories = await orderPaymentCategories(tx, afterSales.orders);
        addOrderPayments(registerPayments, afterSales.orders, afterSales.events, categories, query.from, query.to);
        salesCount += afterSales.orders.filter(order => {
          const date = financePaymentDate(order, afterSales.events);
          return date && madridDate(date) >= query.from && madridDate(date) <= query.to;
        }).length;
        const partial = calculateFinance(afterSales.orders, afterSales.events, query.from, query.to, query.aggregation);
        merge(result.totals, partial.totals);
        partial.buckets.forEach((bucket, i) => merge(result.buckets[i], bucket));
        for (const product of partial.products) {
          if (products.has(product.productId)) merge(products.get(product.productId)!, product);
          else products.set(product.productId, product);
        }
        partial.warnings.forEach(warning => warnings.add(warning));
        result.recentOrders = [...result.recentOrders, ...partial.recentOrders].sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime() || b.id - a.id).slice(0, 5);
      }
      const entries = query.currency === 'EUR' && (!query.source || ['all', 'points'].includes(query.source)) ? await pointLedger(tx,query.from,query.to,query.pointId) : [];
      const external = calculatePoints(entries, query.from, query.to, query.aggregation);
      if(entries.length){
        merge(result.totals, external.totals); external.buckets.forEach((bucket, i) => merge(result.buckets[i], bucket));
        for (const product of external.products) {
          if (products.has(product.productId)) merge(products.get(product.productId)!, product); else products.set(product.productId, product);
        }
      }
      salesCount += external.totals.salesCount;
      addPointPayments(registerPayments, entries, query.from, query.to);
      result.products = [...products.values()]; result.warnings = [...warnings];
      const points = await tx.salePoint.findMany({ select: { id: true, name: true, archived: true }, orderBy: { name: 'asc' } });
      const currencies = await tx.financeArchive.findMany({ distinct: ['currency'], select: { currency: true } });
      const classifiedCount = registerPayments.reduce((n,row) => n + row.salesCount,0);
      const classifiedRevenue = registerPayments.some(row => row.totalCents === null) ? null : registerPayments.reduce((n,row) => n + row.totalCents!,0);
      if (classifiedCount !== salesCount || classifiedRevenue !== result.totals.revenueCents)
        throw new Error('PAYMENT_BREAKDOWN_RECONCILIATION_FAILED');
      return { result, currencies, points, externalTotals: external.totals, salesCount, registerPayments };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead, timeout: 60000 });
    const search = query.search.trim().toLocaleLowerCase('es');
    const filtered = result.products.filter(product => !search || product.name.toLocaleLowerCase('es').includes(search) || String(product.productId) === search);
    const sorted = sortProducts(filtered, query.sort, query.direction);
    const pageSize = 25;
    const page = Math.min(query.page, Math.max(1, Math.ceil(sorted.length / pageSize)));
    return {
      ...result, registerPayments, paymentBasis: 'PRODUCT_REVENUE_NET_EXCLUDING_SHIPPING', paymentReconciliation: { salesCount, revenueCents: result.totals.revenueCents, salesCountDifference: 0, revenueDifferenceCents: result.totals.revenueCents === null ? null : 0 }, products: sorted.slice((page - 1) * pageSize, page * pageSize),
      points, source: query.source ?? 'all', pointId: query.pointId ?? null, salesCount, externalTotals,
      topProducts: sortProducts(result.products.filter(product => product.revenueCents !== null && product.revenueCents > 0), 'revenue', 'desc').slice(0, 5),
      pagination: { page, pageSize, total: sorted.length, pages: Math.max(1, Math.ceil(sorted.length / pageSize)) },
      range: { from: query.from, to: query.to, aggregation: query.aggregation, timeZone: 'Europe/Madrid' },
      currency: query.currency, currencies: [...new Set(['EUR', query.currency, ...currencies.map(row => row.currency)])].sort(),
      basis: 'Facturación de productos después de descuentos, IVA incluido y envío excluido. Beneficio neto = facturación − coste histórico de los productos. En puntos de venta también descuenta las comisiones y los gastos fijos registrados en su fecha, incluso sin ventas. No descuenta otros gastos no registrados. Ventas por fecha de cobro; reembolsos por fecha del evento; costes devueltos por fecha de reposición registrada. Unidades vendidas brutas; devoluciones por separado.',
    };
  }
}
