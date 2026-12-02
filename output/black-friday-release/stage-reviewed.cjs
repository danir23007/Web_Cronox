const cp = require('node:child_process'), fs = require('node:fs');
const git = args => cp.execFileSync('git', args, { encoding: 'utf8', windowsHide: true }).trim();
if (git(['diff', '--cached', '--name-only'])) throw new Error('INDEX_NOT_EMPTY_REVIEW_REQUIRED');
const tracked = git(['diff', '--name-only']).split('\n').filter(Boolean);
const approvedTracked = new Set([
 'cronox-backend/prisma/schema.prisma', 'cronox-backend/src/key-screen/key-screen.module.ts',
 'cronox-backend/src/frontend/admin-gallery.dom.spec.ts', 'cronox-backend/src/frontend/category-storefront.dom.spec.ts',
 'cronox-backend/src/frontend/gallery-page.dom.spec.ts', 'cronox-backend/src/frontend/informational-pages-faq.dom.spec.ts',
 'cronox-backend/src/frontend/informational-topbar.dom.spec.ts', 'cronox-backend/src/frontend/mobile-storefront-refinement.dom.spec.ts',
 'cronox-backend/src/frontend/product-recommendations.dom.spec.ts', 'cronox-backend/src/frontend/responsive-design.dom.spec.ts',
 'cronox-front/admin.html', 'cronox-front/assets/about-cronox.css', 'cronox-front/assets/admin-shell.js',
 'cronox-front/assets/cart.css', 'cronox-front/assets/gallery.css', 'cronox-front/assets/info-page.css',
 'cronox-front/assets/product-page.css', 'cronox-front/assets/store.css', 'cronox-front/assets/store.min.css',
 'cronox-front/aviso-legal.html', 'cronox-front/cart.html', 'cronox-front/checkout-success.html', 'cronox-front/checkout.html',
 'cronox-front/cookie-policy.html', 'cronox-front/develop.html', 'cronox-front/event-register.html', 'cronox-front/events.html',
 'cronox-front/faqs.html', 'cronox-front/favorites.html', 'cronox-front/gallery.html', 'cronox-front/index.html',
 'cronox-front/mail-preferences.html', 'cronox-front/privacy-policy.html', 'cronox-front/producto.html', 'cronox-front/profile.html',
 'cronox-front/returns-exchanges.html', 'cronox-front/shipping-policy.html', 'cronox-front/sobre-cronox.html', 'cronox-front/terms-of-service.html',
]);
const reviewedTracked = tracked.filter(name => approvedTracked.has(name));
const fresh = git(['ls-files', '--others', '--exclude-standard']).split('\n').filter(name => /^(cronox-backend\/prisma\/migrations\/20261125\d+_black_friday_[^/]+\/migration\.sql|cronox-backend\/scripts\/(review-black-friday|test-black-friday-migration-local)\.cjs|cronox-backend\/src\/(frontend\/black-friday\.dom\.spec\.ts|key-screen\/black-friday(?:\.spec)?\.ts)|cronox-front\/assets\/(?:admin-)?black-friday\.(?:js|css)|docs\/black-friday-(?:visual-local|production-release)\.md|tests\/black-friday\/[^/]+\.(?:js|cjs))$/.test(name));
const files = [...reviewedTracked, ...fresh];
if (files.some(name => name.startsWith('output/') || /\.env|\.private|node_modules/.test(name))) throw new Error('PRIVATE_OR_OPERATIONAL_PATH');
fs.writeFileSync('output/black-friday-release/reviewed-manifest.json', JSON.stringify(files, null, 2));
cp.execFileSync('git', ['add', '--', ...files], { stdio: 'inherit', windowsHide: true });
console.log(JSON.stringify({ stagedFiles: files.length, excluded: git(['ls-files', '--others', '--exclude-standard']).split('\n').filter(Boolean) }));
