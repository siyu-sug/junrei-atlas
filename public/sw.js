/* 巡礼帖 Service Worker：应用外壳与已访问图片离线可用；GSI 瓦片不拦截。 */
const CACHE_PREFIX = 'junrei-atlas-v1';
const SHELL = `${CACHE_PREFIX}-shell`;
const RUNTIME = `${CACHE_PREFIX}-runtime`;
const scope = self.registration.scope;
const resolve = (path) => new URL(path, scope).href;
const INDEX = resolve('./index.html');
const appUrl = (path) => new URL(path, scope).href;
const CORE = [
  './',
  './favicon.svg',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './japan-prefectures.geojson',
  './japan-municipalities.topojson',
].map(appUrl);

async function precacheShell() {
  const cache = await caches.open(SHELL);
  await Promise.all(
    CORE.map(async (url) => {
      try {
        const response = await fetch(url, { cache: 'reload' });
        if (response.ok) await cache.put(url, response);
      } catch {
        console.warn('未预缓存', url);
      }
    }),
  );

  try {
    const pageResponse = await fetch(INDEX, { cache: 'reload' });
    if (!pageResponse.ok) return;
    const html = await pageResponse.clone().text();
    await cache.put(INDEX, pageResponse);
    const assets = [...html.matchAll(/["']\.\/(assets\/[^"']+)["']/g)].map((match) => match[1]);
    await Promise.all(
      assets.map(async (asset) => {
        const url = resolve(`./${asset}`);
        try {
          const response = await fetch(url, { cache: 'reload' });
          if (!response.ok) return;
          if (asset.endsWith('.css')) {
            const css = await response.clone().text();
            const nested = [...css.matchAll(/url\((?!['"]?data:)(?:['"]?)([^)'"]+)(?:['"]?)\)/g)]
              .map((match) => new URL(match[1], url).href)
              .filter((href) => href.startsWith(scope));
            await Promise.all(
              nested.map(async (href) => {
                try {
                  const nestedResponse = await fetch(href, { cache: 'reload' });
                  if (nestedResponse.ok) await cache.put(href, nestedResponse);
                } catch {
                  // 单个字体失败不阻止其余外壳资源缓存。
                }
              }),
            );
          }
          await cache.put(url, response);
        } catch {
          // 保持安装成功；运行时再重试。
        }
      }),
    );
  } catch {
    // 首次安装无网络时仍允许激活，下一次联网访问会重新填充缓存。
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheShell().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('junrei-atlas-') && !key.startsWith(CACHE_PREFIX)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) {
            const cache = await caches.open(SHELL);
            await cache.put(INDEX, response.clone());
          }
          return response;
        } catch {
          return (await caches.match(INDEX)) || (await caches.match(appUrl('./'))) || Response.error();
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(RUNTIME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        return Response.error();
      }
    })(),
  );
});
