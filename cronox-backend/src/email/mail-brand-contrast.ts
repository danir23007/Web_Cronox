import { parseDocument } from 'htmlparser2';

const root = 'https://cronox.es/assets/mail/';
export const BRAND_BLACK = root + 'order-confirmation/logo-black-v2.png';
export const BRAND_WHITE = root + 'order-confirmation/logo-white-v2.png';

export function lightBrandSurface(value: string) {
  let hex = value.replace('#', '');
  if (hex.length === 3) hex = [...hex].map(c => c + c).join('');
  const luminance = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
    .reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
  return (luminance + .05) / .05 >= 1.05 / (luminance + .05);
}

export function brandAsset(src: string, light: boolean) {
  if (src === 'https://frqlgocxnyppzdgxxjuq.supabase.co/storage/v1/object/public/gallery/NOREPLY/images/2026/10/1792382566598-f15b4780-2677-441c-bacd-6bd34cb8ab79.png'
    || /^https:\/\/cronox\.es\/assets\/mail\/welcome\/logo-(?:cronox|black-v2|white-v2)\.png$/.test(src))
    return root + `welcome/logo-${light ? 'black' : 'white'}-v2.png`;
  if (src === 'https://frqlgocxnyppzdgxxjuq.supabase.co/storage/v1/object/public/gallery/NOREPLY/images/2026/10/1792388573977-cd6b7ad1-e38e-4790-a17c-317b8974c300.png')
    return root + `global-footer/instagram-${light ? 'black' : 'white'}-v2.png`;
  if (/^https:\/\/cronox\.es\/assets\/mail\/order-confirmation\/logo-(?:light|dark|black-v2|white-v2)\.png(?:\?.*)?$/.test(src))
    return light ? BRAND_BLACK : BRAND_WHITE;
  const social = /^https?:\/\/[^/]+\/assets\/mail\/global-footer\/(instagram|tiktok|youtube)-(?:light|dark|black-v2|white-v2)\.png(?:\?.*)?$/.exec(src);
  return social ? src.replace(/(instagram|tiktok|youtube)-[^/]+\.png(?:\?.*)?$/, `$1-${light ? 'black' : 'white'}-v2.png`) : src;
}

/** Final, shared HTML pass. Edit source offsets rather than serialize the mail:
 * preserve copy, dimensions, links, tables, Handlebars and all non-brand assets.
 * Paint the EXISTING surface with the SAME colour as an image layer. Gmail's
 * automatic colour conversion leaves image paint intact; clients without CSS
 * gradients retain the original bgcolor. No paint is added to an image itself.
 * Explicit order/footer dark palettes supply matching image paint in their CSS.
 */
