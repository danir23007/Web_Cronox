'use strict';
// Data-only report, enforced read-only connection. No Nest app or workers.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const backend = path.resolve(__dirname, '..');
async function main() {
  const production = process.argv.includes('--production');
  const config = production ? require('dotenv').parse(fs.readFileSync(path.join(backend, '.env'))) : require('./start-local.cjs').loadLocalEnvironment();
  const url = new URL(config.DATABASE_URL);
  if (production) {
    assert.ok(url.hostname.endsWith('.supabase.co') || url.hostname.endsWith('.supabase.com'));
    assert.ok(url.hostname.includes('frqlgocxnyppzdgxxjuq') || decodeURIComponent(url.username).includes('frqlgocxnyppzdgxxjuq'));
  } else assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname));
  url.searchParams.set('options','-c default_transaction_read_only=on');
  url.searchParams.set('connection_limit','1');
  Object.assign(process.env, { DATABASE_URL:url.href, DIRECT_URL:url.href, EMAIL_ENABLED:'false', BACKGROUND_JOBS_ENABLED:'false' });
  require('ts-node').register({ project:path.join(backend,'tsconfig.json'), transpileOnly:true });
  const { PrismaClient } = require('@prisma/client');
  const { AdminFinanceService } = require('../src/admin/finance/admin-finance.service');
  const { FinanceQuery } = require('../src/admin/finance/admin-finance.controller');
  const db = new PrismaClient({ datasources:{ db:{ url:url.href } } });
  // Poolers may drop startup options. Enforce and verify on every transaction.
  const readonly = { $transaction: (work, options) => db.$transaction(async tx => {
    await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
    assert.equal((await tx.$queryRawUnsafe('SHOW transaction_read_only'))[0].transaction_read_only,'on');
    return work(tx);
  }, options) };
  const out = path.resolve(backend,'../output/playwright/payment-breakdown'); fs.mkdirSync(out,{recursive:true});
  const summaries = [];
  try {
    const points = await readonly.$transaction(tx=>tx.salePoint.findMany({select:{id:true}}));
    for (const [name,from,to] of [['capture','2026-11-05','2026-12-04'],['year','2026-01-01','2026-12-04']]) {
      for (const filters of [{source:'all'},{source:'web'},{source:'manual'},{source:'points'},...points.map(p=>({source:'points',pointId:p.id}))]) {
        const query = Object.assign(new FinanceQuery(),{from,to,...filters});
        const report = await new AdminFinanceService(readonly).getReport(query);
        assert.equal(report.registerPayments.length,4);
        assert.equal(report.registerPayments.reduce((n,r)=>n+r.salesCount,0),report.salesCount);
        const revenue = report.registerPayments.some(r=>r.totalCents===null)?null:report.registerPayments.reduce((n,r)=>n+r.totalCents,0);
        assert.equal(revenue,report.totals.revenueCents);
        if (filters.source==='all') fs.writeFileSync(path.join(out,`${production?'production-readonly':'local'}-${name}.json`),JSON.stringify(report,null,2));
        summaries.push({name,from,to,...filters,currency:report.currency,salesCount:report.salesCount,revenueCents:report.totals.revenueCents,registerPayments:report.registerPayments,reconciliation:report.paymentReconciliation});
      }
    }
    fs.writeFileSync(path.join(out,`${production?'production-readonly':'local'}-summary.json`),JSON.stringify(summaries,null,2));
    console.log(JSON.stringify({scope:production?'LOCAL_CODE_AGAINST_PRODUCTION_READ_ONLY':'LOCAL',summaries},null,2));
  } finally { await db.$disconnect(); }
}
main().catch(error=>{console.error(error.message.replace(/postgres(?:ql)?:\/\/\S+/g,'[redacted]'));process.exitCode=1;});
