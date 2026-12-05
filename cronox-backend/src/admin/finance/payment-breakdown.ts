import { Prisma } from '@prisma/client';
import { calculateFinance, FinanceEvent, FinanceOrder, financePaymentDate, madridDate } from './financial-calculations';
import { calculatePoints, LedgerEntry } from '../points/point-calculations';

export const PAYMENT_CATEGORIES = ['EXTERNAL_STRIPE', 'BIZUM', 'CASH', 'OTHER'] as const;
export type PaymentCategory = typeof PAYMENT_CATEGORIES[number];
export type PaymentRow = { method: PaymentCategory; salesCount: number; totalCents: number | null };
export const emptyPayments = (): PaymentRow[] => PAYMENT_CATEGORIES.map(method => ({ method, salesCount: 0, totalCents: 0 }));

// Explicit aliases in the register, manual orders and point state. STRIPE names
// a provider, not the method actually used. Unknown/empty values stay in Otros.
export function paymentCategory(value: unknown): PaymentCategory {
  const method = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (['EXTERNAL_STRIPE','EXTERNAL_CARD','CARD','CARD_PRESENT','TARJETA'].includes(method)) return 'EXTERNAL_STRIPE';
  if (['BIZUM','BIZUM_EXTERNAL'].includes(method)) return 'BIZUM';
  if (['CASH','CASH_RECEIVED','EFECTIVO'].includes(method)) return 'CASH';
  return 'OTHER';
}

export async function orderPaymentCategories(tx: Prisma.TransactionClient, orders: FinanceOrder[]) {
  const result = new Map<number, PaymentCategory>();
  if (!orders.length) return result;
  const live = await tx.order.findMany({ where: { id: { in: orders.map(o => o.id) } },
    select: { id: true, paymentMethod: true, registerSale: { select: { paymentMethod: true } } } });
  const refs = [...new Set(orders.flatMap(o => o.providerRef ? [o.providerRef] : []))];
  // Extract coarse method evidence only. Never return customer data/webhook bodies.
  // payment_method_types is an allowlist and is intentionally NOT consulted.
  const signed = refs.length ? await tx.$queryRaw<Array<{ paymentIntentId: string; method: string | null }>>(Prisma.sql`
    SELECT "paymentIntentId", COALESCE(
      payload#>>'{data,object,payment_method_details,type}',
      payload#>>'{data,object,latest_charge,payment_method_details,type}',
      payload#>>'{data,object,payment_method,type}'
    ) AS method FROM "StripeWebhookEvent"
    WHERE "paymentIntentId" IN (${Prisma.join(refs)}) AND status='PROCESSED'
      AND type IN ('charge.succeeded','payment_intent.succeeded')`) : [];
  for (const order of orders) {
    const current = live.find(row => row.id === order.id);
    const actual = [...new Set(signed.filter(row => row.paymentIntentId === order.providerRef && row.method).map(row => paymentCategory(row.method)))];
    // Signed actual method beats provider/coarse enums, including OTHER/Bizum.
    const category = actual.length ? (actual.length === 1 ? actual[0] : 'OTHER')
      : paymentCategory(current?.registerSale?.paymentMethod ?? order.paymentMethod ?? current?.paymentMethod);
    result.set(order.id, category);
  }
  return result;
}

export function addPaymentRow(rows: PaymentRow[], method: PaymentCategory, count: number, amount: number | null) {
  const row = rows.find(row => row.method === method)!;
  row.salesCount += count;
  row.totalCents = row.totalCents === null || amount === null ? null : row.totalCents + amount;
  if (!Number.isSafeInteger(row.salesCount) || (row.totalCents !== null && !Number.isSafeInteger(row.totalCents))) throw Error('Importe fuera de precisión.');
}

export function addOrderPayments(rows: PaymentRow[], orders: FinanceOrder[], events: FinanceEvent[], categories: Map<number, PaymentCategory>, from: string, to: string) {
  for (const method of PAYMENT_CATEGORIES) {
    const group = orders.filter(order => (categories.get(order.id) ?? 'OTHER') === method);
    const count = group.filter(order => {
      const date = financePaymentDate(order, events);
      return date && madridDate(date) >= from && madridDate(date) <= to;
    }).length;
    const revenue = calculateFinance(group, events, from, to, 'days', false).totals.revenueCents;
    addPaymentRow(rows, method, count, revenue);
  }
}

type PointPaymentEntry = LedgerEntry & { sale?: { state?: unknown } | null };
export function addPointPayments(rows: PaymentRow[], entries: PointPaymentEntry[], from: string, to: string) {
  // Corrections, returns and date transfers follow the same sale identity and
  // classification. Costs, commissions and expenses never become extra sales.
  const groups = new Map<PaymentCategory, PointPaymentEntry[]>(PAYMENT_CATEGORIES.map(method => [method, []]));
  for (const entry of entries) {
    const state = (entry.sale?.state ?? entry.after ?? {}) as { paymentMethod?: unknown };
    groups.get(paymentCategory(state.paymentMethod))!.push(entry);
  }
  for (const [method, group] of groups) {
    const result = calculatePoints(group, from, to, 'days', false);
    addPaymentRow(rows, method, result.totals.salesCount, result.totals.revenueCents);
  }
}
