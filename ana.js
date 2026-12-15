/* orkuntaskin.com · v6 · ana sayfa canlı öğesi.
   Bir fikir (petrol nokta + çizgi) sırayla altı aşamadan geçer: fikir, çekim kadrajı, kurgu şeridi,
   tasarım, yazılım, yayın. Öznitelikler doğrudan yazılır (CSP: satır içi style yok); kütüphane yok. */
(function () {
  'use strict';
  var kok = document.getElementById('kap');
  if (!kok || !window.requestAnimationFrame) return;
  var al = function (id) { return document.getElementById(id); };
  var cerceve = al('kap-cerceve'), nokta = al('kap-nokta'), cubuk = al('kap-cubuk');
  var kose = al('kap-kose'), izgara = al('kap-izgara'), oynatma = al('kap-oynatma');
  var ad = al('kap-ad'), dugme = al('kap-dugme');
  var GRUP = { film: al('g-film'), serit: al('g-serit'), kart: al('g-kart'), pencere: al('g-pencere'), telefon: al('g-telefon') };
  if (!cerceve || !nokta || !cubuk || !kose || !izgara || !oynatma || !ad) return;

  // k: kap (x, y, en, boy, köşe) · o: kap görünürlüğü · n: nokta (x, y, yarıçap) · c: çizgi (x1, x2, y)
  // g: o aşamada görünen ek çizimler · b: bekleme (ms)
  var DURUM = [
    { ad: 'Fikir',   k: [170, 107, 260, 146, 0],  o: 0, n: [250, 180, 9], c: [272, 362, 180], g: [],          b: 1700 },
    { ad: 'Çekim',   k: [100, 52, 400, 225, 0],   o: 1, n: [132, 247, 8], c: [150, 262, 247], g: ['film'],    b: 2400 },
    { ad: 'Kurgu',   k: [100, 52, 400, 225, 0],   o: 1, n: [132, 247, 8], c: [150, 262, 247], g: ['serit'],   b: 2800 },
    { ad: 'Tasarım', k: [150, 85, 300, 190, 8],   o: 1, n: [184, 122, 9], c: [204, 292, 122], g: ['kart'],    b: 2400 },
    { ad: 'Yazılım', k: [70, 40, 460, 280, 8],    o: 1, n: [112, 136, 9], c: [132, 330, 136], g: ['pencere'], b: 2400 },
    { ad: 'Yayın',   k: [222, 24, 156, 312, 20],  o: 1, n: [250, 292, 7], c: [266, 330, 292], g: ['telefon'], b: 2400 }
  ];
  var KURGU = 2, GECIS = 1100;
  var azHareket = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var sira = 0;            // şu anki durum
  var evre = 'bekle';      // 'bekle' | 'gecis'
  var evreBas = 0;         // evrenin başladığı an (ms)
  var kaynak = null;       // geçişin başladığı değerler
  var simdi = kopya(DURUM[0]);
  var gorunur = true, calisiyor = false, kare = 0;

  function kopya(d) { return { k: d.k.slice(), n: d.n.slice(), c: d.c.slice(), o: d.o }; }
  function ara(a, b, t) { return a + (b - a) * t; }
  function yumusak(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function sinirla(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function yaz(el, o, v) { el.setAttribute(o, typeof v === 'number' ? String(Math.round(v * 100) / 100) : v); }

  function ciz() {
    var k = simdi.k, n = simdi.n, c = simdi.c;
    yaz(cerceve, 'opacity', simdi.o);
    yaz(cerceve, 'x', k[0]); yaz(cerceve, 'y', k[1]); yaz(cerceve, 'width', k[2]); yaz(cerceve, 'height', k[3]); yaz(cerceve, 'rx', k[4]);
    yaz(nokta, 'cx', n[0]); yaz(nokta, 'cy', n[1]); yaz(nokta, 'r', n[2]);
    yaz(cubuk, 'x1', c[0]); yaz(cubuk, 'x2', c[1]); yaz(cubuk, 'y1', c[2]); yaz(cubuk, 'y2', c[2]);
    // köşe işaretleri ve üçler ızgarası kabı izler
    var x = k[0], y = k[1], e = k[2], b = k[3], p = 10, u = 24, r = function (v) { return Math.round(v * 10) / 10; };
    var sol = r(x - p), ust = r(y - p), sag = r(x + e + p), al2 = r(y + b + p);
    kose.setAttribute('d',
      'M' + sol + ' ' + (ust + u) + 'V' + ust + 'H' + (sol + u) +
      'M' + (sag - u) + ' ' + ust + 'H' + sag + 'V' + (ust + u) +
      'M' + sag + ' ' + (al2 - u) + 'V' + al2 + 'H' + (sag - u) +
      'M' + (sol + u) + ' ' + al2 + 'H' + sol + 'V' + (al2 - u));
    izgara.setAttribute('d',
      'M' + r(x + e / 3) + ' ' + r(y) + 'V' + r(y + b) + 'M' + r(x + 2 * e / 3) + ' ' + r(y) + 'V' + r(y + b) +
      'M' + r(x) + ' ' + r(y + b / 3) + 'H' + r(x + e) + 'M' + r(x) + ' ' + r(y + 2 * b / 3) + 'H' + r(x + e));
  }

  function gruplar(nereden, nereye, t) {
    for (var g in GRUP) {
      if (!GRUP[g]) continue;
      var once = nereden.g.indexOf(g) > -1, sonra = nereye.g.indexOf(g) > -1;
      var v = once && sonra ? 1 : once ? sinirla(1 - t / .35) : sonra ? sinirla((t - .6) / .4) : 0;
      yaz(GRUP[g], 'opacity', v);
    }
  }

  function durumaOtur(i) {
    sira = i; simdi = kopya(DURUM[i]); ciz(); gruplar(DURUM[i], DURUM[i], 1);
    yaz(oynatma, 'x1', 100); yaz(oynatma, 'x2', 100);
  }

  function adiYaz(metin) {
    if (azHareket) { ad.textContent = metin; return; }
    ad.classList.add('gecis');
    setTimeout(function () { ad.textContent = metin; ad.classList.remove('gecis'); }, 360);
  }

  function gecisBaslat(an) {
    kaynak = kopya(simdi); evre = 'gecis'; evreBas = an;
    adiYaz(DURUM[(sira + 1) % DURUM.length].ad);
  }

  function adim(an) {
    kare = 0;
    if (!calisiyor) return;
    if (!evreBas) evreBas = an;
    var gecen = an - evreBas;
    if (evre === 'bekle') {
      var bekle = DURUM[sira].b, p = sinirla(gecen / bekle);
      if (sira === KURGU) { var ox = ara(100, 500, yumusak(p)); yaz(oynatma, 'x1', ox); yaz(oynatma, 'x2', ox); }
      if (gecen >= bekle) gecisBaslat(an);
    } else {
      var hedefNo = (sira + 1) % DURUM.length, hedef = DURUM[hedefNo];
      var t = sinirla(gecen / GECIS), y = yumusak(t), i;
      for (i = 0; i < 5; i++) simdi.k[i] = ara(kaynak.k[i], hedef.k[i], y);
      simdi.o = ara(kaynak.o, hedef.o, y);
      for (i = 0; i < 3; i++) { simdi.n[i] = ara(kaynak.n[i], hedef.n[i], y); simdi.c[i] = ara(kaynak.c[i], hedef.c[i], y); }
      ciz(); gruplar(DURUM[sira], hedef, t);
      if (t >= 1) { durumaOtur(hedefNo); evre = 'bekle'; evreBas = an; }
    }
    kare = requestAnimationFrame(adim);
  }

  function baslat() { if (calisiyor || azHareket || !gorunur || document.hidden) return; calisiyor = true; evreBas = 0; kare = requestAnimationFrame(adim); }
  function durdur() { calisiyor = false; if (kare) cancelAnimationFrame(kare); kare = 0; }

  // dokunuş: sıradaki kaba geç
  if (dugme) dugme.addEventListener('click', function () {
    if (azHareket) { var s = (sira + 1) % DURUM.length; durumaOtur(s); ad.textContent = DURUM[s].ad; return; }
    if (evre === 'gecis') return;
    if (!calisiyor) { baslat(); }
    evre = 'bekle'; evreBas = performance.now() - 60000;
  });

  durumaOtur(0);
  if (azHareket) { durumaOtur(1); ad.textContent = 'Fikir · Çekim · Kurgu · Tasarım · Yazılım · Yayın'; return; }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (g) { gorunur = g[0].isIntersecting; if (gorunur) baslat(); else durdur(); }, { threshold: .15 }).observe(kok);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) durdur(); else baslat(); });
  baslat();
})();
