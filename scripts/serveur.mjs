// Petit serveur local pour les essais. L'application en ligne n'en a pas besoin.
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path'; import { gzipSync } from 'node:zlib';
const racine = path.resolve(process.argv[3] ?? path.join(import.meta.dirname, '../public'));
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
http.createServer(async (q, r) => {
  const f = path.resolve(racine, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(racine + path.sep)) { r.writeHead(403).end(); return; }
  try { let b = await fs.readFile(f); const z = /\.(html|js|css|json|webmanifest|svg)$/.test(f) && /gzip/.test(q.headers['accept-encoding'] ?? ''); if (z) b = gzipSync(b); // comme GitHub Pages
    r.writeHead(200, { ...(z && { 'Content-Encoding': 'gzip' }), 'Content-Type': T[path.extname(f)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(b); } catch { r.writeHead(404).end('Introuvable'); }
}).listen(+process.argv[2] || 4173, 'localhost', function () { console.log(`http://localhost:${this.address().port}`); });
