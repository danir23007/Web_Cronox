'use strict';
// Real PostgreSQL with synthetic data; no payment provider, mail or real sales.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { Client } = require('pg'), { randomUUID, createHash } = require('node:crypto'), { spawnSync } = require('node:child_process');
const { loadLocalEnvironment, ensureLocalPostgres } = require('./start-local.cjs');
const backend = path.resolve(__dirname,'..'), name = 'cronox_payment_test_' + randomUUID().replace(/-/g,'');
const result = { checks:[], cleanedUp:false };
async function main() {
  const env = loadLocalEnvironment(); ensureLocalPostgres(env);
  const source = new URL(env.DATABASE_URL); assert.ok(['localhost','127.0.0.1','[::1]'].includes(source.hostname));
  const control = new Client({connectionString:source.href}); let created=false,db;
  try {
    await control.connect();
    assert.ok(['127.0.0.1','::1'].includes((await control.query('SELECT host(inet_server_addr()) AS host')).rows[0].host));
    await control.query(`CREATE DATABASE "${name}" TEMPLATE template0`); created=true;
    const target=new URL(source);target.pathname='/'+name;target.search='';
    const local={...env,DATABASE_URL:target.href,DIRECT_URL:target.href,USER_NUMBERING_DATABASE_URL:target.href};
    const sql=new Client({connectionString:target.href});await sql.connect();
    try {
      await sql.query('CREATE EXTENSION pg_trgm');
      const pushed=spawnSync(process.execPath,[require.resolve('prisma/build/index.js'),'db','push','--skip-generate'],{cwd:backend,env:local,encoding:'utf8',windowsHide:true});
      assert.equal(pushed.status,0,'Disposable schema failed');
      await sql.query(fs.readFileSync(path.join(backend,'prisma/migrations/20261002120000_permanent_visitor_finance_history/migration.sql'),'utf8'));
    } finally {await sql.end();}
    require('../test/test-environment.cjs').installTestEnvironment({overrides:{...local,EMAIL_ENABLED:'false',BACKGROUND_JOBS_ENABLED:'false',CRONOX_ROUTE_SMOKE_MODE:'true'}});
    require('ts-node').register({project:path.join(backend,'tsconfig.json'),transpileOnly:true});
    const { PrismaClient, Prisma }=require('@prisma/client');db=new PrismaClient();await db.$connect();
    const {AdminFinanceService}=require('../src/admin/finance/admin-finance.service');
    const {FinanceQuery}=require('../src/admin/finance/admin-finance.controller');
    const actor=await db.user.create({data:{email:'payment-audit@test.invalid',role:'SUPERADMIN'}});
    const product=await db.product.create({data:{name:'Synthetic original',slug:'payment-audit',price:999999,variants:{create:{size:'M',sku:'PAYMENT-AUDIT',stockQty:0}}},include:{variants:true}});
    const variantId=product.variants[0].id, paidAt=new Date('2026-03-28T23:00:00Z');
    const money=n=>new Prisma.Decimal(n).div(100).toFixed(2);
    async function sale(patch={},single=false) {
      const amounts=single?[3000]:[2000,500],quantities=single?[3]:[2,1],discount=single?0:101,shipping=single?0:201;
      return db.order.create({data:{customerEmail:'synthetic@test.invalid',source:'IN_PERSON_ADMIN',status:'PAID',paidAt,purchasedAt:paidAt,paymentMethod:'OTHER',currency:'EUR',subtotal:money(amounts.reduce((n,x)=>n+x,0)),taxRate:'.21',taxAmount:'4.16',shippingCost:shipping,discountCents:discount,total:money(amounts.reduce((n,x)=>n+x,0)-discount+shipping),...patch,
        items:{create:amounts.map((amount,i)=>({productId:product.id,variantId,title:'Original historical',quantity:quantities[i],unitPrice:money(amount/quantities[i]),lineTotal:money(amount),financialSnapshot:{create:{unitCostCents:200,productName:'Original historical'}}}))}}});
    }
    const web=await sale({source:'ONLINE',provider:'stripe',providerRef:'pi_bizum',paymentMethod:'STRIPE'});
    const cash=await sale({paymentMethod:'CASH'});
    const registered=await sale({paymentMethod:'OTHER'});
    await db.registerSale.create({data:{key:'isolated-register-key',requestHash:'hash',orderId:registered.id,paymentMethod:'BIZUM',paymentChannel:'BIZUM_EXTERNAL',confirmedById:actor.id,receipt:{}}});
    await sale({paymentMethod:null}); await sale({paymentMethod:'BANK_TRANSFER'});
    const linked=await sale({paymentMethod:'EXTERNAL_CARD'});
    const refunded=await sale({source:'ONLINE',provider:'stripe',providerRef:'pi_refund',paymentMethod:'STRIPE',paidAt:new Date('2026-03-29T21:59:59.999Z')},true);
    await sale({status:'PENDING',paidAt:null,purchasedAt:null});
    await sale({status:'CANCELLED',paidAt:null,purchasedAt:null});
    await sale({paidAt:new Date('2026-03-29T22:00:00Z'),purchasedAt:new Date('2026-03-29T22:00:00Z')});
    await sale({currency:'USD'});
    const event=async(id,type,ref,date,patch={})=>db.stripeWebhookEvent.upsert({where:{id},create:{id,type,paymentIntentId:ref,status:'PROCESSED',occurredAt:new Date(date),...patch},update:{status:'PROCESSED'}});
    await event('evt_bizum','charge.succeeded','pi_bizum',paidAt,{payload:{data:{object:{payment_method_details:{type:'bizum'},payment_method_types:['card','bizum']}}}});
    await event('evt_bizum_success','payment_intent.succeeded','pi_bizum',paidAt);
    await event('evt_bizum_success','payment_intent.succeeded','pi_bizum',paidAt);
    await event('evt_bizum_retry','payment_intent.succeeded','pi_bizum',paidAt);
    await event('evt_card','charge.succeeded','pi_refund',paidAt,{payload:{data:{object:{payment_method_details:{type:'card'}}}}});
    for (const [id,amount,date] of [['refund1',500,'2026-03-30T12:00Z'],['refund1-retry',500,'2026-03-30T12:00Z'],['refund2',3000,'2026-03-31T12:00Z'],['refund2-retry',3000,'2026-03-31T12:00Z']])
      await event(id,'charge.refunded','pi_refund',date,{refundCumulativeCents:amount});
    await db.order.update({where:{id:refunded.id},data:{status:'REFUNDED'}});
    const point=await db.salePoint.create({data:{name:'Isolated point',type:'EVENT',provinceId:'33'}});
    const otherPoint=await db.salePoint.create({data:{name:'Empty isolated point',type:'EVENT'}});
    const pointEntry=async(saleId,kind,lines,date=paidAt,expenseCents=0)=>db.pointEntry.create({data:{pointId:point.id,saleId,kind,lines,occurredAt:new Date(date),actorId:actor.id,requestKey:randomUUID(),requestHash:'hash',description:'Synthetic',expenseCents}});
    const delta=amount=>({productId:product.id,variantId,name:'Original historical',size:'M',revenueCents:amount,costCents:200,commissionCents:100,unitsSold:1,unitsReturned:0});
    const pointLinked=await db.pointSale.create({data:{pointId:point.id,orderId:linked.id,soldAt:paidAt,state:{paymentMethod:'EXTERNAL_CARD'}}});
    await pointEntry(pointLinked.id,'SALE',[delta(2399)]);
    const legacyPoint=await db.pointSale.create({data:{pointId:point.id,soldAt:paidAt,state:{paymentMethod:''}}});
    await pointEntry(legacyPoint.id,'SALE',[delta(1000),delta(800)]);
    await pointEntry(legacyPoint.id,'RETURN',[{...delta(-600),costCents:0,commissionCents:0,unitsSold:0,unitsReturned:1}],'2026-03-30T12:00Z');
    await pointEntry(null,'EXPENSE',[],paidAt,400);
    await db.order.update({where:{id:cash.id},data:{status:'CANCELLED',voidedAt:new Date('2026-04-01T10:00Z')}});
    const fingerprint=async()=>createHash('sha256').update(JSON.stringify(await Promise.all([db.order.findMany({orderBy:{id:'asc'}}),db.orderItem.findMany({orderBy:{id:'asc'}}),db.pointEntry.findMany({orderBy:{id:'asc'}}),db.financeArchive.findMany({orderBy:{orderId:'asc'}}),db.productVariant.findMany({orderBy:{id:'asc'}})]))).digest('hex');
    const before=await fingerprint(), service=new AdminFinanceService(db);
    async function report(patch={}) {
      const query=Object.assign(new FinanceQuery(),{from:'2026-03-29',to:'2026-03-29',...patch});
      const value=await service.getReport(query);
      assert.equal(value.registerPayments.length,4);
      assert.equal(value.registerPayments.reduce((n,r)=>n+r.salesCount,0),value.salesCount);
      assert.equal(value.registerPayments.some(r=>r.totalCents===null)?null:value.registerPayments.reduce((n,r)=>n+r.totalCents,0),value.totals.revenueCents);
      assert.equal(value.paymentReconciliation.salesCountDifference,0);
      return value;
    }
    const all=await report();assert.equal(all.salesCount,8);assert.equal(all.totals.revenueCents,19194);
    assert.deepEqual(all.registerPayments,[{method:'EXTERNAL_STRIPE',salesCount:2,totalCents:5399},{method:'BIZUM',salesCount:2,totalCents:4798},{method:'CASH',salesCount:1,totalCents:2399},{method:'OTHER',salesCount:3,totalCents:6598}]);
    const sources=await Promise.all(['web','manual','points'].map(source=>report({source})));
    assert.equal(sources.reduce((n,r)=>n+r.salesCount,0),all.salesCount);
    assert.equal(sources.reduce((n,r)=>n+r.totals.revenueCents,0),all.totals.revenueCents);
    assert.equal((await report({source:'points',pointId:point.id})).salesCount,2);
    assert.equal((await report({source:'points',pointId:otherPoint.id})).salesCount,0);
    assert.equal((await report({currency:'USD'})).salesCount,1);
    assert.equal((await report({currency:'USD'})).totals.revenueCents,2399);
    assert.equal((await report({from:'2026-03-30',to:'2026-03-30'})).totals.revenueCents,1299); // next-day sale 2399, provider refund -500 and point return -600
    const full=await report({from:'2026-03-31',to:'2026-03-31'});assert.equal(full.salesCount,0);assert.equal(full.totals.revenueCents,-2500);
    const voided=await report({from:'2026-04-01',to:'2026-04-01'});assert.equal(voided.salesCount,0);assert.equal(voided.totals.revenueCents,-2399);
    assert.equal((await report({search:'NO-MATCH'})).registerPayments.reduce((n,r)=>n+r.totalCents,0),19194);
    assert.equal(await fingerprint(),before,'Reports must not change any business rows');
    await db.order.update({where:{id:web.id},data:{status:'SHIPPED'}});
    assert.equal((await report()).salesCount,8);assert.equal((await report()).totals.revenueCents,19194);
    result.checks.push('Four categories reconcile 8 unique multi-line sales; actual Stripe Bizum; empty/unknown legacy methods; register/order/point linked sale counted once; repeated webhook id and cumulative refunds do not duplicate amounts');
    result.checks.push('Origins and individual points partition totals; USD isolated from EUR; full Madrid DST day includes both endpoints correctly; partial/full refunds, point return and manual void use dated historical amounts; search affects products only; logistics changes preserve revenue');
    // Verify that repeated read-only calculations do not alter any business row.
    const stable=await fingerprint();await report();await report({aggregation:'months'});assert.equal(await fingerprint(),stable);
    result.readsPreserveBusinessRows=true;
  } finally {
    if(db)await db.$disconnect();if(created){await control.query(`DROP DATABASE "${name}" WITH (FORCE)`);result.cleanedUp=true;}await control.end();
    const out=path.resolve(backend,'../output/playwright/payment-breakdown');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'db-results.json'),JSON.stringify(result,null,2));
  }
  console.log(JSON.stringify(result,null,2));
}
main().catch(error=>{console.error(error.message.replace(/postgres(?:ql)?:\/\/\S+/g,'[redacted]'));process.exitCode=1;});
