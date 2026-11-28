import { JSDOM, VirtualConsole } from 'jsdom';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const read = (p: string) => readFileSync(resolve(__dirname, '../../../cronox-front', p), 'utf8');
const windows: JSDOM[] = [];
afterEach(() => windows.splice(0).forEach(d => d.window.close()));
async function setup(orders: any[]) {
  const d = new JSDOM(read('profile.html'), { url: 'https://fixture.test/profile.html', runScripts: 'outside-only', virtualConsole: new VirtualConsole() });
  windows.push(d); const w = d.window as any;
  w.CRONOX_USER_IDENTITY = { format: () => 'CRX-000007' };
  w.CRONOX_API = { getMe: async () => ({ id: 7, firstName: 'Prueba', circleLevel: 1 }), getMyOrders: async () => orders };
  w.CRONOX_SECURITY = { externalHttpUrl: (v: string) => /^https:\/\//.test(v || '') ? v : '', productImageUrl: (_v: string, f: string) => f };
  w.eval(read('assets/profile.js')); await new Promise(r => setTimeout(r, 0));
  return w.document as Document;
}
const order = (id = 49) => ({ id, createdAt: '2026-11-27T12:00:00Z', status: 'PAID', total: 77, currency: 'EUR', subtotal: 82, discountCents: 1000, shippingCostCents: 500, taxAmount: 13.36, taxesIncluded: true,
  items: [{ id: 1, name: '<script>Producto histórico largo</script>', size: 'M', color: 'Negro', quantity: 2, unitPrice: 41, lineTotal: 82 }, { id: 2, title: 'Producto eliminado', quantity: 1, unitPrice: 0, lineTotal: 0 }] });

it('keeps every order initially closed, opens in place, preserves recorded line amounts, and closes again', async () => {
  const d = await setup([order()]), card = d.querySelector('.account-order')!, toggle = card.querySelector('button')!;
  const panel = d.getElementById(toggle.getAttribute('aria-controls')!)!;
  expect(toggle.getAttribute('aria-expanded')).toBe('false'); expect(panel.hidden).toBe(true);
  toggle.click(); expect(panel.hidden).toBe(false); expect(toggle.getAttribute('aria-expanded')).toBe('true');
  expect(panel.querySelectorAll('.order-product')).toHaveLength(2);
  expect(panel.textContent).toContain('41,00'); expect(panel.textContent).toContain('82,00');
  expect(panel.textContent).toContain('Talla: M'); expect(panel.textContent).toContain('Color: Negro');
  expect(panel.textContent).toContain('Impuestos (ya incluidos)'); expect(panel.querySelector('script')).toBeNull();
  expect(panel.textContent).toContain('Producto eliminado');
  toggle.click(); expect(panel.hidden).toBe(true);
});
it('sorts most recent first and keeps the tracking link outside the toggle', async () => {
  const d = await setup([order(49), { ...order(50), createdAt: '2026-11-28T12:00:00Z', trackingUrl: 'https://tracking.example.test/50', trackingState: 'En reparto' }]);
  const cards = [...d.querySelectorAll('.account-order')];
  expect(cards[0].textContent).toContain('#50'); expect(cards[0].querySelectorAll('.order-field')).toHaveLength(4);
  const a = cards[0].querySelector('a')!; expect(a.closest('button')).toBeNull();
  a.addEventListener('click', e => e.preventDefault()); a.click();
  expect(cards[0].querySelector('button')!.getAttribute('aria-expanded')).toBe('false');
});
it('renders a genuine empty state without leftover order cards', async () => {
  const d = await setup([]); expect(d.querySelectorAll('.account-order')).toHaveLength(0);
  expect(d.getElementById('ordersEmpty')!.hidden).toBe(false);
});
it.each(['CANCELLED', 'REFUNDED', 'DELIVERED', 'DISPUTED'])('never treats a %s order as pending shipment', async status => {
  const d = await setup([{ ...order(), status }]);
  expect(d.querySelector('.order-summary [data-label="Seguimiento"]')!.textContent).not.toContain('Pendiente de enviar');
});
it.each([['ADMITTED', 'Admitido por el transportista'], ['RETURNED', 'Devuelto']])('shows the recorded carrier category %s even without free text', async (trackingCategory, label) => {
  const d = await setup([{ ...order(), status: trackingCategory === 'RETURNED' ? 'DELIVERED' : 'PAID', trackingCategory }]);
  expect(d.querySelector('.order-summary [data-label="Seguimiento"] .order-field-value')!.textContent).toBe(label);
});
