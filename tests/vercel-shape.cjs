// Meniru cara Vercel memanggil fungsi: req.body sudah terurai, header x-forwarded-proto https, tanpa aliran data.
process.env.LOCAL_PGLITE = 'memory'; process.env.VERCEL = '1';
process.env.SESSION_SECRET = 'y'.repeat(40);
process.env.ADMIN_PASSWORD = 'adminpass1'; process.env.OMA_PASSWORD = 'omapass123';
const db = require('../lib/db.js'), { SCHEMA } = require('../lib/schema.js'), { seedIfEmpty } = require('../lib/seed.js'), app = require('../lib/app.js');
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
const mk = (method, url, body, headers) => {
  const req = { method, url, headers: Object.assign({ host: 'absensi.vercel.app', 'x-forwarded-proto': 'https', 'x-real-ip': '1.2.3.4' }, headers || {}), socket: {} };
  if (body !== undefined) req.body = body;
  return req;
};
const call = async (req) => { const res = { statusCode: 0, h: {}, setHeader(k, v) { this.h[k] = v; }, end(b) { this.body = b; } }; await app.handle(req, res); return res; };
(async () => {
  await db.exec(SCHEMA); await seedIfEmpty(app.hashPw, process.env);
  let r = await call(mk('POST', '/api/login', { u: 'ibu', p: 'adminpass1' }, { origin: 'https://absensi.vercel.app' }));
  ok(r.statusCode === 200 && /Secure/.test(r.h['Set-Cookie']) && /HttpOnly/.test(r.h['Set-Cookie']), 'login dengan req.body objek; cookie Secure+HttpOnly');
  ok(r.h['Strict-Transport-Security'] && r.h['X-Frame-Options'] === 'DENY', 'header keamanan terpasang');
  const ck = r.h['Set-Cookie'].split(';')[0];
  r = await call(mk('GET', '/api/bootstrap', undefined, { cookie: ck }));
  ok(r.statusCode === 200 && JSON.parse(r.body).users.length === 2, 'bootstrap tanpa body');
  r = await call(mk('POST', '/api/login', '{"u":"ibu","p":"adminpass1"}'));
  ok(r.statusCode === 200, 'body berupa string JSON');
  r = await call(mk('POST', '/api/login', Buffer.from('{"u":"ibu","p":"adminpass1"}')));
  ok(r.statusCode === 200, 'body berupa Buffer');
  r = await call(mk('POST', '/api/logout', null));
  ok(r.statusCode === 200, 'POST dengan body null');
  r = await call(mk('POST', '/api/login', '{rusak'));
  ok(r.statusCode === 400, 'JSON rusak = 400');
  r = await call(mk('POST', '/api/login', { u: 'ibu', p: 'x' }, { origin: 'https://jahat.example' }));
  ok(r.statusCode === 403, 'origin asing ditolak');
  // IP dari header Vercel dipakai untuk kunci: 5 salah dari 1.2.3.4 mengunci, IP lain tidak
  for (let i = 0; i < 5; i++) await call(mk('POST', '/api/login', { u: 'oma', p: 'salah' + i }));
  r = await call(mk('POST', '/api/login', { u: 'oma', p: 'omapass123' }));
  ok(r.statusCode === 429, 'terkunci setelah 5 salah (IP dari x-real-ip)');
  r = await call(mk('POST', '/api/login', { u: 'oma', p: 'omapass123' }, { 'x-real-ip': '9.9.9.9' }));
  ok(r.statusCode === 200, 'alamat lain tidak ikut terkunci');
  // pintu masuk Vercel per kedalaman alamat: api/[p1].js, api/[p1]/[p2].js, api/[p1]/[p2]/[p3].js
  const fs = require('fs'), path = require('path');
  const files = ['[p1].js', '[p1]/[p2].js', '[p1]/[p2]/[p3].js'];
  ok(files.every((f) => require(path.join(__dirname, '..', 'api', f)) === app.handle), 'ketiga pintu masuk api/ memakai handler yang sama');
  ok(!fs.existsSync(path.join(__dirname, '..', 'api', '[...path].js')) && !fs.existsSync(path.join(__dirname, '..', 'api', 'index.js')), 'tidak ada pintu masuk lama yang bentrok');
  ok(!require('../vercel.json').rewrites, 'vercel.json tanpa rewrites untuk /api');
  const adm = (await call(mk('POST', '/api/login', { u: 'ibu', p: 'adminpass1' }, { 'x-real-ip': '7.7.7.7' }))).h['Set-Cookie'].split(';')[0];
  // Vercel bisa menambahkan nilai segmen dinamis ke query; aplikasi hanya membaca pathname
  r = await call(mk('DELETE', '/api/pays/99999?p1=pays&p2=99999', null, { cookie: adm }));
  ok(r.statusCode === 404 && /Catatan gaji/.test(r.body), 'dua bagian + query segmen: /api/pays/99999');
  r = await call(mk('DELETE', '/api/att/oma/2026-11-17?p1=att&p2=oma&p3=2026-11-17', null, { cookie: adm }));
  ok(r.statusCode === 200, 'tiga bagian + query segmen: hapus absensi');
  await db.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
