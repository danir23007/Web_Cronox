async (page) => {
 const results=[];
 for(const width of [1440,390])for(const mode of ['light','dark'])for(const header of ['ffffff','111111'])for(const footer of ['ffffff','111111']){
  await page.setViewportSize({width,height:1000});await page.emulateMedia({colorScheme:mode});
  await page.goto('http://127.0.0.1:43127/output/mail-brand-contrast/zones-'+header+'-'+footer+'.html');
  const src=await page.locator('img[alt="CRONOX"]').evaluateAll(xs=>xs.map(i=>i.src));
  if(!src[0].includes(header==='ffffff'?'black-v2':'white-v2')||!src[1].includes(footer==='ffffff'?'black-v2':'white-v2'))throw Error('ZONE_MISMATCH');
  results.push({width,mode,header,footer});
 }
 await page.emulateMedia({colorScheme:'light'});
 const markers=[];
 for(const marker of ['data-ogsc','data-ogsb']){
  await page.goto('http://127.0.0.1:43127/output/mail-brand-contrast/ORDER_CONFIRMATION-1.html');
  await page.evaluate(name=>document.documentElement.setAttribute(name,''),marker);
  const images=await page.locator('img[alt="CRONOX"]').evaluateAll(xs=>xs.filter(i=>getComputedStyle(i).display!=='none').map(i=>i.src));
  if(images.length!==2||images.some(i=>!i.includes('white-v2')))throw Error('OUTLOOK_MARKER_MISMATCH');
  markers.push({marker,visibleLogos:images.length});
 }
 for(const mode of ['light','dark']){
  await page.emulateMedia({colorScheme:mode});await page.setViewportSize({width:1440,height:1000});
  await page.goto('http://127.0.0.1:43127/output/mail-brand-contrast/ORDER_CONFIRMATION-1.html');
  await page.screenshot({path:'output/mail-brand-contrast/confirmation-'+mode+'-desktop.png',fullPage:true});
 }
 return {independentZoneCases:results.length,outlookMarkerSimulations:markers};
}
