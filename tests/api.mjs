const B=process.env.BASE||'http://localhost:3111';
let cookie='';
async function call(m,p,body,ck){const r=await fetch(B+p,{method:m,headers:{'content-type':'application/json',cookie:ck??cookie},body:body?JSON.stringify(body):undefined});const sc=r.headers.get('set-cookie');let j=null;try{j=await r.json()}catch{};return {s:r.status,j,sc}}
const ok=(c,msg)=>console.log((c?'PASS ':'FAIL ')+msg);
let r=await call('POST','/api/login',{u:'ibu',p:'salah'},'');ok(r.s===401,'login salah 401');
r=await call('POST','/api/login',{u:'ibu',p:'adminpass1'},'');ok(r.s===200&&r.sc.includes('HttpOnly'),'login admin');const adm=r.sc.split(';')[0];
r=await call('POST','/api/login',{u:'oma',p:'omapass123'},'');const oma=r.sc.split(';')[0];
r=await call('GET','/api/bootstrap',null,adm);const A=r.j;
ok(A.users.length===2&&A.me.role==='admin','admin bootstrap users=2');
const days=Object.keys(A.att.oma);ok(days.length===14,'oma 14 hari hadir: '+days.length);
ok(!days.includes('2026-12-04')&&days.includes('2026-12-05')&&days.includes('2026-11-17'),'jumat 4 absen, sabtu 5 lembur, mulai 17 nov');
ok(A.pays.length===0&&A.exp.length===0&&A.notes.length===0,'keuangan, catatan kosong');
ok(!JSON.stringify(A).includes('scrypt'),'tidak ada hash di respons');
r=await call('GET','/api/bootstrap',null,oma);const O=r.j;
ok(O.users.length===2&&O.me.role==='pegawai'&&Object.keys(O.att).join()==='oma','pegawai hanya data sendiri');
for(const [m,p,b] of [['PUT','/api/att',{u:'oma',date:'2026-12-04',in:'07:00',out:'14:00'}],['POST','/api/expenses',{emp:'oma',date:'2026-12-01',desc:'x',cat:'Lainnya',amt:1000}],['POST','/api/notes',{title:'a',cat:'Resep',body:'b'}],['PUT','/api/pays',{u:'oma',key:'2026-12',actual:1,paidOn:'2026-12-01'}],['PUT','/api/config',{payDay:10,weekendMult:1}],['POST','/api/users/oma/password',{pw:'12345678'}],['GET','/api/export']]){r=await call(m,p,b,oma);ok(r.s===403,'pegawai ditolak '+m+' '+p)}
r=await call('GET','/api/bootstrap',null,'');ok(r.s===401,'tanpa cookie 401');
r=await call('GET','/api/bootstrap',null,'sid=ngawur.palsu');ok(r.s===401,'cookie palsu 401');
r=await call('PUT','/api/att',{u:'oma',date:'2099-01-01',in:'07:00'},adm);ok(r.s===400,'tanggal masa depan ditolak');
r=await call('PUT','/api/att',{u:'oma',date:'2026-12-04',in:'14:00',out:'07:00'},adm);ok(r.s===400&&/setelah/.test(r.j.error),'jam pulang sebelum masuk ditolak');
r=await call('PUT','/api/att',{u:'oma',date:'2026-12-07',in:'07:05'},adm);ok(r.s===200,'catat masuk 7 des');
r=await call('PUT','/api/pays',{u:'oma',key:'2026-12',actual:1100000,note:'Bonus',paidOn:'2026-12-16'},adm);ok(r.s===200,'catat gaji');
r=await call('GET','/api/bootstrap',null,adm);const p=r.j.pays[0];ok(p&&p.days===15&&p.lembur===1&&p.simulated===1125000&&p.actual===1100000,'snapshot server: '+JSON.stringify(p));
r=await call('POST','/api/expenses',{emp:'oma',date:'2026-12-05',desc:'Galon',cat:'Kebutuhan rumah',amt:22000,src:'pegawai',rb:false},adm);ok(r.s===200,'titipan pegawai');
r=await call('GET','/api/bootstrap',null,oma);ok(r.j.exp.length===1&&r.j.exp[0].src==='pegawai'&&!r.j.exp[0].rb,'pegawai lihat titipannya');
r=await call('POST','/api/expenses/reimburse',{emp:'oma'},adm);r=await call('GET','/api/bootstrap',null,adm);ok(r.j.exp[0].rb===true,'diganti semua');
r=await call('POST','/api/users/ibu/password',{pw:'password-baru-1'},adm);ok(r.s===200&&r.sc,'ganti pw admin + cookie baru');
r=await call('GET','/api/bootstrap',null,adm);ok(r.s===401,'cookie lama tidak berlaku');
const adm2=r.s===401?null:null;
r=await call('POST','/api/login',{u:'ibu',p:'adminpass1'},'');ok(r.s===401,'pw lama ditolak');
// lockout
for(let i=0;i<5;i++)await call('POST','/api/login',{u:'oma',p:'x'+i},'');
r=await call('POST','/api/login',{u:'oma',p:'omapass123'},'');ok(r.s===429,'kunci setelah 5 salah');
const rr=await fetch(B+'/api/att',{method:'PUT',headers:{'content-type':'application/json',origin:'https://jahat.example',cookie:adm}, body:'{}'});ok(rr.status===403,'origin asing ditolak');
const h=await fetch(B+'/');ok(h.headers.get('content-security-policy')?.includes("default-src 'self'"),'CSP ada');
const t=await fetch(B+'/..%2f..%2fetc/passwd');ok(t.status===404,'path traversal 404');
const sv=await fetch(B+'/lib/app.js');ok(sv.status===404,'lib/app.js tidak terlayani');

