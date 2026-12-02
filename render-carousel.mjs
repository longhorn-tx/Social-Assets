// Composites carousel slides: clean background + gradient + Montserrat copy + Longhorn logo.
// Usage: node render-carousel.mjs carousels/<name>
// Reads <dir>/slides.json and <dir>/backgrounds/<id>.(png|jpg|webp); writes <dir>/slides/<code>-<id>.png at 1080x1350.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('Usage: node render-carousel.mjs carousels/<name>');
const root = path.dirname(new URL(import.meta.url).pathname);
const spec = JSON.parse(await readFile(path.join(dir, 'slides.json'), 'utf8'));
const { width: W, height: H } = spec.size;

const dataUri = async (file, type) => `data:${type};base64,${(await readFile(file)).toString('base64')}`;
const font = (w) => dataUri(path.join(root, 'brand/fonts', `montserrat-latin-${w}-normal.woff2`), 'font/woff2');
const logo = await dataUri(path.join(root, 'brand/longhorn-logo-white.png'), 'image/png');
const fonts = { 500: await font(500), 600: await font(600), 800: await font(800) };
const bgFiles = await readdir(path.join(dir, 'backgrounds'));

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '&rsquo;');

const css = `
${[500, 600, 800].map((w) => `@font-face{font-family:M;font-weight:${w};src:url(${fonts[w]}) format('woff2');}`).join('')}
:root{--ink:#0b0a09;--white:#fff;--cream:#f2e6cf;--gold:#d6a63a;--pad:84px}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;background:var(--ink);overflow:hidden}
.slide{position:relative;width:${W}px;height:${H}px;font-family:M,sans-serif;color:var(--white)}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.shade{position:absolute;inset:0}
.copy{position:absolute;left:var(--pad);right:var(--pad);display:flex;flex-direction:column;gap:26px}
h1{font-weight:800;text-transform:uppercase;font-size:74px;line-height:1.04;letter-spacing:.5px;text-wrap:balance;text-shadow:0 2px 18px rgba(0,0,0,.5)}
h1 .num{color:var(--gold)}
p{font-weight:500;font-size:35px;line-height:1.36;color:var(--cream);max-width:860px;text-wrap:pretty;text-shadow:0 1px 3px rgba(0,0,0,.7),0 2px 16px rgba(0,0,0,.6)}
.gold{color:var(--gold)}
.rule{width:132px;height:3px;background:var(--gold);border-radius:2px}
.logo{position:absolute;filter:drop-shadow(0 3px 14px rgba(0,0,0,.6))}
.logo-halo{position:absolute;width:320px;height:300px;border-radius:50%;background:radial-gradient(closest-side,rgba(11,10,9,.62),rgba(11,10,9,0))}
.swipe{position:absolute;right:34px;top:50%;width:70px;height:70px;margin-top:-35px;border-radius:50%;
  border:2px solid rgba(242,230,207,.85);background:rgba(11,10,9,.35);display:grid;place-items:center}
.swipe svg{width:30px;height:30px}
.footer{position:absolute;left:0;right:0;bottom:64px;text-align:center;font-weight:600;font-size:24px;
  letter-spacing:7px;text-transform:uppercase;color:var(--cream);text-shadow:0 2px 10px rgba(0,0,0,.6)}

/* layouts */
.top-center .copy{top:0;align-items:center;text-align:center}
.top-center .shade{background:linear-gradient(to bottom,rgba(11,10,9,.9) 0%,rgba(11,10,9,.75) 26%,rgba(11,10,9,.42) 42%,rgba(11,10,9,0) 58%)}
.hero.top-center h1{font-size:68px}
.top-center p{max-width:820px}
.bottom-left .copy{bottom:96px}
.bottom-left .shade{background:linear-gradient(to top,rgba(11,10,9,.94) 0%,rgba(11,10,9,.78) 24%,rgba(11,10,9,.35) 44%,rgba(11,10,9,0) 60%)}
.top-left .copy{top:96px;right:330px}
.top-left .shade{background:
  radial-gradient(ellipse 110% 64% at 0% 0%,rgba(11,10,9,.92) 0%,rgba(11,10,9,.76) 50%,rgba(11,10,9,0) 100%),
  linear-gradient(to bottom,rgba(11,10,9,.45) 0%,rgba(11,10,9,0) 40%)}
.cta .copy{top:0;align-items:center;text-align:center}
.cta .shade{background:
  linear-gradient(to bottom,rgba(11,10,9,.9) 0%,rgba(11,10,9,.6) 26%,rgba(11,10,9,0) 42%),
  linear-gradient(to top,rgba(11,10,9,.94) 0%,rgba(11,10,9,.7) 22%,rgba(11,10,9,0) 40%)}
.cta .contact{position:absolute;left:var(--pad);right:var(--pad);bottom:128px;text-align:center;
  font-weight:600;font-size:36px;line-height:1.45;color:var(--cream);text-shadow:0 2px 12px rgba(0,0,0,.6)}
`;

