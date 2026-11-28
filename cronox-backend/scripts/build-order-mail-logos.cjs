// Deterministic email-compatible exports of the exact topbar artwork.
const path = require('node:path');
const fs = require('node:fs');
const sharp = require('sharp');
const { orderRingSvg } = require('./order-mail-rings.cjs');
const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'cronox-front/assets/mail/order-confirmation');
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const source = path.join(root, 'cronox-front/assets/logo-topbar.webp');
  // Preserve the exact original silhouette/alpha. WEBP RGB compression must
  // not introduce grey/coloured fringes into the monochrome email variants.
  const cropped = await sharp(source).trim({ background: '#00000000', threshold: 1 }).png().toBuffer();
  const { width, height } = await sharp(cropped).metadata();
  const alpha = await sharp(cropped).extractChannel('alpha').raw().toBuffer();
  const mono = color => sharp({ create: { width, height, channels: 3, background: color } })
    .joinChannel(alpha, { raw: { width, height, channels: 1 } }).png().toBuffer();
  const black = await mono('#000000'), white = await mono('#ffffff');
  await sharp(black).png().toFile(path.join(out, 'logo-light.png'));
  await sharp(white).png().toFile(path.join(out, 'logo-dark.png'));
  await sharp(black).png().toFile(path.join(out, 'logo-black-v2.png'));
  await sharp(white).png().toFile(path.join(out, 'logo-white-v2.png'));
  // The approved welcome uses a distinct original crop: keep its 522 x 132
  // geometry rather than substituting the topbar's 522 x 135 crop.
  const welcome = path.join(root, 'cronox-front/assets/mail/welcome');
  const welcomeSource = path.join(welcome, 'logo-cronox.png');
  const wm = await sharp(welcomeSource).metadata();
  const wa = await sharp(welcomeSource).extractChannel('alpha').raw().toBuffer();
  for (const [name, color] of [['black', '#000000'], ['white', '#ffffff']]) {
    await sharp({ create: { width: wm.width, height: wm.height, channels: 3, background: color } })
      .joinChannel(wa, { raw: { width: wm.width, height: wm.height, channels: 1 } }).png()
      .toFile(path.join(welcome, `logo-${name}-v2.png`));
  }
  // Same centre and evenly spaced radii in every version. Raster PNGs also
  // work in mail clients which cannot display inline SVG. No content baked in.
  for (const theme of ['light', 'dark']) for (let selected = 1; selected <= 5; selected++) {
    await sharp(Buffer.from(orderRingSvg(selected, theme))).png().toFile(path.join(out, `rings-${selected}-${theme}.png`));
  }
  console.log('Cropped official logos and ten concentric-ring email PNGs exported.');
})().catch(error => { console.error(error.message); process.exitCode = 1; });
