const { test, expect } = require("@playwright/test");
const path = require("node:path");
const fs = require("node:fs");

for (const width of [1440, 390, 320]) {
  test(`shared cards, controls and expiry at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const catalogueNow = Date.now();
    const catalogueExpiry = catalogueNow + 3600000;
    // Completely isolated catalogue: no API request ever reaches a backend.
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== "127.0.0.1") return route.abort();
      if (!url.pathname.startsWith("/api/")) return route.continue();
      const now = catalogueNow;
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
                expiresAt: new Date(catalogueExpiry).toISOString(),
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
    await expect(card.locator(".product-last-units")).toBeHidden();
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
    for (const key of ["fav", "add"])
      expect(overlaps(bounds.badge, bounds[key]), key + " overlaps badge").toBe(
        false,
      );
    expect(bounds.badge.right).toBeLessThanOrEqual(bounds.media.right);
    expect(bounds.pointer).toBe("none");
    const presentation = await page.evaluate(() => {
      const style = (selector) => {
        const computed = getComputedStyle(document.querySelector(selector));
        return Object.fromEntries(
          [
            "fontFamily",
            "fontSize",
            "fontWeight",
            "letterSpacing",
            "lineHeight",
            "position",
            "top",
            "left",
            "right",
            "maxWidth",
            "padding",
            "backgroundColor",
            "borderWidth",
            "borderStyle",
            "boxShadow",
          ].map((key) => [key, computed[key]]),
        );
      };
      return {
        back: style("#productsGrid .product-back-in-stock"),
        low: style('#productsGrid [data-slug="badge-4"] .product-last-units'),
        color: getComputedStyle(
          document.querySelector("#productsGrid .product-back-in-stock"),
        ).color,
      };
    });
    expect(presentation.back).toEqual(presentation.low);
    expect(presentation.color).toBe("rgb(0, 0, 0)");
    expect(presentation.back.padding).toBe("0px");
    expect(presentation.back.backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(presentation.back.borderWidth).toBe("0px");
    expect(presentation.back.boxShadow).toBe("none");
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
        lastUnitsThreshold: 14,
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
    await expect(card.locator(".product-last-units")).toBeVisible();
    // Future -> current -> expired on a page kept open uses the same slot.
    await card.evaluate(
      (el, now) =>
        window.CRONOX_STOCK.decorateCard(
          el,
          el.querySelector(".product-price"),
          {
            variants: [{ stockQty: 2 }],
            lastUnitsThreshold: 14,
            backInStock: {
              startsAt: new Date(now + 1000).toISOString(),
              expiresAt: new Date(now + 3000).toISOString(),
            },
          },
        ),
      await page.evaluate(() => Date.now()),
    );
    await expect(badge).toBeHidden();
    await expect(card.locator(".product-last-units")).toBeVisible();
    await page.clock.fastForward(1001);
    await expect(badge).toBeVisible();
    await expect(card.locator(".product-last-units")).toBeHidden();
    await page.clock.fastForward(2000);
    await expect(badge).toBeHidden();
    await expect(card.locator(".product-last-units")).toBeVisible();
    // Resume after the original catalogue window too: pageshow may rerender
    // cached product objects, whose dates must agree with the resumed clock.
    await page.clock.setSystemTime(new Date(catalogueExpiry + 1000));
    for (const event of ["visibilitychange", "pageshow"]) {
      await card.evaluate((el, event) => {
        const now = Date.now();
        window.CRONOX_STOCK.decorateCard(
          el,
          el.querySelector(".product-price"),
          {
            variants: [{ stockQty: 2 }],
            lastUnitsThreshold: 14,
            backInStock: {
              startsAt: new Date(now - 1000).toISOString(),
              expiresAt: new Date(now + 60000).toISOString(),
            },
          },
        );
        el.querySelector(".product-back-in-stock").dataset.expiresAt = new Date(
          now - 1,
        ).toISOString();
        if (event === "pageshow")
          window.dispatchEvent(
            new PageTransitionEvent("pageshow", { persisted: true }),
          );
        else document.dispatchEvent(new Event("visibilitychange"));
      }, event);
      await expect(badge).toBeHidden();
      await expect(card.locator(".product-last-units")).toBeVisible();
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
