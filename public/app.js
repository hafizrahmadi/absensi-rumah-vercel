
(function(){
'use strict';
const $=(s,r)=>(r||document).querySelector(s);
const p2=n=>String(n).padStart(2,'0');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DS=['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
const DL=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const MS=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const ML=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const pd=s=>{const a=s.split('-').map(Number);return new Date(Date.UTC(a[0],a[1]-1,a[2]));};
const ds=t=>t.toISOString().slice(0,10);
const addD=(s,n)=>{const t=pd(s);t.setUTCDate(t.getUTCDate()+n);return ds(t);};
const dow=s=>pd(s).getUTCDay();
const isWE=s=>{const w=dow(s);return w===0||w===6;};
const monday=s=>addD(s,-((dow(s)+6)%7));
const fd=s=>DS[dow(s)]+', '+(+s.slice(8))+' '+MS[+s.slice(5,7)-1];
const fdm=s=>DL[dow(s)]+', '+(+s.slice(8))+' '+ML[+s.slice(5,7)-1];
const fdl=s=>fdm(s)+' '+s.slice(0,4);
const fshort=s=>(+s.slice(8))+' '+MS[+s.slice(5,7)-1];
const rp=n=>(n<0?'-':'')+'Rp '+String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const jt=n=>(n/1e6).toFixed(1).replace('.',',')+' jt';
const tm=t=>{const a=t.split(':').map(Number);return a[0]*60+a[1];};
const hhmm=m=>p2(Math.floor(m/60))+':'+p2(Math.floor(m%60));
const dur=m=>Math.floor(m/60)+'j '+p2(m%60)+'m';
const num=v=>parseInt(String(v||'').replace(/\D/g,''),10)||0;
/* kolom rupiah: tampil 1.300.000 saat diketik; nilai tetap dibaca dengan num() */
const fmtNum=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const moneyVal=n=>n||n===0?fmtNum(num(n)):'';
function fmtMoneyInput(el,ev){
  let raw=el.value,caret=el.selectionStart==null?raw.length:el.selectionStart;
  /* Backspace/Delete yang hanya mengenai titik: hapus angka di sebelahnya, supaya tidak terasa macet */
  const prev=el.dataset.prev;el.dataset.prev='';
  if(ev&&prev!=null&&prev!==''&&raw.replace(/\D/g,'')===prev.replace(/\D/g,'')&&raw!==prev){
    if(ev.inputType==='deleteContentBackward'){let i=caret-1;while(i>=0&&!/\d/.test(raw[i]))i--;if(i>=0){raw=raw.slice(0,i)+raw.slice(i+1);caret=i;}}
    else if(ev.inputType==='deleteContentForward'){let i=caret;while(i<raw.length&&!/\d/.test(raw[i]))i++;if(i<raw.length)raw=raw.slice(0,i)+raw.slice(i+1);}
  }
  const before=raw.slice(0,caret).replace(/\D/g,'').length;
  const d=raw.replace(/\D/g,'').replace(/^0+(?=\d)/,'').slice(0,10),f=d?fmtNum(d):'';
  if(f===el.value)return;
  el.value=f;
  let pos=0,cnt=0;while(pos<f.length&&cnt<before){if(f[pos]!=='.')cnt++;pos++;}
  if(document.activeElement===el)try{el.setSelectionRange(pos,pos);}catch(e){}
}

const ICON={
home:'<path d="M3.5 11 12 3.5 20.5 11v8.5a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z"/>',
cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
wallet:'<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><rect x="3.5" y="7.5" width="17" height="12" rx="3"/><circle cx="16.5" cy="13.5" r="1.2"/>',
menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',
chev:'<path d="M9 5l7 7-7 7"/>',
left:'<path d="M15 5l-7 7 7 7"/>',
out:'<path d="M9 4H5.5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1H9M16 8l4 4-4 4M20 12H9"/>',
edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
lock:'<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
share:'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>',
file:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
bag:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
book:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5a5 5 0 0 1 4.5 5.5"/>',
gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
pot:'<path d="M4 11h16v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path d="M2.5 11h19M9 7c0-1.5 1-1.5 1-3M14 7c0-1.5 1-1.5 1-3"/>',
bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
logo:'<path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M6 10v9.5h12V10"/><path d="M9.5 14.5l2 2 3.5-4"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
img:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-9 8.5"/>'
};
const ic=(n,s,w)=>'<svg width="'+(s||22)+'" height="'+(s||22)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(w||1.9)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICON[n]+'</svg>';
const ORN='<svg class="orn" width="220" height="220" viewBox="0 0 220 220" fill="none" stroke="#fff" stroke-width="2" aria-hidden="true"><circle cx="110" cy="110" r="100"/><circle cx="110" cy="110" r="76"/><circle cx="110" cy="110" r="52"/><circle cx="110" cy="110" r="28"/></svg>';

/* tema terang/gelap: tanpa pilihan tersimpan, ikut pengaturan perangkat (lihat theme.js) */
const THEME_KEY='absensi-theme';
const darkMQ=window.matchMedia?window.matchMedia('(prefers-color-scheme: dark)'):null;
function curTheme(){const t=document.documentElement.getAttribute('data-theme');return t==='dark'||t==='light'?t:(darkMQ&&darkMQ.matches?'dark':'light');}
function themeBtn(){const d=curTheme()==='dark',l=d?'Ganti ke mode terang':'Ganti ke mode gelap';return '<button class="rnd" data-act="theme" aria-label="'+l+'" title="'+l+'">'+ic(d?'sun':'moon',20)+'</button>';}
function setTheme(t){document.documentElement.setAttribute('data-theme',t);try{localStorage.setItem(THEME_KEY,t);}catch(e){}render();}
if(darkMQ&&darkMQ.addEventListener)darkMQ.addEventListener('change',()=>render());

/* nama aplikasi dan teks halaman login, diatur admin (Pengaturan). Disimpan di luar S supaya tetap ada setelah logout. */
let BRAND={appName:'B9 Dashboard',tagline:'Absensi, Gajian, Titipan Belanja dan Catatan Penting di satu tempat.'};
function setBrand(b){if(b&&b.appName)BRAND={appName:b.appName,tagline:b.tagline||''};document.title=BRAND.appName;}

let TZ='Asia/Jakarta';
let S=freshUI();
function freshUI(){
  return {uid:null,loading:true,now:0,today:'2000-01-01',tab:'home',sub:null,subArg:null,
    rm:'week',ws:'',sd:'',pk:'',ek:'',ms:'ring',fe:'all',rp:'slip',cat:'Semua',q:'',loginErr:'',
    cfg:{payDay:16,weekendMult:1},users:[],att:{},pays:[],exp:[],notes:[]};
}
function clock(){
  const p=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
  const g=t=>p.find(x=>x.type===t).value;
  return {today:g('year')+'-'+g('month')+'-'+g('day'),now:(+g('hour'))*60+(+g('minute'))};
}
const emps=()=>S.users.filter(x=>x.role==='pegawai');
const uget=u=>S.users.find(x=>x.u===u);
const nm=u=>(uget(u)||{name:u}).name;
const me=()=>uget(S.uid);
const isAdmin=()=>!!S.uid&&!!me()&&me().role==='admin';
const AN=()=>(S.users.find(x=>x.role==='admin')||{name:'Ibu'}).name;
const A=u=>S.att[u]||(S.att[u]={});
const av=(u,sz)=>'<span class="av" style="--emp:'+uget(u).c+';--sz:'+(sz||40)+'px" aria-hidden="true">'+esc(uget(u).name[0])+'</span>';
function monthShift(key,n){const a=key.split('-').map(Number);let m=a[1]+n,y=a[0];while(m>12){m-=12;y++;}while(m<1){m+=12;y--;}return y+'-'+p2(m);}
function decorate(per,ey,em){per.label=fshort(per.start)+' – '+fshort(per.end)+' '+ey;per.payLabel=S.cfg.payDay+' '+MS[em-1]+' '+ey;return per;}
function periodByEnd(ey,em){return decorate(Calc.periodByEnd(S.cfg.payDay,ey,em),ey,em);}
function periodOf(date){const per=Calc.periodOf(S.cfg.payDay,date),a=per.key.split('-').map(Number);return decorate(per,a[0],a[1]);}
function periodByKey(k){const a=k.split('-').map(Number);return periodByEnd(a[0],a[1]);}
const rateOn=(u,d)=>Calc.rateOn(uget(u).rates,d);
const ctxOf=u=>({mult:S.cfg.weekendMult,today:S.today,since:uget(u).since,rates:uget(u).rates,att:A(u)});
const calcPeriod=(u,per,cut)=>Calc.calcPeriod(ctxOf(u),per,cut);
function minSince(){const l=(isAdmin()?emps():[me()]).filter(Boolean).map(e=>e.since).filter(Boolean).sort();return l[0]||'2000-01-01';}
function projection(u,per,c){let t=c.total;for(let d=S.today;d<=per.end;d=addD(d,1)){if(!isWE(d)&&!(A(u)[d]&&A(u)[d].in))t+=rateOn(u,d);}return t;}
function salaryFor(u,per){
  const p=S.pays.find(x=>x.u===u&&x.key===per.key);
  if(p)return {amt:p.actual,paid:true};
  return {amt:calcPeriod(u,per,S.today).total,paid:false};
}
const expIn=(per,u)=>S.exp.filter(x=>x.date>=per.start&&x.date<=per.end&&(u==='all'||x.emp===u));
const sumAmt=l=>l.reduce((a,x)=>a+x.amt,0);
const owedOf=u=>S.exp.filter(x=>x.src==='pegawai'&&!x.rb&&(u==='all'||x.emp===u));

/* ---------- helpers ---------- */
function dayStatus(u,d){
  const r=A(u)[d],we=isWE(d);
  if(d>S.today)return {k:'future',t:'Belum berjalan'};
  if(uget(u)&&uget(u).since&&d<uget(u).since)return {k:'prior',t:'Belum dicatat'};
  if(r&&r.in)return we?{k:'lembur',t:'Lembur'}:{k:'hadir',t:'Hadir'};
  if(we)return {k:'libur',t:'Akhir pekan'};
  if(d===S.today)return {k:'belum',t:'Belum masuk'};
  return {k:'absen',t:'Tidak masuk'};
}
/* "16 hari hadir (15 hari kerja + 1 lembur akhir pekan)": hari hadir sudah termasuk lembur */
const hadirTxt=(days,lembur)=>days+' hari hadir'+(lembur?' ('+(days-lembur)+' hari kerja + '+lembur+' lembur akhir pekan)':'');
const hadirShort=(days,lembur)=>days+' hari'+(lembur?' ('+(days-lembur)+' kerja + '+lembur+' lembur)':'');
const tag=(c,t)=>'<span class="tag '+c+'">'+esc(t)+'</span>';
const av2=u=>av(u,44);
const topbar=(small,big,right)=>'<header class="top"><div class="hi"><small>'+small+'</small><b>'+big+'</b></div><div class="topr">'+themeBtn()+(right||'')+'</div></header>';
const greeting=()=>{const h=Math.floor(S.now/60);return h<4?'Selamat malam':h<11?'Selamat pagi':h<15?'Selamat siang':h<18?'Selamat sore':'Selamat malam';};
function empChips(){
  const l=[['all','Semua']].concat(emps().map(e=>[e.u,e.name]));
  return '<div class="chips" role="group" aria-label="Filter pegawai">'+l.map(x=>'<button class="chip'+(x[0]==='all'?'':' pe')+'" data-act="fe" data-v="'+x[0]+'" aria-pressed="'+(S.fe===x[0])+'">'+(x[0]==='all'?'':av(x[0],28))+esc(x[1])+'</button>').join('')+'</div>';
}
function periodNav(key,act){
  const per=periodByKey(key);
  return '<div class="navr"><button class="rnd" data-act="'+act+'" data-v="-1" aria-label="Periode sebelumnya"'+(periodByKey(monthShift(key,-1)).end<minSince()?' disabled':'')+'>'+ic('left',20)+'</button><div><b>'+per.label+'</b><small>Gajian '+per.payLabel+'</small></div><button class="rnd" data-act="'+act+'" data-v="1" aria-label="Periode berikutnya"'+(periodByKey(monthShift(key,1)).start>S.today?' disabled':'')+'>'+ic('chev',20)+'</button></div>';
}
function weekNav(){
  const we=addD(S.ws,6);
  return '<div class="navr"><button class="rnd" data-act="wk" data-v="-1" aria-label="Minggu sebelumnya"'+(addD(S.ws,-1)<minSince()?' disabled':'')+'>'+ic('left',20)+'</button><div><b>'+fshort(S.ws)+' – '+fshort(we)+'</b><small>'+we.slice(0,4)+'</small></div><button class="rnd" data-act="wk" data-v="1" aria-label="Minggu berikutnya"'+(addD(S.ws,7)>S.today?' disabled':'')+'>'+ic('chev',20)+'</button></div>';
}
function dotsFor(d,e){
  const list=e==='all'?emps():[uget(e)];
  return '<span class="dots">'+list.map(x=>{const s=dayStatus(x.u,d);
    if(s.k==='hadir')return '<i class="dot" style="--emp:'+x.c+'"></i>';
    if(s.k==='lembur')return '<i class="dot ot" style="--emp:'+x.c+'"></i>';
    if(s.k==='absen')return '<i class="dot no"></i>';
    return '';}).join('')+'</span>';
}
function strip(start,e,act){
  let h='';
  for(let i=0;i<7;i++){const d=addD(start,i);
    h+='<button class="dc'+(d===S.today?' today':'')+(act==='sd'&&d===S.sd?' sel':'')+'" data-act="'+act+'" data-v="'+d+'" aria-label="'+fdm(d)+'"><small>'+DS[dow(d)]+'</small><span class="d num">'+(+d.slice(8))+'</span>'+dotsFor(d,e)+'</button>';}
  return '<div class="strip">'+h+'</div>';
}
function legend(e){
  return '<div class="leg"><span><i class="dot"></i>Hadir</span><span><i class="dot no"></i>Tidak masuk</span><span><i class="dot ot"></i>Lembur</span>'+(e==='all'?'<span>Satu warna per pegawai</span>':'')+'</div>';
}
function dayList(d,e,adm){
  const list=e==='all'?emps():[uget(e)];
  return '<section class="sec"><div class="sech"><h2>'+fdm(d)+'</h2></div><div class="group">'+list.map(x=>{
    const r=A(x.u)[d],s=dayStatus(x.u,d);
    const sub=r&&r.in?r.in+' – '+(r.out||'belum pulang')+(r.out?'  ('+dur(tm(r.out)-tm(r.in))+')':''):s.t;
    const t=s.k==='hadir'?tag('ok','Hadir'):s.k==='lembur'?tag('warn','Lembur'):s.k==='absen'?tag('bad','Tidak masuk'):'';
    return '<button class="row" data-act="day" data-v="'+x.u+'|'+d+'">'+av(x.u,44)+'<div class="rmain"><b>'+esc(x.name)+'</b><span class="num">'+sub+'</span></div>'+(t?'<div class="rr">'+t+'</div>':'')+(adm?'<span class="muted">'+ic('chev',18)+'</span>':'')+'</button>';}).join('')+'</div></section>';
}
function rangeRows(start,end,e){
  const list=e==='all'?emps():[uget(e)],cut=end<S.today?end:S.today;
  return '<section class="sec"><div class="sech"><h2>Ringkasan</h2></div><div class="group">'+list.map(x=>{const c=calcPeriod(x.u,{start:start,end:end},cut);
    return '<div class="row static">'+av(x.u,44)+'<div class="rmain"><b>'+esc(x.name)+'</b><span>Hadir '+c.days+' hari, lembur '+c.lembur+', tidak masuk '+c.absent+'</span></div><div class="rr num">'+dur(c.mins)+'</div></div>';}).join('')+'</div></section>';
}

/* ---------- views ---------- */
function loginView(){
  return '<div class="login-card"><div class="hero-login">'+ORN+'<div class="hero-tgl">'+themeBtn()+'</div><div class="logo">'+ic('logo',32,2)+'</div><h1>'+esc(BRAND.appName)+'</h1><p>'+esc(BRAND.tagline)+'</p></div>'+
  '<form id="loginForm" class="login-form"><div class="login-h"><b>Masuk</b><span>Gunakan nama pengguna dan kata sandi kamu.</span></div><div class="fld"><label for="lu">Nama pengguna</label><input id="lu" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required value="'+esc(S.loginU||'')+'"></div><div class="fld"><label for="lp">Kata sandi</label><input id="lp" name="password" type="password" autocomplete="current-password" required></div>'+
  (S.loginErr?'<div class="err" role="alert">'+esc(S.loginErr)+'</div>':'')+'<button class="btn block" type="submit">Masuk</button></form></div>';
}
function navView(){
  const adm=isAdmin();
  const b=(k,l,i)=>'<button data-act="tab" data-v="'+k+'"'+(S.tab===k?' aria-current="page"':'')+'>'+ic(i,24)+l+'</button>';
  $('#nav').className='nav';
  const brand='<div class="brand"><span class="logo sm">'+ic('logo',22,2)+'</span><span>'+esc(BRAND.appName)+'</span></div>';
  return brand+(adm?b('home','Beranda','home')+b('recap','Absensi','cal')+'<button class="fab" data-act="fab" aria-label="Catat baru">'+ic('plus',28,2.4)+'<span class="fabl">Catat baru</span></button>'+b('money','Keuangan','wallet')+b('more','Lainnya','menu'):b('home','Beranda','home')+b('recap','Absensi','cal')+b('pay','Gaji','wallet')+b('titip','Titipan','bag')+b('notes','Catatan','book'));
}

function homeAdmin(){
  const per=periodOf(S.today);let gaji=0,est=false;
  emps().forEach(e=>{const s=salaryFor(e.u,per);gaji+=s.amt;if(!s.paid&&s.amt>0)est=true;});
  const titip=sumAmt(expIn(per,'all')),tot=gaji+titip,mx=Math.max(1,tot),owedAmt=sumAmt(owedOf('all'));
  const rows=emps().map(e=>{
    const rec=A(e.u)[S.today],late=!(rec&&rec.in)&&S.now>=480&&!isWE(S.today);
    const sub=rec&&rec.in?(rec.out?rec.in+' – '+rec.out:'Masuk '+rec.in):(late?'Belum dicatat':'Belum masuk');
    const b=!(rec&&rec.in)?'<button class="btn sm" data-act="quick-in" data-v="'+e.u+'">Catat masuk</button>':!rec.out?'<button class="btn sm" data-act="quick-out" data-v="'+e.u+'">Catat pulang</button>':'<span class="done" aria-label="Selesai">'+ic('check',22,2.4)+'</span>';
    return '<div class="prow">'+av(e.u,52)+'<button class="main" data-act="day" data-v="'+e.u+'|'+S.today+'"><b>'+esc(e.name)+'</b><span class="num'+(late?' warn':'')+'">'+sub+'</span></button>'+b+'</div>';}).join('');
  const recent=S.exp.slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:b.id-a.id).slice(0,3);
  const gone=Math.round((pd(S.today)-pd(per.start))/864e5)+1,tot2=Math.round((pd(per.end)-pd(per.start))/864e5)+1;
  return topbar(greeting(),esc(me().name),'<button class="avbtn" data-act="tab" data-v="more" aria-label="Buka menu Lainnya">'+av(S.uid,46)+'</button>')+
  '<div class="cols"><section class="panel" aria-label="Absensi hari ini">'+ORN+'<h2>Hari ini, '+fdm(S.today)+'</h2>'+rows+'</section>'+
  '<section class="sec"><div class="sech"><h2>Minggu ini</h2><button class="lnk" data-act="go-recap">Lihat absensi</button></div>'+strip(monday(S.today),'all','sd-go')+legend('all')+'</section>'+
  '<section class="sec"><div class="sech"><h2>Pengeluaran periode ini</h2><button class="lnk" data-act="go-money">Rincian</button></div><div class="group pad"><div class="big num">'+rp(tot)+'</div><div class="muted" style="font-size:14px;margin:2px 0 12px">Periode '+per.label+', hari ke-'+gone+' dari '+tot2+'</div><div class="sbar" role="img" aria-label="Gaji '+rp(gaji)+', titipan belanja '+rp(titip)+'"><i class="g" style="width:'+(gaji/mx*100)+'%"></i><i class="t" style="width:'+(titip/mx*100)+'%"></i></div><div class="leg2"><div><span><i class="sw g"></i>Gaji'+(est?' (estimasi)':'')+'</span><b class="num">'+rp(gaji)+'</b></div><div><span><i class="sw t"></i>Titipan belanja</span><b class="num">'+rp(titip)+'</b></div></div>'+(owedAmt?'<button class="owed" data-act="go-titip"><span>Belum diganti ke pegawai</span><b class="num">'+rp(owedAmt)+'</b></button>':'')+'</div></section>'+
  '<section class="sec"><div class="sech"><h2>Titipan terbaru</h2><button class="lnk" data-act="go-titip">Semua</button></div>'+(recent.length?'<div class="group">'+recent.map(x=>expRow(x)).join('')+'</div>':'<div class="group pad muted">Belum ada titipan belanja. Ketuk tombol + untuk mencatat.</div>')+'</section></div>';
}
function expRow(x,ro){
  const ic2=x.cat==='Belanja dapur'?'pot':x.cat==='Kebutuhan rumah'?'bag':'list';
  const st=x.src==='pegawai'?(x.rb?tag('ok','Sudah diganti'):tag('warn','Belum diganti')):'';
  const inner='<span class="ico">'+ic(ic2,22)+'</span><div class="rmain"><b>'+esc(x.desc)+'</b><span>'+(ro?'':esc(nm(x.emp))+', ')+fd(x.date)+'</span></div><div class="rr num">'+rp(x.amt)+st+'</div>';
  return ro?'<div class="row static">'+inner+'</div>':'<button class="row" data-act="exp-open" data-v="'+x.id+'">'+inner+'</button>';
}
function owedBox(e){
  const l=(e==='all'?emps():[uget(e)]).map(x=>({x:x,l:owedOf(x.u)})).filter(o=>o.l.length);
  if(!l.length)return '';
  return '<section class="sec"><div class="sech"><h2>Belum diganti, semua periode</h2></div><div class="group">'+l.map(o=>'<div class="row static">'+av(o.x.u,44)+'<div class="rmain"><b>'+esc(o.x.name)+'</b><span>'+o.l.length+' titipan</span></div><div class="rr num">'+rp(sumAmt(o.l))+'<button class="btn sm" data-act="reimb-ask" data-v="'+o.x.u+'">Sudah diganti</button></div></div>').join('')+'</div></section>';
}
function titipPeg(){
  const u=S.uid,per=periodByKey(S.ek),list=expIn(per,u).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:b.id-a.id),ow=sumAmt(owedOf(u));
  return topbar('','Titipan belanja')+periodNav(S.ek,'ek')+'<div class="ro">'+ic('eye',20)+'<span>Dicatat oleh '+esc(AN())+', hanya untuk dilihat.</span></div>'+
  '<div class="cols"><section class="sec" style="padding-top:16px"><div class="group pad"><div class="muted" style="font-size:14px">Total titipan periode ini</div><div class="big num">'+rp(sumAmt(list))+'</div>'+(ow?'<div class="owed"><span>Belum diganti '+esc(AN())+', semua periode</span><b class="num">'+rp(ow)+'</b></div>':'')+'</div></section>'+
  '<section class="sec"><div class="sech"><h2>Daftar titipan</h2></div>'+(list.length?'<div class="group">'+list.map(x=>expRow(x,true)).join('')+'</div>':'<div class="group pad muted">Belum ada titipan di periode ini.</div>')+'</section></div>';
}

function homePeg(){
  const u=S.uid,rec=A(u)[S.today],per=periodOf(S.today),c=calcPeriod(u,per,S.today);
  return topbar(greeting(),esc(me().name),'<span class="av" style="--emp:'+me().c+';--sz:46px">'+esc(me().name[0])+'</span>')+
  '<div class="cols"><div><section class="panel" aria-label="Hari ini">'+ORN+'<h2>Hari ini, '+fdm(S.today)+'</h2><div class="prow"><div class="main" style="flex:1"><b class="num" style="font-size:26px">'+(rec&&rec.in?(rec.out?rec.in+' – '+rec.out:'Masuk '+rec.in):'Belum dicatat')+'</b><span>'+(rec&&rec.in?(rec.out?'Sudah pulang':'Belum pulang'):esc(AN())+' akan mencatat saat kamu tiba')+'</span></div></div><div class="prow"><div style="flex:1"><span style="font-size:14px;color:rgba(255,255,255,.74)">Gaji sementara periode ini</span><b class="num" style="display:block;font:800 26px/1.2 var(--f)">'+rp(c.total)+'</b><span style="font-size:14px;color:rgba(255,255,255,.74)">'+hadirTxt(c.days,c.lembur)+', gajian '+per.payLabel+'</span></div></div></section>'+
  '<div class="ro">'+ic('eye',20)+'<span>Halaman ini hanya untuk dilihat. Absensi dan gaji dicatat oleh '+esc(AN())+'.</span></div></div>'+
  '<section class="sec"><div class="sech"><h2>Minggu ini</h2><button class="lnk" data-act="go-recap">Lihat rekap</button></div>'+strip(monday(S.today),u,'sd-go')+legend(u)+'</section></div>'+
  '<div class="sec"><button class="btn ghost block" data-act="logout">'+ic('out',20)+'Keluar</button></div>';
}

function recapView(){
  const adm=isAdmin(),e=adm?S.fe:S.uid;let body;
  if(S.rm==='week'){
    body='<div class="cols"><div class="col">'+weekNav()+strip(S.ws,e,'sd')+legend(e)+'</div><div>'+dayList(S.sd,e,adm)+rangeRows(S.ws,addD(S.ws,6),e)+'</div></div>';
  }else{
    const per=periodByKey(S.pk);let sd=S.sd;if(sd<per.start||sd>per.end)sd=per.end<S.today?per.end:(per.start>S.today?per.start:S.today);
    let cells=['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(x=>'<div class="hd">'+x+'</div>').join('');
    for(let d=monday(per.start);d<=addD(monday(per.end),6);d=addD(d,1)){
      const out=d<per.start||d>per.end;
      cells+='<button class="dc'+(out?' dim':'')+(d===S.today?' today':'')+(d===sd?' sel':'')+'" data-act="sd" data-v="'+d+'" aria-label="'+fdm(d)+'"'+(out?' tabindex="-1" aria-hidden="true"':'')+'><span class="d num">'+(+d.slice(8))+'</span>'+(out?'<span class="dots"></span>':dotsFor(d,e))+'</button>';}
    body='<div class="cols"><div class="col">'+periodNav(S.pk,'pk')+'<div class="cal7">'+cells+'</div>'+legend(e)+'</div><div>'+dayList(sd,e,adm)+rangeRows(per.start,per.end,e)+'</div></div>';
  }
  return topbar('',(adm?'Absensi':'Rekap absensi'))+'<div class="seg" role="group" aria-label="Tampilan"><button data-act="rm" data-v="week" aria-pressed="'+(S.rm==='week')+'">Mingguan</button><button data-act="rm" data-v="month" aria-pressed="'+(S.rm==='month')+'">Bulanan</button></div>'+(adm?'<div style="height:12px"></div>'+empChips():'')+'<div style="height:14px"></div>'+body;
}

function periodsChart(){
  const keys=[3,2,1,0].map(n=>monthShift(S.ek,-n));
  const data=keys.map(k=>{const per=periodByKey(k);let g=0,est=false;emps().forEach(e=>{const s=salaryFor(e.u,per);g+=s.amt;if(!s.paid&&s.amt>0)est=true;});return {k:k,per:per,g:g,t:sumAmt(expIn(per,'all')),est:est};});
  const max=Math.max(1,...data.map(d=>d.g+d.t)),W=320,H=186,bw=52,gap=(W-4*bw)/5,base=146,top=28,sc=(base-top)/max;
  const rt=(x,y,w,h)=>{const r=Math.min(5,h);return '<path d="M'+x+' '+(y+h)+'V'+(y+r)+'Q'+x+' '+y+' '+(x+r)+' '+y+'H'+(x+w-r)+'Q'+(x+w)+' '+y+' '+(x+w)+' '+(y+r)+'V'+(y+h)+'Z"';};
  let s='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Pengeluaran empat periode terakhir: '+data.map(d=>MS[+d.per.end.slice(5,7)-1]+' '+jt(d.g+d.t)).join(', ')+'">';
  s+='<line x1="8" x2="'+(W-8)+'" y1="'+base+'" y2="'+base+'" stroke="var(--line)" stroke-width="1.5"/>';
  data.forEach((d,i)=>{
    const x=gap+i*(bw+gap),hg=d.g*sc,ht=d.t*sc,sel=d.k===S.ek,fill=sel?1:.5;
    s+='<g data-act="ek-set" data-v="'+d.k+'" style="cursor:pointer"><title>'+MS[+d.per.end.slice(5,7)-1]+': gaji '+rp(d.g)+', titipan '+rp(d.t)+'</title><rect x="'+(x-gap/2)+'" y="0" width="'+(bw+gap)+'" height="'+H+'" fill="transparent"/>';
    s+='<g opacity="'+fill+'">';
    if(hg>0){s+=(ht>0?'<rect x="'+x+'" y="'+(base-hg)+'" width="'+bw+'" height="'+hg+'" fill="var(--c1)"/>':rt(x,base-hg,bw,hg)+' fill="var(--c1)"/>');}
    if(ht>0)s+=rt(x,base-hg-ht-2,bw,ht)+' fill="var(--c2)"/>';
    s+='</g>';
    const topY=base-hg-(ht>0?ht+2:0);
    s+='<text x="'+(x+bw/2)+'" y="'+(topY-7)+'" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink)">'+jt(d.g+d.t)+'</text>';
    s+='<text x="'+(x+bw/2)+'" y="'+(base+19)+'" text-anchor="middle" font-size="12.5" font-weight="'+(sel?700:500)+'" fill="var(--ink2)">'+MS[+d.per.end.slice(5,7)-1]+'</text>';
    if(d.est)s+='<text x="'+(x+bw/2)+'" y="'+(base+35)+'" text-anchor="middle" font-size="11.5" fill="var(--ink2)">estimasi</text>';
    s+='</g>';
  });
  return s+'</svg>';
}
function moneyView(){
  const per=periodByKey(S.ek),e=S.fe;let body='';
  const seg='<div class="seg" role="group" aria-label="Bagian keuangan"><button data-act="ms" data-v="ring" aria-pressed="'+(S.ms==='ring')+'">Ringkasan</button><button data-act="ms" data-v="gaji" aria-pressed="'+(S.ms==='gaji')+'">Gaji</button><button data-act="ms" data-v="titip" aria-pressed="'+(S.ms==='titip')+'">Titipan</button></div>';
  if(S.ms==='ring'){
    let gaji=0,est=false;const cards=emps().map(x=>{const s=salaryFor(x.u,per),t=sumAmt(expIn(per,x.u));gaji+=s.amt;if(!s.paid&&s.amt>0)est=true;return {u:x.u,name:x.name,g:s.amt,t:t,paid:s.paid||s.amt===0};});
    const titip=sumAmt(expIn(per,'all')),tot=gaji+titip,mxe=Math.max(1,...cards.map(c=>c.g+c.t));
    body='<div class="cols"><div><section class="sec" style="padding-top:18px"><div class="group pad"><div class="muted" style="font-size:14px">Total pengeluaran periode ini</div><div class="big num">'+rp(tot)+'</div><div class="leg2"><div><span><i class="sw g"></i>Gaji'+(est?' (estimasi)':'')+'</span><b class="num">'+rp(gaji)+'</b></div><div><span><i class="sw t"></i>Titipan belanja</span><b class="num">'+rp(titip)+'</b></div></div></div></section>'+
    '<section class="sec"><div class="sech"><h2>Per pegawai</h2></div><div class="group">'+cards.map(c=>'<button class="erow" data-act="fe-go" data-v="'+c.u+'"><div class="l1">'+av(c.u,40)+'<b>'+esc(c.name)+'</b><b class="num">'+rp(c.g+c.t)+'</b></div><div class="sbar" role="img" aria-label="'+esc(c.name)+': gaji '+rp(c.g)+', titipan '+rp(c.t)+'"><i class="g" style="width:'+(c.g/mxe*100)+'%"></i><i class="t" style="width:'+(c.t/mxe*100)+'%"></i></div><div class="l2"><span>Gaji'+(c.paid?'':' (estimasi)')+' '+rp(c.g)+'</span><span>Titipan '+rp(c.t)+'</span></div></button>').join('')+'</div></section></div>'+
    '<section class="sec"><div class="sech"><h2>Empat periode terakhir</h2></div><div class="group pad">'+periodsChart()+'<div class="leg" style="padding:8px 0 0"><span><i class="sw g"></i>Gaji</span><span><i class="sw t"></i>Titipan belanja</span><span>Ketuk batang untuk pindah periode</span></div></div></section></div>';
  }else if(S.ms==='gaji'){
    body='<div style="height:12px"></div>'+empChips()+'<div style="height:6px"></div>'+(e==='all'?payAll(per):payOne(e,per));
  }else{
    const list=expIn(per,e).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:b.id-a.id),titip=sumAmt(list);
    body='<div style="height:12px"></div>'+empChips()+'<div class="cols"><div><section class="sec" style="padding-top:18px"><div class="group pad"><div class="muted" style="font-size:14px">Titipan belanja'+(e==='all'?'':' '+esc(nm(e)))+'</div><div class="big num">'+rp(titip)+'</div></div></section>'+owedBox(e)+'</div><section class="sec"><div class="sech"><h2>Daftar titipan</h2><button class="lnk" data-act="exp-open" data-v="new">Catat titipan</button></div>'+(list.length?'<div class="group">'+list.map(x=>expRow(x)).join('')+'</div>':'<div class="group pad muted">Belum ada titipan belanja di periode ini. Ketuk "Catat titipan" untuk menambah.</div>')+'</section></div>';
  }
  return topbar('','Keuangan')+periodNav(S.ek,'ek')+'<div style="height:14px"></div>'+seg+body;
}
function payAll(per){
  let tot=0;const rows=emps().map(x=>{const c=calcPeriod(x.u,per,S.today),paid=S.pays.find(p=>p.u===x.u&&p.key===per.key),sal=salaryFor(x.u,per);tot+=sal.amt;
    return '<button class="row" data-act="fe-go" data-v="'+x.u+'">'+av(x.u,44)+'<div class="rmain"><b>'+esc(x.name)+'</b><span>'+hadirShort(c.days,c.lembur)+', tarif '+rp(rateOn(x.u,per.end<S.today?per.end:S.today))+'</span></div><div class="rr num">'+rp(sal.amt)+(paid?tag('ok','Dibayar'):tag('mute','Belum dibayar'))+'</div></button>';}).join('');
  const hist=S.pays.slice().sort((a,b)=>a.key===b.key?(a.u<b.u?-1:1):(b.key<a.key?-1:1));
  return '<div class="cols"><section class="sec" style="padding-top:18px"><div class="sech"><h2>Gaji periode ini</h2></div><div class="group">'+rows+'<div class="kv"><span>Total</span><b class="num">'+rp(tot)+'</b></div></div></section>'+
  '<section class="sec"><div class="sech"><h2>Riwayat gajian</h2></div>'+histList(hist,true)+'</section></div>';
}
function histList(items,showName){
  if(!items.length)return '<div class="group pad muted">Belum ada riwayat gaji.</div>';
  return '<div class="group">'+items.map(p=>{const diff=p.actual-p.simulated;return '<button class="row" data-act="slip" data-v="'+p.id+'">'+(showName?av(p.u,44):'<span class="ico">'+ic('file',22)+'</span>')+'<div class="rmain"><b>Gajian '+fshort(p.end)+' '+p.end.slice(0,4)+'</b><span>'+(showName?esc(nm(p.u))+', ':'')+hadirShort(p.days,p.lembur)+'</span></div><div class="rr num">'+rp(p.actual)+(diff===0?tag('ok','Sesuai'):tag(diff>0?'ok':'warn',(diff>0?'+':'')+rp(diff)))+'</div></button>';}).join('')+'</div>';
}
function breakdown(u,per,c){
  const g=Object.keys(c.groups).sort().map(k=>{const we=k[0]==='L',rate=+k.slice(1);return '<div class="kv"><span>'+(we?'Lembur akhir pekan ':'Hari kerja ')+c.groups[k]+' × '+rp(rate)+'</span><b class="num">'+rp(rate*c.groups[k])+'</b></div>';}).join('')||'<div class="kv"><span>Belum ada hari hadir</span><b>'+rp(0)+'</b></div>';
  return '<div class="group">'+g+'<div class="kv"><span>Total simulasi</span><b class="num">'+rp(c.total)+'</b></div></div>';
}
function payOne(u,per){
  const c=calcPeriod(u,per,S.today),paid=S.pays.find(p=>p.u===u&&p.key===per.key);
  const hist=S.pays.filter(p=>p.u===u).sort((a,b)=>b.key<a.key?-1:1);
  return '<div class="cols"><div><section class="sec" style="padding-top:18px"><div class="group pad"><div class="top" style="padding:0;align-items:flex-start"><div><div class="muted" style="font-size:14px">Simulasi gaji '+esc(nm(u))+'</div><div class="big num">'+rp(c.total)+'</div></div>'+av(u,48)+'</div><div class="muted" style="font-size:14px;margin-top:6px">'+hadirTxt(c.days,c.lembur)+', '+c.absent+' hari kerja tidak masuk. Jika masuk semua hari kerja sampai '+fshort(per.end)+': '+rp(projection(u,per,c))+'.</div></div></section>'+
  '<section class="sec"><div class="sech"><h2>Rincian</h2></div>'+breakdown(u,per,c)+'</section>'+
  '<section class="sec"><button class="btn block" data-act="pay-open" data-v="'+u+'">'+(paid?'Ubah catatan pembayaran':'Catat gaji dibayarkan')+'</button>'+(paid?'<div class="muted" style="font-size:14px;margin-top:8px;text-align:center">Tercatat '+rp(paid.actual)+' pada '+fd(paid.paidOn)+(paid.proof?', dengan foto bukti':', belum ada foto bukti')+'</div><button class="btn ghost block" style="margin-top:10px" data-act="pay-del" data-v="'+paid.id+'">'+ic('trash',20)+'Hapus catatan pembayaran</button>':'')+'</section></div>'+
  '<section class="sec"><div class="sech"><h2>Riwayat gajian '+esc(nm(u))+'</h2></div>'+histList(hist,false)+'</section></div>';
}
function payPeg(){
  const u=S.uid,per=periodOf(S.today),c=calcPeriod(u,per,S.today);
  const hist=S.pays.filter(p=>p.u===u).sort((a,b)=>b.key<a.key?-1:1);
  return topbar('','Gaji')+'<div class="cols"><div><section class="sec" style="padding-top:6px"><div class="group pad"><div class="muted" style="font-size:14px">Gaji sementara, periode '+per.label+'</div><div class="big num">'+rp(c.total)+'</div><div class="muted" style="font-size:14px;margin-top:6px">Hitungan dari absensi. Jumlah yang dibayarkan dicatat '+esc(AN())+' saat gajian '+per.payLabel+'.</div></div></section>'+
  '<section class="sec"><div class="sech"><h2>Rincian</h2></div>'+breakdown(u,per,c)+'</section></div><section class="sec"><div class="sech"><h2>Riwayat gajian</h2></div>'+histList(hist,false)+'</section></div>';
}
function strukModel(p){
  const head=[['sep'],['kv','Nama',nm(p.u)],['kv','Periode',fshort(p.start)+' – '+fshort(p.end)+' '+p.end.slice(0,4)]];
  const who=nm(p.u).replace(/[^A-Za-z0-9]+/g,'-');
  if(S.rp==='slip'){
    const diff=p.actual-p.simulated;
    return {title:BRAND.appName.toUpperCase(),sub:'Slip gaji',file:'Slip-gaji-'+who+'-'+p.key,rows:head.concat(
      [['sep'],['kv','Hari kerja',(p.days-p.lembur)+' hari'],['kv','Lembur akhir pekan',p.lembur+' hari'],['kv','Total hadir',p.days+' hari'],['kv','Sesuai absensi',rp(p.simulated)],['kv','Bonus / potongan',diff===0?'-':(diff>0?'+':'')+rp(diff)]],
      p.note?[['note','Keterangan: '+p.note]]:[],
      [['sep'],['kv','DIBAYARKAN',rp(p.actual),'b'],['kv','Tanggal bayar',fd(p.paidOn)],['sep'],['sig',AN(),nm(p.u)],['ty','Terima kasih, '+nm(p.u)+'.']])};
  }
  const rows=[];let mins=0;const a=A(p.u),since=(uget(p.u)||{}).since||'';
  for(let d=p.start;d<=p.end;d=addD(d,1)){const r=a[d];
    if(!r||!r.in){if(!isWE(d)&&d<S.today&&(!since||d>=since))rows.push(['kv',fd(d),'tidak masuk','warn']);continue;}
    mins+=r.out?tm(r.out)-tm(r.in):0;rows.push(['kv',fd(d)+(isWE(d)?' L':''),r.in+'  '+(r.out||'--:--')]);}
  return {title:BRAND.appName.toUpperCase(),sub:'Rekap absensi',file:'Rekap-absensi-'+who+'-'+p.key,rows:head.concat([['sep'],['hint','Tanggal, masuk, pulang. L = lembur']],rows,[['sep'],['kv','Hari hadir',p.days+' hari'],['kv','Total jam',dur(mins),'b'],['ty','Terima kasih, '+nm(p.u)+'.']])};
}
function strukHtml(m){
  return '<div class="struk"><div class="st"><b>'+esc(m.title)+'</b><span>'+esc(m.sub)+'</span></div>'+m.rows.map(r=>{
    if(r[0]==='sep')return '<div class="sd"></div>';
    if(r[0]==='kv')return '<div class="sl'+(r[3]?' '+r[3]:'')+'"><span>'+esc(r[1])+'</span><i></i><span>'+esc(r[2])+'</span></div>';
    if(r[0]==='note'||r[0]==='hint')return '<div class="sub">'+esc(r[1])+'</div>';
    if(r[0]==='sig')return '<div class="sg"><div><i></i>Dibayar oleh<br><b>'+esc(r[1])+'</b></div><div><i></i>Diterima oleh<br><b>'+esc(r[2])+'</b></div></div>';
    if(r[0]==='ty')return '<div class="ty">'+esc(r[1])+'</div>';
    return '';}).join('')+'</div>';
}
/* gambar JPG dari model struk yang sama, supaya jelas saat dikirim lewat WhatsApp */
async function drawStruk(m){
  const fam='"IBM Plex Mono",ui-monospace,Menlo,Consolas,monospace';
  try{await document.fonts.load('400 22px "IBM Plex Mono"');await document.fonts.load('600 22px "IBM Plex Mono"');}catch(e){}
  const W=720,PAD=24,IN=36,LH=34,TOOTH=28,H0={sep:30,kv:LH,note:30,hint:30,sig:150,ty:60};
  const mc=document.createElement('canvas').getContext('2d');mc.font='400 20px '+fam;
  const maxW=W-2*PAD-2*IN,rows=[];
  m.rows.forEach(r=>{
    if(r[0]!=='note'&&r[0]!=='hint'){rows.push(r);return;}
    let line='';String(r[1]).split(/\s+/).forEach(w=>{const t=line?line+' '+w:w;if(line&&mc.measureText(t).width>maxW){rows.push([r[0],line]);line=w;}else line=t;});
    if(line)rows.push([r[0],line]);
  });
  const rowsH=rows.reduce((a,r)=>a+(H0[r[0]]||0),0);
  const H=PAD*2+IN+118+rowsH+IN+TOOTH/2;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const x=cv.getContext('2d');
  x.fillStyle='#EDEEF4';x.fillRect(0,0,W,H);
  const L=PAD,R=W-PAD,T=PAD,B=H-PAD-TOOTH/2;
  x.beginPath();x.moveTo(L,T);x.lineTo(R,T);x.lineTo(R,B);
  for(let px=R;px>L+1;px-=TOOTH){x.lineTo(px-TOOTH/2,B+TOOTH/2);x.lineTo(Math.max(px-TOOTH,L),B);}
  x.closePath();x.fillStyle='#FDFDFB';x.fill();
  const lx=L+IN,rx=R-IN;let y=T+IN+14;
  x.textAlign='center';x.fillStyle='#1c1c1c';x.font='600 28px '+fam;
  if('letterSpacing' in x)x.letterSpacing='4px';
  x.fillText(m.title,W/2,y);
  if('letterSpacing' in x)x.letterSpacing='0px';
  y+=38;x.font='400 22px '+fam;x.fillStyle='#5d5d5d';x.fillText(m.sub,W/2,y);y+=26;
  rows.forEach(r=>{
    const t=r[0];
    if(t==='sep'){y+=8;x.strokeStyle='#a3a3a3';x.lineWidth=2;x.setLineDash([10,7]);x.beginPath();x.moveTo(lx,y);x.lineTo(rx,y);x.stroke();x.setLineDash([]);y+=22;}
    else if(t==='kv'){
      y+=LH-8;const b=r[3]==='b';
      x.font=(b?'600 24px ':'400 22px ')+fam;x.fillStyle=r[3]==='warn'?'#9a2a22':'#1c1c1c';
      x.textAlign='left';x.fillText(r[1],lx,y);const w1=x.measureText(r[1]).width;
      x.textAlign='right';x.fillText(r[2],rx,y);const w2=x.measureText(r[2]).width;
      const a=lx+w1+12,e=rx-w2-12;
      if(e>a){x.strokeStyle='#a8a8a8';x.lineWidth=2;x.setLineDash([2,6]);x.beginPath();x.moveTo(a,y-6);x.lineTo(e,y-6);x.stroke();x.setLineDash([]);}
      y+=8;
    }
    else if(t==='note'||t==='hint'){y+=22;x.textAlign='left';x.font='400 20px '+fam;x.fillStyle='#5d5d5d';x.fillText(r[1],lx,y);y+=8;}
    else if(t==='sig'){
      const cx1=lx+(rx-lx)*0.25,cx2=lx+(rx-lx)*0.75;y+=70;
      x.strokeStyle='#555';x.lineWidth=2;x.beginPath();x.moveTo(lx,y);x.lineTo(cx1*2-lx-12,y);x.moveTo(cx2*2-rx+12,y);x.lineTo(rx,y);x.stroke();
      x.textAlign='center';x.fillStyle='#5d5d5d';x.font='400 20px '+fam;x.fillText('Dibayar oleh',cx1,y+28);x.fillText('Diterima oleh',cx2,y+28);
      x.fillStyle='#1c1c1c';x.font='600 22px '+fam;x.fillText(r[1],cx1,y+56);x.fillText(r[2],cx2,y+56);y+=80;
    }
    else if(t==='ty'){y+=44;x.textAlign='center';x.font='400 20px '+fam;x.fillStyle='#5d5d5d';x.fillText(r[1],W/2,y);y+=16;}
  });
  return cv;
}
async function shareJpg(share){
  const p=S.pays.find(x=>x.id===+S.subArg);if(!p)return;
  const m=strukModel(p),cv=await drawStruk(m);
  const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',0.92));
  if(!blob){toast('Gagal membuat gambar. Coba lagi.');return;}
  const name=m.file+'.jpg',file=new File([blob],name,{type:'image/jpeg'});
  if(share&&navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:m.sub+' '+nm(p.u)});return;}catch(e){if(e&&e.name==='AbortError')return;}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  toast(share?'Gambar tersimpan. Kirim lewat WhatsApp dari galeri atau unduhan.':'Gambar JPG tersimpan.');
}
function savePdf(){
  const p=S.pays.find(x=>x.id===+S.subArg);if(!p)return;
  const old=document.title;document.title=strukModel(p).file;window.print();setTimeout(()=>{document.title=old;},800);
}
function slipView(){
  const p=S.pays.find(x=>x.id===+S.subArg);if(!p)return '';
  const adm=isAdmin();
  return '<div class="narrow"><button class="back" data-act="back">'+ic('left',20)+'Kembali</button><div class="top" style="padding-top:0"><div class="hi"><small>'+esc(nm(p.u))+'</small><b>Gajian '+fshort(p.end)+' '+p.end.slice(0,4)+'</b></div></div>'+
  '<div class="seg" role="group" aria-label="Jenis laporan"><button data-act="rp" data-v="slip" aria-pressed="'+(S.rp==='slip')+'">Slip gaji</button><button data-act="rp" data-v="rekap" aria-pressed="'+(S.rp==='rekap')+'">Rekap absensi</button></div><div style="height:16px"></div>'+strukHtml(strukModel(p))+slipProof(p,adm)+
  (adm?'<div class="sec" style="display:flex;flex-direction:column;gap:10px"><button class="btn block" data-act="share-jpg">'+ic('share',20)+'Bagikan ke WhatsApp</button><div class="grid2"><button class="btn soft" data-act="save-pdf">'+ic('file',20)+'Simpan PDF</button><button class="btn soft" data-act="save-jpg">'+ic('file',20)+'Simpan JPG</button></div><button class="btn ghost block" data-act="pay-del" data-v="'+p.id+'">'+ic('trash',20)+'Hapus catatan gaji ini</button></div>':'')+'</div>';
}