function slideHtml(s, bg) {
  const head = `${s.numeral ? `<span class="num">${s.numeral}</span> ` : ''}${esc(s.headline)}`;
  const sub = s.subtextHtml ?? (s.subtext ? esc(s.subtext) : '');
  const subStyle = s.subWeight ? ` style="font-weight:${s.subWeight}"` : '';
  const hero = s.logo === 'hero';
  const logoW = hero ? (s.layout === 'cta' ? 300 : 250) : 132;
  const logoH = Math.round((logoW * 924) / 1148);
  const pad = 84;
  // Hero logo sits above the headline; small logo sits in the corner of the dark zone.
  let logoPos, copyTop = '';
  if (hero) {
    logoPos = `left:${(W - logoW) / 2}px;top:64px`;
    copyTop = `top:${64 + logoH + 40}px`;
  } else if (s.layout === 'bottom-left' || s.layout === 'top-center') {
    logoPos = `right:${pad - 20}px;bottom:52px`;
  } else {
    logoPos = `right:${pad - 20}px;top:64px`;
  }
  if (!hero && s.layout === 'top-center') copyTop = 'top:112px';
  const halo = logoPos.replace(/(right|left):(\d+)px/, (_, k, v) => `${k}:${v - 94}px`).replace(/(top|bottom):(\d+)px/, (_, k, v) => `${k}:${v - 96}px`);
  if (s.layout === 'bottom-left') copyTop = '';
  const swipe = s.swipe
    ? `<div class="swipe"><svg viewBox="0 0 24 24" fill="none" stroke="#f2e6cf" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg></div>`
    : '';
  const ctaBlock = s.layout === 'cta'
    ? `<div class="contact">${sub}</div>${s.footer ? `<div class="footer">${esc(s.footer)}</div>` : ''}`
    : '';
  const copySub = s.layout === 'cta' ? '' : sub ? `<p${subStyle}>${sub}</p>` : '';
  const bottomPad = s.layout === 'bottom-left' ? ' style="bottom:96px;right:260px"' : copyTop ? ` style="${copyTop}"` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="slide ${s.layout}${hero ? ' hero' : ''}">
  <img class="bg" src="${bg}">
  <div class="shade"></div>
  <div class="copy"${bottomPad}>
    <h1>${head}</h1>
    ${s.rule ? '<div class="rule"></div>' : ''}
    ${copySub}
  </div>
  ${ctaBlock}
  ${hero ? '' : `<div class="logo-halo" style="${halo}"></div>`}
  <img class="logo" src="${logo}" style="width:${logoW}px;${logoPos}">
  ${swipe}
</div></body></html>`;
}

await mkdir(path.join(dir, 'slides'), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
for (const s of spec.slides) {
  const file = bgFiles.find((f) => f.startsWith(`${s.id}.`));
  if (!file) { console.warn(`Slide ${s.id}: no background yet, skipped`); continue; }
  const ext = path.extname(file).slice(1).replace('jpg', 'jpeg');
  await page.setContent(slideHtml(s, await dataUri(path.join(dir, 'backgrounds', file), `image/${ext}`)), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const out = path.join(dir, 'slides', `${spec.code}-${s.id}.png`);
  await page.screenshot({ path: out });
  console.log(`Slide ${s.id} -> ${out}`);
}
await browser.close();
