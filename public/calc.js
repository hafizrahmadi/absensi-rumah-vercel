/* Hitungan periode dan gaji. Dipakai bersama oleh server (Node) dan halaman (browser)
   supaya angka di layar dan angka yang tersimpan selalu sama. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Calc = factory();
})(this, function () {
  'use strict';
  const p2 = n => String(n).padStart(2, '0');
  const pd = s => { const a = s.split('-').map(Number); return new Date(Date.UTC(a[0], a[1] - 1, a[2])); };
  const ds = t => t.toISOString().slice(0, 10);
  const addD = (s, n) => { const t = pd(s); t.setUTCDate(t.getUTCDate() + n); return ds(t); };
  const dow = s => pd(s).getUTCDay();
  const isWE = s => { const w = dow(s); return w === 0 || w === 6; };
  const tm = t => { const a = t.split(':').map(Number); return a[0] * 60 + a[1]; };

  // Periode gaji: tanggal (payDay+1) bulan lalu sampai tanggal payDay bulan ini. Kunci = bulan akhir periode.
  function periodByEnd(P, ey, em) {
    let sy = ey, sm = em - 1;
    if (sm < 1) { sm = 12; sy--; }
    return {
      start: addD(sy + '-' + p2(sm) + '-' + p2(P), 1),
      end: ey + '-' + p2(em) + '-' + p2(P),
      key: ey + '-' + p2(em)
    };
  }
  function periodOf(P, date) {
    let y = +date.slice(0, 4), m = +date.slice(5, 7);
    const d = +date.slice(8);
    if (d > P) { m++; if (m > 12) { m = 1; y++; } }
    return periodByEnd(P, y, m);
  }
  function periodByKey(P, k) { const a = k.split('-').map(Number); return periodByEnd(P, a[0], a[1]); }
  // rates: [{from, rate}] urut naik menurut tanggal berlaku
  function rateOn(rates, d) {
    let v = rates.length ? rates[0].rate : 0;
    rates.forEach(x => { if (x.from <= d) v = x.rate; });
    return v;
  }
  // ctx: {mult, today, since, rates, att}
  function calcPeriod(ctx, per, cut) {
    const end = cut < per.end ? cut : per.end;
    let days = 0, lembur = 0, total = 0, mins = 0, absent = 0;
    const groups = {};
    for (let d = per.start; d <= end; d = addD(d, 1)) {
      const r = ctx.att[d], we = isWE(d);
      if (r && r.in) {
        const rate = Math.round(rateOn(ctx.rates, d) * (we ? ctx.mult : 1));
        days++; if (we) lembur++;
        total += rate;
        const k = (we ? 'L' : 'H') + rate;
        groups[k] = (groups[k] || 0) + 1;
        if (r.out) mins += Math.max(0, tm(r.out) - tm(r.in));
      } else if (!we && d < ctx.today && (!ctx.since || d >= ctx.since)) absent++;
    }
    return { days, lembur, total, mins, absent, groups };
  }
  return { p2, pd, ds, addD, dow, isWE, tm, periodByEnd, periodOf, periodByKey, rateOn, calcPeriod };
});
