import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '../../../cronox-front');
const html = readFileSync(resolve(root, 'admin.html'), 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
const script = readFileSync(resolve(root, 'assets/admin.js'), 'utf8');
const tick = () => new Promise(resolve => setTimeout(resolve, 10));
async function setup() {
  const dom = new JSDOM(html, { url: 'http://localhost/admin.html#section-codes', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window as any;
  let codes = [
    { id: 1, code: 'TEST-ACTIVE', isActive: true, type: 'PERCENT', value: 10 },
    { id: 2, code: 'TEST-INACTIVE', isActive: false, type: 'PERCENT', value: 15 },
  ];
  let release: () => void = () => {}, fail = false;
  const list = jest.fn(async () => ({ items: codes, meta: { page: 1, total: codes.length, pageCount: 1 } }));
  const remove = jest.fn(async (id: number) => {
    await new Promise<void>(resolve => { release = resolve; });
    if (fail) throw Error('No se pudo eliminar: conexión interrumpida.');
    codes = codes.filter(code => code.id !== id);
  });
  w.CRONOX_API = { getMe: async () => ({ id: 10, role: 'ADMIN' }), admin: { listPromoCodes: list, deletePromoCode: remove, getPendingCounts: async () => ({}) } };
  w.eval(script);
  await tick();
  return { dom, w, d: w.document, list, remove, release: () => release(), fail: () => { fail = true; } };
}
describe('admin code deletion', () => {
  it('places destructive deletion after each status action; cancelling sends no request', async () => {
    const f = await setup();
    try {
      for (const id of [1, 2]) {
        const button = f.d.querySelector(`[data-delete-code="${id}"]`);
        expect(button.previousElementSibling.dataset.toggleCode).toBe(String(id));
        expect(button.classList.contains('danger')).toBe(true);
        button.click();
        expect(f.d.querySelector('#deleteCodeDescription').textContent).toBe(`¿Quieres eliminar el código TEST-${id === 1 ? 'ACTIVE' : 'INACTIVE'}? Dejará de estar disponible y no podrá utilizarse en nuevas compras`);
        f.d.querySelector('#deleteCodeCancel').click();
        expect(f.d.querySelector('#deleteCodeModal').classList.contains('show')).toBe(false);
        expect(f.d.activeElement).toBe(button);
      }
      expect(f.remove).not.toHaveBeenCalled();
    } finally { f.dom.window.close(); }
  });
  it.each([1, 2])('deletes %s once, blocks duplicate confirmation and retains current search/filter', async id => {
    const f = await setup();
    try {
      f.d.querySelector('#codeSearch').value = 'TEST';
      f.d.querySelector('#codeStatusFilter').value = id === 1 ? 'true' : 'false';
      f.d.querySelector('#codeSearch').dispatchEvent(new f.w.Event('input', { bubbles: true }));
      f.d.querySelector('#codeStatusFilter').dispatchEvent(new f.w.Event('change', { bubbles: true }));
      await tick();
      f.d.querySelector(`[data-delete-code="${id}"]`).click();
      const confirm = f.d.querySelector('#deleteCodeConfirm'); confirm.click(); confirm.click();
      expect(f.remove).toHaveBeenCalledTimes(1);
      expect(f.d.querySelector('#deleteCodeCancel').disabled).toBe(true);
      f.d.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'Escape' }));
      expect(f.d.querySelector('#deleteCodeModal').classList.contains('show')).toBe(true);
      f.release(); await tick();
      expect(f.d.querySelector(`[data-delete-code="${id}"]`)).toBeNull();
      expect(f.list).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'TEST', isActive: id === 1 ? 'true' : 'false' }));
      expect(f.d.querySelector('#codeSearch').value).toBe('TEST');
    } finally { f.dom.window.close(); }
  });
  it('retains the row and enables retry with a clear error on failure', async () => {
    const f = await setup();
    try {
      const button = f.d.querySelector('[data-delete-code="1"]'); button.click(); f.fail();
      f.d.querySelector('#deleteCodeConfirm').click(); f.release(); await tick();
      expect(f.d.querySelector('[data-delete-code="1"]')).toBe(button);
      expect(button.disabled).toBe(false);
      expect(f.d.querySelector('#deleteCodeConfirm').disabled).toBe(false);
      expect(f.d.querySelector('#deleteCodeError').textContent).toContain('conexión interrumpida');
      expect(f.list).toHaveBeenCalledTimes(1);
    } finally { f.dom.window.close(); }
  });
});