function slipProof(p,adm){
  if(p.proof)return '<section class="sec proof-sec"><div class="sech"><h2>Bukti pembayaran</h2></div><div class="proof"><a href="'+proofUrl(p)+'" target="_blank" rel="noopener"><img src="'+proofUrl(p)+'" alt="Foto bukti pembayaran gaji '+esc(nm(p.u))+'"></a>'+
    (adm?'<div class="grid2"><button class="btn soft sm" data-act="sf-swap">'+ic('img',18)+'Ganti foto</button><button class="btn soft sm" data-act="sf-del" data-v="'+p.id+'">'+ic('trash',18)+'Hapus foto</button></div><div class="pf-alt" hidden>'+pickBtns('sfCam','sfGal')+'</div>':'<span class="muted" style="font-size:14px">Ketuk foto untuk memperbesar.</span>')+'</div></section>';
  return adm?'<section class="sec proof-sec"><div class="sech"><h2>Bukti pembayaran</h2></div><div class="group pad" style="display:flex;flex-direction:column;gap:12px"><span class="muted" style="font-size:14px">Belum ada foto bukti. Tambahkan foto bukti transfer atau tanda terima.</span>'+pickBtns('sfCam','sfGal')+'</div></section>':'';
}
function notesView(){
  const adm=isAdmin(),cats=['Semua','Tutorial','Resep','Pengingat'];
  return (adm?'<button class="back" data-act="back">'+ic('left',20)+'Kembali</button>':'')+topbar('','Catatan',adm?'<button class="btn sm" data-act="note-edit" data-v="new">'+ic('plus',18,2.2)+'Baru</button>':'')+
  (adm?'':'<div class="ro" style="margin:0 20px 12px">'+ic('eye',20)+'<span>Catatan dari '+esc(AN())+', hanya untuk dibaca.</span></div>')+
  '<div style="padding:0 20px 12px" class="fld"><label class="sr" for="q" style="position:absolute;left:-9999px">Cari catatan</label><input id="q" type="search" placeholder="Cari judul atau isi catatan" value="'+esc(S.q)+'"></div>'+
  '<div class="chips" role="group" aria-label="Kategori">'+cats.map(c=>'<button class="chip" data-act="cat" data-v="'+c+'" aria-pressed="'+(S.cat===c)+'">'+c+'</button>').join('')+'</div><section class="sec" style="padding-top:16px" id="noteList">'+noteList()+'</section>';
}
function noteList(){
  const q=S.q.trim().toLowerCase();
  const l=S.notes.filter(n=>(S.cat==='Semua'||n.cat===S.cat)&&(!q||(n.title+' '+n.body).toLowerCase().indexOf(q)>=0));
  if(!l.length)return '<div class="group pad muted">Tidak ada catatan yang cocok.</div>';
  return '<div class="group">'+l.map(n=>'<button class="row" data-act="note-open" data-v="'+n.id+'"><span class="ico '+(n.cat==='Resep'?'resep':n.cat==='Pengingat'?'pengingat':'')+'">'+ic(n.cat==='Resep'?'pot':n.cat==='Pengingat'?'bell':'list',22)+'</span><div class="rmain"><b>'+esc(n.title)+'</b><span>'+esc(n.body.replace(/\n+/g,' '))+'</span></div></button>').join('')+'</div>';
}

