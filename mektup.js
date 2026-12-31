/* © 2026 Fatih Eren Çetin. Tüm hakları saklıdır.
   İkinci mektup: balkonda, kar küresinin solunda duran zarf.
   Dokununca korkuluktaki yerinden öne gelir; basılı tutunca mühür çözülür, kapak kalkar, kâğıt çıkar.
   Kâğıdın altında şarkı yeri durur (üç tasarım: kökte data-m-sarki="1|2|3", adreste ?sarki=N).
   Yalnız "balkon" durumunda görünür ve dokunma alır. Dışarıya: window.Mektup2 = { ac, kapat, acik }. */
(function () {
  'use strict';
  var kok = document.getElementById('mektup2');
  if (!kok) return;

  /* ---------- Ayarlar ---------- */
  var M_OLCU = {
    // Zarf yerinden kalkınca fotoğraftaki zarfın üstüne binen yama (manzara/zarf-yama.webp: zarfsız balkon karesinden
    // kesilmiş, kenarları yumuşak parça). yama: o parçanın 9:16 fotoğraftaki yeri (kesir).
    yamaVar: true,
    yama: { x0: 0.4611, y0: 0.86875, x1: 0.6963, y1: 0.9797 },
    tutma: 1200,       // mühre basılı tutma süresi (ms)
    zarfEn: 0.78,      // öndeki zarfın eni: fotoğraf sütununun kesri
    zarfEnCok: 340,    // öndeki zarfın en çok eni (px)
    zarfUst: 0.40      // öndeki zarfın merkezi: ekran yüksekliğinin kesri
  };

  var html = document.documentElement;
  var Kare = window.Kare || { W: window.innerWidth, H: window.innerHeight, MG: window.innerHeight * 9 / 16, ML: 0, MH: window.innerHeight, sakin: false,
    nokta: function (fx, fy) { return [fx * window.innerWidth, fy * window.innerHeight]; } };
  var Olcu = window.Olcu || {};
  var Deneme = window.Deneme || {};
  var ZARF = Olcu.zarf || { x: 0.569, y: 0.9245, g: 0.166, b: 0.070, egim: 8 };
  var SAKIN = !!Kare.sakin;
  var st = kok.style;

  var nokta = kok.querySelector('.m-nokta');
  var zarf = kok.querySelector('.m-zarf');
  var muhur = kok.querySelector('.m-muhur');
  var perde = kok.querySelector('.m-perde');
  var okur = kok.querySelector('.m-okur');
  var kapatDugme = kok.querySelector('.m-kapat');
  var yama = kok.querySelector('.m-yama');
  var sarki = document.getElementById('sarki');
  var halka = kok.querySelector('.m-halka');
  var HALKA_BOY = 169.65;   // 2π·27
  function halkaYaz(p) { if (halka) halka.style.strokeDashoffset = (HALKA_BOY * (1 - p)).toFixed(2) + 'px'; }

  /* ---------- Şarkı yeri ---------- */
  // Tasarım seçimi: adreste ?sarki=1|2|3 (canlıda da çalışır)
  var secim = /[?&]sarki=([123])(?:&|$)/.exec(location.search);
  if (secim) kok.setAttribute('data-m-sarki', secim[1]);
  // Yerelde gerçek oynatıcıyla deneme: ?sarki-deneme (sarki.js bu dosyadan sonra çalışır, özniteliği o okur)
  if (Deneme.yerel && sarki && /[?&]sarki-deneme(?:[=&]|$)/.test(location.search) && !sarki.getAttribute('data-sarki')) {
    sarki.setAttribute('data-sarki', 'https://open.spotify.com/track/0bYg9bo50gSsH3LtXe2SQn');
  }
  // Oynatıcı yerleşince (sarki.js yuvanın hidden özelliğini kaldırır) şarkı yeri görünür.
  // Bağlantı yokken: yerelde yer tutucu iskelet durur, canlıda şarkı yeri hiç görünmez.
  function sarkiBak() { kok.classList.toggle('m-sarki-var', !!(sarki && !sarki.hidden)); }
  if (Deneme.yerel) kok.classList.add('m-yerel');
  if (sarki && window.MutationObserver) new MutationObserver(sarkiBak).observe(sarki, { attributes: true, attributeFilter: ['hidden'] });
  sarkiBak();
  // Şarkı çalarken plak döner: sarki.js çalma durumunu Muzik.kis ile bildirir, araya girip dinleriz.
  try {
    if (window.Muzik && typeof window.Muzik.kis === 'function') {
      var eskiKis = window.Muzik.kis;
      window.Muzik.kis = function (calisiyor) {
        kok.classList.toggle('m-caliyor', !!calisiyor);
        return eskiKis.apply(window.Muzik, arguments);
      };
    }
  } catch (e) { /* plak dönmez, şarkı yine çalar */ }

  /* ---------- Ölçü: korkuluktaki zarfın ekrandaki yeri, öndeki zarfın boyu ---------- */
  function olc() {
    var W = Kare.W || window.innerWidth, H = Kare.H || window.innerHeight, MG = Kare.MG || H * 9 / 16;
    var zw = Math.min(MG * M_OLCU.zarfEn, W * 0.86, M_OLCU.zarfEnCok), zh = zw * 612 / 864;
    var n = Kare.nokta(ZARF.x, ZARF.y);
    var cx = W / 2, cy = H * M_OLCU.zarfUst;
    st.setProperty('--m-zw', zw.toFixed(1) + 'px');
    st.setProperty('--m-zh', zh.toFixed(1) + 'px');
    st.setProperty('--m-ust', cy.toFixed(1) + 'px');
    st.setProperty('--m-ydx', (n[0] - cx).toFixed(1) + 'px');
    st.setProperty('--m-ydy', (n[1] - cy).toFixed(1) + 'px');
    st.setProperty('--m-ys', (ZARF.g * MG / zw).toFixed(4));
    st.setProperty('--m-egim', (ZARF.egim || 0) + 'deg');
    st.setProperty('--m-nx', (ZARF.x * 100).toFixed(2) + '%');
    st.setProperty('--m-ny', (ZARF.y * 100).toFixed(2) + '%');
    st.setProperty('--m-ng', (ZARF.g * 100).toFixed(2) + '%');
    st.setProperty('--m-nb', (ZARF.b * 100).toFixed(2) + '%');
  }
  // Yama: fotoğraf kutusunun içinde kendi dikdörtgenine tam oturur; ilk dokunuşta gecikmesin diye önceden yüklenir
  if (M_OLCU.yamaVar && yama) {
    var y = M_OLCU.yama;
    yama.style.left = (y.x0 * 100).toFixed(4) + '%';
    yama.style.top = (y.y0 * 100).toFixed(4) + '%';
    yama.style.width = ((y.x1 - y.x0) * 100).toFixed(4) + '%';
    yama.style.height = ((y.y1 - y.y0) * 100).toFixed(4) + '%';
    yama.style.backgroundImage = 'url("manzara/zarf-yama.webp")';
    yama.classList.add('m-var');
    var onYuk = new Image();
    onYuk.src = 'manzara/zarf-yama.webp';
  }
  olc();
  window.addEventListener('kare:boyut', olc);
  window.addEventListener('resize', function () { setTimeout(olc, 60); });

  /* ---------- Durumlar: yerde (korkulukta) → onde (ekranın ortasında, kapalı) → acildi (kâğıt okunuyor) ---------- */
  var durum = 'yerde';
  var etkin = false;
  var sira = 0, zamanlar = [];
  function sonra(ms, is) {
    var s = sira;
    zamanlar.push(setTimeout(function () { if (s === sira) is(); }, SAKIN ? 0 : ms));
  }
  function iptal() {
    sira++;
    for (var i = 0; i < zamanlar.length; i++) clearTimeout(zamanlar[i]);
    zamanlar = [];
  }
  function ekle() { for (var i = 0; i < arguments.length; i++) kok.classList.add(arguments[i]); }
  function cikar() { for (var i = 0; i < arguments.length; i++) kok.classList.remove(arguments[i]); }
  function odak(oge) { try { oge.focus({ preventScroll: true }); } catch (e) {} }

  // Zarfı kapalı hâline döndürür (kapak kapalı, mühür yerinde, kâğıt içeride)
  function zarfSifirla() {
    cikar('m-kirik', 'm-kalkik', 'm-cikti', 'm-aciliyor', 'm-hazir', 'm-basili');
    st.setProperty('--m-ka', '0deg');
    st.setProperty('--m-p', '0');
    st.setProperty('--m-tit', '0deg');
    halkaYaz(0);
  }
  // Geçişleri kapatıp verilen işi yapar (yer değiştirmeler anında olsun diye)
  function aninda(is) {
    ekle('m-aninda');
    is();
    void kok.offsetWidth;
    cikar('m-aninda');
  }

  // Korkuluktan öne
  function getir() {
    if (!etkin || durum !== 'yerde') return;
    iptal();
    tutSifirla();
    durum = 'onde';
    html.classList.add('m-acik');
    aninda(function () {
      zarfSifirla();
      cikar('m-ucus', 'm-onde', 'm-acildi');
      ekle('m-gorunur');                  // zarf korkuluktaki yerinde belirir
    });
    ekle('m-alindi', 'm-ucus', 'm-onde'); // yama fotoğraftaki zarfı örter, zarf öne uçar
    sonra(1070, function () {
      ekle('m-hazir');
      odak(muhur);
      if (tut.istek) tutBasla();
    });
  }

  // Öndeki (kapalı) zarf korkuluktaki yerine iner; konunca yama kalkar
  function birak() {
    iptal();
    tutSifirla();
    durum = 'yerde';
    cikar('m-onde', 'm-acildi', 'm-hazir', 'm-aciliyor');
    ekle('m-ucus');
    sonra(1070, function () {
      aninda(function () { cikar('m-gorunur', 'm-alindi', 'm-ucus'); zarfSifirla(); });
      html.classList.remove('m-acik');
    });
  }

  // Mühür çözülür, kapak kalkar, kâğıt çıkar. hemen: geçişsiz (deneme ve hareket azaltma)
  function ac(hemen) {
    if (!etkin || durum === 'acildi') return;
    if (durum === 'yerde') {
      getir();
      if (!hemen && !SAKIN) { sonra(1120, function () { ac(); }); return; }
    }
    iptal();
    tutSifirla();
    durum = 'acildi';
    html.classList.add('m-acik');
    if (hemen || SAKIN) {
      aninda(function () {
        cikar('m-hazir', 'm-onde');
        ekle('m-gorunur', 'm-alindi', 'm-aciliyor', 'm-kirik', 'm-kalkik', 'm-cikti', 'm-acildi');
        st.setProperty('--m-ka', '-180deg');
      });
      okur.scrollTop = 0;
      odak(okur);
      return;
    }
    cikar('m-hazir');
    ekle('m-aciliyor', 'm-kirik');
    st.setProperty('--m-ka', '-90deg');
    sonra(330, function () { ekle('m-kalkik'); st.setProperty('--m-ka', '-180deg'); });
    sonra(640, function () { ekle('m-cikti'); });
    sonra(1180, function () {
      cikar('m-onde');
      ekle('m-acildi');
      okur.scrollTop = 0;
      odak(okur);
    });
  }

  // Her andan güvenle çağrılır: kâğıt zarfa döner, zarf korkuluktaki yerine iner
  function kapat() {
    if (durum === 'yerde') return;
    var aciktiMi = durum === 'acildi' || kok.classList.contains('m-aciliyor');
    if (!aciktiMi) { birak(); odak(nokta); return; }
    iptal();
    tutSifirla();
    durum = 'onde';
    // kâğıt silinirken zarf kapalı hâliyle öne döner
    cikar('m-acildi');
    aninda(function () { zarfSifirla(); });
    ekle('m-ucus', 'm-onde');
    sonra(520, function () { birak(); odak(nokta); });
  }

  // Balkon durumundan çıkılırsa her şey anında yerine döner
  function kapatHemen() {
    iptal();
    tutSifirla();
    durum = 'yerde';
    aninda(function () { cikar('m-onde', 'm-acildi', 'm-gorunur', 'm-alindi', 'm-ucus'); zarfSifirla(); });
    html.classList.remove('m-acik');
  }

  /* ---------- Basılı tutma: mührün çevresindeki halka dolar ---------- */
  var tut = { istek: false, basili: false, p: 0, kare: 0, son: 0 };
  function tutKare(t) {
    var dt = Math.max(0, Math.min(50, t - tut.son));
    tut.son = t;
    if (tut.basili) tut.p = Math.min(1, tut.p + dt / M_OLCU.tutma);
    else tut.p = Math.max(0, tut.p - dt / 420);
    st.setProperty('--m-p', tut.p.toFixed(3));
    halkaYaz(tut.p);
    st.setProperty('--m-tit', (tut.basili ? Math.sin(t / 26) * tut.p * 1.4 : 0).toFixed(2) + 'deg');
    if (tut.p >= 1) { tut.kare = 0; tut.basili = false; tut.istek = false; ac(); return; }
    if (tut.basili || tut.p > 0) tut.kare = requestAnimationFrame(tutKare);
    else { tut.kare = 0; cikar('m-basili'); }
  }
  function tutBasla() {
    if (durum !== 'onde' || !kok.classList.contains('m-hazir') || tut.basili) return;
    tut.basili = true;
    ekle('m-basili');
    if (!tut.kare) { tut.son = performance.now(); tut.kare = requestAnimationFrame(tutKare); }
  }
  function tutBirak() {
    tut.istek = false;
    tut.basili = false;       // halka geri sarar (tutKare sürdürür)
  }
  function tutSifirla() {
    tut.istek = false; tut.basili = false; tut.p = 0;
    if (tut.kare) { cancelAnimationFrame(tut.kare); tut.kare = 0; }
    st.setProperty('--m-p', '0');
    st.setProperty('--m-tit', '0deg');
    halkaYaz(0);
    cikar('m-basili');
  }

  /* ---------- Dokunuşlar ---------- */
  nokta.addEventListener('click', function (e) { e.stopPropagation(); getir(); });
  // Dokunuş yerinde bırakılınca da alır (başka bir katman click olayını engellerse diye)
  var nb = null;
  nokta.addEventListener('pointerdown', function (e) { nb = [e.clientX, e.clientY]; });
  nokta.addEventListener('pointerup', function (e) {
    if (nb && Math.abs(e.clientX - nb[0]) < 12 && Math.abs(e.clientY - nb[1]) < 12) getir();
    nb = null;
  });
  zarf.addEventListener('pointerdown', function (e) {
    if (durum !== 'onde') return;
    if (e.button !== undefined && e.button > 0) return;
    e.preventDefault();
    if (SAKIN) return;       // hareket azaltmada tek dokunuş açar (aşağıdaki click)
    tut.istek = true;
    try { zarf.setPointerCapture(e.pointerId); } catch (_) {}
    tutBasla();
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ad) { zarf.addEventListener(ad, tutBirak); });
  zarf.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  zarf.addEventListener('click', function (e) {
    e.stopPropagation();
    if (durum === 'onde' && SAKIN) ac(true);
  });
  // Klavye: mühür odaktayken Enter ya da Boşluk açar
  muhur.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
    e.preventDefault();
    if (e.repeat || durum !== 'onde') return;
    ac(SAKIN);
  });
  // Zarf öndeyken boşluğa dokunmak zarfı yerine bırakır
  perde.addEventListener('click', function () { if (durum === 'onde') { birak(); odak(nokta); } });
  kapatDugme.addEventListener('click', function (e) { e.stopPropagation(); kapat(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && etkin && durum !== 'yerde') kapat();
  });

  /* ---------- Yalnız balkon durumunda etkin ---------- */
  var denendi = false;
  function durumBak() {
    var d = window.Durum ? window.Durum.al() : '';
    var yeni = d === 'balkon';
    if (yeni === etkin) return;
    etkin = yeni;
    kok.classList.toggle('m-etkin', etkin);
    if (!etkin) { kapatHemen(); return; }
    olc();
    if (Deneme.git === 'mektup2' && !denendi) { denendi = true; ac(true); }
  }
  window.addEventListener('durum', durumBak);

  // Tek başına deneme (belgede yol da balkon da yoksa): arkaya balkon fotoğrafı konur, durum balkon sayılır
  if (!document.getElementById('balkon') && !document.getElementById('yol')) {
    var zemin = document.createElement('div');
    zemin.className = 'kare m-gecici';
    kok.insertBefore(zemin, kok.firstChild);
    if (window.Durum) window.Durum.koy('balkon');
  }
  durumBak();

  window.Mektup2 = {
    ac: function () { ac(false); },
    kapat: function () { kapat(); },
    acik: function () { return durum !== 'yerde'; }
  };
})();
