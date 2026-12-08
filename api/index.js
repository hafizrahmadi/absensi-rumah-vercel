'use strict';
/* Pintu masuk semua /api/* di Vercel (Vercel Function). Logikanya ada di lib/app.js.
   vercel.json mengarahkan /api/<apa saja> ke fungsi ini dengan ?__path=<apa saja>, karena
   file catch-all api/[...path].js ternyata hanya menangkap satu bagian alamat di Vercel
   (mis. /api/brand masuk, /api/pays/1 malah 404). Di sini alamat asli disusun kembali. */
const { handle } = require('../lib/app.js');

function restorePath(req) {
  const u = new URL(req.url || '/', 'http://local');
  const rest = u.searchParams.get('__path');
  if (rest === null) return; // req.url sudah berisi alamat asli
  u.searchParams.delete('__path');
  const qs = u.searchParams.toString();
  req.url = '/api/' + rest.replace(/^\/+/, '') + (qs ? '?' + qs : '');
}

module.exports = (req, res) => { restorePath(req); return handle(req, res); };
module.exports.restorePath = restorePath;
