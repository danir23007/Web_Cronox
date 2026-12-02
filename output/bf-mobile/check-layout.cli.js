async (page) => {
  const browser = page.context().browser();
  const config = await (await page.request.get('https://cronox.es/api/black-friday')).json();
  const results = [];
  const measure = () => {
    const banner = document.querySelector('.bf-banner'), clock = banner.querySelector('.bf-clock'), message = banner.querySelector('.bf-message');
    const box = e => { const r = e.getBoundingClientRect(); return { x:r.x, y:r.y, width:r.width, height:r.height, right:r.right, bottom:r.bottom }; };
    const inner = banner.clientWidth - parseFloat(getComputedStyle(banner).paddingLeft) - parseFloat(getComputedStyle(banner).paddingRight);
    const c=box(clock), m=box(message);
    const digits=[...clock.querySelectorAll('b')].map(box);
    const captions=[...clock.querySelectorAll('small')].map(e=>getComputedStyle(e,'::after').content);
    return { banner:box(banner), clock:c, marquee:m, share:c.width/inner, label:clock.querySelector('.bf-clock-label').textContent, digits, captions,
      fits:digits.every(r=>r.x>=c.x && r.right<=c.right && r.y>=c.y && r.bottom<=c.bottom), gap:c.x-m.right,
      overflow:document.documentElement.scrollWidth>innerWidth, hiddenClock:clock.getAttribute('aria-hidden'), live:!!banner.querySelector('[aria-live]'),
      transform:getComputedStyle(message.querySelector('.bf-track')).transform, font:getComputedStyle(clock.querySelector('b')).fontSize };
  };
  for (const width of [320,375,390,430]) {
    for (const state of ['before','event']) {
      const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
      await context.route('**/assets/black-friday.css*', r=>r.fulfill({path:'C:/21.23/CRONOX/Web_Cronox/Web_Cronox/cronox-front/assets/black-friday.css',contentType:'text/css'}));
      await context.route('**/api/black-friday', r=>r.fulfill({json:{...config,serverTime:new Date(Date.parse(config.startsAt)+(state==='event'?3600000:-90061000)).toISOString()}}));
      const tab=await context.newPage();
      await tab.goto('https://cronox.es/tienda',{waitUntil:'networkidle'});
      await tab.locator('.bf-banner').waitFor({state:'visible'});
      const first=await tab.evaluate(measure);
      await tab.waitForTimeout(1200);
      const second=await tab.evaluate(measure);
      if(first.share>0.25001 || first.marquee.width<first.clock.width*3-1 || !first.fits || first.overflow || first.banner.height!==52 || first.gap<0 || first.live || first.hiddenClock!=='true') throw Error('LAYOUT:'+JSON.stringify(first));
      if(first.clock.width!==second.clock.width || first.clock.x!==second.clock.x || first.digits.some((r,i)=>r.x!==second.digits[i].x || r.width!==second.digits[i].width)) throw Error('UNSTABLE_DIGITS');
      if(first.transform===second.transform) throw Error('MARQUEE_NOT_MOVING');
      if(first.label!==(state==='event'?'TERMINA EN':'EMPIEZA EN')) throw Error('WRONG_LABEL');
      await tab.screenshot({path:`output/bf-mobile/local-${width}-${state}.png`});
      await tab.locator('#btnMenu').click();
      if(await tab.locator('#btnMenu').getAttribute('aria-expanded')!=='true') throw Error('MENU');
      await tab.keyboard.press('Escape');
      await tab.locator('#btnSearch').click();
      await tab.locator('#searchInput').waitFor({state:'visible'});
      await tab.locator('#btnSearch').click();
      await tab.locator('#cart-icon-btn').click();
      await tab.locator('#cart-drawer[aria-hidden="false"]').waitFor({state:'visible'});
      await tab.locator('#cart-close-btn').click();
      await tab.emulateMedia({reducedMotion:'reduce'});
      if(await tab.locator('.bf-track').first().evaluate(e=>getComputedStyle(e).animationName)!=='none') throw Error('REDUCED_MOTION');
      results.push({width,state,...first,stableAfterTick:true,menuSearchCart:true,reducedMotion:true});
      await context.close();
    }
  }
  return results;
}
