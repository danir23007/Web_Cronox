const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process'), crypto = require('node:crypto');
const source = `
const fs = require('node:fs');
const config = require('dotenv').parse(fs.readFileSync('.env'));
const target = new URL(config.DATABASE_URL);
if (!target.hostname.endsWith('.supabase.com') && !target.hostname.endsWith('.supabase.co')) throw Error('UNEXPECTED_DATABASE_HOST');
if (!decodeURIComponent(target.username).includes('frqlgocxnyppzdgxxjuq') && !target.hostname.includes('frqlgocxnyppzdgxxjuq')) throw Error('UNEXPECTED_DATABASE_PROJECT');
const {PrismaClient} = require('@prisma/client');
const db = new PrismaClient({datasources:{db:{url:config.DATABASE_URL}}});
(async()=>{
try {
 const result = await db.$transaction(async tx=>{
  await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
  const migrations = await tx.$queryRawUnsafe('SELECT migration_name, checksum, finished_at, rolled_back_at FROM "_prisma_migrations" ORDER BY migration_name');
  const exists = await tx.$queryRawUnsafe(\`SELECT to_regclass('public."BlackFridaySettings"') IS NOT NULL AS present\`);
  const campaign = exists[0].present ? await tx.$queryRawUnsafe('SELECT * FROM "BlackFridaySettings" WHERE id = \\'global\\'') : [];
  const security = exists[0].present ? await tx.$queryRawUnsafe(\`SELECT relrowsecurity FROM pg_class WHERE oid = 'public."BlackFridaySettings"'::regclass\`) : [];
  return {migrations, tablePresent:exists[0].present, campaign, security};
 },{timeout:30000});
 console.log(JSON.stringify(result));
} finally {await db.$disconnect();}
})().catch(e=>{console.error(e.code || e.name);process.exitCode=1});
`;
const remote = cp.spawnSync('ssh', ['-i', 'C:/Users/danir/.ssh/cronox_deploy', '-p', '22', '-o', 'BatchMode=yes', '-o', 'IdentitiesOnly=yes', '-o', 'StrictHostKeyChecking=yes', '-o', 'UserKnownHostsFile=.github/ssh/known_hosts', 'deploy@69.62.109.75', 'cd /var/www/cronox/Web_Cronox/cronox-backend && node'], { input: source, encoding: 'utf8', windowsHide: true, timeout: 60000 });
if (remote.status !== 0) { console.error(remote.stderr); process.exit(1); }
const data = JSON.parse(remote.stdout);
const directory = path.resolve('cronox-backend/prisma/migrations');
const local = fs.readdirSync(directory).filter(name => fs.existsSync(path.join(directory, name, 'migration.sql')));
const applied = data.migrations.filter(row => row.finished_at && !row.rolled_back_at);
const unfinished = data.migrations.filter(row => !row.finished_at && !row.rolled_back_at);
const mismatch = applied.filter(row => {
  if (!local.includes(row.migration_name)) return false;
  const raw = fs.readFileSync(path.join(directory, row.migration_name, 'migration.sql'), 'utf8');
  const lf = raw.replace(/\r\n/g, '\n');
  return ![raw, lf, lf.replace(/\n/g, '\r\n')].some(text => crypto.createHash('sha256').update(text).digest('hex') === row.checksum);
}).map(row => row.migration_name);
const pending = local.filter(name => !applied.some(row => row.migration_name === name));
if (process.argv[2] === 'after') {
  const assert = require('node:assert/strict');
  const before = JSON.parse(fs.readFileSync(path.join(__dirname, 'production-before.private.json'), 'utf8'));
  assert.equal(pending.length, 0);
  assert.equal(data.security[0].relrowsecurity, true);
  if (before.campaign.length) assert.deepEqual(data.campaign, before.campaign, 'Existing production configuration changed');
  else {
    assert.equal(data.campaign.length, 1);
    assert.equal(data.campaign[0].enabled, false);
    assert.equal(data.campaign[0].bannerText, 'BLACK FRIDAY SOLO EN BLACK FRIDAY · 27/11 — DESDE EL 26/11 A LAS 21:00');
    assert.equal(data.campaign[0].startsAt, '2026-11-26T20:00:00.000Z');
    assert.equal(data.campaign[0].endsAt, '2026-11-27T23:00:00.000Z');
  }
}
fs.writeFileSync(path.join(__dirname, process.argv[2] === 'after' ? 'production-after.private.json' : 'production-before.private.json'), JSON.stringify(data, null, 2));
console.log(JSON.stringify({ applied: applied.length, pending, unfinished: unfinished.map(row => row.migration_name), checksumMismatch: mismatch, cartAbandonmentApplied: applied.some(row => row.migration_name === '20261124120000_cart_abandonment'), tablePresent: data.tablePresent, campaign: data.campaign, security: data.security }, null, 2));
if (unfinished.length || mismatch.length) process.exitCode = 1;
