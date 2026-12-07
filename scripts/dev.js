'use strict';
/* Server lokal untuk mencoba aplikasi di laptop tanpa akun Supabase.
   Data disimpan di folder .devdata (Postgres tiruan dalam proses Node, PGlite). */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const crypto = require('node:crypto');
const envFile = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
if (!process.env.DATABASE_URL && !process.env.LOCAL_PGLITE) process.env.LOCAL_PGLITE = path.join(__dirname, '..', '.devdata');
process.env.SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
process.env.CRON_SECRET = process.env.CRON_SECRET || 'dev-cron-secret';

const db = require('../lib/db.js');
const app = require('../lib/app.js');
const { SCHEMA } = require('../lib/schema.js');
const { seedIfEmpty } = require('../lib/seed.js');

const PUB = path.join(__dirname, '..', 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
function serveStatic(req, res, url) {
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch (e) { res.writeHead(400); return res.end(); }
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(PUB, rel));
  if (!file.startsWith(PUB + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Tidak ditemukan');
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

async function main() {
  await db.exec(SCHEMA);
  try { if (await seedIfEmpty(app.hashPw, process.env)) console.log('Data awal dibuat.'); }
  catch (e) { console.error(e.message); process.exit(1); }
  const port = +process.env.PORT || 3000;
  http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) return app.handle(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    return serveStatic(req, res, url);
  }).listen(port, () => console.log('Absensi Rumah (lokal) di http://localhost:' + port));
}
main().catch((e) => { console.error(e); process.exit(1); });
