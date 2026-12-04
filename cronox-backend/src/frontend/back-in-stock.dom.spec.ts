import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('BACK IN STOCK on shared product cards', () => {
  let dom: JSDOM;
  afterEach(() => {
    dom?.window.close();
    jest.useRealTimers();
  });
  const setup = () => {
    dom = new JSDOM(
      '<article><div class="product-media"></div><p class="product-price"></p></article>',
      { url: 'http://localhost', runScripts: 'outside-only' },
    );
    dom.window.eval(
      readFileSync(
        join(__dirname, '../../../cronox-front/assets/api.js'),
        'utf8',
      ),
    );
    const card = dom.window.document.querySelector('article')!;
    const price = card.querySelector('p')!;
    return {
      card,
      decorate: (product: object) =>
        (dom.window as any).CRONOX_STOCK.decorateCard(card, price, product),
    };
  };
  it.each([
    ['current normal stock', 30, 'current', 'BACK IN STOCK'],
    ['current low stock', 3, 'current', 'BACK IN STOCK'],
    ['disabled low stock', 3, 'disabled', 'ÚLTIMAS UNIDADES'],
    ['future low stock', 3, 'future', 'ÚLTIMAS UNIDADES'],
    ['expired low stock', 3, 'expired', 'ÚLTIMAS UNIDADES'],
    ['disabled normal stock', 30, 'disabled', ''],
    ['future normal stock', 30, 'future', ''],
    ['expired normal stock', 30, 'expired', ''],
    ['sold out', 0, 'current', ''],
  ])('shows one eligible message for %s', (_name, stock, state, expected) => {
    const { card, decorate } = setup();
    const now = Date.now();
    decorate({
      lastUnitsThreshold: 14,
      variants: [{ stockQty: stock, isActive: true }],
      backInStock:
        state === 'disabled'
          ? null
          : {
              startsAt: new Date(
                now + (state === 'future' ? 10000 : -20000),
              ).toISOString(),
              expiresAt: new Date(
                now + (state === 'expired' ? -10000 : 20000),
              ).toISOString(),
            },
    });
    const visible = [
      ...card.querySelectorAll<HTMLElement>(
        '.product-back-in-stock,.product-last-units',
      ),
    ].filter((el) => !el.hidden);
    expect(visible.map((el) => el.textContent).join('')).toBe(expected);
    expect(visible.length).toBe(expected ? 1 : 0);
    expect(!!card.querySelector('.product-restock button')).toBe(stock === 0);
  });
  it('restores last units on disable after a live badge without retaining a hidden warning', () => {
    const { card, decorate } = setup();
    const product = {
      lastUnitsThreshold: 14,
      variants: [{ stockQty: 2 }],
      backInStock: {
        startsAt: '2000-01-01T00:00:00Z',
        expiresAt: '2099-01-01T00:00:00Z',
      },
    };
    decorate(product);
    expect(card.querySelector<HTMLElement>('.product-last-units')?.hidden).toBe(
      true,
    );
    decorate({ ...product, backInStock: null });
    expect(card.querySelector('.product-back-in-stock')).toBeNull();
    expect(card.querySelector<HTMLElement>('.product-last-units')?.hidden).toBe(
      false,
    );
  });
  it('shows only inside the exact window, with stock, and removes stale badges on redecorating', () => {
    const { card, decorate } = setup();
    const now = Date.now(),
      product = {
        variants: [{ stockQty: 3, isActive: true }],
        backInStock: {
          startsAt: new Date(now - 1000).toISOString(),
          expiresAt: new Date(now + 10000).toISOString(),
        },
      };
    decorate(product);
    const badge = () =>
      card.querySelector<HTMLElement>('.product-back-in-stock');
    expect(badge()?.textContent).toBe('BACK IN STOCK');
    expect(badge()?.hidden).toBe(false);
    decorate({
      ...product,
      backInStock: {
        ...product.backInStock,
        startsAt: new Date(now + 5000).toISOString(),
      },
    });
    expect(badge()?.hidden).toBe(true);
    decorate({
      ...product,
      backInStock: {
        ...product.backInStock,
        expiresAt: new Date(now - 1).toISOString(),
      },
    });
    expect(badge()?.hidden).toBe(true);
    decorate({ ...product, variants: [{ stockQty: 0, isActive: true }] });
    expect(badge()).toBeNull();
    decorate(product);
    expect(badge()?.hidden).toBe(false);
    decorate({ ...product, backInStock: null });
    expect(badge()).toBeNull();
  });
  it.each(['pageshow', 'visibilitychange'])(
    'restores last units when the page resumes via %s',
    (event) => {
      const { card, decorate } = setup();
      decorate({
        variants: [{ stockQty: 1 }],
        lastUnitsThreshold: 14,
        backInStock: {
          startsAt: '2000-01-01T00:00:00Z',
          expiresAt: '2099-01-01T00:00:00Z',
        },
      });
      const badge = card.querySelector<HTMLElement>('.product-back-in-stock')!;
      const low = card.querySelector<HTMLElement>('.product-last-units')!;
      expect(low.hidden).toBe(true);
      badge.dataset.expiresAt = '2000-02-01T00:00:00Z';
      (event === 'pageshow' ? dom.window : dom.window.document).dispatchEvent(
        new dom.window.Event(event),
      );
      expect(badge.hidden).toBe(true);
      expect(low.hidden).toBe(false);
    },
  );
  it('keeps the detail purchase decorator free of the card badge', () => {
    const { card } = setup(),
      price = card.querySelector('p')!,
      button = dom.window.document.createElement('button');
    (dom.window as any).CRONOX_STOCK.decoratePurchase(price, button, {
      variants: [{ stockQty: 1 }],
      backInStock: { startsAt: '2000-01-01Z', expiresAt: '2099-01-01Z' },
    });
    expect(card.querySelector('.product-back-in-stock')).toBeNull();
  });
});
