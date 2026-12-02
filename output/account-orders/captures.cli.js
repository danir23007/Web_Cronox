async (page) => {
 for(const width of [390,1440]){
  const context=await page.context().browser().newContext({viewport:{width,height:1000},hasTouch:width<600,isMobile:width<600,deviceScaleFactor:1});
  await context.setExtraHTTPHeaders({'X-Fixture-Case':'many'});
  const view=await context.newPage();await view.goto('http://127.0.0.1:43128/profile.html');
  await view.locator('.account-order').first().waitFor();await view.evaluate(()=>document.fonts.ready);
  await view.evaluate(()=>scrollTo(0,0));
  await view.screenshot({path:'output/account-orders/'+(width===390?'mobile':'desktop')+'-closed.png',fullPage:true});
  const toggle=view.locator('.order-toggle').first();if(width===390)await toggle.tap();else await toggle.click();
  await view.waitForFunction(()=>[...document.querySelectorAll('.order-detail:not([hidden]) img')].every(i=>i.complete&&i.naturalWidth>0));
  await view.evaluate(()=>scrollTo(0,0));
  await view.screenshot({path:'output/account-orders/'+(width===390?'mobile':'desktop')+'-expanded.png',fullPage:true});
  await context.close();
 }
 return 'Closed/expanded mobile and desktop captures with synthetic orders';
}
