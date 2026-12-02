async (page) => {
 for(const mode of ['light','dark']){
  await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({colorScheme:mode});
  await page.goto('http://127.0.0.1:43127/output/mail-brand-contrast/ORDER_CONFIRMATION-1.html');
  await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.complete?Promise.resolve():new Promise(r=>{i.onload=r;i.onerror=r}))));
  await page.screenshot({path:'output/mail-brand-contrast/confirmation-'+mode+'-desktop.png',fullPage:true});
 }
 return 'Desktop captures from published snapshots with public production PNGs';
}