function moreView(){
  const it=(a,i,t,s)=>'<button class="row" data-act="sub" data-v="'+a+'"><span class="ico">'+ic(i,22)+'</span><div class="rmain"><b>'+t+'</b><span>'+s+'</span></div><span class="muted">'+ic('chev',18)+'</span></button>';
  return topbar('','Lainnya')+'<section class="sec" style="padding-top:6px"><div class="group"><div class="row static">'+av(S.uid,48)+'<div class="rmain"><b>'+esc(me().name)+'</b><span>Admin, @'+esc(me().u)+'</span></div></div></div></section><section class="sec"><div class="group">'+it('notes','book','Catatan','Tutorial, resep, dan pengingat')+it('staff','users','Pegawai','Tambah pegawai dan atur tarif harian')+it('settings','gear','Pengaturan','Siklus gajian dan tarif lembur')+'<button class="row" data-act="pw-open" data-v="'+esc(S.uid)+'"><span class="ico">'+ic('lock',22)+'</span><div class="rmain"><b>Kata sandi saya</b><span>Ganti kata sandi akun ini</span></div><span class="muted">'+ic('chev',18)+'</span></button></div></section><div class="sec"><button class="btn ghost block" data-act="logout">'+ic('out',20)+'Keluar</button></div>';
}
function staffView(){
  return '<button class="back" data-act="back">'+ic('left',20)+'Kembali</button>'+topbar('','Pegawai','<button class="btn sm" data-act="staff-add">'+ic('plus',18,2.2)+'Tambah</button>')+
  '<section class="sec" style="padding-top:6px"><div class="group">'+emps().map(e=>'<button class="row" data-act="staff-open" data-v="'+e.u+'">'+av(e.u,48)+'<div class="rmain"><b>'+esc(e.name)+'</b><span>@'+esc(e.u)+'</span></div><div class="rr num">'+rp(rateOn(e.u,S.today))+'<span class="muted" style="font-weight:500;font-size:13px">per hari</span></div></button>').join('')+'</div><div class="muted" style="font-size:14px;margin-top:10px">Absensi dan gaji dicatat terpisah untuk tiap pegawai. Tarif baru tidak mengubah hari yang sudah lewat.</div></section>';
}
function settingsView(){
  return '<button class="back" data-act="back">'+ic('left',20)+'Kembali</button>'+topbar('','Pengaturan')+
  '<section class="sec" style="padding-top:6px"><div class="group pad" style="display:flex;flex-direction:column;gap:18px"><div class="fld"><label for="pdy">Tanggal gajian tiap bulan</label><select id="pdy" data-cfg="payDay">'+Array.from({length:28},(_,i)=>'<option value="'+(i+1)+'"'+(S.cfg.payDay===i+1?' selected':'')+'>'+(i+1)+'</option>').join('')+'</select><span class="hint">Hitungan gaji mulai tanggal '+(S.cfg.payDay+1)+' bulan lalu sampai tanggal '+S.cfg.payDay+' bulan ini. Berlaku untuk semua pegawai.</span></div>'+
  '<div class="fld"><label for="wm">Tarif jika masuk Sabtu atau Minggu</label><select id="wm" data-cfg="weekendMult"><option value="1"'+(S.cfg.weekendMult===1?' selected':'')+'>Sama dengan tarif harian</option><option value="1.5"'+(S.cfg.weekendMult===1.5?' selected':'')+'>1,5 × tarif harian</option><option value="2"'+(S.cfg.weekendMult===2?' selected':'')+'>2 × tarif harian</option><option value="0"'+(S.cfg.weekendMult===0?' selected':'')+'>Tidak dibayar</option></select></div></div></section>'+
  '<section class="sec"><div class="sech"><h2>Tampilan aplikasi</h2></div><div class="group pad" style="display:flex;flex-direction:column;gap:18px"><div class="fld"><label for="ban">Nama aplikasi</label><input id="ban" maxlength="40" value="'+esc(BRAND.appName)+'"><span class="hint">Tampil di halaman login, menu samping, dan judul slip gaji.</span></div>'+
  '<div class="fld"><label for="btg">Teks di halaman login</label><textarea id="btg" maxlength="160" style="min-height:88px">'+esc(BRAND.tagline)+'</textarea></div><div id="berr" class="err" role="alert"></div><button class="btn" data-act="brand-save">Simpan tampilan</button></div></section>'+
  '<section class="sec"><div class="group"><button class="row" data-act="export"><span class="ico">'+ic('file',22)+'</span><div class="rmain"><b>Unduh cadangan data</b><span>Absensi, gaji, titipan, dan catatan (file JSON)</span></div></button></div></section>';
}

