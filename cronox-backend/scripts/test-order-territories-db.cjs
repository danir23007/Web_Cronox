'use strict';
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const { spawnSync } = require('node:child_process'),
  { randomUUID } = require('node:crypto'),
  { Client } = require('pg');
const {
  loadLocalEnvironment,
  ensureLocalPostgres,
} = require('./start-local.cjs');
const backend = path.resolve(__dirname, '..'),
  name = 'cronox_territory_test_' + randomUUID().replace(/-/g, '');
const report = { checks: [], cleanedUp: false };
async function main() {
  const env = loadLocalEnvironment();
  ensureLocalPostgres(env);
  const source = new URL(env.DATABASE_URL);
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(source.hostname));
  const control = new Client({ connectionString: source.href });
  let created = false,
    db;
  try {
    await control.connect();
    await control.query(`CREATE DATABASE "${name}" TEMPLATE template0`);
    created = true;
    const target = new URL(source);
    target.pathname = '/' + name;
    target.search = '?schema=public';
    const local = {
      ...env,
      DATABASE_URL: target.href,
      DIRECT_URL: target.href,
      USER_NUMBERING_DATABASE_URL: target.href,
    };
    const sql = new Client({ connectionString: target.href });
    await sql.connect();
    try {
      await sql.query('CREATE EXTENSION pg_trgm');
      const setup = spawnSync(
        process.execPath,
        [
          require.resolve('prisma/build/index.js'),
          'db',
          'push',
          '--skip-generate',
        ],
        {
          cwd: backend,
          env: local,
          encoding: 'utf8',
          windowsHide: true,
          timeout: 60000,
        },
      );
      assert.equal(setup.status, 0, 'Disposable schema initialization failed');
      await sql.query(
        fs.readFileSync(
          path.join(
            backend,
            'prisma/migrations/20261002120000_permanent_visitor_finance_history/migration.sql',
          ),
          'utf8',
        ),
      );
      const circle = fs.readFileSync(
        path.join(
          backend,
          'prisma/migrations/20261017120000_circle_spend_promotion/migration.sql',
        ),
        'utf8',
      );
      await sql.query(
        circle.slice(
          circle.indexOf(
            'CREATE FUNCTION cronox_enqueue_circle_reconciliation',
          ),
        ),
      );
    } finally {
      await sql.end();
    }
    Object.assign(process.env, local, {
      EMAIL_ENABLED: 'false',
      BACKGROUND_JOBS_ENABLED: 'false',
    });
    require('ts-node').register({
      project: path.join(backend, 'tsconfig.json'),
      transpileOnly: true,
    });
    const { PrismaClient } = require('@prisma/client');
    db = new PrismaClient();
    await db.$connect();
    const {
      classifyShipping,
      PROVINCES,
    } = require('../src/admin/map/spain-geography');
    const { geographySql } = require('../src/admin/map/geography-sql');
    const {
      inspectTerritories,
      applyTerritoryPlan,
    } = require('../src/admin/map/reconcile-territories');
    const { AdminMapService } = require('../src/admin/map/admin-map.service');
    const {
      AdminFinanceService,
    } = require('../src/admin/finance/admin-finance.service');
    const {
      FinanceQuery,
    } = require('../src/admin/finance/admin-finance.controller');
    const map = new AdminMapService(db),
      finance = new AdminFinanceService(db);
    const actor = await db.user.create({
      data: { email: 'territory@test.invalid', role: 'SUPERADMIN' },
    });
    const product = await db.product.create({
      data: {
        name: 'Historical test',
        slug: 'territory-fixture',
        price: 7700,
        variants: { create: { size: 'M', sku: 'TERRITORY-M', stockQty: 0 } },
      },
      include: { variants: true },
    });
    const variantId = product.variants[0].id;
    const address = {
      country: 'España',
      city: 'Oviedo',
      state: 'Oviedo',
      postalCode: '33009',
      line1: 'PRIVATE ADDRESS',
      name: 'PRIVATE RECIPIENT',
    };
    const create = (patch = {}) =>
      db.order.create({
        data: {
          customerEmail: 'guest@test.invalid',
          source: 'ONLINE',
          status: 'PAID',
          paidAt: new Date('2026-11-27T07:41:45Z'),
          shippingAddr: address,
          subtotal: '77',
          total: '77',
          taxRate: '0.21',
          taxAmount: '13.36',
          items: {
            create: {
              productId: product.id,
              variantId,
              title: 'Historical test',
              unitPrice: '77',
              quantity: 1,
              lineTotal: '77',
              financialSnapshot: {
                create: { unitCostCents: 2000, productName: 'Historical test' },
              },
            },
          },
          ...patch,
        },
      });
    await create({ id: 49, userId: actor.id });
    const old = await db.financeArchive.findUniqueOrThrow({
      where: { orderId: 49 },
    });
    assert.equal(old.snapshot.shippingTerritory, undefined);
    const migration = new Client({ connectionString: target.href });
    await migration.connect();
    try {
      await migration.query(geographySql());
    } finally {
      await migration.end();
    }
    const cases = [
      address,
      null,
      {},
      { country: 'ES', province: 'Barcelona', zip: '28001' },
      { country: 'FR', province: 'Madrid', zip: '28001' },
      { country: 'ES', countryCode: 'FR', postalCode: '33009' },
      { country: 'ES', state: 'Canarias', zip: '35001' },
      { country: 'ES', state: 'Andalucía' },
      { country: 'ES', zip: 1001 },
      { zip: '08001', province: 'Barcelona' },
      ...PROVINCES.map((p) => ({ country: 'ES', postalCode: p.id + '001' })),
    ];
    cases.push(
      { country: '-', state: 'Madrid', zip: '28001' },
      { country: 'N/A', state: 'Madrid', zip: '28001' },
      { country: 42, zip: '33009' },
      { country: 'ES', postalCode: 33009, state: 'Oviedo' },
      { country: 'ES', postalCode: 33009, zip: '33009' },
      { country: 'ES', province: 'Barcelona', state: 'Madrid' },
      { country: 'ES', community: 'Andalucía', postalCode: '33009' },
    );
    for (const input of cases) {
      const [row] = await db.$queryRawUnsafe(
        'SELECT cronox_shipping_territory($1::jsonb) AS value',
        JSON.stringify(input),
      );
      assert.deepEqual(row.value, {
        ...classifyShipping(input),
        origin: 'automatic-v1',
      });
      assert.ok(!JSON.stringify(row.value).includes('PRIVATE'));
    }
    report.checks.push(
      'PostgreSQL and TypeScript agree on Oviedo, all 52 INE prefixes, zero-prefixed strings, numeric/incomplete/conflicting destinations, foreign countries and communities; no personal fields archived',
    );
    const pending = await create({
      status: 'PENDING',
      paidAt: null,
      providerRef: 'pi_territory',
      paymentMethod: 'OTHER',
    });
    assert.equal(
      await db.financeArchive.count({ where: { orderId: pending.id } }),
      0,
    );
    await db.order.update({
      where: { id: pending.id },
      data: { status: 'PAID', paidAt: new Date('2026-11-27T07:41:45Z') },
    });
    const captured = await db.financeArchive.findUniqueOrThrow({
      where: { orderId: pending.id },
    });
    assert.equal(captured.snapshot.shippingTerritory.provinceId, '33');
    const event = {
      id: 'evt_territory',
      type: 'payment_intent.succeeded',
      paymentIntentId: 'pi_territory',
      status: 'PROCESSED',
      occurredAt: new Date('2026-11-27T07:41:45Z'),
    };
    await db.stripeWebhookEvent.upsert({
      where: { id: event.id },
      create: event,
      update: event,
    });
    await db.stripeWebhookEvent.upsert({
      where: { id: event.id },
      create: event,
      update: event,
    });
    await db.stripeWebhookEvent.create({
      data: { ...event, id: 'evt_territory_retry' },
    });
    assert.equal(
      await db.financeArchive.count({ where: { orderId: pending.id } }),
      1,
    );
    const bank = await create({ paymentMethod: 'BANK_TRANSFER' });
    assert.equal(
      (
        await db.financeArchive.findUniqueOrThrow({
          where: { orderId: bank.id },
        })
      ).snapshot.shippingTerritory.provinceId,
      '33',
    );
    const query = {
      from: '2026-11-27',
      to: '2026-11-27',
      division: 'provinces',
      region: '33',
      page: 1,
    };
    const first = await map.getReport(query);
    assert.equal(first.total.orders, 3);
    assert.equal(first.total.revenueCents, 23100);
    const archived = await db.financeArchive.findUniqueOrThrow({
      where: { orderId: pending.id },
    });
    for (const status of ['PROCESSING', 'SHIPPED', 'DELIVERED'])
      await db.order.update({ where: { id: pending.id }, data: { status } });
    const shipped = await map.getReport(query);
    assert.deepEqual(shipped.total, first.total);
    assert.deepEqual(
      (
        await db.financeArchive.findUniqueOrThrow({
          where: { orderId: pending.id },
        })
      ).snapshot.shippingTerritory,
      archived.snapshot.shippingTerritory,
    );
    report.checks.push(
      'Guest pending order excluded; server-side confirmed payment captures province before shipping/return page; bank transfer and duplicate events count once; preparation/shipping/delivery preserve totals and destination',
    );
    const plan = await db.$transaction((tx) => inspectTerritories(tx));
    assert.equal(plan.rows.length, 1);
    await db.circleReconciliationQueue.deleteMany();
    const {
      territoryOnlyWrite,
    } = require('../src/admin/map/territory-only-write');
    const observer = new Client({ connectionString: target.href });
    await observer.connect();
    try {
      await assert.rejects(
        db.$transaction(async (tx) => {
          await territoryOnlyWrite(tx, [49], async () => {
            await tx.financeArchive.update({
              where: { orderId: 49 },
              data: {
                snapshot: {
                  ...old.snapshot,
                  shippingTerritory: plan.rows[0].after,
                },
              },
            });
            assert.equal(await tx.circleReconciliationQueue.count(), 1);
            assert.equal(
              (
                await observer.query(
                  'SELECT count(*)::int AS n FROM "CircleReconciliationQueue"',
                )
              ).rows[0].n,
              0,
              'Uncommitted outbox entries must not be visible',
            );
          });
          assert.equal(await tx.circleReconciliationQueue.count(), 0);
          throw Error('ROLLBACK_OBSERVATION');
        }),
        /ROLLBACK_OBSERVATION/,
      );
    } finally {
      await observer.end();
    }
    const fingerprint = JSON.stringify(
      (await db.financeArchive.findUniqueOrThrow({ where: { orderId: 49 } }))
        .snapshot.items,
    );
    const applied = await db.$transaction((tx) => applyTerritoryPlan(tx, plan));
    assert.equal(applied.updated, 1);
    assert.equal(await db.circleReconciliationQueue.count(), 0);
    assert.equal(
      (await db.$transaction((tx) => applyTerritoryPlan(tx, plan))).updated,
      0,
    );
    assert.equal(
      JSON.stringify(
        (await db.financeArchive.findUniqueOrThrow({ where: { orderId: 49 } }))
          .snapshot.items,
      ),
      fingerprint,
    );
    let saved = await db.financeArchive.findUniqueOrThrow({
      where: { orderId: 49 },
    });
    const queued = {
      userId: actor.id,
      version: 7,
      queuedAt: new Date('2026-01-01T00:00:00Z'),
    };
    await db.circleReconciliationQueue.create({ data: queued });
    await map.correctTerritory(
      49,
      { revision: saved.revision, group: 'identified', provinceId: '28' },
      actor.id,
    );
    assert.deepEqual(
      await db.circleReconciliationQueue.findUnique({
        where: { userId: actor.id },
      }),
      queued,
    );
    assert.equal(
      (await db.$transaction((tx) => inspectTerritories(tx))).rows.length,
      0,
    );
    await db.order.update({ where: { id: 49 }, data: { status: 'SHIPPED' } });
    assert.equal(
      (await db.financeArchive.findUniqueOrThrow({ where: { orderId: 49 } }))
        .snapshot.shippingTerritory.provinceId,
      '28',
    );
    await assert.rejects(
      map.correctTerritory(
        49,
        { revision: saved.revision, group: 'identified', provinceId: '33' },
        actor.id,
      ),
    );
    assert.deepEqual(
      (await db.order.findUniqueOrThrow({ where: { id: 49 } })).shippingAddr,
      address,
    );
    report.checks.push(
      'Legacy reconciliation is repeatable with zero second-pass writes; financial lines and original address unchanged; valid manual correction survives reconciliation and logistics updates; stale edits reject',
    );
    const equalReports = async (from = '2026-01-01', to = '2026-12-31') => {
      const m = await map.getReport({ ...query, from, to, region: undefined });
      const f = await finance.getReport(
        Object.assign(new FinanceQuery(), { from, to }),
      );
      assert.equal(m.total.revenueCents, f.totals.revenueCents);
      assert.equal(m.total.profitCents, f.totals.profitCents);
      assert.equal(m.total.units, f.totals.unitsSold - f.totals.unitsReturned);
      return m;
    };
    await equalReports();
    const bankLine = await db.orderItem.findFirstOrThrow({
      where: { orderId: bank.id },
    });
    await db.afterSaleOperation.create({
      data: {
        key: 'isolated-after-sale',
        requestHash: 'fixture',
        kind: 'RETURN',
        orderId: bank.id,
        userId: actor.id,
        actorId: actor.id,
        occurredAt: new Date('2026-11-29T12:00:00Z'),
        refundCents: 1000,
        restock: false,
        reason: 'isolated test',
        lines: [
          {
            lineId: String(bankLine.id),
            productId: product.id,
            variantId,
            name: 'Historical test',
            size: 'M',
            revenueCents: -1000,
            costCents: 0,
            commissionCents: 0,
            unitsSold: 0,
            unitsReturned: 0,
          },
        ],
        receipt: {},
      },
    });
    assert.equal(
      (await equalReports('2026-11-29', '2026-11-29')).total.revenueCents,
      -1000,
    );
    for (const [id, amount] of [
      ['refund_partial', 2000],
      ['refund_full', 7700],
    ]) {
      await db.stripeWebhookEvent.create({
        data: {
          id,
          type: 'charge.refunded',
          paymentIntentId: 'pi_territory',
          status: 'PROCESSED',
          occurredAt: new Date('2026-11-28T12:00:00Z'),
          refundCumulativeCents: amount,
        },
      });
      await equalReports();
      await equalReports('2026-11-28', '2026-11-28');
    }
    await create({
      shippingAddr: { country: 'FR', state: 'Madrid', postalCode: '28001' },
    });
    await create({
      shippingAddr: { country: 'ES', state: 'Barcelona', postalCode: '33009' },
    });
    const withExceptions = await equalReports();
    assert.equal(
      withExceptions.groups.find((g) => g.id === 'foreign').orders,
      1,
    );
    assert.equal(
      withExceptions.groups.find((g) => g.id === 'unknownSpain').orders,
      1,
    );
    assert.equal(
      (
        await map.getReport({
          ...query,
          from: '2026-01-01',
          to: '2026-12-31',
          division: 'communities',
          region: '03',
        })
      ).total.revenueCents,
      withExceptions.total.revenueCents,
    );
    const start = await create({
      paidAt: new Date('2026-03-28T23:00:00Z'),
      shippingAddr: { country: 'ES', postalCode: '01001' },
    });
    const end = await create({
      paidAt: new Date('2026-03-29T21:59:59.999Z'),
      shippingAddr: { country: 'ES', postalCode: '01001' },
    });
    await create({
      paidAt: new Date('2026-03-29T22:00:00Z'),
      shippingAddr: { country: 'ES', postalCode: '01001' },
    });
    const day = await map.getReport({
      ...query,
      from: '2026-03-29',
      to: '2026-03-29',
      region: '01',
    });
    assert.equal(day.total.orders, 2);
    assert.deepEqual(
      day.orders.map((o) => o.id).sort(),
      [start.id, end.id].sort(),
    );
    report.checks.push(
      'Map and Finance match revenue/profit/net units for This year, refund-only days, partial/full refunds, both territorial divisions and foreign/unassigned groups; complete Madrid DST day uses [midnight,next midnight)',
    );
  } finally {
    if (db) await db.$disconnect();
    if (created) {
      await control.query(`DROP DATABASE "${name}" WITH (FORCE)`);
      report.cleanedUp = true;
    }
    await control.end();
    fs.mkdirSync(
      path.resolve(backend, '../output/playwright/order-territories'),
      { recursive: true },
    );
    fs.writeFileSync(
      path.resolve(
        backend,
        '../output/playwright/order-territories/db-results.json',
      ),
      JSON.stringify(report, null, 2),
    );
  }
  console.log(JSON.stringify(report, null, 2));
}
main().catch((error) => {
  console.error(
    error.message.replace(/postgres(?:ql)?:\/\/\S+/g, '[redacted]'),
  );
  process.exitCode = 1;
});
