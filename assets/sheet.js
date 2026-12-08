// Exposure-sheet details: frame numbers down the rail, the hero reel, the reel strip.
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Frame numbers: one per 32 px row, counting on from scene to scene.
  function numberFrames() {
    var frame = 1;
    document.querySelectorAll(".frm").forEach(function (rail) {
      var old = rail.querySelector("ol");
      if (old) old.remove();
      var rows = Math.floor(rail.getBoundingClientRect().height / 32) - 1;
      var ol = document.createElement("ol");
      for (var i = 0; i < rows; i++, frame++) {
        var li = document.createElement("li");
        li.textContent = frame;
        if (frame % 8 === 0) li.className = "key";
        ol.appendChild(li);
      }
      rail.insertBefore(ol, rail.firstChild);
    });
  }
  var ROW = 32;

  // Pictures and strips have their own height: pad each out to whole rows,
  // so the text after them lands back on the sheet's rules.
  function snapToRows() {
    document.querySelectorAll(".hero-panel, .reels, .snap").forEach(function (el) {
      el.style.marginBottom = "";
      var h = el.getBoundingClientRect().height;
      var extra = Math.ceil(h / ROW) * ROW - h;
      el.style.marginBottom = extra > 0.5 ? extra + "px" : "0px";
    });
  }

  // Sound cues sit on the row of the headline word they fire on,
  // when the sound column stands beside the dialogue.
  function placeCues() {
    var scene = document.getElementById("top");
    if (!scene) return;
    var cues = scene.querySelectorAll(".cue[data-word]");
    cues.forEach(function (c) { c.style.margin = ""; });
    var h1 = scene.querySelector("h1");
    var sound = scene.querySelector(".sound");
    if (!h1 || !sound) return;
    if (sound.getBoundingClientRect().left < h1.getBoundingClientRect().right) return;
    var top = scene.getBoundingClientRect().top;
    var lh = parseFloat(getComputedStyle(h1).lineHeight) || ROW * 2;
    var next = 0;
    cues.forEach(function (c) {
      c.style.margin = "0";
      var word = h1.querySelector('[data-cue="' + c.dataset.word + '"]');
      if (!word) return;
      var r = word.getClientRects()[0] || word.getBoundingClientRect();
      var lineTop = r.top + (r.height - lh) / 2 - top;
      var first = Math.round(lineTop / ROW);
      var at = c.getBoundingClientRect().top - top;
      // the word's line covers rows first .. first+lineRows-1; take the first free one
      var want = Math.max(first, next);
      var gap = want * ROW - at;
      if (gap > 0) c.style.marginTop = gap + "px";
      next = Math.round((c.getBoundingClientRect().bottom - top) / ROW);
    });
  }

  function layout() { snapToRows(); placeCues(); numberFrames(); }
  layout();
  var t;
  window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(layout, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  window.addEventListener("load", layout);
  document.querySelectorAll(".panel img").forEach(function (img) {
    if (!img.complete) img.addEventListener("load", snapToRows);
  });

  // Hero reel plays muted; the button turns the sound on and off.
  var hero = document.getElementById("hero-video");
  if (hero && !reduce) {
    var p = hero.play();
    if (p && p.catch) p.catch(function () {});
  }
  document.querySelectorAll(".sound-toggle").forEach(function (btn) {
    var video = document.getElementById(btn.dataset.video);
    var label = btn.querySelector("span");
    btn.addEventListener("click", function () {
      video.muted = !video.muted;
      if (!video.muted) { video.currentTime = video.currentTime; video.play(); }
      btn.setAttribute("aria-pressed", String(!video.muted));
      label.textContent = video.muted ? "Sound on" : "Sound off";
    });
  });

  // Reel strip: a tap swaps the poster for the video, with sound and controls.
  document.querySelectorAll(".reel button.play").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var frame = btn.parentElement;
      var img = frame.querySelector("img");
      var v = document.createElement("video");
      v.src = btn.dataset.src;
      v.poster = img ? img.src : "";
      v.controls = true;
      v.playsInline = true;
      v.setAttribute("aria-label", btn.getAttribute("aria-label").replace(/^Play: /, ""));
      frame.innerHTML = "";
      frame.appendChild(v);
      if (hero && !hero.muted) { hero.muted = true; }
      document.querySelectorAll(".reel video").forEach(function (other) { if (other !== v) other.pause(); });
      v.play().catch(function () {});
      v.focus();
      layout();
    });
  });
})();
