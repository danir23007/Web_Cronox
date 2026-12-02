const fs=require('fs'),cp=require('child_process'),assert=require('node:assert/strict'),crypto=require('crypto');
(async()=>{
 const expected='c44ebe0cb7c9d6daf2bf2f61b2e9265edbfbdd70';
 const ssh=cp.spawnSync('ssh',['-i','C:/Users/danir/.ssh/cronox_deploy','-p','22','-o','BatchMode=yes','-o','IdentitiesOnly=yes','-o','StrictHostKeyChecking=yes','-o','UserKnownHostsFile=.github/ssh/known_hosts','deploy@69.62.109.75','git -C /var/www/cronox/Web_Cronox rev-parse HEAD'],{encoding:'utf8',windowsHide:true});
 assert.equal(ssh.status,0);assert.equal(ssh.stdout.trim(),expected);
 const source=cp.spawnSync('git',['show',expected+':cronox-front/assets/black-friday.css'],{encoding:'utf8',windowsHide:true});assert.equal(source.status,0);
 const css=await(await fetch('https://cronox.es/assets/black-friday.css?v=3',{cache:'no-store'})).text();
 const hash=s=>crypto.createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('hex');assert.equal(hash(css),hash(source.stdout));
 const before=JSON.parse(fs.readFileSync('output/bf-mobile/production-before.private.json')).campaign[0];
 const checks=[];
 for(const host of ['cronox.es','www.cronox.es']){
  for(const path of ['/api/health','/api/ready']){const r=await fetch('https://'+host+path);assert.equal(r.status,200);checks.push({host,path,status:r.status});}
  const gate=await(await fetch('https://'+host+'/api/key-screen',{cache:'no-store'})).json();assert.equal(gate.enabled,false);
  const campaign=await(await fetch('https://'+host+'/api/black-friday',{cache:'no-store'})).json();
  for(const key of ['enabled','title','bannerText','startsAt','endsAt','eventText','textColor','backgroundColor'])assert.deepEqual(campaign[key],before[key]);
  const r=await fetch('https://'+host+'/',{cache:'no-store',headers:{Accept:'text/html'}}),html=await r.text();
  assert.equal(r.status,200);assert(!html.includes('data-key-screen-state'));assert(html.includes('black-friday.css?v=3'));assert(html.includes('id="hero"'));
 }
 console.log(JSON.stringify({publishedSha:expected,cssHash:hash(css),cssMatchesCommit:true,preregistrationDisabled:true,campaignUnchanged:true,checks}));
})().catch(e=>{console.error(e.message);process.exitCode=1});
