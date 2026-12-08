// Babanazar Digital store: header rule on scroll, current section in the nav,
// the hero reel's pause and sound buttons, the reel strip's arrows, and the reel player.
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Header gets its rule once the page scrolls.
  var top = document.querySelector(".top");
  if (top) {
    var onScroll = function () { top.classList.toggle("scrolled", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // Mark the nav link of the section in view.
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  if (links.length && "IntersectionObserver" in window) {
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute("aria-current"); });
        var a = byId[e.target.id];
        if (a) a.setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    Object.keys(byId).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }

  // Hero reel: plays muted unless reduced motion is set.
  var PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor"/></svg>';
  var PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5l10 5.5-10 5.5z" fill="currentColor"/></svg>';
  var hero = document.getElementById("hero-video");
  var heroSound = null;
  function muteHero() {
    if (!hero || hero.muted) return;
    hero.muted = true;
    if (heroSound) { heroSound.setAttribute("aria-pressed", "false"); heroSound.querySelector("span").textContent = "Sound"; }
  }
  document.querySelectorAll(".vctrl").forEach(function (ctrl) {
    var video = document.getElementById(ctrl.dataset.video);
    if (!video) return;
    var pause = ctrl.querySelector('[data-act="pause"]');
    var sound = ctrl.querySelector('[data-act="sound"]');
    if (video === hero) heroSound = sound;
    function showPlaying() {
      var playing = !video.paused;
      pause.innerHTML = playing ? PAUSE : PLAY;
      pause.setAttribute("aria-label", playing ? "Pause" : "Play");
    }
    video.addEventListener("play", showPlaying);
    video.addEventListener("pause", showPlaying);
    if (!reduce) {
      var p = video.play();
      if (p && p.catch) p.catch(function () { showPlaying(); });
    }
    showPlaying();
    pause.addEventListener("click", function () {
      if (video.paused) video.play().catch(function () {}); else video.pause();
    });
    sound.addEventListener("click", function () {
      video.muted = !video.muted;
      if (!video.muted && video.paused) video.play().catch(function () {});
      sound.setAttribute("aria-pressed", String(!video.muted));
      sound.querySelector("span").textContent = video.muted ? "Sound" : "Mute";
    });
  });

  // Reel strip arrows: scroll by one card; disabled at either end.
  document.querySelectorAll(".pager").forEach(function (pager) {
    var strip = document.getElementById(pager.dataset.strip);
    if (!strip) return;
    var prev = pager.querySelector('[data-dir="-1"]');
    var next = pager.querySelector('[data-dir="1"]');
    function update() {
      prev.disabled = strip.scrollLeft <= 8;
      next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 8;
    }
    pager.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var card = strip.querySelector(".panel");
      var step = card ? card.getBoundingClientRect().width + 28 : strip.clientWidth;
      strip.scrollBy({ left: step * Number(b.dataset.dir), behavior: reduce ? "auto" : "smooth" });
    });
    strip.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  });

  // Reel player: a tap opens the reel large, with sound and controls.
  var player = document.getElementById("player");
  if (player && typeof player.showModal === "function") {
    var pv = player.querySelector("video");
    var title = player.querySelector(".title");
    var opener = null;
    function close() { player.close(); }
    player.querySelector(".close").addEventListener("click", close);
    player.addEventListener("click", function (e) { if (e.target === player) close(); });
    player.addEventListener("close", function () {
      pv.pause();
      pv.removeAttribute("src");
      pv.load();
      var err = player.querySelector(".err");
      if (err) err.remove();
      if (opener) opener.focus();
    });
    pv.addEventListener("error", function () {
      if (!pv.getAttribute("src") || player.querySelector(".err")) return;
      var p = document.createElement("p");
      p.className = "err";
      p.innerHTML = 'Couldn’t load this reel. <a href="https://www.instagram.com/motion_of_things/">Watch it on Instagram.</a>';
      player.querySelector(".inner").appendChild(p);
    });
    document.querySelectorAll("button.play").forEach(function (btn) {
      btn.addEventListener("click", function () {
        opener = btn;
        muteHero();
        var img = btn.parentElement.querySelector("img");
        if (img) pv.poster = img.src;
        pv.src = btn.dataset.src;
        title.textContent = btn.dataset.title || "";
        player.showModal();
        pv.play().catch(function () {});
      });
    });
  }
})();
