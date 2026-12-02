async (page) => {
  const results = [];
  for (const mobile of [false, true]) {
    for (const origin of ['https://cronox.es', 'https://www.cronox.es']) {
      const context = await page.context().browser().newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 }, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
      if ((await context.cookies()).length) throw Error('CONTEXT_NOT_CLEAN');
      await context.addInitScript(() => {
        window.__gateSeen = false;
        const check = () => { if (document.querySelector('[data-key-screen-state],#keyGate,#keyContent')) window.__gateSeen = true; };
        new MutationObserver(check).observe(document, { subtree: true, childList: true, attributes: true });
        check();
      });
      const tab = await context.newPage();
      const errors = []; tab.on('pageerror', e => errors.push(e.message));
      for (const path of ['/', '/tienda', '/producto/scarred-tee-red']) {
        const response = await tab.goto(origin + path, { waitUntil: 'networkidle' });
        if (response.status() !== 200 || new URL(tab.url()).pathname !== path) throw Error('PUBLIC_ROUTE_FAILED:' + tab.url());
        if (await tab.evaluate(() => window.__gateSeen)) throw Error('GATE_FLASH');
        if (path === '/') {
          await tab.locator('#hero').waitFor({ state: 'visible' });
          await tab.locator('.bf-hero').waitFor({ state: 'visible' });
          await tab.evaluate(() => window.scrollTo(0, 1000));
          await tab.locator('.bf-banner').waitFor({ state: 'visible' });
          await tab.evaluate(() => window.scrollTo(0, 0));
          await tab.locator('.bf-hero').waitFor({ state: 'visible' });
          await tab.screenshot({ path: `output/public-access-fix/${mobile ? 'mobile' : 'desktop'}-${new URL(origin).hostname}.png` });
        }
        await tab.reload({ waitUntil: 'networkidle' });
        if (await tab.evaluate(() => window.__gateSeen)) throw Error('RELOAD_GATE_FLASH');
        if (await tab.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) throw Error('HORIZONTAL_OVERFLOW');
        results.push({ origin, mobile, path, status: response.status(), final: tab.url(), gateFlash: false });
      }
      await tab.goto(origin + '/admin.html');
      if (!tab.url().includes('/admin-login.html')) throw Error('ADMIN_NOT_PROTECTED');
      if (errors.length) throw Error('PAGE_ERRORS:' + errors.join('|'));
      await context.close();
    }
  }
  return { freshAnonymousContexts: 4, results, pageErrors: 0, privateAdminProtected: true };
}

