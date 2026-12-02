async (page) => {
 await page.unrouteAll({behavior:'ignoreErrors'});
 await page.route('https://cronox.es/assets/**', async route => route.fulfill({response:await page.request.get(route.request().url().replace('https://cronox.es','http://127.0.0.1:43127'))}));
 await page.goto('http://127.0.0.1:43127/output/mail-brand-contrast/ORDER_CONFIRMATION-1.html');
 console.log(await page.title());
}
