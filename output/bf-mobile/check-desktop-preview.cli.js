async (page) => {
  const browser=page.context().browser();
  const config=await(await page.request.get('https://cronox.es/api/black-friday')).json();
  const styles=()=>Object.fromEntries(['.bf-banner','.bf-banner .bf-clock','.bf-banner .bf-units','.bf-banner .bf-units b','.bf-banner .bf-units small','.bf-hero','.bf-hero .bf-units b'].map(selector=>{
    const e=document.querySelector(selector); if(!e)return[selector,null];
    const s=getComputedStyle(e);return[selector,Object.fromEntries(['height','width','padding','gap','fontSize','flexDirection','gridTemplateColumns'].map(k=>[k,s[k]]))];
  }));
  const comparisons=[];
  for(const width of [390,1440]){
    const samples=[];
    for(const local of [false,true]){
      const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
      if(local)await context.route('**/assets/black-friday.css*',r=>r.fulfill({path:'C:/21.23/CRONOX/Web_Cronox/Web_Cronox/cronox-front/assets/black-friday.css',contentType:'text/css'}));
      const tab=await context.newPage();await tab.goto('https://cronox.es/',{waitUntil:'networkidle'});await tab.locator('.bf-hero').waitFor();
      samples.push(await tab.evaluate(styles));await context.close();
    }
    for(const selector of Object.keys(samples[0])) if(width===1440||selector.startsWith('.bf-hero')) if(JSON.stringify(samples[0][selector])!==JSON.stringify(samples[1][selector]))throw Error('UNEXPECTED_CHANGE:'+width+selector);
    comparisons.push({width,desktopUnchanged:width===1440,heroUnchanged:true});
  }
  const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'});
  await context.route('**/assets/black-friday.css*',r=>r.fulfill({path:'C:/21.23/CRONOX/Web_Cronox/Web_Cronox/cronox-front/assets/black-friday.css',contentType:'text/css'}));
  await context.route('https://cronox.es/admin.html',r=>r.fulfill({path:'C:/21.23/CRONOX/Web_Cronox/Web_Cronox/output/bf-mobile/preview-harness.html',contentType:'text/html'}));
  await context.route('**/api/admin/black-friday',r=>r.fulfill({json:config}));
  const tab=await context.newPage();await tab.goto('https://cronox.es/admin.html',{waitUntil:'networkidle'});
  await tab.locator('#bfPreviewDevice').selectOption('mobile');await tab.locator('#bfPreviewFormat').selectOption('compact');await tab.locator('#bfPreviewOpen').click();
  const preview=[];
  for(const state of ['before','event']){
    await tab.locator('#bfPreviewState').selectOption(state);
    const frame=tab.frameLocator('#bfPreview');await frame.locator('.bf-banner .bf-clock-label').filter({hasText:state==='event'?'TERMINA EN':'EMPIEZA EN'}).waitFor();
    const result=await frame.locator('.bf-banner').evaluate(e=>{const c=e.querySelector('.bf-clock').getBoundingClientRect(),m=e.querySelector('.bf-message').getBoundingClientRect();return{viewport:innerWidth,height:e.getBoundingClientRect().height,clock:c.width,marquee:m.width,share:c.width/(e.clientWidth-parseFloat(getComputedStyle(e).paddingRight)),hero:!!document.querySelector('.bf-hero')};});
    if(result.share>0.25001||result.viewport!==390||result.height!==52||(state==='event'&&result.hero))throw Error('PREVIEW:'+JSON.stringify(result));
    preview.push({state,...result});
  }
  await tab.screenshot({path:'output/bf-mobile/admin-mobile-preview.png'});
  await context.close();return{comparisons,preview};
}
