'use strict';
/* Absensi Rumah: penangan API (Vercel Function atau server lokal).
   Database: Postgres (Supabase). Tidak ada state di memori; semua di database. */
const crypto = require('node:crypto');
const Calc = require('../public/calc.js');
const db = require('./db.js');

const TZ = process.env.APP_TZ || 'Asia/Jakarta';
const TRUST_PROXY = process.env.VERCEL === '1' || process.env.TRUST_PROXY === '1';
const COOKIE_SECURE = process.env.COOKIE_SECURE === '1';
const COLS = ['#E0502F', '#0F9A8C', '#7A55E0', '#5B8F1E'];
const LOCK_MS = 10 * 60 * 1000;
const DECAY_MS = 60 * 60 * 1000;

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const bad = (msg) => new HttpError(400, msg);

/* ---------- kata sandi dan sesi ---------- */
function hashPw(pw) {
  const salt = crypto.randomBytes(16);
  return 'scrypt$' + salt.toString('base64') + '$' + crypto.scryptSync(pw, salt, 64).toString('base64');
}
function checkPw(pw, stored) {
  const parts = String(stored).split('$');
  if (parts[0] !== 'scrypt' || parts.length !== 3) return false;
  const want = Buffer.from(parts[2], 'base64');
  const got = crypto.scryptSync(pw, Buffer.from(parts[1], 'base64'), want.length);
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}
let DUMMY = null;
const dummyHash = () => DUMMY || (DUMMY = hashPw('tidak-dipakai'));

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET belum diisi (minimal 32 karakter).');
  return s;
}
const sign = (s) => crypto.createHmac('sha256', secret()).update(s).digest('base64url');
function makeSession(user) {
  const payload = Buffer.from(JSON.stringify({ u: user.u, exp: Date.now() + 30 * 864e5, v: user.pw.slice(-12) })).toString('base64url');
  return payload + '.' + sign(payload);
}
function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach((c) => {
    const i = c.indexOf('=');
    if (i > 0) out[c.slice(0, i).trim()] = c.slice(i + 1).trim();
  });
  return out;
}
async function currentUser(req) {
  const tok = parseCookies(req).sid;
  if (!tok) return null;
  const i = tok.indexOf('.');
  if (i < 1) return null;
  const payload = tok.slice(0, i), sig = tok.slice(i + 1);
  const want = sign(payload);
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  let p;
  try { p = JSON.parse(Buffer.from(payload, 'base64url').toString()); } catch (e) { return null; }
  if (!p || typeof p.u !== 'string' || p.exp < Date.now()) return null;
  const user = await db.one('SELECT * FROM app.users WHERE u=$1', [p.u]);
  if (!user || user.pw.slice(-12) !== p.v) return null;
  return user;
}
const isHttps = (req) => COOKIE_SECURE || (TRUST_PROXY && req.headers['x-forwarded-proto'] === 'https');
function cookieHeader(req, value, maxAge) {
  return 'sid=' + value + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' + maxAge + (isHttps(req) ? '; Secure' : '');
}
function clientIp(req) {
  if (TRUST_PROXY) {
    const h = req.headers;
    const f = String(h['x-vercel-forwarded-for'] || h['x-real-ip'] || h['x-forwarded-for'] || '').split(',')[0].trim();
    if (f) return f;
  }
  return (req.socket && req.socket.remoteAddress) || 'x';
}

/* pembatas percobaan login (disimpan di database, karena fungsi serverless tidak punya memori tetap):
   5 kali salah per akun dan alamat = kunci 10 menit; 20 kali per alamat = kunci 10 menit */
