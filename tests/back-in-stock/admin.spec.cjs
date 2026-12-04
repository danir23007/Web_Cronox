const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const html = fs
  .readFileSync(path.resolve("cronox-front/admin.html"), "utf8")
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
for (const width of [1440, 390])
  test(`per-lot editor and date proposal at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== "127.0.0.1") return route.abort();
      if (url.pathname === "/admin.html")
        return route.fulfill({ contentType: "text/html", body: html });
      if (url.pathname.startsWith("/api/"))
        throw Error("Live API request forbidden");
      return route.continue();
    });
    await page.goto("/admin.html");
    await page.evaluate(() => {
      window.fixture = {
        product: { id: 123, isActive: true, activeLotId: "first" },
        lots: [1, 2, 3].map((number) => ({
          id: ["first", "second", "third"][number - 1],
          number,
          revision: 1,
          profile: {
            name: "Fixture",
            price: 4000,
            variants: [
              {
                id: 1,
                size: "M",
                stockQty: number === 3 ? 0 : 3,
                isActive: true,
              },
            ],
          },
          slices: [],
          history: [],
          backInStockEnabled: false,
          backInStockDate: null,
        })),
      };
      window.CRONOX_API = { API_BASE: "", getCsrfHeaders: async () => ({}) };
      window.fetch = async (url, options) => {
        if (options.method === "POST") {
          const input = JSON.parse(options.body),
            lot = window.fixture.lots.find((l) => url.endsWith("/" + l.id));
          window.lastSaved = input;
          if (lot && input.backInStock) {
            lot.backInStockEnabled = input.backInStock.enabled;
            lot.backInStockDate = input.backInStock.date || lot.backInStockDate;
          }
        }
        return { ok: true, json: async () => structuredClone(window.fixture) };
      };
      const form = document.getElementById("productForm");
      window.CRONOX_PRODUCT_EDITOR = {
        fingerprint: () => JSON.stringify([...new FormData(form)]),
        fill: async () => {},
        save: async () => window.CRONOX_EDITIONS.save({ variants: [] }),
      };
      document.documentElement.removeAttribute("data-admin-auth-state");
      document.body.hidden = false;
      document.documentElement.dataset.adminTheme = "dark";
      document.getElementById("productModal").style.display = "flex";
      document
        .getElementById("productModal")
        .setAttribute("aria-hidden", "false");
    });
    await page.addScriptTag({ url: "/assets/admin-editions.js" });
    await page.evaluate(() => window.CRONOX_EDITIONS.load(123));
    const toggle = page.locator("[name=backInStockEnabled]"),
      date = page.locator("[name=backInStockDate]");
    await expect(toggle).toBeDisabled();
    await expect(page.locator("#backInStockStatus")).toContainText("Lote 2");
    await page.getByRole("tab", { name: "2", exact: true }).click();
    await expect(toggle).toBeEnabled();
    await toggle.check();
    const today = await page.evaluate(() =>
      new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Europe/Madrid",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date()),
    );
    await expect(date).toHaveValue(today);
    await date.fill("2026-01-31");
    await expect(page.locator("#backInStockStatus")).toContainText(
      "2026-02-28",
    );
    await expect(page.locator("#backInStockStatus")).toContainText("Caducado");
    await page.evaluate(() => window.CRONOX_EDITIONS.save({ variants: [] }));
    await toggle.uncheck();
    await page.evaluate(() => window.CRONOX_EDITIONS.save({ variants: [] }));
    await toggle.check();
    await expect(date).toHaveValue("2026-01-31");
    await page.evaluate(() => window.CRONOX_EDITIONS.save({ variants: [] }));
    await page.getByRole("tab", { name: "3", exact: true }).click();
    await toggle.check();
    await expect(date).toHaveValue("");
    await expect(page.locator("#backInStockStatus")).toContainText(
      "primera entrada",
    );
    await page.locator("#editionBackInStock").scrollIntoViewIfNeeded();
    const output = path.resolve("output/playwright/back-in-stock");
    fs.mkdirSync(output, { recursive: true });
    await page.screenshot({ path: path.join(output, `admin-${width}.png`) });
  });
