/* orkuntaskin.com · v4. Betik yoksa sayfa eksiksiz çalışır; burası yalnız inceltme. */
(function () {
  'use strict';
  var kok = document.documentElement;
  var azHareket = window.matchMedia('(prefers-reduced-motion: reduce)');
  var dokunmatik = window.matchMedia('(hover: none)').matches;
  var gozcuVar = 'IntersectionObserver' in window;

  /* kendiliğinden oynatma: tercih her seferinde yeniden okunur */
  function kendiliginden() {
    var bag = navigator.connection;
    return !azHareket.matches && !(bag && bag.saveData) && !document.hidden;
  }

  /* 1 · üst çubuk: açılış geçilince ad ve çizgi görünür */
  var ust = document.getElementById('ust');
  var acilis = document.querySelector('.acilis-cumle');
  if (ust && acilis && gozcuVar) {
    ust.classList.add('gozlu');
    new IntersectionObserver(function (g) {
      ust.classList.toggle('kaydi', !g[0].isIntersecting);
    }, { rootMargin: '-64px 0px 0px 0px' }).observe(acilis);
  }

  /* 2 · giriş hareketi: yalnız açılışın altındaki bloklar */
  var gelenler = [].slice.call(document.querySelectorAll('[data-gel]'));
  function hepsiGelsin() { gelenler.forEach(function (o) { o.classList.add('geldi'); }); }
  if (!azHareket.matches && gozcuVar) {
    kok.classList.add('hareket');
    var gozcu = new IntersectionObserver(function (girdiler) {
      var sira = 0;
      girdiler.forEach(function (g) {
        if (!g.isIntersecting) return;
        g.target.style.transitionDelay = Math.min(sira++ * 70, 210) + 'ms';
        g.target.classList.add('geldi');
        gozcu.unobserve(g.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    gelenler.forEach(function (o) { gozcu.observe(o); });
    window.addEventListener('beforeprint', hepsiGelsin);
  }

  /* 3 · kare canlanır: kapağın üstünde sessiz kısa film.
     Aynı anda tek film kaynağı bağlı kalır; her karede oynat/durdur düğmesi var. */
  var kareler = [].slice.call(document.querySelectorAll('.kare[data-film]'));
  var etkin = null;

  function dugmeYaz(kare, oynuyor) {
    var d = kare._dugme;
    if (!d) return;
    d.setAttribute('aria-label', (oynuyor ? 'Filmi durdur: ' : 'Filmi oynat: ') + kare._ad);
    d.classList.toggle('acik', oynuyor);
  }
  function kapak(kare) {
    kare.classList.remove('oynuyor');
    dugmeYaz(kare, false);
  }
  function birak(kare) {
    var v = kare._film;
    kare._no = (kare._no || 0) + 1;
    kare._istek = false; kare._elle = false;
    clearTimeout(kare._bekle);
    kapak(kare);
    if (!v) return;
    kare._film = null;
    v.pause(); v.removeAttribute('src'); v.load();
    if (v.parentNode) v.parentNode.removeChild(v);
  }
  function filmKur(kare) {
    var v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.preload = 'none'; v.tabIndex = -1; v.disablePictureInPicture = true;
    v.addEventListener('playing', function () {
      if (kare._film !== v || !kare._istek) return;
      kare.classList.add('oynuyor');
      dugmeYaz(kare, true);
    });
    ['pause', 'ended', 'error'].forEach(function (olay) {
      v.addEventListener(olay, function () { if (kare._film === v) kapak(kare); });
    });
    v.src = kare.getAttribute('data-film');
    kare.insertBefore(v, kare._dugme || null);
    kare._film = v;
    return v;
  }
  function oynat(kare, elle) {
    if (etkin && etkin !== kare) birak(etkin);
    etkin = kare;
    var v = kare._film || filmKur(kare);
    var no = kare._no = (kare._no || 0) + 1;
    kare._istek = true; kare._elle = !!elle;
    var soz = v.play();
    if (soz && soz.catch) soz.catch(function () {
      if (kare._no !== no) return; /* eski isteğin sonucu yenisine karışmasın */
      kare._istek = false; kare._elle = false;
      kapak(kare);
    });
  }
  function durdur(kare) {
    kare._no = (kare._no || 0) + 1;
    kare._istek = false; kare._elle = false;
    clearTimeout(kare._bekle);
    kapak(kare);
    if (kare._film) kare._film.pause();
  }

  /* dokunmatik: en çok görünen tek kare oynar */
  function degerlendir() {
    kareler.forEach(function (k) {
      if (!k._oran) k._kapali = false;
      if (k._istek && !(k._oran >= 0.5)) durdur(k);
    });
    if (!kendiliginden()) return;
    var calan = etkin && etkin._istek ? etkin : null;
    if (calan && calan._oran >= 0.75) return;
    var aday = null;
    kareler.forEach(function (k) { if (!aday && k._oran >= 0.75 && !k._kapali) aday = k; });
    if (aday && aday !== calan) oynat(aday, false);
  }

  if (kareler.length) {
    kareler.forEach(function (kare) {
      var is = kare.closest('.is') || kare;
      var baslik = is.querySelector('h3');
      kare._ad = baslik ? baslik.textContent.trim() : 'film';
      var d = document.createElement('button');
      d.type = 'button'; d.className = 'film-dugme';
      d.innerHTML = '<span class="film-simge" aria-hidden="true"></span>';
      kare.appendChild(d);
      kare._dugme = d;
      dugmeYaz(kare, false);
      d.addEventListener('click', function () {
        if (kare._istek) { durdur(kare); kare._kapali = true; }
        else { kare._kapali = false; oynat(kare, true); }
      });
      if (!dokunmatik) {
        is.addEventListener('pointerenter', function (e) {
          if (e.pointerType === 'touch' || kare._kapali || kare._istek || !kendiliginden()) return;
          clearTimeout(kare._bekle);
          kare._bekle = setTimeout(function () { oynat(kare, false); }, 160);
        });
        is.addEventListener('pointerleave', function () {
          clearTimeout(kare._bekle);
          kare._kapali = false;
          if (kare._istek && !kare._elle) durdur(kare);
        });
      }
    });
    if (gozcuVar) {
      var sahne = new IntersectionObserver(function (girdiler) {
        girdiler.forEach(function (g) { g.target._oran = g.isIntersecting ? g.intersectionRatio : 0; });
        if (dokunmatik) degerlendir();
        else kareler.forEach(function (k) { if (k._elle && !k._oran) durdur(k); });
      }, { threshold: [0, 0.5, 0.75, 1] });
      kareler.forEach(function (k) { sahne.observe(k); });
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) kareler.forEach(durdur);
      else if (dokunmatik) degerlendir();
    });
    var tercih = function () { if (azHareket.matches) kareler.forEach(function (k) { if (!k._elle) durdur(k); }); };
    if (azHareket.addEventListener) azHareket.addEventListener('change', tercih);
  }

  /* 4 · e-posta kopyalama */
  var dugme = document.getElementById('kopyala');
  var durum = document.getElementById('kopyala-durum');
  var eposta = document.getElementById('eposta');
  var pano = navigator.clipboard;
  if (dugme && durum && eposta && pano && typeof pano.writeText === 'function' && window.isSecureContext) {
    var zaman = null, mesgul = false;
    var bildir = function (metin, oldu) {
      mesgul = false;
      durum.textContent = metin;
      dugme.classList.toggle('oldu', oldu);
      clearTimeout(zaman);
      zaman = setTimeout(function () { durum.textContent = ''; dugme.classList.remove('oldu'); }, 2600);
    };
    dugme.hidden = false;
    dugme.addEventListener('click', function () {
      if (mesgul) return;
      mesgul = true;
      pano.writeText(eposta.textContent.trim()).then(
        function () { bildir('Kopyalandı', true); },
        function () { bildir('Kopyalanamadı. Adresi seçip kopyalayın.', false); }
      );
    });
  }
})();
