/* orkuntaskin.com · v5. Betik yoksa sayfa eksiksiz çalışır; burası yalnız inceltme. */
(function () {
  'use strict';
  var kok = document.documentElement;
  /* hareket tercihi: işletim sistemindeki "hareketi azalt" ya da üst çubuktaki durdur düğmesi.
     Bütün bölümler yalnız bu nesneyi okur; düğme basılınca hepsi azaltılmış hareketteki gibi davranır (WCAG 2.2.2). */
  var ortamHareket = window.matchMedia('(prefers-reduced-motion: reduce)');
  var elleDurdu = false;
  try { elleDurdu = sessionStorage.getItem('hareket') === 'durdu'; } catch (e) { /* depolama kapalıysa her açılışta oynar */ }
  var hareketDinleyici = [];
  var azHareket = {
    get matches() { return elleDurdu || ortamHareket.matches; },
    addEventListener: function (tur, fn) {
      hareketDinleyici.push(fn);
      if (ortamHareket.addEventListener) ortamHareket.addEventListener(tur, fn);
    }
  };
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

  /* 1b · durdur düğmesi: filmler ve dönen halka tek dokunuşla durur; tercih sekme kapanana dek kalır.
     Sistemde "hareketi azalt" açıksa zaten hiçbir şey kendiliğinden dönmez, düğme eklenmez. */
  var yol = document.querySelector('.ust-yol');
  if (yol && !ortamHareket.matches) {
    var hd = document.createElement('button');
    hd.type = 'button'; hd.className = 'ust-hareket';
    hd.setAttribute('aria-label', 'Filmleri ve hareketi durdur');
    var hdYaz = function () {
      hd.setAttribute('aria-pressed', elleDurdu ? 'true' : 'false');
      hd.title = elleDurdu ? 'Filmler durdu; yeniden oynatmak için dokunun' : 'Filmleri ve hareketi durdur';
      kok.classList.toggle('hareket-durdu', elleDurdu);
    };
    hdYaz();
    hd.addEventListener('click', function () {
      elleDurdu = !elleDurdu;
      try { if (elleDurdu) sessionStorage.setItem('hareket', 'durdu'); else sessionStorage.removeItem('hareket'); } catch (e) { /* yalnız bu sayfada geçerli kalır */ }
      hdYaz();
      hareketDinleyici.forEach(function (fn) { fn(); });
      if (elleDurdu) [].forEach.call(document.querySelectorAll('video'), function (v) { v.pause(); });
    });
    yol.appendChild(hd);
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

  /* 3 · film durumu: sayfada aynı anda tek film kaynağı bağlı kalır.
     Açılış önizlemesi, alan kesitleri ve satır filmleri birbirini bu kancalarla durdurur. */
  var onizlemeDur = function () {}; /* açılış şeridindeki önizleme kurulunca dolar */
  var katalogDur = function () {}; /* işler bölümü kurulunca dolar */
  var katalogCalisiyor = function () { return false; };
  var satirGoster = null; /* işler bölümü kurulunca dolar: kimliği verilen satıra iner ve satırı açar */

  /* 3b · açılış şeridi: karma önizleme (14 Ara, kurucu: "tek bir iş yapmış gibi gözükmesin");
     Es Cubells ile açılır, öteki işlerle sürer. Karede sessiz döner (13 Ara: telefonda da);
     tıklayınca sayfa işler bölümüne iner; bağlantı bir satırı gösteriyorsa o satır açılır.
     Etiket filmi izler: data-bolumler "saniye|ad|tür" sırasıyla o an ekrandaki işi yazar; film durunca ilk işe döner.
     Veri tasarrufu ya da az hareket açıksa kare fotoğraf kalır. Aynı anda tek film kaynağı kuralı burada da geçerli. */
  var onFilm = document.getElementById('acilis-film');
  var onKare = onFilm && onFilm.querySelector('.acilis-film-kare');
  var onKaynak = onFilm && onFilm.getAttribute('data-onizleme');
  if (onKare && onKaynak) {
    var onV = null, onGorunur = false;
    var onBolum = (onFilm.getAttribute('data-bolumler') || '').split(';').map(function (s) {
      var p = s.split('|'); return { t: parseFloat(p[0]), ad: p[1], tur: p[2] };
    }).filter(function (b) { return b.ad && b.tur && !isNaN(b.t); });
    var onAd = onFilm.querySelector('.acilis-film-ad'), onTur = onFilm.querySelector('.tur-ad'), onSimdi = 0;
    var onEtiket = function (t) {
      var i = 0;
      for (var k = 0; k < onBolum.length; k++) if (t >= onBolum[k].t) i = k;
      if (i === onSimdi || !onAd || !onTur || !onBolum.length) return;
      onSimdi = i; onAd.textContent = onBolum[i].ad; onTur.textContent = onBolum[i].tur;
    };
    onizlemeDur = function () {
      if (!onV) return;
      var v = onV;
      onV = null;
      onKare.classList.remove('oynuyor');
      v.pause();
      onEtiket(0);
      setTimeout(function () {
        v.removeAttribute('src'); v.load();
        if (v.parentNode) v.parentNode.removeChild(v);
      }, 540);
    };
    var onOynat = function () {
      if (onV || !onGorunur || !kendiliginden() || katalogCalisiyor()) return;
      if (!onKare.offsetWidth) return;
      var v = onV = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.preload = 'none'; v.tabIndex = -1; v.disablePictureInPicture = true;
      v.addEventListener('playing', function () { if (onV === v) onKare.classList.add('oynuyor'); });
      ['pause', 'ended', 'error'].forEach(function (olay) {
        v.addEventListener(olay, function () { if (onV === v) onKare.classList.remove('oynuyor'); });
      });
      var say = function () { if (onV !== v) return; onEtiket(v.currentTime); requestAnimationFrame(say); };
      v.addEventListener('playing', say, { once: true });
      v.src = onKaynak;
      onKare.appendChild(v);
      var soz = v.play();
      if (soz && soz.catch) soz.catch(function () { if (onV === v) onizlemeDur(); });
    };
    if (gozcuVar) {
      new IntersectionObserver(function (g) {
        onGorunur = g[0].isIntersecting;
        if (onGorunur) onOynat(); else onizlemeDur();
      }, { threshold: 0.5 }).observe(onKare);
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) onizlemeDur(); else onOynat();
      });
      if (azHareket.addEventListener) azHareket.addEventListener('change', function () {
        if (azHareket.matches) onizlemeDur(); else onOynat();
      });
    }
  }
  if (onFilm) onFilm.addEventListener('click', function (e) {
    var id = (onFilm.getAttribute('href') || '').slice(1);
    if (!satirGoster || !satirGoster(id)) return; /* satır kurulmadıysa tarayıcı kendi iner */
    e.preventDefault();
    try { history.replaceState(null, '', '#' + id); } catch (x) { /* adres çubuğu aynı kalır */ }
  });

  /* 3c · işler: afişi ya da künyesi olan satır düğmeye dönüşür.
     Fareyle satırın üstüne gelince imlecin üstünde açık halka mercek belirir: önce afiş, sonra sessiz film.
     Tıklama, klavye ve dokunuş satırın altında önizleme açar (film + kaynaklı künye); aynı anda tek önizleme açık kalır.
     Her alanın başlığında 3 saniyelik kesit var: alan görününce sessiz döner, başka film varken durur.
     Tek film kaynağı kuralı burada da geçerli: katalog filmi başlarken öbür filmler durur, kesit en son sıradadır. */
  var katalog = document.getElementById('isler');
  var medyali = katalog ? [].slice.call(katalog.querySelectorAll('.satir')).filter(function (li) {
    return li.hasAttribute('data-afis') || !!li.querySelector('.satir-kunye');
  }) : [];
  var kesitler = katalog ? [].slice.call(katalog.querySelectorAll('.alan-kesit[data-film]')) : [];
  if (medyali.length || kesitler.length) {
    var inceImlec = window.matchMedia('(hover: hover) and (pointer: fine)');
    var sessizFilm = function (kaynak) {
      var v = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.preload = 'none'; v.tabIndex = -1; v.disablePictureInPicture = true;
      v.src = kaynak;
      return v;
    };
    var birak = function (v) {
      v.pause();
      setTimeout(function () {
        v.removeAttribute('src'); v.load();
        if (v.parentNode) v.parentNode.removeChild(v);
      }, 480);
    };
    var oburleriDurdur = function () { onizlemeDur(); kesitDur(); };

    /* alan kesiti: en çok görünen tek kesit döner; kaynak durunca bırakılır */
    var kesitCalan = null, kesitZaman = 0;
    var kesitDur = function () {
      if (!kesitCalan) return;
      var k = kesitCalan;
      kesitCalan = null;
      k.classList.remove('oynuyor');
      if (k._v) { var v = k._v; k._v = null; birak(v); }
    };
    var kesitOynat = function (k) {
      if (kesitCalan === k) return;
      kesitDur();
      onizlemeDur();
      kesitCalan = k;
      var v = k._v = sessizFilm(k.getAttribute('data-film'));
      v.preload = 'auto';
      v.addEventListener('playing', function () { if (k._v === v) k.classList.add('oynuyor'); });
      v.addEventListener('error', function () { if (k._v === v) { k._hata = true; kesitDur(); } });
      k.appendChild(v);
      var soz = v.play();
      if (soz && soz.catch) soz.catch(function () { if (k._v === v) { k._hata = true; kesitDur(); } });
    };
    var kesitSec = function () {
      if (!kesitler.length) return;
      if (!kendiliginden() || document.hidden || kmSatir || kmV || (acikSatir && acikSatir._v)) { kesitDur(); return; }
      var en = null;
      kesitler.forEach(function (k) { if (!k._hata && (k._oran || 0) >= 0.6 && (!en || k._oran > en._oran)) en = k; });
      if (en) kesitOynat(en);
      else if (kesitCalan && !((kesitCalan._oran || 0) >= 0.3)) kesitDur();
    };
    var kesitDene = function () { clearTimeout(kesitZaman); kesitZaman = setTimeout(kesitSec, 300); };
    if (gozcuVar && kesitler.length) {
      var kesitGozcu = new IntersectionObserver(function (girdiler) {
        girdiler.forEach(function (g) { g.target._oran = g.isIntersecting ? g.intersectionRatio : 0; });
        kesitSec();
      }, { threshold: [0, 0.3, 0.6, 1] });
      kesitler.forEach(function (k) { kesitGozcu.observe(k); });
    }

    /* mercek */
    var km = null, kmIc = null, kmKare = null, kmImg = null, kmV = null, kmSatir = null;
    var kmX = 0, kmY = 0, kmHx = 0, kmHy = 0, kmDongu = 0, kmGecikme = 0, kmKapat = 0;
    var kmYaz = function () { km.style.transform = 'translate3d(' + kmX.toFixed(1) + 'px,' + kmY.toFixed(1) + 'px,0)'; };
    var kmAdim = function () {
      var dx = kmHx - kmX, dy = kmHy - kmY;
      if (azHareket.matches || Math.abs(dx) + Math.abs(dy) < 0.4) { kmX = kmHx; kmY = kmHy; kmYaz(); kmDongu = 0; return; }
      kmX += dx * 0.2; kmY += dy * 0.2;
      kmYaz();
      kmDongu = requestAnimationFrame(kmAdim);
    };
    var kmFilmBirak = function () {
      clearTimeout(kmGecikme);
      if (!kmV) return;
      var v = kmV;
      kmV = null;
      kmIc.classList.remove('oynuyor');
      birak(v);
    };
    var kmKur = function () {
      km = document.createElement('div');
      km.className = 'katalog-mercek';
      km.setAttribute('aria-hidden', 'true');
      km.innerHTML = '<div class="km-ic"><div class="km-kare"><img alt="" decoding="async"></div>' +
        '<span class="km-halka"><svg viewBox="0 0 100 100" focusable="false"><circle cx="50" cy="50" r="49" pathLength="100" stroke-dasharray="88 12"/></svg></span></div>';
      kmIc = km.firstChild; kmKare = kmIc.firstChild; kmImg = kmKare.firstChild;
      document.body.appendChild(km);
    };
    var kmGoster = function (li, e) {
      clearTimeout(kmKapat);
      if (!km) kmKur();
      kmHx = e.clientX; kmHy = e.clientY;
      if (!kmIc.classList.contains('acik')) { kmX = kmHx; kmY = kmHy; kmYaz(); }
      else if (!kmDongu) kmDongu = requestAnimationFrame(kmAdim);
      if (kmSatir === li) return;
      kmSatir = li;
      kesitDur();
      kmFilmBirak();
      kmImg.src = li.getAttribute('data-afis');
      kmIc.classList.add('acik');
      var f = li.getAttribute('data-film');
      if (!f || !kendiliginden()) return; /* hareket azaltılmışsa yalnız afiş */
      kmGecikme = setTimeout(function () {
        if (kmSatir !== li) return; /* satırlar arasında hızlı geçişte film açılmaz */
        oburleriDurdur();
        var v = kmV = sessizFilm(f);
        v.addEventListener('playing', function () { if (kmV === v) kmIc.classList.add('oynuyor'); });
        v.addEventListener('error', function () { if (kmV === v) kmFilmBirak(); });
        kmKare.appendChild(v);
        var soz = v.play();
        if (soz && soz.catch) soz.catch(function () { if (kmV === v) kmFilmBirak(); });
      }, 140);
    };
    var kmGizle = function () {
      clearTimeout(kmKapat);
      kmSatir = null;
      kmFilmBirak();
      if (kmIc) kmIc.classList.remove('acik');
      kesitDene();
    };

    /* satır altı önizleme */
    var acikSatir = null;
    var fdYaz = function (li, acik) {
      if (!li._fd) return;
      li._fd.classList.toggle('acik', acik);
      li._fd.setAttribute('aria-label', (acik ? 'Filmi durdur: ' : 'Filmi oynat: ') + li._ad);
    };
    var panelFilmBirak = function (li) {
      if (!li || !li._v) return;
      var v = li._v;
      li._v = null;
      li._kare.classList.remove('oynuyor');
      fdYaz(li, false);
      birak(v);
    };
    var panelOynat = function (li) {
      var f = li.getAttribute('data-film');
      if (!f || li._v) return;
      oburleriDurdur();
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
    };
    var panelGozcu = gozcuVar ? new IntersectionObserver(function (girdiler) {
      girdiler.forEach(function (g) {
        var li = g.target._li;
        if (!li || li._panel.hidden) return;
        if (g.intersectionRatio < 0.2) panelFilmBirak(li);
        else if (g.intersectionRatio >= 0.5 && !li._v && !li._kapali && kendiliginden()) panelOynat(li);
      });
    }, { threshold: [0, 0.2, 0.5] }) : null;
    var panelKur = function (li) {
      li._kurulu = true;
      if (li.getAttribute('data-afis')) kareKur(li);
      /* yan sütun: kaynaklı künye */
      var yan = document.createElement('div');
      yan.className = 'panel-yan';
      var ky = li.querySelector('.satir-kunye');
      if (ky) { ky.hidden = false; yan.appendChild(ky); }
      /* o işin adıyla hazır mesaj: ilgi en yüksekken yazmak tek dokunuş */
      var wa = document.getElementById('wa');
      if (wa && li._ad) {
        var yz = document.createElement('a');
        yz.className = 'panel-yaz';
        yz.href = wa.href.split('?')[0] + '?text=' + encodeURIComponent('Merhaba Orkun, orkuntaskin.com’da ' + li._ad + ' işini gördüm. Benzer bir iş için yazıyorum.\nİş: \nŞehir: \nTarih: ');
        yz.innerHTML = 'Benzer bir iş için yaz <span aria-hidden="true">↗</span>';
        yan.appendChild(yz);
      }
      if (yan.firstChild) li._panel.appendChild(yan);
    };
    var kareKur = function (li) {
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
    };
    var panelKapa = function (li) {
      panelFilmBirak(li);
      li._panel.hidden = true;
      li._dugme.setAttribute('aria-expanded', 'false');
      li.classList.remove('acik');
      if (acikSatir === li) acikSatir = null;
      kesitDene();
    };
    var panelAc = function (li) {
      if (acikSatir && acikSatir !== li) panelKapa(acikSatir);
      acikSatir = li;
      kmGizle();
      if (!li._kurulu) panelKur(li);
      li._panel.hidden = false;
      li._dugme.setAttribute('aria-expanded', 'true');
      li.classList.add('acik');
      if (!li._kapali && kendiliginden()) panelOynat(li);
    };

    medyali.forEach(function (li, n) {
      var ic = li.querySelector('.satir-ic');
      if (!ic) return;
      var ad = li.querySelector('.satir-ad');
      li._ad = ad ? ad.textContent.trim() : 'iş';
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'satir-ic satir-dugme';
      while (ic.firstChild) d.appendChild(ic.firstChild);
      var isaret = document.createElement('span');
      isaret.className = 'satir-isaret';
      isaret.setAttribute('aria-hidden', 'true');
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

    katalogDur = function () { kmFilmBirak(); kesitDur(); if (acikSatir) panelFilmBirak(acikSatir); };
    katalogCalisiyor = function () { return !!kmV || !!kesitCalan || !!(acikSatir && acikSatir._v); };
    satirGoster = function (id, aninda) {
      var li = document.getElementById(id);
      if (!li || !li._dugme) return false;
      li._kapali = false;
      panelAc(li);
      li.scrollIntoView({ block: 'start', behavior: !aninda && kendiliginden() ? 'smooth' : 'auto' });
      try { li._dugme.focus({ preventScroll: true }); } catch (x) { li._dugme.focus(); }
      return true;
    };

    /* afişler bölüm yaklaşınca önceden gelir; filmler yalnız istenince */
    var afisYukle = function () {
      medyali.forEach(function (li) {
        var f = li.getAttribute('data-afis');
        if (!f) return;
        var i = new Image(); i.decoding = 'async'; i.src = f;
      });
    };
    if (gozcuVar) {
      var yaklas = new IntersectionObserver(function (g) {
        if (!g[0].isIntersecting) return;
        afisYukle();
        yaklas.disconnect();
      }, { rootMargin: '700px 0px' });
      yaklas.observe(katalog);
    } else afisYukle();
    document.addEventListener('visibilitychange', function () { if (document.hidden) katalogDur(); else kesitDene(); });
    if (azHareket.addEventListener) azHareket.addEventListener('change', function () { if (azHareket.matches) katalogDur(); else kesitDene(); });
  }

  /* 3b · kayan logo şeridi: hareket CSS'te; düğme durdurur, şerit ekranda değilken de durur */
  var kayan = document.getElementById('marka-kayan');
  var kayanDugme = document.getElementById('marka-dur');
  if (kayan && kayanDugme) {
    kayanDugme.hidden = false;
    kayanDugme.addEventListener('click', function () {
      var durdu = kayan.classList.toggle('durdu');
      kayanDugme.textContent = durdu ? 'Oynat' : 'Durdur';
      kayanDugme.setAttribute('aria-label', durdu ? 'Marka şeridini oynat' : 'Marka şeridini durdur');
    });
    if (gozcuVar) {
      new IntersectionObserver(function (g) {
        kayan.classList.toggle('disarida', !g[g.length - 1].isIntersecting);
      }, { rootMargin: '120px 0px' }).observe(kayan);
    }
  }
  /* şerit yaklaşınca bütün logolar yüklenir; yoksa yandan giren logo boş gelip sonradan beliriyor */
  if (kayan && gozcuVar) {
    var kayanYukle = new IntersectionObserver(function (g) {
      if (!g[g.length - 1].isIntersecting) return;
      kayanYukle.disconnect();
      [].forEach.call(kayan.querySelectorAll('img'), function (i) { i.loading = 'eager'; });
    }, { rootMargin: '900px 0px' });
    kayanYukle.observe(kayan);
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
        function () { bildir('Kopyalanamadı. Adresi seçip kopyalayabilirsiniz.', false); }
      );
    });
  }

  /* 5 · halka mercek: portrenin üstünde gezen açık halka, içinden portre başka bir dille görünür.
     Fotoğrafın kendisi değişmez; katman bir kez çizilir, yalnız halkanın yeri oynar.
     Dinlenmede yalnız küçük, ince halka kalır (boş kağıtta); dolgu imleç ya da dokunuşla gelir.
     Kip: ?halka=tarama (varsayılan) | glif | nokta | yok */
  var mercek = document.getElementById('mercek');
  var foto = mercek && mercek.querySelector('img');
  var kip = (/[?&]halka=([a-z]+)/.exec(location.search) || [])[1] || 'tarama';
  if (['glif', 'nokta', 'tarama', 'yok'].indexOf(kip) < 0) kip = 'tarama';
  var kirpar = window.CSS && CSS.supports && (CSS.supports('clip-path', 'circle(4px at 4px 4px)') || CSS.supports('-webkit-clip-path', 'circle(4px at 4px 4px)'));
  if (foto && kip !== 'yok' && kirpar) {
    var DINLENME = [0.15, 0.44], YUZ = [0.47, 0.23]; /* kareye oranla: omuz yanındaki boş kağıt ve yüz */
    var YAZI = 'ORKUNTAŞKIN·KREATİFDİREKTÖR·COLDOPEN·';
    var AGIRLIK = [200, 300, 400, 500, 650, 800];
    var w = 0, h = 0, r = 0, rc = 0, rh = 0, x = 0, y = 0, hx = 0, hy = 0, dongu = 0, icerde = false, donus = null, kuruldu = false;
    var kat = document.createElement('canvas');
    kat.className = 'mercek-kat';
    kat.setAttribute('aria-hidden', 'true');
    var halka = document.createElement('div');
    halka.className = 'mercek-halka';
    halka.setAttribute('aria-hidden', 'true');
    halka.innerHTML = '<svg viewBox="0 0 100 100" focusable="false"><circle cx="50" cy="50" r="49" pathLength="100" stroke-dasharray="88 12"/></svg>';

    var yerYaz = function () {
      mercek.style.setProperty('--x', x.toFixed(1) + 'px');
      mercek.style.setProperty('--y', y.toFixed(1) + 'px');
      mercek.style.setProperty('--r', rc.toFixed(1) + 'px');
    };
    var kucuk = function () { return Math.max(28, r * 0.58); }; /* dinlenme yarıçapı */
    var sinir = function (px, py) {
      return [Math.max(rh, Math.min(w - rh, px)), Math.max(rh, Math.min(h - rh, py))];
    };
    var adim = function () {
      var dx = hx - x, dy = hy - y, dr = rh - rc;
      if (azHareket.matches || Math.abs(dx) + Math.abs(dy) + Math.abs(dr) < 0.3) {
        x = hx; y = hy; rc = rh; yerYaz(); dongu = 0;
        return;
      }
      x += dx * 0.14; y += dy * 0.14; rc += dr * 0.12;
      yerYaz();
      dongu = requestAnimationFrame(adim);
    };
    /* etkin: tam yarıçap + dolgu; değilse küçük ince halka */
    var git = function (px, py, etkin) {
      rh = etkin ? r : kucuk();
      mercek.classList.toggle('etkin', !!etkin);
      var s = sinir(px, py);
      hx = s[0]; hy = s[1];
      if (!dongu) dongu = requestAnimationFrame(adim);
    };
    var dinlen = function () { icerde = false; git(w * DINLENME[0], h * DINLENME[1], false); };

    var ciz = function () {
      var oran = Math.min(window.devicePixelRatio || 1, 2);
      var c = kat.getContext('2d');
      var hw, hh, yz = 0;
      if (kip === 'glif') { yz = Math.max(7, Math.min(9.5, w / 62)); hw = yz * 0.6; hh = yz * 0.96; }
      else if (kip === 'nokta') { hw = hh = Math.max(5, w / 86); }
      else { hw = 2; hh = Math.max(4, w / 110); }
      var sut = Math.max(1, Math.floor(w / hw)), sat = Math.max(1, Math.floor(h / hh));
      hw = w / sut; hh = h / sat;
      var ornek = document.createElement('canvas');
      ornek.width = sut; ornek.height = sat;
      var oc = ornek.getContext('2d', { willReadFrequently: true });
      oc.imageSmoothingQuality = 'high';
      var v;
      try {
        oc.drawImage(foto, 0, 0, sut, sat);
        v = oc.getImageData(0, 0, sut, sat).data;
      } catch (hata) { return false; }
      kat.width = Math.round(w * oran); kat.height = Math.round(h * oran);
      c.setTransform(oran, 0, 0, oran, 0, 0);
      c.fillStyle = '#1B1714';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#BFE8EE';
      var n = sut * sat, i, l, a;
      if (kip === 'glif') {
        c.textBaseline = 'top';
        for (a = 0; a < AGIRLIK.length; a++) {
          c.font = AGIRLIK[a] + ' ' + yz.toFixed(2) + 'px "Geist Mono", ui-monospace, Menlo, monospace';
          for (i = 0; i < n; i++) {
            /* siluetin dışı da yazı alanı: en ince, en soluk harf */
            l = v[i * 4 + 3] < 128 ? 0 : 0.06 + 0.94 * Math.pow(v[i * 4] / 255, 0.85);
            if (Math.min(AGIRLIK.length - 1, Math.floor(l * AGIRLIK.length)) !== a) continue;
            c.globalAlpha = 0.11 + 0.89 * Math.pow(l, 1.25);
            c.fillText(YAZI.charAt(i % YAZI.length), (i % sut) * hw, Math.floor(i / sut) * hh);
          }
        }
      } else if (kip === 'nokta') {
        c.beginPath();
        for (i = 0; i < n; i++) {
          l = v[i * 4 + 3] < 128 ? 0.4 : Math.sqrt(v[i * 4] / 255) * hw * 0.52 + 0.4;
          var nx = (i % sut + 0.5) * hw, ny = (Math.floor(i / sut) + 0.5) * hh;
          c.moveTo(nx + l, ny);
          c.arc(nx, ny, l, 0, 6.2832);
        }
        c.fill();
      } else {
        for (i = 0; i < n; i++) {
          if (v[i * 4 + 3] < 128) continue;
          l = (0.08 + 0.84 * v[i * 4] / 255) * hh;
          c.fillRect((i % sut) * hw, Math.floor(i / sut) * hh + (hh - l) / 2, hw + 0.5, l);
        }
      }
      c.globalAlpha = 1;
      return true;
    };

    var olc = function () {
      var k = mercek.getBoundingClientRect();
      if (!k.width || (kuruldu && Math.abs(k.width - w) < 1)) return;
      w = k.width; h = k.height;
      r = Math.max(50, Math.min(104, w * 0.17));
      if (ciz() === false) return;
      var ilk = !kuruldu;
      kuruldu = true;
      if (ilk && !azHareket.matches) {
        /* açılış jesti: dolu mercek yüzde belirir, küçülüp boş kağıttaki yerine süzülür */
        rc = rh = r;
        mercek.classList.add('etkin');
        var b = sinir(w * YUZ[0], h * YUZ[1]);
        x = hx = b[0]; y = hy = b[1];
        yerYaz();
        setTimeout(function () { if (!icerde) dinlen(); }, 1400);
      } else if (!icerde) {
        rc = rh = kucuk();
        var s = sinir(w * DINLENME[0], h * DINLENME[1]);
        x = hx = s[0]; y = hy = s[1];
        yerYaz();
      } else {
        rc = rh = r;
        yerYaz();
      }
      mercek.classList.add('hazir');
    };

    var kur = function () {
      mercek.appendChild(kat);
      mercek.appendChild(halka);
      var basla = function () {
        olc();
        if ('ResizeObserver' in window) new ResizeObserver(function () { olc(); }).observe(mercek);
        else window.addEventListener('resize', olc);
      };
      if (kip === 'glif' && document.fonts && document.fonts.load) {
        document.fonts.load('500 10px "Geist Mono"').then(basla, basla);
      } else {
        basla();
      }
      var izle = function (e) {
        if (!kuruldu) return;
        var k = mercek.getBoundingClientRect();
        icerde = true;
        clearTimeout(donus);
        git(e.clientX - k.left, e.clientY - k.top, true);
        if (e.pointerType === 'touch') donus = setTimeout(dinlen, 2600);
      };
      mercek.addEventListener('pointermove', izle);
      mercek.addEventListener('pointerdown', izle);
      mercek.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'touch' || !kuruldu) return;
        dinlen();
      });
    };
    if (foto.complete && foto.naturalWidth) kur();
    else foto.addEventListener('load', kur, { once: true });
  }

  /* 8 · çapalar: açık renkli sahneler kalktı, her iş siyah bölümde kendi alanının satırı.
     Eski bağla gelen ziyaretçi yeni yerine iner, adres çubuğu da düzelir; bir satırın bağı o satırı açar. */
  var ESKI_CAPA = { 'butun-isler': 'isler', 'agirlama': 'alan-02', 'portfoy': 'alan-03', 'ssc': 'alan-04', 'lansman': 'alan-05', 'grand-blanco': 'alan-03', 'ruins': 'alan-01', 'danis': 'alan-02' };
  var capaIsle = function () {
    var ad = location.hash.slice(1), yeni = ESKI_CAPA[ad];
    if (yeni && document.getElementById(yeni)) {
      try { history.replaceState(null, '', '#' + yeni); } catch (e) { location.hash = yeni; return; }
      document.getElementById(yeni).scrollIntoView();
      return;
    }
    var h = ad && document.getElementById(ad);
    if (h && h.classList.contains('satir') && satirGoster) satirGoster(ad, true);
  };
  capaIsle();
  window.addEventListener('hashchange', capaIsle);

})();
