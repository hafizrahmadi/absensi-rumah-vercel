// Cek skema: RLS menyala di semua tabel, setup bisa diulang, cadangan hanya menyimpan 14 hari.
process.env.LOCAL_PGLITE = 'memory';
process.env.SESSION_SECRET = 'x'.repeat(40);
process.env.CRON_SECRET = 'c';
process.env.ADMIN_PASSWORD = 'adminpass1'; process.env.OMA_PASSWORD = 'omapass123';
const db = require('../lib/db.js'), { SCHEMA } = require('../lib/schema.js'), { seedIfEmpty } = require('../lib/seed.js'), app = require('../lib/app.js');
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
(async () => {
  await db.exec(SCHEMA); await db.exec(SCHEMA);
  ok(true, 'skema dijalankan dua kali tanpa error');
  const t = await db.q("SELECT c.relname, c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='app' AND c.relkind='r'");
  ok(t.length === 10 && t.every(r => r.relrowsecurity), 'RLS aktif di ' + t.length + ' tabel: ' + t.map(r => r.relname).join(','));
  const pub = await db.q("SELECT count(*)::int c FROM pg_tables WHERE schemaname='public'");
  ok(pub[0].c === 0, 'tidak ada tabel di schema public');
  ok(await seedIfEmpty(app.hashPw, process.env) === true, 'seed pertama membuat data');
  ok(await seedIfEmpty(app.hashPw, process.env) === false, 'seed kedua tidak menimpa');
  const n = await db.one('SELECT count(*)::int c FROM app.att'); ok(n.c === 14, 'absensi seed = 14 hari');
  for (let i = 1; i <= 20; i++) await db.q('INSERT INTO app.backups(day,data) VALUES($1,$2::jsonb)', ['2026-11-' + String(i).padStart(2, '0'), '{}']);
  const res = { statusCode: 0, h: {}, setHeader(k, v) { this.h[k] = v; }, end(b) { this.body = b; } };
  await app.handle({ method: 'GET', url: '/api/cron', headers: { authorization: 'Bearer c', host: 'x' }, socket: {} }, res);
  const b = await db.q('SELECT day FROM app.backups ORDER BY day');
  ok(res.statusCode === 200 && b.length === 14 && b[b.length - 1].day >= '2026-12-01', 'cadangan dipangkas jadi 14, terbaru ikut tersimpan (' + b.length + ')');
  const snap = await db.one("SELECT data FROM app.backups WHERE day=(SELECT max(day) FROM app.backups)");
  ok(snap.data && snap.data.absensi && snap.data.absensi.length === 14 && !JSON.stringify(snap.data).includes('scrypt'), 'snapshot berisi 14 absensi dan tanpa hash kata sandi');
  await db.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
