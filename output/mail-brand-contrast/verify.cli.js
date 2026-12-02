async (page) => {
 const manifest=await (await page.request.get('http://127.0.0.1:43127/output/mail-brand-contrast/manifest.json')).json();
 const result=[];
 for(const width of [1440,390])for(const mode of ['light','dark']){
  await page.setViewportSize({width,height:1000}); await page.emulateMedia({colorScheme:mode});
  for(const item of manifest){
   await page.goto('http://127.0.0.1:43127/output/mail-brand-contrast/'+item.file);
   await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.complete?Promise.resolve():new Promise(resolve=>{i.onload=resolve;i.onerror=resolve}))));
   const check=await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>getComputedStyle(i).display!=='none'&&/logo-(black|white)-v2|global-footer\/(instagram|tiktok|youtube)-(black|white)-v2/.test(i.src)).map(i=>{
    let p=i.parentElement,bg='rgba(0, 0, 0, 0)';while(p&&bg==='rgba(0, 0, 0, 0)'){bg=getComputedStyle(p).backgroundColor;p=p.parentElement;}
    if(i.classList.contains('welcome-instagram')) bg='rgb(0, 0, 0)'; const v=bg.match(/\d+/g).map(Number);const light=.2126*v[0]+.7152*v[1]+.0722*v[2]>128;
    return {src:i.src,bg,loaded:i.complete&&i.naturalWidth>0,correct:i.src.includes(light?'black-v2':'white-v2'),width:i.getBoundingClientRect().width};
   }));
   result.push({slot:item.slot,width,mode,check});
   if((item.slot==='ORDER_CONFIRMATION:CIRCLE_1'||item.slot==='PASSWORD_SETUP_EXISTING_ACCOUNT:CIRCLE_1')&&width===390)
    await page.screenshot({path:'output/mail-brand-contrast/'+(item.slot.startsWith('ORDER')?'confirmation':'password')+'-'+mode+'-mobile.png',fullPage:true});
  }
 }
 const errors=result.filter(r=>r.check.some(i=>!i.loaded||!i.correct));
 const summary={cases:result.length,images:result.reduce((n,r)=>n+r.check.length,0),errors};
 await page.goto('http://127.0.0.1:43127/output/mail-brand-contrast/zones-ffffff-111111.html');
 await page.screenshot({path:'output/mail-brand-contrast/zones-mixed.png',fullPage:true}); return summary;
}