/* ---------- sheets ---------- */
function openSheet(html,full){
  $('#sheetWrap').innerHTML='<button class="backdrop" data-act="sheet-close" aria-label="Tutup"></button><div class="sheet'+(full?' full':'')+'" role="dialog" aria-modal="true"><div class="grab"></div>'+html+'</div>';
}
function closeSheet(){$('#sheetWrap').innerHTML='';}
const empSelect=(id,val)=>'<div class="fld"><label for="'+id+'">Pegawai</label><select id="'+id+'">'+emps().map(e=>'<option value="'+e.u+'"'+(e.u===val?' selected':'')+'>'+esc(e.name)+'</option>').join('')+'</select></div>';
function fabSheet(){
  const it=(a,i,t,s)=>'<button class="row" data-act="'+a+'"><span class="ico">'+ic(i,22)+'</span><div class="rmain"><b>'+t+'</b><span>'+s+'</span></div><span class="muted">'+ic('chev',18)+'</span></button>';
  openSheet('<h2>Catat apa hari ini?</h2><div class="group">'+it('fab-absen','cal','Absensi','Jam masuk atau pulang pegawai')+it('fab-titip','bag','Titipan belanja','Barang yang dibelikan pegawai')+it('fab-gaji','wallet','Gaji dibayarkan','Catat jumlah yang sudah dibayar')+'</div>');
}
function daySheet(u,d){
  const r=A(u)[d],s=dayStatus(u,d),adm=isAdmin(),we=isWE(d);
  openSheet('<div class="top" style="padding:0;align-items:flex-start"><div class="hi"><small>'+esc(nm(u))+'</small><b style="font-size:22px">'+fdm(d)+'</b></div>'+av(u,48)+'</div>'+
  '<div class="group"><div class="kv"><span>Status</span><b>'+s.t+'</b></div><div class="kv"><span>Masuk</span><b class="num">'+(r&&r.in?r.in:'-')+'</b></div><div class="kv"><span>Pulang</span><b class="num">'+(r&&r.out?r.out:'-')+'</b></div>'+(r&&r.in&&r.out?'<div class="kv"><span>Lama kerja</span><b>'+dur(tm(r.out)-tm(r.in))+'</b></div>':'')+(r&&r.in?'<div class="kv"><span>Dihitung gaji</span><b class="num">'+rp(Math.round(rateOn(u,d)*(we?S.cfg.weekendMult:1)))+'</b></div>':'')+'</div>'+
  (adm&&d<=S.today?'<button class="btn" data-act="adm-edit" data-v="'+u+'|'+d+'">'+ic('edit',20)+(r?'Ubah catatan':'Catat absensi')+'</button>'+(r?'<button class="btn ghost" data-act="adm-del" data-v="'+u+'|'+d+'">'+ic('trash',20)+'Hapus catatan hari ini</button>':''):'<button class="btn soft" data-act="sheet-close">Tutup</button>'));
}
/* Jam default catat absensi: masuk 07:00, pulang 15:00. Hari ini sebelum jam 15:00 jam pulang dibiarkan kosong (belum pulang). */
const DEF_IN='07:00',DEF_OUT='15:00';
function attDefaults(u,d){
  const r=A(u)[d];
  if(r)return {in:r.in||'',out:r.out||'',saved:true};
  return {in:DEF_IN,out:d<S.today||S.now>=tm(DEF_OUT)?DEF_OUT:'',saved:false};
}
const attHint=x=>x.saved?'Sudah tercatat untuk tanggal ini. Simpan untuk mengubah.':x.out?'Terisi otomatis: masuk 07:00, pulang 15:00. Ubah jika berbeda.':'Terisi otomatis: masuk 07:00. Jam pulang diisi saat pegawai sudah pulang.';
function fillAttForm(){
  const u=val('ae'),d=val('ad'),ai=$('#ai'),ao=$('#ao'),h=$('#adef');if(!ai||!ao||!u||!d)return;
  const x=attDefaults(u,d);ai.value=x.in;ao.value=x.out;
  if(h)h.textContent=attHint(x);
}
function admEditSheet(u,d){
  const r=attDefaults(u,d);
  openSheet('<h2>Catat absensi</h2>'+empSelect('ae',u)+'<div class="fld"><label for="ad">Tanggal</label><input id="ad" type="date" value="'+d+'"></div>'+
  '<div class="fld"><label for="ai">Jam masuk</label><div class="inl"><input id="ai" type="time" value="'+r.in+'"><button class="btn soft sm" data-act="adm-now" data-v="ai">Sekarang</button></div></div>'+
  '<div class="fld"><label for="ao">Jam pulang</label><div class="inl"><input id="ao" type="time" value="'+r.out+'"><button class="btn soft sm" data-act="adm-now" data-v="ao">Sekarang</button></div><span class="hint">Kosongkan jika belum pulang.</span><span class="hint" id="adef">'+attHint(r)+'</span></div><div id="aerr" class="err" role="alert"></div>'+
  '<div class="grid2"><button class="btn ghost" data-act="sheet-close">Batal</button><button class="btn" data-act="adm-save">Simpan</button></div>');
}
/* ---------- foto bukti pembayaran ---------- */
const proofUrl=p=>'/api/pays/'+p.id+'/proof?v='+encodeURIComponent(p.proof||'');
let PF={mode:'keep',data:''};   // isi form gaji: keep = foto lama tetap, new = foto baru, remove = hapus
async function shrinkImg(file){
  if(!file||!/^image\//.test(file.type||'image/'))throw new Error('Pilih file foto.');
  const url=URL.createObjectURL(file);
  try{
    const im=new Image();
    await new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(new Error('Foto tidak bisa dibuka. Coba foto JPG atau PNG.'));im.src=url;});
    let w=im.naturalWidth,h=im.naturalHeight;const k=Math.min(1,1600/Math.max(w,h));w=Math.round(w*k);h=Math.round(h*k);
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(im,0,0,w,h);
    let d='',q=0.82;
    do{d=cv.toDataURL('image/jpeg',q);q-=0.12;}while(d.length>1300000&&q>0.3);
    if(d.length>1300000)throw new Error('Foto terlalu besar. Coba foto lain.');
    return d;
  }finally{URL.revokeObjectURL(url);}
}
const pickBtns=(cam,gal)=>'<div class="grid2"><button class="btn soft" data-act="pick" data-v="'+cam+'">'+ic('cam',20)+'Ambil foto</button><button class="btn soft" data-act="pick" data-v="'+gal+'">'+ic('img',20)+'Dari galeri</button></div>'+
  '<input type="file" id="'+cam+'" accept="image/*" capture="environment" hidden><input type="file" id="'+gal+'" accept="image/*" hidden>';