export function withMailBrandContrast(source: string): string {
  // Gmail removes prefers-color-scheme rules. Its documented light-only meta
  // opt-out preserves authored colours instead of leaving raster assets behind
  // when it inverts a surface. Explicit author dark CSS still pairs the order
  // and footer variants in clients which support it. Never infer client support
  // from browser emulation alone.
  if (/<(?:html|head|body)\b/i.test(source)) {
    const authorLightOnly = !source.includes('data-cronox-brand-color-policy="v2"') &&
      /<meta\b[^>]*name=["']color-scheme["'][^>]*content=["']light only["']/i.test(source);
    for (const name of ['color-scheme', 'supported-color-schemes']) {
      const meta = new RegExp(`<meta\\b[^>]*name=["']${name}["'][^>]*>`, 'i');
      const tag = `<meta name="${name}" content="light only"${authorLightOnly ? '' : ' data-cronox-brand-color-policy="v2"'}>`;
      source = meta.test(source) ? source.replace(meta, tag)
        : /<head\b[^>]*>/i.test(source) ? source.replace(/<head\b[^>]*>/i, '$&' + tag) : tag + source;
    }
  }
  // Upgrade stored styles too; active snapshots may predate this renderer.
  source = source.replace(/(\.cronox-global-footer,\.cronox-global-footer td\{background-color:#151519!important;)(?!background-image:)/g,
    '$1background-image:linear-gradient(#151519,#151519)!important;')
    .replace(/(\.order-circle-[1-5]\{background-image:url\("[^"\n]+rings-[1-5]-dark\.png[^"\n]*"\))(?!,linear-gradient)/g,
      '$1,linear-gradient(#1b1b1b,#1b1b1b)');
  // Outlook web/mobile can expose dark mode through data-ogsc/data-ogsb rather
  // than the media feature. Repeat ONLY the existing brand-zone dark rules,
  // keeping each palette and its complementary PNG visibility together.
  source = source.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, style => {
    if (style.includes('[data-ogsc]')) return style;
    const start = style.indexOf('@media(prefers-color-scheme:dark){');
    if (start < 0) return style;
    const open = style.indexOf('{', start); let depth = 1, end = open + 1;
    for (; end < style.length && depth; end++) {
      if (style[end] === '{') depth++; else if (style[end] === '}') depth--;
    }
    if (depth) return style;
    const dark = style.slice(open + 1, end - 1);
    const rules = [...dark.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m =>
      m[1].split(',').every(selector => /^\s*\.(?:order-|cronox-footer-|cronox-global-footer)/.test(selector)));
    let outlook = rules.map(m => m[1].split(',').flatMap(selector =>
      ['[data-ogsc] ', '[data-ogsb] '].map(prefix => prefix + selector.trim())).join(',') + '{' + m[2] + '}').join('');
    if (outlook && style.includes('.order-circle-canvas .order-confirmation{background-color:transparent!important;}'))
      outlook += '[data-ogsc] .order-circle-canvas .order-confirmation,[data-ogsb] .order-circle-canvas .order-confirmation{background-color:transparent!important;}';
    return style.replace(/<\/style>$/i, outlook + '</style>');
  });
  const tree = parseDocument(source, { withStartIndices: true, withEndIndices: true });
  const changes = new Map<any, string>();
  const opening = (node: any) => changes.get(node) ?? source.slice(node.startIndex, source.indexOf('>', node.startIndex) + 1);
  const paint = (node: any, background: string) => {
    let tag = opening(node);
    if (/linear-gradient\(/i.test(tag)) return;
    const gradient = `linear-gradient(${background},${background})`;
    if (/\bstyle="/i.test(tag)) tag = tag.replace(/style="([^"]*)"/i, (_all, style: string) => {
      const next = /background-image\s*:/i.test(style)
        ? style.replace(/(background-image\s*:\s*)([^;]+)/i, (_m, key, value) => `${key}${value},${gradient}`)
        : style + `;background-image:${gradient};`;
      return `style="${next}"`;
    });
    else tag = tag.replace(/>$/, ` style="background-image:${gradient};">`);
    changes.set(node, tag);
  };
  const walk = (node: any, background = '#111111', surface?: any) => {
    const style = node.attribs?.style || '';
    const own = /(?:^|;)\s*background(?:-color)?\s*:\s*(#[\da-f]{6}|#[\da-f]{3})(?=[;\s!]|$)/i.exec(style)?.[1]
      || (/^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(node.attribs?.bgcolor || '') ? node.attribs.bgcolor : undefined);
    if (own) { background = own; surface = node; }
    if (node.name === 'img') {
      const src = node.attribs.src || '';
      const classes = (node.attribs.class || '').split(/\s+/);
      // Existing complementary images keep their independent visibility rules.
      // The approved welcome's footer overlays the dark lower portion of its
      // curtain photograph; the page's light fallback is not that local zone.
      const light = classes.some((c: string) => ['order-logo-dark', 'cronox-footer-dark', 'welcome-instagram'].includes(c)) ? false
        : classes.some((c: string) => ['order-logo-light', 'cronox-footer-light'].includes(c)) ? true : lightBrandSurface(background);
      const next = brandAsset(src, light);
      if (next !== src) changes.set(node, opening(node).replace(src, next));
      if (brandAsset(src, !light) !== src || /(?:logo-(?:black|white)|(?:instagram|tiktok|youtube)-(?:black|white))-v2\.png/.test(src)) {
        if (surface) paint(surface, background);
      }
    }
    node.children?.forEach((child: any) => walk(child, background, surface));
  };
  walk(tree);
  return [...changes].sort(([a], [b]) => b.startIndex - a.startIndex).reduce((html, [node, tag]) =>
    html.slice(0, node.startIndex) + tag + html.slice(source.indexOf('>', node.startIndex) + 1), source);
}

/** Never introduces a header or alters a custom logo. */
export function brandDocument<T>(document: T): T {
  const copy = JSON.parse(JSON.stringify(document));
  const walk = (value: any, background = '#111111') => {
    if (!value || typeof value !== 'object') return;
    background = value.background || value.page?.background || background;
    if (typeof value.src === 'string') value.src = brandAsset(value.src, lightBrandSurface(background));
    if (typeof value.html === 'string') value.html = withMailBrandContrast(value.html);
    for (const child of Object.values(value)) if (child && typeof child === 'object') {
      if (Array.isArray(child)) child.forEach(v => walk(v, background)); else walk(child, background);
    }
  };
  walk(copy);
  return copy;
}
