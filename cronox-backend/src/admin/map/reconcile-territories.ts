import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { classifyShipping, Location } from './spain-geography';
import { OrderTerritory, validTerritory } from './order-territory';
import { cents } from '../finance/financial-calculations';
import { territoryOnlyWrite } from './territory-only-write';

const digest = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');
const financial = (snapshot: any) => {
  const { shippingTerritory, ...rest } = snapshot;
  return digest(rest);
};
type Client = Prisma.TransactionClient;
export type TerritoryPlan = {
  rows: Array<{
    orderId: number;
    revision: number;
    financialHash: string;
    before: Location;
    after: OrderTerritory;
  }>;
  missingArchives: number[];
  preserved: number;
  order49?: {
    archived: boolean;
    units: number;
    revenueCents: number;
    before: Location;
    after: OrderTerritory;
  };
  digest: string;
};

export async function inspectTerritories(
  tx: Client,
  beforeClassifier = classifyShipping,
): Promise<TerritoryPlan> {
  const rows: TerritoryPlan['rows'] = [];
  const missingArchives: number[] = [];
  let preserved = 0,
    order49: TerritoryPlan['order49'];
  let cursor = 0;
  while (true) {
    const orders = await tx.order.findMany({
      where: {
        id: { gt: cursor },
        source: 'ONLINE',
        OR: [
          { paidAt: { not: null } },
          {
            status: {
              in: [
                'PAID',
                'PROCESSING',
                'SHIPPED',
                'DELIVERED',
                'REFUNDED',
                'DISPUTED',
              ],
            },
          },
        ],
      },
      orderBy: { id: 'asc' },
      take: 200,
      select: { id: true, shippingAddr: true },
    });
    if (!orders.length) break;
    cursor = orders[orders.length - 1].id;
    const archives = await tx.financeArchive.findMany({
      where: { orderId: { in: orders.map((o) => o.id) } },
    });
    for (const order of orders) {
      const archive = archives.find((a) => a.orderId === order.id);
      if (!archive) {
        missingArchives.push(order.id);
        continue;
      }
      const snapshot = archive.snapshot as any;
      const before = validTerritory(snapshot.shippingTerritory)
        ? snapshot.shippingTerritory
        : beforeClassifier(order.shippingAddr);
      const after: OrderTerritory = validTerritory(snapshot.shippingTerritory)
        ? snapshot.shippingTerritory
        : { ...classifyShipping(order.shippingAddr), origin: 'automatic-v1' };
      if (validTerritory(snapshot.shippingTerritory)) preserved++;
      else
        rows.push({
          orderId: order.id,
          revision: archive.revision,
          financialHash: financial(snapshot),
          before,
          after,
        });
      if (order.id === 49)
        order49 = {
          archived: true,
          units: snapshot.items.reduce(
            (n: number, i: any) => n + i.quantity,
            0,
          ),
          revenueCents:
            snapshot.items.reduce(
              (n: number, i: any) => n + cents(i.lineTotal),
              0,
            ) - (snapshot.discountCents ?? 0),
          before,
          after,
        };
    }
  }
  // An archive survives deletion of a customer/order. Never infer its destination
  // from a profile or IP. Existing valid (especially manual) codes remain intact.
  let archiveCursor = 0;
  while (true) {
    const archives = await tx.financeArchive.findMany({
      where: { orderId: { gt: archiveCursor } },
      orderBy: { orderId: 'asc' },
      take: 200,
    });
    if (!archives.length) break;
    archiveCursor = archives[archives.length - 1].orderId;
    const live = await tx.order.findMany({
      where: { id: { in: archives.map((a) => a.orderId) } },
      select: { id: true },
    });
    for (const archive of archives) {
      const snapshot = archive.snapshot as any;
      if (
        snapshot.source !== 'ONLINE' ||
        validTerritory(snapshot.shippingTerritory) ||
        live.some((o) => o.id === archive.orderId)
      )
        continue;
      rows.push({
        orderId: archive.orderId,
        revision: archive.revision,
        financialHash: financial(snapshot),
        before: {
          group: 'unresolved',
          reason: 'Dirección histórica no disponible',
        },
        after: {
          group: 'unresolved',
          reason: 'Dirección histórica no disponible',
          origin: 'automatic-v1',
        },
      });
    }
  }
  rows.sort((a, b) => a.orderId - b.orderId);
  return {
    rows,
    missingArchives,
    preserved,
    order49,
    digest: digest({ rows, missingArchives }),
  };
}

export async function applyTerritoryPlan(tx: Client, plan: TerritoryPlan) {
  if (plan.missingArchives.length)
    throw Error('MISSING_ARCHIVES_REQUIRE_SEPARATE_REVIEW');
  return territoryOnlyWrite(
    tx,
    plan.rows.map((row) => row.orderId),
    async () => {
      let updated = 0;
      for (const row of plan.rows) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(73421,${row.orderId}::int)`;
        const archive = await tx.financeArchive.findUniqueOrThrow({
          where: { orderId: row.orderId },
        });
        const snapshot = archive.snapshot as any;
        if (validTerritory(snapshot.shippingTerritory)) continue;
        if (
          archive.revision !== row.revision ||
          financial(snapshot) !== row.financialHash
        )
          throw Error('STALE_TERRITORY_PLAN');
        const next = { ...snapshot, shippingTerritory: row.after };
        if (financial(next) !== row.financialHash)
          throw Error('FINANCIAL_DATA_CHANGED');
        await tx.financeArchive.update({
          where: { orderId: row.orderId },
          data: { snapshot: next, revision: { increment: 1 } },
        });
        await tx.financeArchiveRevision.create({
          data: {
            orderId: row.orderId,
            revision: row.revision + 1,
            snapshot: next,
          },
        });
        await tx.auditLog.create({
          data: {
            action: 'ORDER_TERRITORY_RECONCILED',
            metadata: {
              orderId: row.orderId,
              plan: plan.digest,
              before: row.before,
              after: row.after,
            },
          },
        });
        updated++;
      }
      return { updated, businessQueueUnchanged: true };
    },
  );
}
