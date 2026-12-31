/* © 2026 Fatih Eren Çetin. Tüm hakları saklıdır.
   Müzik: bu dosyanın yanındaki muzik.m4a döngüyle çalar (müzik kutusu, "Auld Lang Syne", telifsiz ezgi;
   ses scripts/muzik-uret.py ile sıfırdan üretildi).
   Tarayıcılar sesi ancak bir dokunuştan sonra açar: Muzik.basla() bir dokunuşun içinden çağrılmalı.
   Durum değişince pencereye "muzik:durum" olayı gönderilir ve <html>'e "muzik-acik" sınıfı konur.
   "muzik-acik" sınıfı "şu an bir şey duyuluyor" demektir: müzik kutusu ya da başka bir kaynak
   (Spotify çaları, mektubun şarkısı; onlar Muzik.kaynak(ad, durum) ile haber verir).
   Birleşik sürümde müzik kutusu yedektir: seçilen plak Spotify'dan çalamazsa devreye girer (calar.js). */
(function () {
  'use strict';
  var kaynak = (document.currentScript && document.currentScript.src || '').replace(/[^\/]*$/, '') + 'muzik.m4a';
  var ses = null;
  var acik = false;      // kullanıcının isteği: çalsın mı
  var kisik = false;     // başka bir şey çalarken (Spotify) geçici susma
  var hedef = 0.85;
  var kare = 0;
  var kaynaklar = {};    // başka ses kaynakları: ad → çalıyor mu

  function baskaDuyulur() {
    for (var ad in kaynaklar) { if (kaynaklar[ad]) return true; }
    return false;
  }
  function duyulur() { return (acik && !kisik) || baskaDuyulur(); }

  function hazirla() {
    if (ses) return ses;
    ses = new Audio();
    ses.src = kaynak;
    ses.loop = true;
    ses.preload = 'auto';
    ses.volume = 0;
    ses.setAttribute('playsinline', '');
    return ses;
  }

  function bildir() {
    var d = duyulur();
    document.documentElement.classList.toggle('muzik-acik', d);
    try { window.dispatchEvent(new CustomEvent('muzik:durum', { detail: { acik: acik, duyulur: d } })); } catch (e) {}
  }

  // Başka bir kaynak (Spotify çaları, mektubun şarkısı) çalmaya başladığını ya da durduğunu bildirir
  function kaynakBildir(ad, durum) {
    durum = !!durum;
    if (!!kaynaklar[ad] === durum) return;
    kaynaklar[ad] = durum;
    bildir();
  }

  // iOS ses düzeyini değiştirmeye izin vermez; orada dosya doğrudan kendi düzeyinde çalar.
  function sesiGetir(son, sure, bitince) {
    cancelAnimationFrame(kare);
    var ilk = ses.volume, t0 = performance.now();
    (function adim(simdi) {
      var k = Math.min(1, (simdi - t0) / sure);
      try { ses.volume = ilk + (son - ilk) * k; } catch (e) {}
      if (k < 1) kare = requestAnimationFrame(adim);
      else if (bitince) bitince();
    })(t0);
  }

  // Dokunuşun içinden çağrılır: sesi duyurmadan "açar", böylece müzik kutusu sonradan
  // (dokunuş olmadan, yedek olarak) başlatılabilir. iOS sesi yalnız dokunuşla açtığı için gerekir.
  var kilitAcildi = false;
  function ac() {
    hazirla();
    if (kilitAcildi || acik) return;
    kilitAcildi = true;
    try {
      ses.muted = true;
      var s = ses.play();
      var bitir = function () { if (!acik) ses.pause(); ses.muted = false; };
      if (s && s.then) s.then(bitir, function () { ses.muted = false; kilitAcildi = false; });
      else bitir();
    } catch (e) { ses.muted = false; kilitAcildi = false; }
  }

  function cal() {
    hazirla();
    ses.muted = false;
    var s = ses.play();
    if (s && s.catch) s.catch(function () { acik = false; bildir(); });
    sesiGetir(hedef, 2400);
  }

  function basla() {
    if (acik && ses && !ses.paused) return;
    acik = true;
    bildir();
    if (!kisik && !document.hidden) cal();
  }

  function sus() {
    acik = false;
    bildir();
    if (!ses) return;
    sesiGetir(0, 350, function () { ses.pause(); });
  }

  function degistir() { if (acik) sus(); else basla(); return acik; }

  // Başka bir kaynak çalarken (sondaki şarkı) müzik kutusu susar, bitince geri gelir.
  function kis(durum) {
    kisik = !!durum;
    bildir();
    if (!ses || !acik) return;
    if (kisik) sesiGetir(0, 500, function () { ses.pause(); });
    else if (!document.hidden) cal();
  }

  document.addEventListener('visibilitychange', function () {
    if (!ses || !acik || kisik) return;
    if (document.hidden) ses.pause(); else cal();
  });

  window.Muzik = {
    basla: basla,
    sus: sus,
    degistir: degistir,
    kis: kis,
    kaynak: kaynakBildir,
    ac: ac,
    get acik() { return acik; },
    get duyulur() { return duyulur(); }
  };
})();
