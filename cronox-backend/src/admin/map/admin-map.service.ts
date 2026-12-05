import { applyOrderHistoricalCosts } from '../finance/order-historical-cost';
import { countsInStatistics } from '../../common/statistics-eligibility';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  calculateFinance,
  FinanceEvent,
  FinanceOrder,
  validateRange,
} from '../finance/financial-calculations';
import type { MapQuery } from './admin-map.controller';
import { archiveUtcDate } from '../finance/historical-cost';
import { PROVINCES, REGIONS } from './spain-geography';
import { pointLedger, pointOrderIds } from '../points/point-report';
import { pointLocation } from '../points/point-geography';
import { calculatePoints } from '../points/point-calculations';
import { mergePartialAmounts } from '../points/point-partial-cost';
import { attachAfterSales } from '../register/after-sale-finance';
import { manualTerritory, resolveOrderTerritory } from './order-territory';
import { financePeriodCandidates } from '../finance/finance-period-candidates';
import { territoryOnlyWrite } from './territory-only-write';

export type MapAmounts = {
  orders: number;
  units: number;
  revenueCents: number | null;
  profitCents: number | null;
  costCents?: number | null;
  knownCostCents?:number;
  knownProfitCents?:number;
  knownCostUnits?:number;
  pendingCostUnits?:number;
};
const empty = (): MapAmounts => ({ orders: 0, units: 0, revenueCents: 0, profitCents:0, costCents:0 });
export function addAmounts(target: MapAmounts, amount: MapAmounts) {
  mergePartialAmounts(target,amount);
  target.orders += amount.orders;
  target.units += amount.units;
  target.revenueCents =
    target.revenueCents === null || amount.revenueCents === null
      ? null
      : target.revenueCents + amount.revenueCents;
  target.profitCents=target.profitCents===null||amount.profitCents===null?null:target.profitCents+amount.profitCents;
  target.costCents=target.costCents===null||amount.costCents===null?null:(target.costCents ?? 0)+(amount.costCents ?? 0);
  if (
    [target.orders, target.units, target.revenueCents,target.profitCents,target.costCents].some(
      (v) => v !== null && !Number.isSafeInteger(v),
    )
  )
    throw new Error('El total supera la precisión admitida.');
}

export function mapOrderAmounts(order: FinanceOrder, events: FinanceEvent[], from: string, to: string) {
  if (!countsInStatistics(order)) return { excluded: 'outside' as const };
  const calculated=calculateFinance([order],events,from,to,'months',false),financial=calculated.totals;
  const success=events.filter(e=>e.paymentIntentId===order.providerRef&&e.type==='payment_intent.succeeded').sort((a,b)=>+a.occurredAt-+b.occurredAt||a.id.localeCompare(b.id))[0];
  const paidAt=order.source==='IN_PERSON_ADMIN'?order.purchasedAt??order.createdAt:order.paidAt??success?.occurredAt??order.purchasedAt??order.createdAt;
  const amount={orders:calculated.recentOrders.some(o=>o.id===order.id)?1:0,units:financial.unitsSold-financial.unitsReturned,revenueCents:financial.revenueCents,profitCents:financial.profitCents,costCents:financial.costCents};
  if(Object.values(amount).every(v=>v===0))return {excluded:'outside' as const};
  return {paidAt,amount,grossUnits:financial.unitsSold,returnedUnits:financial.unitsReturned,warnings:calculated.warnings};
}

@Injectable()
export class AdminMapService {
  constructor(private readonly prisma: PrismaService) {}

