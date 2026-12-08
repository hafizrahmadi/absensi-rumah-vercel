'use strict';
/* Pintu masuk /api/* di Vercel; logikanya ada di lib/app.js.
   Satu file per kedalaman alamat, karena catch-all api/[...path].js di Vercel hanya menangkap
   satu bagian (mis. /api/pays/1 jadi 404), dan rewrite tidak meneruskan alamat asli ke fungsi.
   api/[p1].js        -> /api/login, /api/pays, ...
   api/[p1]/[p2].js   -> /api/pays/1, /api/expenses/reimburse, ...
   api/[p1]/[p2]/[p3].js -> /api/att/<u>/<tgl>, /api/users/<u>/password, ... */
module.exports = require('../../../lib/app.js').handle;
