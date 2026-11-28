import { Decimal } from '@prisma/client/runtime/library';
import { historicalOrderDetail } from './order-history';
import { MeService } from './me.service';

const frozen = (extra = {}) => ({ id: 49, userId: 7, createdAt: new Date('2026-11-27T12:00:00Z'), status: 'PAID', currency: 'EUR',
  subtotal: new Decimal('92'), total: new Decimal('85'), discountCents: 1000, shippingCost: 300, taxAmount: new Decimal('14.75'),
  items: [{ id: 1, title: 'ASHEN SHELL (Negro / M)', quantity: 2, unitPrice: new Decimal('46'), lineTotal: new Decimal('92'), afterSaleUnits: [],
    financialSnapshot: { productName: 'ASHEN SHELL', imageUrl: 'https://cronox.es/original.png', unitCostCents: 500, lotCosts: [{ secret: true }] },
    product: { name: 'Modificado', price: 999, active: false }, variant: { size: 'XL', color: 'Rojo' } }], ...extra });

it('projects only frozen product, variant and financial values and does not reveal private costs', () => {
  const result = historicalOrderDetail(frozen());
  expect(result.items[0]).toEqual({ id: 1, name: 'ASHEN SHELL', title: 'ASHEN SHELL (Negro / M)', size: 'M', color: 'Negro', imageUrl: 'https://cronox.es/original.png', quantity: 2, unitPrice: 46, lineTotal: 92 });
  expect(result).toMatchObject({ subtotal: 92, discountCents: 1000, shippingCostCents: 300, taxAmount: 14.75, taxesIncluded: true });
  expect(JSON.stringify(result)).not.toMatch(/unitCost|lotCosts|secret|Modificado|Rojo|999/);
});
it('retains deleted/legacy product information and never substitutes catalogue data', () => {
  const result = historicalOrderDetail(frozen({ items: [{ id: 3, title: 'Anillo (US_9)', quantity: 1, unitPrice: new Decimal('33'), lineTotal: new Decimal('29.5') },
    { id: 4, title: 'Producto (edición limitada)', quantity: 1, unitPrice: new Decimal('12'), lineTotal: new Decimal('12') }] }));
  expect(result.items[0]).toMatchObject({ name: 'Anillo', size: 'US 9', unitPrice: 33, lineTotal: 29.5, imageUrl: null });
  expect(result.items[1]).toMatchObject({ name: 'Producto (edición limitada)', size: null });
});
it('distinguishes included, additional and unknown tax treatment from the recorded amounts', () => {
  expect(historicalOrderDetail(frozen({ total: new Decimal('99.75') })).taxesIncluded).toBe(false);
  expect(historicalOrderDetail(frozen({ total: new Decimal('80') })).taxesIncluded).toBeNull();
});
it('whitelists the historical shipping address and keeps sensitive fields out', () => {
  expect(historicalOrderDetail(frozen({ shippingAddr: { firstName: 'Ana', lastName: 'Prueba', address1: 'Calle 1', zip: '28001', country: 'ES', internalNote: 'private' } })).shippingAddress)
    .toEqual({ name: 'Ana Prueba', line1: 'Calle 1', line2: null, city: null, state: null, postalCode: '28001', country: 'ES', phone: null });
});
it('scopes the query to the authenticated owner, excludes current catalogue relations and sorts by the purchase date', async () => {
  const db = { order: { findMany: jest.fn(async (query: any) => [frozen(), frozen({ id: 50, purchasedAt: new Date('2020-01-01') }), frozen({ id: 51, userId: 8 })].filter(o => o.userId === query.where.userId)) } };
  const result = await new MeService(db as any, {} as any).getOrders(7);
  expect(result.map(o => o.id)).toEqual([49, 50]);
  const query = db.order.findMany.mock.calls[0][0];
  expect(query.where).toEqual({ userId: 7 });
  expect(query.select.items.select).not.toHaveProperty('product');
  expect(query.select.items.select).not.toHaveProperty('variant');
  expect(query.select.items.select.financialSnapshot.select).toEqual({ productName: true, imageUrl: true });
});
