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

  /* 0 · eski çapalar: ayrı "bütün işler" dizini kalktı, her iş kendi alanının sahnesinde.
     Eski bağla gelen ziyaretçi yeni yerine iner, adres çubuğu da düzelir. */
  var ESKI_CAPA = { 'butun-isler': 'isler', 'alan-01': 'es-cubells', 'alan-02': 'agirlama', 'alan-03': 'portfoy', 'alan-04': 'ssc', 'alan-05': 'lansman', 'grand-blanco': 'portfoy', 'ruins': 'es-cubells', 'danis': 'agirlama' };
  var capaDuzelt = function () {
    var yeni = ESKI_CAPA[location.hash.slice(1)];
    var h = yeni && document.getElementById(yeni);
    if (!h) return;
    try { history.replaceState(null, '', '#' + yeni); } catch (e) { location.hash = yeni; return; }
    h.scrollIntoView();
  };
  capaDuzelt();
  window.addEventListener('hashchange', capaDuzelt);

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

  /* 3 · kare canlanır: kapağın üstünde sessiz kısa film.
     Aynı anda tek film kaynağı bağlı kalır; her karede oynat/durdur düğmesi ve zaman kodu var. */
  var kareler = [].slice.call(document.querySelectorAll('.kare[data-film]'));
  var vitrinler = kareler.filter(function (k) { return k.hasAttribute('data-vitrin'); });
  var etkin = null;
  var onizlemeDur = function () {}; /* açılış şeridindeki önizleme kurulunca dolar */
  var onizlemeDene = function () {};

  function sureYaz(sn) {
    sn = Math.max(0, Math.floor(sn || 0));
    return '00:' + (sn < 10 ? '0' : '') + sn;
  }
  function dugmeYaz(kare, oynuyor) {
    var d = kare._dugme;
    if (!d) return;
    d.setAttribute('aria-label', (oynuyor ? 'Filmi durdur: ' : 'Filmi oynat: ') + kare._ad);
    d.classList.toggle('acik', oynuyor);
  }
  function kapak(kare) {
    kare.classList.remove('oynuyor');
    dugmeYaz(kare, false);
    if (kare._tc) kare._tc.textContent = sureYaz(kare._sure);
    if (kare._zaman) kare._zaman(-1);
  }
  /* film öğesini söker: kaynağı da bırakır ki indirme sürmesin */
  function sok(v, gecikme) {
    v.pause();
    setTimeout(function () {
      v.removeAttribute('src'); v.load();
      if (v.parentNode) v.parentNode.removeChild(v);
    }, gecikme || 0);
  }
  /* durdurmak kaynağı da bırakır: kapak geri gelir, film öğesi geçiş bitince sökülür */
  function durdur(kare) {
    var v = kare._film;
    kare._no = (kare._no || 0) + 1;
    kare._istek = false; kare._elle = false;
    kare._tut = false; kare._durak = null; kare._sira = null;
    clearTimeout(kare._bekle); clearTimeout(kare._tutSaat);
    kapak(kare);
    if (etkin === kare) etkin = null;
    kare._film = null;
    [].forEach.call(kare.querySelectorAll('video'), function (x) { sok(x, x === v ? 540 : 0); });
  }
  /* karenin o an oynatacağı dosya: sıradaki işin kendi filmi varsa o, yoksa sahne filmi */
  function kaynak(kare) {
    var p = kare._sira;
    return (p && p._dosya) || kare.getAttribute('data-film');
  }
  /* iş listesi (kendi filmi olan iş varsa kurulur): film bir işten ötekine kendisi geçer.
     Aynı filmde art arda gelen parçalar kesintisiz sürer; kaynak değişiyorsa yeni dosya yüklenir. */
  function sonraki(kare) {
    var l = kare._liste, p = kare._sira;
    if (!l || !l.length) { durdur(kare); return; }
    var n = l[(l.indexOf(p) + 1) % l.length];
    kare._sira = n;
    if (p && !p._dosya && !n._dosya && Math.abs(n._bas - p._son) < 0.05) return;
    iseGit(kare);
    if (kare._zaman) kare._zaman(n._bas); /* listede yanan satır dosya yüklenirken eski işte kalmasın */
  }
  /* kendi filmi açılmayan iş: sahne filminde parçası varsa ona döner, yoksa listeden düşer */
  function dosyaDustu(kare, p) {
    p._dosya = null;
    if (p._yedek) { p._bas = p._yedek[0]; p._son = p._yedek[1]; iseGit(kare); return; }
    var l = kare._liste, i = l.indexOf(p);
    l.splice(i, 1);
    if (!l.length) { durdur(kare); return; }
    kare._sira = l[i % l.length];
    iseGit(kare);
  }
  function cal(kare, v) {
    var no = kare._no;
    var soz = v.play();
    if (soz && soz.catch) soz.catch(function () {
      if (kare._no !== no || kare._film !== v) return; /* eski isteğin sonucu yenisine karışmasın */
      if (v.error && kare._sira && kare._sira._dosya === v._kaynak) return; /* açılmayan dosyayı hata olayı karşılar */
      durdur(kare);
    });
  }
  function filmKur(kare) {
    var eski = kare._film;
    var p = kare._sira;
    var v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = !kare._liste; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.preload = 'none'; v.tabIndex = -1; v.disablePictureInPicture = true;
    v._kaynak = kaynak(kare);
    v.addEventListener('playing', function () {
      if (kare._film !== v || !kare._istek) return;
      kare.classList.add('oynuyor');
      dugmeYaz(kare, true);
    });
    v.addEventListener('loadedmetadata', function () {
      var s = kare._sira;
      if (kare._film === v && s && s._dosya === v._kaynak && isFinite(v.duration) && v.duration > 0) s._son = v.duration;
    });
    v.addEventListener('timeupdate', function () {
      if (kare._film !== v || !kare._istek) return;
      var s = kare._sira, t = v.currentTime;
      if (kare._tc) kare._tc.textContent = sureYaz(s ? s._once + Math.max(0, t - s._bas) : t);
      if (kare._zaman && kare.classList.contains('oynuyor')) kare._zaman(t);
      var d = kare._durak;
      if (d && d.length && !kare._tut && t >= d[0] - 0.3 && t < d[0] + 0.5) tut(kare, d.shift());
      if (s && !s._dosya && !kare._tut && !v.seeking && t >= s._son - 0.06) sonraki(kare);
    });
    v.addEventListener('pause', function () {
      /* liste kipinde dosyanın sonu da "durdu" der; kapak gelmesin, sıradaki iş başlayacak */
      if (kare._film === v && !kare._tut && !(kare._liste && v.ended)) kapak(kare);
    });
    v.addEventListener('ended', function () {
      if (kare._film !== v) return;
      if (kare._liste && kare._istek) sonraki(kare); else kapak(kare);
    });
    v.addEventListener('error', function () {
      if (kare._film !== v) return;
      var s = kare._sira;
      if (s && s._dosya && s._dosya === v._kaynak && kare._istek) dosyaDustu(kare, s); else kapak(kare);
    });
    /* sahne filminde parçaya atlanacaksa dosya o saniyeden açılır (ilk kare yanlış işten gelmesin) */
    v.src = v._kaynak + (p && !p._dosya && p._bas > 0.05 ? '#t=' + p._bas : '');
    kare.insertBefore(v, kare._dugme || null);
    kare._film = v;
    if (eski) {
      /* eski film son karesiyle altta kalır; yenisi oynamaya başlayınca sökülür */
      eski.pause();
      var bitti = false;
      var kaldir = function () { if (!bitti) { bitti = true; sok(eski, 0); } };
      v.addEventListener('playing', kaldir, { once: true });
      v.addEventListener('error', kaldir, { once: true });
      setTimeout(kaldir, 6000);
    }
    return v;
  }
  /* sıradaki işe gider: aynı dosyadaysa o saniyeye atlar, değilse dosyayı değiştirir */
  function iseGit(kare) {
    var p = kare._sira, v = kare._film;
    if (!v || v._kaynak !== kaynak(kare)) v = filmKur(kare);
    var bas = p ? p._bas : 0;
    var atlat = function () {
      if (kare._film !== v) return;
      try { if (Math.abs(v.currentTime - bas) > 0.25 || v.ended) v.currentTime = bas + 0.02; } catch (e) { /* tarayıcı reddederse baştan oynar */ }
    };
    if (v.readyState >= 1) atlat();
    else v.addEventListener('loadedmetadata', atlat, { once: true });
    if (v.paused || v.ended) cal(kare, v);
  }
  function oynat(kare, elle) {
    onizlemeDur();
    if (etkin && etkin !== kare) durdur(etkin);
    etkin = kare;
    kare._no = (kare._no || 0) + 1;
    kare._istek = true; kare._elle = !!elle;
    if (kare._liste) {
      if (!kare._sira) kare._sira = kare._liste[0];
      iseGit(kare);
      return;
    }
    cal(kare, kare._film || filmKur(kare));
  }

  /* takvimde elle seçilen gün: film her biletin sonunda (geçişten 0,15 sn önce) durur, bilet okunur.
     İki atölyeli günde ilk bilette 2,6 sn bekler, ikincide kalır. Film düğmesi ya da başka gün akışı sürdürür. */
  function tut(kare, an) {
    var v = kare._film;
    if (!v) return;
    kare._tut = true;
    v.pause();
    try { v.currentTime = an; } catch (e) { /* olduğu karede kalır */ }
    dugmeYaz(kare, false);
    clearTimeout(kare._tutSaat);
    if (kare._durak && kare._durak.length) kare._tutSaat = setTimeout(function () { surdur(kare); }, 2600);
  }
  function surdur(kare) {
    var v = kare._film;
    clearTimeout(kare._tutSaat);
    if (!v || !kare._tut) return;
    kare._tut = false;
    var soz = v.play();
    if (soz && soz.catch) soz.catch(function () { if (kare._film === v) kapak(kare); });
  }

  /* künye: iş satırının altındaki kaynaklı açıklama. Betik yoksa hepsi açık durur; betik kapatır,
     satır düğmesi açar. Aynı anda tek künye açık kalır; kapanan künye sayfayı kaydırmasın diye
     dokunulan satırın ekrandaki yeri korunur (kaydırma çapası olmayan tarayıcılar için). */
  var acikKunye = null;
  function kunyeYaz(d, acik) {
    d._kunye.hidden = !acik;
    d.setAttribute('aria-expanded', acik ? 'true' : 'false');
    if (acik) acikKunye = d; else if (acikKunye === d) acikKunye = null;
  }
  function kunyeAc(d) {
    if (!d._kunye || acikKunye === d) return;
    var once = d.getBoundingClientRect().top;
    if (acikKunye) kunyeYaz(acikKunye, false);
    kunyeYaz(d, true);
    var fark = d.getBoundingClientRect().top - once;
    if (Math.abs(fark) > 1) window.scrollBy({ top: fark, left: 0, behavior: 'instant' });
  }
  [].forEach.call(document.querySelectorAll('.makara-parca[aria-controls]'), function (d) {
    var k = document.getElementById(d.getAttribute('aria-controls'));
    if (!k) return;
    d._kunye = k;
    kunyeYaz(d, false);
    /* filmi olmayan iş: düğme yalnız künyeyi açıp kapatır, film oynuyormuş gibi yapmaz */
    if (d.classList.contains('makara-parca--yazi')) d.addEventListener('click', function () {
      if (acikKunye === d) kunyeYaz(d, false); else kunyeAc(d);
    });
  });

  /* sahne makarası: her işin filmdeki başlangıç ve bitiş saniyesi listede (data-bas, data-son);
     kendi filmi olan iş onu taşır (data-film, data-sure). Film döndükçe o anki iş yanar, çubuğu dolar;
     işe ya da takvim gününe dokununca film o işe atlar. */
  function atla(kare, p) {
    kare._kapali = false;
    kare._tut = false; kare._durak = null; clearTimeout(kare._tutSaat);
    if (kare._liste) {
      kare._sira = p;
      if (!kare._istek) oynat(kare, true);
      else { kare._elle = true; iseGit(kare); }
      return;
    }
    if (!kare._istek) oynat(kare, true);
    else kare._elle = true;
    var v = kare._film;
    if (!v) return;
    if (v.paused) { var soz = v.play(); if (soz && soz.catch) soz.catch(function () { /* tarayıcı reddederse kapak kalır */ }); }
    var gec = function () { try { v.currentTime = p._bas + 0.02; } catch (e) { /* tarayıcı reddederse baştan oynar */ } };
    if (v.readyState >= 1) gec();
    else v.addEventListener('loadedmetadata', gec, { once: true });
  }
  function parcaKur(kare, is) {
    var parcalar = [].slice.call(is.querySelectorAll('[data-bas], .makara-parca[data-film]'));
    if (!parcalar.length) return;
    var ssc = is.classList.contains('sahne--ssc');
    var etiket = null, gunYaz = null, adYaz = null, gunIlk = '', adIlk = '';
    if (ssc) {
      gunYaz = is.querySelector('.ssc-simdi-gun');
      adYaz = is.querySelector('.ssc-simdi-ad');
      if (gunYaz) gunIlk = gunYaz.textContent;
      if (adYaz) adIlk = adYaz.textContent;
    } else {
      etiket = document.createElement('span');
      etiket.className = 'kare-etiket'; etiket.setAttribute('aria-hidden', 'true');
      kare.appendChild(etiket);
    }
    var once = 0;
    parcalar.forEach(function (p) {
      var ad = p.querySelector('.parca-ad'), yer = p.querySelector('.parca-yer'), tur = p.querySelector('.parca-is');
      p._bas = parseFloat(p.getAttribute('data-bas')) || 0;
      p._son = parseFloat(p.getAttribute('data-son')) || p._bas + 1;
      p._dosya = p.getAttribute('data-film');
      if (p._dosya) {
        if (p.hasAttribute('data-bas')) p._yedek = [p._bas, p._son];
        p._bas = 0;
        p._son = parseFloat(p.getAttribute('data-sure')) || 10;
      }
      p._once = once; /* listede bu işten önce geçen süre: zaman kodu baştan sayar */
      once += p._son - p._bas;
      p._gun = p.getAttribute('data-gun') || (ad ? ad.textContent : '');
      if (p.hasAttribute('data-atolye')) {
        p._atolye = p.getAttribute('data-atolye').split('|').map(function (x) {
          var y = x.split('~');
          if (y.length < 2) return x;
          return /^\d/.test(y[0]) ? y[0] + ' · ' + y[1] : y[1] + ' · ' + y[0];
        });
      } else if (ssc) {
        p._atolye = [tur ? tur.textContent : ''];
      }
      p._etiket = (ad ? ad.textContent : '') + (yer && yer.textContent ? ' · ' + yer.textContent : '');
      p.addEventListener('click', function () {
        /* açık künyeli, o an oynayan işe ikinci dokunuş yalnız künyeyi kapatır; film sürer */
        if (p._kunye && acikKunye === p && simdi === p && kare._istek) { kunyeYaz(p, false); return; }
        kunyeAc(p);
        atla(kare, p);
        kare._zaman(p._bas + 0.02);
        if (p.hasAttribute('data-atolye')) {
          var n = Math.max(1, p._atolye.length), boy = (p._son - p._bas) / n, d = [];
          for (var i = 1; i <= n; i++) d.push(p._bas + i * boy - 0.15);
          kare._durak = d;
        }
        /* bilet tam görünmeli; makara filminin yarısı görünmüyorsa (telefonda liste filmin altında) ona kayılır.
           Kayarken dokunmatik kural filmi "yarısı görünmüyor" diye kapatmasın: 1,5 sn pay */
        var r = kare.getBoundingClientRect();
        var ust = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ust-y')) || 0;
        var gorunen = Math.min(r.bottom, innerHeight) - Math.max(r.top, ust);
        if (ssc ? (r.top < ust || r.bottom > innerHeight) : gorunen < r.height * 0.5) {
          kare._kayis = Date.now();
          kare.scrollIntoView({ block: 'nearest', behavior: kendiliginden() ? 'smooth' : 'auto' });
        }
      });
    });
    if (parcalar.some(function (p) { return !!p._dosya; })) {
      kare._liste = parcalar.slice();
      kare._sure = once;
      if (kare._tc) kare._tc.textContent = sureYaz(once);
    }
    var simdi = null, sira = -1;
    kare._zaman = function (t) {
      var yeni = null;
      if (t >= 0) {
        if (kare._liste) yeni = kare._sira;
        else parcalar.forEach(function (p) { if (t >= p._bas && t < p._son) yeni = p; });
      }
      if (yeni !== simdi) {
        if (simdi) { simdi.classList.remove('simdi'); simdi.style.setProperty('--ilerleme', '0'); }
        if (yeni) yeni.classList.add('simdi');
        simdi = yeni; sira = -1;
        is.classList.toggle('calisiyor', !!yeni);
        if (etiket) etiket.textContent = yeni ? yeni._etiket : '';
        if (gunYaz) gunYaz.textContent = yeni ? yeni._gun : gunIlk;
        if (adYaz && !yeni) adYaz.textContent = adIlk;
      }
      if (!yeni) return;
      var oran = Math.min(1, Math.max(0, (t - yeni._bas) / (yeni._son - yeni._bas)));
      yeni.style.setProperty('--ilerleme', oran.toFixed(3));
      if (adYaz && yeni._atolye) {
        var i = Math.min(yeni._atolye.length - 1, Math.floor(oran * yeni._atolye.length));
        if (i !== sira) { sira = i; adYaz.textContent = yeni._atolye[i]; }
      }
    };
  }

  /* dokunmatik: en çok görünen tek kare oynar */
  function degerlendir() {
    kareler.forEach(function (k) {
      if (!k._oran) k._kapali = false;
      if (k._istek && !(k._oran >= 0.5) && !(k._kayis && Date.now() - k._kayis < 1500)) durdur(k);
    });
    if (!kendiliginden()) return;
    var calan = etkin && etkin._istek ? etkin : null;
    if (calan && (calan._elle || calan._oran >= 0.75)) return;
    var aday = null;
    kareler.forEach(function (k) { if (!aday && k._oran >= 0.75 && !k._kapali) aday = k; });
    if (aday && aday !== calan) oynat(aday, false);
  }

  /* masaüstü: vitrin filmleri (birçok işten hızlı kurgu) görününce kendiliğinden döner.
     Fare başka bir karedeyse ya da film elle açılmışsa ona dokunmaz; tek kaynak kuralı aynen. */
  function vitrinBaslat() {
    if (dokunmatik || !kendiliginden()) return;
    var calan = etkin && etkin._istek ? etkin : null;
    if (calan && (calan._elle || calan._ustunde || calan._oran >= 0.75)) return;
    var aday = null;
    vitrinler.forEach(function (k) { if (!aday && k._oran >= 0.75 && !k._kapali) aday = k; });
    if (aday && aday !== calan) oynat(aday, false);
    else if (!calan) onizlemeDene();
  }

  if (kareler.length) {
    kareler.forEach(function (kare) {
      kare._vitrin = kare.hasAttribute('data-vitrin');
      var is = kare.closest('.is') || kare;
      var baslik = is.querySelector('h3');
      kare._ad = baslik ? baslik.textContent.trim() : 'film';
      var d = document.createElement('button');
      d.type = 'button'; d.className = 'film-dugme';
      d.innerHTML = '<span class="film-simge" aria-hidden="true"></span>';
      kare.appendChild(d);
      kare._dugme = d;
      kare._sure = parseFloat(kare.getAttribute('data-sure')) || 0;
      if (kare._sure) {
        var tc = document.createElement('span');
        tc.className = 'tc'; tc.setAttribute('aria-hidden', 'true');
        tc.textContent = sureYaz(kare._sure);
        kare.appendChild(tc);
        kare._tc = tc;
      }
      dugmeYaz(kare, false);
      parcaKur(kare, is);
      d.addEventListener('click', function () {
        clearTimeout(kare._bekle);
        if (kare._tut) { kare._durak = null; surdur(kare); return; }
        if (kare._istek) { durdur(kare); kare._kapali = true; }
        else { kare._kapali = false; oynat(kare, true); }
      });
      if (!dokunmatik) {
        is.addEventListener('pointerenter', function (e) {
          if (e.pointerType !== 'touch') kare._ustunde = true;
          if (e.pointerType === 'touch' || kare._kapali || kare._istek || !kendiliginden()) return;
          clearTimeout(kare._bekle);
          kare._bekle = setTimeout(function () {
            /* beklerken tercih değişmiş ya da başka kare elle açılmış olabilir */
            if (kare._kapali || kare._istek || !kendiliginden()) return;
            if (etkin && etkin !== kare && etkin._elle) return;
            oynat(kare, false);
          }, 160);
        });
        is.addEventListener('pointerleave', function () {
          clearTimeout(kare._bekle);
          kare._ustunde = false;
          /* vitrin karesi görünür kaldıkça döner; elle kapatıldıysa yarısı kadrajdan çıkana dek kapalı */
          if (!kare._vitrin) kare._kapali = false;
          if (kare._istek && !kare._elle && !(kare._vitrin && kare._oran >= 0.5)) durdur(kare);
          setTimeout(vitrinBaslat, 220);
        });
      }
    });
    if (gozcuVar) {
      var sahne = new IntersectionObserver(function (girdiler) {
        girdiler.forEach(function (g) { g.target._oran = g.isIntersecting ? g.intersectionRatio : 0; });
        if (dokunmatik) degerlendir();
        else {
          kareler.forEach(function (k) {
            if (k._vitrin && !(k._oran >= 0.5)) k._kapali = false; /* kadrajdan uzaklaşınca elle kapatma unutulur */
            if (k._istek && (k._elle ? !k._oran : k._oran < 0.5)) durdur(k);
          });
          vitrinBaslat();
        }
      }, { threshold: [0, 0.5, 0.75, 1] });
      kareler.forEach(function (k) { sahne.observe(k); });
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) kareler.forEach(durdur);
      else if (dokunmatik) degerlendir();
      else vitrinBaslat();
    });
    var tercih = function () {
      /* durdur düğmesi elle açılmış filmi de durdurur; sistem tercihi yalnız kendiliğinden dönenleri */
      if (azHareket.matches) kareler.forEach(function (k) { if (!k._elle || elleDurdu) durdur(k); });
      else if (dokunmatik) degerlendir();
      else vitrinBaslat();
    };
    if (azHareket.addEventListener) azHareket.addEventListener('change', tercih);
  }

  /* 3b · açılış şeridi: Es Cubells önizlemesi. Masaüstünde küçük karede sessiz döner;
     tıklayınca sayfa filme iner ve asıl kare oynar. Dokunmatikte kare yalnız fotoğraf kalır,
     asıl kare görününce kendisi oynar. Aynı anda tek film kaynağı kuralı burada da geçerli. */
  var onFilm = document.getElementById('acilis-film');
  var hedefId = onFilm ? (onFilm.getAttribute('href') || '').slice(1) : '';
  var hedef = hedefId && document.getElementById(hedefId);
  var esKare = hedef && hedef.querySelector('.kare[data-film]');
  var onKare = onFilm && onFilm.querySelector('.acilis-film-kare');
  if (esKare && onKare && esKare._dugme) {
    var onV = null, onGorunur = false;
    onizlemeDur = function () {
      if (!onV) return;
      var v = onV;
      onV = null;
      onKare.classList.remove('oynuyor');
      v.pause();
      setTimeout(function () {
        v.removeAttribute('src'); v.load();
        if (v.parentNode) v.parentNode.removeChild(v);
      }, 540);
    };
    var onOynat = function () {
      if (onV || dokunmatik || !onGorunur || !kendiliginden()) return;
      if (etkin && etkin._istek) return;
      if (esKare._kapali) return; /* asıl film elle durdurulduysa aynı film üstte de dönmez */
      if (!onKare.offsetWidth) return; /* dar ekranda kare gizli */
      var v = onV = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.preload = 'none'; v.tabIndex = -1; v.disablePictureInPicture = true;
      v.addEventListener('playing', function () { if (onV === v) onKare.classList.add('oynuyor'); });
      ['pause', 'ended', 'error'].forEach(function (olay) {
        v.addEventListener(olay, function () { if (onV === v) onKare.classList.remove('oynuyor'); });
      });
      v.src = esKare.getAttribute('data-onizleme') || esKare.getAttribute('data-film');
      onKare.appendChild(v);
      var soz = v.play();
      if (soz && soz.catch) soz.catch(function () { if (onV === v) onizlemeDur(); });
    };
    onizlemeDene = onOynat;
    if (gozcuVar && !dokunmatik) {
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
      /* asıl kare durunca önizleme görünürse yeniden döner */
      hedef.addEventListener('pointerleave', function () { setTimeout(onOynat, 600); });
    }
    onFilm.addEventListener('click', function () {
      onizlemeDur();
      if (dokunmatik || !kendiliginden()) return;
      esKare._kapali = false;
      setTimeout(function () { oynat(esKare, true); }, 80);
    });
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
        function () { bildir('Kopyalanamadı. Adresi seçip kopyalayabilirsin.', false); }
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

  /* 9 · dar ekranda klavye sırası: film karesi görselde listenin üstünde duruyor (CSS order).
     Tab da aynı sırayı izlesin diye kare, kodda da takvimin ya da iş listesinin önüne taşınır;
     geniş ekranda eski yerine döner. Görünüm değişmez (sahne-yazi dar ekranda display:contents). */
  var dar = window.matchMedia('(max-width: 899.98px)');
  var sahneSira = [].slice.call(document.querySelectorAll('.sahne')).map(function (s) {
    var yazi = s.querySelector('.sahne-yazi');
    var film = s.querySelector(':scope > .ssc-telefon, :scope > .kare');
    var once = yazi && yazi.querySelector(':scope > .takvim, :scope > .makara-liste');
    return film && once ? { sahne: s, yazi: yazi, film: film, once: once } : null;
  }).filter(Boolean);
  var siraKur = function () {
    sahneSira.forEach(function (o) {
      var icerde = o.film.parentNode === o.yazi;
      if (dar.matches && !icerde) o.yazi.insertBefore(o.film, o.once);
      else if (!dar.matches && icerde) o.sahne.appendChild(o.film);
    });
  };
  siraKur();
  if (dar.addEventListener) dar.addEventListener('change', siraKur);
})();
