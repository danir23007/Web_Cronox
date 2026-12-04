import {
  backInStockWindow,
  madridDay,
  nextMonthDay,
} from '../common/back-in-stock';
import { publicBackInStock } from './back-in-stock';

describe('BACK IN STOCK calendar and active edition', () => {
  it.each([
    ['2026-01-31', '2026-02-28'],
    ['2028-01-31', '2028-02-29'],
    ['2026-03-31', '2026-04-30'],
    ['2026-08-31', '2026-09-30'],
    ['2026-12-04', '2027-01-04'],
    ['2026-02-28', '2026-03-28'],
  ])('adds one calendar month, clamping %s to %s', (day, end) => {
    expect(nextMonthDay(day)).toBe(end);
  });
  it('uses Madrid days and midnight offsets across both daylight saving changes', () => {
    expect(madridDay(new Date('2026-03-28T23:30:00Z'))).toBe('2026-03-29');
    expect(backInStockWindow('2026-03-29')).toEqual({
      startsAt: '2026-03-28T23:00:00.000Z',
      expiresAt: '2026-04-28T22:00:00.000Z',
    });
    expect(backInStockWindow('2026-10-25')).toEqual({
      startsAt: '2026-10-24T22:00:00.000Z',
      expiresAt: '2026-11-24T23:00:00.000Z',
    });
  });
  const lot = {
    id: 'second',
    number: 2,
    backInStockEnabled: true,
    backInStockDate: new Date('2026-12-04T00:00:00Z'),
  };
  const product = {
    activeLotId: 'second',
    isActive: true,
    variants: [{ stockQty: 2, isActive: true }],
    inventoryLots: [lot],
  };
  it('exposes only the public window of the active lot', () => {
    expect(publicBackInStock(product)).toEqual(backInStockWindow('2026-12-04'));
    expect(publicBackInStock({ ...product, activeLotId: 'first' })).toBeNull();
    expect(
      publicBackInStock({
        ...product,
        inventoryLots: [
          { ...lot, id: 'first' },
          { ...lot, backInStockEnabled: false },
        ],
      }),
    ).toBeNull();
  });
  it.each([
    { number: 1 },
    { number: null },
    { archived: true },
    { backInStockEnabled: false },
    { backInStockDate: null },
  ])('fails closed for ineligible lot %o', (override) => {
    expect(
      publicBackInStock({
        ...product,
        inventoryLots: [{ ...lot, ...override }],
      }),
    ).toBeNull();
  });
  it('hides sold out or unpublished products and reappears without changing dates', () => {
    expect(publicBackInStock({ ...product, isActive: false })).toBeNull();
    expect(
      publicBackInStock({
        ...product,
        variants: [{ stockQty: 0, isActive: true }],
      }),
    ).toBeNull();
    expect(
      publicBackInStock({
        ...product,
        variants: [{ stockQty: 4, isActive: false }],
      }),
    ).toBeNull();
    expect(
      publicBackInStock({
        ...product,
        variants: [{ stockQty: 1, isActive: true }],
      }),
    ).toEqual(publicBackInStock(product));
  });
});
