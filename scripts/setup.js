'use strict';
/* Menyiapkan database: membuat tabel, lalu mengisi data awal bila masih kosong.
   Aman dijalankan berulang kali (tidak menimpa data yang sudah ada).
   Pakai: npm run setup  (butuh DATABASE_URL, ADMIN_PASSWORD, OMA_PASSWORD di file .env) */
const fs = require('node:fs');
const path = require('node:path');
const envFile = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const db = require('../lib/db.js');
const { SCHEMA } = require('../lib/schema.js');
const { seedIfEmpty } = require('../lib/seed.js');
const { hashPw } = require('../lib/app.js');

async function main() {
  if (!process.env.DATABASE_URL && !process.env.LOCAL_PGLITE) {
    throw new Error('DATABASE_URL belum diisi. Salin .env.example menjadi .env lalu isi.');
  }
  await db.exec(SCHEMA);
  console.log('Tabel siap.');
  const made = await seedIfEmpty(hashPw, process.env);
  console.log(made
    ? 'Data awal dibuat: akun admin, akun Oma, dan absensi 17 Nov sampai 5 Des. Hapus ADMIN_PASSWORD dan OMA_PASSWORD dari .env.'
    : 'Database sudah berisi data, tidak ada yang diubah.');
}
if (require.main === module) {
  main().then(() => db.close()).catch((e) => { console.error('Gagal: ' + e.message); process.exit(1); });
}
module.exports = { main };
