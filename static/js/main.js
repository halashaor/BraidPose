// Autoplay in view, tabs, side-by-side video slider, BraidFuse correction player.
(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Videos load when they come near the viewport and pause when they leave it.
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (!e.isIntersecting) { v.pause(); return; }
      if (!v.src) v.src = v.dataset.src;
      if (still) v.controls = true; else v.play().catch(function () {});
    });
  }, { rootMargin: '200px' });
  document.querySelectorAll('video[data-src]').forEach(function (v) { io.observe(v); });

  function pick(bar, b) { bar.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); }

  // Table tabs.
  document.querySelectorAll('.tabs[data-panes]').forEach(function (bar) {
    bar.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      pick(bar, b);
      bar.querySelectorAll('button').forEach(function (x) { document.getElementById(x.dataset.pane).classList.toggle('on', x === b); });
    });
  });

  // One video holds the two models left | right; the canvas shows one on each side of the bar.
  var box = document.getElementById('cmp'), cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
  var vid = document.createElement('video'), pos = 0.5, seen = false;
  vid.muted = vid.loop = vid.playsInline = true;
  vid.addEventListener('loadeddata', function () {
    cv.width = vid.videoWidth / 2; cv.height = vid.videoHeight;
    if (!still) vid.play().catch(function () {});
  });
  function draw() {
    if (!seen) return;
    if (vid.readyState >= 2) {
      var w = cv.width, h = cv.height, x = Math.round(pos * w);
      ctx.drawImage(vid, 0, 0, w, h, 0, 0, w, h);
      if (x < w) ctx.drawImage(vid, w + x, 0, w - x, h, x, 0, w - x, h);
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, 0, 3, h);
      ctx.beginPath(); ctx.arc(x, h / 2, 15, 0, 2 * Math.PI); ctx.fillStyle = '#1b62a5'; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('↔', x, h / 2 + 1);
    }
    requestAnimationFrame(draw);
  }
  new IntersectionObserver(function (es) {
    var on = es[0].isIntersecting;
    if (on && !vid.src) vid.src = box.dataset.src;
    if (on && !seen) { seen = true; draw(); } else seen = on;
    if (!on) vid.pause(); else if (vid.readyState >= 2 && !still) vid.play().catch(function () {});
  }, { rootMargin: '200px' }).observe(box);
  cv.addEventListener('pointermove', function (ev) {
    var r = cv.getBoundingClientRect();
    pos = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
  });
  var clips = document.getElementById('cmp-tabs');
  clips.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    pick(clips, b); box.dataset.src = vid.src = b.dataset.src;
  });

  // Correction maps: the photo first, then the map of each source is revealed; next person after a pause.
  var fusion = document.getElementById('fusion'), thumbs = document.getElementById('thumbs'), cur = 0, timer, N = 6;
  function dir(n, s) { return 'static/images/fusion/p' + n + '_' + s + '.jpg'; }
  function show(n) {
    cur = n; clearTimeout(timer);
    fusion.classList.remove('play');
    fusion.querySelectorAll('.photo').forEach(function (i) { i.src = dir(n, 'input'); });
    var maps = Array.prototype.slice.call(fusion.querySelectorAll('.map'));
    maps.forEach(function (i) { i.src = dir(n, 's' + i.dataset.s); });
    pick(thumbs, thumbs.children[n]);
    Promise.all(maps.map(function (i) { return i.decode().catch(function () {}); })).then(function () {
      if (cur !== n) return;
      timer = setTimeout(function () {
        fusion.classList.add('play');
        if (!still) timer = setTimeout(function () { show((n + 1) % N); }, 6500);
      }, 700);
    });
  }
  for (var n = 0; n < N; n++) (function (n) {
    var b = document.createElement('button'), i = document.createElement('img');
    b.setAttribute('aria-label', 'Person ' + (n + 1)); i.src = dir(n, 'input'); i.alt = '';
    b.appendChild(i); b.onclick = function () { show(n); }; thumbs.appendChild(b);
  })(n);
  var active = false;
  new IntersectionObserver(function (es) {
    var on = es[0].isIntersecting;
    if (on && !active) show(cur);
    if (!on) { clearTimeout(timer); }
    active = on;
  }).observe(fusion);
})();
