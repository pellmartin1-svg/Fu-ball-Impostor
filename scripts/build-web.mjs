/**
 * Baut die installierbare Web-App (PWA) nach dist/:
 *   1. Expo-Web-Export
 *   2. iOS/PWA-Tags + Vollbild-CSS in index.html
 *   3. Service Worker, der alle Dateien für den Offline-Betrieb zwischenspeichert
 *
 * Für GitHub Pages:  EXPO_WEB_BASE_URL=/Fu-ball-Impostor npm run build:web
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// fileURLToPath statt .pathname: der Projektordner enthält „ß“ und ein Leerzeichen
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const base = (process.env.EXPO_WEB_BASE_URL ?? '').replace(/\/$/, '');

// 1. Export
const res = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', 'dist', '--clear'], {
  cwd: ROOT,
  stdio: 'inherit',
  env: process.env,
});
if (res.error) throw res.error;
if (res.status !== 0) process.exit(res.status ?? 1);

// 2. index.html ergänzen
const indexPath = join(DIST, 'index.html');
let html = readFileSync(indexPath, 'utf8');

const viewport =
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">';
html = /<meta name="viewport"[^>]*>/.test(html)
  ? html.replace(/<meta name="viewport"[^>]*>/, viewport)
  : html.replace('<head>', `<head>\n${viewport}`);

const head = `
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Impostor">
<link rel="manifest" href="${base}/manifest.json">
<link rel="apple-touch-icon" href="${base}/icons/apple-touch-icon.png">
<style>
  html, body { background: #07130d; height: 100%; margin: 0; overscroll-behavior: none; }
  body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
  input, textarea { -webkit-user-select: text; user-select: text; }
  * { -webkit-tap-highlight-color: transparent; }
  /* App bleibt in den sicheren Bereich (Notch, Home-Balken); Ränder haben die Hintergrundfarbe */
  #root {
    position: fixed; height: auto;
    top: env(safe-area-inset-top); bottom: env(safe-area-inset-bottom);
    left: env(safe-area-inset-left); right: env(safe-area-inset-right);
  }
</style>
<script>
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('${base}/sw.js', { scope: '${base}/' });
    });
  }
</script>
`;
html = html.replace('</head>', `${head}</head>`).replace('<html lang="en">', '<html lang="de">');
writeFileSync(indexPath, html);

// Unbekannte Pfade (z. B. Neuladen auf /cards) landen auf GitHub Pages bei 404.html → App laden
copyFileSync(indexPath, join(DIST, '404.html'));
writeFileSync(join(DIST, '.nojekyll'), '');

// 3. Service Worker
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const files = walk(DIST)
  .map((p) => relative(DIST, p).split(sep).join('/'))
  .filter((f) => !['sw.js', '404.html', '.nojekyll'].includes(f) && !f.endsWith('.map'));

const hash = createHash('sha256');
for (const f of files.sort()) hash.update(f).update(readFileSync(join(DIST, f)));
const version = hash.digest('hex').slice(0, 12);
const urls = ['./', ...files.map((f) => './' + f.split('/').map(encodeURIComponent).join('/'))];

const sw = `// Automatisch erzeugt von scripts/build-web.mjs
const CACHE = 'fussball-impostor-${version}';
const FILES = ${JSON.stringify(urls, null, 0)};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('fussball-impostor-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // Online: frische Version laden; offline: gespeicherte App
    e.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});
`;
writeFileSync(join(DIST, 'sw.js'), sw);

console.log(`\n✔ Web-App gebaut: ${files.length} Dateien offline verfügbar (Version ${version}), Basis-Pfad "${base || '/'}"`);