// ---- khusus versi Vercel + Postgres ----
const cr0=await fetch(B+'/api/cron');ok(cr0.status===401,'cron tanpa token ditolak');
const cr1=await fetch(B+'/api/cron',{headers:{authorization:'Bearer salah'}});ok(cr1.status===401,'cron token salah ditolak');
const cr2=await fetch(B+'/api/cron',{headers:{authorization:'Bearer '+(process.env.CRON_SECRET||'dev-cron-secret')}});const cj=await cr2.json();ok(cr2.status===200&&cj.ok&&/^\d{4}-\d{2}-\d{2}$/.test(cj.day),'cron dengan token benar: '+JSON.stringify(cj));
const ping=await fetch(B+'/api/health');ok(ping.status===200,'health ok');
const nf=await fetch(B+'/api/tidak-ada',{headers:{cookie:adm}});ok([401,404].includes(nf.status),'rute tak dikenal ditolak '+nf.status);
const gm=await fetch(B+'/api/att',{method:'PATCH',headers:{cookie:adm}});ok(gm.status===405,'metode PATCH 405');

// nama aplikasi dan teks halaman login (login ulang: cookie admin lama sudah tidak berlaku setelah ganti kata sandi)
const admB=(await call('POST','/api/login',{u:'ibu',p:'password-baru-1'},'')).sc.split(';')[0];
let br=await call('GET','/api/brand',null,'');ok(br.s===200&&br.j.appName==='B9 Dashboard'&&/Catatan Penting/.test(br.j.tagline),'brand publik, nilai bawaan');
br=await call('PUT','/api/brand',{appName:'X',tagline:'y'},oma);ok(br.s===403,'pegawai tidak bisa ubah brand');
br=await call('PUT','/api/brand',{appName:'  ',tagline:'y'},admB);ok(br.s===400,'nama aplikasi kosong ditolak');
br=await call('PUT','/api/brand',{appName:'A'.repeat(41),tagline:'y'},admB);ok(br.s===400,'nama aplikasi terlalu panjang ditolak');
br=await call('PUT','/api/brand',{appName:' Rumah Kita ',tagline:'Halo <b>semua</b>'},admB);ok(br.s===200,'admin ubah brand');
br=await call('GET','/api/brand',null,'');ok(br.j.appName==='Rumah Kita'&&br.j.tagline==='Halo <b>semua</b>','brand tersimpan (dirapikan)');
br=await call('GET','/api/bootstrap',null,admB);ok(br.j.cfg.appName==='Rumah Kita'&&typeof br.j.cfg.payDay==='number'&&typeof br.j.cfg.weekendMult==='number','bootstrap: brand teks, pengaturan lain tetap angka');