  async correctTerritory(orderId: number, input: { revision:number;group:string;provinceId?:string }, actorId:number) {
    const territory = manualTerritory(input.group,input.provinceId);
    return this.prisma.$transaction(tx => territoryOnlyWrite(tx,[orderId],async()=>{
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(73421,${orderId}::int)`;
      const archive = await tx.financeArchive.findUnique({where:{orderId}});
      if (!archive) throw new NotFoundException('Venta no encontrada en el histórico.');
      if (archive.revision !== input.revision) throw new ConflictException('La venta cambió. Recarga antes de corregir.');
      const snapshot=archive.snapshot as Record<string,any>;
      if (snapshot.source !== 'ONLINE') throw new BadRequestException('Las ventas físicas se asignan por el punto de venta.');
      const next={...snapshot,shippingTerritory:territory};
      await tx.financeArchive.update({where:{orderId},data:{snapshot:next,revision:{increment:1}}});
      await tx.financeArchiveRevision.create({data:{orderId,revision:archive.revision+1,snapshot:next}});
      await tx.auditLog.create({data:{actorId,action:'ORDER_TERRITORY_CORRECTED',metadata:{orderId,before:snapshot.shippingTerritory??null,after:territory}}});
      return {orderId,revision:archive.revision+1,territory};
    }),{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:15000});
  }

  async getReport(query: MapQuery) {
    validateRange(query.from, query.to);
    const division = query.division ?? 'provinces';
    if (
      query.region &&
      /^\d+$/.test(query.region) &&
      !(division === 'provinces' ? PROVINCES : REGIONS).some(
        (r) => r.id === query.region,
      )
    )
      throw new BadRequestException(
        'El territorio no pertenece a la división seleccionada.',
      );
    const pageSize = 25;
    return this.prisma.$transaction(
      async (tx) => {
        const regions = REGIONS.map((r) => ({
          ...r,
          ...empty(),
          unassignedProvince: empty(),
          provinces: PROVINCES.filter((p) => p.regionId === r.id).map((p) => ({
            id: p.id,
            name: p.name,
            ...empty(),
          })),
        }));
        const groups = [
          {
            id: 'unknownSpain',
            name: 'Sin asignar · España',
            ...empty(),
          },
          { id: 'foreign', name: 'Fuera de España', ...empty() },
          {
            id: 'unresolved',
            name: 'Sin asignar · País sin identificar o contradictorio',
            ...empty(),
          },
        ];
        const identified = empty(),
          total = empty();
        const financePeriod = {
          revenueCents: 0 as number | null,
          profitCents:0 as number|null,
          unitsSold: 0,
          unitsReturned: 0,
        };
        const warnings = new Set<string>();
        const exclusions = { undated: 0, refunded: 0 };
        const orders: {
          id: number | string;
          paidAt: Date;
          province: string | null;
          units: number;
          revenueCents: number | null;
          available: boolean;
          profitCents:number|null;
          costCents?:number|null;
          pointId?: string;
          pointName?:string;
          source?:'order'|'point';
          territorialReason?:string;
          territoryRevision?:number;
        }[] = [];
        let cursor = 0,
          detailCount = 0,
          grossUnits = 0,
          returnedUnits = 0;
        const linkedOrders=await pointOrderIds(tx);
        const periodCandidates=await financePeriodCandidates(tx,query.from,query.to);
        while (true) {
          const batch = await tx.financeArchive.findMany({
            where: {
              currency: 'EUR',
              orderId: { gt: cursor },
              ...periodCandidates,
            },
            orderBy: { orderId: 'asc' },
            take: 200,
          });
          if (!batch.length) break;
          cursor = batch[batch.length - 1].orderId;
          const ids = batch.map((row) => row.orderId);
          const refs = batch.flatMap((row) =>
            row.providerRef ? [row.providerRef] : [],
          );
          const [live, eventRows, stockRows] = await Promise.all([
            tx.order.findMany({
              where: { id: { in: ids } },
              select: { id: true, shippingAddr: true },
            }),
            tx.financeEventArchive.findMany({
              where: { paymentIntentId: { in: refs } },
            }),
            tx.financeStockArchive.findMany({
              where: { orderId: { in: ids } },
            }),
          ]);
          const shipping = new Map(
            live.map((row) => [row.id, row.shippingAddr]),
          );
          const events = new Map<string, FinanceEvent[]>();
          for (const row of eventRows) {
            if (!row.paymentIntentId) continue;
            const list = events.get(row.paymentIntentId) ?? [];
            list.push({
              ...(row.snapshot as unknown as FinanceEvent),
              occurredAt: row.occurredAt,
            });
            events.set(row.paymentIntentId, list);
          }
          const movements = new Map<number, FinanceOrder['stockMovements']>();
          for (const row of stockRows) {
            const list = movements.get(row.orderId) ?? [];
            list.push({
              ...(row.snapshot as unknown as FinanceOrder['stockMovements'][number]),
              createdAt: row.createdAt,
            });
            movements.set(row.orderId, list);
          }
          const afterSales=await attachAfterSales(tx,batch.map(row=>({...row.snapshot as unknown as FinanceOrder})),[...events.values()].flat());
          const adjustedOrders=new Map(afterSales.orders.map(order=>[order.id,order]));
          for (const row of batch) {
            const order = adjustedOrders.get(row.orderId)!;
            if (!countsInStatistics(order) || linkedOrders.has(row.orderId)) continue;
            for (const key of [
              'paidAt',
              'purchasedAt',
              'createdAt',
              'voidedAt',
            ] as const)
              if (order[key]) order[key] = archiveUtcDate(order[key]);
            order.stockMovements = movements.get(row.orderId) ?? [];
            const ledger = afterSales.events.filter(event=>event.paymentIntentId===row.providerRef);
            const value=mapOrderAmounts(await applyOrderHistoricalCosts(tx,order),ledger,query.from,query.to);
            if('excluded' in value)continue;
            financePeriod.revenueCents=financePeriod.revenueCents===null||value.amount.revenueCents===null?null:financePeriod.revenueCents+value.amount.revenueCents;
            financePeriod.profitCents=financePeriod.profitCents===null||value.amount.profitCents===null?null:financePeriod.profitCents+value.amount.profitCents;
            financePeriod.unitsSold+=value.grossUnits;
            financePeriod.unitsReturned+=value.returnedUnits;
            value.warnings.forEach((w) => {
              if (warnings.size < 20) warnings.add(w);
            });
            const location = resolveOrderTerritory(row.snapshot as Record<string,any>,shipping.get(row.orderId));
            if (location.reason) warnings.add(location.reason);
            addAmounts(total, value.amount);
            grossUnits += value.grossUnits;
            returnedUnits += value.returnedUnits;
            if (location.group === 'identified') {
              addAmounts(identified, value.amount);
              const region = regions.find((r) => r.id === location.regionId)!;
              addAmounts(region, value.amount);
              addAmounts(
                location.provinceId
                  ? region.provinces.find((p) => p.id === location.provinceId)!
                  : region.unassignedProvince,
                value.amount,
              );
            } else
              addAmounts(
                groups.find((g) => g.id === location.group)!,
                value.amount,
              );
            if (
              query.region &&
              (query.region ===
                (division === 'provinces'
                  ? (location.provinceId ?? location.group)
                  : (location.regionId ?? location.group)) ||
                (location.regionId &&
                  !location.provinceId &&
                  query.region === `communityOnly:${location.regionId}`))
            ) {
              if (
                detailCount >= (query.page - 1) * pageSize &&
                orders.length < pageSize
              )
                orders.push({
                  id: row.orderId,
                  paidAt: value.paidAt,
                  province:
                    PROVINCES.find((p) => p.id === location.provinceId)?.name ??
                    null,
                  units: value.amount.units,
                  revenueCents: value.amount.revenueCents,
                  available: shipping.has(row.orderId),
                  profitCents:value.amount.profitCents,costCents:value.amount.costCents,source:'order',
                  territorialReason:location.reason,
                  territoryRevision:order.source==='ONLINE'?row.revision:undefined,
                });
              detailCount++;
            }
          }
        }
        const entries=await pointLedger(tx,query.from,query.to);
        const external=calculatePoints(entries,query.from,query.to,'months',false);
        if(entries.length)mergePartialAmounts(financePeriod,external.totals);
        financePeriod.revenueCents=financePeriod.revenueCents===null?null:financePeriod.revenueCents+external.totals.revenueCents!;
        financePeriod.profitCents=financePeriod.profitCents===null||external.totals.profitCents===null?null:financePeriod.profitCents+external.totals.profitCents;
        financePeriod.unitsSold+=external.totals.unitsSold;financePeriod.unitsReturned+=external.totals.unitsReturned;
        const pointTargets=new Map<MapAmounts,typeof entries>();
        const collectPoint=(target:MapAmounts,entry:typeof entries[number])=>{
          if(!pointTargets.has(target))pointTargets.set(target,[]);
          pointTargets.get(target)!.push(entry);
        };
        for(const entry of entries){
          const stats=calculatePoints([entry],query.from,query.to,'months',false),t=stats.totals;
          const amount={orders:t.salesCount,units:t.unitsSold-t.unitsReturned,revenueCents:t.revenueCents,profitCents:t.profitCents,costCents:t.costCents,knownCostCents:t.knownCostCents,knownProfitCents:t.knownProfitCents,knownCostUnits:t.knownCostUnits,pendingCostUnits:t.pendingCostUnits};
          if(Object.values(amount).every(v=>v===0))continue;
          const location=pointLocation(entry.point);
          collectPoint(total,entry);grossUnits+=t.unitsSold;returnedUnits+=t.unitsReturned;
          if(location.group==='identified'){
            collectPoint(identified,entry);const region=regions.find(r=>r.id===location.regionId)!;collectPoint(region,entry);collectPoint(region.provinces.find(p=>p.id===location.provinceId)!,entry);
          }else collectPoint(groups.find(g=>g.id==='unknownSpain')!,entry);
          if(query.region===(division==='provinces'?(location.provinceId??location.group):(location.regionId??location.group))){
            if(detailCount>=(query.page-1)*pageSize&&orders.length<pageSize)orders.push({id:entry.id,source:'point',pointId:entry.pointId,pointName:entry.point.name,paidAt:entry.occurredAt,province:PROVINCES.find(p=>p.id===location.provinceId)?.name??null,...amount,available:true});
            detailCount++;
          }
        }
        // Resolve compensating movements together. Summing nullable per-entry
        // profits would leave a fully cancelled unknown sale permanently unknown.
        for(const [target,ledger] of pointTargets){
          const t=calculatePoints(ledger,query.from,query.to,'months',false).totals;
          addAmounts(target,{orders:t.salesCount,units:t.unitsSold-t.unitsReturned,revenueCents:t.revenueCents,profitCents:t.profitCents,costCents:t.costCents,knownCostCents:t.knownCostCents,knownProfitCents:t.knownProfitCents,knownCostUnits:t.knownCostUnits,pendingCostUnits:t.pendingCostUnits});
        }
        if (
          query.region &&
          query.page > Math.max(1, Math.ceil(detailCount / pageSize))
        )
          throw new BadRequestException(
            'La página solicitada no existe. Selecciona de nuevo el destino.',
          );
        if (
          Object.values(financePeriod).some(
            (value) => value !== null && !Number.isSafeInteger(value),
          )
        )
          throw new Error('El total supera la precisión admitida.');
        return {
          division,
          provinces: regions.flatMap((r) =>
            r.provinces.map((p) => ({
              ...p,
              regionId: r.id,
              regionName: r.name,
            })),
          ),
          communityOnly: regions.map((r) => ({
            id: `communityOnly:${r.id}`,
            regionId: r.id,
            name: `${r.name} · provincia sin identificar`,
            ...r.unassignedProvince,
          })),
          regions,
          groups,
          identified,
          total,
          orders,
          exclusions,
          warnings: [...warnings],
          reconciliation: {
            grossUnits,
            returnedUnits,
            netUnits: total.units,
            revenueCents: total.revenueCents,
            financePeriod,
            revenueDifferenceCents:
              total.revenueCents === null || financePeriod.revenueCents === null
                ? null
                : total.revenueCents - financePeriod.revenueCents,
          },
          pagination: {
            page: query.page,
            pageSize,
            total: detailCount,
            pages: Math.max(1, Math.ceil(detailCount / pageSize)),
          },
          range: { from: query.from, to: query.to, timeZone: 'Europe/Madrid' },
          currency: 'EUR',
          basis:
            'Ventas web y físicas en EUR, después de descuentos, IVA incluido y envío excluido. Mismo criterio temporal que Finanzas: cobros por su fecha; ajustes, devoluciones y gastos por la fecha del movimiento, incluso de ventas anteriores. Unidades netas = vendidas menos devoluciones documentadas; un reembolso monetario no implica unidades devueltas. Beneficio neto = facturación menos costes históricos; en puntos también resta comisiones y gastos fijos, una sola vez. El número cuenta ventas/pedidos registrados, no prendas. Los pedidos vinculados a una venta física se incluyen una sola vez desde su libro de movimientos. Domicilio del pedido para web; provincia guardada en el punto para ventas físicas. Corregir esa provincia reasigna todo su historial sin alterar importes. Los puntos eliminados con historial siguen incluidos. Datos sin ubicación o coste fiable no se inventan.',
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
        timeout: 60000,
      },
    );
  }
}