function proofBox(paid){
  const src=PF.mode==='new'?PF.data:(PF.mode==='keep'&&paid&&paid.proof?proofUrl(paid):'');
  if(src)return '<div class="proof"><img src="'+esc(src)+'" alt="Bukti pembayaran"><div class="grid2"><button class="btn soft sm" data-act="pf-swap">'+ic('img',18)+'Ganti foto</button><button class="btn soft sm" data-act="pf-clear">'+ic('trash',18)+'Hapus foto</button></div><div class="pf-alt" hidden>'+pickBtns('pfCam','pfGal')+'</div></div>';
  return pickBtns('pfCam','pfGal');
}
function renderProofBox(){const b=$('#pfBox'),u=b&&b.dataset.u;if(!b)return;const per=periodByKey(S.ek);b.innerHTML=proofBox(S.pays.find(p=>p.u===u&&p.key===per.key));}
function paySheet(u){
  const per=periodByKey(S.ek),c=calcPeriod(u,per,S.today),paid=S.pays.find(p=>p.u===u&&p.key===per.key);
  PF={mode:'keep',data:''};
  openSheet('<h2>Gaji dibayarkan, '+esc(nm(u))+'</h2><div class="group"><div class="kv"><span>Simulasi sesuai absensi</span><b class="num" id="paSim" data-v="'+c.total+'">'+rp(c.total)+'</b></div></div>'+
  (per.end>S.today?'<div class="owed" style="margin-top:0" role="note"><span>Periode ini belum selesai (sampai '+fshort(per.end)+'). Pastikan gaji memang sudah dibayarkan.</span></div>':'')+
  '<div class="fld"><label for="pa">Jumlah dibayarkan (Rp)</label><input id="pa" class="money" inputmode="numeric" autocomplete="off" value="'+moneyVal(paid?paid.actual:c.total)+'"><span class="hint" id="pdiff">Sama dengan simulasi.</span></div>'+
  '<div class="grid2"><div class="fld"><label for="pd">Tanggal bayar</label><input id="pd" type="date" value="'+(paid?paid.paidOn:(per.end<S.today?per.end:S.today))+'"></div><div class="fld"><label for="pn">Catatan</label><input id="pn" maxlength="200" placeholder="Alasan bonus / potongan" value="'+esc(paid?paid.note:'')+'"><span class="hint">Tampil di slip gaji.</span></div></div>'+
  '<div class="fld"><label>Bukti pembayaran <span class="muted" style="font-weight:400">(opsional)</span></label><div id="pfBox" data-u="'+esc(u)+'">'+proofBox(paid)+'</div><span class="hint">Foto bukti transfer atau tanda terima. Bisa dilihat di slip gaji.</span></div><div id="paerr" class="err" role="alert"></div>'+
  '<div class="grid2"><button class="btn ghost" data-act="sheet-close">Batal</button><button class="btn" data-act="pay-save" data-v="'+u+'">Simpan</button></div>');
  updDiff();
}
function updDiff(){const a=$('#pa'),s=$('#paSim'),d=$('#pdiff');if(!a||!s||!d)return;const df=num(a.value)-(+s.dataset.v);d.textContent=df===0?'Sama dengan simulasi.':(df>0?'Lebih '+rp(df)+' dari simulasi.':'Kurang '+rp(-df)+' dari simulasi.');}
function expSheet(id){
  const x=id==='new'?{emp:S.fe!=='all'?S.fe:emps()[0].u,date:S.today,desc:'',cat:'Belanja dapur',amt:'',src:'admin',rb:false}:S.exp.find(y=>y.id===+id);if(!x)return;
  const pg=x.src==='pegawai';
  openSheet('<h2>'+(id==='new'?'Catat titipan belanja':'Ubah titipan belanja')+'</h2>'+empSelect('xe',x.emp)+
  '<div class="fld"><label for="xt">Beli apa</label><input id="xt" placeholder="Contoh: sayur dan ikan" value="'+esc(x.desc)+'"></div>'+
  '<div class="grid2"><div class="fld"><label for="xa">Jumlah (Rp)</label><input id="xa" class="money" inputmode="numeric" autocomplete="off" value="'+moneyVal(x.amt)+'"></div><div class="fld"><label for="xd">Tanggal</label><input id="xd" type="date" value="'+x.date+'"></div></div>'+
  '<div class="fld"><label for="xc">Kategori</label><select id="xc">'+['Belanja dapur','Kebutuhan rumah','Lainnya'].map(c=>'<option'+(x.cat===c?' selected':'')+'>'+c+'</option>').join('')+'</select></div>'+
  '<div class="fld"><label id="xsl">Uang untuk belanja</label><div class="seg" style="margin:0" role="group" aria-labelledby="xsl"><button data-act="xs-set" data-v="admin" aria-pressed="'+(!pg)+'">Uang '+esc(AN())+'</button><button data-act="xs-set" data-v="pegawai" aria-pressed="'+pg+'">Uang pegawai</button></div></div>'+
  '<div class="fld" id="xrWrap"'+(pg?'':' hidden')+'><label id="xrl">Status penggantian</label><div class="seg" style="margin:0" role="group" aria-labelledby="xrl"><button data-act="xr-set" data-v="0" aria-pressed="'+(!x.rb)+'">Belum diganti</button><button data-act="xr-set" data-v="1" aria-pressed="'+(!!x.rb)+'">Sudah diganti</button></div></div><div id="xerr" class="err" role="alert"></div>'+
  '<div class="grid2"><button class="btn ghost" data-act="sheet-close">Batal</button><button class="btn" data-act="exp-save" data-v="'+id+'">Simpan</button></div>'+(id==='new'?'':'<button class="btn ghost" data-act="exp-del" data-v="'+id+'">'+ic('trash',20)+'Hapus titipan ini</button>'));
}
function noteSheet(id){
  const n=S.notes.find(x=>x.id===id);if(!n)return;const adm=isAdmin();
  openSheet('<div class="top" style="padding:0;align-items:flex-start"><div class="hi"><small>'+esc(n.cat)+', diperbarui '+fd(n.at)+'</small><b style="font-size:22px">'+esc(n.title)+'</b></div></div><div class="group pad" style="white-space:pre-wrap;line-height:1.65">'+esc(n.body)+'</div>'+
  (adm?'<button class="btn" data-act="note-edit" data-v="'+id+'">'+ic('edit',20)+'Ubah catatan</button><button class="btn ghost" data-act="note-del" data-v="'+id+'">'+ic('trash',20)+'Hapus catatan</button>':'<button class="btn soft" data-act="sheet-close">Tutup</button>'),true);
}
function noteEditSheet(id){
  const n=id==='new'?{title:'',cat:'Tutorial',body:''}:S.notes.find(x=>x.id===+id);if(!n)return;
  openSheet('<h2>'+(id==='new'?'Catatan baru':'Ubah catatan')+'</h2><div class="fld"><label for="nt">Judul</label><input id="nt" value="'+esc(n.title)+'"></div><div class="fld"><label for="nc">Kategori</label><select id="nc">'+['Tutorial','Resep','Pengingat'].map(c=>'<option'+(n.cat===c?' selected':'')+'>'+c+'</option>').join('')+'</select></div><div class="fld"><label for="nb">Isi catatan</label><textarea id="nb" style="min-height:170px">'+esc(n.body)+'</textarea></div><div id="nerr" class="err" role="alert"></div><div class="grid2"><button class="btn ghost" data-act="sheet-close">Batal</button><button class="btn" data-act="note-save" data-v="'+id+'">Simpan</button></div>',true);
}
function staffAddSheet(){
  openSheet('<h2>Tambah pegawai</h2><div class="fld"><label for="sn">Nama</label><input id="sn" autocomplete="off"></div><div class="fld"><label for="su">Nama pengguna</label><input id="su" autocapitalize="none" autocomplete="off" spellcheck="false"><span class="hint">Huruf kecil dan angka, tanpa spasi.</span></div><div class="fld"><label for="sp">Kata sandi awal</label><input id="sp" type="text" autocomplete="new-password"><span class="hint">Minimal 8 karakter.</span></div><div class="grid2"><div class="fld"><label for="sr">Tarif harian (Rp)</label><input id="sr" class="money" inputmode="numeric" autocomplete="off" placeholder="mis. 75.000"></div><div class="fld"><label for="ss">Mulai dicatat</label><input id="ss" type="date" value="'+S.today+'"></div></div><div id="serr" class="err" role="alert"></div><div class="grid2"><button class="btn ghost" data-act="sheet-close">Batal</button><button class="btn" data-act="staff-save">Simpan</button></div>');
}
function staffSheet(u){
  const e=uget(u);
  openSheet('<div class="top" style="padding:0;align-items:flex-start"><div class="hi"><small>@'+esc(u)+'</small><b style="font-size:22px">'+esc(e.name)+'</b></div>'+av(u,48)+'</div><div class="group"><div class="kv"><span>Tarif saat ini</span><b class="num">'+rp(rateOn(u,S.today))+' per hari</b></div>'+e.rates.slice(1).map(x=>'<div class="kv"><span>Mulai '+fd(x.from)+'</span><b class="num">'+rp(x.rate)+'</b></div>').join('')+'</div><button class="btn" data-act="rate-open" data-v="'+u+'">Ubah tarif</button><button class="btn soft" data-act="pw-open" data-v="'+u+'">'+ic('lock',20)+'Ubah kata sandi</button>');
}
function rateSheet(u){
  openSheet('<h2>Ubah tarif, '+esc(nm(u))+'</h2><div class="group"><div class="kv"><span>Tarif saat ini</span><b class="num">'+rp(rateOn(u,S.today))+' per hari</b></div></div><div class="fld"><label for="nr">Tarif baru (Rp)</label><input id="nr" class="money" inputmode="numeric" autocomplete="off" placeholder="mis. 80.000"></div><div class="fld"><label for="nf">Berlaku mulai</label><input id="nf" type="date" value="'+addD(periodOf(S.today).end,1)+'"><span class="hint">Hari sebelum tanggal ini tetap memakai tarif lama.</span></div><div id="rerr" class="err" role="alert"></div><div class="grid2"><button class="btn ghost" data-act="sheet-close">Batal</button><button class="btn" data-act="rate-save" data-v="'+u+'">Simpan</button></div>');
}
function pwSheet(u){openSheet('<h2>Kata sandi, '+esc(nm(u))+'</h2><div class="fld"><label for="np">Kata sandi baru</label><input id="np" type="text" autocomplete="new-password"><span class="hint">Minimal 8 karakter.</span></div><div id="perr" class="err" role="alert"></div><div class="grid2"><button class="btn ghost" data-act="sheet-close">Batal</button><button class="btn" data-act="pw-save" data-v="'+esc(u)+'">Simpan</button></div>');}
function confirmSheet(msg,act,v,label,ok,sub){openSheet('<h2>'+esc(msg)+'</h2>'+(sub?'<p class="muted" style="margin:0">'+esc(sub)+'</p>':'')+'<div class="grid2"><button class="btn ghost" data-act="sheet-close">Batal</button><button class="btn'+(ok?'':' danger')+'" data-act="'+act+'" data-v="'+esc(v)+'">'+(label||'Ya, hapus')+'</button></div>');}
/* ---------- koneksi ke server ---------- */
async function api(method,path,body,opts){
  let r;
  try{r=await fetch(path,{method:method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,credentials:'same-origin'});}
  catch(e){return {ok:false,status:0,error:'Tidak bisa terhubung ke server. Periksa internet lalu coba lagi.'};}
  let j=null;try{j=await r.json();}catch(e){}
  const error=(j&&j.error)||(r.ok?'':'Terjadi kesalahan. Coba lagi.');
  if(r.status===401&&!(opts&&opts.quiet)&&path!=='/api/login'){goLogin(error);return {ok:false,status:401,error:error,handled:true};}
  return {ok:r.ok,status:r.status,data:j,error:error};
}
function goLogin(msg){const u=S.loginU;S=Object.assign(freshUI(),{loading:false,loginErr:msg||'',loginU:u});closeSheet();render();}
function applyData(d,keepUI){
  TZ=d.tz||TZ;
  const c=clock(),first=!keepUI||!S.uid;
  setBrand(d.cfg);
  S.uid=d.me.u;S.cfg=d.cfg;S.users=d.users;S.att=d.att;S.pays=d.pays;S.exp=d.exp;S.notes=d.notes;S.today=c.today;S.now=c.now;S.loading=false;
  if(first){S.tab='home';S.sub=null;S.subArg=null;S.fe='all';S.rm='week';S.ms='ring';S.ws=monday(S.today);S.sd=S.today;S.pk=periodOf(S.today).key;S.ek=S.pk;}
}
async function load(keepUI,quiet){
  const r=await api('GET','/api/bootstrap',null,{quiet:true});
  if(r.status===401){if(S.uid&&!quiet)goLogin('Sesi berakhir. Silakan masuk lagi.');else if(S.uid)goLogin('');else{S.loading=false;render();}return false;}
  if(!r.ok){if(S.uid){toast(r.error);}else{S.loading=false;S.loginErr=r.error;render();}return false;}
  applyData(r.data,keepUI);render();return true;
}
let busy=false;
async function mut(call,okMsg,opts){
  opts=opts||{};
  if(busy)return false;
  busy=true;
  try{
    const r=await call();
    if(!r.ok){
      if(!r.handled){const el=opts.errEl&&$(opts.errEl);if(el)el.textContent=r.error;else toast(r.error);}
      return false;
    }
    await load(true,true);
    if(opts.close!==false)closeSheet();
    if(okMsg)toast(okMsg);
    return true;
  }finally{busy=false;}
}

