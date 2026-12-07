'use strict';
/* Lapisan database tipis. Produksi: Postgres (Supabase) lewat paket "pg".
   Lokal / tes: PGlite (Postgres di dalam proses Node), dipilih dengan LOCAL_PGLITE. */

let impl = null;

function connString() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error('DATABASE_URL belum diisi.');
  const u = new URL(raw);
  u.searchParams.delete('sslmode'); // SSL diatur lewat opsi di bawah
  return u.toString();
}

function make() {
  if (process.env.LOCAL_PGLITE) {
    const { PGlite } = require('@electric-sql/pglite');
    const where = process.env.LOCAL_PGLITE;
    const lite = new PGlite(where === 'memory' ? undefined : where);
    const run = (c) => async (text, params) => (await c.query(text, params || [])).rows;
    return {
      q: run(lite),
      exec: (sql) => lite.exec(sql),
      tx: (fn) => lite.transaction((t) => fn(run(t))),
      close: () => lite.close()
    };
  }
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString: connString(),
    max: 3,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 8000,
    // Supabase memakai sertifikat sendiri; lalu lintas tetap terenkripsi.
    ssl: process.env.DATABASE_SSL === 'off' ? false : { rejectUnauthorized: false }
  });
  pool.on('error', (e) => console.error('Koneksi database terputus:', e.message));
  const run = (c) => async (text, params) => (await c.query(text, params || [])).rows;
  return {
    q: run(pool),
    exec: (sql) => pool.query(sql),
    async tx(fn) {
      const c = await pool.connect();
      try {
        await c.query('BEGIN');
        const out = await fn(run(c));
        await c.query('COMMIT');
        return out;
      } catch (e) {
        try { await c.query('ROLLBACK'); } catch (_) { /* abaikan */ }
        throw e;
      } finally { c.release(); }
    },
    close: () => pool.end()
  };
}

function get() { return impl || (impl = make()); }

module.exports = {
  q: (text, params) => get().q(text, params),
  one: async (text, params) => (await get().q(text, params))[0],
  exec: (sql) => get().exec(sql),
  tx: (fn) => get().tx(fn),
  close: async () => { if (impl) { const i = impl; impl = null; await i.close(); } }
};
