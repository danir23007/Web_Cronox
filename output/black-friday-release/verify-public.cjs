const assert = require('node:assert/strict'), cp = require('node:child_process'), fs = require('node:fs'), crypto = require('node:crypto');
(async () => {
  const sha = 'e50a0136874e61fd3d1c811bbb257f72b7f365ea';
  const endpoints = [], assets = [];
  for (const host of ['cronox.es', 'www.cronox.es']) {
    for (const path of ['/', '/api/health', '/api/ready']) {
      const response = await fetch(`https://${host}${path}`, { redirect: 'follow', cache: 'no-store' });
      assert.equal(response.status, 200, `${host}${path}`);
      if (path.startsWith('/api')) assert.equal((await response.json()).ok, true);
      else assert.match(await response.text(), /assets\/black-friday\.js\?v=2/);
      endpoints.push({ host, path, status: response.status, finalUrl: response.url });
    }
  }
  for (const file of ['black-friday.js', 'black-friday.css', 'admin-black-friday.js', 'admin-black-friday.css']) {
    const response = await fetch(`https://cronox.es/assets/${file}?v=${file === 'admin-black-friday.css' ? 1 : 2}`, { cache: 'no-store' });
    assert.equal(response.status, 200);
    const actual = Buffer.from(await response.arrayBuffer());
    const expected = cp.execFileSync('git', ['show', `${sha}:cronox-front/assets/${file}`]);
    assert.equal(crypto.createHash('sha256').update(actual).digest('hex'), crypto.createHash('sha256').update(expected).digest('hex'), `Wrong published asset ${file}`);
    assets.push({ file, status: response.status, matchesCommit: sha });
  }
  const configResponse = await fetch('https://cronox.es/api/black-friday', { cache: 'no-store' });
  assert.equal(configResponse.status, 200);
  const config = await configResponse.json();
  assert.equal(config.enabled, false, 'PRODUCTION_CAMPAIGN_MUST_REMAIN_DISABLED');
  const guard = await fetch('https://cronox.es/api/admin/black-friday', { cache: 'no-store' });
  assert.equal(guard.status, 401);
  const result = { sha, endpoints, assets, publicConfig: config, adminUnauthenticated: guard.status, checkedAt: new Date().toISOString() };
  fs.writeFileSync('output/black-friday-release/public-verification.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
})().catch(error => { console.error(error.message); process.exitCode = 1; });
