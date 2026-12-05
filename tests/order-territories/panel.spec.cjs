const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),path=require('node:path');
require('../../cronox-backend/node_modules/ts-node').register({project:path.resolve('cronox-backend/tsconfig.json'),transpileOnly:true});
const {PROVINCES,REGIONS}=require('../../cronox-backend/src/admin/map/spain-geography');
const html=fs.readFileSync(path.resolve('cronox-front/admin.html'),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
const amounts={orders:1,units:1,revenueCents:7700,profitCents:4185,costCents:3515};
const zero=()=>({orders:0,units:0,revenueCents:0,profitCents:0,costCents:0});
function fixture(from,to,division,region,provinceId='33'){
 const province=PROVINCES.find(p=>p.id===provinceId);
 const provinces=PROVINCES.map(p=>({...p,...(p.id===provinceId?amounts:zero()),regionName:REGIONS.find(r=>r.id===p.regionId).name}));
 const regions=REGIONS.map(r=>({...r,...(r.id===province.regionId?amounts:zero()),provinces:provinces.filter(p=>p.regionId===r.id),unassignedProvince:zero()}));
 const matching=region===(division==='provinces'?provinceId:province.regionId);
 return{division,provinces,regions,communityOnly:[],groups:[{id:'unknownSpain',name:'Sin asignar · España',...zero()},{id:'foreign',name:'Fuera de España',...zero()},{id:'unresolved',name:'Sin asignar · País',...zero()}],identified:amounts,total:amounts,orders:matching?[{id:49,paidAt:'2026-11-27T07:41:45Z',province:province.name,...amounts,available:true,territoryRevision:1,territorialReason:'Provincia resuelta por código postal; texto provincial no reconocido'}]:[],warnings:[],basis:'Destino histórico del pedido; costes históricos; Europe/Madrid.',reconciliation:{grossUnits:1,returnedUnits:0,financePeriod:amounts,revenueDifferenceCents:0},pagination:{page:1,pages:1,total:matching?1:0},range:{from,to}};
}
async function setup(page,from,to,real){
 let provinceId='33';const writes=[];
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());if(url.hostname!=='127.0.0.1')return route.abort();
  if(url.pathname==='/admin.html')return route.fulfill({contentType:'text/html',body:html});
  if(url.pathname==='/api/admin/map/orders/49/territory'){
   if(real)throw Error('Real review reports are strictly read-only');
   const body=route.request().postDataJSON();writes.push(body);provinceId=body.provinceId;
   return route.fulfill({json:{orderId:49,revision:2}});
  }
  if(url.pathname==='/api/admin/map'){
   const division=url.searchParams.get('division'),from=url.searchParams.get('from'),to=url.searchParams.get('to');
   const body=real?JSON.parse(fs.readFileSync(path.resolve(process.env.CRONOX_MAP_REVIEW_REPORTS,`${from.endsWith('01-01')?'year':'order49'}-${division}.json`),'utf8')):fixture(from,to,division,url.searchParams.get('region'),provinceId);
   return route.fulfill({json:body});
  }
  if(url.pathname.startsWith('/api/'))throw Error('Unexpected API request');
  return route.continue();
 });
 await page.goto(`/admin.html#section-map?from=${from}&to=${to}&preset=custom&division=provinces&region=33`);
 await page.evaluate(()=>{
  document.documentElement.dataset.adminTheme='dark';document.body.hidden=false;
  document.documentElement.removeAttribute('data-admin-auth-state');
  document.getElementById('adminShell').hidden=false;document.getElementById('adminAuthCheck').hidden=true;
  for(const section of document.querySelectorAll('section.admin-section'))section.hidden=section.id!=='section-map';
  document.getElementById('section-map').hidden=false;
  window.CRONOX_API={getCsrfHeaders:async()=>({'x-csrf-token':'isolated-fixture'})};
 });
 await page.addScriptTag({url:'/assets/admin-map.js'});
 await page.evaluate(()=>window.CRONOX_MAP.load());
 await expect(page.locator('.map-detail [data-order="49"]')).toBeVisible();
 return writes;
}
for(const width of [1440,390])for(const period of ['order49','year'])test(`map ${period}, all divisions and metrics at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 const from=period==='year'?'2026-01-01':'2026-11-27',to=period==='year'?'2026-12-04':'2026-11-27';
 await setup(page,from,to,!!process.env.CRONOX_MAP_REVIEW_REPORTS);
 if(period==='year'){
  await page.locator('[name=preset]').selectOption('year');
  await expect(page.locator('[name=from]')).toHaveValue('2026-01-01');
 }
 for(const [division,id] of [['provinces','33'],['communities','03']]){
  await page.locator('[name=division]').selectOption(division);
  await expect(page.locator('.map-regions-table tbody tr')).toHaveCount(division==='provinces'?52:19);
  await page.locator(`.map-regions-table [data-select="${id}"]`).click();
  await expect(page.locator('.map-detail')).toContainText('Asturias');
  await expect(page.locator('.map-detail [data-order="49"]')).toBeVisible();
  for(const metric of ['orders','units','revenueCents','profitCents']){
   await page.locator('[name=metric]').selectOption(metric);
   await expect(page.locator('.map-graphic [data-region]')).toHaveCount(division==='provinces'?52:19);
  }
  await expect(page.locator('.map-detail')).toContainText('77,00');
  await expect(page.locator('.map-detail')).toContainText('41,85');
  await page.locator('.map-panel.map-cartography').scrollIntoViewIfNeeded();
  const out=path.resolve('output/playwright/order-territories');fs.mkdirSync(out,{recursive:true});
  await page.screenshot({path:path.join(out,`${process.env.CRONOX_MAP_REVIEW_REPORTS?'real-readonly':'fixture'}-${period}-${division}-${width}.png`)});
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('manual correction uses a separate metadata endpoint on isolated fixture only',async({page})=>{
 const writes=await setup(page,'2026-11-27','2026-11-27',false);
 await page.getByRole('button',{name:'Corregir destino',exact:true}).click();
 await page.getByRole('combobox',{name:'Destino',exact:true}).selectOption('28');
 await page.getByRole('button',{name:'Guardar corrección',exact:true}).click();
 await expect(page.locator('.map-territory-dialog')).toHaveCount(0);
 expect(writes).toEqual([{revision:1,group:'identified',provinceId:'28'}]);
 await page.locator('.map-regions-table [data-select="28"]').click();
 await expect(page.locator('.map-detail')).toContainText('Madrid');
 await expect(page.locator('.map-detail [data-order="49"]')).toBeVisible();
});
