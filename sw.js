// Network first, cache as fallback: a new version reaches the phones the next
// time they are online, and the app still opens in aeroplane mode.
const CACHE = 'meerie-plang-v7'; // change only to throw away old cached files
const FILES = [
  './', './index.html', './style.css', './app.js', './rotation.js', './cage.js',
  './manifest.webmanifest', './Meerie-Plang-Kafeg.pdf',
  ...[2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036].map((year) => `./Meerie-Plang-${year}.pdf`),
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
  ...[...['dark', 'tan', 'tri'].flatMap((k) => ['stand', 'walk', 'eat', 'sit', 'up', 'groom', 'sleep', 'front'].map((pose) => `pig-${k}-${pose}`)), 'castle', 'rack', 'hammock', 'carrot-bowl', 'tray-stand', 'box-house',
    'green-bowl', 'cloth-table', 'hay-box', 'basket', 'broom', 'bin'].map((n) => `./img/${n}.png`), ...['stand', 'walk', 'eat', 'sit', 'up', 'groom', 'sleep', 'front'].map((p) => `./img/pig-tri-${p}-l.png`), './img/cage.webp', './img/cage-front.svg',
  ...['p', 'c', 'm'].flatMap((k) => [
    `./${k}/`, `./${k}/index.html`, `./${k}/manifest.webmanifest`,
    `./icons/${k}-180.png`, `./icons/${k}-192.png`, `./icons/${k}-512.png`,
  ]),
];
const TIMEOUT_MS = 3000;
const ASSET = /\.(png|webp|svg|pdf)$/; // shown from the cache at once, refreshed behind

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then(async (cache) => {
        const fresh = (url) => new Request(url, { cache: 'reload' });
        const core = FILES.filter((url) => !ASSET.test(url));
        await cache.addAll(core.map(fresh));
        // one missing picture or PDF must not stop the app from working offline
        await Promise.allSettled(FILES.filter((url) => ASSET.test(url)).map((url) => cache.add(fresh(url))));
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('meerie-plang-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function respond(event) {
  const { request } = event;
  const cache = await caches.open(CACHE);
  const network = fetch(request.url, { cache: 'no-cache' }).then(async (response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    await cache.put(request.url, response.clone());
    return response;
  });
  if (ASSET.test(new URL(request.url).pathname)) {
    const stored = await cache.match(request, { ignoreSearch: true });
    if (stored) { event.waitUntil(network.catch(() => {})); return stored; }
  }
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS));
  try {
    return await Promise.race([network, timeout]);
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    return cached || network; // nothing cached: wait for the network after all
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(respond(event));
});
