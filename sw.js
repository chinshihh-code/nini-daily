/* 曼妮的魔法城堡・離線模式 Service Worker
 * 改了網站內容不用改這裡：網頁一律「有網路先抓最新、沒網路用存好的」。
 * 只有新增了「新的檔案種類／資料夾」時，才需要把路徑加進 CORE 並把 VERSION 加 1。
 */
const VERSION = 'v32';
const CORE = 'nini-core-' + VERSION;   // 網頁與程式
const FONT = 'nini-font-v1';           // 教育部標準楷書（16 MB，分開存，改版不用重抓）
const EXT = 'nini-ext-v1';
const TUTTLE = 'nini-tuttle-v1';      // Tuttle Twins 加密書頁與有聲書（檔名帶版本，存一次就好）             // 外部資源（Tailwind、字型 CSS、彩帶、新聞圖片）

const CORE_FILES = [
  './', 'index.html', 'manifest.webmanifest', 'offline.js', 'peach-tw.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'guoyu/', 'guoyu/index.html',
  'guoyu/ziyin/', 'guoyu/ziyin/index.html', 'guoyu/ziyin/data.js',
  'guowen/', 'guowen/index.html', 'guowen/data/u1.js', 'guowen/data/u2.js', 'guowen/data/u3.js', 'guowen/data/u4.js', 'guowen/data/u5.js', 'guowen/data/u6.js', 'guowen/data/u7.js', 'guowen/data/u8.js', 'guowen/data/u9.js', 'guowen/data/u10.js', 'guowen/data/u11.js', 'guowen/data/u12.js', 'guowen/data/u13i.js', 'guowen/data/u13.js', 'guowen/data/u14.js', 'guowen/data/u15.js', 'guowen/data/u16.js', 'guowen/data/u17.js', 'guowen/data/pgcfg.js', 'guowen/data/videos.js',
  'english/', 'english/index.html', 'chinese/', 'chinese/index.html',
  'debate/', 'debate/index.html', 'debate/sets.json', 'debate/stars.js', 'debate/rec-save.js', 'debate/vote.js',
  'debate/app.css', 'debate/app.js', 'debate/words.html', 'debate/data/words.js', 'debate/theme.js',
  'tuttle/', 'tuttle/index.html', 'tuttle/app.css', 'tuttle/app.js'
];
const FONT_FILE = 'guoyu/fonts/edukai-5.1.ttf';
const EXT_FILES = [
  'https://cdn.tailwindcss.com',
  'https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js',
  'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700;900&display=swap',
  'https://fonts.googleapis.com/css2?family=Fredoka:wght@500..700&family=Nunito:wght@400..800&family=Noto+Sans+TC:wght@400;700&display=swap',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+TC:wght@400;500;700&display=swap'
];

const abs = p => new URL(p, self.registration.scope).href;

async function fetchExt(url) {
  try { const r = await fetch(url, { mode: 'cors', cache: 'reload' }); if (r.ok) return r; } catch (e) {}
  return fetch(url, { mode: 'no-cors', cache: 'reload' });
}
async function putExt(cache, url) {
  try { const r = await fetchExt(url); if (r.ok || r.type === 'opaque') await cache.put(url, r); } catch (e) {}
}

/* 英文辯論：把每一組辯論頁和圖片都存起來（之後新增的也會自動存） */
async function cacheNews() {
  const core = await caches.open(CORE), ext = await caches.open(EXT);
  let pages = [];
  /* 英文辯論：讀 debate/sets.json，每一組辯論頁和圖片也都存起來 */
  try {
    const s = await (await fetch(abs('debate/sets.json'), { cache: 'reload' })).json();
    pages = pages.concat(s.map(t => 'debate/' + t + '/'), s.map(t => 'debate/data/' + t + '.js'));
  } catch (e) {}
  for (const p of pages) {
    const url = abs(p);
    if (await core.match(url)) continue;   // 已存過；看新聞時會自動更新
    try {
      const r = await fetch(url, { cache: 'reload' });
      if (!r.ok) continue;
      const html = await r.clone().text();
      await core.put(url, r);
      const imgs = html.match(/https:\/\/upload\.wikimedia\.org\/[^"'\s)]+\.(?:jpe?g|png|gif|webp|svg)/gi) || [];
      for (const u of new Set(imgs)) if (!(await ext.match(u))) await putExt(ext, u);
    } catch (e) {}
  }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const core = await caches.open(CORE);
    await core.addAll(CORE_FILES.map(p => new Request(abs(p), { cache: 'reload' })));
    const font = await caches.open(FONT);
    if (!(await font.match(abs(FONT_FILE)))) {
      try { await font.add(new Request(abs(FONT_FILE), { cache: 'reload' })); } catch (e) {}
    }
    const ext = await caches.open(EXT);
    await Promise.all(EXT_FILES.map(u => putExt(ext, u)));
    await cacheNews();
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keep = [CORE, FONT, EXT, TUTTLE];
    for (const k of await caches.keys()) if (k.startsWith('nini-') && !keep.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'refresh-news') e.waitUntil(cacheNews());
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }

/* 本站檔案：先抓網路（最多等 4 秒），成功就更新備份；失敗就用存好的 */
async function networkFirst(req) {
  const cache = await caches.open(CORE);
  try {
    const r = await Promise.race([fetch(req), timeout(4000)]);
    if (r && r.ok && !r.redirected) cache.put(req, r.clone());
    return r;
  } catch (e) {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const u = new URL(req.url);
      const alt = await caches.match(u.pathname.endsWith('/') ? u.href + 'index.html' : u.href + '/', { ignoreSearch: true });
      return alt || caches.match(abs('./'));
    }
    throw e;
  }
}

/* 字型與外部資源：有存就直接用，沒有才上網抓並存起來 */
async function cacheFirst(req, name) {
  const hit = await caches.match(req, { ignoreVary: true });
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') (await caches.open(name)).put(req, r.clone());
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (!url.href.startsWith(self.registration.scope)) return;
    if (url.pathname.endsWith('.ttf')) return e.respondWith(cacheFirst(req, FONT));
    if ((url.pathname.indexOf('/tuttle/enc/b') >= 0 || url.pathname.indexOf('/tuttle/articles/a') >= 0) && url.search) return e.respondWith(cacheFirst(req, TUTTLE));
    return e.respondWith(networkFirst(req));
  }
  if (/^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.tailwindcss\.com|cdn\.jsdelivr\.net|upload\.wikimedia\.org)$/.test(url.hostname)) {
    e.respondWith(cacheFirst(req, EXT));
  }
});