// hapus catatan gaji dibayarkan
let pz=await call('PUT','/api/pays',{u:'oma',key:'2026-11',actual:500000,note:'coba',paidOn:'2026-11-16'},admB);ok(pz.s===200,'admin catat gaji untuk dihapus');
pz=await call('GET','/api/bootstrap',null,admB);const payX=pz.j.pays.find(x=>x.u==='oma'&&x.key==='2026-11');const attN=Object.keys(pz.j.att.oma).length;ok(!!payX,'catatan gaji ada');
pz=await call('DELETE','/api/pays/'+payX.id,null,oma);ok(pz.s===403,'pegawai tidak bisa hapus gaji');
pz=await call('DELETE','/api/pays/'+payX.id,null,admB);ok(pz.s===200,'admin hapus catatan gaji');
pz=await call('DELETE','/api/pays/'+payX.id,null,admB);ok(pz.s===404,'hapus kedua kali 404');
pz=await call('GET','/api/bootstrap',null,admB);ok(!pz.j.pays.some(x=>x.id===payX.id)&&Object.keys(pz.j.att.oma).length===attN,'gaji hilang, absensi tetap');

// foto bukti pembayaran gaji
const jpg='data:image/jpeg;base64,'+Buffer.concat([Buffer.from([0xff,0xd8,0xff,0xe0]),Buffer.alloc(300*1024,7)]).toString('base64');
let pf=await call('PUT','/api/pays',{u:'oma',key:'2026-11',actual:500000,paidOn:'2026-11-16'},admB);ok(pf.s===200&&Number.isInteger(pf.j.id),'catat gaji mengembalikan id');
const pid=pf.j.id;
pf=await call('PUT','/api/pays/'+pid+'/proof',{img:jpg},oma);ok(pf.s===403,'pegawai tidak bisa unggah foto bukti');
pf=await call('PUT','/api/pays/'+pid+'/proof',{img:'data:image/jpeg;base64,'+Buffer.from('bukan foto').toString('base64')},admB);ok(pf.s===400,'file bukan foto ditolak');
pf=await call('PUT','/api/pays/'+pid+'/proof',{img:'data:image/jpeg;base64,'+Buffer.concat([Buffer.from([0xff,0xd8,0xff]),Buffer.alloc(1100*1024)]).toString('base64')},admB);ok(pf.s===400||pf.s===413,'foto > 1 MB ditolak ('+pf.s+')');
pf=await call('PUT','/api/pays/'+pid+'/proof',{img:jpg},admB);ok(pf.s===200,'admin unggah foto bukti 300 KB');
pf=await call('GET','/api/bootstrap',null,admB);ok(!!pf.j.pays.find(x=>x.id===pid).proof,'bootstrap admin tahu ada foto');
pf=await call('GET','/api/bootstrap',null,oma);ok(!!pf.j.pays.find(x=>x.id===pid).proof,'bootstrap pegawai tahu ada foto');
let fr=await fetch(B+'/api/pays/'+pid+'/proof',{headers:{cookie:oma}});let fb=Buffer.from(await fr.arrayBuffer());
ok(fr.status===200&&fr.headers.get('content-type')==='image/jpeg'&&fb.length===300*1024+4&&fb[0]===0xff,'pegawai bisa lihat foto bukti miliknya');
fr=await fetch(B+'/api/pays/'+pid+'/proof',{headers:{cookie:''}});ok(fr.status===401,'tanpa login tidak bisa lihat foto');
pf=await call('PUT','/api/pays',{u:'oma',key:'2026-11',actual:510000,paidOn:'2026-11-16'},admB);ok(pf.j.id===pid,'ubah gaji: id tetap, foto tetap');
pf=await call('DELETE','/api/pays/'+pid+'/proof',null,admB);ok(pf.s===200,'admin hapus foto bukti');
fr=await fetch(B+'/api/pays/'+pid+'/proof',{headers:{cookie:admB}});ok(fr.status===404,'foto sudah terhapus');
await call('PUT','/api/pays/'+pid+'/proof',{img:jpg},admB);
pf=await call('DELETE','/api/pays/'+pid,null,admB);fr=await fetch(B+'/api/pays/'+pid+'/proof',{headers:{cookie:admB}});ok(pf.s===200&&fr.status===404,'hapus gaji ikut menghapus fotonya');