async function lockedFor(keys) {
  const now = Date.now();
  const rows = await db.q('SELECT until_ms FROM app.login_fail WHERE k = ANY($1::text[])', [keys]);
  let wait = 0;
  rows.forEach((r) => { if (r.until_ms > now) wait = Math.max(wait, Math.ceil((r.until_ms - now) / 60000)); });
  return wait;
}
async function noteFail(key, limit) {
  const now = Date.now();
  const r = (await db.one('SELECT n,until_ms,upd_ms FROM app.login_fail WHERE k=$1', [key])) || { n: 0, until_ms: 0, upd_ms: now };
  let n = r.n, until = r.until_ms;
  if ((until && until <= now) || now - r.upd_ms > DECAY_MS) { n = 0; until = 0; }
  n++;
  if (n >= limit) until = now + LOCK_MS;
  await db.q(
    'INSERT INTO app.login_fail(k,n,until_ms,upd_ms) VALUES($1,$2,$3,$4) ON CONFLICT(k) DO UPDATE SET n=EXCLUDED.n,until_ms=EXCLUDED.until_ms,upd_ms=EXCLUDED.upd_ms',
    [key, n, until, now]);
}

/* ---------- util ---------- */
const todayStr = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const isTime = (s) => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const isStr = (v, max, min) => typeof v === 'string' && v.trim().length >= (min || 0) && v.length <= max;
const CATS = ['Belanja dapur', 'Kebutuhan rumah', 'Lainnya'];
const NOTE_CATS = ['Tutorial', 'Resep', 'Pengingat'];

/* pengaturan teks (nama aplikasi, teks halaman login) disimpan apa adanya; sisanya angka */
const TEXT_CFG = { appName: 'B9 Dashboard', tagline: 'Absensi, Gajian, Titipan Belanja dan Catatan Penting di satu tempat.' };
async function cfg() {
  const o = Object.assign({ payDay: 16, weekendMult: 1 }, TEXT_CFG);
  (await db.q('SELECT k,v FROM app.config')).forEach((r) => { o[r.k] = r.k in TEXT_CFG ? r.v : parseFloat(r.v); });
  return o;
}
const brandOf = (c) => ({ appName: c.appName, tagline: c.tagline });
async function ratesOf(u) {
  return (await db.q('SELECT from_date AS f, rate FROM app.rates WHERE u=$1 ORDER BY from_date', [u])).map((r) => ({ from: r.f, rate: r.rate }));
}
async function attOf(u) {
  const o = {};
  (await db.q('SELECT d,t_in,t_out FROM app.att WHERE u=$1', [u])).forEach((r) => { o[r.d] = { in: r.t_in, out: r.t_out }; });
  return o;
}
async function employee(u) {
  const e = typeof u === 'string' ? await db.one("SELECT * FROM app.users WHERE u=$1 AND role='pegawai'", [u]) : null;
  if (!e) throw bad('Pegawai tidak ditemukan.');
  return e;
}
const payRow = (r) => ({ id: r.id, u: r.u, key: r.pkey, start: r.start_d, end: r.end_d, days: r.days, lembur: r.lembur, simulated: r.simulated, actual: r.actual, note: r.note, paidOn: r.paid_on, proof: r.proof_at || null });

