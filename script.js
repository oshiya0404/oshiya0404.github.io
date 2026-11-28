(function () {
  'use strict';

  var root = document.documentElement;

  /* ---------- Theme toggle ---------- */
  var toggle = document.querySelector('.theme-toggle');
  var toggleText = toggle && toggle.querySelector('.toggle-text');

  function currentTheme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

  function syncToggle() {
    if (!toggle) return;
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    toggleText.textContent = next === 'light' ? 'Light' : 'Dark';
    toggle.setAttribute('aria-label', 'Switch to ' + next + ' theme');
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      syncToggle();
      sky.reseed();
    });
  }

  /* ---------- Sky: ambient twinkles, cursor trail, hover bursts ---------- */
  var canvas = document.getElementById('sky');
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  var sky = { reseed: function () {} };

  if (ctx) {
    var dpr = 1, w = 0, h = 0;
    var ambient = [];
    var sparks = [];
    var MAX_SPARKS = 160;
    var running = false;
    var lastSpawn = 0;

    function palette() {
      return currentTheme() === 'dark'
        ? { star: '239,228,214', gold: '233,182,73', warm: '217,89,107' }
        : { star: '176,125,20', gold: '200,145,40', warm: '142,31,47' };
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seedAmbient() {
      ambient = [];
      var dark = currentTheme() === 'dark';
      var n = Math.round(Math.min(90, (w * h) / (dark ? 16000 : 26000)));
      for (var i = 0; i < n; i++) {
        ambient.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: dark ? Math.random() * 1.2 + .3 : Math.random() * 1.6 + .6,
          phase: Math.random() * Math.PI * 2,
          speed: .4 + Math.random() * 1.2,
          drift: dark ? 0 : (Math.random() - .5) * .12,
          rise: dark ? 0 : -(.05 + Math.random() * .12)
        });
      }
    }

    // A small four-point sparkle.
    function drawSparkle(x, y, size, color, alpha, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(' + color + ',' + alpha + ')';
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.quadraticCurveTo(size * .18, -size * .18, size, 0);
      ctx.quadraticCurveTo(size * .18, size * .18, 0, size);
      ctx.quadraticCurveTo(-size * .18, size * .18, -size, 0);
      ctx.quadraticCurveTo(-size * .18, -size * .18, 0, -size);
      ctx.fill();
      ctx.restore();
    }

    function addSpark(x, y, burst) {
      if (sparks.length >= MAX_SPARKS) sparks.shift();
      var p = palette();
      var angle = Math.random() * Math.PI * 2;
      var speed = burst ? 1 + Math.random() * 2.4 : .2 + Math.random() * .6;
      sparks.push({
        x: x, y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (burst ? .4 : .25),
        life: 1,
        decay: burst ? .022 + Math.random() * .02 : .014 + Math.random() * .016,
        size: burst ? 3 + Math.random() * 4 : 2 + Math.random() * 4,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - .5) * .08,
        color: Math.random() < .78 ? p.gold : (Math.random() < .5 ? p.warm : p.star)
      });
      start();
    }

    function burst(x, y, n) {
      for (var i = 0; i < n; i++) addSpark(x, y, true);
    }

    function frame(t) {
      ctx.clearRect(0, 0, w, h);
      var p = palette();
      var dark = currentTheme() === 'dark';
      var time = t / 1000;

      for (var i = 0; i < ambient.length; i++) {
        var a = ambient[i];
        var tw = .5 + .5 * Math.sin(time * a.speed + a.phase);
        if (!dark) {
          a.x += a.drift; a.y += a.rise;
          if (a.y < -4) { a.y = h + 4; a.x = Math.random() * w; }
          if (a.x < -4) a.x = w + 4; else if (a.x > w + 4) a.x = -4;
        }
        ctx.fillStyle = 'rgba(' + p.star + ',' + (dark ? .15 + tw * .55 : .08 + tw * .22) + ')';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
        if (dark && a.r > 1.25 && tw > .93) drawSparkle(a.x, a.y, 4 * tw, p.star, .5 * tw, 0);
      }

      for (var j = sparks.length - 1; j >= 0; j--) {
        var s = sparks[j];
        s.x += s.vx; s.y += s.vy;
        s.vx *= .97; s.vy = s.vy * .97 + .012;
        s.rot += s.spin;
        s.life -= s.decay;
        if (s.life <= 0) { sparks.splice(j, 1); continue; }
        var alpha = Math.min(1, s.life * 1.3);
        if (dark) {
          ctx.fillStyle = 'rgba(' + s.color + ',' + alpha * .18 + ')';
          ctx.beginPath(); ctx.arc(s.x, s.y, s.size * 1.8, 0, Math.PI * 2); ctx.fill();
        }
        drawSparkle(s.x, s.y, s.size * (.5 + s.life * .5), s.color, alpha, s.rot);
      }

      if (running) requestAnimationFrame(frame);
    }

    function start() {
      if (running || document.hidden || (reduce && reduce.matches)) return;
      running = true;
      requestAnimationFrame(frame);
    }
    function stop() { running = false; }

    function drawStatic() {
      // Reduced motion: a still sky, no animation.
      ctx.clearRect(0, 0, w, h);
      var p = palette();
      var dark = currentTheme() === 'dark';
      for (var i = 0; i < ambient.length; i++) {
        ctx.fillStyle = 'rgba(' + p.star + ',' + (dark ? .35 : .18) + ')';
        ctx.beginPath(); ctx.arc(ambient[i].x, ambient[i].y, ambient[i].r, 0, Math.PI * 2); ctx.fill();
      }
    }

    function refresh() {
      if (reduce && reduce.matches) { stop(); sparks = []; drawStatic(); } else { start(); }
    }

    sky.reseed = function () { seedAmbient(); refresh(); };

    resize(); seedAmbient(); refresh();

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { resize(); seedAmbient(); refresh(); }, 150);
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else refresh();
    });
    if (reduce && reduce.addEventListener) reduce.addEventListener('change', refresh);

    // Cursor trail (mouse/pen) and tap sparkles (touch).
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || (reduce && reduce.matches)) return;
      var now = performance.now();
      if (now - lastSpawn < 22) return;
      lastSpawn = now;
      addSpark(e.clientX + (Math.random() - .5) * 6, e.clientY + (Math.random() - .5) * 6, false);
    }, { passive: true });

    window.addEventListener('pointerdown', function (e) {
      if (reduce && reduce.matches) return;
      burst(e.clientX, e.clientY, e.pointerType === 'touch' ? 12 : 8);
    }, { passive: true });

    // Hover bursts on links, buttons and cards.
    var targets = document.querySelectorAll('.spark, .spark-area .card, .card');
    Array.prototype.forEach.call(targets, function (el) {
      el.addEventListener('mouseenter', function () {
        if (reduce && reduce.matches) return;
        var r = el.getBoundingClientRect();
        var n = 6;
        for (var i = 0; i < n; i++) {
          addSpark(r.left + Math.random() * r.width, r.top + Math.random() * r.height, true);
        }
      });
    });
  }

  syncToggle();
})();
