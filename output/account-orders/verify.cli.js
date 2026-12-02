async (page) => {
 const checks=[];
 const assert=(v,message)=>{if(!v)throw Error(message);};
 for(const width of [320,375,390,1440]){
  const context=await page.context().browser().newContext({viewport:{width,height:1000},hasTouch:width<600,isMobile:width<600,deviceScaleFactor:1});
  await context.route('https://tracking.example.test/**',r=>r.fulfill({body:'Local tracking fixture',contentType:'text/plain'}));
  const view=await context.newPage();
  for(const scenario of ['empty','one','many']){
   await context.setExtraHTTPHeaders({'X-Fixture-Case':scenario});
   await view.goto('http://127.0.0.1:43128/profile.html');
   if(scenario==='empty')await view.locator('#ordersEmpty').waitFor({state:'visible'});
   else await view.locator('.account-order').first().waitFor();
   await view.evaluate(()=>document.fonts.ready);
   const geometry=await view.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth,
    cards:[...document.querySelectorAll('.order-summary')].map(c=>({width:c.clientWidth,scroll:c.scrollWidth,
      fields:[...c.querySelectorAll('.order-field')].map(f=>{const r=f.getBoundingClientRect();return{x:r.x,width:r.width,center:r.y+r.height/2,scroll:f.scrollWidth,client:f.clientWidth};})}))}));
   assert(geometry.document<=width+1,'Horizontal page overflow '+width+' '+scenario+' '+JSON.stringify(geometry));
   for(const card of geometry.cards){assert(card.fields.length===4,'Four summary blocks');assert(card.scroll<=card.width+1,'Card overflow');
    for(let i=0;i<4;i++){const f=card.fields[i];assert(f.scroll<=f.client+1,'Clipped field '+JSON.stringify(f));if(i)assert(f.x>=card.fields[i-1].x+card.fields[i-1].width-1,'Stacked fields');}}
   assert(await view.locator('.order-toggle[aria-expanded="true"]').count()===0,'Default must be closed');
   assert(await view.locator('.account-order button a,.account-order button button').count()===0,'Nested controls');
   if(scenario!=='empty'){
    const card=view.locator('.account-order').first(),button=card.locator('.order-toggle'),panel=card.locator('.order-detail');
    if(scenario==='many'){
     const ids=await view.locator('.order-toggle').evaluateAll(xs=>xs.map(x=>x.id));assert(ids.join(',')==='order-toggle-52,order-toggle-49,order-toggle-48,order-toggle-47,order-toggle-46','Chronological sorting');
     if(width===390||width===1440)await view.locator('[data-profile-section="orders"]').screenshot({path:'output/account-orders/'+(width===1440?'desktop':'mobile')+'-closed.png'});
     const popupPromise=view.waitForEvent('popup');await card.locator('.order-summary a').click();const popup=await popupPromise;await popup.close();
     assert(await button.getAttribute('aria-expanded')==='false','Tracking link toggled card');
    }
    await button.focus();const outline=await button.evaluate(b=>getComputedStyle(b).outlineWidth);assert(outline!=='0px','Missing keyboard focus');
    await button.press('Enter');assert(await button.getAttribute('aria-expanded')==='true','Enter failed');assert(await panel.isVisible(),'Missing detail');
    await button.press('Space');assert(await button.getAttribute('aria-expanded')==='false','Space failed');
    if(width<600)await button.tap();else await button.click();
    assert(await panel.isVisible(),'Pointer activation failed');
    await view.waitForFunction(()=>[...document.querySelectorAll('.order-detail:not([hidden]) img')].every(i=>i.complete&&i.naturalWidth>0));
    const products=await panel.locator('.order-product').count();assert(products===(scenario==='many'?3:1),'Missing historical products');
    const contents=await panel.textContent();assert(contents.includes(scenario==='many'?'45,00':'77,00'),'Historical unit price');
    assert(contents.includes(scenario==='many'?'90,00':'77,00'),'Historical line total');
    if(scenario==='many'){assert(contents.includes('Descuentos'),'Missing discount');assert(contents.includes('Producto eliminado'),'Missing removed product');}
    assert(await panel.locator('img').first().evaluate(i=>getComputedStyle(i).objectFit)==='contain','Thumbnail distortion');
    const expanded=await view.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert(expanded.scroll<=width+1,'Expanded overflow '+width);
    if(scenario==='many'&&(width===390||width===1440))await view.locator('[data-profile-section="orders"]').screenshot({path:'output/account-orders/'+(width===1440?'desktop':'mobile')+'-expanded.png'});
    if(width<600)await button.tap();else await button.click();assert(await panel.isHidden(),'Pointer close failed');
   }
   checks.push({width,scenario,overflow:false,interaction:scenario==='empty'?'empty':width<600?'touch + keyboard':'mouse + keyboard'});
  }
  await context.close();
 }
 return {cases:checks.length,checks};
}
