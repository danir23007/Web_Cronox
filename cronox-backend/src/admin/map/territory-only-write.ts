import type { Prisma } from '@prisma/client';

/** Old installations enqueue membership reconciliation on EVERY archive update.
 * Territorial metadata changes no spend. Keep that outbox exactly as it was,
 * in the same transaction, before any worker can observe/consume a new entry.
 * Never disable triggers or change payments/membership. Acquire order locks
 * first (the same order as capture), then briefly exclude queue writers/workers.
 */
export async function territoryOnlyWrite<T>(
  tx: Prisma.TransactionClient,
  ids: number[],
  work: () => Promise<T>,
): Promise<T> {
  if (!ids.length) return work();
  for (const id of [...new Set(ids)].sort((a, b) => a - b))
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(73421,${id}::int)`;
  await tx.$executeRawUnsafe("SET LOCAL lock_timeout = '3s'");
  await tx.$executeRawUnsafe(
    'LOCK TABLE "CircleReconciliationQueue" IN EXCLUSIVE MODE',
  );
  const triggers = await tx.$queryRaw<
    Array<{ count: bigint }>
  >`SELECT count(*) FROM pg_trigger WHERE tgrelid='"CircleReconciliationQueue"'::regclass AND NOT tgisinternal`;
  if (Number(triggers[0].count) !== 0) throw Error('UNREVIEWED_QUEUE_TRIGGER');
  const orders = await tx.order.findMany({
    where: { id: { in: ids } },
    select: { userId: true },
  });
  const owners = [
    ...new Set(
      orders.flatMap((order) => (order.userId == null ? [] : [order.userId])),
    ),
  ];
  const before = await tx.circleReconciliationQueue.findMany({
    where: { userId: { in: owners } },
    orderBy: { userId: 'asc' },
  });
  const result = await work();
  const queued = await tx.circleReconciliationQueue.findMany({
    where: { userId: { in: owners } },
    orderBy: { userId: 'asc' },
  });
  for (const row of queued) {
    const original = before.find((old) => old.userId === row.userId);
    if (!original)
      await tx.circleReconciliationQueue.delete({
        where: { userId: row.userId },
      });
    else if (JSON.stringify(original) !== JSON.stringify(row))
      await tx.circleReconciliationQueue.update({
        where: { userId: row.userId },
        data: { version: original.version, queuedAt: original.queuedAt },
      });
  }
  const after = await tx.circleReconciliationQueue.findMany({
    where: { userId: { in: owners } },
    orderBy: { userId: 'asc' },
  });
  if (JSON.stringify(before) !== JSON.stringify(after))
    throw Error('BUSINESS_OUTBOX_CHANGED');
  return result;
}
