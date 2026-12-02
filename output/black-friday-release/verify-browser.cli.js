async page => {
  if (new URL(page.url()).hostname !== 'cronox.es') throw new Error('Expected production public review tab');
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const results = [];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const configuration = page.waitForResponse(response => response.url().includes('/api/black-friday') && response.status() === 200);
    await page.goto('https://cronox.es/');
    await page.locator('#hero').waitFor({ state: 'visible' });
    await configuration;
    const reject = page.getByRole('button', { name: 'RECHAZAR', exact: true });
    if (await reject.isVisible()) await reject.click();
    const state = await page.locator('html').evaluate(el => ({ active: el.classList.contains('bf-active'), offset: el.style.getPropertyValue('--bf-offset'), overflow: el.scrollWidth - el.clientWidth }));
    if (state.active || state.offset || state.overflow > 1 || await page.locator('.bf-banner,.bf-hero').count()) throw new Error(`Campaign layout unexpectedly active ${JSON.stringify(state)}`);
    if ((await page.locator('.topbar').boundingBox()).y !== 0) throw new Error('Topbar displaced');
    await page.getByRole('button', { name: 'Buscar productos', exact: true }).click();
    await page.locator('#searchInput').waitFor({ state: 'visible' });
    await page.locator('.searchbar__close').click();
    await page.getByRole('button', { name: 'Abrir menú', exact: true }).click();
    await page.locator('#filtersPanel.is-open').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.body.classList.contains('filters-open'));
    await page.screenshot({ path: `output/black-friday-release/production-${width}.png` });
    results.push({ width, campaignVisible: false, topbar: 'original position', search: 'opens/closes', menu: 'opens/closes' });
  }
  if (errors.length) throw new Error(`New JavaScript errors: ${errors.join('; ')}`);
  return { results, javascriptErrors: errors, accountsCreated: 0, purchasesOrSends: 0 };
}
