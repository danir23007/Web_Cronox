'use strict';
// Dedicated data-only maintenance: no Nest app, payment calls, mail or workers.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const backend = path.resolve(__dirname, '..');
const production = process.argv.includes('--production'),
  apply = process.argv.includes('--apply');
const expected = process.argv
  .find((arg) => arg.startsWith('--expected-plan='))
  ?.split('=')[1];
async function main() {
  let env;
  if (production) {
    const deployment = require('dotenv').parse(
      fs.readFileSync(path.join(backend, '.env')),
    );
    const url = new URL(deployment.DATABASE_URL);
    if (
      !url.hostname.endsWith('.supabase.co') &&
      !url.hostname.endsWith('.supabase.com')
    )
      throw Error('PRODUCTION_DATABASE_NOT_SUPABASE');
    if (
      !url.hostname.includes('frqlgocxnyppzdgxxjuq') &&
      !decodeURIComponent(url.username).includes('frqlgocxnyppzdgxxjuq')
    )
      throw Error('PRODUCTION_PROJECT_MISMATCH');
    env = { DATABASE_URL: url.href, DIRECT_URL: url.href };
  } else env = require('./start-local.cjs').loadLocalEnvironment();
  Object.assign(process.env, env, {
    EMAIL_ENABLED: 'false',
    BACKGROUND_JOBS_ENABLED: 'false',
  });
  require('ts-node').register({
    project: path.join(backend, 'tsconfig.json'),
    transpileOnly: true,
  });
  const { PrismaClient } = require('@prisma/client');
  const connection = new URL(env.DATABASE_URL);
  if (!apply) {
    connection.searchParams.set(
      'options',
      '-c default_transaction_read_only=on',
    );
    connection.searchParams.set('connection_limit', '1');
  }
  const db = new PrismaClient({
    datasources: { db: { url: connection.href } },
  });
  const {
    inspectTerritories,
    applyTerritoryPlan,
  } = require('../src/admin/map/reconcile-territories');
  const original = execFileSync(
    'git',
    ['show', 'HEAD:cronox-backend/src/admin/map/spain-geography.ts'],
    { cwd: backend, encoding: 'utf8' },
  );
  const baseline = { exports: {}, Intl };
  vm.runInNewContext(
    require('typescript').transpileModule(original, {
      compilerOptions: { module: 1 },
    }).outputText,
    baseline,
  );
  const before = baseline.exports.classifyShipping;
  try {
    const plan = await db.$transaction(
      async (tx) => {
        await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
        return inspectTerritories(tx, before);
      },
      { isolationLevel: 'RepeatableRead', timeout: 60000 },
    );
    const report = {
      scope: production ? 'production' : 'local',
      mode: apply ? 'apply' : 'preview',
      plan: plan.digest,
      planned: plan.rows.length,
      preserved: plan.preserved,
      missingArchives: plan.missingArchives.length,
      reassigned: plan.rows.filter(
        (r) =>
          r.before.group !== r.after.group ||
          r.before.provinceId !== r.after.provinceId,
      ).length,
      unassigned: plan.rows.filter((r) =>
        ['unknownSpain', 'unresolved'].includes(r.after.group),
      ).length,
      foreign: plan.rows.filter((r) => r.after.group === 'foreign').length,
      order49: plan.order49,
    };
    if (process.argv.includes('--reports')) {
      if (apply) throw Error('REPORT_MODE_IS_READ_ONLY');
      const { AdminMapService } = require('../src/admin/map/admin-map.service'),
        {
          AdminFinanceService,
        } = require('../src/admin/finance/admin-finance.service');
      const {
        FinanceQuery,
      } = require('../src/admin/finance/admin-finance.controller');
      const {
        madridDate,
      } = require('../src/admin/finance/financial-calculations');
      const archived = await db.financeArchive.findUniqueOrThrow({
        where: { orderId: 49 },
        select: { paidDate: true },
      });
      const day = archived.paidDate.toISOString().slice(0, 10),
        today = madridDate(new Date());
      report.localCodeAgainstProductionReadOnly = [];
      const output = path.resolve(
        backend,
        '../output/playwright/order-territories',
      );
      fs.mkdirSync(output, { recursive: true });
      for (const [name, from, to] of [
        ['order49', day, day],
        ['year', today.slice(0, 4) + '-01-01', today],
      ]) {
        const finance = await new AdminFinanceService(db).getReport(
          Object.assign(new FinanceQuery(), { from, to }),
        );
        for (const division of ['provinces', 'communities']) {
          const map = await new AdminMapService(db).getReport({
            from,
            to,
            division,
            region: division === 'provinces' ? '33' : '03',
            page: 1,
          });
          if (
            map.total.revenueCents !== finance.totals.revenueCents ||
            map.total.profitCents !== finance.totals.profitCents ||
            map.total.units !==
              finance.totals.unitsSold - finance.totals.unitsReturned
          )
            throw Error('MAP_FINANCE_RECONCILIATION_FAILED');
          const territory =
            division === 'provinces'
              ? map.provinces.find((p) => p.id === '33')
              : map.regions.find((r) => r.id === '03');
          report.localCodeAgainstProductionReadOnly.push({
            name,
            from,
            to,
            division,
            territory: {
              orders: territory.orders,
              units: territory.units,
              revenueCents: territory.revenueCents,
              profitCents: territory.profitCents,
            },
            totals: map.total,
            order49InDetail: map.orders.some((o) => o.id === 49),
            financeMatches: true,
          });
          fs.writeFileSync(
            path.join(output, `${name}-${division}.json`),
            JSON.stringify(map, null, 2),
          );
        }
        fs.writeFileSync(
          path.join(output, `${name}-finance.json`),
          JSON.stringify(finance, null, 2),
        );
      }
    }
    if (apply) {
      if (!expected || expected !== plan.digest)
        throw Error('REVIEWED_PLAN_REQUIRED');
      // Protect every operational row and all financial values; only codes and
      // financial archive revisions/audit entries may change.
      const result = await db.$transaction(
        async (tx) => {
          const fingerprint = async () =>
            tx.$queryRawUnsafe(`SELECT
          (SELECT md5(coalesce(jsonb_agg(to_jsonb(o) ORDER BY id)::text,'[]')) FROM "Order" o) AS orders,
          (SELECT md5(coalesce(jsonb_agg(to_jsonb(i) ORDER BY id)::text,'[]')) FROM "OrderItem" i) AS items,
          (SELECT md5(coalesce(jsonb_agg(to_jsonb(f) ORDER BY "itemId")::text,'[]')) FROM "OrderItemFinancial" f) AS costs,
          (SELECT md5(coalesce(jsonb_agg(to_jsonb(v) ORDER BY id)::text,'[]')) FROM "ProductVariant" v) AS stock,
          (SELECT md5(coalesce(jsonb_agg(to_jsonb(s) ORDER BY id)::text,'[]')) FROM "InventoryLotSlice" s) AS slices,
          (SELECT md5(coalesce(jsonb_agg(to_jsonb(a) ORDER BY id)::text,'[]')) FROM "InventoryLotAllocation" a) AS allocations,
          (SELECT md5(coalesce(jsonb_agg(to_jsonb(e) ORDER BY id)::text,'[]')) FROM "StripeWebhookEvent" e) AS payments,
          (SELECT md5(coalesce(jsonb_agg(to_jsonb(e) ORDER BY id)::text,'[]')) FROM "CheckoutEffect" e) AS effects,
          (SELECT md5(coalesce(jsonb_agg(to_jsonb(e) ORDER BY id)::text,'[]')) FROM "EmailDelivery" e) AS email,
          (SELECT md5(coalesce(jsonb_agg(to_jsonb(q) ORDER BY "userId")::text,'[]')) FROM "CircleReconciliationQueue" q) AS business_queue,
          (SELECT md5(coalesce(jsonb_agg(snapshot-'shippingTerritory' ORDER BY "orderId")::text,'[]')) FROM "FinanceArchive") AS finance`);
          const prior = await fingerprint();
          const changed = await applyTerritoryPlan(tx, plan);
          const after = await fingerprint();
          if (JSON.stringify(prior) !== JSON.stringify(after))
            throw Error('PROTECTED_DATA_CHANGED');
          const second = await inspectTerritories(tx, before);
          if (second.rows.length) throw Error('RECONCILIATION_NOT_IDEMPOTENT');
          return {
            ...changed,
            secondPassChanges: second.rows.length,
            protectedDataUnchanged: true,
            order49: second.order49,
          };
        },
        { isolationLevel: 'Serializable', timeout: 60000 },
      );
      Object.assign(report, result);
    }
    const target = path.resolve(
      backend,
      '../output/playwright/order-territories',
      `${production ? 'production' : 'local'}-${apply ? 'applied' : 'preview'}.json`,
    );
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await db.$disconnect();
  }
}
main().catch((error) => {
  console.error(
    error.message.replace(/postgres(?:ql)?:\/\/\S+/g, '[redacted]'),
  );
  process.exitCode = 1;
});