/* ---------- render ---------- */
let lastRoute='';
function render(){
  const sc=$('#screen'),nav=$('#nav'),route=[S.uid,S.tab,S.sub,S.subArg,S.rm,S.ms,S.fe,S.rp].join('|');
  const st=route===lastRoute?sc.scrollTop:0;lastRoute=route;
  if(S.loading){sc.innerHTML='<div class="hero-login" style="min-height:100%;border-radius:0;display:flex;align-items:center;justify-content:center">'+ORN+'<div class="logo">'+ic('logo',32,2)+'</div></div>';nav.style.display='none';return;}
  if(!S.uid){sc.innerHTML=loginView();nav.style.display='none';return;}
  nav.style.display='';nav.innerHTML=navView();
  let h;
  if(S.sub==='slip')h=slipView();
  else if(S.sub==='notes')h=notesView();
  else if(S.sub==='staff')h=staffView();
  else if(S.sub==='settings')h=settingsView();
  else{const adm=isAdmin();const m={home:adm?homeAdmin:homePeg,recap:recapView,pay:payPeg,titip:titipPeg,notes:notesView,money:moneyView,more:moreView};h=(m[S.tab]||m.home)();}
  const wide=!S.sub&&['home','recap','money','pay','titip'].indexOf(S.tab)>=0;
  sc.innerHTML='<div class="page'+(wide?' wide':'')+'">'+h+'</div>';sc.scrollTop=st;
}
let tt;
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3500);}
let lastHour=-1;
setInterval(()=>{
  if(!S.uid)return;
  const c=clock();S.now=c.now;
  if(c.today!==S.today){load(true,true);return;}
  const h=Math.floor(c.now/60);
  if(lastHour>=0&&h!==lastHour&&!$('#sheetWrap').firstChild&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||''))render();
  lastHour=h;
},30000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.uid&&!busy&&!$('#sheetWrap').firstChild)load(true,true);});

