import { purchasableStock } from '../common/stock-status';
import { backInStockWindow } from '../common/back-in-stock';
import { webOfferLots } from './web-offer';
import type { Prisma } from '@prisma/client';

export type BackInStockLot = {
  id: string;
  number?: number | null;
  archived?: boolean;
  backInStockEnabled?: boolean;
  backInStockDate?: Date | null;
};

// Only product-card endpoints need the extra fields. Checkout pricing keeps its
// existing query and resolver, without any badge dependency.
export const cardCommercialLots = {
  where: {
    OR: [{ webOfferPriceCents: { not: null } }, { backInStockEnabled: true }],
  },
  select: {
    ...webOfferLots.select,
    number: true,
    backInStockEnabled: true,
    backInStockDate: true,
  },
} satisfies Prisma.InventoryLotFindManyArgs;

export function publicBackInStock(product: {
  isActive?: boolean;
  activeLotId?: string | null;
  variants?: unknown;
  inventoryLots?: BackInStockLot[];
}) {
  const lot = product.inventoryLots?.find(
    (lot) => lot.id === product.activeLotId,
  );
  if (
    product.isActive !== true ||
    !lot ||
    lot.archived ||
    (lot.number ?? 0) < 2 ||
    !lot.backInStockEnabled ||
    !lot.backInStockDate ||
    (purchasableStock(product.variants) ?? 0) <= 0
  )
    return null;
  // Send boundaries rather than a cached boolean. Browsers can hide the badge
  // exactly at expiry even on a page left open or restored from bfcache.
  return backInStockWindow(lot.backInStockDate.toISOString().slice(0, 10));
}
