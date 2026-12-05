'use strict';
// Offline source loader for the asset build and historical preview. Only the
// reviewed data module is available; importing application services fails closed.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '../src/admin/map');
const compile = source => ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
module.exports = function loadMapGeography(source = fs.readFileSync(path.join(root, 'spain-geography.ts'), 'utf8')) {
  const aliases = {};
  vm.runInNewContext(compile(fs.readFileSync(path.join(root, 'country-aliases.ts'), 'utf8')), { exports: aliases });
  const geography = {};
  vm.runInNewContext(compile(source), { exports: geography, Intl, require(name) {
    if (name === './country-aliases') return aliases;
    throw Error('UNEXPECTED_GEOGRAPHY_IMPORT');
  } });
  return geography;
};
