/* orkuntaskin.com · vaka sayfaları. Filmler ekrandayken sessiz döner; az hareket ya da veri tasarrufu açıksa afiş kalır.
   Üst çubuktaki düğme bütün filmleri durdurur (WCAG 2.2.2). Betik yoksa sayfa afişlerle eksiksiz okunur. */
(function () {
  'use strict';
  var kareler = [].slice.call(document.querySelectorAll('.vaka-kare[data-film]'));
  if (!kareler.length || !('IntersectionObserver' in window)) return;
  var azHareket = window.matchMedia('(prefers-reduced-motion: reduce)');
  var durdu = false;
  function izinli() {
    var bag = navigator.connection;
    return !durdu && !azHareket.matches && !(bag && bag.saveData) && !document.hidden;
  }
  function birak(k) {
    var v = k._v;
    if (!v) return;
    k._v = null;
    k.classList.remove('oynuyor');
    v.pause();
    v.removeAttribute('src'); v.load();
    if (v.parentNode) v.parentNode.removeChild(v);
  }
  function oynat(k) {
    if (k._v || !k._gorunur || !izinli()) return;
    var v = k._v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.preload = 'none'; v.tabIndex = -1; v.disablePictureInPicture = true;
    v.addEventListener('playing', function () { if (k._v === v) k.classList.add('oynuyor'); });
    v.addEventListener('error', function () { if (k._v === v) birak(k); });
    v.src = k.getAttribute('data-film');
    k.appendChild(v);
    var soz = v.play();
    if (soz && soz.catch) soz.catch(function () { if (k._v === v) birak(k); });
  }
  function hepsi() { kareler.forEach(function (k) { if (izinli()) oynat(k); else birak(k); }); }
  var gozcu = new IntersectionObserver(function (girdiler) {
    girdiler.forEach(function (g) {
      var k = g.target;
      k._gorunur = g.intersectionRatio >= 0.35;
      if (k._gorunur) oynat(k); else if (g.intersectionRatio < 0.1) birak(k);
    });
  }, { threshold: [0, 0.1, 0.35] });
  kareler.forEach(function (k) { gozcu.observe(k); });
  document.addEventListener('visibilitychange', hepsi);
  if (azHareket.addEventListener) azHareket.addEventListener('change', hepsi);

  var yol = document.querySelector('.ust-yol');
  if (yol) {
    var hd = document.createElement('button');
    hd.type = 'button'; hd.className = 'ust-hareket';
    hd.setAttribute('aria-pressed', 'false');
    hd.setAttribute('aria-label', 'Filmleri durdur');
    hd.addEventListener('click', function () {
      durdu = !durdu;
      hd.setAttribute('aria-pressed', durdu ? 'true' : 'false');
      hd.setAttribute('aria-label', durdu ? 'Filmleri oynat' : 'Filmleri durdur');
      hepsi();
    });
    yol.parentNode.appendChild(hd);
  }
})();
