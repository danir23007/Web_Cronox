async (page) => {
 await page.evaluate(()=>{document.querySelector('.order-summary').style.gridTemplateColumns='.75fr 1.15fr 1.3fr 1.2fr';document.querySelector('[data-label="Fecha"] .order-field-value').style.fontSize='12px';document.querySelector('.order-total .order-field-value').style.fontSize='17px';});
 return await page.locator('.order-field-value').evaluateAll(xs=>xs.map(x=>({text:x.textContent,height:x.getBoundingClientRect().height,width:x.getBoundingClientRect().width,lineHeight:getComputedStyle(x).lineHeight,fontSize:getComputedStyle(x).fontSize})));
}
