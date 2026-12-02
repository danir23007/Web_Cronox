const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const normalize=s=>s.replace(/\r\n/g,'\n');
(async()=>{
 const assets=['/assets/profile.js?v=40','/assets/profile-orders.css?v=1'];
 const results=await Promise.all(['cronox.es','www.cronox.es'].flatMap(host=>assets.map(async asset=>{
  const r=await fetch('https://'+host+asset,{headers:{'Cache-Control':'no-cache'}});assert.equal(r.status,200);
  const remote=normalize(await r.text()),local=normalize(fs.readFileSync(path.resolve(__dirname,'../../cronox-front','.'+asset.split('?')[0]),'utf8'));
  assert.equal(remote,local,'Deployed source mismatch: '+asset);
  return{url:r.url,status:r.status,sha256:crypto.createHash('sha256').update(remote).digest('hex'),matchesCommit:true};
 })));
 for(const host of ['cronox.es','www.cronox.es']){
  const profile=await fetch('https://'+host+'/cuenta',{headers:{'Cache-Control':'no-cache'}});assert.equal(profile.status,200);
  const html=await profile.text();assert(html.includes('assets/profile-orders.css?v=1'));assert(html.includes('assets/profile.js?v=40'));assert(html.includes('class="account-orders"'));
  for(const resource of ['/api/me/orders','/api/me/orders/49/tracking']){const r=await fetch('https://'+host+resource);assert.equal(r.status,401);results.push({url:r.url,status:r.status,anonymousAccessRejected:true});}
  for(const resource of ['/api/health','/api/ready']){const r=await fetch('https://'+host+resource);assert.equal(r.status,200);results.push({url:r.url,status:r.status});}
 }
 fs.writeFileSync(__dirname+'/public-verification.json',JSON.stringify(results,null,2));console.log(JSON.stringify({assetChecks:4,sourceMatchesCommit:true,accountPage:200,anonymousOrdersAndTracking:401,health:200}));
})().catch(e=>{console.error(e.message);process.exitCode=1});
