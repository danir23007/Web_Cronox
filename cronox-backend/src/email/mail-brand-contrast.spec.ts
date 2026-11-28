import { JSDOM } from 'jsdom';
import { brandDocument, withMailBrandContrast, BRAND_BLACK, BRAND_WHITE } from './mail-brand-contrast';
import sharp from 'sharp';
import { join } from 'node:path';
import { renderMail, effectiveMailHtml } from './managed/mail-renderer';

describe('shared final email brand contrast', () => {
  it.each(['#ffffff', '#111111'].flatMap(header => ['#ffffff', '#111111'].map(footer => [header, footer])))
  ('evaluates header %s and footer %s independently without changing geometry or links', (header, footer) => {
    const image = '<a href="https://cronox.es"><img src="https://cronox.es/assets/mail/order-confirmation/logo-light.png" width="148" alt="CRONOX" style="display:block;width:148px;margin:0;"></a>';
    const source = `<html><body><table><tr><td bgcolor="${header}" style="padding:24px;">${image}</td></tr><tr><td bgcolor="${footer}" style="padding:14px;">${image}<img alt="Instagram" width="20" height="20" src="https://cronox.es/assets/mail/global-footer/instagram-dark.png"></td></tr></table></body></html>`;
    const result = withMailBrandContrast(source), dom = new JSDOM(result).window.document;
    const logos = [...dom.querySelectorAll('img[alt="CRONOX"]')];
    expect(logos.map(i => i.getAttribute('src'))).toEqual([header, footer].map(bg => bg === '#ffffff' ? BRAND_BLACK : BRAND_WHITE));
    expect(dom.querySelector('img[alt="Instagram"]')?.getAttribute('src')).toContain(footer === '#ffffff' ? 'black-v2' : 'white-v2');
    for (const logo of logos) {
      expect(logo.getAttribute('width')).toBe('148');
      expect(logo.getAttribute('style')).toBe('display:block;width:148px;margin:0;');
      expect(logo.parentElement?.getAttribute('href')).toBe('https://cronox.es');
      expect(logo.closest('td')?.getAttribute('style')).toContain('linear-gradient');
    }
    expect(withMailBrandContrast(result)).toBe(result);
  });
  it('never inserts a header or touches a custom image', () => {
    const doc = { blocks: [{ type: 'text', text: 'Sin cabecera' }, { type: 'image', src: 'https://example.test/custom.png' }] };
    expect(brandDocument(doc)).toEqual(doc);
    expect(withMailBrandContrast('<p>Sin cabecera</p>')).toBe('<p>Sin cabecera</p>');
  });
  it('retains complementary dark-mode variants and upgrades stored dark styles', () => {
    const html = '<style>.order-circle-1{background-image:url("https://cronox.es/assets/mail/order-confirmation/rings-1-dark.png?v=2")!important;}</style><table bgcolor="#ffffff"><tr><td><img class="order-logo-light" src="https://cronox.es/assets/mail/order-confirmation/logo-light.png"><img class="order-logo-dark" src="https://cronox.es/assets/mail/order-confirmation/logo-dark.png"></td></tr></table>';
    const result = withMailBrandContrast(html);
    expect(result).toContain(BRAND_BLACK); expect(result).toContain(BRAND_WHITE);
    expect(result).toContain(',linear-gradient(#1b1b1b,#1b1b1b)!important');
    expect(withMailBrandContrast(result)).toBe(result);
  });
  it('opts out of Gmail automatic inversion while retaining authored dark CSS and Outlook selectors', () => {
    const html = '<html><head><meta name="color-scheme" content="light dark"><style>@media(prefers-color-scheme:dark){.order-logo-light{display:none!important}.order-logo-dark{display:block!important}}</style></head><body>Mensaje</body></html>';
    const result = withMailBrandContrast(html);
    expect(result).toContain('content="light only" data-cronox-brand-color-policy="v2"');
    expect(result).toContain('@media(prefers-color-scheme:dark)');
    expect(result).toContain('[data-ogsc] .order-logo-dark,[data-ogsb] .order-logo-dark{display:block!important}');
    expect(withMailBrandContrast(result)).toBe(result);
  });
  it('keeps automatic palette protection distinct from the editor light-only page setting', () => {
    const rendered = renderMail({ blocks: [{ type: 'text', text: 'Contenido original' }] }, 'Asunto');
    const effective = effectiveMailHtml(rendered.html);
    expect(effective).toContain('data-cronox-brand-color-policy="v2"');
    expect(effective).not.toContain('class="mail-html-page"');
    expect(effective).toContain('margin:0;background:#111111;color:#eeeeee;');
    expect(effective).toContain('Contenido original');
  });
  it('exports social variants as transparent, pure black and white PNGs', async () => {
    for (const icon of ['instagram', 'tiktok', 'youtube']) for (const [theme, rgb] of [['black', 0], ['white', 255]] as const) {
      const { data, info } = await sharp(join(__dirname, '../../../cronox-front/assets/mail/global-footer', `${icon}-${theme}-v2.png`)).raw().toBuffer({ resolveWithObject: true });
      expect(info.channels).toBe(4); expect(info.width).toBe(60); expect(info.height).toBe(60);
      let transparent = false, opaque = false;
      for (let i = 0; i < data.length; i += 4) {
        if (!data[i + 3]) transparent = true;
        else { opaque = true; expect([...data.subarray(i, i + 3)]).toEqual([rgb, rgb, rgb]); }
      }
      expect(transparent && opaque).toBe(true);
    }
  });
});
