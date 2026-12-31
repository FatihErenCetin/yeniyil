/* © 2026 Fatih Eren Çetin. Tüm hakları saklıdır.
   Plak: sayfanın açılışı. Masada hediye paketleri durur; her biri bir şarkının plağıdır (ortak.js: Sarkilar).
   Pakete dokununca açılır, plak kılıfından çıkıp pikaba konur; iğne plağa inince şarkı başlar (calar.js),
   kamera plaktan pencereye kalkar, camdan karlı yola çıkar ve yol parçasına (yol.js) devreder.
   Dışarıya: window.Plak = { acik(), kapat() }. Biterken pencereye "plak:bitti" olayı gider
   (detail.donen: daha önce balkona varmış ziyaretçi; yol o zaman doğrudan balkona geçer). */
(function () {
  'use strict';
  var kok = document.documentElement;
  var kutu = document.getElementById('plak');
  var Deneme = window.Deneme || { yerel: false, git: null, param: function () { return null; } };
  var Saat = window.Saat || { kalan: function () { return -1; } };
  var Durum = window.Durum || { al: function () { return ''; }, koy: function () {} };
  var SARKI = window.Sarkilar || [];

  /* ---------- Açılış çalışacak mı? Karar eşzamanlı verilir: yol.js ve calar.js html.p-acik sınıfına bakar ----------
     Çalışmaz: yerelde başka bir ana atlanıyorsa (?git=agac…) ya da gece yarısına 70 saniyeden az kaldıysa (balkon geri sayımı öne alır). */
  var git = Deneme.git || null;
  var ilkKalan = Saat.kalan();
  var calis = !!kutu && SARKI.length > 0 && !(git && !/^(plak|pikap|cam)$/.test(git)) && !(ilkKalan > 0 && ilkKalan <= 70000);
  if (!calis) { window.Plak = { acik: function () { return false; }, kapat: function () {} }; return; }
  kok.classList.add('p-acik');

  var SAKIN = kok.classList.contains('sakin') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- Ölçüler: fotoğrafların (1080×1920) kesirleri; x ve g genişliğin, y yüksekliğin kesri ---------- */
  var P_OLCU = {
    // Masadaki paketler (manzara/plak-masa.webp). Sıra: soldan sağa, yukarıdan aşağı; Sarkilar ile aynı sıra.
    // Açık hal (plak-masa-acik.webp) bu dikdörtgenin içinde görünür.
    paket: [
      { x0: 0.083, y0: 0.186, x1: 0.495, y1: 0.395 }, { x0: 0.507, y0: 0.186, x1: 0.925, y1: 0.395 },
      { x0: 0.083, y0: 0.399, x1: 0.495, y1: 0.605 }, { x0: 0.507, y0: 0.399, x1: 0.925, y1: 0.605 },
      { x0: 0.083, y0: 0.610, x1: 0.495, y1: 0.850 }, { x0: 0.507, y0: 0.610, x1: 0.925, y1: 0.850 }
    ],
    // Sarılı paketin kendi kenarları (açılırken kalkan kopya bu dikdörtgenle kesilir; masa onunla kalkmaz)
    sarili: [
      { x0: 0.143, y0: 0.1955, x1: 0.487, y1: 0.388 }, { x0: 0.516, y0: 0.1955, x1: 0.857, y1: 0.388 },
      { x0: 0.143, y0: 0.405, x1: 0.487, y1: 0.598 }, { x0: 0.516, y0: 0.405, x1: 0.857, y1: 0.598 },
      { x0: 0.143, y0: 0.615, x1: 0.487, y1: 0.809 }, { x0: 0.516, y0: 0.615, x1: 0.857, y1: 0.809 }
    ],
    // Açık haldeki siyah kılıf: merkez (x, y), kenar (g), eğim (derece, saat yönü)
    kilif: [
      { x: 0.316, y: 0.2934, g: 0.23, egim: 0 }, { x: 0.687, y: 0.2922, g: 0.23, egim: 0 },
      { x: 0.316, y: 0.5020, g: 0.23, egim: 0 }, { x: 0.687, y: 0.5020, g: 0.23, egim: 0 },
      { x: 0.316, y: 0.7121, g: 0.23, egim: 0 }, { x: 0.687, y: 0.7113, g: 0.23, egim: 0 }
    ],
    kapakPay: 0.94,                                   // kapak kılıfın bu kadarını örter; kenarda ince siyah kalır
    // Pikap (manzara/pikap.webp): plağın merkezi ve çapı, ortadaki etiketin merkezi ve çapı, dokunma alanı (plak + kol)
    plak: { x: 0.4588, y: 0.5006, g: 0.658 },
    etiket: { x: 0.4588, y: 0.5006, g: 0.231 },
    etiketPay: 1.0,
    kol: { x0: 0.08, y0: 0.28, x1: 0.94, y1: 0.72 },
    camOrta: { x: 0.5, y: 0.47 },                     // pencere karesinde camın ortası (video yoksa oraya yaklaşılır)
    acilisSure: 1750,                                 // paket açıldıktan sonra plak pikaba gitmeden önce (ms)
    igneBekle: 3500                                   // iğne indikten sonra kamera kalkmadan önce (ms)
  };

  // Yerelde yer tutucu görsellerin (manzara/taslak) ölçüleri farklıdır
  if (Deneme.yerel && Deneme.param('taslak') === '') {
    P_OLCU.paket = [
      { x0: 0.12, y0: 0.17, x1: 0.48, y1: 0.3725 }, { x0: 0.52, y0: 0.17, x1: 0.88, y1: 0.3725 },
      { x0: 0.12, y0: 0.3975, x1: 0.48, y1: 0.60 }, { x0: 0.52, y0: 0.3975, x1: 0.88, y1: 0.60 },
      { x0: 0.12, y0: 0.625, x1: 0.48, y1: 0.8275 }, { x0: 0.52, y0: 0.625, x1: 0.88, y1: 0.8275 }
    ];
    P_OLCU.sarili = null;
    P_OLCU.kilif = [
      { x: 0.30, y: 0.27125, g: 0.295, egim: 0 }, { x: 0.70, y: 0.27125, g: 0.295, egim: 0 },
      { x: 0.30, y: 0.49875, g: 0.295, egim: 0 }, { x: 0.70, y: 0.49875, g: 0.295, egim: 0 },
      { x: 0.30, y: 0.72625, g: 0.295, egim: 0 }, { x: 0.70, y: 0.72625, g: 0.295, egim: 0 }
    ];
    P_OLCU.plak = { x: 0.5, y: 0.44, g: 0.60 };
    P_OLCU.etiket = { x: 0.5, y: 0.44, g: 0.20 };
    P_OLCU.etiketPay = 0.96;
    P_OLCU.kol = { x0: 0.12, y0: 0.22, x1: 0.94, y1: 0.68 };
  }

  var ANAHTAR = 'yeniyil-h-plaklar';      // açılmış paketler (şarkı kimlikleri)
  var KAPAK_ANAHTAR = 'yeniyil-h-kapaklar'; // kapak görsellerinin adresleri (Spotify'dan gelir; yeniden sormamak için)

  function q(s, k) { return (k || kutu).querySelector(s); }
  function yz(v) { return (v * 100).toFixed(3) + '%'; }
  function olay(ad, detay) { try { window.dispatchEvent(new CustomEvent(ad, { detail: detay || {} })); } catch (e) {} }
  function oku(a, v) { try { var s = localStorage.getItem(a); return s ? JSON.parse(s) : v; } catch (e) { return v; } }
  function yaz(a, d) { try { localStorage.setItem(a, JSON.stringify(d)); } catch (e) {} }
  var zamanlar = [];
  function sonra(fn, ms) { var z = setTimeout(fn, ms); zamanlar.push(z); return z; }
  function kimlik(i) {
    var s = SARKI[i] && SARKI[i].sarki, m = s ? /track[\/:]([A-Za-z0-9]+)/.exec(s) : null;
    return m ? m[1] : 'p' + i;
  }

  // Yerelde ?taslak: gerçek görseller gelene kadar manzara/taslak/ altındaki yer tutucular (?taslak=video: yalnız videolar)
  var TASLAK = Deneme.yerel ? Deneme.param('taslak') : null;
  function dosya(ad) {
    if (TASLAK === null || /yol-sonuk/.test(ad)) return ad;
    if (TASLAK === 'video' && !/\.mp4$/.test(ad)) return ad;
    return ad.replace('manzara/', 'manzara/taslak/');
  }

  var masa = q('.p-masa'), pikap = q('.p-pikap'), cam = q('.p-cam');
  var paketKutu = q('#p-paketler'), etiket = q('#p-etiket'), etiketResim = q('#p-etiket img'), kol = q('#p-kol');
  var v1 = q('#p-v1'), v2 = q('#p-v2'), kCam = q('.p-k-cam'), kYol = q('.p-k-yol'), masaFoto = q('.p-masa .p-foto');

  // Plak daha önce açılmış olsa da, sayfaya daha önce girilmiş olsa da yolculuk her seferinde baştan oynar
  // (pencere, yol, ağaç, mektup, küreden çıkış). "donen" yalnız yerel denemede ?donen ile açılır: plaktan sonra doğrudan balkon.
  var donen = false;
  if (Deneme.yerel && Deneme.param('bastan') !== null) { donen = false; try { localStorage.removeItem(ANAHTAR); } catch (e) {} }
  if (Deneme.yerel && Deneme.param('donen') !== null) donen = true;
  if (git === 'cam') donen = false;

  var bittiMi = false, kilitli = false, igneIndi = false, secilen = -1, kilitAcildi = false, camHazir = false;
  var paketler = [], acilan = oku(ANAHTAR, []), kapaklar = oku(KAPAK_ANAHTAR, {});
  if (!(acilan instanceof Array)) acilan = [];
  if (!kapaklar || typeof kapaklar !== 'object') kapaklar = {};

  function ipucu(ad) { kutu.setAttribute('data-ipucu', ad); }

  /* ---------- Kapak görselleri: albüm kapağı Spotify'dan gelir (calar.js; o yoksa aynı kaynağa buradan sorulur) ---------- */
  function kapakAl(i, cb) {
    var kim = kimlik(i), bitti = false, istendi = false;
    function ver(url) {
      if (bitti) return;
      bitti = true;
      if (url) { kapaklar[kim] = url; yaz(KAPAK_ANAHTAR, kapaklar); }
      cb(url || null);
    }
    if (kapaklar[kim]) { ver(kapaklar[kim]); return; }
    function kendim() {
      if (istendi || bitti) return;
      istendi = true;
      var s = SARKI[i] && SARKI[i].sarki;
      if (!s || !window.fetch) { ver(null); return; }
      fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent(s))
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { ver(d && d.thumbnail_url ? d.thumbnail_url : null); }, function () { ver(null); });
    }
    var z = setTimeout(kendim, 1500);
    setTimeout(function () { ver(null); }, 7000);
    try {
      if (window.Calar && typeof window.Calar.kapak === 'function') {
        window.Calar.kapak(i, function (url) { clearTimeout(z); if (url) ver(url); else kendim(); });
      } else { clearTimeout(z); kendim(); }
    } catch (e) { clearTimeout(z); kendim(); }
  }
  function kapakGoster(k) { if (k.acik && k.hazir) k.kapak.classList.add('p-var'); }
  // kapak gelmezse: sade kılıf, şarkının adıyla
  function yaziKapak(k) {
    var s = SARKI[k.i], y = document.createElement('div'), ad = document.createElement('span');
    y.className = 'p-kapak-yazi';
    ad.textContent = s.ad; y.appendChild(ad);
    if (s.sanatci) { var sn = document.createElement('small'); sn.textContent = s.sanatci; y.appendChild(sn); }
    k.kapak.textContent = ''; k.kapak.appendChild(y);
    k.hazir = true; kapakGoster(k);
  }
  function kapakHazirla(k) {
    kapakAl(k.i, function (url) {
      if (!url) { yaziKapak(k); return; }
      var im = new Image();
      im.alt = ''; im.decoding = 'async';
      im.onload = function () {
        k.url = url; k.kapak.textContent = ''; k.kapak.appendChild(im); k.hazir = true; kapakGoster(k);
        // kapak geç geldiyse ve bu plak çoktan pikaptaysa etiket şimdi belirir
        if (secilen === k.i && pikap.classList.contains('p-etkin') && !bittiMi && !cam.classList.contains('p-gorunur')) {
          etiketResim.src = url; etiket.classList.add('p-var');
        }
      };
      im.onerror = function () { delete kapaklar[kimlik(k.i)]; yaz(KAPAK_ANAHTAR, kapaklar); yaziKapak(k); };
      im.src = url;
    });
  }

  /* ---------- Masa: paketler ---------- */
  function etiketYaz(k) {
    var s = SARKI[k.i];
    k.dugme.setAttribute('aria-label', k.acik ? (s.ad + ': plağı pikaba koy') : ((k.i + 1) + '. hediye paketini aç'));
  }
  function paketKur() {
    var acikResim = dosya('manzara/plak-masa-acik.webp'), sariliResim = dosya('manzara/plak-masa.webp');
    SARKI.forEach(function (s, i) {
      var p = P_OLCU.paket[i], kl = P_OLCU.kilif[i];
      if (!p || !kl) return;   // fotoğrafta yeri olmayan (ölçüsü girilmemiş) plak gösterilmez
      var g = p.x1 - p.x0, b = p.y1 - p.y0;
      var d = document.createElement('div');
      d.className = 'p-paket';
      d.style.cssText = 'left:' + yz(p.x0) + ';top:' + yz(p.y0) + ';width:' + yz(g) + ';height:' + yz(b);
      // kırpım: fotoğrafın tamamı bu kutunun içinde kendi yerine oturur
      var boyut = 'background-size:' + yz(1 / g) + ' ' + yz(1 / b) + ';background-position:' + yz(g < 1 ? p.x0 / (1 - g) : 0) + ' ' + yz(b < 1 ? p.y0 / (1 - b) : 0) + ';';
      var a = document.createElement('i');
      a.className = 'p-kat p-kat-acik'; a.style.cssText = boyut + 'background-image:url("' + acikResim + '")';
      var sr = document.createElement('i');
      sr.className = 'p-kat p-kat-sarili'; sr.style.cssText = boyut + 'background-image:url("' + sariliResim + '")';
      var sk = P_OLCU.sarili && P_OLCU.sarili[i];
      if (sk) {
        var kes = 'inset(' + yz((sk.y0 - p.y0) / b) + ' ' + yz((p.x1 - sk.x1) / g) + ' ' + yz((p.y1 - sk.y1) / b) + ' ' + yz((sk.x0 - p.x0) / g) + ' round 3px)';
        sr.style.clipPath = kes; sr.style.webkitClipPath = kes;
        sr.style.transformOrigin = yz(((sk.x0 + sk.x1) / 2 - p.x0) / g) + ' ' + yz(((sk.y0 + sk.y1) / 2 - p.y0) / b);
      }
      var dg = document.createElement('button');
      dg.type = 'button'; dg.className = 'p-dugme';
      // dokunma alanı paketin kendi kenarlarına oturur
      if (sk) dg.style.cssText = 'left:' + yz((sk.x0 - p.x0) / g) + ';top:' + yz((sk.y0 - p.y0) / b) + ';right:' + yz((p.x1 - sk.x1) / g) + ';bottom:' + yz((p.y1 - sk.y1) / b);
      d.appendChild(a); d.appendChild(sr); d.appendChild(dg);
      var kp = document.createElement('div'), kg = kl.g * P_OLCU.kapakPay;
      kp.className = 'p-kapak';
      kp.style.cssText = 'left:' + yz(kl.x - kg / 2) + ';top:' + yz(kl.y - kg * 9 / 32) + ';width:' + yz(kg) + ';--p-egim:' + (kl.egim || 0) + 'deg';
      paketKutu.appendChild(d); paketKutu.appendChild(kp);
      var k = { i: i, kok: d, kapak: kp, dugme: dg, acik: false, url: null, hazir: false };
      paketler[i] = k;
      dg.addEventListener('click', function () { paketDokun(i); });
      etiketYaz(k);
      kapakHazirla(k);
      if (acilan.indexOf(kimlik(i)) >= 0) ac(k, false);
    });
  }
  // canli: dokunuşla açılıyor (paket sallanır, kâğıt kalkar); değilse önceki ziyaretten açık gelir
  function ac(k, canli) {
    if (k.acik) return;
    k.acik = true;
    if (!canli) { k.kok.classList.add('p-hemen'); k.kapak.classList.add('p-hemen'); }
    else if (!SAKIN) k.kok.classList.add('p-aciliyor');
    k.kok.classList.add('p-acildi');
    kapakGoster(k);
    etiketYaz(k);
    var kim = kimlik(k.i);
    if (acilan.indexOf(kim) < 0) { acilan.push(kim); yaz(ANAHTAR, acilan); }
    if (canli) sonra(function () { k.kok.classList.remove('p-aciliyor'); }, 1600);
  }
  function paketDokun(i) {
    var k = paketler[i];
    if (!k || kilitli || bittiMi) return;
    kilitli = true;
    ipucu('');
    videoKilitAc();
    var ilk = !k.acik;
    if (ilk) ac(k, true);
    secilen = i;
    try { if (window.Calar && typeof window.Calar.sec === 'function') window.Calar.sec(i); } catch (e) {}
    sonra(function () { pikabaGec(k); }, ilk ? (SAKIN ? 800 : P_OLCU.acilisSure) : 240);
  }

  /* ---------- Pikap ---------- */
  function pikapYerlesir() {
    var e = P_OLCU.etiket, g = e.g * P_OLCU.etiketPay, c = P_OLCU.kol;
    etiket.style.cssText = 'left:' + yz(e.x - g / 2) + ';top:' + yz(e.y - g * 9 / 32) + ';width:' + yz(g);
    kol.style.cssText = 'left:' + yz(c.x0) + ';top:' + yz(c.y0) + ';width:' + yz(c.x1 - c.x0) + ';height:' + yz(c.y1 - c.y0);
  }
  // Plak kılıfından çıkar, büyüyerek pikaba gider; o sırada pikap sahnesi masanın üstünde belirir (arada kararma olmaz)
  function pikabaGec(k) {
    if (bittiMi) return;
    Durum.koy('pikap');
    if (k.url) etiketResim.src = k.url;
    function yerlesti() {
      if (bittiMi) return;
      if (k.url) etiket.classList.add('p-var');
      masa.classList.remove('p-gorunur', 'p-etkin');
      pikap.classList.add('p-etkin');
      sonra(function () { if (!igneIndi) ipucu('pikap'); }, 500);
    }
    if (SAKIN || typeof k.kapak.animate !== 'function') { pikap.classList.add('p-gorunur'); sonra(yerlesti, 1250); return; }
    var kr = q('.p-kare', pikap).getBoundingClientRect(), ks = k.kapak.getBoundingClientRect(), ku = kutu.getBoundingClientRect();
    var D = P_OLCU.plak.g * kr.width;
    var hx = kr.left - ku.left + P_OLCU.plak.x * kr.width, hy = kr.top - ku.top + P_OLCU.plak.y * kr.height;
    var bx = ks.left - ku.left + ks.width / 2, by = ks.top - ku.top + ks.height / 2;
    var s0 = ks.width * 0.9 / D;
    var u = document.createElement('div'), ic = document.createElement('i');
    u.className = 'p-ucan';
    u.style.width = D.toFixed(1) + 'px'; u.style.height = D.toFixed(1) + 'px';
    u.style.setProperty('--p-etiket-oran', (P_OLCU.etiket.g * P_OLCU.etiketPay / P_OLCU.plak.g * 100).toFixed(2) + '%');
    if (k.url) { var im = new Image(); im.alt = ''; im.src = k.url; ic.appendChild(im); }
    u.appendChild(ic); kutu.appendChild(u);
    function donusum(x, y, s) { return 'translate(' + (x - D / 2).toFixed(1) + 'px,' + (y - D / 2).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')'; }
    var an = u.animate([
      { transform: donusum(bx, by, s0), opacity: 0, offset: 0, easing: 'cubic-bezier(.3, 0, .2, 1)' },
      { transform: donusum(bx + ks.width * 0.42, by, s0), opacity: 1, offset: 0.24, easing: 'cubic-bezier(.45, 0, .15, 1)' },
      { transform: donusum(hx, hy, 1), opacity: 1, offset: 1 }
    ], { duration: 1900, fill: 'forwards' });
    sonra(function () { pikap.classList.add('p-gorunur'); }, 420);
    var indi = false;
    function son() {
      if (indi) return;
      indi = true;
      yerlesti();
      // çizilmiş plak, fotoğraftaki plağın üstünde erir; geriye fotoğraf ve dönen etiket kalır
      try { u.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, delay: 140, fill: 'forwards' }); } catch (e) {}
      sonra(function () { if (u.parentNode) u.parentNode.removeChild(u); }, 760);
    }
    an.onfinish = son;
    sonra(son, 2150);
  }
  function igneKoy() {
    if (igneIndi || bittiMi || !pikap.classList.contains('p-etkin')) return;
    igneIndi = true;
    // şarkı bu dokunuşun içinde başlatılır (tarayıcılar sesi ancak dokunuşla açar)
    try { if (window.Calar && typeof window.Calar.cal === 'function') window.Calar.cal(secilen); } catch (e) {}
    videoKilitAc();
    ipucu('');
    kutu.classList.add('p-igne-indi');
    sonra(function () { kutu.classList.add('p-caliyor'); }, 520);
    sonra(devam, P_OLCU.igneBekle);
  }
  kol.addEventListener('click', igneKoy);

  /* ---------- Pencere: plaktan cama, camdan karlı yola ---------- */
  // iOS: video, bir dokunuşun içinde bir kez oynatılıp durdurulursa sonradan kendiliğinden oynayabilir
  function videoKilitAc() {
    if (kilitAcildi || donen || SAKIN) return;
    kilitAcildi = true;
    [v1, v2].forEach(function (v) {
      try {
        v.muted = true;
        var s = v.play();
        if (s && s.then) s.then(function () { if (!v.__oynuyor) { v.pause(); try { v.currentTime = 0; } catch (e) {} } }, function () {});
      } catch (e) {}
    });
  }
  // Video önce ilk karesiyle (altındaki durağan kareyle aynı) belirir, sonra oynar: geçiş anında görüntü kımıldamaz
  function videoGoster(v, tamam, olmadi) {
    var t0 = Date.now();
    (function bak() {
      if (bittiMi) return;
      if (v.readyState >= 2 && !v.error) {
        try { if (v.currentTime > 0.05) v.currentTime = 0; } catch (e) {}
        v.classList.add('p-gor');
        sonra(tamam, 340);
      } else if (v.__hata || v.error || v.networkState === 3 || Date.now() - t0 > 2200) olmadi();
      else sonra(bak, 60);
    })();
  }
  function videoOynat(v, bitti, olmadi) {
    var basladi = false, kapandi = false, t0 = Date.now(), sonT = -1, durgun = 0;
    v.__oynuyor = true;
    function kapa(fn) { if (kapandi) return; kapandi = true; fn(); }
    try {
      // kalkış videosu 15 saniyelik; biraz hızlı oynar ki açılış uzamasın
      if (v.__hiz) { v.defaultPlaybackRate = v.__hiz; v.playbackRate = v.__hiz; }
      var s = v.play();
      if (s && s.catch) s.catch(function () { if (!basladi) kapa(olmadi); });
    } catch (e) { kapa(olmadi); return; }
    (function bak() {
      if (kapandi || bittiMi) return;
      var t = v.currentTime, d = (v.duration || 8) / (v.__hiz || 1);
      if (!basladi && t > 0.05) basladi = true;
      if (!basladi && Date.now() - t0 > 2000) { kapa(olmadi); return; }
      if (basladi && (v.ended || t >= (v.duration || 8) - 0.06)) { kapa(bitti); return; }
      // takılırsa (ağ, bellek) sonsuza dek beklenmez
      if (basladi) {
        if (t === sonT) durgun += 1; else { durgun = 0; sonT = t; }
        if (durgun > 150 || Date.now() - t0 > d * 1000 + 3500) { kapa(bitti); return; }
      }
      requestAnimationFrame(bak);
    })();
  }
  function devam() {
    if (bittiMi) return;
    if (donen) { bitir(true); return; }
    // ne olursa olsun pencere geçişi en geç 34 saniyede biter (iki video yaklaşık 20 saniye sürer)
    setTimeout(function () { if (!bittiMi) { kYol.classList.add('p-gor'); bitir(false); } }, 34000);
    Durum.koy('cam');
    cam.classList.add('p-gorunur');   // kapsayıcı görünür olur; içindekiler tek tek belirir
    if (SAKIN) { sakinGecis(); return; }
    bolum1();
  }
  // 1. bölüm: kamera plaktan kalkıp pencereye döner
  function bolum1() {
    videoGoster(v1, function () {
      kCam.classList.add('p-gor');   // videonun altında bekler
      // kapak etiketi, kamera kalkarken yumuşakça erir (videodaki plağın etiketi boş)
      etiket.style.transition = 'opacity .9s linear';
      etiket.classList.remove('p-var');
      sonra(function () { pikap.classList.remove('p-gorunur', 'p-etkin'); }, 500);
      videoOynat(v1, bolum2, yedek1);
    }, yedek1);
  }
  // 2. bölüm: kamera cama ilerler, camdan geçip karlı yola çıkar
  function bolum2() {
    if (bittiMi) return;
    // birinci video son karesinde (pencereye bakarak) durur; ikincisi aynı kareyle üstünde belirir, sonra oynar
    videoGoster(v2, function () {
      v1.classList.remove('p-gor');
      videoOynat(v2, sonKare, yedek2);
    }, function () { if (camHazir) v1.classList.remove('p-gor'); yedek2(); });
  }
  function sonKare() {
    if (bittiMi) return;
    kYol.classList.add('p-gor');     // videonun altında: yolun ilk karesi (yol parçasının açılış görüntüsü)
    v2.classList.remove('p-gor');
    sonra(function () { bitir(false); }, 380);
  }
  // Pencere karesi de yoksa: neredeysek oradan yolun ilk karesine yumuşakça geçilir
  function duzGecis() {
    if (bittiMi) return;
    var ustte = v2.classList.contains('p-gor') ? v2 : (v1.classList.contains('p-gor') ? v1 : null);
    etiket.style.transition = 'opacity .8s linear';
    etiket.classList.remove('p-var');
    if (ustte) {
      // video son karesinde duruyor: altına yol karesi konur, video ağır ağır erir
      kYol.classList.add('p-gor');
      ustte.style.transition = 'opacity 1.2s linear';
      ustte.classList.remove('p-gor');
    } else {
      kYol.style.transition = 'opacity 1.3s linear';
      void kYol.offsetWidth;
      kYol.classList.add('p-gor');
    }
    sonra(function () { pikap.classList.remove('p-gorunur', 'p-etkin'); bitir(false); }, 1450);
  }
  // Yedek (birinci video yok ya da oynamadı): pencere karesi pikabın üstünde ağır ağır belirir
  function yedek1() {
    if (bittiMi) return;
    if (!camHazir) { duzGecis(); return; }
    v1.classList.remove('p-gor');
    kCam.style.transition = 'opacity 1.4s linear, transform 2.8s cubic-bezier(.2, .6, .2, 1)';
    kCam.style.transform = 'scale(1.1)';
    void kCam.offsetWidth;
    kCam.classList.add('p-gor');
    kCam.style.transform = 'scale(1)';
    etiket.style.transition = 'opacity .8s linear';
    etiket.classList.remove('p-var');
    sonra(function () { pikap.classList.remove('p-gorunur', 'p-etkin'); }, 1500);
    sonra(bolum2, 2900);
  }
  // Yedek (ikinci video yok ya da oynamadı): cama yaklaşılır, yol camın içinden büyüyerek gelir
  function yedek2() {
    if (bittiMi) return;
    if (!camHazir) { duzGecis(); return; }
    var o = P_OLCU.camOrta;
    kCam.classList.add('p-gor');
    kCam.style.transformOrigin = yz(o.x) + ' ' + yz(o.y);
    kCam.style.transition = 'transform 3s cubic-bezier(.55, 0, .7, .4)';
    void kCam.offsetWidth;
    kCam.style.transform = 'scale(2.6)';
    kYol.style.transition = 'opacity 1.3s linear, transform 2s cubic-bezier(.2, .6, .2, 1)';
    kYol.style.transform = 'scale(1.14)';
    sonra(function () { void kYol.offsetWidth; kYol.classList.add('p-gor'); kYol.style.transform = 'scale(1)'; }, 1500);
    sonra(function () { bitir(false); }, 3650);
  }
  // Hareket azaltma: video ve yaklaşma yok; durağan kareler yumuşakça yer değiştirir
  function sakinGecis() {
    if (!camHazir) { duzGecis(); return; }
    kCam.style.transition = 'opacity .8s linear';
    kYol.style.transition = 'opacity .8s linear';
    kCam.classList.add('p-gor');
    etiket.classList.remove('p-var');
    sonra(function () { pikap.classList.remove('p-gorunur', 'p-etkin'); kYol.classList.add('p-gor'); }, 2000);
    sonra(function () { bitir(false); }, 3000);
  }

  /* ---------- Devir ve kapanış ---------- */
  function kaldir() {
    kutu.hidden = true;
    [v1, v2].forEach(function (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} });
  }
  function sol(sure, gecikme) {
    setTimeout(function () {
      kutu.style.setProperty('--p-sol', (sure / 1000) + 's');
      kutu.classList.add('p-soluyor');
      kok.classList.remove('p-acik');
      setTimeout(kaldir, sure + 80);
    }, gecikme);
  }
  // d: daha önce balkona varmış ziyaretçi (yol doğrudan balkona geçer, katman ağır ağır açılır)
  function bitir(d) {
    if (bittiMi) return;
    bittiMi = true;
    zamanlar.forEach(clearTimeout);
    olay('plak:bitti', { donen: !!d });
    if (!d) Durum.koy('yol');
    sol(d ? 1400 : 600, d ? 280 : 40);
  }
  // Açılış yarıda kesilir (gece yarısına az kaldı, sayfa balkona atladı): katman hemen kalkar
  function kapat() {
    if (bittiMi) return;
    bittiMi = true;
    zamanlar.forEach(clearTimeout);
    olay('plak:bitti', { donen: donen, kesildi: true });
    sol(400, 0);
  }
  var saatBak = setInterval(function () {
    if (bittiMi) { clearInterval(saatBak); return; }
    var k = Saat.kalan();
    if (k > 0 && k <= 70000) kapat();
  }, 400);
  window.addEventListener('durum', function (e) {
    var d = e && e.detail && e.detail.durum;
    if (!bittiMi && (d === 'cekilme' || d === 'balkon')) kapat();
  });

  window.Plak = { acik: function () { return !bittiMi; }, kapat: kapat };
  if (Deneme.yerel) window.Plak.__olcu = P_OLCU;

  /* ---------- Başlangıç ---------- */
  Array.prototype.forEach.call(kutu.querySelectorAll('[data-p-src]'), function (e) { e.src = dosya(e.getAttribute('data-p-src')); });
  kutu.hidden = false;
  pikapYerlesir();
  paketKur();
  masa.classList.add('p-gorunur');
  Durum.koy('plak');
  // Zorunlu görseller (masa ve pikap): biri bile gelmezse (ya da 8 saniyede gelmezse) açılış hiç yapılmaz; karanlık ya da takılı
  // ekran kalmaz, sayfa doğrudan yola geçer. Hepsi gelince masa belirir ve dokunulabilir olur.
  var gerekli = ['manzara/plak-masa.webp', 'manzara/pikap.webp'], gelen = 0;
  // Açık paketlerin fotoğrafı gelmezse kılıf çizimle gösterilir (plak.css: .p-acik-yok)
  (function () {
    var im = new Image();
    im.onerror = function () { kutu.classList.add('p-acik-yok'); };
    im.src = dosya('manzara/plak-masa-acik.webp');
  })();
  function masaHazir() {
    if (bittiMi) return;
    masa.classList.add('p-hazir', 'p-etkin');
    sonra(function () { if (!kilitli) ipucu('masa'); }, 1100);
    if (git === 'pikap' || git === 'cam') yerelAtla();
  }
  gerekli.forEach(function (ad) {
    var im = new Image();
    im.onload = function () { gelen += 1; if (gelen === gerekli.length) masaHazir(); };
    im.onerror = kapat;
    im.src = dosya(ad);
  });
  sonra(function () { if (gelen < gerekli.length) kapat(); }, 45000);
  [v1, v2].forEach(function (v) { v.addEventListener('error', function () { v.__hata = true; }); });
  v1.__hiz = 1.25;
  kCam.addEventListener('load', function () { camHazir = true; });
  if (kCam.complete && kCam.naturalWidth) camHazir = true;

  // Yerel deneme: ?git=pikap doğrudan pikaba, ?git=cam iğne inmiş halde pencere geçişine gider
  function yerelAtla() {
    var ilkPaket = paketler[0];
    if (!ilkPaket) return;
    kilitli = true; secilen = 0;
    ac(ilkPaket, false);
    sonra(function () { pikabaGec(ilkPaket); }, 900);
    if (git === 'cam') sonra(igneKoy, 3600);
  }
})();
