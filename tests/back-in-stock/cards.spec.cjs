const { test, expect } = require("@playwright/test");
const path = require("node:path");
const fs = require("node:fs");

for (const width of [1440, 390, 320]) {
  test(`shared cards, controls and expiry at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    // Completely isolated catalogue: no API request ever reaches a backend.
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== "127.0.0.1") return route.abort();
      if (!url.pathname.startsWith("/api/")) return route.continue();
      const now = Date.now();
      const products = [1, 2, 3, 4].map((id) => ({
        id,
        slug: "badge-" + id,
        name: "CRONOX " + id,
        price: 3500,
        previousPrice: id === 1 ? 4500 : null,
        lastUnitsThreshold: 14,
        images: [{ url: "/assets/products/camiseta_washed_gris.png" }],
        variants: [
          {
            id: id * 100,
            size: "M",
            stockQty: id === 3 ? 0 : 3,
            isActive: true,
          },
        ],
        backInStock:
          id === 4
            ? null
            : {
                startsAt: new Date(now - 1000).toISOString(),
                expiresAt: new Date(now + 3600000).toISOString(),
              },
      }));
      return route.fulfill({
        json:
          url.pathname === "/api/products"
            ? { items: products, meta: { total: 4 } }
            : url.pathname === "/api/cart"
              ? { items: [], itemsCount: 0, subtotal: 0 }
              : [],
      });
    });
    await page.goto("/tienda#store");
    await page.evaluate(() => document.fonts.ready);
    const reject = page.getByRole("button", { name: /^rechazar$/i });
    if (await reject.isVisible()) await reject.click();
    const cards = page.locator("#productsGrid .product-card");
    await expect(cards).toHaveCount(4);
    const card = cards.first();
    await card.scrollIntoViewIfNeeded();
    const badge = card.locator(".product-back-in-stock");
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText("BACK IN STOCK");
    await expect(cards.nth(2).locator(".product-back-in-stock")).toHaveCount(0);
    await expect(cards.nth(3).locator(".product-back-in-stock")).toHaveCount(0);
    const bounds = await card.evaluate((el) => {
      const box = (selector) => {
        const r = el.querySelector(selector)?.getBoundingClientRect();
        return (
          r && { left: r.left, right: r.right, top: r.top, bottom: r.bottom }
        );
      };
      return {
        badge: box(".product-back-in-stock"),
        fav: box(".favorite-toggle"),
        low: box(".product-last-units"),
        add: box(".fav-add"),
        media: box(".product-media"),
        pointer: getComputedStyle(el.querySelector(".product-back-in-stock"))
          .pointerEvents,
      };
    });
    const overlaps = (a, b) =>
      a.left < b.right &&
      a.right > b.left &&
      a.top < b.bottom &&
      a.bottom > b.top;
    for (const key of ["fav", "low", "add"])
      expect(overlaps(bounds.badge, bounds[key]), key + " overlaps badge").toBe(
        false,
      );
    expect(bounds.badge.right).toBeLessThanOrEqual(bounds.media.right);
    expect(bounds.pointer).toBe("none");
    await expect(card.locator(".web-offer-price__previous")).toBeVisible();
    const output = path.resolve("output/playwright/back-in-stock");
    fs.mkdirSync(output, { recursive: true });
    await page.screenshot({
      path: path.join(output, `cards-${width}.png`),
      fullPage: false,
    });
    await card.locator(".fav-add").click();
    await expect(page.locator("#quickAdd")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(card.locator(".product-photo-link")).toHaveAttribute(
      "href",
      "/producto/badge-1",
    );
    // A real browser clock drives expiry without reloading or editing a product.
    const now = Date.now();
    await page.clock.install({ time: new Date(now) });
    await card.evaluate((el, now) => {
      const data = {
        variants: [{ stockQty: 2 }],
        backInStock: {
          startsAt: new Date(now - 1000).toISOString(),
          expiresAt: new Date(now + 1000).toISOString(),
        },
      };
      window.CRONOX_STOCK.decorateCard(
        el,
        el.querySelector(".product-price"),
        data,
      );
    }, now);
    await expect(badge).toBeVisible();
    await page.clock.fastForward(1001);
    await expect(badge).toBeHidden();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
