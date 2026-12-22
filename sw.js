// Zaman Quiz Games: the ONE service worker for the home screen and the four games. Bump VERSION on every release.
const VERSION = 'zqg-v2.7.0';
const GAMES = ['rally'];
const ASSETS = ['./', './index.html', './hub.css', './shell.css', './shell.js', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png', './fonts/noto-sans-malayalam.woff2', './fonts/noto-sans-latin.woff2']
  .concat(...GAMES.map(g => ['./' + g + '/', './' + g + '/index.html', './' + g + '/style.css', './' + g + '/engine.js', './' + g + '/app.js', './' + g + '/questions.js', './' + g + '/icon.svg']))
  .concat(['./football/', './football/index.html', './football/style.css', './football/fengine.js', './football/fanswer.js', './football/app.js', './football/icon.svg'])
  .concat(['./cricket/', './cricket/index.html', './cricket/style.css', './cricket/cengine.js', './cricket/canswer.js', './cricket/app.js', './cricket/icon.svg'])
  .concat(['./treasure/', './treasure/index.html', './treasure/style.css', './treasure/tengine.js', './treasure/speech.js', './treasure/answer.js', './treasure/qidea.js', './treasure/app.js', './treasure/icon.svg'])
  .concat(['./tank-war/', './tank-war/index.html', './tank-war/style.css', './tank-war/twengine.js', './tank-war/app.js', './tank-war/icon.svg'])
  .concat(['./direct-quiz/', './direct-quiz/index.html', './direct-quiz/style.css', './direct-quiz/app.js', './direct-quiz/answer.js', './direct-quiz/icon.svg']);
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(ASSETS.map(a => c.add(new Request(a, { cache: 'reload' })).catch(() => {})))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first (always fresh code & questions); cache only when offline.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});
