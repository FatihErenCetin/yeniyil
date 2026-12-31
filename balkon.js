/* © 2026 Fatih Eren Çetin. Tüm hakları saklıdır.
   Balkon: orkidenin sağında kar küresi. Kürede savrulan kar ve minik fişekler, 23:59'da 60 saniyelik geri sayım,
   gece yarısı fişekten "2027" (Flow videosu; yedeği durağan kare ve canvas fişekleri), ardından dilek fenerleri.
   Dışarıya: window.Balkon = { hazirla(), gir({ gecis }) }. Her ad b- ile başlar. */
(function () {
  'use strict';
  var kokEl = document.getElementById('balkon');
  if (!kokEl) return;
  var html = document.documentElement;
  var Kare = window.Kare, Saat = window.Saat, Durum = window.Durum, Olcu = window.Olcu, Deneme = window.Deneme || {};
  var SAKIN = !!Kare.sakin;

  /* ---------- BALKON ÖLÇÜLERİ: bu parçanın bütün ayarları tek yerde (kesirler 9:16 karenin kesridir) ---------- */
  var B_OLCU = {
    video: 'manzara/yilbasi.mp4',        // gece yarısı videosu (boşsa hiç denenmez)
    kare2027: 'manzara/balkon-2027.webp', // fişekten 2027, durağan (boşsa yalnız canvas fişekleri)
    canli: 'manzara/balkon-canli.mp4',    // canlı manzara: fotoğrafın döngü videosu (boşsa fotoğraf durağan kalır)
    canliMaske: true,                     // true: videoda ön plan da kıpırdıyor; durağan ön plan kaplaması yerine maske kullanılır (balkon.css)
    onPlan: 'manzara/balkon-on.webp',     // ön plan kaplaması: fenerler bunun arkasından yükselir (boşsa korkuluk çizgisinden kırpılır)
    kalanSatir: true,                     // gökte gece yarısına kalan süre (yalnız rakam: 46:12); son 60 saniyede büyük sayaç devralır
    sayacY: 0.215,                        // geri sayım rakamlarının yüksekliği
    videodanSonra: 6,                     // video bitince durağan 2027 karesinin kaldığı süre (sn)
    kareKal: 10.5,                        // video yokken durağan karenin kaldığı süre (sn)
    // fenerlerin gökte duracağı yerler: [x, y, en (genişliğin kesri), kalkış x'i]; ay (0.76, 0.333) ve çiçekler (y > 0.455) boş kalır
    fenerYer: [[0.215, 0.335, 0.150, 0.27], [0.745, 0.190, 0.118, 0.70], [0.470, 0.135, 0.104, 0.40], [0.585, 0.350, 0.156, 0.665],
      [0.330, 0.215, 0.128, 0.21], [0.840, 0.440, 0.120, 0.76], [0.620, 0.075, 0.090, 0.34]],
    fenerKalkisY: 0.975, fenerIlkEn: 0.178, fenerSure: [17, 21], fenerAra: 2.4,
    fener: { en: 480, boy: 610, alev: [0.5, 0.80] },   // fener.webp
    // çam dalındaki ampuller (hafif kırpışır)
    ampul: [[0.116, 0.866], [0.157, 0.857], [0.032, 0.910], [0.375, 0.859], [0.407, 0.859], [0.463, 0.874], [0.931, 0.875], [0.954, 0.897]],
    kureIc: 0.9, kureTavan: -0.84, kar: 90,
    // küredeki ev: fotoğrafın ev eklenmiş halinden kesilen parçanın yeri { x0, y0, x1, y1 } (1080x1920 karenin kesri); null ise katman hiç kurulmaz
    kureEv: { x0: 0.5926, y0: 0.7833, x1: 0.8185, y1: 0.9104 }, kureEvResim: 'manzara/kure-ev.webp'
  };

  // Yerel deneme: ?bvideo=yok videoyu, ?bkare=yok durağan 2027 karesini yok sayar (yedek yolları görmek için)
  if (Deneme.yerel && Deneme.param) {
    if (Deneme.param('bvideo') === 'yok') B_OLCU.video = '';
    if (Deneme.param('bkare') === 'yok') B_OLCU.kare2027 = '';
    // ?bev=x0,y0,x1,y1 küredeki ev katmanını dener
    var bev = (Deneme.param('bev') || '').split(',').map(Number);
    if (bev.length === 4 && bev.every(function (v) { return v >= 0 && v <= 1; })) B_OLCU.kureEv = { x0: bev[0], y0: bev[1], x1: bev[2], y1: bev[3] };
  }

  function el(id) { return document.getElementById(id); }
  var foto2027 = el('b-2027'), video = el('b-video'), gok = el('b-gok'), onPlanEl = el('b-on'), salla = el('b-salla'),
    kopCam = el('b-kopya-cam'), kopKaide = el('b-kopya-kaide'), kureTuval = el('b-kure-tuval'), kureDugme = el('b-kure'),
    fenerKutu = el('b-fenerler'), dilekKart = el('b-dilek'), dilekYazi = el('b-dilek-yazi'), sayacEl = el('b-sayac'),
    kalanEl = el('b-kalan'), kalanSure = el('b-kalan-sure'), ampulKutu = el('b-ampuller');
  var gx = gok.getContext('2d'), kx = kureTuval.getContext('2d');

  /* ---------- Yardımcılar ---------- */
  function rast(a, b) { if (b === undefined) { b = a; a = 0; } return a + Math.random() * (b - a); }
  function sinirla(v, a, b) { return v < a ? a : v > b ? b : v; }
  function saydam(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  var RENK = ['#ffd98a', '#ff8fa8', '#bfe6ff', '#ff6a5c', '#fff1c8'];
  var FENER_RENK = '#ffae5c';
  var lekeler = {};
  // yumuşak ışık lekesi (renge göre bir kez üretilir)
  function leke(renk) {
    if (lekeler[renk]) return lekeler[renk];
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, saydam(renk, 0.9)); gr.addColorStop(0.35, saydam(renk, 0.36)); gr.addColorStop(1, saydam(renk, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    lekeler[renk] = c; return c;
  }
  var karResmi = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 24;
    var g = c.getContext('2d'), gr = g.createRadialGradient(12, 12, 0, 12, 12, 12);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 24, 24);
    return c;
  })();

  /* ---------- Durum ---------- */
  var hazir = false, girildi = false, kutlandi = false, fenerBasladi = false, atlaIstendi = false, mektupKapandi = false;
  var oncedenAcik = Saat.kalan() > 0;          // sayfa gece yarısından önce açıldı: gece yarısı canlı yaşanır
  var kutlaEn = 0;                              // balkona gece yarısından sonra varıldıysa kutlama bu andan önce başlamaz
  var T = 0;                                    // döngünün saati (sn)
  if (Deneme.yerel && /[?&]bastan(=|&|$)/.test(location.search)) { try { localStorage.removeItem('yeniyil-h-kutlama'); } catch (e) {} }
  var gorulmus = false;
  try { gorulmus = localStorage.getItem('yeniyil-h-kutlama') === '1'; } catch (e) {}

  /* ---------- Ölçü: karenin boyutuna göre her şeyin yeri ---------- */
  var MG = 0, MH = 0, D = 1, KX = 0, KY = 0, KR = 0, TB = 0, SX = 0, SY = 0, zeminY = 0.6, kaideY = 0.97;
  function olc() {
    MG = Kare.MG; MH = Kare.MH; D = Math.min(2, window.devicePixelRatio || 1);
    gok.width = Math.max(1, Math.round(MG * D)); gok.height = Math.max(1, Math.round(MH * D));
    KX = Olcu.kure.x * MG; KY = Olcu.kure.y * MH; KR = Olcu.kure.r * MG;
    zeminY = (Olcu.kureZemin.ust * MH - KY) / KR; kaideY = (Olcu.kureKaide.ust * MH - KY) / KR;
    // sallanan sarmalayıcı: kürenin ve kaidenin kutusu; kaidenin alt ortasından döner
    SX = KX - KR * 1.12; SY = KY - KR * 1.12;
    var sg = KR * 2.24, sb = Olcu.kureKaide.alt * MH - SY;
    salla.style.left = SX + 'px'; salla.style.top = SY + 'px'; salla.style.width = sg + 'px'; salla.style.height = sb + 'px';
    TB = sg;
    kureTuval.style.width = TB + 'px'; kureTuval.style.height = TB + 'px';
    kureTuval.width = Math.max(1, Math.round(TB * D)); kureTuval.height = Math.max(1, Math.round(TB * D));
    // camın ve kaidenin fotoğraftan kesilmiş kopyaları (yalnız sallanırken görünür)
    var cr = KR * 1.04, bs = MG + 'px ' + MH + 'px';
    kopCam.style.left = (KX - cr - SX) + 'px'; kopCam.style.top = (KY - cr - SY) + 'px'; kopCam.style.width = kopCam.style.height = cr * 2 + 'px';
    kopCam.style.backgroundSize = bs; kopCam.style.backgroundPosition = (-(KX - cr)) + 'px ' + (-(KY - cr)) + 'px';
    var kx0 = Olcu.kureKaide.x0 * MG, kx1 = Olcu.kureKaide.x1 * MG, ky0 = KY + KR * 0.72, ky1 = Olcu.kureKaide.alt * MH;
    kopKaide.style.left = (kx0 - SX) + 'px'; kopKaide.style.top = (ky0 - SY) + 'px'; kopKaide.style.width = (kx1 - kx0) + 'px'; kopKaide.style.height = (ky1 - ky0) + 'px';
    kopKaide.style.backgroundSize = bs; kopKaide.style.backgroundPosition = (-kx0) + 'px ' + (-ky0) + 'px';
    // dokunma alanı
    kureDugme.style.left = KX + 'px'; kureDugme.style.top = KY + 'px'; kureDugme.style.width = kureDugme.style.height = Math.max(44, KR * 2.05) + 'px';
    html.style.setProperty('--b-sayac-y', String(B_OLCU.sayacY));
    gokKirli = true;
    evYerlestir();
    for (var i = 0; i < fenerler.length; i++) fenerDugmeYerlestir(fenerler[i], true);
    if (acikFener) dilekYerlestir(acikFener);
  }

  /* ---------- Ampuller: çam dalındaki ışıkların üstünde hafif kırpışan parıltılar ---------- */
  (function () {
    for (var i = 0; i < B_OLCU.ampul.length; i++) {
      var s = document.createElement('span'); s.className = 'b-ampul';
      s.style.left = (B_OLCU.ampul[i][0] * 100) + '%'; s.style.top = (B_OLCU.ampul[i][1] * 100) + '%';
      s.style.animationDuration = (2.6 + (i * 0.73) % 2.2) + 's'; s.style.animationDelay = (-(i * 1.37) % 3) + 's';
      ampulKutu.appendChild(s);
    }
  })();

  /* ---------- Küredeki ev: fotoğrafın ev eklenmiş halinden kesilen parça. Dosya gelmezse hiçbir şey değişmez ----------
     Altta: sallanan sarmalayıcının içinde, cam kopyasının üstünde ve kar/fişek tuvalinin altında (küreyle birlikte sallanır).
     Üstte: kutlamada sarmalayıcı çekildiği için videonun ve 2027 karesinin üstünde duran ikinci kopya. */
  var evAlt = null, evUst = null;
  function evYerlestir() {
    var k = B_OLCU.kureEv;
    if (!evAlt || !k) return;
    var x = k.x0 * MG, y = k.y0 * MH, w = (k.x1 - k.x0) * MG, h = (k.y1 - k.y0) * MH;
    evAlt.style.left = (x - SX) + 'px'; evAlt.style.top = (y - SY) + 'px'; evAlt.style.width = w + 'px'; evAlt.style.height = h + 'px';
    evUst.style.left = x + 'px'; evUst.style.top = y + 'px'; evUst.style.width = w + 'px'; evUst.style.height = h + 'px';
  }
  if (B_OLCU.kureEv && B_OLCU.kureEvResim) {
    var evIm = new Image();
    evIm.onload = function () {
      if (!(evIm.naturalWidth > 0) || evAlt) return;
      evAlt = document.createElement('div'); evAlt.className = 'b-ev';
      evUst = document.createElement('div'); evUst.className = 'b-ev b-ev-ust';
      evAlt.style.backgroundImage = evUst.style.backgroundImage = 'url("' + B_OLCU.kureEvResim + '")';
      salla.insertBefore(evAlt, kureTuval);
      video.parentNode.insertBefore(evUst, video.nextSibling);
      if (hazir) evYerlestir();
    };
    evIm.src = B_OLCU.kureEvResim;
  }

  /* ---------- Kar küresi: içindeki su, taneler ve minik fişekler (birim: kürenin yarıçapı, merkez 0,0) ---------- */
  var taneler = [], OM = 0, UX = 0, UY = 0, E = 0;
  var RI = B_OLCU.kureIc, TAVAN = B_OLCU.kureTavan;
  function zemin(x) { return zeminY + 0.05 * Math.abs(x); }
  function karKur() {
    taneler.length = 0;
    for (var i = 0; i < B_OLCU.kar; i++) {
      var x = rast(-0.72, 0.72), dip = rast(0, 0.16), iri = i % 9 === 0;
      var k = { x: x, y: zemin(x) + dip, vx: 0, vy: 0, b: rast(0.018, 0.03) * (iri ? 1.8 : 1), a: rast(0.5, 0.9) * (iri ? 0.6 : 1), dus: rast(0.1, 0.22),
        faz: rast(6.28), dip: dip, kalk: rast(0.06, 0.6), yatik: true };
      taneler.push(k);
    }
  }
  // taneleri kürenin içine dağıtır (varışta ve hareket azaltılmışken dokunuşta)
  function karDagit(oran) {
    for (var i = 0; i < taneler.length; i++) {
      var k = taneler[i];
      if (Math.random() > oran) continue;
      k.yatik = false; k.x = rast(-0.62, 0.62); k.y = rast(TAVAN + 0.08, zemin(k.x) - 0.05); k.vx = 0; k.vy = 0;
    }
  }
  var kRoket = [], kKiv = [], kPar = [], KF = 0, KFrenk = RENK[0], kSonraki = 0, kSikBitis = 0;
  function kFisek() {
    var x = rast(-0.5, 0.5);
    kRoket.push({ x0: x * 0.35, x1: x, y0: 0.3, y1: rast(-0.6, -0.22), t: 0, sure: rast(0.34, 0.52), renk: RENK[(Math.random() * RENK.length) | 0] });
  }
  function kPatla(x, y, renk) {
    var n = 24 + ((Math.random() * 12) | 0), hiz = rast(0.75, 1.15);
    for (var i = 0; i < n; i++) {
      var a = rast(6.2832), u = Math.random(), v = hiz * (0.3 + 0.7 * Math.sqrt(1 - u * u));
      kKiv.push({ x: x, y: y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, yas: 0, omur: rast(0.85, 1.45), renk: i % 6 === 0 ? '#fff1c8' : renk });
    }
    kPar.push({ x: x, y: y, yas: 0, renk: renk });
    KF = 1; KFrenk = renk;
  }
  function kureCiz(t, dt) {
    var ox = KX - SX, oy = KY - SY, i, k;
    kx.setTransform(D, 0, 0, D, 0, 0);
    kx.clearRect(0, 0, TB, TB);
    kx.save();
    kx.beginPath(); kx.arc(ox, oy, KR * 0.97, 0, 6.2832); kx.clip();
    kx.beginPath(); kx.rect(0, 0, TB, oy + kaideY * KR); kx.clip();

    // minik fişekler: küçük çamın üstünde
    if (girildi && !SAKIN && t >= kSonraki) {
      kFisek();
      if (Math.random() < 0.28) kFisek();   // arada bir çift atış
      kSonraki = t + (t < kSikBitis ? rast(0.35, 0.95) : rast(1.8, 4.2));
    }
    kx.globalCompositeOperation = 'lighter'; kx.lineCap = 'round';
    var rb = Math.max(2.4, KR * 0.07);
    for (i = kRoket.length - 1; i >= 0; i--) {
      var r = kRoket[i]; r.t += dt;
      var q = Math.min(1, r.t / r.sure), e = 1 - (1 - q) * (1 - q), rx = r.x0 + (r.x1 - r.x0) * e, ry = r.y0 + (r.y1 - r.y0) * e;
      // roket: ışıklı baş ve ardında kısa iz
      kx.globalAlpha = 0.7; kx.strokeStyle = '#ffe9bd'; kx.lineWidth = Math.max(1, KR * 0.022);
      kx.beginPath(); kx.moveTo(ox + (rx - (r.x1 - r.x0) * 0.1) * KR, oy + (ry - (r.y1 - r.y0) * 0.1) * KR); kx.lineTo(ox + rx * KR, oy + ry * KR); kx.stroke();
      kx.globalAlpha = 0.9; kx.drawImage(leke('#fff1c8'), ox + rx * KR - rb, oy + ry * KR - rb, rb * 2, rb * 2);
      if (q >= 1) { kPatla(r.x1, r.y1, r.renk); kRoket.splice(i, 1); }
    }
    // patlama anı: ortada kısa, parlak bir ışık
    for (i = kPar.length - 1; i >= 0; i--) {
      var pp = kPar[i]; pp.yas += dt;
      var pq = pp.yas / 0.42;
      if (pq >= 1) { kPar.splice(i, 1); continue; }
      var pr = KR * (0.2 + 0.42 * pq), pc = KR * (0.1 - 0.05 * pq);
      kx.globalAlpha = (1 - pq) * (1 - pq) * 0.85; kx.drawImage(leke(pp.renk), ox + pp.x * KR - pr, oy + pp.y * KR - pr, pr * 2, pr * 2);
      kx.globalAlpha = (1 - pq) * 0.75; kx.drawImage(leke('#fff1c8'), ox + pp.x * KR - pc, oy + pp.y * KR - pc, pc * 2, pc * 2);
    }
    var surt = Math.exp(-dt * 2.6), nb = Math.max(2.2, KR * 0.085), iz = Math.max(1, KR * 0.02);
    for (i = kKiv.length - 1; i >= 0; i--) {
      k = kKiv[i]; k.yas += dt;
      if (k.yas >= k.omur) { kKiv.splice(i, 1); continue; }
      k.vx *= surt; k.vy = k.vy * surt + 0.4 * dt; k.x += k.vx * dt; k.y += k.vy * dt;
      k.px = k.x - (k.x - k.px) * 0.72; k.py = k.y - (k.y - k.py) * 0.72;   // iz, kıvılcımın biraz gerisinden gelir
      var ka = 1 - k.yas / k.omur, ka2 = Math.pow(ka, 1.3);
      kx.globalAlpha = ka2 * 0.8; kx.strokeStyle = k.renk; kx.lineWidth = iz;
      kx.beginPath(); kx.moveTo(ox + k.px * KR, oy + k.py * KR); kx.lineTo(ox + k.x * KR, oy + k.y * KR); kx.stroke();
      kx.globalAlpha = ka2;
      kx.drawImage(leke(k.renk), ox + k.x * KR - nb, oy + k.y * KR - nb, nb * 2, nb * 2);
      kx.globalAlpha = ka; kx.fillStyle = '#fffaf0';
      kx.fillRect(ox + k.x * KR - 0.7, oy + k.y * KR - 0.7, 1.4, 1.4);
    }
    // fişek ışığı camın içine, yerdeki kara ve camın kenarına vurur
    KF *= Math.exp(-dt / 0.45);
    if (KF > 0.02) {
      kx.globalAlpha = KF * 0.42; kx.drawImage(leke(KFrenk), ox - KR * 1.1, oy - KR * 1.1, KR * 2.2, KR * 2.2);
      kx.globalAlpha = KF * 0.5; kx.drawImage(leke(KFrenk), ox - KR * 0.85, oy + zeminY * KR - KR * 0.2, KR * 1.7, KR * 0.62);
      kx.globalAlpha = KF * 0.4; kx.strokeStyle = KFrenk; kx.lineWidth = Math.max(1, KR * 0.035);
      kx.beginPath(); kx.arc(ox, oy, KR * 0.93, 3.5, 5.95); kx.stroke();
    }
    kx.globalCompositeOperation = 'source-over';

    // su kendi kendine durulur
    OM *= Math.exp(-dt / 2.6); UX *= Math.exp(-dt / 0.9); UY *= Math.exp(-dt / 0.9); E *= Math.exp(-dt / 2.3);
    var uy = 1 - Math.exp(-dt * 3.2), sakinSu = E < 0.12 && Math.abs(OM) < 0.5, guc = 0.84 + Math.min(1, KF * 1.5) * 0.16;
    for (i = 0; i < taneler.length; i++) {
      k = taneler[i];
      if (k.yatik) {
        if (E > k.kalk) { k.yatik = false; k.vy = -rast(0.4, 1.4) * Math.min(1.2, E); k.vx = rast(-0.6, 0.6) * E + UX * 0.4; }
      } else if (dt > 0) {
        var r2 = k.x * k.x + k.y * k.y, don = OM * (1.1 - 0.35 * r2);
        var fx = -don * k.y + UX + Math.sin(k.y * 7 + t * 1.7 + k.faz) * E * 0.9;
        var fy = don * k.x + UY + Math.cos(k.x * 6 - t * 1.3 + k.faz * 1.7) * E * 0.9 + k.dus;
        k.vx += (fx - k.vx) * uy; k.vy += (fy - k.vy) * uy;
        k.x += k.vx * dt; k.y += k.vy * dt;
        var d2 = k.x * k.x + k.y * k.y;
        if (d2 > RI * RI) {
          // cam: tane içeri itilir, hızının dışa bakan kısmı geri döner
          var d = Math.sqrt(d2), nx = k.x / d, ny = k.y / d, vn = k.vx * nx + k.vy * ny;
          k.x = nx * RI; k.y = ny * RI;
          if (vn > 0) { k.vx -= vn * 1.3 * nx; k.vy -= vn * 1.3 * ny; }
        }
        if (k.y < TAVAN) { k.y = TAVAN; if (k.vy < 0) k.vy *= -0.3; }
        var z = zemin(k.x) + k.dip;
        if (k.y >= z) {
          k.y = z;
          if (sakinSu) { k.yatik = true; k.vx = 0; k.vy = 0; } else k.vy = -Math.abs(k.vy) * 0.2 - E * 0.15;
        }
      }
      var b = Math.max(0.9, k.b * KR);
      kx.globalAlpha = k.a * guc * (k.yatik ? 0.3 : 1);
      kx.drawImage(karResmi, ox + k.x * KR - b, oy + k.y * KR - b, b * 2, b * 2);
    }
    kx.restore(); kx.globalAlpha = 1;
  }

  /* ---------- Savurma: parmak kürenin üstünde sürüklenir; tek dokunuş küçük bir sarsıntıdır ---------- */
  var surukle = null, hamle = 0, sonSay = 0;
  function kureNoktasi(e) { return [(e.clientX - Kare.ML - KX) / KR, (e.clientY - KY) / KR]; }
  function sallaKure() {
    if (SAKIN) return;
    salla.classList.remove('b-sallaniyor'); void salla.offsetWidth; salla.classList.add('b-sallaniyor');
  }
  salla.addEventListener('animationend', function () { salla.classList.remove('b-sallaniyor'); });
  function savurSay() {
    var simdi = performance.now();
    if (simdi - sonSay < 500) return;
    sonSay = simdi;
    sallaKure();
    kSikBitis = Math.max(kSikBitis, T + 10); kSonraki = Math.min(kSonraki, T + 0.25);
  }
  function sakinDokun() { karKur(); karDagit(0.75); }
  kureDugme.addEventListener('pointerdown', function (e) {
    if (!girildi || html.classList.contains('b-kutlama')) return;
    e.preventDefault();
    try { kureDugme.setPointerCapture(e.pointerId); } catch (_) { /* yakalanamazsa da çalışır */ }
    var p = kureNoktasi(e);
    surukle = { id: e.pointerId, x: p[0], y: p[1], t: e.timeStamp };
    if (SAKIN) { sakinDokun(); return; }
    // dokununca küre hafifçe sarsılır: su kıpırdar, taneler havalanır
    E = Math.min(1.6, E + 0.42); OM += p[0] < 0 ? 0.7 : -0.7; UY = sinirla(UY - 0.8, -3, 3);
    sallaKure();
    kSikBitis = Math.max(kSikBitis, T + 5); kSonraki = Math.min(kSonraki, T + 0.4);
  });
  kureDugme.addEventListener('pointermove', function (e) {
    if (!surukle || e.pointerId !== surukle.id || SAKIN) return;
    var p = kureNoktasi(e), dts = sinirla((e.timeStamp - surukle.t) / 1000, 0.008, 0.08);
    var vx = (p[0] - surukle.x) / dts, vy = (p[1] - surukle.y) / dts;
    var ham = Math.sqrt(vx * vx + vy * vy), h = Math.min(ham, 12);
    if (ham > 12) { vx *= 12 / ham; vy *= 12 / ham; }
    surukle.x = p[0]; surukle.y = p[1]; surukle.t = e.timeStamp;
    if (h < 0.15) return;
    // parmağın merkez çevresindeki dönüşü suyu döndürür, düz çekişi çalkalar
    OM = sinirla(OM + sinirla(p[0] * vy - p[1] * vx, -9, 9) * dts * 1.7, -7, 7);
    UX = sinirla(UX + vx * dts * 1.1, -3, 3); UY = sinirla(UY + vy * dts * 1.1, -3, 3);
    E = Math.min(1.6, E + h * dts * 0.6);
    for (var i = 0; i < taneler.length; i++) {
      var k = taneler[i], dx = k.x - p[0], dy = k.y - p[1], d2 = dx * dx + dy * dy;
      if (d2 < 0.12) { var w = (1 - d2 / 0.12) * 0.3; k.vx += vx * w; k.vy += vy * w; k.yatik = false; }
    }
    hamle += h * dts;
    if (hamle >= 2.2) { hamle = 0; savurSay(); }
  });
  function birak(e) {
    if (!surukle || e.pointerId !== surukle.id) return;
    surukle = null;
    if (hamle >= 0.6) { hamle = 0; savurSay(); }
  }
  kureDugme.addEventListener('pointerup', birak);
  kureDugme.addEventListener('pointercancel', birak);
  kureDugme.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // klavyeden: Boşluk ya da Enter bir savuruştur
  kureDugme.addEventListener('keydown', function (e) {
    if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat || !girildi) return;
    e.preventDefault();
    if (SAKIN) { sakinDokun(); return; }
    OM = sinirla(OM + (OM < 0 ? -4.5 : 4.5), -7, 7); E = Math.min(1.6, E + 1);
    savurSay();
  });
  // Telefonu sallamak da karı savurur: yalnız izin sormadan hareket bilgisi veren cihazlarda dinlenir
  if (window.DeviceMotionEvent && typeof window.DeviceMotionEvent.requestPermission !== 'function') {
    var sonSalla = 0;
    window.addEventListener('devicemotion', function (e) {
      var iv = e.acceleration;
      if (SAKIN || !girildi || !iv || iv.x === null) return;
      var ix = iv.x || 0, iy = iv.y || 0, m = Math.sqrt(ix * ix + iy * iy);
      if (m < 7) return;
      var g = Math.min(1, m / 22);
      UX = sinirla(UX + ix * 0.09, -3, 3); UY = sinirla(UY - iy * 0.09, -3, 3);
      OM = sinirla(OM + (ix > 0 ? 1 : -1) * g * 1.6, -7, 7); E = Math.min(1.6, E + g * 0.5);
      var simdi = performance.now();
      if (simdi - sonSalla > 900) { sonSalla = simdi; savurSay(); }
    }, { passive: true });
  }

  /* ---------- Gök: fişekler (roket, kıvılcım, parlama) ve fenerler aynı canvas'ta; ön plan kaplamasının arkasında ---------- */
  var roketler = [], kivilcim = [], parlamalar = [], sira = [], gokKirli = true;
  function roketAt(fx, fy, boy, renk) {
    var x1 = fx * MG, y1 = fy * MH;
    roketler.push({ x0: x1 + rast(-0.05, 0.05) * MG, y0: (Olcu.ufuk + rast(0.02, 0.07)) * MH, x1: x1, y1: y1, t: 0, sure: rast(0.85, 1.25), boy: boy, renk: renk, px: 0, py: 0 });
  }
  function patla(x, y, boy, renk) {
    var n = Math.round(88 * boy + 20), hiz = boy * MG * 0.52, ikinci = RENK[(RENK.indexOf(renk) + 1 + ((Math.random() * 3) | 0)) % RENK.length];
    for (var i = 0; i < n; i++) {
      var a = rast(6.2832), u = Math.random(), v = hiz * (0.22 + 0.78 * Math.sqrt(1 - u * u));
      kivilcim.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, yas: 0, omur: rast(1.1, 1.9) * (0.8 + boy * 0.3), renk: i % 5 === 0 ? ikinci : renk, kal: rast(1.2, 2.3), faz: rast(6.28) });
    }
    parlamalar.push({ x: x, y: y, r: boy * MG * 0.42, yas: 0, omur: 0.55, renk: renk });
  }
  // Gösteri: [saniye, x, y, büyüklük, renk sırası]. Durağan 2027 karesi ekrandayken yazının üstüne binmesin diye yalnız kenarlarda ve küçük.
  var GOSTERI_TAM = [[0.2, 0.5, 0.2, 1, 0], [0.9, 0.24, 0.29, 0.8, 1], [1.5, 0.76, 0.24, 0.85, 2], [2.3, 0.4, 0.13, 0.7, 4], [2.9, 0.62, 0.36, 0.9, 0],
    [3.6, 0.18, 0.17, 0.75, 3], [4.2, 0.82, 0.13, 0.7, 1], [4.9, 0.5, 0.27, 1.1, 0], [5.4, 0.3, 0.38, 0.7, 2], [6.0, 0.7, 0.3, 0.9, 4],
    [6.5, 0.42, 0.2, 0.8, 1], [7.1, 0.22, 0.26, 0.9, 0], [7.6, 0.78, 0.2, 0.9, 3], [8.1, 0.56, 0.14, 0.8, 2],
    [8.8, 0.34, 0.22, 1.05, 0], [9.0, 0.66, 0.22, 1.05, 0], [9.3, 0.5, 0.15, 1.2, 4]];
  var GOSTERI_KENAR = [[0.8, 0.13, 0.42, 0.5, 1], [1.9, 0.88, 0.44, 0.5, 2], [3.2, 0.17, 0.5, 0.45, 0], [4.4, 0.85, 0.52, 0.45, 4], [5.8, 0.11, 0.45, 0.5, 3],
    [7.0, 0.9, 0.47, 0.5, 0], [8.3, 0.15, 0.52, 0.45, 2], [9.2, 0.87, 0.42, 0.5, 1]];
  function gosteri(kenar) {
    var liste = kenar ? GOSTERI_KENAR : GOSTERI_TAM;
    for (var i = 0; i < liste.length; i++) sira.push({ t: T + liste[i][0], fx: liste[i][1], fy: liste[i][2], boy: liste[i][3], renk: RENK[liste[i][4]] });
    sira.sort(function (a, b) { return a.t - b.t; });
  }

  /* ---------- Dilek fenerleri ---------- */
  var fenerler = [], acikFener = null, fenerResmi = null, fenerIsik = null, fenerEkle = false, ORAN = B_OLCU.fener.boy / B_OLCU.fener.en;
  var dilekler = [];
  (function () {
    var li = kokEl.querySelectorAll('#b-dilekler li');
    for (var i = 0; i < li.length; i++) dilekler.push(li[i].textContent.replace(/\s+/g, ' ').trim());
  })();
  // Yedek fener: fener.webp gelmezse kodla çizilen sade bir kâğıt fener
  function fenerYedek() {
    var c = document.createElement('canvas'); c.width = 240; c.height = 305;
    var g = c.getContext('2d'), gr = g.createLinearGradient(0, 30, 0, 280);
    gr.addColorStop(0, '#b9735f'); gr.addColorStop(0.55, '#f0a56a'); gr.addColorStop(1, '#ffe2a2');
    g.fillStyle = gr; g.beginPath();
    g.moveTo(120, 24); g.bezierCurveTo(215, 32, 232, 150, 182, 262); g.lineTo(58, 262); g.bezierCurveTo(8, 150, 25, 32, 120, 24); g.fill();
    return c;
  }
  // fener.webp saf siyah zeminlidir: siyah saydama çevrilir, kâğıt opak kalır. Pikseller okunamazsa 'lighter' ile çizilir.
  // Kâğıdın içeriden aydınlanmış hali: fenerin biçiminde, alevin çevresinde sıcak bir ışık. Alev parladıkça üstüne eklenir.
  function isikKur(kaynak) {
    try {
      var c = document.createElement('canvas'); c.width = kaynak.width; c.height = kaynak.height;
      var g = c.getContext('2d'), ax = B_OLCU.fener.alev[0] * c.width, ay = B_OLCU.fener.alev[1] * c.height;
      g.drawImage(kaynak, 0, 0);
      g.globalCompositeOperation = 'source-in';
      var gr = g.createRadialGradient(ax, ay, 0, ax, ay, c.height * 0.85);
      gr.addColorStop(0, 'rgba(255,226,164,1)'); gr.addColorStop(0.35, 'rgba(255,172,86,.62)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
      return c;
    } catch (_) { return null; }
  }
  // düzensiz salınım: birbirine katlanmayan üç dalganın toplamı (-1..1)
  function dalga(t, a, b) { return Math.sin(t * 0.43 + a) * 0.5 + Math.sin(t * 0.97 + b) * 0.32 + Math.sin(t * 1.71 + a * 1.9 + b * 0.7) * 0.18; }
  function fenerYukle() {
    fenerResmi = fenerYedek(); fenerIsik = isikKur(fenerResmi);
    var im = new Image();
    im.onload = function () {
      var c = document.createElement('canvas'); c.width = 360; c.height = Math.round((360 * im.naturalHeight) / im.naturalWidth);
      var g = c.getContext('2d');
      g.drawImage(im, 0, 0, c.width, c.height);
      try {
        var v = g.getImageData(0, 0, c.width, c.height), p = v.data;
        for (var i = 0; i < p.length; i += 4) {
          var m = Math.max(p[i], p[i + 1], p[i + 2]), a = Math.min(255, m * 2.4);
          if (a < 1) { p[i + 3] = 0; continue; }
          var k = 255 / a;
          p[i] = Math.min(255, p[i] * k); p[i + 1] = Math.min(255, p[i + 1] * k); p[i + 2] = Math.min(255, p[i + 2] * k); p[i + 3] = a;
        }
        g.putImageData(v, 0, 0);
        fenerEkle = false;
      } catch (_) { fenerEkle = true; }
      fenerResmi = c; fenerIsik = fenerEkle ? null : isikKur(c); gokKirli = true;
    };
    im.src = 'manzara/fener.webp';
  }
  function fenerBasla() {
    if (fenerBasladi) return;
    fenerBasladi = true;
    if (!fenerResmi) fenerYukle();
    var n = dilekler.length, yer = B_OLCU.fenerYer;
    for (var i = 0; i < n; i++) {
      var y = yer[i % yer.length], kat = Math.floor(i / yer.length);
      var f = { i: i, metin: dilekler[i], x0: y[3], y0: B_OLCU.fenerKalkisY, tx: y[0] + kat * 0.04, ty: y[1] + kat * 0.05, s0: B_OLCU.fenerIlkEn, s1: y[2],
        e: SAKIN ? 1 : 0, bekle: SAKIN ? 0 : 0.5 + i * B_OLCU.fenerAra + rast(0, 0.7), sure: rast(B_OLCU.fenerSure[0], B_OLCU.fenerSure[1]),
        faz: rast(6.28), faz2: rast(6.28), yay: rast(-0.035, 0.035), x: y[3], y: B_OLCU.fenerKalkisY, s: B_OLCU.fenerIlkEn, egim: 0, a: 0, parla: 0, dugme: null, dx: -1, dy: -1,
        hiz: rast(0.75, 1.3), hiz2: rast(0.7, 1.25), px: null, vx: 0, alev: 1, alevH: 1, alevT: 0, kx: -9, ky: -9 };
      var d = document.createElement('button');
      d.type = 'button'; d.className = 'b-fener'; d.hidden = true;
      d.setAttribute('aria-label', 'Dilek feneri ' + (i + 1));
      d.addEventListener('click', fenerDokun.bind(null, f));
      fenerKutu.appendChild(d);
      f.dugme = d;
      fenerler.push(f);
    }
    gokKirli = true;
  }
  function fenerGuncelle(f, t, dt) {
    if (f.bekle > 0) { f.bekle -= dt; return; }
    if (f.e < 1) f.e = Math.min(1, f.e + dt / f.sure);
    // yükseliş: yerden ağır ağır kalkar, yerine yaklaşırken iyice yavaşlar (düz kayma yok)
    var e = f.e, kxs = e * e * (3 - 2 * e), ky = 1 - Math.pow(1 - kxs, 1.45), yolda = 1 - ky;
    // süzülme: her fener kendi hızında düzensiz salınır, hepsini birlikte iten ağır bir esinti vardır; yerine varınca da durmaz
    var wx = 0, wy = 0, esinti = 0;
    if (!SAKIN) {
      wx = dalga(t * f.hiz, f.faz, f.faz2); wy = dalga(t * f.hiz2 + 40, f.faz2, f.faz);
      esinti = Math.sin(t * 0.13 + 1.3) * 0.6 + Math.sin(t * 0.071 + f.faz) * 0.4;
    }
    f.x = f.x0 + (f.tx - f.x0) * kxs + Math.sin(e * 3.1416) * f.yay + wx * (0.011 + 0.016 * yolda) + esinti * (0.006 + 0.012 * yolda);
    f.y = f.y0 + (f.ty - f.y0) * ky + wy * (0.0055 + 0.003 * yolda);
    f.s = f.s0 + (f.s1 - f.s0) * ky;
    // eğim yana kayışı izler: fener gittiği yöne hafifçe yatar
    if (f.px === null || dt <= 0) f.px = f.x;
    f.vx += ((dt > 0 ? (f.x - f.px) / dt : 0) - f.vx) * Math.min(1, dt * 3); f.px = f.x;
    f.egim += ((SAKIN ? 0 : sinirla(f.vx * 6, -0.14, 0.14) + wy * 0.012) - f.egim) * Math.min(1, dt * 2.2);
    // alev: çoğu zaman hafif oynar; arada bir kısılır ya da parlar. Çabuk parlar, ağır söner; hiç sönmez.
    if (SAKIN) f.alev = 1;
    else {
      if (t >= f.alevT) {
        var z = Math.random();
        f.alevH = z < 0.12 ? rast(0.5, 0.68) : z > 0.88 ? rast(1.12, 1.28) : rast(0.8, 1.06);
        f.alevT = t + rast(0.07, 0.3);
      }
      f.alev += (f.alevH - f.alev) * Math.min(1, dt * (f.alevH > f.alev ? 16 : 9));
    }
    f.a = Math.min(1, f.a + dt * (SAKIN ? 9 : 1.2));
    f.parla += ((acikFener === f ? 1 : 0) - f.parla) * Math.min(1, dt * 5);
    fenerDugmeYerlestir(f, false);
    // açık dilek kâğıdı fenerle birlikte süzülür
    if (acikFener === f && (Math.abs(f.x * MG - f.kx) > 1 || Math.abs(f.y * MH - f.ky) > 1)) dilekYerlestir(f);
  }
  function fenerDugmeYerlestir(f, zorla) {
    if (!f.dugme || f.bekle > 0) return;
    var w = Math.max(44, f.s * MG), h = Math.max(44, f.s * MG * ORAN), x = f.x * MG, y = f.y * MH;
    // çiçeklerin üstüne çıkınca dokunulur olur
    var dokunulur = f.y < Olcu.cicek.y0 - 0.01;
    if (f.dugme.hidden === dokunulur) f.dugme.hidden = !dokunulur;
    if (!zorla && Math.abs(x - f.dx) < 0.6 && Math.abs(y - f.dy) < 0.6) return;
    f.dx = x; f.dy = y;
    f.dugme.style.width = w + 'px'; f.dugme.style.height = h + 'px';
    f.dugme.style.transform = 'translate(' + (x - w / 2).toFixed(1) + 'px,' + (y - h / 2).toFixed(1) + 'px)';
  }
  function fenerCiz(f, t) {
    if (f.bekle > 0 || f.a < 0.01) return;
    var w = f.s * MG, h = w * ORAN, x = f.x * MG, y = f.y * MH, a = f.a;
    // kaplama yokken: korkuluğun üstünde yavaşça belirir
    if (!onPlanHazir) a *= sinirla((Olcu.korkuluk - 0.02 - f.y) / 0.22, 0, 1);
    if (a < 0.01) return;
    var al = f.alev, r = w * (1.2 + f.parla * 0.5) * (0.9 + 0.16 * al);
    // hale: alevle birlikte soluk alır
    gx.globalCompositeOperation = 'lighter'; gx.globalAlpha = Math.min(1, (0.27 + f.parla * 0.28) * a * al);
    gx.drawImage(leke(FENER_RENK), x - r, y + h * 0.1 - r, r * 2, r * 2);
    gx.save(); gx.translate(x, y); gx.rotate(f.egim);
    gx.globalCompositeOperation = fenerEkle ? 'lighter' : 'source-over'; gx.globalAlpha = a * (0.8 + 0.2 * Math.min(1, al));
    gx.drawImage(fenerResmi, -w / 2, -h / 2, w, h);
    // kâğıt içeriden aydınlanır: alev parladıkça ısınır, kısılınca koyulaşır
    if (fenerIsik && !fenerEkle) {
      gx.globalCompositeOperation = 'lighter'; gx.globalAlpha = sinirla((al - 0.5) * 0.62 + f.parla * 0.12, 0, 0.6) * a;
      gx.drawImage(fenerIsik, -w / 2, -h / 2, w, h);
    }
    // alev: titrek çekirdek ve çevresindeki sıcak ışık
    var ax = (B_OLCU.fener.alev[0] - 0.5) * w + (SAKIN ? 0 : Math.sin(t * 9.1 + f.faz) * w * 0.012), ay = (B_OLCU.fener.alev[1] - 0.5) * h;
    var ar = w * (0.2 + f.parla * 0.08) * (0.78 + 0.3 * al), cr = w * 0.085 * (0.7 + 0.4 * al);
    gx.globalCompositeOperation = 'lighter'; gx.globalAlpha = Math.min(1, (0.46 + f.parla * 0.3) * a * al);
    gx.drawImage(leke('#ffd9a0'), ax - ar, ay - ar, ar * 2, ar * 2);
    gx.globalAlpha = Math.min(1, 0.55 * a * al);
    gx.drawImage(leke('#fff1c8'), ax - cr, ay - cr * 1.25, cr * 2, cr * 2.5);
    gx.restore();
  }
  function fenerDokun(f, e) {
    if (e) e.stopPropagation();
    if (acikFener === f) dilekKapat(); else dilekAc(f);
  }
  function dilekYerlestir(f) {
    var w = dilekKart.offsetWidth, h = dilekKart.offsetHeight, fx = f.x * MG;
    // karenin ekranda görünen kısmı
    var sol = Math.max(0, -Kare.ML) + 12, sag = Math.min(MG, Kare.W - Kare.ML) - 12;
    var x = sinirla(fx - w / 2, sol, Math.max(sol, sag - w));
    var y = Math.min(f.y * MH + f.s * MG * ORAN * 0.5 + 16, MH - h - 20);
    f.kx = fx; f.ky = f.y * MH;
    dilekKart.style.left = x.toFixed(1) + 'px'; dilekKart.style.top = y.toFixed(1) + 'px';
    dilekKart.style.setProperty('--b-ipx', sinirla(fx - x, 10, w - 10).toFixed(1) + 'px');
  }
  function dilekAc(f) {
    acikFener = f;
    dilekYazi.textContent = f.metin;
    dilekYerlestir(f);
    dilekKart.classList.add('b-acik');
  }
  function dilekKapat() {
    if (!acikFener) return;
    acikFener = null;
    dilekKart.classList.remove('b-acik');
  }
  dilekKart.addEventListener('click', function (e) { e.stopPropagation(); dilekKapat(); });
  document.addEventListener('pointerdown', function (e) {
    if (!acikFener) return;
    var h = e.target;
    if (h && h.closest && (h.closest('.b-fener') || h.closest('.b-dilek'))) return;
    dilekKapat();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') dilekKapat(); });

  function gokCiz(t, dt) {
    var i, bos = !fenerler.length && !kivilcim.length && !roketler.length && !parlamalar.length && !sira.length;
    if (bos && !gokKirli) return;
    gx.setTransform(D, 0, 0, D, 0, 0);
    gx.clearRect(0, 0, MG, MH);
    gokKirli = !bos;
    if (bos) return;
    while (sira.length && sira[0].t <= t) { var s = sira.shift(); roketAt(s.fx, s.fy, s.boy, s.renk); }
    gx.save();
    // kaplama yokken fenerler ve fişekler çam dallarının üst kenarında kesilir
    if (!onPlanHazir) { gx.beginPath(); gx.rect(0, 0, MG, Olcu.korkuluk * MH); gx.clip(); }

    // fenerler: küçükler (uzaktakiler) önce
    if (fenerler.length) {
      for (i = 0; i < fenerler.length; i++) fenerGuncelle(fenerler[i], t, dt);
      var sirali = fenerler.slice().sort(function (a, b) { return a.s - b.s; });
      for (i = 0; i < sirali.length; i++) fenerCiz(sirali[i], t);
    }

    // fişekler
    gx.globalCompositeOperation = 'lighter'; gx.lineCap = 'round';
    for (i = parlamalar.length - 1; i >= 0; i--) {
      var p = parlamalar[i]; p.yas += dt;
      if (p.yas >= p.omur) { parlamalar.splice(i, 1); continue; }
      var pk = p.yas / p.omur, pr = p.r * (0.6 + pk * 0.8);
      gx.globalAlpha = (1 - pk) * 0.55; gx.drawImage(leke(p.renk), p.x - pr, p.y - pr, pr * 2, pr * 2);
    }
    for (i = roketler.length - 1; i >= 0; i--) {
      var r = roketler[i]; r.t += dt;
      var q = Math.min(1, r.t / r.sure), e = 1 - (1 - q) * (1 - q), x = r.x0 + (r.x1 - r.x0) * e, y = r.y0 + (r.y1 - r.y0) * e;
      if (r.t > dt) {
        gx.globalAlpha = 0.8 * (1 - q * 0.5); gx.strokeStyle = '#ffe9bd'; gx.lineWidth = 1.5;
        gx.beginPath(); gx.moveTo(r.px, r.py); gx.lineTo(x, y); gx.stroke();
      }
      r.px = x - (x - r.px) * 0.6; r.py = y - (y - r.py) * 0.6;
      if (r.t <= dt) { r.px = x; r.py = y; }
      if (q >= 1) { patla(r.x1, r.y1, r.boy, r.renk); roketler.splice(i, 1); }
    }
    var surt = Math.exp(-dt * 1.6), cek = MG * 0.1 * dt;
    for (i = kivilcim.length - 1; i >= 0; i--) {
      var k = kivilcim[i]; k.yas += dt;
      if (k.yas >= k.omur) { kivilcim.splice(i, 1); continue; }
      k.vx *= surt; k.vy = k.vy * surt + cek; k.x += k.vx * dt; k.y += k.vy * dt;
      var ka = 1 - k.yas / k.omur;
      gx.globalAlpha = Math.pow(ka, 1.5) * (0.75 + 0.25 * Math.sin(t * 22 + k.faz));
      gx.strokeStyle = k.renk; gx.lineWidth = k.kal;
      gx.beginPath(); gx.moveTo(k.x - k.vx * 0.085, k.y - k.vy * 0.085); gx.lineTo(k.x, k.y); gx.stroke();
    }
    gx.restore(); gx.globalAlpha = 1; gx.globalCompositeOperation = 'source-over';
  }

  /* ---------- Geri sayım: 23:59:00'dan gece yarısına ---------- */
  var sonSayi = -1;
  function sayacYaz(n, kisa) {
    if (n === sonSayi) return;
    sonSayi = n;
    var eski = sayacEl.querySelector('.b-sayi:not(.b-cik)');
    if (eski) { eski.classList.add('b-cik'); setTimeout(function () { if (eski.parentNode) eski.parentNode.removeChild(eski); }, 260); }
    var s = document.createElement('span');
    s.className = 'b-sayi' + (n <= 10 ? ' b-son' : '');
    s.setAttribute('data-metin', 'geri sayım');
    s.textContent = String(n);
    sayacEl.appendChild(s);
    sayacEl.hidden = false;
    sayacEl.setAttribute('aria-label', kisa ? String(n) : 'Yeni yıla ' + n + ' saniye');
  }
  function sayacKapat() {
    if (sonSayi === -1) return;
    sonSayi = -1;
    var hepsi = sayacEl.querySelectorAll('.b-sayi');
    for (var i = 0; i < hepsi.length; i++) hepsi[i].classList.add('b-cik');
    setTimeout(function () { if (sonSayi === -1) { sayacEl.textContent = ''; sayacEl.hidden = true; } }, 560);
  }

  /* ---------- Gece yarısından sonra gelen: geri sayım bittiği için 5'ten geri sayılır, sonra kutlama başlar ---------- */
  var kisaSayim = false, sonGercekSayim = 0;
  function kisaSay() {
    if (kisaSayim || kutlandi) return;
    kisaSayim = true;
    videoHazirla();
    var n = 5;
    (function adim() {
      if (kutlandi) return;
      if (n <= 0) { kutla(); return; }
      sayacYaz(n, true);
      n--;
      setTimeout(adim, 1000);
    })();
  }

  /* ---------- Gece yarısı: fişekten 2027. Ana yol Flow videosu; yedeği durağan kare ve canvas fişekleri ---------- */
  var videoYuklendi = false, videoIstendi = false, kare2027Hazir = false, onPlanHazir = false;
  function videoHazirla() {
    if (videoIstendi || !B_OLCU.video || SAKIN) return;
    videoIstendi = true;
    video.muted = true; video.defaultMuted = true;
    video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', '');
    video.addEventListener('loadeddata', function () { videoYuklendi = true; });
    video.addEventListener('error', function () { videoYuklendi = false; B_OLCU.video = ''; });
    video.preload = 'auto';
    video.src = B_OLCU.video;
    try { video.load(); } catch (e) {}
  }
  if (B_OLCU.kare2027) {
    foto2027.onload = function () { kare2027Hazir = true; };
    foto2027.onerror = function () { kare2027Hazir = false; foto2027.hidden = true; };
    foto2027.hidden = false;
    foto2027.src = B_OLCU.kare2027;
  }
  if (B_OLCU.onPlan) {
    onPlanEl.onload = function () { onPlanHazir = true; onPlanEl.hidden = false; gokKirli = true; };
    onPlanEl.onerror = function () { onPlanHazir = false; onPlanEl.hidden = true; };
    onPlanEl.src = B_OLCU.onPlan;
  }
  function kutla() {
    if (kutlandi) return;
    kutlandi = true;
    try { localStorage.setItem('yeniyil-h-kutlama', '1'); } catch (e) {}
    sayacKapat(); dilekKapat();
    kSikBitis = T + 30;
    if (B_OLCU.video && !SAKIN) { videoHazirla(); videoOynat(); } else kareGoster(false);
  }
  function videoOynat() {
    var bitti = false, basladi = false, z1 = 0, z2 = 0;
    function son(oynadi) {
      if (bitti) return;
      bitti = true; clearTimeout(z1); clearTimeout(z2);
      video.onended = null;
      if (oynadi) {
        // video son karesinde kalır; altına durağan 2027 karesi gelir, sonra video çekilir
        kareGoster(true);
        setTimeout(function () { video.classList.remove('b-gorunur'); }, kare2027Hazir ? 350 : 0);
      } else {
        video.classList.remove('b-gorunur');
        try { video.pause(); } catch (e) {}
        kareGoster(false);
      }
    }
    video.onended = function () { son(true); };
    // 2 sn içinde ilerlemezse yedeğe düşer
    z1 = setTimeout(function () { if (!basladi && !(video.currentTime > 0.05)) son(false); }, 2000);
    z2 = setTimeout(function () { son(video.currentTime > 1); }, 16000);
    function goster() {
      if (bitti || basladi) return;
      basladi = true;
      html.classList.add('b-kutlama');
      video.classList.add('b-gorunur');
    }
    video.addEventListener('playing', goster, { once: true });
    video.addEventListener('timeupdate', function () { if (video.currentTime > 0.03) goster(); }, { once: true });
    try {
      video.currentTime = 0;
      var p = video.play();
      if (p && p.catch) p.catch(function () { if (!basladi) son(false); });
    } catch (e) { son(false); }
  }
  // videodanSonra: video oynadıysa durağan kare kısa süre kalır; oynamadıysa canvas fişekleri eşlik eder
  function kareGoster(videodanSonra) {
    html.classList.add('b-kutlama');
    var kal = videodanSonra ? B_OLCU.videodanSonra : B_OLCU.kareKal;
    if (kare2027Hazir) {
      // videonun son karesinin altına hemen gelir (video çekilirken gece karesi görünmesin); çekilirken yumuşak solar
      if (videodanSonra) { foto2027.style.transition = 'none'; foto2027.classList.add('b-gorunur'); void foto2027.offsetWidth; foto2027.style.transition = ''; }
      else foto2027.classList.add('b-gorunur');
    } else if (videodanSonra) kal = 0.2;
    if (!videodanSonra && !SAKIN) gosteri(kare2027Hazir);
    setTimeout(function () {
      // gece karesine yumuşak dönüş: önce kaplama ve küre geri gelir, sonra 2027 karesi çekilir
      html.classList.remove('b-kutlama');
      foto2027.classList.remove('b-gorunur');
      setTimeout(fenerBasla, kare2027Hazir && !SAKIN ? 1700 : 300);
    }, kal * 1000);
  }

  /* ---------- Saat: geri sayımı, gece yarısını ve balkona zamanında varmayı izler ---------- */
  function ikiHane(n) { return (n < 10 ? '0' : '') + n; }
  function saatBak() {
    var k = Saat.kalan();
    // 23:58:50: sayfa hâlâ yoldaysa balkona geçilir, geri sayım kaçmasın
    if (k > 0 && k <= 70000 && !girildi && !atlaIstendi) {
      atlaIstendi = true;
      var atladi = false;
      if (window.Yol && typeof window.Yol.atla === 'function') { try { window.Yol.atla(); atladi = true; } catch (e) {} }
      if (!atladi) gir({ gecis: false });
      else setTimeout(function () { if (!girildi) gir({ gecis: false }); }, 7000);
    }
    if (k > 0 && k <= 62000) videoHazirla();
    if (k > 0 && k <= 60000 && !kutlandi) {
      sayacYaz(Math.ceil(k / 1000));
      sonGercekSayim = performance.now();
      if (k <= 5000 && !mektupKapandi) {
        mektupKapandi = true;
        try { if (window.Mektup2 && typeof window.Mektup2.kapat === 'function') window.Mektup2.kapat(); } catch (e) {}
      }
    } else if (sonSayi !== -1 && !kisaSayim) sayacKapat();
    // sekme gizliyken kutlama başlamaz; geri dönülünce başlar
    if (k <= 0 && girildi && !kutlandi && !kisaSayim && !document.hidden && performance.now() >= kutlaEn) {
      // geri sayım az önce canlı bittiyse kutlama hemen başlar; sonradan gelene 5'ten geri sayılır
      if (sonGercekSayim && performance.now() - sonGercekSayim < 3000) kutla(); else kisaSay();
    }
    if (B_OLCU.kalanSatir && girildi) {
      if (k > 60000) {
        var sn = Math.floor(k / 1000);
        var sa = Math.floor(sn / 3600);
        kalanSure.textContent = (sa > 0 ? sa + ':' : '') + ikiHane(Math.floor(sn / 60) % 60) + ':' + ikiHane(sn % 60);
        kalanEl.hidden = false;
      } else kalanEl.hidden = true;
    }
  }
  setInterval(saatBak, 250);

  /* ---------- Baştan oynat: kaydı sil, sayfayı adres parametreleri olmadan yeniden aç ---------- */
  var bastanDugme = document.getElementById('b-bastan');
  if (bastanDugme) {
    bastanDugme.addEventListener('click', function () {
      try { localStorage.removeItem('yeniyil-h'); } catch (e) {}
      try { location.replace(location.pathname); } catch (e) { location.reload(); }
    });
  }

  /* ---------- Döngü: sekme gizliyken durur ---------- */
  var kareNo = 0, sonT = 0, calisiyor = false;
  function dongu(simdi) {
    if (!calisiyor) return;
    var t = simdi / 1000, dt = Math.min(0.05, sonT ? Math.max(0, t - sonT) : 0.016);
    sonT = t; T = t;
    kureCiz(t, SAKIN ? 0 : dt);
    gokCiz(t, dt);
    kareNo = requestAnimationFrame(dongu);
  }
  function calistir() { if (calisiyor || document.hidden || !hazir) return; calisiyor = true; sonT = 0; kareNo = requestAnimationFrame(dongu); }
  function durdur() { calisiyor = false; cancelAnimationFrame(kareNo); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) durdur(); else calistir(); });
  window.addEventListener('kare:boyut', function () { if (hazir) olc(); });

  /* ---------- Dışarıya açılan iki çağrı ---------- */
  // hazirla: fotoğrafı altta görünür yapar (Yol, geri çekilme başlarken çağırır)
  function hazirla() {
    if (hazir) return;
    hazir = true;
    T = performance.now() / 1000;
    olc();
    karKur();
    fenerYukle();
    kokEl.classList.add('b-hazir');
    calistir();
  }
  /* ---------- Canlı manzara: fotoğrafın döngü videosu (deniz, şehir ışıkları, kar, orkide) ----------
     İlk ve son karesi fotoğrafla aynıdır; sessiz ve döngülüdür, dokunuş gerekmez. Oynamazsa (düşük güç kipi, ağ) fotoğraf kalır. */
  var canli = el('b-canli'), canliIstendi = false;
  function canliOynat() {
    try { var s = canli.play(); if (s && s.catch) s.catch(function () {}); } catch (e) {}
  }
  function canliBasla() {
    if (canliIstendi || !canli || !B_OLCU.canli || SAKIN) return;
    canliIstendi = true;
    canli.muted = true; canli.defaultMuted = true; canli.loop = true;
    canli.setAttribute('muted', ''); canli.setAttribute('playsinline', ''); canli.setAttribute('webkit-playsinline', '');
    canli.addEventListener('playing', function () {
      canli.classList.add('b-gorunur');
      if (B_OLCU.canliMaske) html.classList.add('b-canli-maske');
    });
    canli.addEventListener('error', function () {
      canli.classList.remove('b-gorunur');
      html.classList.remove('b-canli-maske');
    });
    canli.preload = 'auto';
    canli.src = B_OLCU.canli;
    canliOynat();
  }
  // sekme gizliyken durur, geri dönülünce sürer
  document.addEventListener('visibilitychange', function () {
    if (!canliIstendi) return;
    if (document.hidden) { try { canli.pause(); } catch (e) {} } else canliOynat();
  });

  // gir: geri çekilme bitti; küre canlanır, dokunma açılır, saat izlenir
  function gir(secenek) {
    if (girildi) return;
    hazirla();
    girildi = true;
    T = performance.now() / 1000;
    Durum.koy('balkon');
    kokEl.setAttribute('aria-hidden', 'false');
    kSikBitis = T + 40; kSonraki = T + 0.3;
    if (!SAKIN) {
      // varışta kar hâlâ havada: geri çekilmenin sarsıntısı
      karDagit(secenek && secenek.gecis ? 0.6 : 0.3);
      E = secenek && secenek.gecis ? 1 : 0.5; OM = 1.4;
    }
    kutlaEn = Saat.kalan() <= 0 ? performance.now() + 2000 : 0;
    // video balkona varınca yüklenmeye başlar (gece yarısı sonrası daha önce görüldüyse gerekmez)
    videoHazirla();
    canliBasla();
    if (Deneme.git === 'fener') { kutlandi = true; fenerBasla(); }
    saatBak();
  }
  window.Balkon = { hazirla: hazirla, gir: gir };
  // Yerel deneme: Balkon.__dene('kutla' | 'fener' | 'savur' | 'sayac', n)
  if (Deneme.yerel) {
    window.Balkon.__dene = function (ad, n) {
      if (ad === 'kutla') { kutlandi = false; kutla(); }
      if (ad === 'fener') { kutlandi = true; fenerBasla(); }
      if (ad === 'savur') { OM = 5; E = 1.5; savurSay(); }
      if (ad === 'sayac') sayacYaz(n || 10);
      if (ad === 'dilek') { if (fenerler[n || 0]) dilekAc(fenerler[n || 0]); }
      return { girildi: girildi, kutlandi: kutlandi, fener: fenerler.length, video: videoYuklendi, kare: kare2027Hazir, on: onPlanHazir };
    };
  }

  // Tek başına deneme (belgede #yol yok) ya da yerelde doğrudan balkona atlama
  if (!document.getElementById('yol')) gir({ gecis: false });
  else if (Deneme.git === 'balkon' || Deneme.git === 'fener' || Deneme.git === 'mektup2') {
    setTimeout(function () {
      if (girildi) return;
      if (window.Yol && typeof window.Yol.atla === 'function') {
        try { window.Yol.atla(); } catch (e) {}
        setTimeout(function () { if (!girildi) gir({ gecis: false }); }, 7000);
      } else gir({ gecis: false });
    }, 900);
  }
})();
