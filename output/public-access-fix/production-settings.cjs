const fs=require('node:fs'),cp=require('node:child_process');
const apply=process.argv[2]==='apply';
const code=`
const fs=require('node:fs'),assert=require('node:assert/strict');
const env=require('dotenv').parse(fs.readFileSync('.env'));
const target=new URL(env.DATABASE_URL);
if(!target.hostname.endsWith('.supabase.com')||!decodeURIComponent(target.username).includes('frqlgocxnyppzdgxxjuq'))throw Error('UNEXPECTED_TARGET');
const {PrismaClient}=require('@prisma/client');const db=new PrismaClient({datasources:{db:{url:env.DATABASE_URL}}});
async function snapshot(tx){
 const gate=await tx.keyScreenSettings.findUnique({where:{id:'global'}});
 const campaign=await tx.blackFridaySettings.findUnique({where:{id:'global'}});
 const mail={
  deliveries:await tx.emailDelivery.groupBy({by:['purpose','status'],_count:true}),
  newsletterJobs:await tx.newsletterMailJob.groupBy({by:['kind','status'],_count:true}),
  mailboxSends:await tx.mailboxSend.groupBy({by:['status'],_count:true}),
  registrations:await tx.preRegistration.count(),
  claimed:await tx.preRegistration.count({where:{launchClaimedAt:{not:null}}}),
  sent:await tx.preRegistration.count({where:{launchSentAt:{not:null}}}),
 };
 return{gate,campaign,mail};
}
(async()=>{try{
 const result=await db.$transaction(async tx=>{
  ${apply ? `await tx.$queryRawUnsafe('SELECT id FROM "KeyScreenSettings" WHERE id=$1 FOR UPDATE','global');` : `await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');`}
  const before=await snapshot(tx);
  const triggers=await tx.$queryRawUnsafe(\`SELECT tgname FROM pg_trigger WHERE tgrelid='public."KeyScreenSettings"'::regclass AND NOT tgisinternal AND tgenabled<>'D'\`);
  ${apply ? `assert.equal(triggers.length,0,'UNREVIEWED_DATABASE_TRIGGER');
  await tx.keyScreenSettings.update({where:{id:'global'},data:{enabled:false,updatedBy:null,...(before.gate.launchStatus==='ARMED'?{launchStatus:'PENDING',launchArmedAt:null}:{})}});
  const after=await snapshot(tx);
  assert.deepEqual(after.campaign,before.campaign,'BLACK_FRIDAY_CHANGED');
  assert.deepEqual(after.mail,before.mail,'MAIL_STATE_CHANGED');
  assert.equal(after.gate.enabled,false);
  assert.equal(after.gate.activeScreenId,before.gate.activeScreenId);
  return{before,after,triggers,mailUnchanged:true,campaignUnchanged:true};` : `return{before,triggers};`}
 },{timeout:30000,isolationLevel:'RepeatableRead'});
 console.log(JSON.stringify(result));
}finally{await db.$disconnect()}})().catch(e=>{console.error(e.code||e.message||e.name);process.exitCode=1});`;
const r=cp.spawnSync('ssh',['-i','C:/Users/danir/.ssh/cronox_deploy','-p','22','-o','BatchMode=yes','-o','IdentitiesOnly=yes','-o','StrictHostKeyChecking=yes','-o','UserKnownHostsFile=.github/ssh/known_hosts','deploy@69.62.109.75','cd /var/www/cronox/Web_Cronox/cronox-backend && node'],{input:code,encoding:'utf8',windowsHide:true,timeout:60000});
if(r.status!==0){console.error(r.stderr);process.exit(1)}
const data=JSON.parse(r.stdout);fs.writeFileSync('output/public-access-fix/'+(apply?'controlled-opening':'before')+'.private.json',JSON.stringify(data,null,2));
console.log(JSON.stringify(data,null,2));
