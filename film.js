/* orkuntaskin.com v3 · Jenerik
   Kaydırma zamandır: perdeler değişir, zaman kodu ilerler, duruşta film durur. */
(function () {
  "use strict";
  window.filmHazir = true;
  document.documentElement.classList.add("js");

  var govde = document.body;
  var perdeler = Array.prototype.slice.call(document.querySelectorAll("main [data-perde]"));
  var katmanlar = Array.prototype.slice.call(document.querySelectorAll(".kadraj [data-perde], .ortam [data-perde]"));
  var seritBag = Array.prototype.slice.call(document.querySelectorAll(".serit a"));
  var zaman = document.getElementById("zaman");
  var perdeAdi = document.getElementById("perde-adi");
  var ilerleme = document.getElementById("ilerleme");
  var oynatDugme = document.getElementById("oynat");
  var azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var duraklatildi = azHareket;
  var etkin = "acilis";
  var KARE = 25;            // saniyedeki kare
  var EKRAN_SANIYE = 6;     // bir ekran boyu kaydırma kaç saniye sayılır

  function iki(n) { return (n < 10 ? "0" : "") + n; }

  function videoyuHazirla(v) {
    if (v && v.dataset && v.dataset.src && !v.src) { v.src = v.dataset.src; }
  }

  function oynatmayiUygula() {
    katmanlar.forEach(function (k) {
      if (k.tagName !== "VIDEO") { return; }
      if (k.dataset.perde === etkin && !duraklatildi) {
        videoyuHazirla(k);
        var s = k.play();
        if (s && s.catch) { s.catch(function () {}); }
      } else {
        k.pause();
      }
    });
  }

  function perdeyiSec(ad, gorunenAd) {
    if (ad === etkin) { return; }
    etkin = ad;
    var sahneAdi = ad === "jenerik" ? "durus" : ad;
    katmanlar.forEach(function (k) { k.classList.toggle("etkin", k.dataset.perde === sahneAdi); });
    seritBag.forEach(function (b) { b.classList.toggle("etkin", b.getAttribute("href") === "#" + ad); });
    govde.classList.toggle("durdu", ad === "durus");
    govde.classList.toggle("jenerikte", ad === "jenerik");
    govde.setAttribute("data-perde", ad);
    if (perdeAdi && gorunenAd) { perdeAdi.textContent = gorunenAd; }
    oynatmayiUygula();
    // Sıradaki perdenin videosunu önden hazırla
    var sira = perdeler.map(function (p) { return p.dataset.perde; });
    var sonraki = sira[sira.indexOf(ad) + 1];
    katmanlar.forEach(function (k) {
      if (k.tagName === "VIDEO" && k.dataset.perde === sonraki) { videoyuHazirla(k); k.preload = "auto"; }
    });
  }

  /* Hangi perde ekranın ortasında */
  if ("IntersectionObserver" in window) {
    var orta = new IntersectionObserver(function (kayitlar) {
      kayitlar.forEach(function (k) {
        if (k.isIntersecting) { perdeyiSec(k.target.dataset.perde, k.target.dataset.ad); }
      });
    }, { rootMargin: "-50% 0px -50% 0px", threshold: 0 });
    var giris = new IntersectionObserver(function (kayitlar) {
      kayitlar.forEach(function (k) { k.target.classList.toggle("gorunur", k.isIntersecting); });
    }, { rootMargin: "-22% 0px -22% 0px", threshold: 0 });
    perdeler.forEach(function (p) { orta.observe(p); if (p.classList.contains("perde")) { giris.observe(p); } });
  } else {
    perdeler.forEach(function (p) { p.classList.add("gorunur"); });
  }

  /* Zaman kodu: kaydırma konumundan hesaplanır, duruş perdesinde durur */
  var durus = document.getElementById("durus");
  var bekleyen = false;
  function kareyiYaz() {
    bekleyen = false;
    var y = window.scrollY || window.pageYOffset || 0;
    var ekran = window.innerHeight || 1;
    var toplam = document.documentElement.scrollHeight - ekran;
    var olcu = y;
    if (durus) {
      var bas = durus.offsetTop - ekran * 0.5;
      var son = bas + durus.offsetHeight;
      if (y > bas) { olcu = y > son ? y - durus.offsetHeight : bas; }
    }
    var kare = Math.max(0, Math.round(olcu / ekran * EKRAN_SANIYE * KARE));
    var sn = Math.floor(kare / KARE);
    if (zaman) { zaman.textContent = "00:" + iki(Math.floor(sn / 60)) + ":" + iki(sn % 60) + ":" + iki(kare % KARE); }
    if (ilerleme) { ilerleme.style.transform = "scaleX(" + (toplam > 0 ? Math.min(1, y / toplam) : 0) + ")"; }
    govde.classList.toggle("gecti", y > ekran * 0.35);
  }
  function kaydirildi() { if (!bekleyen) { bekleyen = true; window.requestAnimationFrame(kareyiYaz); } }
  window.addEventListener("scroll", kaydirildi, { passive: true });
  window.addEventListener("resize", kaydirildi);
  kareyiYaz();

  /* Duraklat / oynat */
  function dugmeyiYaz() {
    if (!oynatDugme) { return; }
    oynatDugme.textContent = duraklatildi ? "Oynat" : "Duraklat";
    govde.classList.toggle("duraklatildi", duraklatildi);
  }
  if (oynatDugme) {
    oynatDugme.addEventListener("click", function () { duraklatildi = !duraklatildi; dugmeyiYaz(); oynatmayiUygula(); });
  }
  govde.setAttribute("data-perde", etkin);
  dugmeyiYaz();
  oynatmayiUygula();
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { katmanlar.forEach(function (k) { if (k.tagName === "VIDEO") { k.pause(); } }); }
    else { oynatmayiUygula(); }
  });

  /* E-posta: dokununca kopyalanır */
  var eposta = document.getElementById("eposta");
  var geri = document.getElementById("kopya-geri");
  if (eposta && geri && navigator.clipboard && navigator.clipboard.writeText) {
    var ilkYazi = geri.textContent;
    var sayac;
    eposta.addEventListener("click", function (olay) {
      if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) { return; }
      olay.preventDefault();
      navigator.clipboard.writeText(eposta.dataset.kopya).then(function () {
        geri.textContent = "kopyalandı";
        eposta.classList.add("tamam");
        window.clearTimeout(sayac);
        sayac = window.setTimeout(function () { geri.textContent = ilkYazi; eposta.classList.remove("tamam"); }, 2200);
      }, function () { window.location.href = eposta.href; });
    });
  } else if (geri) {
    geri.textContent = "yaz";
  }

  /* Ankara saati */
  var saat = document.getElementById("saat");
  function saatiYaz() {
    if (!saat) { return; }
    try {
      var s = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
      saat.textContent = s.replace(":", ".");
    } catch (hata) { saat.textContent = ""; }
  }
  saatiYaz();
  window.setInterval(saatiYaz, 20000);

  /* Başa sar: film geri sarılır, zaman kodu geriye akar */
  var basaSar = document.getElementById("basa-sar");
  if (basaSar) {
    basaSar.addEventListener("click", function () {
      var kok = document.documentElement;
      var bas = window.scrollY || 0;
      if (azHareket || bas < 10) { window.scrollTo(0, 0); return; }
      var sure = Math.min(2600, 900 + bas * 0.28);
      var t0 = null;
      kok.style.scrollBehavior = "auto";
      function adim(t) {
        if (t0 === null) { t0 = t; }
        var p = Math.min(1, (t - t0) / sure);
        var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        window.scrollTo(0, bas * (1 - e));
        if (p < 1) { window.requestAnimationFrame(adim); } else { kok.style.scrollBehavior = ""; }
      }
      window.requestAnimationFrame(adim);
    });
  }
})();
