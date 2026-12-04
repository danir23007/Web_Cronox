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
  it('hides an expired badge when a cached page resumes', () => {
    const { card, decorate } = setup();
    decorate({
      variants: [{ stockQty: 1 }],
      backInStock: {
        startsAt: '2000-01-01T00:00:00Z',
        expiresAt: '2099-01-01T00:00:00Z',
      },
    });
    const badge = card.querySelector<HTMLElement>('.product-back-in-stock')!;
    badge.dataset.expiresAt = '2000-02-01T00:00:00Z';
    dom.window.dispatchEvent(new dom.window.Event('pageshow'));
    expect(badge.hidden).toBe(true);
  });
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
