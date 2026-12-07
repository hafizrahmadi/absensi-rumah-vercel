'use strict';
/* Data awal, hanya dipakai sekali saat database masih kosong.
   Isi: 1 admin, 1 pegawai (Oma) dan absensi Oma sejak 17 Nov 2026.
   Jam masuk 07:00 dan pulang 14:00 adalah perkiraan, bisa diubah per hari lewat aplikasi. */
const Calc = require('../public/calc.js');
const db = require('./db.js');

async function seedIfEmpty(hashPw, env) {
  const n = (await db.one('SELECT COUNT(*)::int AS c FROM app.users')).c;
  if (n > 0) return false;
  const adminPw = env.ADMIN_PASSWORD, omaPw = env.OMA_PASSWORD;
  if (!adminPw || !omaPw || adminPw.length < 8 || omaPw.length < 8) {
    throw new Error('Database masih kosong. Isi ADMIN_PASSWORD dan OMA_PASSWORD (masing-masing minimal 8 karakter) di file .env, lalu jalankan lagi.');
  }
  const adminU = (env.ADMIN_USER || 'ibu').toLowerCase();
  const adminName = env.ADMIN_NAME || 'Ibu';
  const omaU = (env.OMA_USER || 'oma').toLowerCase();
  if (adminU === omaU) throw new Error('ADMIN_USER dan OMA_USER tidak boleh sama.');

  await db.tx(async (q) => {
    const iu = 'INSERT INTO app.users(u,name,role,pw,color,since) VALUES($1,$2,$3,$4,$5,$6)';
    await q(iu, [adminU, adminName, 'admin', hashPw(adminPw), '#2A3590', null]);
    await q(iu, [omaU, 'Oma', 'pegawai', hashPw(omaPw), '#E0502F', '2026-11-17']);
    await q('INSERT INTO app.rates(u,from_date,rate) VALUES($1,$2,$3)', [omaU, '2000-01-01', 75000]);
    const absent = { '2026-12-04': true };   // Jumat 4 Des tidak masuk
    const lembur = { '2026-12-05': true };   // diganti lembur Sabtu 5 Des
    for (let d = '2026-11-17'; d <= '2026-12-05'; d = Calc.addD(d, 1)) {
      if (Calc.isWE(d) && !lembur[d]) continue;
      if (absent[d]) continue;
      await q('INSERT INTO app.att(u,d,t_in,t_out) VALUES($1,$2,$3,$4)', [omaU, d, '07:00', '14:00']);
    }
    await q('INSERT INTO app.config(k,v) VALUES($1,$2),($3,$4)', ['payDay', '16', 'weekendMult', '1']);
  });
  return true;
}

module.exports = { seedIfEmpty };
