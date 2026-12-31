/* © 2026 Fatih Eren Çetin. Tüm hakları saklıdır.
   Çalar: hediye paketinden çıkan plak YouTube'un kendi oynatıcısıyla çalar (şarkı dosyası sayfada durmaz).
   Spotify'ın gömülü oynatıcısı, hesabına giriş yapmamış dinleyene yalnız 30 saniyelik önizleme veriyordu;
   YouTube'daki resmi yükleme baştan başlar ve sonuna kadar çalar. Kapak görselleri yine Spotify'dan gelir.
   Tek bir oynatıcı vardır: sağ üstte, ses düğmesinin solundaki küçük kartta (#calar) durur; şarkı başlarken
   birkaç saniye görünür, sonra çekilir. Şarkılar ortak.js içindeki Sarkilar dizisinden gelir (video: YouTube
   kimliği); şarkı bitince aynı plak baştan çalar.
   Tarayıcı sesi ancak dokunuşla açar: Calar.cal() bir dokunuşun içinden çağrılmalı. Oynatıcı kıpırdamazsa
   kart görünür (kendi ▶ düğmesine dokunulabilsin diye) ve yedek olarak müzik kutusu çalar; şarkı sonradan
   başlarsa müzik kutusu susar.

   Pencereye giden olaylar (detail: { i }): calar:basladi · calar:baslamadi · calar:degisti · calar:durdu
   Ayrıca burada Spotify betiğinin ortak yükleyicisi durur (SpotifyYukle): mektubun altındaki şarkı (sarki.js)
   da bunu kullanır, böylece iki oynatıcı birbirinin hazır çağrısını ezmez. */
