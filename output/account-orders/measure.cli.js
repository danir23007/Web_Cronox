async (page) => {
 await page.setViewportSize({width:320,height:1000});await page.setExtraHTTPHeaders({'X-Fixture-Case':'one'});await page.goto('http://127.0.0.1:43128/profile.html');await page.locator('.account-order').waitFor();await page.evaluate(()=>document.fonts.ready);
 return await page.locator('.order-field-value').evaluateAll(xs=>xs.map(x=>({text:x.textContent,height:x.getBoundingClientRect().height,width:x.getBoundingClientRect().width,lineHeight:getComputedStyle(x).lineHeight,fontSize:getComputedStyle(x).fontSize})));
}
