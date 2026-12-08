/* Dimuat di <head> sebelum halaman tampil, supaya tema pilihan langsung dipakai tanpa berkedip.
   Tanpa pilihan tersimpan, tema mengikuti pengaturan perangkat (prefers-color-scheme). */
(function(){try{var t=localStorage.getItem('absensi-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();