(function () {
  'use strict';
  var kok = document.documentElement;
  var BEKLE = 3500;            // çalma isteğinden sonra oynatıcı hiç kıpırdamazsa "başlamadı" sayılır
  var BEKLE_YUKLEME = 15000;   // oynatıcı yüklemeye geçtiyse (istek ulaştı, ağ yavaş) bu kadar daha beklenir
  var PANEL_SURE = 4000;       // çalmaya başladıktan sonra kartın açık kaldığı süre

  function liste() { return window.Sarkilar || []; }
  function olay(ad, i) {
    try { window.dispatchEvent(new CustomEvent(ad, { detail: { i: i } })); } catch (e) {}
  }
  function kimlik(baglanti) {
    var es = /(?:open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(?:embed\/)?|spotify:)track[\/:]([A-Za-z0-9]{10,40})/.exec(baglanti || '');
    return es ? es[1] : '';
  }
  function sira(i) {
    var n = liste().length;
    if (!n) return -1;
    i = parseInt(i, 10);
    if (isNaN(i)) return -1;
    return ((i % n) + n) % n;
  }

  /* ---------- Spotify betiği (yalnız mektubun altındaki şarkı için, sarki.js): sayfada bir kez yüklenir ----------
     tamam(API) betik geç gelse de çağrılır; hata() yalnızca "şimdilik gelmedi" demektir. */
  var api = null, apiDurum = 0;   // 0 istenmedi · 1 yükleniyor · 2 hazır
  var bekleyen = [];
  function spotifyYukle(tamam, hata) {
    if (apiDurum === 2) { try { tamam(api); } catch (e) {} return; }
    bekleyen.push([tamam, hata, false]);
    if (apiDurum === 1) return;
    apiDurum = 1;
    var onceki = window.onSpotifyIframeApiReady;
    window.onSpotifyIframeApiReady = function (API) {
      if (apiDurum === 2) return;
      api = API; apiDurum = 2;
      if (typeof onceki === 'function') { try { onceki(API); } catch (e) {} }
      var b = bekleyen; bekleyen = [];
      b.forEach(function (c) { try { c[0](API); } catch (e) {} });
    };
    function gelmedi() {
      if (apiDurum === 2) return;
      bekleyen.forEach(function (c) {
        if (c[2] || !c[1]) return;
        c[2] = true;
        try { c[1](); } catch (e) {}
      });
    }
    var betik = document.createElement('script');
    betik.src = 'https://open.spotify.com/embed/iframe-api/v1';
    betik.async = true;
    betik.onerror = gelmedi;
    document.head.appendChild(betik);
    setTimeout(gelmedi, 9000);
  }
  window.SpotifyYukle = spotifyYukle;

  /* ---------- YouTube betiği: sayfada bir kez yüklenir ---------- */
  var ytDurum = 0, ytBekleyen = [];   // 0 istenmedi · 1 yükleniyor · 2 hazır
  function youtubeYukle(tamam) {
    if (ytDurum === 2) { try { tamam(); } catch (e) {} return; }
    ytBekleyen.push(tamam);
    if (ytDurum === 1) return;
    ytDurum = 1;
    var onceki = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (ytDurum === 2) return;
      ytDurum = 2;
      if (typeof onceki === 'function') { try { onceki(); } catch (e) {} }
      var b = ytBekleyen; ytBekleyen = [];
      b.forEach(function (f) { try { f(); } catch (e) {} });
    };
    var betik = document.createElement('script');
    betik.src = 'https://www.youtube.com/iframe_api';
    betik.async = true;
    document.head.appendChild(betik);
  }

  /* ---------- Durum ---------- */
  var panel = null, kumanda = null, kuruluyor = false;
  var secili = -1;          // seçilen plak (Sarkilar sırası); hiç seçilmediyse -1
  var yuklu = -1;           // oynatıcıya yüklenmiş şarkı
  var basladiMi = false;    // Calar.cal() en az bir kez çağrıldı mı
  var istek = false;        // çalsın isteniyor mu
  var caliyorMu = false;    // gerçekten çalıyor mu (oynatıcının bildirdiği)
  var bizDurdurduk = false; // duraklatma bizden mi geldi (düğme, mektup şarkısı)
  var araVerildi = false;   // mektubun altındaki şarkı çalarken susturuldu
  var bekleZaman = 0, panelZaman = 0;
  var calBekliyor = false;  // oynatıcı kurulmadan cal() geldi

  /* ---------- Kart ---------- */
  function panelGoster(sure_) {
    if (!panel) return;
    clearTimeout(panelZaman);
    panel.classList.add('c-acik');
    panel.removeAttribute('aria-hidden');
    if (sure_) panelZaman = setTimeout(panelGizle, sure_);
  }
  function panelGizle() {
    if (!panel) return;
    clearTimeout(panelZaman);
    panel.classList.remove('c-acik');
    panel.setAttribute('aria-hidden', 'true');
  }

  // Dokunuşun içindeyken müzik kutusunun sesini sessizce açar: şarkı başlayamazsa yedek sonradan çalabilsin
  function yedegiAc() {
    if (window.Muzik && typeof window.Muzik.ac === 'function') { try { window.Muzik.ac(); } catch (e) {} }
  }

  function muzikKaynak(durum) {
    if (window.Muzik && typeof window.Muzik.kaynak === 'function') window.Muzik.kaynak('calar', durum);
  }

  /* ---------- Bekleme: çalma isteğinden sonra gerçekten başladı mı ---------- */
  function baslamadi(kartAcikKalsin) {
    muzikKaynak(false);
    olay('calar:baslamadi', secili);
    panelGoster(kartAcikKalsin ? 0 : PANEL_SURE);   // kendi ▶ düğmesine dokunabilsin diye açık kalır
    // yedek: müzik kutusu (mektubun şarkısı çalarken ya da sekme gizliyken susar)
    if (!araVerildi && window.Muzik && typeof window.Muzik.basla === 'function') {
      try { window.Muzik.basla(); } catch (e) {}
    }
  }
  function beklemeyiKur(sure_) {
    clearTimeout(bekleZaman);
    bekleZaman = setTimeout(function () {
      if (caliyorMu || !istek) return;
      baslamadi(true);
    }, sure_ || BEKLE);
  }

  function gercektenBasladi() {
    clearTimeout(bekleZaman);
    if (caliyorMu) return;
    caliyorMu = true;
    istek = true;
    bizDurdurduk = false;
    kok.classList.add('calar-caliyor');
    muzikKaynak(true);
    // şarkı çalıyorsa müzik kutusu susar
    if (window.Muzik && window.Muzik.acik && typeof window.Muzik.sus === 'function') { try { window.Muzik.sus(); } catch (e) {} }
    olay('calar:basladi', secili);
    panelGoster(PANEL_SURE);
  }

  // gecis: şarkı bitti, baştan başlıyor; ses düğmesinin simgesi o kısa arada "kapalı"ya dönmesin
  function durduOldu(gecis) {
    if (!caliyorMu) return;
    caliyorMu = false;
    kok.classList.remove('calar-caliyor');
    if (!gecis) muzikKaynak(false);
    olay('calar:durdu', secili);
  }

  /* ---------- Şarkı bitince: seçilen plak baştan çalar (başka şarkıya geçilmez) ---------- */
  function bastanCal() {
    if (!kumanda) return;
    durduOldu(true);
    istek = true;
    olay('calar:degisti', secili);
    try { kumanda.seekTo(0, true); kumanda.playVideo(); } catch (e) {}
    beklemeyiKur(BEKLE_YUKLEME);
  }

  // Oynatıcının bildirdiği durum: -1 başlamadı · 0 bitti · 1 çalıyor · 2 duraklatıldı · 3 yükleniyor · 5 hazır bekliyor
  function durumDegisti(o) {
    var d = o ? o.data : null;
    // deneme kancası: oynatıcının bildirdiği ham durum
    if (typeof window.CalarIz === 'function') { try { window.CalarIz(d); } catch (e) {} }
    if (d === 1) gercektenBasladi();
    else if (d === 3) {
      // çalma isteği oynatıcıya ulaştı, şarkı yükleniyor: "başlamadı" demek için daha uzun beklenir
      if (istek && !caliyorMu) beklemeyiKur(BEKLE_YUKLEME);
    } else if (d === 2) {
      if (caliyorMu) {
        durduOldu();
        if (!bizDurdurduk) istek = false;   // oynatıcının kendi düğmesiyle durduruldu
      }
    } else if (d === 0) {
      if (!bizDurdurduk) bastanCal();
    }
  }
  // 2 geçersiz kimlik · 5 oynatıcı hatası · 100 video yok · 101 ve 150 başka sitede oynatmaya kapalı
  function hataOldu() {
    clearTimeout(bekleZaman);
    if (caliyorMu) durduOldu();
    if (istek) baslamadi(false);
  }

  /* ---------- Oynatıcı ---------- */
  function video(i) {
    var s = liste()[i];
    var v = s && typeof s.video === 'string' ? s.video : '';
    return /^[A-Za-z0-9_-]{6,20}$/.test(v) ? v : '';
  }
  // çalmadan yükler (oynatıcıda şarkının ilk karesi bekler)
  function yukle(i) {
    if (!kumanda || i < 0) return;
    var v = video(i);
    if (!v) return;
    if (yuklu === i) return;
    yuklu = i;
    try { kumanda.cueVideoById(v); } catch (e) {}
  }
  // dokunuşun içinden çağrılır: seçili plak yüklü değilse yükleyip çalar, yüklüyse çalar
  function oynat() {
    if (!kumanda) { calBekliyor = true; return; }
    var v = video(secili);
    if (!v) return;
    try {
      kumanda.unMute();
      kumanda.setVolume(100);
      if (yuklu !== secili) { yuklu = secili; kumanda.loadVideoById(v); }
      else kumanda.playVideo();
    } catch (e) {}
  }

  function kur() {
    if (kumanda || kuruluyor || !panel || !window.YT || typeof window.YT.Player !== 'function') return;
    var ic = panel.querySelector('.c-ic');
    if (!ic) return;
    var hedef = document.createElement('div');
    ic.textContent = '';
    ic.appendChild(hedef);
    // seçilmiş plak varsa o, yoksa ilk şarkı yüklenir (oynatıcı ısınsın, ilk dokunuş hemen çalsın)
    var ilk = secili >= 0 ? secili : 0;
    var ayar = { playsinline: 1, controls: 1, rel: 0, fs: 0, iv_load_policy: 3, disablekb: 1 };
    if (/^https?:/.test(location.protocol)) ayar.origin = location.origin;
    kuruluyor = true;
    try {
      var k = new window.YT.Player(hedef, {
        width: '100%', height: '100%',
        videoId: video(ilk),
        host: 'https://www.youtube-nocookie.com',
        playerVars: ayar,
        events: {
          onReady: function () {
            kumanda = k; kuruluyor = false;
            yuklu = ilk;
            // kart çoğu zaman görünmez durur: çerçeve "tembel" yüklenmesin
            try {
              var c = k.getIframe();
              c.setAttribute('loading', 'eager');
              c.setAttribute('title', 'YouTube');
            } catch (e) {}
            if (secili >= 0 && yuklu !== secili && !calBekliyor) yukle(secili);
            if (calBekliyor) { calBekliyor = false; oynat(); }
          },
          onStateChange: durumDegisti,
          onError: hataOldu
        }
      });
    } catch (e) { kuruluyor = false; /* oynatıcı kurulamadı: bekleme süresi dolunca müzik kutusu devreye girer */ }
  }

  function hazirla() {
    if (panel || !liste().length || !document.body) return;
    panel = document.createElement('div');
    panel.id = 'calar';
    panel.className = 'c-panel';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Şarkı oynatıcısı');
    panel.setAttribute('aria-hidden', 'true');
    var ic = document.createElement('div');
    ic.className = 'c-ic';
    panel.appendChild(ic);
    document.body.appendChild(panel);
    youtubeYukle(kur);
  }

  /* ---------- Dışarıya ---------- */
  function sec(i) {
    i = sira(i);
    if (i < 0) return;
    hazirla();
    if (secili === i && (yuklu === i || !kumanda)) return;
    secili = i;
    if (kumanda && yuklu !== i) {
      // başka bir plak çalıyorsa susar; yenisi iğne konunca (cal) başlar
      if (caliyorMu) { bizDurdurduk = true; durduOldu(); }
      istek = false;
      clearTimeout(bekleZaman);
      yukle(i);
    }
  }

  function cal(i) {
    var n = liste().length;
    if (!n) return;
    var yeni = secili;
    if (typeof i === 'number' || typeof i === 'string') { var y = sira(i); if (y >= 0) yeni = y; }
    if (yeni < 0) yeni = 0;
    // başka bir plak çalıyorsa önce o susar ("durdu" olayı eski plağın sırasıyla gider)
    if (caliyorMu && yeni !== secili) { bizDurdurduk = true; durduOldu(); }
    secili = yeni;
    hazirla();
    basladiMi = true;
    istek = true;
    bizDurdurduk = false;
    araVerildi = false;
    if (!caliyorMu) yedegiAc();
    panelGoster(0);
    if (!caliyorMu || yuklu !== secili) oynat();   // dokunuşun içinden, hemen
    if (!caliyorMu) beklemeyiKur(); else panelGoster(PANEL_SURE);
  }

  function durdur() {
    istek = false;
    calBekliyor = false;
    araVerildi = false;
    clearTimeout(bekleZaman);
    bizDurdurduk = true;
    if (kumanda) { try { kumanda.pauseVideo(); } catch (e) {} }
    durduOldu();
  }

  function surdur() {
    if (!basladiMi) { cal(); return; }
    istek = true;
    bizDurdurduk = false;
    if (!caliyorMu && !araVerildi) yedegiAc();
    oynat();
    if (!caliyorMu) beklemeyiKur();
  }

  // Ses düğmesi: çalıyorsa durdurur; yedek müzik kutusu çalıyorsa onu susturur; sessizse şarkıyı yeniden dener
  function degistir() {
    if (caliyorMu) { durdur(); panelGoster(PANEL_SURE); return false; }
    if (window.Muzik && window.Muzik.acik) {
      istek = false;
      clearTimeout(bekleZaman);
      try { window.Muzik.sus(); } catch (e) {}
      return false;
    }
    surdur();
    panelGoster(caliyorMu ? PANEL_SURE : 0);
    return true;
  }

  // Mektubun altındaki şarkı çalarken bu oynatıcı susar, o durunca kaldığı yerden sürer
  function araVer(durum) {
    if (durum) {
      if (araVerildi) return;
      if (caliyorMu || (istek && basladiMi)) {
        araVerildi = true;
        clearTimeout(bekleZaman);
        bizDurdurduk = true;
        if (kumanda) { try { kumanda.pauseVideo(); } catch (e) {} }
        durduOldu();
      }
    } else if (araVerildi) {
      araVerildi = false;
      surdur();
    }
  }

  /* ---------- Kapak: Spotify'ın oEmbed yanıtındaki küçük görsel (dosya olarak kopyalanmaz) ---------- */
  var kapakBekleyen = {};
  function kapak(i, cb) {
    var s = liste()[sira(i)];
    var k = s ? kimlik(s.sarki) : '';
    if (!k || typeof cb !== 'function') { if (typeof cb === 'function') cb(null); return; }
    var anahtar = 'yeniyil-h-kapak:' + k;
    try {
      var eski = sessionStorage.getItem(anahtar);
      if (eski) { cb(eski); return; }
    } catch (e) {}
    if (kapakBekleyen[k]) { kapakBekleyen[k].push(cb); return; }
    kapakBekleyen[k] = [cb];
    function bitir(adres) {
      var b = kapakBekleyen[k] || [];
      delete kapakBekleyen[k];
      if (adres) { try { sessionStorage.setItem(anahtar, adres); } catch (e) {} }
      b.forEach(function (f) { try { f(adres || null); } catch (e) {} });
    }
    if (!window.fetch) { bitir(null); return; }
    fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent('https://open.spotify.com/track/' + k))
      .then(function (y) { return y.ok ? y.json() : null; })
      .then(function (v) { bitir(v && typeof v.thumbnail_url === 'string' && /^https:\/\//.test(v.thumbnail_url) ? v.thumbnail_url : null); })
      .catch(function () { bitir(null); });
  }

  window.Calar = {
    hazirla: hazirla,
    sec: sec,
    cal: cal,
    durdur: durdur,
    surdur: surdur,
    degistir: degistir,
    araVer: araVer,
    caliyor: function () { return caliyorMu; },
    basladi: function () { return basladiMi; },
    secili: function () { return secili; },
    goster: function () { panelGoster(0); },
    gizle: panelGizle,
    kapak: kapak
  };

  // Oynatıcı sayfa açıldıktan az sonra kurulur; ondan önce bir dokunuş gelirse hemen
  function erken() { hazirla(); }
  if (document.readyState === 'complete') setTimeout(hazirla, 600);
  else window.addEventListener('load', function () { setTimeout(hazirla, 600); });
  ['pointerdown', 'keydown'].forEach(function (ad) {
    document.addEventListener(ad, erken, { capture: true, passive: true, once: true });
  });
})();
