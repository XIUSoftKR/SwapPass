// Renders the README and Chrome Web Store images in docs/images from the real popup, with sample accounts and a
// stubbed chrome API. Needs Playwright: node scripts/render-images.js
// With only playwright-core installed, set PLAYWRIGHT_CHANNEL=chrome to use the Chrome that is already installed.
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('playwright-core')); }
const path = require('path'), fs = require('fs');
const repo = path.resolve(__dirname, '..'), out = path.join(repo, 'docs/images');
const ext = path.join(repo, 'extension');
const msgs = (loc) => JSON.parse(fs.readFileSync(path.join(ext, `_locales/${loc}/messages.json`), 'utf8'));
const now = Date.now() / 1000;
const long = [{ name: 'ssid', expirationDate: now + 86400 * 30 }];
const sample = {
  en: [
    { id: 'a', sub: 's1', name: 'main', info: { ok: true, riotId: 'XIUisCute#KR1', region: 'KR', xbox: true, gamePass: 'ACTIVE', gamertag: 'XiuPom', username: 'xiu_main' }, cookies: long },
    { id: 'b', sub: 's2', name: 'practice', info: { ok: true, riotId: 'SneakyXIU#SHH', region: 'JP', xbox: false, username: 'xiu_practice' }, cookies: long },
    { id: 'c', sub: 's3', name: '', info: { ok: false, error: 'expired', riotId: 'XIUSignedOut#OOPS', region: 'AP', username: 'owl99' }, cookies: long },
    { id: 'd', sub: 's4', name: 'NA alt', info: { ok: true, riotId: 'XIUSnackStash#SNACK', region: 'NA', xbox: false, username: 'xiu_na' }, cookies: long },
    { id: 'e', sub: 's5', name: 'second account', cookies: long },
  ],
  ko: [
    { id: 'a', sub: 's1', name: '본계', info: { ok: true, riotId: '시우는귀여워#KR1', region: 'KR', xbox: true, gamePass: 'ACTIVE', gamertag: 'XiuPom', username: 'xiu_main' }, cookies: long },
    { id: 'b', sub: 's2', name: '연습용', info: { ok: true, riotId: '시우몰래한판#SHH', region: 'JP', xbox: false, username: 'xiu_practice' }, cookies: long },
    { id: 'c', sub: 's3', name: '', info: { ok: false, error: 'expired', riotId: '시우가로그아웃함#OOPS', region: 'AP', username: 'owl99' }, cookies: long },
    { id: 'd', sub: 's4', name: '북미 서버', info: { ok: true, riotId: '시우의간식창고#SNACK', region: 'NA', xbox: false, username: 'xiu_na' }, cookies: long },
    { id: 'e', sub: 's5', name: '친구 계정', cookies: long },
  ],
};
const stub = ({ m, list, current, lang, saved }) => {
  window.chrome = {
    i18n: { getUILanguage: () => lang, getMessage: (k, a = []) => (m[k]?.message || '').replace(/\$(\d)/g, (_, i) => a[i - 1] ?? '') },
    storage: { onChanged: { addListener() {} } },
    management: { getSelf: async () => ({ installType: 'normal' }) },
    runtime: { getManifest: () => ({ version: '1.0.6' }), sendMessage: async (x) => x.type === 'status' ? { accounts: list, currentSub: current, loggedIn: !!current, autoSave: true, lastSaved: saved ? { id: saved, at: Date.now() } : null } : {} },
  };
};
const iconB64 = fs.readFileSync(path.join(ext, 'icons/icon128.png')).toString('base64');
const font = path.join(ext, 'fonts/pretendard.css');
const COPY = {
  en: { h1a: 'Game Pass linking', h1b: 'for Riot accounts', p: 'Find the linked account and switch<br>without signing out to move the link.' },
  ko: { h1a: 'Riot 계정의', h1b: 'Game Pass 연결 관리', p: '연결된 계정을 찾아 주고<br>로그아웃 없이 계정을 바꿔 연결을 옮깁니다.' },
};
function compose(lang) {
  const c = COPY[lang];
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><link rel="stylesheet" href="file://${font}"><style>
  *{margin:0;box-sizing:border-box} body{width:1280px;height:800px;background:#101114;color:#f2f3f5;font-family:"Pretendard Variable",Pretendard,sans-serif;-webkit-font-smoothing:antialiased;word-break:keep-all;
  display:grid;grid-template-columns:1fr 380px;align-items:center;gap:80px;padding:0 120px 0 96px}
  .brand{display:flex;align-items:center;gap:14px;font-size:30px;font-weight:700;letter-spacing:-.5px} .brand img{width:56px;height:56px;border-radius:14px}
  h1{margin-top:44px;font-size:60px;line-height:1.15;font-weight:700;letter-spacing:-1.5px} h1 span{color:#77a9f0}
  p{margin-top:24px;font-size:22px;line-height:1.5;color:#b0b8c1}
  iframe{width:380px;height:600px;border:1px solid #26282e;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.55);background:#101114}
  </style></head><body><div><div class="brand"><img src="data:image/png;base64,${iconB64}">SwapPass</div>
  <h1><span>${c.h1a}</span><br>${c.h1b}</h1><p>${c.p}</p></div>
  <iframe src="file://${ext}/popup.html"></iframe></body></html>`;
}
(async () => {
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {});
  const shot = async ({ file, w, h, scale, scheme = 'dark', url, html, lang = 'en', list, current = 's2', saved, fullPage }) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale, colorScheme: scheme });
    await page.addInitScript(stub, { m: msgs(lang), list, current, lang, saved });
    if (html) { const f = path.join(out, `_compose-${lang}.html`); fs.writeFileSync(f, html); await page.goto('file://' + f); }
    else await page.goto(url);
    await page.waitForTimeout(700);
    const opts = { path: path.join(out, file) };
    if (fullPage) opts.fullPage = true;
    await page.screenshot(opts);
    await page.close();
  };
  const popup = 'file://' + path.join(ext, 'popup.html');
  await shot({ file: 'hero.png', w: 1280, h: 800, scale: 2, html: compose('en'), list: sample.en });
  await shot({ file: 'screenshot-en.png', w: 1280, h: 800, scale: 1, html: compose('en'), list: sample.en });
  await shot({ file: 'screenshot-ko.png', w: 1280, h: 800, scale: 1, html: compose('ko'), lang: 'ko', list: sample.ko });
  await shot({ file: 'popup-light.png', w: 380, h: 600, scale: 2, scheme: 'light', url: popup, list: sample.en, fullPage: true });
  await shot({ file: 'popup-empty.png', w: 380, h: 300, scale: 2, url: popup, list: [], current: null, fullPage: true });
  // Right after a sign-in saved an account: the popup marks the new row and says so
  await shot({ file: 'popup-saved.png', w: 380, h: 600, scale: 2, url: popup, list: sample.en, current: 's4', saved: 'd', fullPage: true });
  // Small promo tile
  const promo = await browser.newPage({ viewport: { width: 440, height: 280 }, deviceScaleFactor: 1 });
  await promo.setContent(`<html><head><link rel="stylesheet" href="file://${font}"><style>*{margin:0}body{width:440px;height:280px;background:#101114;color:#f2f3f5;
    font-family:"Pretendard Variable",Pretendard,sans-serif;-webkit-font-smoothing:antialiased;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px}
    img{width:88px;height:88px;border-radius:22px} b{font-size:44px;font-weight:700;letter-spacing:-1px}</style></head>
    <body><img src="data:image/png;base64,${iconB64}"><b>SwapPass</b></body></html>`);
  await promo.waitForTimeout(500);
  await promo.screenshot({ path: path.join(out, 'promo-440x280.png') });
  await browser.close();
  for (const f of fs.readdirSync(out)) if (f.startsWith('_compose')) fs.unlinkSync(path.join(out, f));
})();
