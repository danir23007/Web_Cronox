'use strict';
// Run as deploy in the backend checkout, after the matching build. No Nest,
// workers, transport, recipient queries, schema changes or historical rewrites.
const fs = require('node:fs');
const crypto = require('node:crypto');
const { brandDocument, withMailBrandContrast } = require('../dist/email/mail-brand-contrast');
const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value === 'object'
  ? Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])])) : value;
const hash = value => crypto.createHash('sha256').update(JSON.stringify(canonical(JSON.parse(JSON.stringify(value))))).digest('hex');
const update = value => ({ ...value, document: brandDocument(value.document), html: withMailBrandContrast(value.html) });
const changed = (before, after) => hash(before.document) !== hash(after.document) || before.html !== after.html;
async function inventory(tx) {
  return { templates: await tx.managedEmailTemplate.findMany({ orderBy: { id: 'asc' } }),
    publications: await tx.emailPublication.findMany({ include: { version: true }, orderBy: [{ senderKey: 'asc' }, { purpose: 'asc' }] }) };
}
async function main() {
  if (!['plan', 'apply'].includes(process.argv[2])) throw Error('USE_plan_OR_apply_EXPECTED_HASH');
  const config = require('dotenv').parse(fs.readFileSync('.env'));
  const { PrismaClient } = require('@prisma/client');
  const db = new PrismaClient({ datasources: { db: { url: config.DATABASE_URL } } });
  try {
    const result = await db.$transaction(async tx => {
      if (process.argv[2] === 'apply') await tx.$executeRawUnsafe('LOCK TABLE "ManagedEmailTemplate", "EmailPublication", "EmailTemplateVersion" IN SHARE ROW EXCLUSIVE MODE');
      else await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
      const before = await inventory(tx), stateHash = hash(before);
      if (process.argv[2] === 'apply' && stateHash !== process.argv[3]) throw Error('MAIL_INVENTORY_CHANGED_REVIEW_NEW_PLAN');
      const drafts = before.templates.map(original => ({ original, next: update(original) })).filter(v => changed(v.original, v.next));
      const publications = before.publications.map(original => ({ original, next: update(original.version.snapshot) }))
        .filter(v => changed(v.original.version.snapshot, v.next));
      const updated = [];
      if (process.argv[2] === 'apply') {
        for (const { original, next } of drafts) {
          const result = await tx.managedEmailTemplate.updateMany({ where: { id: original.id, revision: original.revision },
            data: { document: next.document, html: next.html, revision: { increment: 1 } } });
          if (result.count !== 1) throw Error('DRAFT_CHANGED');
        }
        for (const { original, next } of publications) {
          const version = await tx.emailTemplateVersion.create({ data: { templateId: original.version.templateId, snapshot: next } });
          const result = await tx.emailPublication.updateMany({ where: { senderKey: original.senderKey, purpose: original.purpose, versionId: original.versionId }, data: { versionId: version.id } });
          if (result.count !== 1) throw Error('PUBLICATION_CHANGED');
          updated.push({ senderKey: original.senderKey, purpose: original.purpose, oldVersionId: original.versionId, versionId: version.id });
        }
        for (const id of new Set([...drafts.map(v => v.original.id), ...publications.map(v => v.original.version.templateId)]))
          await tx.auditLog.create({ data: { action: 'EMAIL_BRAND_CONTRAST_UPDATE', actionType: 'EMAIL_BRAND_CONTRAST_UPDATE', targetType: 'EMAIL_TEMPLATE', targetId: id } });
        // Compare every field outside this task and every slot after writing.
        const after = await inventory(tx);
        const strip = value => { const { html, document, revision, updatedAt, ...other } = value; return other; };
        if (hash(before.templates.map(strip)) !== hash(after.templates.map(strip))) throw Error('UNRELATED_TEMPLATE_CHANGE');
        const slots = rows => rows.map(p => [p.senderKey, p.purpose, p.version.templateId]);
        if (hash(slots(before.publications)) !== hash(slots(after.publications))) throw Error('PUBLICATION_SCOPE_CHANGED');
        for (const publication of after.publications) {
          const old = before.publications.find(p => p.senderKey === publication.senderKey && p.purpose === publication.purpose);
          const stripSnapshot = value => { const { html, document, ...other } = value; return other; };
          if (hash(stripSnapshot(old.version.snapshot)) !== hash(stripSnapshot(publication.version.snapshot))) throw Error('UNRELATED_SNAPSHOT_CHANGE');
          if (changed(publication.version.snapshot, update(publication.version.snapshot))) throw Error('NON_IDEMPOTENT_UPDATE');
        }
      }
      return { stateHash, draftCount: drafts.length, publicationCount: publications.length,
        slots: publications.map(v => ({ senderKey: v.original.senderKey, purpose: v.original.purpose, templateId: v.original.version.templateId })), updated };
    }, { isolationLevel: 'Serializable', timeout: 60000, maxWait: 10000 });
    console.log(JSON.stringify(result));
  } finally { await db.$disconnect(); }
}
main().catch(error => { console.error(error.code || error.message); process.exitCode = 1; });
