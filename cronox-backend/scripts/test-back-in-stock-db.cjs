'use strict';
// Creates an empty disposable database on loopback. Never imports real products,
// creates orders, starts workers, or sends mail.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { Client } = require('pg');
const {
  loadLocalEnvironment,
  ensureLocalPostgres,
} = require('./start-local.cjs');
const backend = path.resolve(__dirname, '..');
const name = 'cronox_badge_test_' + randomUUID().replace(/-/g, '');
const report = { database: name, checks: [], cleanedUp: false };
async function main() {
  const local = loadLocalEnvironment();
  ensureLocalPostgres(local);
  const source = new URL(local.DATABASE_URL);
  assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(source.hostname));
  const control = new Client({
    connectionString: source.href,
    connectionTimeoutMillis: 5000,
  });
  let created = false,
    db;
  try {
    await control.connect();
    assert.ok(
      ['127.0.0.1', '::1'].includes(
        (await control.query('SELECT host(inet_server_addr()) AS host')).rows[0]
          .host,
      ),
    );
    await control.query(`CREATE DATABASE "${name}" TEMPLATE template0`);
    created = true;
    const target = new URL(source);
    target.pathname = '/' + name;
    target.search = '?schema=public';
    const env = {
      ...local,
      DATABASE_URL: target.href,
      DIRECT_URL: target.href,
      USER_NUMBERING_DATABASE_URL: target.href,
      EMAIL_ENABLED: 'false',
      BACKGROUND_JOBS_ENABLED: 'false',
    };
    const sql = new Client({ connectionString: target.href });
    await sql.connect();
    try {
      await sql.query('CREATE EXTENSION pg_trgm');
    } finally {
      await sql.end();
    }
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
        env,
        encoding: 'utf8',
        windowsHide: true,
        timeout: 60000,
      },
    );
    assert.equal(setup.status, 0, 'Disposable schema initialization failed');
    Object.assign(process.env, env);
    require('ts-node').register({
      project: path.join(backend, 'tsconfig.json'),
      transpileOnly: true,
    });
    const { PrismaClient } = require('@prisma/client');
    db = new PrismaClient();
    await db.$connect();
    const migration = (file) =>
      fs.readFileSync(
        path.join(backend, 'prisma/migrations', file, 'migration.sql'),
        'utf8',
      );
    // Install the existing real edition functions/triggers in the empty schema.
    const connection = new Client({ connectionString: target.href });
    await connection.connect();
    try {
      await connection.query(migration('20261103130000_lot_product_editions'));
    } finally {
      await connection.end();
    }
    const {
      ProductEditionsService,
    } = require('../src/admin/lots/product-editions.service');
    const {
      publicBackInStock,
      cardCommercialLots,
    } = require('../src/products/back-in-stock');
    const { madridDay } = require('../src/common/back-in-stock');
    const editions = new ProductEditionsService(db);
    const actor = await db.user.create({
      data: { email: 'badge@test.invalid', role: 'SUPERADMIN' },
    });
    const product = await db.product.create({
      data: {
        slug: 'disposable-badge',
        name: 'Disposable badge',
        price: 4000,
        variants: { create: { size: 'M', sku: 'BADGE-M', stockQty: 0 } },
      },
    });
    let state = await editions.list(product.id),
      first = state.lots[0];
    let duplicate = await editions.duplicate(
      product.id,
      first.id,
      first.revision,
      randomUUID(),
      actor.id,
    );
    const secondId = duplicate.id;
    // Apply the exact migration to a pre-feature schema containing real fixture
    // lots. Confirm its additive defaults preserve all existing lot data.
    const before = await db.$queryRawUnsafe(
      `SELECT to_jsonb(l)-'backInStockEnabled'-'backInStockDate' AS row FROM "InventoryLot" l ORDER BY id`,
    );
    const upgrade = new Client({ connectionString: target.href });
    await upgrade.connect();
    try {
      await upgrade.query(
        'ALTER TABLE "InventoryLot" DROP COLUMN "backInStockEnabled", DROP COLUMN "backInStockDate"',
      );
      await upgrade.query(migration('20261204120000_lot_back_in_stock'));
    } finally {
      await upgrade.end();
    }
    assert.deepEqual(
      await db.$queryRawUnsafe(
        `SELECT to_jsonb(l)-'backInStockEnabled'-'backInStockDate' AS row FROM "InventoryLot" l ORDER BY id`,
      ),
      before,
    );
    assert.equal(
      await db.inventoryLot.count({ where: { backInStockEnabled: true } }),
      0,
    );
    report.checks.push(
      'Exact additive migration preserves existing lot data and defaults every lot to disabled',
    );
    const current = async (id = secondId) =>
      (await editions.list(product.id)).lots.find((l) => l.id === id);
    const save = async (changes) => {
      const lot = await current();
      return editions.save(
        product.id,
        secondId,
        { revision: lot.revision, ...changes },
        actor.id,
        randomUUID(),
      );
    };
    await assert.rejects(
      editions.save(
        product.id,
        first.id,
        {
          revision: first.revision,
          backInStock: { enabled: true, date: '2026-12-01' },
        },
        actor.id,
      ),
      /Lote 2/,
    );
    await assert.rejects(
      db.inventoryLot.update({
        where: { id: first.id },
        data: { backInStockEnabled: true },
      }),
    );
    report.checks.push(
      'Lote 1 is blocked by both server service and database constraint',
    );
    await save({ backInStock: { enabled: true } });
    assert.equal((await current()).backInStockDate, null);
    await save({
      expectedStocks: [{ size: 'M', available: 0 }],
      variants: [{ size: 'M', stockQty: 2 }],
      receiptReceivedAt: '2026-12-01',
    });
    const captured = (await current()).backInStockDate;
    assert.equal(captured, madridDay());
    report.checks.push(
      'Enabling with no stock waits; first real receipt captures the Madrid date',
    );
    const publicProduct = async () =>
      db.product.findUniqueOrThrow({
        where: { id: product.id },
        include: { variants: true, inventoryLots: cardCommercialLots },
      });
    assert.equal(publicBackInStock(await publicProduct()), null);
    let second = await current();
    await editions.activate(product.id, secondId, second.revision, actor.id);
    assert.ok(publicBackInStock(await publicProduct()));
    await save({ price: 4200 });
    await save({ backInStock: { enabled: false } });
    assert.equal(publicBackInStock(await publicProduct()), null);
    await save({ backInStock: { enabled: true } });
    await save({
      expectedStocks: [{ size: 'M', available: 2 }],
      variants: [{ size: 'M', stockQty: 3 }],
      receiptReceivedAt: '2026-12-02',
    });
    assert.equal((await current()).backInStockDate, captured);
    await save({ backInStock: { enabled: true, date: '2026-01-31' } });
    assert.equal(
      (await current()).backInStockWindow.expiresAt,
      '2026-02-27T23:00:00.000Z',
    );
    await save({ backInStock: { enabled: true, date: '2027-01-31' } });
    assert.equal((await current()).backInStockDate, '2027-01-31');
    await assert.rejects(
      save({ backInStock: { enabled: true, date: '2026-02-30' } }),
    );
    await assert.rejects(save({ backInStock: { enabled: true, date: null } }));
    report.checks.push(
      'Inactive lot isolation, activation, disable/re-enable, price edits and extra units preserve date; explicit edits change expiry and invalid dates reject',
    );
    // Simulated availability only in this disposable database; no purchases.
    await save({ backInStock: { enabled: true, date: captured } });
    const slices = await db.inventoryLotSlice.findMany({
      where: { lotId: secondId },
    });
    await db.inventoryLotSlice.updateMany({
      where: { lotId: secondId },
      data: { available: 0 },
    });
    await db.productVariant.updateMany({
      where: { productId: product.id },
      data: { stockQty: 0 },
    });
    assert.equal(publicBackInStock(await publicProduct()), null);
    await db.inventoryLotSlice.update({
      where: { id: slices[0].id },
      data: { available: 1 },
    });
    await db.productVariant.updateMany({
      where: { productId: product.id },
      data: { stockQty: 1 },
    });
    assert.ok(publicBackInStock(await publicProduct()));
    assert.equal((await current()).backInStockDate, captured);
    // Exercise trigger UPDATE independently of the editor receipt path.
    second = await current();
    duplicate = await editions.duplicate(
      product.id,
      secondId,
      second.revision,
      randomUUID(),
      actor.id,
    );
    const thirdId = duplicate.id,
      third = duplicate.lots.find((l) => l.id === thirdId);
    assert.equal(third.backInStockEnabled, false);
    assert.equal(third.backInStockDate, null);
    await editions.save(
      product.id,
      thirdId,
      { revision: third.revision, backInStock: { enabled: true } },
      actor.id,
    );
    const variantId = slices[0].variantId;
    const slice = await db.inventoryLotSlice.create({
      data: {
        id: randomUUID(),
        lotId: thirdId,
        variantId,
        received: 1,
        available: 0,
      },
    });
    assert.equal((await current(thirdId)).backInStockDate, null);
    await db.inventoryLotSlice.update({
      where: { id: slice.id },
      data: { available: 1 },
    });
    assert.equal((await current(thirdId)).backInStockDate, madridDay());
    assert.equal((await current(first.id)).backInStockEnabled, false);
    assert.equal((await current()).backInStockDate, captured);
    assert.equal(await db.order.count(), 0);
    assert.equal(await db.emailDelivery.count(), 0);
    report.checks.push(
      'Sold out/recovery keeps deadline; duplicating resets badge; independent stock UPDATE records date once without touching other lots; no orders or emails',
    );
  } finally {
    if (db) await db.$disconnect();
    if (created) {
      await control.query(`DROP DATABASE "${name}" WITH (FORCE)`);
      report.cleanedUp = true;
    }
    await control.end();
    const output = path.resolve(
      backend,
      '../test-results/back-in-stock-db/results.json',
    );
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, JSON.stringify(report, null, 2));
  }
  console.log(JSON.stringify(report, null, 2));
}
main().catch((error) => {
  console.error(
    error.message.replace(/postgres(?:ql)?:\/\/\S+/g, '[redacted]'),
  );
  process.exitCode = 1;
});
