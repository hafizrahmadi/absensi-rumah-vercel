'use strict';
/* Skema database. Semua tabel ada di schema "app" (bukan "public"), jadi tidak
   ikut terbuka lewat API otomatis Supabase. RLS tetap dinyalakan sebagai lapis kedua.
   Tanggal dan jam disimpan sebagai teks (YYYY-MM-DD, HH:MM) agar sama persis dengan versi sebelumnya. */

const SCHEMA = `
CREATE SCHEMA IF NOT EXISTS app;

CREATE TABLE IF NOT EXISTS app.users(
  u text PRIMARY KEY,
  name text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin','pegawai')),
  pw text NOT NULL,
  color text NOT NULL,
  since text,
  ord serial
);
CREATE TABLE IF NOT EXISTS app.rates(
  u text NOT NULL REFERENCES app.users(u) ON DELETE CASCADE,
  from_date text NOT NULL,
  rate integer NOT NULL,
  PRIMARY KEY (u, from_date)
);
CREATE TABLE IF NOT EXISTS app.att(
  u text NOT NULL REFERENCES app.users(u) ON DELETE CASCADE,
  d text NOT NULL,
  t_in text NOT NULL,
  t_out text,
  PRIMARY KEY (u, d)
);
CREATE TABLE IF NOT EXISTS app.pays(
  id serial PRIMARY KEY,
  u text NOT NULL REFERENCES app.users(u) ON DELETE CASCADE,
  pkey text NOT NULL,
  start_d text NOT NULL,
  end_d text NOT NULL,
  days integer NOT NULL,
  lembur integer NOT NULL,
  simulated integer NOT NULL,
  actual integer NOT NULL,
  note text NOT NULL DEFAULT '',
  paid_on text NOT NULL,
  UNIQUE (u, pkey)
);
-- foto bukti transfer/pembayaran gaji (JPEG yang sudah dikecilkan di HP), satu per catatan gaji
CREATE TABLE IF NOT EXISTS app.pay_proofs(
  pay_id integer PRIMARY KEY REFERENCES app.pays(id) ON DELETE CASCADE,
  mime text NOT NULL,
  data bytea NOT NULL,
  at text NOT NULL
);
CREATE TABLE IF NOT EXISTS app.expenses(
  id serial PRIMARY KEY,
  emp text NOT NULL REFERENCES app.users(u) ON DELETE CASCADE,
  d text NOT NULL,
  descr text NOT NULL,
  cat text NOT NULL,
  amt integer NOT NULL,
  src text NOT NULL DEFAULT 'admin' CHECK (src IN ('admin','pegawai')),
  rb integer NOT NULL DEFAULT 0,
  rb_on text
);
CREATE TABLE IF NOT EXISTS app.notes(
  id serial PRIMARY KEY,
  title text NOT NULL,
  cat text NOT NULL,
  body text NOT NULL,
  at text NOT NULL
);
CREATE TABLE IF NOT EXISTS app.config(k text PRIMARY KEY, v text NOT NULL);
CREATE TABLE IF NOT EXISTS app.login_fail(
  k text PRIMARY KEY,
  n integer NOT NULL,
  until_ms double precision NOT NULL DEFAULT 0,
  upd_ms double precision NOT NULL
);
CREATE TABLE IF NOT EXISTS app.backups(day text PRIMARY KEY, data jsonb NOT NULL);

DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'app' LOOP
    EXECUTE format('ALTER TABLE app.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON SCHEMA app FROM anon, authenticated';
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA app FROM anon, authenticated';
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA app FROM anon, authenticated';
  END IF;
END $$;
`;

module.exports = { SCHEMA };
