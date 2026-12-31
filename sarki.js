/* © 2026 Fatih Eren Çetin. Tüm hakları saklıdır.
   Sayfanın sonundaki şarkı: Spotify'ın kendi oynatıcısı <div id="sarki"> yuvasına yerleşir.
   Şarkı bağlantısı aşağıdaki SARKI'ya (ya da yuvanın data-sarki özelliğine) yazılır; boşsa yuva gizli kalır.
   Oynatıcı kendiliğinden çalmaz; o çalmaya başlayınca plak (calar.js) ve müzik kutusu susar,
   durunca kaldıkları yerden sürer. Spotify'ın betiği calar.js içindeki ortak yükleyiciyle (SpotifyYukle) gelir. */
(function () {
  'use strict';
  var SARKI = '';

  var yuva = document.getElementById('sarki');
  if (!yuva) return;
  var baglanti = yuva.getAttribute('data-sarki') || SARKI;
  var es = /(?:open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(?:embed\/)?|spotify:)(track|album|playlist|episode|show)[\/:]([A-Za-z0-9]{10,40})/.exec(baglanti);
  if (!es) return;

  var tur = es[1], kimlik = es[2];
  // Yükseklik: Spotify'ın sıkı düzeni 80, olağan düzeni 152 pikseldir; yuva data-boy ile seçer.
  var boy = parseInt(yuva.getAttribute('data-boy'), 10) || (tur === 'track' ? 152 : 352);
  var calisiyor = false;

  var kumandam = null;

  function kis(durum) {
    if (durum === calisiyor) return;
    calisiyor = durum;
    // önce plak susar (ya da sürer), sonra müzik kutusu; ses düğmesinin simgesi için kaynak bildirilir
    if (window.Calar && typeof window.Calar.araVer === 'function') { try { window.Calar.araVer(durum); } catch (e) {} }
    if (window.Muzik && window.Muzik.kis) window.Muzik.kis(durum);
    if (window.Muzik && window.Muzik.kaynak) window.Muzik.kaynak('sarki', durum);
  }

  // Ses düğmesi mektubun şarkısını da susturabilsin diye
  window.MektupSarki = {
    caliyor: function () { return calisiyor; },
    durdur: function () { if (kumandam) { try { kumandam.pause(); } catch (e) {} } }
  };

  function duzCerceve() {
    var c = document.createElement('iframe');
    c.src = 'https://open.spotify.com/embed/' + tur + '/' + kimlik + '?utm_source=generator&theme=0';
    c.title = 'Spotify';
    c.loading = 'lazy';
    c.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    c.setAttribute('frameborder', '0');
    c.style.cssText = 'display:block;width:100%;height:' + boy + 'px;border:0;border-radius:12px';
    return c;
  }

  // Yedek yol: Spotify'ın betiği gelmezse düz çerçeve yeter; dokunulunca odak çerçeveye geçer
  // ve müzik kutusu kapanır (ses düğmesiyle yeniden açılabilir).
  function odakIzle() {
    window.addEventListener('blur', function () {
      setTimeout(function () {
        var e = document.activeElement;
        if (e && e.tagName === 'IFRAME' && yuva.contains(e) && window.Muzik && window.Muzik.sus) window.Muzik.sus();
      }, 0);
    });
  }

  var kuruldu = false;
  function duzKur() {
    if (kuruldu) return;
    kuruldu = true;
    yuva.textContent = '';
    yuva.appendChild(duzCerceve());
    yuva.hidden = false;
    odakIzle();
  }

  // Asıl yol: Spotify'ın çerçeve betiği çalma durumunu bildirir.
  function apiKur(API) {
    if (kuruldu) return;
    kuruldu = true;
    var ic = document.createElement('div');
    yuva.textContent = '';
    yuva.appendChild(ic);
    yuva.hidden = false;
    try {
      API.createController(ic, { uri: 'spotify:' + tur + ':' + kimlik, width: '100%', height: boy }, function (kumanda) {
        kumandam = kumanda;
        kumanda.addListener('playback_update', function (olay) {
          var v = olay && olay.data;
          if (!v) return;
          // ara belleğe alırken de "çalıyor" sayılır: plak bir an için geri gelmesin
          kis(!v.isPaused);
        });
      });
    } catch (e) {
      kuruldu = false;
      duzKur();
    }
  }

  if (typeof window.SpotifyYukle === 'function') {
    // ortak yükleyici (calar.js): betik sayfada bir kez yüklenir
    window.SpotifyYukle(apiKur, duzKur);
  } else {
    // calar.js yoksa (tek başına deneme) betiği kendisi yükler
    var onceki = window.onSpotifyIframeApiReady;
    window.onSpotifyIframeApiReady = function (API) {
      if (typeof onceki === 'function') { try { onceki(API); } catch (e) {} }
      apiKur(API);
    };
    var betik = document.createElement('script');
    betik.src = 'https://open.spotify.com/embed/iframe-api/v1';
    betik.async = true;
    betik.onerror = duzKur;
    document.head.appendChild(betik);
  }
  setTimeout(duzKur, 6000);
})();