/* ---------- aksi ---------- */
const val=id=>{const e=document.getElementById(id);return e?e.value:'';};
async function act(a,v,t){
  switch(a){
    case 'logout':await api('POST','/api/logout',null,{quiet:true});goLogin('');break;
    case 'theme':setTheme(curTheme()==='dark'?'light':'dark');break;
    case 'brand-save':{
      const n=val('ban').trim(),t=val('btg').trim(),e=$('#berr');
      if(!n){e.textContent='Nama aplikasi wajib diisi.';break;}
      if(!t){e.textContent='Teks halaman login wajib diisi.';break;}
      await mut(()=>api('PUT','/api/brand',{appName:n,tagline:t}),'Tampilan aplikasi tersimpan',{errEl:'#berr'});break;}
    case 'tab':S.tab=v;S.sub=null;S.fe='all';render();break;
    case 'sub':S.tab='more';S.sub=v;render();break;
    case 'back':S.sub=null;render();break;
    case 'sheet-close':closeSheet();break;
    case 'fab':fabSheet();break;
    case 'fab-absen':{closeSheet();admEditSheet(emps()[0].u,S.today);break;}
    case 'fab-titip':closeSheet();expSheet('new');break;
    case 'fab-gaji':{closeSheet();S.tab='money';S.ms='gaji';S.fe='all';S.ek=periodOf(S.today).key;S.sub=null;render();break;}
    case 'go-recap':S.tab='recap';S.sub=null;S.fe='all';render();break;
    case 'go-money':S.tab='money';S.ms='ring';S.sub=null;S.ek=periodOf(S.today).key;render();break;
    case 'go-titip':S.tab='money';S.ms='titip';S.sub=null;S.fe='all';S.ek=periodOf(S.today).key;render();break;
    case 'quick-in':{S.now=clock().now;await mut(()=>api('PUT','/api/att',{u:v,date:S.today,in:hhmm(S.now),out:null}),nm(v)+' masuk '+hhmm(S.now));break;}
    case 'quick-out':{
      S.now=clock().now;const r=A(v)[S.today];
      if(!r||tm(hhmm(S.now))<=tm(r.in)){toast('Jam pulang harus setelah jam masuk ('+(r?r.in:'-')+')');break;}
      await mut(()=>api('PUT','/api/att',{u:v,date:S.today,in:r.in,out:hhmm(S.now)}),nm(v)+' pulang '+hhmm(S.now));break;}
    case 'day':{const a2=v.split('|');daySheet(a2[0],a2[1]);break;}
    case 'sd':S.sd=v;render();break;
    case 'sd-go':S.sd=v;S.ws=monday(v);S.tab='recap';S.rm='week';S.sub=null;render();break;
    case 'rm':S.rm=v;render();break;
    case 'fe':S.fe=v;render();break;
    case 'fe-go':S.fe=v;if(S.tab==='money'&&S.ms==='ring')S.ms='gaji';render();break;
    case 'wk':{const n=addD(S.ws,7*(+v));if(n<=S.today&&addD(n,6)>=minSince()){S.ws=n;S.sd=(S.today>=n&&S.today<=addD(n,6))?S.today:n;render();}break;}
    case 'pk':{const k=monthShift(S.pk,+v);if(periodByKey(k).start<=S.today&&periodByKey(k).end>=minSince()){S.pk=k;render();}break;}
    case 'ek':{const k=monthShift(S.ek,+v);if(periodByKey(k).start<=S.today&&periodByKey(k).end>=minSince()){S.ek=k;render();}break;}
    case 'ek-set':S.ek=v;render();break;
    case 'ms':S.ms=v;S.fe='all';render();break;
    case 'adm-edit':{const a2=v.split('|');closeSheet();admEditSheet(a2[0],a2[1]);break;}
    case 'adm-now':document.getElementById(v).value=hhmm(clock().now);break;
    case 'adm-save':{
      const u=val('ae'),d=val('ad'),i=val('ai'),o=val('ao'),e=$('#aerr');
      if(!d){e.textContent='Pilih tanggal.';break;}
      if(d>S.today){e.textContent='Tanggal belum terjadi. Pilih hari ini atau sebelumnya.';break;}
      if(!i){e.textContent='Jam masuk wajib diisi.';break;}
      if(o&&tm(o)<=tm(i)){e.textContent='Jam pulang harus setelah jam masuk.';break;}
      await mut(()=>api('PUT','/api/att',{u:u,date:d,in:i,out:o||null}),'Absensi '+nm(u)+', '+fd(d)+' tersimpan',{errEl:'#aerr'});break;}
    case 'adm-del':confirmSheet('Hapus catatan absensi '+fd(v.split('|')[1])+'?','adm-del-ok',v);break;
    case 'adm-del-ok':{const a2=v.split('|');await mut(()=>api('DELETE','/api/att/'+a2[0]+'/'+a2[1]),'Catatan dihapus');break;}
    case 'pay-open':paySheet(v);break;
    case 'pay-save':{
      const a2=num(val('pa'));
      if(!a2){$('#paerr').textContent='Isi jumlah gaji dibayarkan.';break;}
      const pf=PF;let warn='';
      const ok=await mut(async()=>{
        const r=await api('PUT','/api/pays',{u:v,key:S.ek,actual:a2,note:val('pn').trim(),paidOn:val('pd')});
        if(!r.ok)return r;
        let r2=null;
        if(pf.mode==='new')r2=await api('PUT','/api/pays/'+r.data.id+'/proof',{img:pf.data});
        else if(pf.mode==='remove')r2=await api('DELETE','/api/pays/'+r.data.id+'/proof');
        if(r2&&!r2.ok)warn='Gaji tercatat, tapi foto gagal disimpan: '+r2.error;
        return r;
      },'Gaji '+nm(v)+' tercatat: '+rp(a2),{errEl:'#paerr'});
      if(ok&&warn)toast(warn);
      break;}
    case 'pick':{const el=$('#'+v);if(el){el.value='';el.click();}break;}
    case 'pf-clear':PF={mode:'remove',data:''};renderProofBox();break;
    case 'pf-swap':case 'sf-swap':{const a=t.closest('.proof').querySelector('.pf-alt');if(a)a.hidden=!a.hidden;break;}
    case 'sf-del':confirmSheet('Hapus foto bukti ini?','sf-del-ok',v,'Ya, hapus');break;
    case 'sf-del-ok':await mut(()=>api('DELETE','/api/pays/'+v+'/proof'),'Foto bukti dihapus');break;
    case 'pay-del':{const p=S.pays.find(x=>x.id===+v);if(p)confirmSheet('Hapus catatan gaji ini?','pay-del-ok',v,'Ya, hapus',false,nm(p.u)+', gajian '+fshort(p.end)+' '+p.end.slice(0,4)+' ('+rp(p.actual)+'). Absensi tidak ikut terhapus; gaji periode ini kembali dihitung dari absensi dan bisa dicatat ulang.');break;}
    case 'pay-del-ok':{const ok=await mut(()=>api('DELETE','/api/pays/'+v),'Catatan gaji dihapus');if(ok&&S.sub==='slip'){S.sub=null;S.subArg=null;render();}break;}
    case 'slip':S.sub='slip';S.subArg=v;S.rp='slip';render();break;
    case 'rp':S.rp=v;render();break;
    case 'share-jpg':await shareJpg(true);break;
    case 'save-jpg':await shareJpg(false);break;
    case 'save-pdf':window.print();break;
    case 'export':window.location.href='/api/export';break;
    case 'exp-open':closeSheet();expSheet(v);break;
    case 'exp-save':{
      const emp=val('xe'),d=val('xd'),t=val('xt').trim(),c=val('xc'),a2=num(val('xa')),e=$('#xerr');
      if(!d){e.textContent='Pilih tanggal.';break;}
      if(!t){e.textContent='Isi barang yang dibeli.';break;}
      if(!a2){e.textContent='Isi jumlah dalam rupiah.';break;}
      const src=(document.querySelector('[data-act=xs-set][aria-pressed=true]')||{dataset:{v:'admin'}}).dataset.v;
      const rb=src==='pegawai'&&(document.querySelector('[data-act=xr-set][aria-pressed=true]')||{dataset:{v:'0'}}).dataset.v==='1';
      const body={emp:emp,date:d,desc:t,cat:c,amt:a2,src:src,rb:rb};
      await mut(()=>v==='new'?api('POST','/api/expenses',body):api('PUT','/api/expenses/'+v,body),'Titipan belanja tercatat: '+rp(a2),{errEl:'#xerr'});break;}
    case 'xs-set':{document.querySelectorAll('[data-act=xs-set]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));const w=document.getElementById('xrWrap');if(w)w.hidden=v!=='pegawai';break;}
    case 'xr-set':document.querySelectorAll('[data-act=xr-set]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));break;
    case 'reimb-ask':confirmSheet('Tandai semua titipan '+nm(v)+' ('+rp(sumAmt(owedOf(v)))+') sudah diganti?','reimb-all',v,'Ya, sudah diganti',true);break;
    case 'reimb-all':await mut(()=>api('POST','/api/expenses/reimburse',{emp:v}),'Titipan '+nm(v)+' ditandai sudah diganti');break;
    case 'exp-del':confirmSheet('Hapus titipan belanja ini?','exp-del-ok',v);break;
    case 'exp-del-ok':await mut(()=>api('DELETE','/api/expenses/'+v),'Titipan dihapus');break;
    case 'cat':S.cat=v;render();break;
    case 'note-open':noteSheet(+v);break;
    case 'note-edit':closeSheet();noteEditSheet(v);break;
    case 'note-save':{
      const t=val('nt').trim(),b=val('nb').trim(),c=val('nc'),e=$('#nerr');
      if(!t||!b){e.textContent='Judul dan isi catatan wajib diisi.';break;}
      const body={title:t,cat:c,body:b};
      await mut(()=>v==='new'?api('POST','/api/notes',body):api('PUT','/api/notes/'+v,body),'Catatan tersimpan',{errEl:'#nerr'});break;}
    case 'note-del':confirmSheet('Hapus catatan ini?','note-del-ok',v);break;
    case 'note-del-ok':await mut(()=>api('DELETE','/api/notes/'+v),'Catatan dihapus');break;
    case 'staff-add':staffAddSheet();break;
    case 'staff-open':staffSheet(v);break;
    case 'staff-save':{
      const n=val('sn').trim(),u=val('su').trim().toLowerCase(),p=val('sp'),r=num(val('sr')),e=$('#serr');
      if(!n||!u||!p||!r){e.textContent='Lengkapi nama, nama pengguna, kata sandi, dan tarif harian.';break;}
      if(/\s/.test(u)){e.textContent='Nama pengguna tidak boleh memakai spasi.';break;}
      if(p.length<8){e.textContent='Kata sandi minimal 8 karakter.';break;}
      await mut(()=>api('POST','/api/users',{name:n,u:u,pw:p,rate:r,since:val('ss')||S.today}),'Pegawai '+n+' ditambahkan',{errEl:'#serr'});break;}
    case 'rate-open':closeSheet();rateSheet(v);break;
    case 'rate-save':{
      const r=num(val('nr')),f=val('nf');
      if(!r||!f){$('#rerr').textContent='Isi tarif baru dan tanggal berlaku.';break;}
      await mut(()=>api('POST','/api/users/'+v+'/rates',{rate:r,from:f}),'Tarif '+nm(v)+' '+rp(r)+' berlaku mulai '+fd(f),{errEl:'#rerr'});break;}
    case 'pw-open':closeSheet();pwSheet(v);break;
    case 'pw-save':{
      const p=val('np');
      if(p.length<8){$('#perr').textContent='Kata sandi minimal 8 karakter.';break;}
      await mut(()=>api('POST','/api/users/'+v+'/password',{pw:p}),'Kata sandi diperbarui',{errEl:'#perr'});break;}
  }
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-act]');
  if(t){e.preventDefault();act(t.dataset.act,t.dataset.v,t).catch(err=>{busy=false;console.error(err);toast('Terjadi kesalahan. Coba lagi.');});}
});
document.addEventListener('submit',async e=>{
  if(e.target.id!=='loginForm')return;
  e.preventDefault();
  if(busy)return;
  busy=true;
  try{
    const u=val('lu').trim(),p=val('lp');
    S.loginU=u;
    const r=await api('POST','/api/login',{u:u,p:p});
    if(!r.ok){S.loginErr=r.error;render();return;}
    S.loginErr='';S.loading=true;render();
    await load(false,true);
  }finally{busy=false;}
});
document.addEventListener('change',async e=>{
  const id=e.target.id;
  if(id==='ad'||id==='ae'){fillAttForm();return;}
  if(id==='pfCam'||id==='pfGal'||id==='sfCam'||id==='sfGal'){
    const f=e.target.files&&e.target.files[0];if(!f)return;
    let d;try{d=await shrinkImg(f);}catch(er){toast(er.message);return;}
    if(id[0]==='p'){PF={mode:'new',data:d};renderProofBox();return;}
    const pid=S.subArg;await mut(()=>api('PUT','/api/pays/'+pid+'/proof',{img:d}),'Foto bukti tersimpan');return;
  }
  const k=e.target.dataset&&e.target.dataset.cfg;if(!k)return;
  const body={payDay:k==='payDay'?+e.target.value:S.cfg.payDay,weekendMult:k==='weekendMult'?parseFloat(e.target.value):S.cfg.weekendMult};
  const ok=await mut(()=>api('PUT','/api/config',body),'Pengaturan tersimpan');
  if(ok&&k==='payDay'){S.pk=periodOf(S.today).key;S.ek=S.pk;render();}
  else if(!ok)render();
});
document.addEventListener('beforeinput',e=>{if(e.target.classList&&e.target.classList.contains('money'))e.target.dataset.prev=e.target.value;});
document.addEventListener('input',e=>{
  if(e.target.classList&&e.target.classList.contains('money'))fmtMoneyInput(e.target,e);
  if(e.target.id==='q'){S.q=e.target.value;$('#noteList').innerHTML=noteList();}
  if(e.target.id==='pa')updDiff();
});
setBrand();
render();
api('GET','/api/brand',null,{quiet:true}).then(r=>{if(r.ok&&!S.uid){setBrand(r.data);render();}});
load(false,true);
})();
