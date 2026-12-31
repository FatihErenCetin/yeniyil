/* © 2026 Fatih Eren Çetin. Tüm hakları saklıdır.
   Ortak: saat, deneme parametreleri, 9:16 kare ölçüsü, ilk dokunuşta müzik, ses düğmesi.
   Üç parça da (yol.js, balkon.js, mektup.js) bunları kullanır; bu dosya onlardan önce yüklenir. */
(function () {
  'use strict';
  var kok = document.documentElement;
  kok.classList.add('js');
  var SAKIN = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (SAKIN) kok.classList.add('sakin');

  /* ---------- Deneme: yalnızca dosyadan ya da bu bilgisayardan (localhost) açılınca çalışır ----------
     ?saat=2026-12-31T23:58:50   saati kaydırır
     ?git=plak|pikap|cam|agac|mektup1|gosteri|donus|cekilme|balkon|fener|mektup2   ilgili parça o ana atlar */
  var YEREL = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  function param(ad) {
    // "?ad=deger" değeri, yalnız "?ad" boş dizgiyi verir; yoksa null
    var m = new RegExp('[?&]' + ad + '(?:=([^&]*))?(?:&|$)').exec(location.search);
    return m ? decodeURIComponent(m[1] || '') : null;
  }
  var kayma = 0;
  if (YEREL) {
    var s = param('saat');
    if (s) { var t = new Date(s).getTime(); if (!isNaN(t)) kayma = t - Date.now(); }
  }
  window.Deneme = {
    yerel: YEREL,
    git: YEREL ? param('git') : null,
    param: function (ad) { return YEREL ? param(ad) : null; }
  };

  /* ---------- Saat: yeni yıl, cihazın kendi saatine göre 1 Ocak 2027 00:00 ---------- */
  var HEDEF = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
  window.Saat = {
    hedef: HEDEF,
    simdi: function () { return Date.now() + kayma; },
    // yeni yıla kalan süre (ms); geçtiyse eksi
    kalan: function () { return HEDEF - (Date.now() + kayma); }
  };

  /* ---------- Durum: sayfanın hangi anda olduğu (<html data-durum="…">) ----------
     plak → pikap → cam → yol → agac → mektup1 → gosteri → donus → cekilme → balkon. Değişince pencereye "durum" olayı gider. */
  window.Durum = {
    al: function () { return kok.getAttribute('data-durum') || ''; },
    koy: function (ad) {
      var once = kok.getAttribute('data-durum') || '';
      if (once === ad) return;
      kok.setAttribute('data-durum', ad);
      try { window.dispatchEvent(new CustomEvent('durum', { detail: { durum: ad, once: once } })); } catch (e) {}
    }
  };

  /* ---------- Şarkılar: hediye paketlerindeki plaklar (plak.js sırayla dizer, calar.js çalar) ----------
     Yeni plak eklemek için buraya bir satır eklenir. sarki: Spotify bağlantısı (kapak görseli oradan, oEmbed ile gelir);
     video: şarkının YouTube'daki resmi yüklemesinin kimliği (calar.js bunu baştan sona çalar). */
  window.Sarkilar = [
    { ad: 'Die With A Smile', sanatci: 'Lady Gaga, Bruno Mars', sarki: 'https://open.spotify.com/track/2plbrEY59IikOBgBGLjaoe', video: 'kPa7bsKwL-c' },
    { ad: 'Until I Found You', sanatci: 'Stephen Sanchez', sarki: 'https://open.spotify.com/track/0T5iIrXA4p5GsubkhuBIKV', video: 'MlThQTo6D8A' },
    { ad: 'Tencere Kapak', sanatci: 'Kenan Doğulu', sarki: 'https://open.spotify.com/track/3r1Mavl6pZfmJr4I6Gwziv', video: 'A6-H4iQ8gDw' },
    { ad: 'Aşka Türlü Şeyler', sanatci: 'Kenan Doğulu', sarki: 'https://open.spotify.com/track/1aSjZY19D5kVF83kfchpLZ', video: 'XfK4_x8GS50' },
    { ad: 'Sen Benim Başıma Gelen En Güzel Şey', sanatci: 'Koyu', sarki: 'https://open.spotify.com/track/71FCChMWw5JpeSjnrVcKsq', video: 'i6lXqifn5CU' },
    { ad: 'Birtanem', sanatci: 'Yaşar', sarki: 'https://open.spotify.com/track/1doR78XUGO0d1PUrsbqdND', video: 'us0WBYH-6j0' }
  ];

  /* ---------- Ölçüler: balkon fotoğrafındaki (manzara/balkon-gece.webp, 9:16) yerler ----------
     x: genişliğin kesri, y: yüksekliğin kesri, r ve g: genişliğin kesri, b: yüksekliğin kesri. */
  window.Olcu = {
    kure: { x: 0.706, y: 0.847, r: 0.113 },            // cam kürenin merkezi ve yarıçapı
    kureZemin: { ust: 0.885, alt: 0.909 },              // kürenin içindeki kar zemini
    kureAgac: { x: 0.706, tepe: 0.804, dip: 0.883 },    // küredeki küçük çamın yıldızı ve dibi
    kureKaide: { x0: 0.648, x1: 0.796, ust: 0.909, alt: 0.958 },
    zarf: { x: 0.569, y: 0.9245, g: 0.166, b: 0.070, egim: 8 },   // korkuluktaki zarf: merkez, en, boy, eğim (derece, saat yönü)
    zarfMuhur: { x: 0.565, y: 0.927 },
    cicek: { x0: 0.26, x1: 0.86, y0: 0.455, y1: 0.585 }, // orkide çiçekleri
    yaprak: { x0: 0.04, x1: 0.48, y0: 0.675, y1: 0.80 },
    vazo: { x0: 0.185, x1: 0.32, y0: 0.78, y1: 0.955 },
    ay: { x: 0.76, y: 0.333 },
    ufuk: 0.655,                                        // kasaba ışıklarının çizgisi; üstü gök
    korkuluk: 0.84                                      // çam dallarının üst kenarı; altı korkuluk
  };

  /* ---------- Kare: 9:16 fotoğrafın ekrandaki kutusu ----------
     Dar ekranda fotoğraf boyu doldurur, yanlardan kırpılır; geniş ekranda ortada 9:16 sütun olur.
     Kare.nokta(fx, fy) fotoğraftaki kesri (0-1) ekran pikseline çevirir. Boyut değişince "kare:boyut" olayı gelir. */
  var Kare = { W: 0, H: 0, ML: 0, MG: 0, MH: 0, sakin: SAKIN,
    nokta: function (fx, fy) { return [Kare.ML + fx * Kare.MG, fy * Kare.MH]; } };
  function olc() {
    var W = window.innerWidth, H = window.innerHeight;
    Kare.W = W; Kare.H = H; Kare.MH = H; Kare.MG = H * 9 / 16; Kare.ML = (W - Kare.MG) * 0.5;
    var st = kok.style;
    st.setProperty('--ml', Kare.ML.toFixed(2) + 'px');
    st.setProperty('--mg', Kare.MG.toFixed(2) + 'px');
    st.setProperty('--mh', Kare.MH.toFixed(2) + 'px');
    kok.classList.toggle('genis', W > Kare.MG + 1);
  }
  olc();
  var bekleyen = 0;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(bekleyen);
    bekleyen = requestAnimationFrame(function () {
      olc();
      try { window.dispatchEvent(new CustomEvent('kare:boyut')); } catch (e) {}
    });
  });
  window.Kare = Kare;

  /* ---------- Müzik ----------
     Asıl müzik seçilen plaktır: Spotify'ın oynatıcısıyla çalar (calar.js), iğne plağa konunca başlar.
     Müzik kutusu (muzik.js) yedektir: plak sahnesi atlandıysa ilk dokunuşta, Spotify başlayamazsa kendiliğinden çalar.
     Sağ üstteki düğme o an çalanı susturur ya da yeniden başlatır. */
  var muzikIstendi = false;
  var sesDugme = document.querySelector('.ses');
  function calarBasladi() {
    return !!(window.Calar && typeof window.Calar.basladi === 'function' && window.Calar.basladi());
  }
  function sesGuncelle() {
    if (!window.Muzik || !sesDugme) return;
    sesDugme.hidden = false;
    sesDugme.setAttribute('aria-label', kok.classList.contains('muzik-acik') ? 'Müziği kapat' : 'Müziği aç');
  }
  function ilkDokunus(e) {
    if (muzikIstendi || !window.Muzik || (e.target && e.target.closest && e.target.closest('.ses, .sarki, #calar'))) return;
    // plak sahnesi açıkken müziği plak başlatır: müzik kutusu beklemede kalır
    if (kok.classList.contains('p-acik')) return;
    muzikIstendi = true;
    if (calarBasladi()) return;   // plak zaten çalıyor (ya da kullanıcı onu durdurdu)
    try { window.Muzik.basla(); } catch (_) { /* ses açılamazsa sayfa sessiz sürer */ }
  }
  ['click', 'keydown', 'touchend', 'pointerup'].forEach(function (ad) {
    document.addEventListener(ad, ilkDokunus, { capture: true, passive: true });
  });
  window.addEventListener('muzik:durum', sesGuncelle);
  if (sesDugme) {
    sesDugme.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!window.Muzik) return;
      try {
        if (window.MektupSarki && window.MektupSarki.caliyor()) {
          // mektubun şarkısı çalıyorsa her şey susar: plak ve müzik kutusu arkasından geri gelmez
          if (calarBasladi()) window.Calar.durdur();
          window.Muzik.sus();
          window.MektupSarki.durdur();
        } else if (calarBasladi()) window.Calar.degistir();                                    // plak: durdur ya da sürdür
        else if (muzikIstendi) window.Muzik.degistir();
        else window.Muzik.basla();
      } catch (_) {}
      muzikIstendi = true;
      sesGuncelle();
    });
  }
  sesGuncelle();
})();
