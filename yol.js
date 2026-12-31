/* © 2026 Fatih Eren Çetin. Tüm hakları saklıdır.
   Yol: ışıklı orman yolu, açıklıktaki çam, ağaçtan çıkan mektup, fişek gösterisi, dönüp evi görme ve kürenin camından çıkış.
   Sıra: (Plak) → yol → agac → mektup1 → gosteri → donus → cekilme → (Balkon) balkon. */
(() => {
  'use strict';

  const yol = document.getElementById('yol');
  if (!yol) return;

  const kok = document.documentElement;
  const SAKIN = kok.classList.contains('sakin');
  const Deneme = window.Deneme || {};
  const Durum = window.Durum || { al: () => kok.getAttribute('data-durum') || '', koy: (ad) => kok.setAttribute('data-durum', ad) };
  const $ = (s, el) => (el || document).querySelector(s);
  const sinirla = (v, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v));
  const ara = (a, b, t) => a + (b - a) * t;
  const dilim = (p, a, b) => sinirla((p - a) / (b - a));
  const rast = (a, b) => (b === undefined ? Math.random() * (a === undefined ? 1 : a) : a + Math.random() * (b - a));
  const yum = {
    cik: (t) => 1 - Math.pow(1 - t, 3),
    gir: (t) => t * t * t,
    ikisi: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    yumusak: (t) => t * t * (3 - 2 * t),
  };

  /* Yürüyüş kareleri: manzara/yuruyus/001.webp … (gerçek yürüyüş videolarından). İlk kare ışıkları yanmış yolun,
     son kare sönük açıklığın kendisidir; geçiş bölümünde kaydırmaya göre oynatılır. Kare sayısı tek yerde: Y_YURUYUS_KARE.
     Dizinin son karesi bulunamazsa eski 96 karelik dizi denenir; o da yoksa (ya da kareler zamanında yüklenemezse)
     geçiş CSS ile yapılır. Yerelde ?yuruyus=0 CSS geçişini, ?yuruyus=96 o sayıdaki diziyi dener. */
  const Y_YURUYUS_KARE = 192;
  const yerelKare = Deneme.yerel && Deneme.param ? Deneme.param('yuruyus') : null;
  const KARE_ADAY = (SAKIN ? [] : yerelKare !== null && yerelKare !== '' ? [parseInt(yerelKare, 10) || 0] : Y_YURUYUS_KARE === 96 ? [96] : [Y_YURUYUS_KARE, 96]).filter((n) => n > 1);
  let KARE_SAYISI = 0;                 // son kare yoklanınca dolar
  let kareYok = !KARE_ADAY.length;     // kare dizisi hiç yok: CSS geçişi

  /* ---------- Fotoğrafların ölçüleri (karenin kesri: x soldan, y üstten) ---------- */
  const OLCU = {
    yildiz: [0.50, 0.323],   // ağacın tepesindeki yıldızın ortası
    taban: [0.505, 0.771],   // ağacın kara bastığı yer
    en: 0.38,                // ağacın en geniş yeri
    ufuk: 0.60,              // uzak tepeler: kıvılcımlar bunun altına inmez, fişekler buradan yükselir
    gok: 0.31,               // bunun üstü bomboş gök: fişekler burada açar
    kacis: [0.50, 0.49],     // yol karesinde yolun kaybolduğu nokta (yol.css'te de %50 %49)
    zarfCikis: [0.505, 0.70],// zarfın ağaçtan çıktığı yer
    kureOlcek: 0.235,        // geri çekilmenin sonunda sahnenin ölçeği (kare eni × ölçek ≥ kürenin çapı)
    kureDip: 0.893,          // ağacın dibinin küredeki kar zemininde oturduğu yer (balkon fotoğrafının kesri)
  };
  /* kaydırmanın bölümleri (0-1): ışıklar, yürüyüş, ağacın yanması */
  const BOLUM = { isik: [0, 0.2], yuru: [0.205, 0.845], agac: [0.86, 0.99] };
  const KAYIT = 'yeniyil-h';

  const sahne = $('.y-sahne', yol), delik = $('.y-delik', yol), kap = $('.y-kap', yol), cam = $('.y-cam', yol);
  const cv = $('.y-ates', yol), cx = cv.getContext('2d');
  const kv = $('.y-kar', yol), kx = kv.getContext('2d');
  const yv = $('.y-yuruyus', yol), yx = yv.getContext('2d');
  const bl = document.createElement('canvas'), bx = bl.getContext('2d');   // ışık halesi için küçültülmüş kopya
  const mektupEl = $('.y-mektup', yol), kutu = $('.y-kutu', yol), kagit = $('.y-kagit', yol), okuma = $('.y-okuma', yol);
  const kapak = $('.y-zarf-kapak', yol), zarfDugme = $('.y-zarf-dugme', yol), kapatDugme = $('.y-kapat', yol);

  let W = 0, H = 0, UF = 0, D = 1, KD = 1, MG = 0, ML = 0;
  let kalite = 1, bitti = false, basladi = false, kilit = false, yandi = false;

  /* ---------- Renkler: tek kaynak ortak.css ---------- */
  const oku = (ad) => getComputedStyle(kok).getPropertyValue(ad).trim();
  const R = { oz: '#fff6e0', beyaz: '#ffffff', altin: '#ffd98a', gul: '#ff8fa8', buz: '#bfe6ff', kor: '#ff6a5c' };
  const renkMi = (s) => /^#[0-9a-f]{6}$/i.test(s);
  function renkleriOku() {
    for (const ad of ['altin', 'gul', 'buz', 'kor']) { const v = oku('--f-' + ad); if (renkMi(v)) R[ad] = v; }
  }
  function saydam(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  const resimler = new Map();
  function resim(anahtar, duraklar) {
    let c = resimler.get(anahtar);
    if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const d of duraklar) gr.addColorStop(d[0], d[1]);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    resimler.set(anahtar, c);
    return c;
  }
  // kıvılcım: beyaz özlü; hale: yumuşak ışık; duman: patlamadan kalan pus; kar: yakın taneler bulanık
  const benek = (renk) => resim('b' + renk, [[0, 'rgba(255,255,255,1)'], [0.1, 'rgba(255,255,255,.9)'], [0.26, saydam(renk, 1)], [0.58, saydam(renk, 0.42)], [1, saydam(renk, 0)]]);
  const hale = (renk) => resim('h' + renk, [[0, saydam(renk, 0.85)], [0.35, saydam(renk, 0.34)], [1, saydam(renk, 0)]]);
  const dumanResmi = () => resim('duman', [[0, 'rgba(170,182,216,.5)'], [0.5, 'rgba(146,160,198,.22)'], [1, 'rgba(146,160,198,0)']]);
  const karTanesi = () => resim('kar', [[0, 'rgba(255,255,255,1)'], [0.42, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]);
  const karPusu = () => resim('karpus', [[0, 'rgba(255,255,255,.5)'], [0.5, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']]);

  /* ---------- Ölçü ---------- */
  // Fotoğraftaki bir nokta (karenin kesri) sahnede nereye düşer
  const gor = (fx, fy) => [ML + fx * MG, fy * H];
  // Gösterideki yatay yer (0-1): telefonda ekranın eni, geniş ekranda kutunun biraz dışına taşan bir aralık
  const gx = (fx) => (W > MG ? ML + MG * (0.5 + (fx - 0.5) * 1.3) : fx * W);
  const yildizYeri = () => gor(OLCU.yildiz[0], OLCU.yildiz[1]);
  const yazilan = {};
  function yaz(ad, deger) { if (yazilan[ad] !== deger) { yazilan[ad] = deger; kok.style.setProperty(ad, deger); } }
  const siniflar = {};
  function sinif(ad, acik) { if (siniflar[ad] !== acik) { siniflar[ad] = acik; kok.classList.toggle(ad, acik); } }

  function boyut() {
    const w = sahne.clientWidth || window.innerWidth, h = sahne.clientHeight || window.innerHeight;
    if (w === W && Math.abs(h - H) < 2) return false;
    W = w; H = h; UF = H * OLCU.ufuk;
    // fotoğraf kutusu: sahne yüksekliğinde, 9:16. Dar ekranda yanlardan taşar, geniş ekranda ortada durur.
    MG = (H * 9) / 16; ML = (W - MG) * 0.5;
    kok.style.setProperty('--y-mg', MG.toFixed(1) + 'px'); kok.style.setProperty('--y-ml', ML.toFixed(1) + 'px');
    D = Math.min(window.devicePixelRatio || 1, 2);
    if (W * H * D * D > 2.6e6) D = Math.sqrt(2.6e6 / (W * H));
    cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    bl.width = Math.ceil(cv.width / 6); bl.height = Math.ceil(cv.height / 6);
    KD = Math.min(window.devicePixelRatio || 1, 1.5);
    kv.width = Math.round(W * KD); kv.height = Math.round(H * KD);
    // yürüyüş karelerinin tuvali: kutunun eni kadar (en çok karelerin iki katı)
    const yg = Math.max(2, Math.round(Math.min(MG * Math.min(window.devicePixelRatio || 1, 2), 972)));
    yv.width = yg; yv.height = Math.round((yg * 16) / 9); sonCizim = ''; yur.kirli = true;
    karKur();
    if (mek.durum && mek.durum < 5) mektupOlc();
    sonP = -1;
    if (kilit) ciz(1, 1, true);
    return true;
  }

  /* ---------- Fişek motoru ---------- */
  const MAKS = 3200;
  const parcalar = [];
  const roketler = [];
  const dumanlar = [];
  let F = 0, sonF = -1;

  // Patlamanın ışığı sahneye vurur: gök, kar, yazı ve kâğıt bu renkle aydınlanır
  function parlat(renk, guc) {
    if (guc < F * 0.8) return;
    F = Math.max(F, guc);
    kok.style.setProperty('--y-pr', renk);
  }
  function koy(p) { if (parcalar.length < MAKS) parcalar.push(p); }
  const duran = (x, y, im, renk, boy, omur, am) => ({ x: x, y: y, vx: 0, vy: 0, s: 0, g: 0, gd: 0, tut: 9, yas: 0, omur: omur, boy: boy, im: im, renk: renk, pir: 0, faz: 0, iz: 0, izSay: 0, am: am || 1, _a: 0, roket: true });
  // Sürtünmeyle yavaşlayan parça hedefe "v0 / s" uzaklıkta durur: hız = hedef × s
  function parca(x, y, hx, hy, renk, o) {
    const s = o.s || 2.8;
    koy({ x: x, y: y, vx: hx * s, vy: hy * s, s: s, g: o.g || 0, gd: o.gd === undefined ? 60 : o.gd, tut: o.tut === undefined ? 1.4 : o.tut,
      yas: 0, omur: o.omur || 3, boy: o.boy || 3, im: benek(renk), renk: renk, pir: o.pir || 0, faz: Math.random() * 6.28,
      iz: o.iz || 0, izSay: 0, am: 1, _a: 0, kor: true });
  }
  function ozParla(x, y, Rr, renk, isik) {
    koy(duran(x, y, hale(R.oz), renk, Rr * 0.4, 0.36));
    koy(duran(x, y, hale(renk), renk, Rr * 2.4, 1.05, 0.22));
    // patlamadan kalan duman rüzgârla ağır ağır sürüklenir, sonraki patlamanın ışığında görünür
    if (dumanlar.length < 16 && Rr > 46) for (let i = 0; i < 3; i++) dumanlar.push({ x: x + rast(-0.4, 0.4) * Rr, y: y + rast(-0.35, 0.35) * Rr, r: Rr * rast(0.5, 0.95), yas: 0, omur: rast(6, 9.5), vx: rast(3, 12), vy: rast(-7, -1) });
    parlat(renk, sinirla(Rr / 150, 0.25, 0.8) * (isik === undefined ? 1 : isik));
  }
  // Küre biçimli fişek. Kasımpatı iz bırakır, şakayık iki renklidir, söğüt ve altın yağmuru sarkar.
  function patlaKure(x, y, Rr, o) {
    const adet = Math.round((o.adet || 120) * kalite), olcek = sinirla(Rr / 130, 0.6, 1.3);
    for (let i = 0; i < adet; i++) {
      const u = Math.random() * 2 - 1, q = Math.random() * 6.2832, r = Math.sqrt(1 - u * u), m = Rr * rast(0.93, 1);
      parca(x, y, Math.cos(q) * r * m, Math.sin(q) * r * m, o.renk, {
        s: o.s || rast(2.2, 2.6), omur: rast(o.omur || 2.7, (o.omur || 2.7) + 1), tut: o.tut === undefined ? 1 : o.tut,
        g: o.g || 7, gd: o.gd || 48, boy: (o.boy || 2.9) * olcek, pir: o.pir || rast(4, 9), iz: o.iz || 0,
      });
    }
    if (o.renk2) {
      const ic = Math.round(adet * 0.42);
      for (let i = 0; i < ic; i++) {
        const u = Math.random() * 2 - 1, q = Math.random() * 6.2832, r = Math.sqrt(1 - u * u), m = Rr * 0.46 * rast(0.9, 1);
        parca(x, y, Math.cos(q) * r * m, Math.sin(q) * r * m, o.renk2, { s: rast(2.6, 3), omur: rast(2.2, 3.1), tut: 1.1, g: 7, gd: 46, boy: 3.2 * olcek, pir: rast(5, 9) });
      }
    }
    ozParla(x, y, Rr, o.renk, o.isik);
  }
  const TURLER = {
    kasimpati: () => ({ renk: R.altin, adet: 110, omur: 2.9, iz: 0.07, boy: 2.6 }),
    sakayik: () => ({ renk: R.gul, renk2: R.oz, adet: 96, boy: 3.4 }),
    sogut: () => ({ renk: R.altin, adet: 64, s: 1.5, omur: 4.1, tut: 0.2, g: 18, gd: 30, iz: 0.05, boy: 2.3, pir: 14 }),
    yagmur: () => ({ renk: R.altin, renk2: R.oz, adet: 120, s: 1.35, omur: 4.6, tut: 0.3, g: 15, gd: 28, iz: 0.045, boy: 2.5, pir: 16 }),
  };
  function patla(o) {
    const a = (TURLER[o.tur] || TURLER.kasimpati)();
    if (o.renk) a.renk = R[o.renk] || o.renk;
    if (o.cok) a.adet = Math.max(12, Math.round(a.adet * o.cok));
    a.isik = o.isik;
    patlaKure(o.x, o.y, o.R, a);
  }
  // Fişeği uzak tepelerin ardından (ya da verilen yerden) hedefe yollar; varınca patlar
  function at(o) {
    if (SAKIN) { sakinPatla(o); return; }
    const x0 = o.x0 === undefined ? o.x + rast(-34, 34) : o.x0;
    let y0 = o.y0;
    if (y0 === undefined) {
      y0 = UF - 3;
      // ağacın arkasına denk gelen fişek ağacın önünden geçmesin: ağacın o hizadaki tepesinden çıkar
      const s = yildizYeri(), u = Math.abs(x0 - s[0]) / (OLCU.en * MG * 0.5);
      if (u < 1) y0 = Math.min(y0, s[1] + u * (OLCU.taban[1] * H - s[1]) - 6);
    }
    roketler.push({ x0: x0, y0: y0, x: x0, y: y0, tx: o.x, ty: o.y, t: 0, sure: o.sure || sinirla((y0 - o.y) / 520, 0.55, 1.2), o: o });
  }
  const cizgiler = {};
  // Hareket azaltılmışken: patlamayı görünmeden ileri sar, açılmış halini tek karede çiz
  function sakinPatla(o) {
    parcalar.length = 0; dumanlar.length = 0;
    patla(o);
    for (let adim = 0; adim < 50; adim++) for (const p of parcalar) {
      const k = Math.exp(-p.s * 0.03); p.vx *= k; p.vy *= k; p.x += p.vx * 0.03; p.y += p.vy * 0.03;
    }
    cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, H); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 1;
    for (const p of parcalar) if (p.omur > 1 && p.y < UF) cx.drawImage(p.im, p.x - p.boy, p.y - p.boy, p.boy * 2, p.boy * 2);
    parcalar.length = 0; dumanlar.length = 0; F = 0;
  }

  /* ---------- Kar: üç derinlik, hafif rüzgâr. Ağaçtaki ışıltılar da bu tuvalde. ---------- */
  const taneler = [], isiltilar = [];
  function karKur() {
    taneler.length = 0;
    if (!W) return;
    const alan = sinirla((W * H) / (390 * 844), 0.7, 2.4), az = kalite < 0.75 ? 0.7 : 1;
    const adet = [Math.round(84 * alan * az), Math.round(44 * alan * az), Math.round(13 * alan * az)];
    for (let k = 0; k < 3; k++) for (let i = 0; i < adet[k]; i++) {
      taneler.push({ k: k, x: rast(W), y: rast(H),
        r: k === 0 ? rast(0.8, 1.4) : k === 1 ? rast(1.5, 2.5) : rast(4.5, 8.5),
        vy: k === 0 ? rast(13, 23) : k === 1 ? rast(29, 46) : rast(66, 104),
        sal: rast(6.28), sh: rast(0.5, 1.5), sg: (k === 0 ? 5 : k === 1 ? 11 : 24) * rast(0.6, 1.2),
        a: k === 0 ? rast(0.4, 0.7) : k === 1 ? rast(0.55, 0.9) : rast(0.2, 0.36) });
    }
  }
  function isilti(x, y, boy, omur, renk) { if (isiltilar.length < 220) isiltilar.push({ x: x, y: y, vy: rast(-9, 4), vx: rast(-5, 5), yas: 0, omur: omur, boy: boy, im: benek(renk || R.altin), faz: rast(6.28) }); }
  function karCiz(dt, t) {
    kx.setTransform(KD, 0, 0, KD, 0, 0);
    kx.globalCompositeOperation = 'source-over'; kx.clearRect(0, 0, W, H);
    const ruzgar = 9 + 13 * Math.sin(t * 0.13), tane = karTanesi(), pus = karPusu();
    for (const p of taneler) {
      p.y += p.vy * dt; p.x += (ruzgar * (0.4 + p.k * 0.5) + Math.cos(t * p.sh + p.sal) * p.sg) * dt;
      if (p.y > H + 10) { p.y = -10; p.x = rast(W); }
      if (p.x > W + 10) p.x = -10; else if (p.x < -10) p.x = W + 10;
      const b = p.r * 1.7;
      kx.globalAlpha = p.a; kx.drawImage(p.k === 2 ? pus : tane, p.x - b, p.y - b, b * 2, b * 2);
    }
    if (!isiltilar.length) { kx.globalAlpha = 1; return; }
    kx.globalCompositeOperation = 'lighter';
    // ağaçta ışıklarla birlikte tırmanan ışıltılar, yıldızın ve zarfın çakımı
    for (let i = isiltilar.length - 1; i >= 0; i--) {
      const p = isiltilar[i]; p.yas += dt;
      if (p.yas >= p.omur) { isiltilar[i] = isiltilar[isiltilar.length - 1]; isiltilar.pop(); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const u = p.yas / p.omur, a = Math.min(1, p.yas / 0.08) * (1 - u) * (0.6 + 0.4 * Math.sin(p.yas * 17 + p.faz)), b = p.boy * (0.7 + 0.3 * (1 - u));
      kx.globalAlpha = sinirla(a); kx.drawImage(p.im, p.x - b, p.y - b, b * 2, b * 2);
    }
    kx.globalAlpha = 1;
  }

  /* ---------- Yürüyüş kareleri: sayfa açılınca yüklenmeye başlar (aynı anda en çok 6), geçişte kaydırmaya göre çizilir ----------
     Sıra: önce her 8 karede bir (iskelet: yolun her yeri kabaca hazır olur), sonra o an bakılan yere en yakın kareler. */
  const kareler = [];
  const yur = { hedef: 0, poz: 0, kip: '', kirli: false };   // kip: '' belirsiz · 'kare' kare dizisi · 'css' yedek geçiş
  const ESZAMAN = 6, ISKELET = 8;
  let yuklenen = 0, ucan = 0, odak = 0, sonCizim = '';
  const kareHazir = (im) => !!(im && im.__tamam);
  const kareAdi = (i) => 'manzara/yuruyus/' + ('00' + (i + 1)).slice(-3) + '.webp';
  function kareIste(i, yeniden) {
    const im = new Image();
    kareler[i] = im; ucan++;
    im.decoding = 'async';
    im.onload = () => { ucan--; im.__tamam = im.naturalWidth > 0; if (im.__tamam) yuklenen++; yur.kirli = true; kareDoldur(); };
    // gelmeyen kare bir kez daha denenir; yine gelmezse komşuları harmanlanır
    im.onerror = () => { ucan--; if (!yeniden) setTimeout(() => { if (!bitti && !kareHazir(kareler[i])) kareIste(i, true); }, 1500); kareDoldur(); };
    im.src = kareAdi(i);
  }
  function siradakiKare() {
    let en = -1, enP = Infinity;
    for (let i = 0; i < KARE_SAYISI; i++) {
      if (kareler[i]) continue;
      // öndeki kareler arkadakilerden önce; iskelet kareleri hepsinden önce
      const d = i - odak, p = (i % ISKELET === 0 || i === KARE_SAYISI - 1 ? 0 : 1e4) + (d >= 0 ? d : -d * 2);
      if (p < enP) { enP = p; en = i; }
    }
    return en;
  }
  function kareDoldur() {
    while (ucan < ESZAMAN) { const i = siradakiKare(); if (i < 0) return; kareIste(i); }
  }
  // dizinin son karesi yoklanır: varsa kare sayısı odur; yoksa sıradaki aday denenir
  function kareleriYukle(k) {
    k = k || 0;
    if (KARE_SAYISI || bitti) return;
    if (k >= KARE_ADAY.length) { kareYok = true; return; }
    const n = KARE_ADAY[k], im = new Image();
    im.decoding = 'async';
    im.onload = () => {
      if (KARE_SAYISI) return;
      if (!(im.naturalWidth > 0)) { kareleriYukle(k + 1); return; }
      KARE_SAYISI = n; kareler[n - 1] = im; im.__tamam = true; yuklenen = 1; sonP = -1;
      kareDoldur();
    };
    im.onerror = () => kareleriYukle(k + 1);
    im.src = kareAdi(n - 1);
  }
  function kareBas(im, alfa) {
    // kutuya "cover" sığdır (kareler de kutu da 9:16; oran tutmazsa ortadan kırpılır)
    const kw = im.naturalWidth, kh = im.naturalHeight, o = Math.max(yv.width / kw, yv.height / kh);
    const gw = kw * o, gh = kh * o;
    yx.globalAlpha = alfa;
    yx.drawImage(im, (yv.width - gw) / 2, (yv.height - gh) / 2, gw, gh);
  }
  // kesirli konum: yüklü en yakın iki kare (çoğu zaman komşu kareler) harmanlanır, yavaş kaydırmada takılma görünmez
  function kareCiz(poz) {
    const N = KARE_SAYISI, i0 = Math.min(N - 1, Math.floor(poz));
    let a = i0, b = i0 + 1;
    while (a >= 0 && !kareHazir(kareler[a])) a--;
    while (b < N && !kareHazir(kareler[b])) b++;
    if (a < 0) { if (b >= N) return false; a = b; b = N; }
    let f = b < N ? sinirla((poz - a) / (b - a)) : 0;
    if (f < 0.02) f = 0;
    if (f > 0.98) { a = b; f = 0; }
    const anahtar = a + ':' + (f ? b + ':' + Math.round(f * 40) : '');
    if (anahtar === sonCizim) return true;
    sonCizim = anahtar;
    yx.imageSmoothingEnabled = true; yx.imageSmoothingQuality = 'high';
    kareBas(kareler[a], 1);
    if (f) kareBas(kareler[b], f);
    yx.globalAlpha = 1;
    return true;
  }
  // konum hedefe her karede yumuşakça yaklaşır (ani atlama olmaz)
  function yuruyusGuncelle(dt) {
    if (yur.kip !== 'kare') return;
    // kaydırma durunca en yakın tam kareye otur: iki karenin üst üste binmiş hali (çift görüntü) ekranda kalmaz
    if (yur.hedef === yur.sonHedef) yur.bekle = (yur.bekle || 0) + dt; else { yur.bekle = 0; yur.sonHedef = yur.hedef; }
    const hedef = yur.bekle > 0.14 ? Math.round(yur.hedef) : yur.hedef;
    const fark = hedef - yur.poz;
    if (fark === 0 && !yur.kirli) return;
    yur.poz = Math.abs(fark) < 0.01 ? hedef : yur.poz + fark * (1 - Math.exp(-dt * 9));
    yuruyusCiz();
  }
  function yuruyusCiz() {
    const N = KARE_SAYISI, poz = yur.poz, gg = poz / (N - 1), icte = poz > 0 && poz < N - 1;
    yur.kirli = false;
    yaz('--y-go', gg.toFixed(3));
    sinif('y-yuruyor', icte); sinif('y-acik', poz >= N - 1); sinif('y-kareli', icte);
    // kareler üstte ve saydamsız; altta ilk yarıda ışıklı yol, ikinci yarıda sönük açıklık bekler.
    // Dizinin ilk ve son anında tuval çekilir: net durağan görsel (aynı kare) görünür.
    yaz('--y-yo', '1'); yaz('--y-yop', gg < 0.5 ? '1' : '0');
    yaz('--y-ao', '1'); yaz('--y-ar', gg < 0.5 ? '1px' : '99999px'); yaz('--y-af', gg < 0.5 ? '0px' : '99998px');
    yaz('--y-ke', '0'); yaz('--y-bob', '0px');
    // tuval ilk ve son karede açılıp kapanır: altındaki durağan görselle aynı an olduğu için sıçrama olmaz;
    // kaydırma durunca konum tam kareye oturduğundan, dururken ya net durağan görsel ya da tek bir kare görünür
    yaz('--y-yk', (icte && kareCiz(poz) ? sinirla(Math.min(poz, N - 1 - poz)) : 0).toFixed(3));
  }

  /* ---------- Kaydırma: ışıklar, yürüyüş, ağacın yanması ---------- */
  let sonP = -1;
  const agac = { hedef: 0, dolu: 0 };
  function kaydir() {
    if (kilit) return;
    const maks = Math.max(1, yol.offsetHeight - window.innerHeight);
    const p = sinirla(window.scrollY / maks);
    if (p === sonP) return;
    sonP = p;
    ciz(dilim(p, BOLUM.isik[0], BOLUM.isik[1]), dilim(p, BOLUM.yuru[0], BOLUM.yuru[1]));
    agac.hedef = dilim(p, BOLUM.agac[0], BOLUM.agac[1]);
  }
  // py: yoldaki ışıklar (0-1) · g: yoldan açıklığa yürüyüş (0-1) · hemen: yumuşatmadan o ana geç
  function ciz(py, g, hemen) {
    yaz('--y-yr', (py < 0.1 ? ara(158, 128, dilim(py, 0.02, 0.1)) : 128 * (1 - dilim(py, 0.1, 0.9))).toFixed(1) + '%');
    yaz('--y-bas', (1 - dilim(py, 0.05, 0.22)).toFixed(3));
    yaz('--y-ys', (dilim(py, 0.3, 0.46) * (1 - dilim(py, 0.8, 0.96))).toFixed(3));
    // başlığın arkasındaki koyuluk yolun sonuna doğru çekilir (yürüyüşün ilk karesi düz fotoğraftır)
    yaz('--y-ust', (1 - dilim(py, 0.5, 0.97)).toFixed(3));
    if (SAKIN) { yaz('--y-go', g.toFixed(3)); sinif('y-yuruyor', g > 0 && g < 1); sinif('y-acik', g >= 1); return; }
    if (KARE_SAYISI) {
      // kip: geçişe girerken yeterince kare yüklüyse kare dizisi oynar, değilse (yedek) CSS geçişi
      const yeter = yuklenen >= Math.min(Math.ceil(KARE_SAYISI / ISKELET) + 1, KARE_SAYISI);
      if (yur.kip === 'css' && (g <= 0 || g >= 1)) yur.kip = '';
      if (!yur.kip) yur.kip = yeter ? 'kare' : (g > 0 && g < 1 ? 'css' : '');
      if (yur.kip === 'kare') {
        // kaydırma → kare: bölümün başında ve sonunda hafifçe yumuşar
        yur.hedef = (0.45 * g + 0.55 * yum.yumusak(g)) * (KARE_SAYISI - 1);
        odak = Math.round(yur.hedef);
        yur.kirli = true;
        if (hemen) { yur.poz = yur.hedef; yuruyusCiz(); }
        return;
      }
    }
    yaz('--y-go', g.toFixed(3));
    sinif('y-yuruyor', g > 0 && g < 1); sinif('y-acik', g >= 1); sinif('y-kareli', false);
    // yol karesi kaçış noktasına doğru büyür: ileri yürüme (kare dizisi varken ışıklar yanarken büyümez: ilk kare düz fotoğraf)
    yaz('--y-yo', ((1 + (kareYok ? 0.12 : 0) * py) * (1 + 2.9 * Math.pow(g, 1.7))).toFixed(4));
    yaz('--y-yop', (1 - dilim(g, 0.82, 0.96)).toFixed(3));
    // açıklık: yolun ucundaki aralıktan büyüyen çemberin içinde, kendi karesi 0.55'ten 1'e yaklaşarak gelir.
    // Çember, küçülmüş karenin kenarını geçmez; kare tam boyuna vardıktan sonra ekranı kaplayana dek açılır.
    const s = 0.55 + 0.45 * yum.yumusak(dilim(g, 0, 0.62));
    yaz('--y-ao', s.toFixed(4));
    const Rr = g < 0.62 ? MG * 0.47 * s * Math.pow(yum.yumusak(g / 0.62), 1.25) : MG * (0.47 + 1.15 * Math.pow((g - 0.62) / 0.34, 1.4));
    const tuy = Math.min(Rr * 0.5, MG * 0.3);
    yaz('--y-ar', Math.max(1, Rr).toFixed(1) + 'px'); yaz('--y-af', Math.max(0, Rr - tuy).toFixed(1) + 'px');
    // yanlardan geçen ağaçlar ve adım sallantısı
    yaz('--y-ke', (Math.sin(Math.PI * g) * 0.62).toFixed(3));
    yaz('--y-bob', (Math.sin(g * 36) * 3 * Math.sin(Math.PI * g)).toFixed(2) + 'px');
  }

  /* ---------- Ağaç: yaklaştıkça ışıklar tabandan tepeye çıkar ---------- */
  function agacGuncelle(dt) {
    if (yandi) return;
    const once = agac.dolu;
    // ışıklar ancak açıklığa varınca yanmaya başlar (yürüyüş kareleri hâlâ oynuyorsa bekler);
    // hızlı kaydırılsa da bir anda yanmaz: tırmanmaları zaman alır
    const hedef = yur.kip === 'kare' && yur.poz < KARE_SAYISI - 1.5 ? 0 : agac.hedef;
    agac.dolu += sinirla(hedef - agac.dolu, -dt / 0.45, dt / 1.25);
    if (agac.dolu === once) return;
    // ışığın vardığı yükseklik: önce yerdeki kar ısınır, sonra ışıklar dallardan yıldıza tırmanır
    const cizgi = ara(1.12, OLCU.yildiz[1] - 0.02, 1 - Math.pow(1 - agac.dolu, 1.6));
    yaz('--y-am', (cizgi * 100).toFixed(2) + '%');
    const u = (OLCU.taban[1] - cizgi) / (OLCU.taban[1] - OLCU.yildiz[1]);
    if (!SAKIN && u > 0 && u < 1 && agac.dolu > once) {
      // ışıltılar ağacın çevresinde dönerek çıkar
      const t = gor(OLCU.taban[0], OLCU.taban[1]), s = yildizYeri(), yari = (OLCU.en * MG * 0.5) * (1 - u) * 0.92 + 3;
      for (let i = 0; i < 2; i++) {
        const q = u * 44 + i * 3.1416, on = 0.6 + 0.4 * Math.cos(q);
        isilti(ara(t[0], s[0], u) + Math.sin(q) * yari + rast(-3, 3), ara(t[1], s[1], u) + rast(-4, 4), (2.6 + rast(2.4)) * on, rast(0.5, 1.2), i ? R.oz : R.altin);
      }
    }
    if (agac.dolu >= 0.999) agacYandi(false, 'mektup');
  }
  // Kaydırma biter: sayfa tek ekran olur, sahne yerinde kalır
  function kilitle() {
    if (kilit) return;
    kilit = true;
    kok.classList.add('y-kilit');
    window.scrollTo(0, 0);
  }
  let zaman = 0;
  function agacYandi(sessiz, sonra) {
    if (yandi) return;
    yandi = true; agac.dolu = 1;
    ciz(1, 1, true);
    yaz('--y-am', '0%');
    kok.classList.add('y-yandi');
    kilitle();
    Durum.koy('agac');
    filmHazirla();   // bitiş videoları mektup okunurken yüklenir
    if (!sessiz && !SAKIN) {
      // yıldız yanar
      const s = yildizYeri();
      koy(duran(s[0], s[1], hale(R.oz), R.altin, 64, 0.9));
      koy(duran(s[0], s[1], hale(R.altin), R.altin, 190, 1.7, 0.5));
      for (let i = 0; i < 26; i++) { const q = rast(6.28), m = rast(4, 46); isilti(s[0] + Math.cos(q) * m, s[1] + Math.sin(q) * m, rast(2.5, 5.5), rast(0.6, 1.5), i % 3 ? R.altin : R.oz); }
      parlat(R.altin, 0.7);
    }
    clearTimeout(zaman);
    if (sonra === 'mektup') zaman = setTimeout(mektupCik, sessiz ? 500 : 1900);
    else if (sonra === 'gosteri') zaman = setTimeout(gosteriBasla, 400);
    else if (sonra === 'donus') zaman = setTimeout(() => donusBasla(), 400);
    else if (sonra === 'cekilme') zaman = setTimeout(() => donusBasla('cikis'), 400);
  }

  /* ---------- Mektup: zarf ağacın dibinden çıkar, öne gelir, açılır; kâğıt çıkar ve okunur ---------- */
  // durum 0: yok · 1: geliyor · 2: önde bekliyor · 3: açılıyor · 4: okunuyor · 5: kapanıyor
  const mek = { durum: 0, t: 0, dokunuldu: false };
  const mYaz = (ad, deger) => mektupEl.style.setProperty(ad, deger);
  function mektupOlc() {
    const eh = mektupEl.clientHeight || H;
    // zarfın oranı fotoğraftaki zarfınki (en / boy = 1,41)
    const zw = Math.min(W * 0.86, 432), zh = zw / 1.41, zt = eh * 0.5 - zh * 0.36;
    const kw = Math.min(W - 28, 480);
    mYaz('--y-zw', zw.toFixed(1) + 'px'); mYaz('--y-zh', zh.toFixed(1) + 'px'); mYaz('--y-zt', zt.toFixed(1) + 'px'); mYaz('--y-kw', kw + 'px');
    const kh = kagit.offsetHeight;
    // kısa mektup ekranın ortasında durur; uzunsa üstten başlar ve kap içinde kayar (üstte ses düğmesine yer kalır)
    const okuUst = kh + 150 <= eh ? Math.max(62, (eh - kh - 84) / 2) : 62;
    mYaz('--y-ku', okuUst.toFixed(1) + 'px');
    // zarfın içindeyken: zarfın enine sığacak kadar küçük, yalnızca üst bölümü görünür
    const s0 = (zw - 30) / kw, h0 = Math.min(kh, (0.8 * zh) / s0);
    mek.zw = zw; mek.zh = zh; mek.zt = zt; mek.kh = kh; mek.eh = eh; mek.s0 = s0; mek.h0 = h0;
    mek.icDy = zt + zh * 0.16 - okuUst;
  }
  function mektupCik() {
    if (mek.durum || bitti || cek.aktif || don.aktif) return;
    Durum.koy('mektup1');
    mektupEl.hidden = false;
    mektupOlc();
    if (SAKIN) { mek.durum = 4; mektupEl.classList.add('y-okunuyor'); okuma.scrollTop = 0; return; }
    // başlangıç: ağacın dibinde, küçük ve hafif yatık
    const c = gor(OLCU.zarfCikis[0], OLCU.zarfCikis[1]);
    kutu.classList.remove('y-geliyor');
    mYaz('--y-tx', (c[0] - W / 2).toFixed(1) + 'px'); mYaz('--y-ty', (c[1] - (mek.zt + mek.zh * 0.5)).toFixed(1) + 'px');
    mYaz('--y-ko', '0.07'); mYaz('--y-kd', '-16deg'); mYaz('--y-kop', '0');
    mYaz('--y-ka', '0deg'); mYaz('--y-ms', '1'); mYaz('--y-mo', '1'); mYaz('--y-zy', '0px');
    mYaz('--y-ky', mek.icDy.toFixed(1) + 'px'); mYaz('--y-ks', mek.s0.toFixed(4)); mYaz('--y-kes', (mek.kh - mek.h0).toFixed(1) + 'px');
    kapak.classList.remove('y-kalkik');
    void kutu.offsetWidth;
    kutu.classList.add('y-geliyor');
    mYaz('--y-tx', '0px'); mYaz('--y-ty', '0px'); mYaz('--y-ko', '1'); mYaz('--y-kd', '0deg'); mYaz('--y-kop', '1');
    // çıkarken ağacın dibinde ışıltı
    for (let i = 0; i < 16; i++) isilti(c[0] + rast(-30, 30), c[1] + rast(-22, 26), rast(2.2, 4.8), rast(0.7, 1.7), i % 2 ? R.altin : R.oz);
    mek.durum = 1; mek.t = 0; mek.dokunuldu = false;
  }
  function mektupGuncelle(dt) {
    if (mek.durum === 1) { mek.t += dt; if (mek.t >= 2.15) { mek.durum = 2; mek.t = 0; kutu.classList.remove('y-geliyor'); } return; }
    if (mek.durum === 2) {
      mek.t += dt;
      if (mek.t >= 1.1 || mek.dokunuldu) { mek.durum = 3; mek.t = 0; mektupEl.classList.add('y-aciliyor'); }
      return;
    }
    if (mek.durum !== 3) return;
    mek.t += dt;
    const t = mek.t, zh = mek.zh;
    // mühür kalkar, kapak açılır
    mYaz('--y-ms', (1 + Math.sin(dilim(t, 0, 0.45) * Math.PI) * 0.18 - dilim(t, 0.25, 0.55) * 0.6).toFixed(3));
    mYaz('--y-mo', (1 - dilim(t, 0.25, 0.55)).toFixed(2));
    const ka = yum.ikisi(dilim(t, 0.35, 1.25)) * 180;
    mYaz('--y-ka', ka.toFixed(1) + 'deg'); kapak.classList.toggle('y-kalkik', ka > 90);
    // kâğıt zarftan yükselir, sonra okuma yerine gelirken büyür; zarf aşağı çekilir
    const c = yum.ikisi(dilim(t, 1.05, 2.2)), d = yum.ikisi(dilim(t, 2.1, 3.5));
    mYaz('--y-ky', ara(mek.icDy - zh * 0.62 * c, 0, d).toFixed(1) + 'px');
    mYaz('--y-ks', ara(mek.s0, 1, d).toFixed(4));
    mYaz('--y-kes', ara(mek.kh - mek.h0, 0, d).toFixed(1) + 'px');
    mYaz('--y-zy', (yum.gir(dilim(t, 2.1, 3.3)) * (mek.eh - mek.zt + zh * 0.8 + 30)).toFixed(1) + 'px');
    if (t >= 3.55) { mek.durum = 4; mektupEl.classList.remove('y-aciliyor'); mektupEl.classList.add('y-okunuyor'); okuma.scrollTop = 0; }
  }
  function mektupKapat() {
    if (mek.durum !== 4) return;
    mek.durum = 5;
    mektupEl.classList.add('y-kapaniyor');
    setTimeout(() => { mektupEl.hidden = true; if (!bitti && !cek.aktif && !don.aktif) gosteriBasla(); }, SAKIN ? 0 : 720);
  }
  zarfDugme.addEventListener('click', (e) => { e.stopPropagation(); mek.dokunuldu = true; });
  // bu dokunuş, bitiş videolarının sonradan kendiliğinden başlayabilmesi için de kullanılır
  kapatDugme.addEventListener('click', (e) => { e.stopPropagation(); filmKilidiAc(); mektupKapat(); });

  /* ---------- Gösteri: mektup kapanınca yanan ağacın üstünde; 9. saniyede fişekler diner, kamera dönmeye başlar ---------- */
  const RB = () => Math.min(W * 0.36, H * OLCU.gok * 0.5);
  // [saniye, yatay yer (0-1), gökteki yükseklik (0 üst - 1 göğün alt sınırı), büyüklük (RB'nin katı), tür, renk]
  const GOSTERI = [
    [1.5, 0.24, 0.62, 0.62, 'sakayik', 'gul'],
    [2.6, 0.78, 0.5, 0.66, 'sogut'],
    [3.7, 0.5, 0.42, 0.74, 'sakayik', 'buz'],
    [4.7, 0.2, 0.86, 0.5, 'kasimpati'], [5.1, 0.8, 0.8, 0.5, 'kasimpati'],
    [6.1, 0.5, 0.58, 0.96, 'yagmur'],
    [7.1, 0.3, 0.46, 0.62, 'sakayik', 'gul'], [7.5, 0.7, 0.46, 0.62, 'sakayik', 'gul'],
    [8.3, 0.5, 0.36, 0.8, 'kasimpati'],
    // yalnız yedek geri çekilmede (küreden çıkış videosu yoksa): fişekler kürenin içinde sürer
    [9.3, 0.26, 0.6, 0.62, 'sogut'], [9.9, 0.74, 0.52, 0.62, 'sakayik', 'buz'],
    [10.8, 0.5, 0.46, 0.84, 'yagmur'],
    [11.6, 0.3, 0.62, 0.56, 'kasimpati'], [12.1, 0.7, 0.56, 0.58, 'sakayik', 'gul'],
    [12.8, 0.5, 0.5, 0.7, 'kasimpati', 'buz'],
  ];
  const DONUS_BASI = 9, CEKILME_BASI = 9;
  let gT = -1, gSira = 0;
  function gosteriBasla() {
    if (gT >= 0 || bitti) return;
    Durum.koy('gosteri');
    if (SAKIN) {
      const s = yildizYeri();
      sakinPatla({ x: s[0], y: Math.max(RB() * 0.8 + 12, H * OLCU.gok * 0.5), R: RB() * 0.8, tur: 'kasimpati' });
      gT = 0; zaman = setTimeout(() => donusBasla(), 4200);
      return;
    }
    // ilk fişek yıldızdan çıkar
    const s = yildizYeri(), Rr = RB();
    at({ x: s[0], y: Math.max(Rr + 12, H * OLCU.gok * 0.56), x0: s[0], y0: s[1], R: Rr, tur: 'kasimpati', sure: 1.05 });
    gT = 0; gSira = 0;
  }
  function gosteri(dt) {
    if (gT < 0 || SAKIN) return;
    gT += dt;
    if (don.aktif && !cek.aktif) return;   // kamera dönerken yeni fişek atılmaz
    while (gSira < GOSTERI.length && GOSTERI[gSira][0] <= gT) {
      const g = GOSTERI[gSira++], Rr = RB() * g[3];
      at({ x: gx(g[1]), y: Math.max(Rr + 10, H * OLCU.gok * g[2]), R: Rr, tur: g[4], renk: g[5] });
    }
    if (!cek.aktif && !don.aktif && gT >= DONUS_BASI) donusBasla();
  }
  // Gösteri sürerken göğe dokununca o noktaya fişek atılır
  document.addEventListener('click', (e) => {
    if (SAKIN || bitti || cek.aktif || don.aktif || Durum.al() !== 'gosteri' || (e.target.closest && e.target.closest('button, a'))) return;
    const Rr = rast(52, 78), x = sinirla(e.clientX, Rr + 6, W - Rr - 6), y = sinirla(e.clientY, Rr + 8, Math.max(Rr + 8, H * OLCU.gok * 0.9));
    at({ x: x, y: y, R: Rr, tur: ['sakayik', 'kasimpati', 'sogut'][(Math.random() * 3) | 0], renk: ['gul', 'altin', 'buz'][(Math.random() * 3) | 0], sure: 0.6 });
  });

  /* ---------- Bitiş filmi: ağaçtan eve dönüş, yeniden ağaca dönüş, kürenin camından çıkış ----------
     Üç video sırayla oynar (manzara/donus-1.mp4, donus-2.mp4, kure-cikis.mp4). Her birleşme yerinde altta o anın durağan
     karesi durur ve video 0,3 saniyede açılıp kapanır: kare sıçramaz. Bir video oynatılamazsa o bölüm durağan karelerle
     geçilir; küreden çıkış videosu yoksa eski geri çekilme (daralan çember) kullanılır.
     Yerelde ?taslak, manzara/taslak/ altındaki deneme videolarını kullanır. */
  const FILM_KOK = Deneme.yerel && Deneme.param && Deneme.param('taslak') !== null ? 'manzara/taslak/' : 'manzara/';
  const FILM = ['donus-1.mp4', 'donus-2.mp4', 'kure-cikis.mp4'];
  const EV_KARE = FILM_KOK + 'ev-yol.webp';   // dönüşün ortası: ışıklı yol ve uzaktaki ev
  const TUT = 1.5;                            // evde bekleme (sn)
  const filmEl = $('.y-film', yol), filmKare = $('.y-film-kare', yol), yanEv = $('.y-yan-ev', yol);
  const filmV = filmEl ? Array.prototype.slice.call(filmEl.querySelectorAll('video')) : [];
  // asama: hazirlik → v1 → tut → v2 → v3 → son (ara: bir bölüm atlanırken beklenen kısa solma)
  const don = { aktif: false, asama: '', t: 0, par: null, hazir: false, evHazir: false, cikis: false, sonra: '', bekle: 0 };
  const goster = (el, acik) => { if (el) el.classList.toggle('y-gorunur', acik); };
  const filmYaz = (ad, deger) => { if (filmEl) filmEl.style.setProperty(ad, deger); };
  function filmHazirla() {
    if (don.hazir || !filmEl || filmV.length < 3) return;
    don.hazir = true;
    const ev = new Image();
    ev.onload = () => { don.evHazir = ev.naturalWidth > 0; if (don.evHazir) { filmKare.src = EV_KARE; if (yanEv) yanEv.style.backgroundImage = 'url("' + EV_KARE + '")'; } };
    ev.src = EV_KARE;
    if (SAKIN) return;
    filmV.forEach((v, i) => {
      v.muted = true; v.defaultMuted = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
      v.addEventListener('error', () => { v.__yok = true; });
      v.preload = 'auto';
      v.src = FILM_KOK + FILM[i];
      try { v.load(); } catch (_) { /* yüklenemezse o bölüm durağan karelerle geçilir */ }
    });
  }
  // "Mektubu kapat" dokunuşunun içinde çağrılır: videolar bir kez oynatılıp durdurulur; iOS sonra kendiliğinden başlatmaya izin verir
  function filmKilidiAc() {
    if (SAKIN) return;
    filmHazirla();
    filmV.forEach((v) => {
      if (v.__yok || v.__acildi) return;
      try {
        const p = v.play();
        if (p && p.then) p.then(() => { v.__acildi = true; if (!v.__oynuyor) { v.pause(); try { v.currentTime = 0; } catch (_) { /* başa sarılamazsa oynatırken sarılır */ } } }).catch(() => { /* izin verilmezse bölüm atlanır */ });
      } catch (_) { /* oynatılamazsa bölüm atlanır */ }
    });
  }
  function filmDurdur() {
    filmV.forEach((v) => { v.__oynuyor = false; try { v.pause(); } catch (_) { /* zaten duruyor */ } });
  }
  function parcaBaslat(i) {
    const v = filmV[i], par = { i: i, v: v, t: 0, oynuyor: false, acik: false, gorunen: 0, yok: !v || v.__yok };
    don.par = par;
    if (par.yok) return;
    v.__oynuyor = true;
    try { if (v.currentTime > 0.01) v.currentTime = 0; } catch (_) { /* henüz yüklenmediyse zaten baştadır */ }
    try { const p = v.play(); if (p && p.catch) p.catch(() => { par.yok = true; }); } catch (_) { par.yok = true; }
  }
  // 0: başlaması bekleniyor · 1: oynuyor · 2: bitti · -1: oynatılamadı
  function parcaDurumu(dt) {
    const par = don.par, v = par.v;
    par.t += dt;
    if (par.yok || v.__yok || v.error) return -1;
    const sure = isFinite(v.duration) && v.duration > 0 ? v.duration : 8;
    if (!par.oynuyor) {
      if (v.currentTime > 0.04 && !v.paused && v.readyState >= 2) { par.oynuyor = true; par.t = v.currentTime; return 1; }
      return par.t > 5 ? -1 : 0;   // 5 saniyede başlamadıysa beklenmez
    }
    if (v.ended || v.currentTime >= sure - 0.06) return 2;
    return par.t > sure + 4 ? 2 : 1;   // takıldıysa sonsuza dek beklenmez
  }
  // küreden çıkış videosu, Yol'un karesinden Balkon'un karesine kayarak biter (telefonda iki karenin boyu ayrı olabilir)
  function filmYerlestir(u) {
    const K = window.Kare;
    if (!K || !K.MG || !MG) return;
    const e = yum.yumusak(sinirla(u)), o = ara(1, K.MG / MG, e), tx = ara(0, K.ML - ML, e);
    filmEl.style.transform = Math.abs(o - 1) < 0.0005 && Math.abs(tx) < 0.3 ? '' : 'translate(' + tx.toFixed(2) + 'px,0) scale(' + o.toFixed(5) + ')';
  }
  // nereden: 'cikis' verilirse dönüş atlanır, doğrudan küreden çıkış oynar (yerel deneme)
  function donusBasla(nereden) {
    if (don.aktif || bitti || cek.aktif) return;
    clearTimeout(zaman);
    if (!mektupEl.hidden) mektupEl.hidden = true;
    filmHazirla();
    if (!filmEl || filmV.length < 3) { if (gT < 0) gT = 0; gT = Math.max(gT, CEKILME_BASI); cekilmeBasla(); return; }
    don.aktif = true; don.t = 0; don.asama = 'hazirlik'; don.cikis = nereden === 'cikis';
    Durum.koy('donus');                  // "Mutlu yıllar" satırı solar
    kok.classList.add('y-donuyor');      // fişek tuvali ve fişeğin ışığı söner: videolar kendi ışığını taşır
    filmEl.hidden = false;
  }
  function cikisBasla() {
    parcaBaslat(2);
    don.asama = 'v3'; don.t = 0;
    Durum.koy('cekilme');
    arkaHazirla();                       // balkon altta hazır bekler
    kok.classList.add('y-cikiyor');      // kar tuvali ve yan dolgular çekilir
    sinif('y-ev-yan', false);
  }
  // küreden çıkış oynatılamadı: eski geri çekilme
  function eskiCekilme() {
    don.asama = 'son';
    filmDurdur();
    filmV.forEach((v) => goster(v, false)); goster(filmKare, false);
    kok.classList.remove('y-donuyor', 'y-cikiyor'); sinif('y-cikti', false); sinif('y-ev-yan', false);
    filmEl.style.transform = '';
    if (gT < 0) gSira = GOSTERI.length;   // gösteri hiç başlamadıysa (yerel atlama) fişek atılmaz
    else { gT = CEKILME_BASI; while (gSira < GOSTERI.length && GOSTERI[gSira][0] < CEKILME_BASI) gSira++; }
    cekilmeBasla();
  }
  function donus(dt) {
    if (!don.aktif || don.asama === 'son' || bitti) return;
    don.t += dt;
    const a = don.asama, par = don.par;
    if (a === 'hazirlik') {
      if (don.t < (SAKIN ? 0.3 : 0.9)) return;
      parcalar.length = 0; roketler.length = 0; dumanlar.length = 0; F = 0;
      if (SAKIN) {
        // hareket azaltma: video yok; ev karesi yumuşakça gelir, sonra balkon
        if (don.evHazir && !don.cikis) { filmYaz('--y-kg', '.8s'); goster(filmKare, true); don.asama = 'ara'; don.bekle = 3.2; don.sonra = 'sakin'; don.t = 0; }
        else { don.asama = 'son'; cekilmeBasla(); }
        return;
      }
      if (don.cikis) { cikisBasla(); return; }
      parcaBaslat(0); don.asama = 'v1'; don.t = 0;
      return;
    }
    if (a === 'ara') {
      if (don.t < don.bekle) return;
      don.t = 0;
      if (don.sonra === 'sakin') { don.asama = 'son'; cekilmeBasla(); }
      else if (don.sonra === 'tut') { don.asama = 'tut'; }
      else if (don.sonra === 'v2') { parcaBaslat(1); don.asama = 'v2'; }
      else cikisBasla();
      return;
    }
    if (a === 'v1') {
      const d = parcaDurumu(dt);
      if (d === 1) {
        if (!par.acik) { par.acik = true; par.gorunen = 0; filmYaz('--y-vg', '.3s'); goster(filmV[0], true); sinif('y-ev-yan', true); }
        par.gorunen += dt;
        // video örttükten sonra altına ev karesi konur: video bitince sıçramadan o kare kalır
        if (par.gorunen > 0.45 && don.evHazir) { filmYaz('--y-kg', '0s'); goster(filmKare, true); }
      } else if (d === 2) {
        if (don.evHazir) { filmYaz('--y-kg', '0s'); goster(filmKare, true); goster(filmV[0], false); }
        don.asama = 'tut'; don.t = 0;
      } else if (d === -1) {
        filmV[0].__oynuyor = false; goster(filmV[0], false);
        // dönüş videosu yok: ev karesi yumuşakça gelir; o da yoksa dönüş atlanır
        if (don.evHazir) { filmYaz('--y-kg', '.8s'); goster(filmKare, true); sinif('y-ev-yan', true); don.asama = 'ara'; don.bekle = 0.8; don.sonra = 'tut'; don.t = 0; }
        else cikisBasla();
      }
      return;
    }
    if (a === 'tut') {
      if (don.t < TUT) return;
      parcaBaslat(1); don.asama = 'v2'; don.t = 0;
      return;
    }
    if (a === 'v2') {
      const d = parcaDurumu(dt);
      if (d === 1) {
        if (!par.acik) { par.acik = true; par.gorunen = 0; filmYaz('--y-vg', '.3s'); goster(filmV[1], true); sinif('y-ev-yan', false); }
        par.gorunen += dt;
        // video örttükten sonra altındaki ev karesi ve ilk video kaldırılır: altta yanan ağaç bekler
        if (par.gorunen > 0.45) { filmYaz('--y-kg', '0s'); goster(filmKare, false); goster(filmV[0], false); }
      } else if (d === 2) {
        filmYaz('--y-kg', '0s'); goster(filmKare, false); goster(filmV[0], false);
        cikisBasla();
        goster(filmV[1], false);   // ikinci video solarken altta yanan ağaç, üstte küreden çıkış açılır
      } else if (d === -1) {
        filmV[1].__oynuyor = false; goster(filmV[1], false);
        // geri dönüş videosu yok: ev karesi (ya da ilk videonun son karesi) solar, yanan ağaç kalır
        filmYaz('--y-kg', '.8s'); filmYaz('--y-vg', '.8s'); goster(filmKare, false); goster(filmV[0], false); sinif('y-ev-yan', false);
        don.asama = 'ara'; don.bekle = 0.9; don.sonra = 'v3'; don.t = 0;
      }
      return;
    }
    if (a === 'v3') {
      const d = parcaDurumu(dt);
      if (d === 1) {
        const v = par.v, sure = isFinite(v.duration) && v.duration > 0 ? v.duration : 8;
        if (!par.acik) { par.acik = true; par.gorunen = 0; filmYaz('--y-vg', '.3s'); goster(filmV[2], true); }
        par.gorunen += dt;
        if (par.gorunen > 0.45) sinif('y-cikti', true);   // video örttü: altındaki ağaç çekilir, altta balkon kalır
        filmYerlestir(v.currentTime / sure);
      } else if (d === 2) {
        filmYerlestir(1);
        don.asama = 'son';
        cekilmeBitti();   // son kare balkon fotoğrafıdır: sahne solarken altta canlı balkon belirir
      } else if (d === -1) eskiCekilme();
    }
  }

  /* ---------- Yedek geri çekilme (küreden çıkış videosu oynatılamazsa): sahne küçülür, kar küresinin içine oturur ---------- */
  const cek = { aktif: false, t: 0, sure: 4.6, bitti: false };
  function arkaHazirla() {
    if (window.Balkon && window.Balkon.hazirla && document.getElementById('balkon')) {
      try { window.Balkon.hazirla(); } catch (_) { /* Balkon hazır değilse geçiş yine sürer */ }
      return;
    }
    // Balkon parçası yoksa (tek başına deneme): balkon fotoğrafı arkaya konur
    if ($('.y-arka', yol)) return;
    const arka = document.createElement('div'); arka.className = 'y-arka';
    const im = new Image(); im.alt = ''; im.src = 'manzara/balkon-gece.webp';
    arka.appendChild(im);
    sahne.insertBefore(arka, sahne.firstChild);
  }
  function cekilmeBasla() {
    if (cek.aktif || bitti) return;
    cek.aktif = true; cek.t = 0;
    clearTimeout(zaman);
    if (!mektupEl.hidden) mektupEl.hidden = true;
    Durum.koy('cekilme');
    arkaHazirla();
    kok.classList.add('y-cekiliyor');
    if (SAKIN) { yol.classList.add('y-soluyor'); setTimeout(cekilmeBitti, 1000); }
  }
  function cekilme(dt) {
    if (!cek.aktif || cek.bitti || cek.atla || SAKIN) return;
    cek.t += dt;
    const u = sinirla(cek.t / cek.sure), e = yum.ikisi(u);
    const K = window.Kare, O = window.Olcu, s1 = OLCU.kureOlcek;
    // hedef: ağacın dibi kürenin kar zeminine oturur; ölçek üstel küçülür (kamera sabit hızla uzaklaşır gibi)
    const kaynak = gor(OLCU.taban[0], OLCU.taban[1]), hedef = K.nokta(O.kureAgac.x, OLCU.kureDip);
    const s = Math.exp(Math.log(s1) * e);
    const ax = ara(kaynak[0], hedef[0], e), ay = ara(kaynak[1], hedef[1], e);
    const tx = ax - s * kaynak[0], ty = ay - s * kaynak[1];
    kap.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + s.toFixed(5) + ')';
    // kürenin camı: sahnenin kendi ölçüsünde sabit bir çember; başta ekranın dışındadır, uzaklaştıkça kadraja girer
    const C1 = K.nokta(O.kure.x, O.kure.y), R1 = O.kure.r * K.MG;
    const t1x = hedef[0] - s1 * kaynak[0], t1y = hedef[1] - s1 * kaynak[1];
    const csx = (C1[0] - t1x) / s1, csy = (C1[1] - t1y) / s1, rs = R1 / s1;
    const mx = tx + s * csx, my = ty + s * csy;
    const kapsa = Math.hypot(Math.max(csx, W - csx), Math.max(csy, H - csy)) + 40;
    const Rr = s * rs * (1 + (kapsa / rs - 1) * Math.pow(1 - dilim(u, 0, 0.4), 2));
    const daire = 'circle(' + Rr.toFixed(1) + 'px at ' + mx.toFixed(1) + 'px ' + my.toFixed(1) + 'px)';
    delik.style.webkitClipPath = daire; delik.style.clipPath = daire;
    cam.style.transform = 'translate(' + mx.toFixed(1) + 'px,' + my.toFixed(1) + 'px) scale(' + (Rr / 200).toFixed(4) + ')';
    cam.style.opacity = (dilim(u, 0.1, 0.45) * (1 - dilim(u, 0.9, 1) * 0.4)).toFixed(3);
    if (u >= 1) cekilmeBitti();
  }
  function cekilmeBitti() {
    if (cek.bitti) return;
    cek.bitti = true;
    try { localStorage.setItem(KAYIT, 'balkon'); } catch (_) { /* saklanamazsa yol her açılışta baştan yürünür */ }
    if (window.Balkon && window.Balkon.gir) { try { window.Balkon.gir({ gecis: true }); } catch (_) { /* Balkon hata verirse durum yine konur */ } }
    if (Durum.al() !== 'balkon') Durum.koy('balkon');
    // sahne solar: fotoğraftaki gerçek küre görünür, küçük fişekleri Balkon sürdürür
    yol.classList.add('y-soluyor');
    setTimeout(() => { bitti = true; yol.style.display = 'none'; filmDurdur(); }, SAKIN ? 50 : 950);
  }

  /* ---------- Balkona doğrudan geçiş (daha önce varmış ziyaretçi, deneme atlaması, gece yarısı yaklaşınca) ---------- */
  function balkonaGec() {
    if (bitti) return;
    bitti = true;
    clearTimeout(zaman);
    don.asama = 'son'; filmDurdur();
    kilitle();
    yol.style.display = 'none';
    try { localStorage.setItem(KAYIT, 'balkon'); } catch (_) { /* saklanamazsa yol her açılışta baştan yürünür */ }
    if (window.Balkon) {
      try { if (window.Balkon.hazirla) window.Balkon.hazirla(); if (window.Balkon.gir) window.Balkon.gir({ gecis: false }); } catch (_) { /* Balkon hata verirse durum yine konur */ }
    }
    if (Durum.al() !== 'balkon') Durum.koy('balkon');
  }
  window.Yol = {
    // hangi anda olursa olsun balkona geçer: sahne kısa bir solmayla çekilir
    atla: function () {
      if (bitti || cek.bitti) return;
      // küreden çıkış sürüyorsa beklenmez: sahne hemen solar, balkon gelir
      if (don.aktif && don.asama === 'v3' && !cek.aktif) { don.asama = 'son'; filmDurdur(); cekilmeBitti(); return; }
      if (cek.aktif) return;
      // plak girişi hâlâ üstteyse (ya da hareket azaltılmışsa) solma gerekmez
      if (SAKIN || !basladi || bekliyor) { plakBirak(); balkonaGec(); return; }
      don.asama = 'son'; filmDurdur();
      cek.aktif = true; cek.atla = true;   // gösteri ve mektup yeni bir şey başlatmasın
      clearTimeout(zaman);
      arkaHazirla();
      kok.classList.add('y-cekiliyor');
      yol.classList.add('y-soluyor');
      setTimeout(balkonaGec, 920);
    },
    // kaydı siler, yolu en baştan başlatır
    bastan: function () {
      try { localStorage.removeItem(KAYIT); } catch (_) { /* kayıt yoksa zaten baştan başlar */ }
      try { window.scrollTo(0, 0); } catch (_) { /* yenilenince sayfa baştan açılır */ }
      // deneme atlaması adreste kaldıysa (yalnız yerelde) yol yine atlanmasın
      if (/[?&]git=/.test(location.search)) location.replace(location.pathname); else location.reload();
    },
  };

  /* ---------- Kare döngüsü ---------- */
  let son = 0, kareSay = 0, kareTop = 0, yavas = 0, atesBos = true;
  function kare(simdi) {
    if (bitti) return;
    requestAnimationFrame(kare);
    if (document.hidden) { son = simdi; return; }
    // yavaş cihazda zaman çizelgesi uzamasın diye kare aralığı 50 ms'ye kadar olduğu gibi alınır
    const dt = Math.min(0.05, (simdi - son) / 1000 || 0.016);
    kareTop += simdi - son; kareSay++;
    son = simdi;
    if (kareSay === 50) {
      if (kareTop / 50 > 27) { if (++yavas >= 2 && kalite > 0.5) { kalite = Math.max(0.5, kalite - 0.25); yavas = 0; karKur(); } } else yavas = 0;
      kareSay = 0; kareTop = 0;
    }

    kaydir();
    yuruyusGuncelle(dt);
    agacGuncelle(dt);
    mektupGuncelle(dt);
    gosteri(dt);
    donus(dt);
    cekilme(dt);

    const atesVar = parcalar.length || roketler.length || dumanlar.length;
    if (!SAKIN && (atesVar || !atesBos)) {
      atesBos = !atesVar;
      cx.setTransform(D, 0, 0, D, 0, 0);
      cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, W, H);

      // duman: patlamadan kalan pus, sonraki patlamanın ışığıyla aydınlanır
      const pus = dumanResmi();
      for (let i = dumanlar.length - 1; i >= 0; i--) {
        const d = dumanlar[i]; d.yas += dt;
        if (d.yas >= d.omur) { dumanlar.splice(i, 1); continue; }
        d.x += d.vx * dt; d.y += d.vy * dt;
        const u = d.yas / d.omur, r = d.r * (1 + u * 0.7);
        cx.globalAlpha = Math.min(1, (0.1 + F * 0.75) * Math.min(1, d.yas / 0.8) * (1 - u));
        cx.drawImage(pus, d.x - r, d.y - r, r * 2, r * 2);
      }

      cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
      const cizgi = (renk, kova, x1, y1, x2, y2) => (cizgiler[renk] || (cizgiler[renk] = [[], [], []]))[kova].push(x1, y1, x2, y2);

      // yükselen fişekler
      for (let i = roketler.length - 1; i >= 0; i--) {
        const r = roketler[i]; r.t += dt;
        const u = Math.min(1, r.t / r.sure), e = yum.cik(u), ex = r.x, ey = r.y;
        r.x = ara(r.x0, r.tx, e) + Math.sin(u * 9) * 3 * (1 - u); r.y = ara(r.y0, r.ty, e);
        if (r.t > dt) cizgi(R.altin, 2, ex + (ex - r.x) * 2.5, ey + (ey - r.y) * 2.5, r.x, r.y);
        if (r.o.R > 30) for (let k = 0; k < 2; k++) koy({ x: r.x + rast(-1.5, 1.5), y: r.y + rast(0, 6), vx: rast(-14, 14), vy: rast(10, 50), s: 1.5, g: 40, gd: 40, tut: 9,
          yas: 0, omur: rast(0.25, 0.6), boy: 1.7, im: benek(R.altin), renk: R.altin, pir: 0, faz: 0, iz: 0, izSay: 0, roket: true, am: 1, _a: 0 });
        const rb = r.o.R > 30 ? 5 : 2.5;
        cx.globalAlpha = 1; cx.drawImage(benek(R.oz), r.x - rb, r.y - rb, rb * 2, rb * 2);
        if (u >= 1) { roketler.splice(i, 1); patla(r.o); }
      }

      // kıvılcımlar: önce hesapla, kuyrukları topla
      for (let i = parcalar.length - 1; i >= 0; i--) {
        const p = parcalar[i];
        p.yas += dt;
        if (p.yas >= p.omur) { parcalar[i] = parcalar[parcalar.length - 1]; parcalar.pop(); continue; }
        if (p.s) { const k = Math.exp(-p.s * dt); p.vx *= k; p.vy *= k; }
        p.vy += (p.yas > p.tut ? p.gd : p.g) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        // kıvılcımlar uzak tepelerin ardına düşer
        if (!p.roket && p.y > UF - 1) { parcalar[i] = parcalar[parcalar.length - 1]; parcalar.pop(); continue; }
        let a = p.yas < 0.05 ? p.yas / 0.05 : 1;
        const kalan = 1 - p.yas / p.omur;
        if (kalan < 0.35) a *= kalan / 0.35;
        if (p.pir) a *= 0.62 + 0.38 * Math.sin(p.yas * p.pir + p.faz);
        p._a = a * p.am; p._k = kalan;
        if (p.iz && kalite > 0.6) {
          p.izSay += dt;
          if (p.izSay > p.iz && parcalar.length < MAKS * 0.82) {
            p.izSay = 0;
            parcalar.push({ x: p.x, y: p.y, vx: rast(-5, 5), vy: rast(-2, 8), s: 0, g: 16, gd: 16, tut: 9, yas: 0, omur: rast(0.45, 0.95), boy: p.boy * 0.55,
              im: p.im, renk: p.renk, pir: rast(14, 22), faz: Math.random() * 6.28, iz: 0, izSay: 0, am: 1, _a: 0 });
          }
        }
        if (a < 0.04) continue;
        // kuyruk: hızı kadar uzun
        if (p.vx * p.vx + p.vy * p.vy > 160) cizgi(p.renk, a > 0.66 ? 2 : a > 0.33 ? 1 : 0, p.x - p.vx * 0.15, p.y - p.vy * 0.15, p.x, p.y);
      }
      cx.lineWidth = 1.5;
      const saydamlik = [0.16, 0.34, 0.58];
      for (const k in cizgiler) for (let v = 0; v < 3; v++) {
        const n = cizgiler[k][v];
        if (!n.length) continue;
        cx.strokeStyle = k; cx.globalAlpha = saydamlik[v]; cx.beginPath();
        for (let j = 0; j < n.length; j += 4) { cx.moveTo(n[j], n[j + 1]); cx.lineTo(n[j + 2], n[j + 3]); }
        cx.stroke(); n.length = 0;
      }
      // kıvılcımlar: doğarken ak, sönerken kor rengi
      const korResmi = benek('#ff9a55'), akResmi = benek('#ffffff');
      for (let i = 0; i < parcalar.length; i++) {
        const p = parcalar[i], b = p.boy * (0.55 + 0.45 * Math.min(1, p._a / p.am));
        const im = !p.kor ? p.im : p.yas < 0.14 ? akResmi : p._k < 0.2 ? korResmi : p.im;
        cx.globalAlpha = p._a; cx.drawImage(im, p.x - b, p.y - b, b * 2, b * 2);
      }
      cx.globalAlpha = 1;

      // ışık halesi: sahnenin küçültülmüş kopyası üstüne eklenir, parlak yerler çevresine taşar
      if (parcalar.length || roketler.length) {
        bx.globalCompositeOperation = 'copy'; bx.drawImage(cv, 0, 0, bl.width, bl.height);
        cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.42;
        cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
        cx.drawImage(bl, 0, 0, cv.width, cv.height);
        cx.setTransform(D, 0, 0, D, 0, 0); cx.globalAlpha = 1;
      }
    }

    // hareket azaltılmışsa kar durağan kalır
    if (!SAKIN) karCiz(dt, simdi / 1000);

    if (F > 0.004) { F *= Math.exp(-dt * 2.6); } else F = 0;
    const fy = Math.round(F * 60) / 60;
    if (fy !== sonF) { sonF = fy; kok.style.setProperty('--y-f', (fy * 0.5).toFixed(3)); }
  }

  /* ---------- Plak girişiyle el sıkışma ----------
     Plak (plak.js) üstteyken başlık ve "Aşağı kaydır" gizli bekler. "plak:bitti" olayı gelince:
     detail.donen true ise (daha önce balkona varmış ziyaretçi) doğrudan balkona geçilir; değilse başlık yumuşakça gelir. */
  let bekliyor = false, plakDonen = false;
  function plakBirak() {
    if (!bekliyor) return false;
    bekliyor = false;
    kok.classList.remove('y-bekle');
    return true;
  }
  function plakBitti(donen) {
    if (!plakBirak() || bitti || cek.aktif) return;
    if (donen) { balkonaGec(); return; }
    kok.classList.add('y-geldi');
    if (!kilit) { try { window.scrollTo(0, 0); } catch (_) { /* kaydırma yeri zaten başta */ } sonP = -1; }
    if (!yandi && Durum.al() !== 'yol') Durum.koy('yol');
  }
  function plakBekle(donen) {
    bekliyor = true; plakDonen = donen;
    kok.classList.add('y-bekle');
    window.addEventListener('plak:bitti', (e) => plakBitti(!!(e && e.detail && e.detail.donen)));
    // olay gelmeden giriş kalkarsa (plak.js hata verdiyse) yol kendi kaydına göre sürer
    if (window.MutationObserver) {
      new MutationObserver(() => {
        if (bekliyor && !kok.classList.contains('p-acik')) setTimeout(() => { if (bekliyor) plakBitti(plakDonen); }, 80);
      }).observe(kok, { attributes: true, attributeFilter: ['class'] });
    }
  }

  /* ---------- Kurulum ---------- */
  function basla() {
    try { history.scrollRestoration = 'manual'; } catch (_) { /* eski tarayıcıda kaydırma yeri kendiliğinden gelir */ }
    const git = Deneme.git || null;
    let kayit = null;
    // yerelde ?bastan: kayıt silinir, yol baştan başlar
    if (Deneme.yerel && Deneme.param && Deneme.param('bastan') !== null) { try { localStorage.removeItem(KAYIT); } catch (_) { /* kayıt yok */ } }
    try { kayit = localStorage.getItem(KAYIT); } catch (_) { /* kayıt okunamazsa yol baştan yürünür */ }
    // plak girişi üstteyse (html.p-acik) yol altında hazır bekler; balkona atlama kararı "plak:bitti" gelince verilir
    const plak = kok.classList.contains('p-acik');
    // daha önce balkona varmış ziyaretçi (ya da deneme atlaması) doğrudan balkonda başlar
    if (git === 'balkon' || git === 'fener' || git === 'mektup2' || (!git && !plak && kayit === 'balkon')) { balkonaGec(); return; }

    window.scrollTo(0, 0);
    renkleriOku();
    boyut();
    if (plak) plakBekle(false); else Durum.koy('yol');   // plak seçildikten sonra yol her seferinde baştan yürünür
    ciz(0, 0, true);
    basladi = true;
    kareleriYukle();
    window.addEventListener('resize', () => { if (boyut() && SAKIN) karCiz(0, 0); });
    window.addEventListener('kare:boyut', () => { boyut(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sonP = -1; });
    if (SAKIN) karCiz(0, 0);
    if (git === 'agac') agacYandi(true, 'mektup');
    else if (git === 'mektup1') { agacYandi(true); mektupCik(); }
    else if (git === 'gosteri') agacYandi(true, 'gosteri');
    else if (git === 'donus') agacYandi(true, 'donus');
    else if (git === 'cekilme') agacYandi(true, 'cekilme');
    requestAnimationFrame(kare);
  }
  basla();
})();
