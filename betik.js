/* orkuntaskin.com · v6 · İşler sayfası. Betik yoksa sayfa eksiksiz okunur; burası yalnız inceltme.
   Filmi olan satır düğmeye dönüşür: fareyle üstüne gelince imlecin yanında açık halka mercek (önce afiş, sonra sessiz film);
   dokunma, tıklama ve klavye satırın altında önizleme açar (film + bağlantı). Aynı anda tek film kaynağı bağlı kalır. */
(function () {
  'use strict';
  var katalog = document.getElementById('isler');
  if (!katalog) return;
  var azHareket = window.matchMedia('(prefers-reduced-motion: reduce)');
  var inceImlec = window.matchMedia('(hover: hover) and (pointer: fine)');
  var gozcuVar = 'IntersectionObserver' in window;

  /* kendiliğinden oynatma: tercih her seferinde yeniden okunur */
  function kendiliginden() {
    var bag = navigator.connection;
    return !azHareket.matches && !(bag && bag.saveData) && !document.hidden;
  }

  var medyali = [].slice.call(katalog.querySelectorAll('.satir')).filter(function (li) {
    return li.hasAttribute('data-film') || li.hasAttribute('data-afis');
  });
  if (!medyali.length) return;

  function sessizFilm(kaynak) {
    var v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.preload = 'none'; v.tabIndex = -1; v.disablePictureInPicture = true;
    v.src = kaynak;
    return v;
  }
  function birak(v) {
    v.pause();
    setTimeout(function () {
      v.removeAttribute('src'); v.load();
      if (v.parentNode) v.parentNode.removeChild(v);
    }, 480);
  }

  /* mercek */
  var km = null, kmIc = null, kmKare = null, kmImg = null, kmV = null, kmSatir = null;
  var kmX = 0, kmY = 0, kmHx = 0, kmHy = 0, kmDongu = 0, kmGecikme = 0, kmKapat = 0;
  function kmYaz() { km.style.transform = 'translate3d(' + kmX.toFixed(1) + 'px,' + kmY.toFixed(1) + 'px,0)'; }
  function kmAdim() {
    var dx = kmHx - kmX, dy = kmHy - kmY;
    if (azHareket.matches || Math.abs(dx) + Math.abs(dy) < 0.4) { kmX = kmHx; kmY = kmHy; kmYaz(); kmDongu = 0; return; }
    kmX += dx * 0.2; kmY += dy * 0.2;
    kmYaz();
    kmDongu = requestAnimationFrame(kmAdim);
  }
  function kmFilmBirak() {
    clearTimeout(kmGecikme);
    if (!kmV) return;
    var v = kmV;
    kmV = null;
    kmIc.classList.remove('oynuyor');
    birak(v);
  }
  function kmKur() {
    km = document.createElement('div');
    km.className = 'katalog-mercek';
    km.setAttribute('aria-hidden', 'true');
    km.innerHTML = '<div class="km-ic"><div class="km-kare"><img alt="" decoding="async"></div>' +
      '<span class="km-halka"><svg viewBox="0 0 100 100" focusable="false"><circle cx="50" cy="50" r="49" pathLength="100" stroke-dasharray="88 12"/></svg></span></div>';
    kmIc = km.firstChild; kmKare = kmIc.firstChild; kmImg = kmKare.firstChild;
    document.body.appendChild(km);
  }
  function kmGoster(li, e) {
    clearTimeout(kmKapat);
    if (!km) kmKur();
    kmHx = e.clientX; kmHy = e.clientY;
    if (!kmIc.classList.contains('acik')) { kmX = kmHx; kmY = kmHy; kmYaz(); }
    else if (!kmDongu) kmDongu = requestAnimationFrame(kmAdim);
    if (kmSatir === li) return;
    kmSatir = li;
    kmFilmBirak();
    kmImg.src = li.getAttribute('data-afis');
    kmIc.classList.add('acik');
    var f = li.getAttribute('data-film');
    if (!f || !kendiliginden()) return; /* hareket azaltılmışsa yalnız afiş */
    kmGecikme = setTimeout(function () {
      if (kmSatir !== li) return; /* satırlar arasında hızlı geçişte film açılmaz */
      if (acikSatir) panelFilmBirak(acikSatir);
      var v = kmV = sessizFilm(f);
      v.addEventListener('playing', function () { if (kmV === v) kmIc.classList.add('oynuyor'); });
      v.addEventListener('error', function () { if (kmV === v) kmFilmBirak(); });
      kmKare.appendChild(v);
      var soz = v.play();
      if (soz && soz.catch) soz.catch(function () { if (kmV === v) kmFilmBirak(); });
    }, 140);
  }
  function kmGizle() {
    clearTimeout(kmKapat);
    kmSatir = null;
    kmFilmBirak();
    if (kmIc) kmIc.classList.remove('acik');
  }

  /* satır altı önizleme */
  var acikSatir = null;
  function fdYaz(li, acik) {
    if (!li._fd) return;
    li._fd.classList.toggle('acik', acik);
    li._fd.setAttribute('aria-label', (acik ? 'Filmi durdur: ' : 'Filmi oynat: ') + li._ad);
  }
  function panelFilmBirak(li) {
    if (!li || !li._v) return;
    var v = li._v;
    li._v = null;
    if (li._kare) li._kare.classList.remove('oynuyor');
    fdYaz(li, false);
    birak(v);
  }
  function panelOynat(li) {
    var f = li.getAttribute('data-film');
    if (!f || li._v || !li._kare) return;
    kmGizle();
    var v = li._v = sessizFilm(f);
    v.addEventListener('playing', function () {
      if (li._v !== v) return;
      li._kare.classList.add('oynuyor');
      fdYaz(li, true);
    });
    ['pause', 'ended', 'error'].forEach(function (olay) {
      v.addEventListener(olay, function () {
        if (li._v !== v) return;
        li._kare.classList.remove('oynuyor');
        fdYaz(li, false);
      });
    });
    li._kare.insertBefore(v, li._fd || null);
    var soz = v.play();
    if (soz && soz.catch) soz.catch(function () { if (li._v === v) panelFilmBirak(li); });
  }
  var panelGozcu = gozcuVar ? new IntersectionObserver(function (girdiler) {
    girdiler.forEach(function (g) {
      var li = g.target._li;
      if (!li || li._panel.hidden) return;
      if (g.intersectionRatio < 0.2) panelFilmBirak(li);
      else if (g.intersectionRatio >= 0.5 && !li._v && !li._kapali && kendiliginden()) panelOynat(li);
    });
  }, { threshold: [0, 0.2, 0.5] }) : null;
  function kareKur(li) {
    var kare = li._kare = document.createElement('div');
    kare.className = 'panel-kare';
    kare.setAttribute('data-bicim', li.getAttribute('data-bicim') || 'dikey');
    kare._li = li;
    var img = document.createElement('img');
    img.alt = li._ad + ' işinden kare';
    img.decoding = 'async';
    img.src = li.getAttribute('data-afis');
    kare.appendChild(img);
    if (li.getAttribute('data-film')) {
      var fd = li._fd = document.createElement('button');
      fd.type = 'button';
      fd.className = 'film-dugme';
      fd.innerHTML = '<span class="film-simge" aria-hidden="true"></span>';
      fd.addEventListener('click', function () {
        if (li._v) { panelFilmBirak(li); li._kapali = true; }
        else { li._kapali = false; panelOynat(li); }
      });
      kare.appendChild(fd);
      fdYaz(li, false);
    }
    li._panel.appendChild(kare);
    if (panelGozcu) panelGozcu.observe(kare);
  }
  function panelKur(li) {
    li._kurulu = true;
    if (li.getAttribute('data-afis')) kareKur(li);
    var ky = li.querySelector('.satir-kunye');
    if (ky) {
      var yan = document.createElement('div');
      yan.className = 'panel-yan';
      while (ky.firstChild) yan.appendChild(ky.firstChild);
      ky.parentNode.removeChild(ky);
      li._panel.appendChild(yan);
    }
  }
  function panelKapa(li) {
    panelFilmBirak(li);
    li._panel.hidden = true;
    li._dugme.setAttribute('aria-expanded', 'false');
    li.classList.remove('acik');
    if (acikSatir === li) acikSatir = null;
  }
  function panelAc(li) {
    if (acikSatir && acikSatir !== li) panelKapa(acikSatir);
    acikSatir = li;
    kmGizle();
    if (!li._kurulu) panelKur(li);
    li._panel.hidden = false;
    li._dugme.setAttribute('aria-expanded', 'true');
    li.classList.add('acik');
    if (!li._kapali && kendiliginden()) panelOynat(li);
  }

  medyali.forEach(function (li, n) {
    var ic = li.querySelector('.satir-ic');
    if (!ic) return;
    var ky0 = li.querySelector('.satir-kunye');
    if (ky0) ky0.hidden = true;
    var ad = li.querySelector('.satir-ad');
    li._ad = ad ? ad.textContent.trim() : 'iş';
    var d = document.createElement('button');
    d.type = 'button';
    d.className = 'satir-ic satir-dugme';
    while (ic.firstChild) d.appendChild(ic.firstChild);
    /* sağdaki küçük açık halka: yalnız filmi olan satırda, dokunulabilir olduğunu söyler */
    var isaret = document.createElement('span');
    isaret.className = 'satir-isaret';
    isaret.setAttribute('aria-hidden', 'true');
    isaret.innerHTML = '<svg viewBox="0 0 100 100" focusable="false"><circle cx="50" cy="50" r="46" pathLength="100" stroke-dasharray="88 12"/></svg>';
    d.appendChild(isaret);
    ic.parentNode.replaceChild(d, ic);
    var p = document.createElement('div');
    p.className = 'satir-panel';
    p.id = 'onizleme-' + (n + 1);
    p.hidden = true;
    li.appendChild(p);
    d.setAttribute('aria-controls', p.id);
    d.setAttribute('aria-expanded', 'false');
    li._dugme = d; li._panel = p;
    d.addEventListener('click', function () { if (p.hidden) panelAc(li); else panelKapa(li); });
    li.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse' || !inceImlec.matches || !p.hidden || !li.hasAttribute('data-afis')) return;
      kmGoster(li, e);
    });
    li.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || kmSatir !== li) return;
      kmHx = e.clientX; kmHy = e.clientY;
      if (!kmDongu) kmDongu = requestAnimationFrame(kmAdim);
    });
    li.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(kmKapat);
      kmKapat = setTimeout(kmGizle, 90);
    });
  });

  function hepsiniDurdur() { kmFilmBirak(); if (acikSatir) panelFilmBirak(acikSatir); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) hepsiniDurdur(); });
  if (azHareket.addEventListener) azHareket.addEventListener('change', function () { if (azHareket.matches) hepsiniDurdur(); });

  /* afişler bölüm yaklaşınca önceden gelir; filmler yalnız istenince */
  function afisYukle() {
    medyali.forEach(function (li) {
      var f = li.getAttribute('data-afis');
      if (!f) return;
      var i = new Image(); i.decoding = 'async'; i.src = f;
    });
  }
  if (gozcuVar) {
    var yaklas = new IntersectionObserver(function (g) {
      if (!g[0].isIntersecting) return;
      afisYukle();
      yaklas.disconnect();
    }, { rootMargin: '700px 0px' });
    yaklas.observe(katalog);
  } else afisYukle();
})();
