'use strict';
// Only an empty, uniquely named loopback database. Stripe is simulated.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { randomUUID } = require('node:crypto'), { spawnSync } = require('node:child_process');
const { Client } = require('pg');
const { loadLocalEnvironment, ensureLocalPostgres } = require('./start-local.cjs');
const backend = path.resolve(__dirname, '..');
const name = 'cronox_promo_delete_test_' + randomUUID().replace(/-/g, '');
const report = { checks: [], cleanedUp: false };
async function main() {
  const env = loadLocalEnvironment(); ensureLocalPostgres(env);
  const source = new URL(env.DATABASE_URL);
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(source.hostname));
  const control = new Client({ connectionString: source.href });
  let created = false, db, app;
  try {
    await control.connect();
    assert.ok(['127.0.0.1', '::1'].includes((await control.query('SELECT host(inet_server_addr()) AS host')).rows[0].host));
    await control.query(`CREATE DATABASE "${name}" TEMPLATE template0`); created = true;
    const target = new URL(source); target.pathname = '/' + name; target.search = '';
    const local = { ...env, DATABASE_URL: target.href, DIRECT_URL: target.href, USER_NUMBERING_DATABASE_URL: target.href };
    const sql = new Client({ connectionString: target.href }); await sql.connect();
    try {
      await sql.query('CREATE EXTENSION pg_trgm');
      const setup = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), 'db', 'push', '--skip-generate'], { cwd: backend, env: local, windowsHide: true, encoding: 'utf8' });
      assert.equal(setup.status, 0, 'Disposable schema failed');
      // Exercise the migration on a populated legacy-shaped table.
      await sql.query('ALTER TABLE "PromoCode" DROP COLUMN "deletedAt"');
      await sql.query(fs.readFileSync(path.join(backend, 'prisma/migrations/20261204170000_promo_code_deletion/migration.sql'), 'utf8'));
      await sql.query(fs.readFileSync(path.join(backend, 'prisma/migrations/20261002120000_permanent_visitor_finance_history/migration.sql'), 'utf8'));
    } finally { await sql.end(); }
    require('../test/test-environment.cjs').installTestEnvironment({ overrides: { ...local, EMAIL_ENABLED: 'false', BACKGROUND_JOBS_ENABLED: 'false', CRONOX_ROUTE_SMOKE_MODE: 'true' } });
    require('ts-node').register({ project: path.join(backend, 'tsconfig.json'), transpileOnly: true });
    const { PrismaClient } = require('@prisma/client'); db = new PrismaClient(); await db.$connect();
    const { OrdersService } = require('../src/orders/orders.service');
    const { CheckoutReservationCleanupService } = require('../src/payments/checkout-reservation-cleanup.service');
    const { AdminPromoCodesService } = require('../src/admin/promo-codes/admin-promo-codes.service');
    const { AdminPromoCodesController } = require('../src/admin/promo-codes/admin-promo-codes.controller');
    const { AdminExportsService } = require('../src/admin/exports/admin-exports.service');
    const { JwtAuthGuard } = require('../src/auth/guards/jwt-auth.guard');
    const { Test } = require('@nestjs/testing');
    const { UnauthorizedException } = require('@nestjs/common');
    const request = require('supertest');
    const actor = await db.user.create({ data: { email: 'admin@promo-delete.invalid', role: 'SUPERADMIN' } });
    const buyer = await db.user.create({ data: { email: 'buyer@promo-delete.invalid' } });
    const orders = Object.assign(Object.create(OrdersService.prototype), { prisma: db });
    let providerFails = false; const cancellations = [];
    const cleanup = new CheckoutReservationCleanupService(orders, { reconcileExpiredCheckoutPayment: async input => {
      cancellations.push(input.paymentIntentId); if (providerFails) throw Error('Simulated provider timeout'); return { status: 'canceled' };
    } });
    const service = new AdminPromoCodesService(db, cleanup);
    const module = await Test.createTestingModule({ controllers: [AdminPromoCodesController], providers: [{ provide: AdminPromoCodesService, useValue: service }] })
      .overrideGuard(JwtAuthGuard).useValue({ canActivate(ctx) {
        const req = ctx.switchToHttp().getRequest(); const role = req.headers['x-test-role'];
        if (!role) throw new UnauthorizedException(); req.user = { id: actor.id, role }; return true;
      } }).compile();
    app = module.createNestApplication(); await app.init();
    const create = (code, isActive = true, usageCount = 0) => db.promoCode.create({ data: { code, isActive, usageCount, type: 'PERCENT', value: 10 } });
    const active = await create('TEST-ACTIVE'), inactive = await create('TEST-INACTIVE', false), used = await create('TEST-USED', true, 1);
    const paid = await db.order.create({ data: { userId: buyer.id, customerEmail: buyer.email, status: 'PAID', paidAt: new Date(), subtotal: '100', taxRate: '.21', taxAmount: '17.36', total: '90', discountCents: 1000, promoCodeId: used.id, promoCodeCode: used.code } });
    await db.promoCodeRedemption.create({ data: { promoCodeId: used.id, userId: buyer.id, orderId: paid.id } });
    const history = async () => JSON.stringify({ order: await db.order.findUnique({ where: { id: paid.id } }), uses: await db.promoCodeRedemption.findMany(), archives: await db.financeArchive.findMany(), revisions: await db.financeArchiveRevision.findMany() });
    const before = await history();
    const endpoint = id => `/admin/promo-codes/${id}`;
    await request(app.getHttpServer()).delete(endpoint(active.id)).expect(401);
    for (const role of ['USER', 'FRIEND']) await request(app.getHttpServer()).delete(endpoint(active.id)).set('x-test-role', role).expect(403);
    assert.equal((await db.promoCode.findUnique({ where: { id: active.id } })).deletedAt, null);
    report.checks.push('Unauthenticated and non-administrative deletion denied by existing guards');
    const snapshot = (patch = {}) => db.checkoutSnapshot.create({ data: { customerEmail: buyer.email, userId: buyer.id, cartId: 987, cartUpdatedAt: new Date(), requestFingerprint: randomUUID(), status: 'PAYMENT_BOUND', subtotalCents: 10000, totalCents: 9000, discountCents: 1000, taxRate: '.21', taxAmountCents: 1736, expiresAt: new Date(Date.now() + 3600000), promoCodeId: used.id, promoCodeCode: used.code, stripeAccountId: 'acct_isolated', stripePaymentIntentId: 'pi_' + randomUUID(), ...patch } });
    const pending = await snapshot();
    const bankOrder = await db.order.create({ data: { customerEmail: buyer.email, status: 'PENDING', subtotal: '100', taxRate: '.21', taxAmount: '17.36', total: '90', discountCents: 1000, promoCodeId: used.id, promoCodeCode: used.code } });
    const bank = await snapshot({ status: 'BANK_TRANSFER_PENDING', orderId: bankOrder.id });
    const completed = await snapshot({ orderId: paid.id, status: 'ORDER_CREATED' });
    providerFails = true;
    for (const code of [active, inactive, used]) await request(app.getHttpServer()).delete(endpoint(code.id)).set('x-test-role', code.id === inactive.id ? 'ADMIN' : 'SUPERADMIN').expect(200);
    assert.equal(await history(), before, 'Paid order, financial archive and redemption must be byte-identical');
    assert.deepEqual((await service.list({})).items, []);
    assert.deepEqual((await service.list({ isActive: 'false', search: 'TEST' })).items, []);
    const exports = new AdminExportsService(db, {});
    const sheets = await exports.promoCodes({});
    assert.ok(sheets.every(sheet => !sheet.rows.length), 'Deleted codes and usages excluded from code exports');
    await assert.rejects(service.update(used.id, { isActive: true }), error => error.getStatus() === 404);
    await assert.rejects(service.update(used.id, { code: 'RESTORED' }), error => error.getStatus() === 404);
    await assert.rejects(service.create({ code: used.code, type: 'PERCENT', value: 10 }), error => error.getStatus() === 409);
    const promo = await db.promoCode.findUnique({ where: { id: used.id } });
    assert.equal((await orders.validatePromoAvailability(promo)).valid, false);
    await assert.rejects(orders.assertSnapshotPromoAllowed(pending), error => error.getStatus() === 409);
    await assert.rejects(orders.getOwnedBankTransferSnapshot({ userId: buyer.id }, bank.stripePaymentIntentId), error => error.getStatus() === 409);
    assert.equal((await orders.getOwnedBankTransferSnapshot({ userId: buyer.id }, bank.stripePaymentIntentId, true)).id, bank.id, 'Cancellation remains allowed');
    assert.equal((await orders.getOwnedBankTransferSnapshot({ userId: buyer.id }, completed.stripePaymentIntentId)).id, completed.id, 'Paid history remains readable');
    const application = await orders.computePromoApplication({}, {}, used.code, { subtotalCents: 10000, shippingCents: 0 }, { userId: buyer.id, customerEmail: buyer.email });
    assert.equal(application.valid, false);
    assert.ok((await db.checkoutSnapshot.findUnique({ where: { id: pending.id } })).reservationRetryAt, 'Provider failure schedules a retry');
    await db.checkoutSnapshot.update({ where: { id: pending.id }, data: { reservationRetryAt: new Date(0) } });
    assert.ok((await orders.listExpiredCheckoutSnapshots()).some(row => row.id === pending.id));
    assert.equal((await db.checkoutSnapshot.findUnique({ where: { id: pending.id } })).status, 'PAYMENT_BOUND');
    assert.ok(!cancellations.includes(completed.stripePaymentIntentId));
    providerFails = false;
    assert.equal(await cleanup.reconcile(pending.id), true);
    assert.equal((await db.checkoutSnapshot.findUnique({ where: { id: pending.id } })).status, 'EXPIRED');
    assert.equal(await cleanup.reconcile(bank.id), true);
    assert.equal((await db.order.findUnique({ where: { id: bankOrder.id } })).status, 'CANCELLED');
    assert.equal(await history(), before);
    await service.softDelete(used.id, actor.id);
    assert.equal(await db.auditLog.count({ where: { action: 'promo.delete' } }), 3, 'Repeated deletion is idempotent');
    assert.equal(await db.promoCode.count(), 3, 'Historical code identities are retained');
    report.checks.push('Active/inactive/used deletion; paid history preserved; filtered lists/exports empty; update/reactivation/recreation rejected; repeated deletion has one audit');
    report.checks.push('Direct application and pending snapshot rejected; failed cancellation persists for worker retry; completed payment untouched; retry safely expires pending card/bank sessions and cancels the unpaid bank order');
  } finally {
    if (app) await app.close(); if (db) await db.$disconnect();
    if (created) { await control.query(`DROP DATABASE "${name}" WITH (FORCE)`); report.cleanedUp = true; }
    await control.end();
    const out = path.resolve(backend, '../output/playwright/promo-deletion'); fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'db-results.json'), JSON.stringify(report, null, 2));
  }
  console.log(JSON.stringify(report, null, 2));
}
main().catch(error => { console.error(error.message.replace(/postgres(?:ql)?:\/\/\S+/g, '[redacted]')); process.exitCode = 1; });