/* Tabel foto bukti dibuat otomatis saat pertama dipakai, jadi database lama tidak perlu "npm run setup" ulang. */
let proofReady = null;
function ensureProofs() {
  return proofReady || (proofReady = db.exec(`
    CREATE TABLE IF NOT EXISTS app.pay_proofs(
      pay_id integer PRIMARY KEY REFERENCES app.pays(id) ON DELETE CASCADE,
      mime text NOT NULL, data bytea NOT NULL, at text NOT NULL);
    ALTER TABLE app.pay_proofs ENABLE ROW LEVEL SECURITY;
    DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        EXECUTE 'REVOKE ALL ON app.pay_proofs FROM anon, authenticated';
      END IF;
    END $$;`).catch((e) => { proofReady = null; throw e; }));
}
const PROOF_MAX = 1024 * 1024; // 1 MB setelah dikecilkan; foto HP biasa jadi ~150-400 KB
function decodeProof(s) {
  const mt = typeof s === 'string' && s.length < PROOF_MAX * 1.4 && s.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!mt) throw bad('Foto tidak valid. Pilih foto JPG atau PNG.');
  const buf = Buffer.from(mt[2], 'base64');
  if (!buf.length || buf.length > PROOF_MAX) throw bad('Foto terlalu besar. Maksimal 1 MB.');
  const magic = { jpeg: [0xff, 0xd8, 0xff], png: [0x89, 0x50, 0x4e, 0x47], webp: [0x52, 0x49, 0x46, 0x46] }[mt[1]];
  if (!magic.every((b, i) => buf[i] === b)) throw bad('Foto tidak valid. Pilih foto JPG atau PNG.');
  return { mime: 'image/' + mt[1], buf };
}
const expRow = (r) => ({ id: r.id, emp: r.emp, date: r.d, desc: r.descr, cat: r.cat, amt: r.amt, src: r.src, rb: !!r.rb, rbOn: r.rb_on });

async function bootstrap(me) {
  const admin = me.role === 'admin';
  const own = [me.u];
  const [urows, rrows, arows, prows, erows, nrows, c] = await Promise.all([
    db.q("SELECT u,name,role,color,since FROM app.users ORDER BY CASE role WHEN 'admin' THEN 0 ELSE 1 END, ord"),
    admin ? db.q('SELECT u, from_date AS f, rate FROM app.rates ORDER BY u, from_date') : db.q('SELECT u, from_date AS f, rate FROM app.rates WHERE u=$1 ORDER BY from_date', own),
    admin ? db.q('SELECT u,d,t_in,t_out FROM app.att') : db.q('SELECT u,d,t_in,t_out FROM app.att WHERE u=$1', own),
    ensureProofs().then(() => admin
      ? db.q('SELECT p.*, f.at AS proof_at FROM app.pays p LEFT JOIN app.pay_proofs f ON f.pay_id=p.id ORDER BY p.pkey DESC, p.u')
      : db.q('SELECT p.*, f.at AS proof_at FROM app.pays p LEFT JOIN app.pay_proofs f ON f.pay_id=p.id WHERE p.u=$1 ORDER BY p.pkey DESC', own)),
    admin ? db.q('SELECT * FROM app.expenses ORDER BY d DESC, id DESC') : db.q('SELECT * FROM app.expenses WHERE emp=$1 ORDER BY d DESC, id DESC', own),
    db.q('SELECT id,title,cat,body,at FROM app.notes ORDER BY id DESC'),
    cfg()
  ]);
  const rates = {};
  rrows.forEach((r) => { (rates[r.u] = rates[r.u] || []).push({ from: r.f, rate: r.rate }); });
  const users = urows.filter((r) => admin || r.role === 'admin' || r.u === me.u).map((r) => {
    const o = { u: r.u, name: r.name, role: r.role, c: r.color };
    if (r.role === 'pegawai') { o.since = r.since; o.rates = rates[r.u] || []; }
    return o;
  });
  const att = {};
  users.filter((x) => x.role === 'pegawai').forEach((x) => { att[x.u] = {}; });
  arows.forEach((r) => { if (att[r.u]) att[r.u][r.d] = { in: r.t_in, out: r.t_out }; });
  return { today: todayStr(), tz: TZ, me: { u: me.u, name: me.name, role: me.role }, cfg: c, users, att, pays: prows.map(payRow), exp: erows.map(expRow), notes: nrows };
}

async function dump() {
  const [config, users, rates, absensi, gaji, titipan, catatan] = await Promise.all([
    cfg(),
    db.q('SELECT u,name,role,color,since FROM app.users ORDER BY ord'),
    db.q('SELECT * FROM app.rates ORDER BY u,from_date'),
    db.q('SELECT * FROM app.att ORDER BY u,d'),
    db.q('SELECT * FROM app.pays ORDER BY pkey,u'),
    db.q('SELECT * FROM app.expenses ORDER BY d,id'),
    db.q('SELECT * FROM app.notes ORDER BY id')
  ]);
  return { diekspor: new Date().toISOString(), config, users, rates, absensi, gaji, titipan, catatan };
}

