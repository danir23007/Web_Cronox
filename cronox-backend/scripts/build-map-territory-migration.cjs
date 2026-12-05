const fs = require('node:fs');
const path = require('node:path');
require('ts-node').register({
  project: path.resolve(__dirname, '../tsconfig.json'),
  transpileOnly: true,
});
const { geographySql } = require('../src/admin/map/geography-sql');
const target = path.resolve(
  __dirname,
  '../prisma/migrations/20261204150000_historical_order_territory/migration.sql',
);
const sql =
  '-- Generated from the shared INE catalogue. Additive territorial metadata only.\n-- Does not rewrite financial amounts, original addresses or existing manual corrections.\n' +
  geographySql();
if (process.argv.includes('--check')) {
  if (fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') !== sql)
    throw Error('TERRITORY_MIGRATION_OUT_OF_DATE');
  console.log('TERRITORY_MIGRATION_MATCHES_CATALOGUE');
} else {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, sql);
  console.log('TERRITORY_MIGRATION_GENERATED');
}
