const fs = require('node:fs'), assert = require('node:assert/strict');
const opening = JSON.parse(fs.readFileSync('output/public-access-fix/controlled-opening.private.json'));
const final = JSON.parse(fs.readFileSync('output/public-access-fix/final.private.json')).before;
const canonical = value => Array.isArray(value) ? value.map(canonical).sort((a,b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])])) : value;
assert.deepEqual(final.campaign, opening.before.campaign);
assert.deepEqual(canonical(final.mail), canonical(opening.before.mail));
assert.deepEqual(final.gate, opening.after.gate);
console.log(JSON.stringify({ gateDisabled: !final.gate.enabled, blackFridayEnabled: final.campaign.enabled, campaignUnchanged: true, noMailSentOrEnqueued: true, registrationsRetained: final.mail.registrations, gateHistoryPreserved: true }));