/* ---------- cron harian: menjaga project Supabase gratis tidak di-pause, plus cadangan ke database ---------- */
async function cron(req, res) {
  const need = process.env.CRON_SECRET;
  if (!need) throw new HttpError(503, 'CRON_SECRET belum diisi.');
  const got = String(req.headers.authorization || '');
  const want = 'Bearer ' + need;
  if (got.length !== want.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want))) throw new HttpError(401, 'Tidak diizinkan.');
  const day = todayStr();
  const data = JSON.stringify(await dump());
  await db.q('INSERT INTO app.backups(day,data) VALUES($1,$2::jsonb) ON CONFLICT(day) DO UPDATE SET data=EXCLUDED.data', [day, data]);
  await db.q('DELETE FROM app.backups WHERE day NOT IN (SELECT day FROM app.backups ORDER BY day DESC LIMIT 14)');
  await db.q('DELETE FROM app.login_fail WHERE upd_ms < $1 AND until_ms < $1', [Date.now() - DECAY_MS]);
  return send(res, 200, { ok: true, day });
}

/* ---------- API ---------- */
const needAdmin = (me) => { if (me.role !== 'admin') throw new HttpError(403, 'Hanya admin yang bisa mengubah data.'); };

async function api(req, res, url, body) {
  const m = req.method, p = url.pathname;

  if (p === '/api/health' && m === 'GET') return send(res, 200, { ok: true });
  // publik: dipakai halaman login sebelum masuk (hanya nama aplikasi dan teks sambutan)
  if (p === '/api/brand' && m === 'GET') return send(res, 200, brandOf(await cfg()));
  if (p === '/api/cron' && m === 'GET') return cron(req, res);

  if (p === '/api/login' && m === 'POST') {
    const u = isStr(body.u, 40, 1) ? body.u.trim().toLowerCase() : '';
    const pw = isStr(body.p, 200, 1) ? body.p : '';
    const ip = clientIp(req);
    const keys = [ip + '|' + u, ip + '|*'];
    const wait = await lockedFor(keys);
    if (wait) throw new HttpError(429, 'Terlalu banyak percobaan. Coba lagi sekitar ' + wait + ' menit.');
    const user = await db.one('SELECT * FROM app.users WHERE u=$1', [u]);
    const ok = checkPw(pw, user ? user.pw : dummyHash()) && !!user;
    if (!ok) {
      await noteFail(keys[0], 5);
      await noteFail(keys[1], 20); // batas longgar per alamat, supaya menebak banyak nama pengguna juga tertahan
      throw new HttpError(401, 'Nama pengguna atau kata sandi salah. Coba lagi.');
    }
    await db.q('DELETE FROM app.login_fail WHERE k=$1', [keys[0]]);
    return send(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader(req, makeSession(user), 30 * 86400) });
  }
  if (p === '/api/logout' && m === 'POST') return send(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader(req, '', 0) });

  const me = await currentUser(req);
  if (!me) throw new HttpError(401, 'Sesi berakhir. Silakan masuk lagi.');

  if (p === '/api/bootstrap' && m === 'GET') return send(res, 200, await bootstrap(me));

  /* foto bukti pembayaran gaji: admin melihat semua, pegawai hanya miliknya */
  let mm = p.match(/^\/api\/pays\/(\d{1,9})\/proof$/);
  if (mm && m === 'GET') {
    await ensureProofs();
    const r = await db.one('SELECT f.mime, f.data, p.u FROM app.pay_proofs f JOIN app.pays p ON p.id=f.pay_id WHERE f.pay_id=$1', [+mm[1]]);
    if (!r || (me.role !== 'admin' && r.u !== me.u)) throw new HttpError(404, 'Foto tidak ditemukan.');
    const buf = Buffer.from(r.data);
    res.statusCode = 200;
    res.setHeader('Content-Type', r.mime);
    res.setHeader('Content-Length', buf.length);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', 'inline');
    return res.end(buf);
  }

  needAdmin(me);
  const today = todayStr();

  if (p === '/api/export' && m === 'GET') {
    return send(res, 200, await dump(), { 'Content-Disposition': 'attachment; filename="absensi-rumah-' + today + '.json"' });
  }

  /* absensi */
  if (p === '/api/att' && m === 'PUT') {
    const e = await employee(body.u);
    if (!isDate(body.date)) throw bad('Tanggal tidak valid.');
    if (body.date > today) throw bad('Tanggal belum terjadi. Pilih hari ini atau sebelumnya.');
    if (!isTime(body.in)) throw bad('Jam masuk wajib diisi.');
    if (body.out != null && body.out !== '' && !isTime(body.out)) throw bad('Jam pulang tidak valid.');
    const out = body.out || null;
    if (out && Calc.tm(out) <= Calc.tm(body.in)) throw bad('Jam pulang harus setelah jam masuk.');
    await db.q('INSERT INTO app.att(u,d,t_in,t_out) VALUES($1,$2,$3,$4) ON CONFLICT(u,d) DO UPDATE SET t_in=EXCLUDED.t_in,t_out=EXCLUDED.t_out', [e.u, body.date, body.in, out]);
    if (e.since && body.date < e.since) await db.q('UPDATE app.users SET since=$1 WHERE u=$2', [body.date, e.u]);
    return send(res, 200, { ok: true });
  }
  mm = p.match(/^\/api\/att\/([a-z0-9._-]+)\/(\d{4}-\d{2}-\d{2})$/);
  if (mm && m === 'DELETE') {
    await employee(mm[1]);
    await db.q('DELETE FROM app.att WHERE u=$1 AND d=$2', [mm[1], mm[2]]);
    return send(res, 200, { ok: true });
  }

  /* gaji dibayarkan: ringkasan dihitung ulang di server dari absensi */
  if (p === '/api/pays' && m === 'PUT') {
    const e = await employee(body.u);
    if (typeof body.key !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(body.key)) throw bad('Periode tidak valid.');
    if (!isInt(body.actual, 1, 1e9)) throw bad('Isi jumlah gaji dibayarkan.');
    if (!isDate(body.paidOn)) throw bad('Tanggal bayar tidak valid.');
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 200) : '';
    const c = await cfg(), per = Calc.periodByKey(c.payDay, body.key);
    if (per.start > today) throw bad('Periode ini belum berjalan.');
    const calc = Calc.calcPeriod({ mult: c.weekendMult, today, since: e.since, rates: await ratesOf(e.u), att: await attOf(e.u) }, per, today);
    const row = await db.one(
      `INSERT INTO app.pays(u,pkey,start_d,end_d,days,lembur,simulated,actual,note,paid_on) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT(u,pkey) DO UPDATE SET start_d=EXCLUDED.start_d,end_d=EXCLUDED.end_d,days=EXCLUDED.days,lembur=EXCLUDED.lembur,
       simulated=EXCLUDED.simulated,actual=EXCLUDED.actual,note=EXCLUDED.note,paid_on=EXCLUDED.paid_on RETURNING id`,
      [e.u, per.key, per.start, per.end, calc.days, calc.lembur, calc.total, body.actual, note, body.paidOn]);
    return send(res, 200, { ok: true, id: row.id });
  }
  mm = p.match(/^\/api\/pays\/(\d{1,9})\/proof$/);
  if (mm && m === 'PUT') {
    const img = decodeProof(body.img);
    if (!(await db.one('SELECT id FROM app.pays WHERE id=$1', [+mm[1]]))) throw new HttpError(404, 'Catatan gaji tidak ditemukan.');
    await ensureProofs();
    await db.q('INSERT INTO app.pay_proofs(pay_id,mime,data,at) VALUES($1,$2,$3,$4) ON CONFLICT(pay_id) DO UPDATE SET mime=EXCLUDED.mime,data=EXCLUDED.data,at=EXCLUDED.at',
      [+mm[1], img.mime, img.buf, new Date().toISOString()]);
    return send(res, 200, { ok: true });
  }
  if (mm && m === 'DELETE') {
    await ensureProofs();
    await db.q('DELETE FROM app.pay_proofs WHERE pay_id=$1', [+mm[1]]);
    return send(res, 200, { ok: true });
  }
  // batalkan catatan gaji dibayarkan (mis. tercatat sebelum waktunya); absensi tidak ikut terhapus
  mm = p.match(/^\/api\/pays\/(\d{1,9})$/);
  if (mm && m === 'DELETE') {
    const gone = await db.q('DELETE FROM app.pays WHERE id=$1 RETURNING id', [+mm[1]]);
    if (!gone.length) throw new HttpError(404, 'Catatan gaji tidak ditemukan.');
    return send(res, 200, { ok: true });
  }

  /* titipan belanja */
  const expFields = async () => {
    await employee(body.emp);
    if (!isDate(body.date)) throw bad('Pilih tanggal.');
    if (body.date > today) throw bad('Tanggal belum terjadi.');
    if (!isStr(body.desc, 120, 1)) throw bad('Isi barang yang dibeli.');
    if (!isInt(body.amt, 1, 1e9)) throw bad('Isi jumlah dalam rupiah.');
    if (CATS.indexOf(body.cat) < 0) throw bad('Kategori tidak valid.');
    const src = body.src === 'pegawai' ? 'pegawai' : 'admin';
    return [body.emp, body.date, body.desc.trim(), body.cat, body.amt, src, src === 'pegawai' && body.rb ? 1 : 0];
  };
  if (p === '/api/expenses' && m === 'POST') {
    const f = await expFields();
    await db.q('INSERT INTO app.expenses(emp,d,descr,cat,amt,src,rb,rb_on) VALUES($1,$2,$3,$4,$5,$6,$7,$8)', [...f, f[6] ? today : null]);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/expenses/reimburse' && m === 'POST') {
    await employee(body.emp);
    await db.q("UPDATE app.expenses SET rb=1, rb_on=$1 WHERE emp=$2 AND src='pegawai' AND rb=0", [today, body.emp]);
    return send(res, 200, { ok: true });
  }
  mm = p.match(/^\/api\/expenses\/(\d{1,9})$/);
  if (mm && m === 'PUT') {
    const old = await db.one('SELECT * FROM app.expenses WHERE id=$1', [+mm[1]]);
    if (!old) throw new HttpError(404, 'Titipan tidak ditemukan.');
    const f = await expFields();
    const rbOn = f[6] ? (old.rb ? old.rb_on : today) : null;
    await db.q('UPDATE app.expenses SET emp=$1,d=$2,descr=$3,cat=$4,amt=$5,src=$6,rb=$7,rb_on=$8 WHERE id=$9', [...f, rbOn, +mm[1]]);
    return send(res, 200, { ok: true });
  }
  if (mm && m === 'DELETE') {
    await db.q('DELETE FROM app.expenses WHERE id=$1', [+mm[1]]);
    return send(res, 200, { ok: true });
  }

  /* catatan */
  const noteFields = () => {
    if (!isStr(body.title, 120, 1) || !isStr(body.body, 8000, 1)) throw bad('Judul dan isi catatan wajib diisi.');
    if (NOTE_CATS.indexOf(body.cat) < 0) throw bad('Kategori tidak valid.');
    return [body.title.trim(), body.cat, body.body.trim(), today];
  };
  if (p === '/api/notes' && m === 'POST') {
    await db.q('INSERT INTO app.notes(title,cat,body,at) VALUES($1,$2,$3,$4)', noteFields());
    return send(res, 200, { ok: true });
  }
  mm = p.match(/^\/api\/notes\/(\d{1,9})$/);
  if (mm && m === 'PUT') {
    if (!(await db.one('SELECT 1 AS x FROM app.notes WHERE id=$1', [+mm[1]]))) throw new HttpError(404, 'Catatan tidak ditemukan.');
    await db.q('UPDATE app.notes SET title=$1,cat=$2,body=$3,at=$4 WHERE id=$5', [...noteFields(), +mm[1]]);
    return send(res, 200, { ok: true });
  }
  if (mm && m === 'DELETE') {
    await db.q('DELETE FROM app.notes WHERE id=$1', [+mm[1]]);
    return send(res, 200, { ok: true });
  }

  /* pegawai dan kata sandi */
  if (p === '/api/users' && m === 'POST') {
    if (!isStr(body.name, 40, 1)) throw bad('Isi nama pegawai.');
    const u = typeof body.u === 'string' ? body.u.trim().toLowerCase() : '';
    if (!/^[a-z0-9._-]{2,20}$/.test(u)) throw bad('Nama pengguna 2 sampai 20 karakter: huruf kecil, angka, titik, strip.');
    if (await db.one('SELECT 1 AS x FROM app.users WHERE u=$1', [u])) throw bad('Nama pengguna sudah dipakai. Pilih yang lain.');
    if (!isStr(body.pw, 200) || body.pw.length < 8) throw bad('Kata sandi minimal 8 karakter.');
    if (!isInt(body.rate, 1, 1e8)) throw bad('Isi tarif harian dalam rupiah.');
    const since = isDate(body.since) ? body.since : today;
    const pwHash = hashPw(body.pw);
    await db.tx(async (q) => {
      const n = (await q("SELECT COUNT(*)::int AS c FROM app.users WHERE role='pegawai'"))[0].c;
      await q('INSERT INTO app.users(u,name,role,pw,color,since) VALUES($1,$2,$3,$4,$5,$6)', [u, body.name.trim(), 'pegawai', pwHash, COLS[n % COLS.length], since]);
      await q('INSERT INTO app.rates(u,from_date,rate) VALUES($1,$2,$3)', [u, '2000-01-01', body.rate]);
    });
    return send(res, 200, { ok: true });
  }
  mm = p.match(/^\/api\/users\/([a-z0-9._-]+)\/rates$/);
  if (mm && m === 'POST') {
    await employee(mm[1]);
    if (!isInt(body.rate, 1, 1e8)) throw bad('Isi tarif baru.');
    if (!isDate(body.from)) throw bad('Pilih tanggal berlaku.');
    await db.q('INSERT INTO app.rates(u,from_date,rate) VALUES($1,$2,$3) ON CONFLICT(u,from_date) DO UPDATE SET rate=EXCLUDED.rate', [mm[1], body.from, body.rate]);
    return send(res, 200, { ok: true });
  }
  mm = p.match(/^\/api\/users\/([a-z0-9._-]+)\/password$/);
  if (mm && m === 'POST') {
    const target = await db.one('SELECT * FROM app.users WHERE u=$1', [mm[1]]);
    if (!target) throw bad('Pengguna tidak ditemukan.');
    if (!isStr(body.pw, 200) || body.pw.length < 8) throw bad('Kata sandi minimal 8 karakter.');
    await db.q('UPDATE app.users SET pw=$1 WHERE u=$2', [hashPw(body.pw), target.u]);
    const headers = {};
    if (target.u === me.u) headers['Set-Cookie'] = cookieHeader(req, makeSession(await db.one('SELECT * FROM app.users WHERE u=$1', [me.u])), 30 * 86400);
    return send(res, 200, { ok: true }, headers);
  }

  /* pengaturan */
  if (p === '/api/config' && m === 'PUT') {
    if (!isInt(body.payDay, 1, 28)) throw bad('Tanggal gajian harus 1 sampai 28.');
    if ([0, 1, 1.5, 2].indexOf(body.weekendMult) < 0) throw bad('Tarif akhir pekan tidak valid.');
    const up = 'INSERT INTO app.config(k,v) VALUES($1,$2) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v';
    await db.q(up, ['payDay', String(body.payDay)]);
    await db.q(up, ['weekendMult', String(body.weekendMult)]);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/brand' && m === 'PUT') {
    if (!isStr(body.appName, 40, 1)) throw bad('Nama aplikasi wajib diisi, maksimal 40 karakter.');
    if (!isStr(body.tagline, 160, 1)) throw bad('Teks halaman login wajib diisi, maksimal 160 karakter.');
    const up = 'INSERT INTO app.config(k,v) VALUES($1,$2) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v';
    await db.q(up, ['appName', body.appName.trim()]);
    await db.q(up, ['tagline', body.tagline.trim()]);
    return send(res, 200, { ok: true });
  }

  throw new HttpError(404, 'Tidak ditemukan.');
}

