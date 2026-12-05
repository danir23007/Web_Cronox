import type { Prisma } from '@prisma/client';
import { madridMidnight, nextDate } from './financial-calculations';

// After-sales operations have their own dated ledger. A refund/return can be
// later than the payment archive's last provider/stock event, so include its
// order even if the original sale lies outside the requested period.
export async function financePeriodCandidates(
  tx: Prisma.TransactionClient,
  from: string,
  to: string,
): Promise<Prisma.FinanceArchiveWhereInput> {
  const operations = await tx.afterSaleOperation.findMany({
    where: {
      occurredAt: {
        gte: madridMidnight(from),
        lt: madridMidnight(nextDate(to)),
      },
    },
    distinct: ['orderId'],
    select: { orderId: true },
  });
  return {
    paidDate: { lte: new Date(to) },
    OR: [
      { lastDate: { gte: new Date(from) } },
      { uncertain: true },
      ...(operations.length
        ? [{ orderId: { in: operations.map((op) => op.orderId) } }]
        : []),
    ],
  };
}