/* ---------- HTTP ---------- */
const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
};
function send(res, status, obj, extra) {
  const body = JSON.stringify(obj);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (extra) for (const k in extra) res.setHeader(k, extra[k]);
  res.end(body);
}
/* Vercel sudah membaca isi JSON ke req.body; server lokal membaca dari aliran data. */
function readJson(req, max) {
  return new Promise((resolve, reject) => {
    let pre;
    try { pre = req.body; } catch (e) { return reject(bad('Format data tidak valid.')); }
    if (pre !== undefined) {
      if (pre === null || pre === '') return resolve({});
      if (Buffer.isBuffer(pre)) pre = pre.toString('utf8');
      if (typeof pre === 'string') { try { pre = JSON.parse(pre); } catch (e) { return reject(bad('Format data tidak valid.')); } }
      return resolve(pre && typeof pre === 'object' ? pre : {});
    }
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > max) { reject(new HttpError(413, 'Data terlalu besar.')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
      if (!size) return resolve({});
      try { const o = JSON.parse(Buffer.concat(chunks).toString('utf8')); resolve(o && typeof o === 'object' ? o : {}); }
      catch (e) { reject(bad('Format data tidak valid.')); }
    });
    req.on('error', reject);
  });
}

async function handle(req, res) {
  for (const k in SEC_HEADERS) res.setHeader(k, SEC_HEADERS[k]);
  if (isHttps(req)) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  try {
    const url = new URL(req.url, 'http://localhost');
    if (!url.pathname.startsWith('/api/')) throw new HttpError(404, 'Tidak ditemukan.');
    const write = ['POST', 'PUT', 'DELETE'].indexOf(req.method) >= 0;
    if (write) {
      const origin = req.headers.origin;
      if (origin) {
        let ok = false;
        try { ok = new URL(origin).host === req.headers.host; } catch (e) { ok = false; }
        if (!ok) throw new HttpError(403, 'Permintaan ditolak.');
      }
    } else if (req.method !== 'GET') {
      throw new HttpError(405, 'Metode tidak didukung.');
    }
    // foto bukti gaji boleh sampai ~1,4 MB (base64), data lain cukup 100 KB
    const max = /^\/api\/pays\/\d+\/proof$/.test(url.pathname) ? 1500 * 1024 : 100 * 1024;
    const body = write ? await readJson(req, max) : {};
    return await api(req, res, url, body);
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.status, { error: e.message });
    if (e && e.code === '42P01') return send(res, 503, { error: 'Database belum disiapkan. Jalankan "npm run setup" dulu.' });
    console.error(e);
    return send(res, 500, { error: 'Terjadi kesalahan di server. Coba lagi.' });
  }
}

module.exports = { handle, hashPw, todayStr };
