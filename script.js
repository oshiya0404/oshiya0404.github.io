(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function reduced() { return reduceMQ.matches; }
  function theme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

  /* ---------- Theme toggle ---------- */
  var toggle = document.querySelector('.theme-toggle');
  function syncToggle() {
    var next = theme() === 'dark' ? 'light' : 'dark';
    toggle.querySelector('.tt-text').textContent = next === 'light' ? 'Light' : 'Dark';
    toggle.setAttribute('aria-label', 'Switch to ' + next + ' theme');
  }
  toggle.addEventListener('click', function () {
    var next = theme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncToggle();
    fx.reseed();
    cat.sync();
    bot.say(next === 'light' ? 'Lights on. Day game.' : 'Night game. My favourite.', true);
  });
  syncToggle();

  /* ---------- Canvas FX: ambient sparkle, cursor trail, bursts, bouncing balls ---------- */
  var fx = (function () {
    var canvas = document.getElementById('sky');
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return { reseed: function () {}, burst: function () {}, ball: function () {}, hearts: function () {} };
    var dpr = 1, w = 0, h = 0, ambient = [], sparks = [], balls = [], running = false, lastSpawn = 0;

    function pal() {
      return theme() === 'dark'
        ? { a: '27,212,122', b: '76,141,255', c: '255,90,95', d: '255,212,59', amb: '255,255,255' }
        : { a: '26,115,232', b: '217,48,37', c: '249,171,0', d: '24,128,56', amb: '0,128,96' };
    }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function reseed() {
      ambient = [];
      var n = Math.round(Math.min(70, (w * h) / 22000));
      for (var i = 0; i < n; i++) ambient.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.2 + .4, ph: Math.random() * 6.28, sp: .4 + Math.random() * 1.2 });
      start();
    }
    function sparkle(x, y, s, col, a, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.fillStyle = 'rgba(' + col + ',' + a + ')';
      ctx.beginPath();
      ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * .18, -s * .18, s, 0); ctx.quadraticCurveTo(s * .18, s * .18, 0, s);
      ctx.quadraticCurveTo(-s * .18, s * .18, -s, 0); ctx.quadraticCurveTo(-s * .18, -s * .18, 0, -s);
      ctx.fill(); ctx.restore();
    }
    function add(x, y, burst) {
      if (sparks.length > 150) sparks.shift();
      var p = pal(), keys = ['a', 'b', 'c', 'd'];
      var ang = Math.random() * 6.28, sp = burst ? 1 + Math.random() * 2.4 : .2 + Math.random() * .6;
      sparks.push({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - .3, life: 1, dec: burst ? .025 : .018 + Math.random() * .014, s: burst ? 3 + Math.random() * 4 : 2 + Math.random() * 3.5, rot: Math.random() * 3, spin: (Math.random() - .5) * .08, col: p[keys[(Math.random() * keys.length) | 0]], heart: false });
      start();
    }
    function burst(x, y, n) { if (reduced()) return; for (var i = 0; i < n; i++) add(x, y, true); }
    function hearts(x, y, n) {
      if (reduced()) return;
      for (var i = 0; i < n; i++) {
        sparks.push({ x: x + (Math.random() - .5) * 20, y: y, vx: (Math.random() - .5) * 1.2, vy: -1 - Math.random() * 1.4, life: 1, dec: .014, s: 6 + Math.random() * 4, rot: (Math.random() - .5) * .4, spin: 0, col: '232,72,110', heart: true });
      }
      start();
    }
    function heart(x, y, s, col, a, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = 'rgba(' + col + ',' + a + ')';
      ctx.beginPath(); ctx.moveTo(0, s * .35);
      ctx.bezierCurveTo(-s, -s * .3, -s * .45, -s * 1.05, 0, -s * .45);
      ctx.bezierCurveTo(s * .45, -s * 1.05, s, -s * .3, 0, s * .35);
      ctx.fill(); ctx.restore();
    }
    function ball(x, y) {
      if (reduced() || balls.length > 4) return;
      balls.push({ x: x, y: y, vx: (Math.random() - .5) * 4, vy: -3 - Math.random() * 2, r: 9, rot: 0, life: 1 });
      start();
    }
    function drawBall(b) {
      ctx.save(); ctx.globalAlpha = Math.min(1, b.life * 2); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
      ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 6.28); ctx.fill();
      ctx.strokeStyle = '#3a1a00'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-b.r, 0); ctx.lineTo(b.r, 0); ctx.moveTo(0, -b.r); ctx.lineTo(0, b.r); ctx.stroke();
      ctx.beginPath(); ctx.arc(-b.r * 1.15, 0, b.r * .8, -1, 1); ctx.stroke();
      ctx.beginPath(); ctx.arc(b.r * 1.15, 0, b.r * .8, 2.14, 4.14); ctx.stroke();
      ctx.restore();
    }
    function frame(t) {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      var p = pal(), dark = theme() === 'dark', time = t / 1000, i;
      for (i = 0; i < ambient.length; i++) {
        var a = ambient[i], tw = .5 + .5 * Math.sin(time * a.sp + a.ph);
        ctx.fillStyle = 'rgba(' + p.amb + ',' + (dark ? .08 + tw * .35 : .05 + tw * .18) + ')';
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.28); ctx.fill();
      }
      for (i = sparks.length - 1; i >= 0; i--) {
        var s = sparks[i];
        s.x += s.vx; s.y += s.vy; s.vx *= .97; s.vy = s.vy * .97 + .012; s.rot += s.spin; s.life -= s.dec;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        if (s.heart) { s.vy += -.012; heart(s.x, s.y, s.s, s.col, Math.min(1, s.life * 1.5), s.rot); }
        else sparkle(s.x, s.y, s.s * (.5 + s.life * .5), s.col, Math.min(1, s.life * 1.3), s.rot);
      }
      for (i = balls.length - 1; i >= 0; i--) {
        var b = balls[i];
        b.vy += .35; b.x += b.vx; b.y += b.vy; b.rot += b.vx * .08;
        var floor = h - b.r - 2;
        if (b.y > floor) { b.y = floor; b.vy *= -.62; b.vx *= .92; if (Math.abs(b.vy) < 1.2) { b.vy = 0; b.life -= .02; } }
        if (b.x < b.r || b.x > w - b.r) b.vx *= -1;
        if (b.life <= 0) { balls.splice(i, 1); continue; }
        drawBall(b);
      }
      requestAnimationFrame(frame);
    }
    function start() {
      if (running || reduced() || document.hidden) return;
      running = true; requestAnimationFrame(frame);
    }
    function stop() { running = false; ctx.clearRect(0, 0, w, h); }

    resize(); reseed();
    window.addEventListener('resize', function () { resize(); reseed(); });
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', function () { reduced() ? stop() : start(); });

    window.addEventListener('pointermove', function (e) {
      if (reduced() || e.pointerType === 'touch') return;
      var now = performance.now();
      if (now - lastSpawn < 26) return;
      lastSpawn = now; add(e.clientX, e.clientY, false);
    }, { passive: true });
    window.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') burst(e.clientX, e.clientY, 10); }, { passive: true });

    return { reseed: reseed, burst: burst, ball: ball, hearts: hearts };
  })();

  // Hover bursts + the occasional basketball (delegated, so dynamic tiles get it too)
  var lastBall = 0, lastHoverEl = null;
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType === 'touch') return;
    var el = e.target.closest && e.target.closest('.btn, .card, .ptile, .club, .mq-item, .pcard');
    if (!el || el === lastHoverEl) return;
    lastHoverEl = el;
    fx.burst(e.clientX, e.clientY, 7);
    var now = performance.now();
    if (now - lastBall > 2500 && Math.random() < .25) { lastBall = now; fx.ball(e.clientX, e.clientY); }
  });
  document.addEventListener('pointerout', function (e) {
    var el = e.target.closest && e.target.closest('.btn, .card, .ptile, .club, .mq-item, .pcard');
    if (el && !el.contains(e.relatedTarget)) lastHoverEl = null;
  });

  /* ---------- Flip cards ---------- */
  document.querySelectorAll('.card').forEach(function (card) {
    card.addEventListener('click', function () {
      var on = card.getAttribute('aria-pressed') !== 'true';
      card.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  });

  /* ---------- Helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function chips(list) { return '<div class="chips">' + list.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>'; }
  function initials(name) { return name.split(/[\s&]+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
  // Image slot: show the file if it exists, otherwise a styled placeholder.
  function slot(src, alt, label, color, fallbackLogo) {
    var wrap = document.createElement('div');
    wrap.className = 'slot';
    var img = new Image();
    img.alt = alt; img.decoding = 'async';
    img.addEventListener('error', function () {
      var ph = document.createElement('div');
      ph.className = 'ph' + (fallbackLogo ? ' ph-logo' : '');
      ph.style.setProperty('--ph', color || 'var(--primary)');
      if (fallbackLogo) { var l = new Image(); l.src = fallbackLogo; l.alt = ''; ph.appendChild(l); }
      else ph.textContent = label;
      ph.setAttribute('role', 'img'); ph.setAttribute('aria-label', alt);
      img.replaceWith(ph);
    });
    wrap.appendChild(img);
    if (src) img.src = src; else img.dispatchEvent(new Event('error'));
    return wrap;
  }
  // Pause CSS animations in visuals that are off-screen
  if ('IntersectionObserver' in window) {
    var vizIO = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('paused', !e.isIntersecting); }); });
    document.querySelectorAll('.ptile-viz').forEach(function (v) { vizIO.observe(v); });
  }

  /* ---------- Lung-cancer data (all numbers from the EECS 3404 report, test set n = 750) ---------- */
  var MODELS = [
    { n: 'Logistic Regression', f: 'ml', r: 0.971, p: 0.521, f1: 0.678, auc: 0.933, pr: 0.904 },
    { n: 'Random Forest', f: 'ml', r: 0.954, p: 0.627, f1: 0.756, auc: 0.928, pr: 0.902 },
    { n: 'XGBoost', f: 'ml', r: 0.958, p: 0.552, f1: 0.700, auc: 0.926, pr: 0.891 },
    { n: 'MLP', f: 'dl', r: 0.951, p: 0.559, f1: 0.704, auc: 0.926, pr: 0.892 },
    { n: 'FT-Transformer', f: 'dl', r: 0.958, p: 0.603, f1: 0.740, auc: 0.928, pr: 0.881 },
    { n: 'TabNet', f: 'dl', r: 0.967, p: 0.548, f1: 0.700, auc: 0.923, pr: 0.877 }
  ];
  var SIGNALS = [['SMOKING', 0.46], ['SMOKING_FAMILY_HISTORY', 0.30], ['THROAT_DISCOMFORT', 0.28], ['BREATHING_ISSUE', 0.27]];
  (function race() {
    var box = document.getElementById('raceBars');
    var lo = 0.94, hi = 0.98;
    box.innerHTML = MODELS.map(function (m, i) {
      return '<span class="rb ' + m.f + (i === 0 ? ' win' : '') + '"><span class="rb-name">' + esc(m.n) + '</span><span class="rb-track"><span class="rb-fill" data-w="' + ((m.r - lo) / (hi - lo) * 100).toFixed(1) + '"></span></span><span class="rb-val">' + m.r.toFixed(3) + '</span></span>';
    }).join('') + '<span class="race-key"><span><i></i>Classical ML</span><span class="k-dl"><i></i>Deep learning</span></span>';
    var fills = box.querySelectorAll('.rb-fill');
    function go() { fills.forEach(function (f, i) { setTimeout(function () { f.style.width = f.getAttribute('data-w') + '%'; }, reduced() ? 0 : i * 140); }); }
    function reset() { fills.forEach(function (f) { f.style.width = '0'; }); }
    if (reduced() || !('IntersectionObserver' in window)) { go(); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? go() : reset(); }); }, { threshold: .4 }).observe(box);
  })();

  /* ---------- Project case studies ---------- */
  var PROJECTS = {
    nf: function () {
      function shot(src, alt) { return '<figure class="nf-shot"><img src="' + src + '" alt="' + alt + '" loading="lazy"><figcaption>' + alt + '</figcaption></figure>'; }
      return '<p class="m-tag">Solo build · Go · SQLite · vanilla JS</p>' +
        '<h3 class="m-title" id="modalTitle">Northfold</h3>' +
        '<div class="stats"><div class="stat"><b>~1,150/s</b><span>requests in a load test, 0 errors</span></div><div class="stat"><b>144</b><span>tests, 81% coverage</span></div><div class="stat"><b>$0</b><span>created or lost under concurrency stress</span></div></div>' +
        '<div class="m-grid">' +
          '<div><h4>The gap</h4><p>Contribution room belongs to you, not your bank, but each app only sees its own deposits. Go over and the CRA charges 1% of the excess every month. Northfold combines deposits from every institution and applies the CRA rules itself.</p></div>' +
          '<div><h4>What it does</h4><p>Room for TFSA, FHSA and RRSP with real CRA rules, a "Can I deposit this?" check, and a "where should my next dollar go?" ranking. Plus live market prices, a watchlist, stock charts and paper trading with $100,000 of practice money.</p></div>' +
          '<div><h4>How it\'s built</h4><p>Go standard library with SQLite, numbered migrations and money in integer cents. Market data sits behind a Provider interface, and one shared price hub streams quotes to every viewer over Server-Sent Events. CI runs gofmt, vet and race-detector tests.</p></div>' +
          '<div><h4>Built like a bank</h4><p>A double-entry ledger, limit orders filled by a background matcher, idempotency keys so retries can\'t double-buy, and money checks done inside single SQL statements. Passwords use salted PBKDF2 (600,000 rounds), with rate limiting on logins and resets.</p></div>' +
        '</div>' +
        '<div class="m-sec"><h4>Measured</h4><div class="table-wrap"><table class="rtable"><tbody>' +
          '<tr><td>Place an order (full transaction + ledger entry)</td><td>p50 21 ms · p95 48 ms</td></tr>' +
          '<tr><td>50 simultaneous $3,000 buys against $100,000</td><td>exactly 33 filled, 17 refused</td></tr>' +
          '<tr><td>10 simultaneous retries of one order</td><td>1 order placed</td></tr>' +
          '<tr><td>500 viewers on one stock for 1 s</td><td>20 data calls instead of ~10,000</td></tr>' +
          '<tr><td>CRA rules</td><td>10,000 random histories + fuzzing vs a reference</td></tr>' +
        '</tbody></table></div></div>' +
        '<div class="nf-shots">' + shot('nf-dashboard.jpg', 'Room dashboard') + shot('nf-stock.jpg', 'Stock page with live chart and buy ticket') + shot('nf-portfolio.jpg', 'Paper-trading portfolio') + shot('nf-check.jpg', '"Can I deposit this?" and next-dollar suggestion') + '</div>' +
        chips(['Go', 'SQLite', 'REST', 'Server-Sent Events', 'Concurrency', 'Security', 'GitHub Actions', 'JavaScript']) +
        '<div class="m-links"><a class="btn btn-primary" href="https://github.com/oshiya0404/northfold" target="_blank" rel="noopener">View on GitHub</a><a class="btn" href="https://github.com/oshiya0404/northfold/blob/main/docs/DESIGN.md" target="_blank" rel="noopener">Design notes</a></div>';
    },
    ml: function () {
      var maxSig = 0.5;
      return '<p class="m-tag">EECS 3404 · team of 5 · Python</p>' +
        '<h3 class="m-title" id="modalTitle">ML vs DL: which model catches lung-cancer risk best?</h3>' +
        '<div class="stats"><div class="stat"><b>0.971</b><span>best recall (Logistic Regression)</span></div><div class="stat"><b>0.933</b><span>best ROC-AUC</span></div><div class="stat"><b>6</b><span>models, one pipeline</span></div></div>' +
        '<div class="m-grid">' +
          '<div><h4>The question</h4><p>Can routine survey answers (habits, symptoms, history) flag people at higher risk of lung disease? And does deep learning beat classical ML on 5,000 tabular records?</p></div>' +
          '<div><h4>The approach</h4><p>One leakage-safe pipeline for all six models: a stratified 70/15/15 split, tuning with 5-fold cross-validation, and each model\'s decision threshold tuned on validation data to catch at least 95% of real cases. Bootstrap tests compared the top models.</p></div>' +
          '<div><h4>The answer</h4><p>Logistic Regression, the simplest model, posted the best recall, ROC-AUC and PR-AUC. Random Forest had the best precision and F1. The deep models were competitive but didn\'t pull ahead on this dataset size.</p></div>' +
          '<div><h4>Shipped</h4><p>An interactive Streamlit app, deployed on Streamlit Community Cloud, to explore the data, compare models, slide the threshold and run predictions.</p></div>' +
        '</div>' +
        '<div class="m-sec"><h4>Test-set results (n = 750)</h4><div class="table-wrap"><table class="rtable"><thead><tr><th>Model</th><th>Recall</th><th>Precision</th><th>F1</th><th>ROC-AUC</th><th>PR-AUC</th></tr></thead><tbody>' +
          MODELS.map(function (m) {
            function c(v, k) { var best = Math.max.apply(null, MODELS.map(function (x) { return x[k]; })); return '<td' + (v === best ? ' class="best"' : '') + '>' + v.toFixed(3) + '</td>'; }
            return '<tr><td>' + esc(m.n) + ' <span class="fam">' + (m.f === 'ml' ? 'ML' : 'DL') + '</span></td>' + c(m.r, 'r') + c(m.p, 'p') + c(m.f1, 'f1') + c(m.auc, 'auc') + c(m.pr, 'pr') + '</tr>';
          }).join('') + '</tbody></table></div></div>' +
        '<div class="m-sec"><h4>Strongest signals (correlation with the target)</h4><div class="sig">' +
          SIGNALS.map(function (s) { return '<div class="sig-row"><span>' + s[0] + '</span><span class="sig-bar" style="width:' + (s[1] / maxSig * 100).toFixed(0) + '%"></span><span>' + s[1].toFixed(2) + '</span></div>'; }).join('') +
        '</div><p class="meta" style="margin-top:10px">Smoking ranked as the top predictor in all six models. Survey data, not scans: this is a screening proof of concept, not a diagnostic tool.</p></div>' +
        chips(['Python', 'scikit-learn', 'XGBoost', 'PyTorch', 'TabNet', 'pandas', 'Streamlit']) +
        '<div class="m-links"><a class="btn btn-primary" href="https://github.com/oshiya0404/lung-cancer-risk-prediction" target="_blank" rel="noopener">View on GitHub</a></div>';
    },
    ww: function () {
      return '<p class="m-tag">EECS 4413 · team of 4 · React · Node.js · SQLite</p>' +
        '<h3 class="m-title" id="modalTitle">WattWheels</h3>' +
        '<div class="stats"><div class="stat"><b>JWT</b><span>auth she built</span></div><div class="stat"><b>6</b><span>API modules</span></div><div class="stat"><b>20</b><span>Postman test cases</span></div></div>' +
        '<div class="m-grid">' +
          '<div><h4>The product</h4><p>A full-stack e-commerce store for electric vehicles: catalog with search, cart, checkout, orders, reviews and an admin dashboard.</p></div>' +
          '<div><h4>Her part</h4><p>Authentication and user management: validated registration and login, bcrypt-hashed passwords that never leave the API, 24-hour JWTs, and role-based middleware guarding cart, order and admin routes. Plus the React login, register and profile pages, and merging the team\'s modules.</p></div>' +
          '<div><h4>How it\'s built</h4><p>A React 18 frontend (React Router, Webpack) talking to a Node and Express REST API in an MVC structure, with SQLite behind data-access objects. Deploy config for Render.</p></div>' +
          '<div><h4>Tested</h4><p>A Postman collection of 20 cases covers health, auth, products, cart, orders and reviews.</p></div>' +
        '</div>' +
        chips(['React', 'Node.js', 'Express', 'SQLite', 'JWT', 'bcrypt', 'REST', 'MVC', 'Postman']) +
        '<div class="m-links"><a class="btn btn-primary" href="https://github.com/oshiya0404/WattWheels" target="_blank" rel="noopener">View on GitHub</a></div>';
    },
    pp: function () {
      return '<p class="m-tag">EECS 4443 lab · Android · Java</p>' +
        '<h3 class="m-title" id="modalTitle">Profile Picture Updater</h3>' +
        '<div class="m-grid">' +
          '<div><h4>What it does</h4><p>An Android app that updates a profile picture from either the camera or the photo gallery and previews it right away.</p></div>' +
          '<div><h4>How it\'s built</h4><p>Model-View-Controller: an XML layout for the view, an Activity as controller handling clicks, runtime permission checks and camera and gallery intents, and the image as the model.</p></div>' +
        '</div>' +
        chips(['Java', 'Android', 'Intents', 'Runtime permissions', 'MVC']) +
        '<div class="m-links"><a class="btn btn-primary" href="https://github.com/oshiya0404/Profile-Picture-Updater" target="_blank" rel="noopener">View on GitHub</a></div>';
    }
  };

  /* ---------- Modal ---------- */
  var modal = document.getElementById('modal'), modalBody = document.getElementById('modalBody'), lastFocus = null;
  function openModal(html, onOpen) {
    lastFocus = document.activeElement;
    modalBody.innerHTML = html;
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
    modal.querySelector('.modal-inner').scrollTop = 0;
    if (onOpen) onOpen(modalBody);
    var t = modalBody.querySelector('h3'); if (t) { t.setAttribute('tabindex', '-1'); t.focus(); }
  }
  function wireDialog(d) {
    d.addEventListener('click', function (e) {
      if (e.target === d || (e.target.closest && e.target.closest('[data-close]'))) d.close();
    });
    d.addEventListener('close', function () { if (lastFocus && lastFocus.focus) lastFocus.focus(); });
  }
  wireDialog(modal);
  document.querySelectorAll('[data-proj]').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-proj');
      openModal(PROJECTS[k]());
      bot.react({ nf: 'Her ledger balances to the cent. My battery percentage does not.', ml: 'Spoiler: the simplest model won. Very on brand.', ww: 'She built the bouncer. No token, no cart.', pp: 'Camera or gallery. Either way, a good angle.' }[k]);
    });
  });

  /* ---------- Community: clubs ---------- */
  var CLUBS = [
    { id: 'lassonde', name: 'Lassonde Student Ambassadors', role: 'Lead Student Ambassador', years: '2026–27', color: '#8B1E2D',
      photos: [['lab-1.jpg', 'Oshiya at a probe station microscope in a Lassonde lab'], ['lab-2.jpg', 'Oshiya in a cleanroom gown explaining a deposition system'], ['lab-3.jpg', 'Oshiya pointing at equipment controls in the cleanroom']],
      desc: 'Picked to lead after WeekZero. Runs Lassonde\'s biggest events with two other leads.',
      hi: ['Co-leads ambassadors at large events like Fall Campus Day', 'Bridges communication between organizers and volunteers', 'Featured in Lassonde\'s lab photoshoot for the school website'] },
    { id: 'steelbridge', name: 'YorkU Steel Bridge', role: 'Community & Outreach Officer', years: 'Sep 2025 – now', color: '#b8860b',
      photos: [['club-steelbridge-1.jpg', 'The YorkU Steel Bridge 2025–26 team on a staircase'], ['design-steelbridge-1.jpg', 'Community and Outreach Officers announcement post'], ['design-steelbridge-4.jpg', 'Member spotlight post featuring Oshiya in a hard hat']],
      desc: 'Runs communications, outreach and events for a multidisciplinary team preparing for national competition.',
      hi: ['Coordinated 5+ events, contributing to a 25% increase in participation', 'Designs the team\'s Instagram posts: announcements, spotlights and teasers'] },
    { id: 'aws', name: 'AWS Cloud Club at York', role: 'Senior Advisor & Event Management Lead', years: 'Sep 2025 – now', color: '#232f3e', logo: 'logo-aws.png',
      photos: [['club-aws-1.jpg', 'AWS Cloud Club post introducing the Events and Onsite Support team, with Oshiya at the top'], ['club-aws-2.jpg', 'AWS Student Builder Group Core Team Member badge']],
      desc: 'Plans and runs the club\'s technical events.',
      hi: ['Led 6–7 hands-on workshops for 100+ students', 'Topics: AWS (S3, IAM), Git and GitHub, CI/CD, backend', 'Earned the AWS Student Builder Group Core Team badge'] },
    { id: 'orientation', name: 'Lassonde Orientation (Week Zero)', role: 'Vice Chair Promotions', years: 'May – Sep 2024', color: '#7a2a8c',
      photos: [['club-orientation-1.jpg', 'Orientation leaders in Week Zero jerseys with balloons outside a Lassonde building'], ['club-orientation-2.jpg', 'Car Smash flashback post with event photos'], ['club-orientation-3.jpg', 'Meet the Events: Car Smash post']],
      desc: 'Ran promotions and socials for orientation week. Before that: Frosh Executive and Captain (2022–23).',
      hi: ['Led a 15+ member promotions team across 10+ orientation events', 'Coordinated with 90+ student leaders', 'Campaigns drove 200+ sold-out tickets and $10,000+ in revenue', 'Designed the promo posters and social posts'] },
    { id: 'ica', name: 'Indian Cultural Association', role: 'Events Director', years: 'Sep 2023 – Apr 2025', color: '#d9480f',
      photos: [['club-ica-1.jpg', 'Oshiya holding the first-place award from the YFS Cultural Fashion Show']],
      desc: 'Planned and ran cultural events on and off campus.',
      hi: ['Ran 20+ events in one year: vendors, catering, cross-club collaborations and event-day operations', 'Led the association\'s first-place fashion show: participants, rehearsals and performances', 'MC\'d major events'] },
    { id: 'yec', name: 'York Engineering Competition', role: 'Webmaster & Programming Lead', years: 'Jul 2023 – Apr 2024', color: '#7b1f4b',
      photos: [['club-yec-1.jpg', 'Cover of the 2023 YEC Programming Rulebook she designed'], ['club-yec-2.jpg', 'Teams working around a laptop during the competition'], ['club-yec-3.jpg', 'Competitors building on the floor during a build session'], ['club-yec-4.jpg', 'Oshiya helping a competitor at a laptop']],
      desc: 'Ran the website and the programming competition.',
      hi: ['Designed the programming challenge, schedule and the 2023 rulebook', 'Sent the winners on to the Ontario Engineering Competition', 'Judged other YEC competitions'] },
    { id: 'unhack', name: 'UNHack', role: 'Mentor', years: 'Oct – Nov 2025', color: '#1a73e8', logo: 'icon-hackathon.svg',
      photos: [['', 'UNHack hackathon']], // add a photo: ['club-unhack-1.jpg', 'description']
      desc: 'Mentored teams across rotating shifts at a 900+ participant hackathon.',
      hi: ['Helped teams with software design, debugging and rapid prototyping', 'Coached architecture choices ahead of final demos'] },
    { id: 'unicef', name: 'UNICEF & Plan International', role: 'Fundraising Ambassador', years: 'May – Aug 2022', color: '#1c9ad6', logo: 'icon-giving.svg',
      photos: [['', 'Fundraising for UNICEF and Plan International']], // add a photo: ['club-unicef-1.jpg', 'description']
      desc: 'Field fundraising for UNICEF and Plan International (via World Wide Acquisitions).',
      hi: ['Promoted to team leader', 'Earned top rankings (Spades and Blue Diamond)'] }
  ];
  var clubGrid = document.getElementById('clubGrid');
  CLUBS.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'club';
    var cover = document.createElement('span'); cover.className = 'club-cover';
    cover.appendChild(slot(c.photos[0][0], c.photos[0][1], initials(c.name), c.color, c.logo));
    var text = document.createElement('span'); text.className = 'club-text';
    text.innerHTML = '<span class="club-name">' + esc(c.name) + '</span><span class="club-role">' + esc(c.role) + '</span><span class="club-years">' + esc(c.years) + '</span><span class="club-more">See photos and details</span>';
    b.appendChild(cover); b.appendChild(text);
    b.addEventListener('click', function () { openClub(c); });
    clubGrid.appendChild(b);
  });
  function openClub(c) {
    var html = '<p class="m-tag">' + esc(c.role) + ' · ' + esc(c.years) + '</p><h3 class="m-title" id="modalTitle">' + esc(c.name) + '</h3>' +
      '<div class="carousel"><div class="car-track"></div></div>' +
      '<p style="font-size:17px">' + esc(c.desc) + '</p>' +
      '<div class="m-sec"><h4>Highlights</h4><ul class="m-list">' + c.hi.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul></div>';
    openModal(html, function (body) {
      var car = body.querySelector('.carousel'), track = car.querySelector('.car-track');
      c.photos.forEach(function (p) {
        var s = document.createElement('div'); s.className = 'car-slide';
        s.appendChild(slot(p[0], p[1], initials(c.name), c.color, c.logo));
        track.appendChild(s);
      });
      var n = c.photos.length, i = 0;
      if (n < 2) return;
      var dots = document.createElement('div'); dots.className = 'car-dots';
      dots.innerHTML = c.photos.map(function () { return '<i></i>'; }).join('');
      var prev = document.createElement('button'), next = document.createElement('button');
      prev.className = 'car-btn car-prev'; next.className = 'car-btn car-next'; prev.type = next.type = 'button';
      prev.setAttribute('aria-label', 'Previous photo'); next.setAttribute('aria-label', 'Next photo');
      prev.textContent = '‹'; next.textContent = '›';
      car.appendChild(prev); car.appendChild(next); car.appendChild(dots);
      function go(k) { i = (k + n) % n; track.style.transform = 'translateX(' + (-100 * i) + '%)'; dots.querySelectorAll('i').forEach(function (d, j) { d.classList.toggle('on', j === i); }); }
      prev.addEventListener('click', function () { go(i - 1); }); next.addEventListener('click', function () { go(i + 1); });
      swipe(car, function () { go(i + 1); }, function () { go(i - 1); });
      go(0);
    });
    bot.react({ lassonde: 'Yes, that\'s her in the cleanroom. Hair net and all.', steelbridge: 'Civil engineers, a bridge, and her posts holding it all together.', aws: 'Cloud club. I\'m mostly cloud too. And batteries.', orientation: 'Ninety-plus leaders. I can\'t even lead my own antenna.', ica: 'First place. Twenty events. Zero chill.', yec: 'She wrote the rulebook. Literally.', unhack: '900 hackers. One calm mentor.', unicef: 'Promoted to team leader in one summer. Classic.' }[c.id]);
  }
  function swipe(el, onLeft, onRight) {
    var x0 = null;
    el.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
    el.addEventListener('pointerup', function (e) { if (x0 === null) return; var dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) (dx < 0 ? onLeft : onRight)(); });
  }

  /* ---------- Design marquee ---------- */
  // Add a design: upload the image, then add a line here.
  var DESIGNS = [
    { src: 'design-carsmash-4.jpg', title: 'Flashback', cap: 'Orientation promo, Lassonde Engineering Society' },
    { src: 'design-steelbridge-4.jpg', title: 'Member spotlight', cap: 'Spotlight series, YorkU Steel Bridge' },
    { src: 'design-yec-rulebook.jpg', title: 'YEC Programming Rulebook', cap: 'Cover design, York Engineering Competition 2023' },
    { src: 'design-carsmash-1.jpg', title: 'Meet the events: Car Smash', cap: 'Orientation promo, Lassonde Engineering Society' },
    { src: 'design-steelbridge-1.jpg', title: 'Outreach officers', cap: 'Role announcement, YorkU Steel Bridge' },
    { src: 'design-carsmash-2.jpg', title: 'What is Car Smash?', cap: 'Orientation promo, Lassonde Engineering Society' },
    { src: 'design-steelbridge-3.jpg', title: 'Valentine\'s teaser', cap: 'Pre-order teaser, YorkU Steel Bridge' },
    { src: 'design-carsmash-3.jpg', title: 'When is it?', cap: 'Orientation promo, Lassonde Engineering Society' },
    { src: 'design-steelbridge-2.jpg', title: 'Team reveal 2025–26', cap: 'Team photo post, YorkU Steel Bridge' }
  ];
  var mq = document.getElementById('marquee'), mqTrack = document.getElementById('mqTrack'), mqToggle = document.getElementById('mqToggle');
  function mqItem(d, i, dup) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'mq-item';
    var img = new Image(); img.src = d.src; img.alt = dup ? '' : d.title + ', ' + d.cap; img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false;
    var t = document.createElement('span'); t.textContent = d.title;
    b.appendChild(img); b.appendChild(t);
    if (dup) { b.setAttribute('aria-hidden', 'true'); b.tabIndex = -1; }
    b.addEventListener('click', function (e) { if (mqState.moved) { e.preventDefault(); return; } openLightbox(i); });
    return b;
  }
  DESIGNS.forEach(function (d, i) { mqTrack.appendChild(mqItem(d, i, false)); });
  DESIGNS.forEach(function (d, i) { mqTrack.appendChild(mqItem(d, i, true)); });
  var mqState = { off: 0, hover: false, paused: false, drag: null, moved: false, last: 0, raf: null, half: 0 };
  function mqMeasure() { mqState.half = mqTrack.scrollWidth / 2; }
  function mqApply() {
    var h = mqState.half || 1;
    mqState.off = ((mqState.off % h) + h) % h;
    mqTrack.style.transform = 'translate3d(' + (-mqState.off).toFixed(2) + 'px,0,0)';
  }
  function mqTick(now) {
    mqState.raf = null;
    var dt = Math.min(50, now - (mqState.last || now)); mqState.last = now;
    if (!mqState.hover && !mqState.paused && !mqState.drag && !reduced() && !document.hidden) { mqState.off += dt * 0.045; mqApply(); }
    mqState.raf = requestAnimationFrame(mqTick);
  }
  function mqStart() { if (!mqState.raf) { mqState.last = 0; mqState.raf = requestAnimationFrame(mqTick); } }
  if (reduced()) { mq.style.overflowX = 'auto'; mqToggle.hidden = true; }
  else {
    mqMeasure(); window.addEventListener('resize', mqMeasure);
    mqTrack.querySelectorAll('img').forEach(function (im) { im.addEventListener('load', mqMeasure); });
    mq.addEventListener('pointerenter', function () { mqState.hover = true; });
    mq.addEventListener('pointerleave', function () { mqState.hover = false; });
    mq.addEventListener('focusin', function () { mqState.hover = true; });
    mq.addEventListener('focusout', function () { mqState.hover = false; });
    mq.addEventListener('pointerdown', function (e) { mqState.drag = { x: e.clientX, off: mqState.off, id: e.pointerId }; mqState.moved = false; });
    window.addEventListener('pointermove', function (e) {
      var d = mqState.drag; if (!d || e.pointerId !== d.id) return;
      var dx = e.clientX - d.x;
      if (Math.abs(dx) > 6 && !mqState.moved) { mqState.moved = true; mq.classList.add('dragging'); try { mq.setPointerCapture(d.id); } catch (err) {} }
      if (mqState.moved) { mqState.off = d.off - dx; mqApply(); }
    }, { passive: true });
    function endDrag() { if (!mqState.drag) return; mqState.drag = null; mq.classList.remove('dragging'); setTimeout(function () { mqState.moved = false; }, 0); if (window.matchMedia('(hover: none)').matches) mqState.hover = false; }
    window.addEventListener('pointerup', endDrag); window.addEventListener('pointercancel', endDrag);
    mqToggle.addEventListener('click', function () {
      mqState.paused = !mqState.paused;
      mqToggle.setAttribute('aria-pressed', String(mqState.paused));
      mqToggle.textContent = mqState.paused ? 'Play' : 'Pause';
    });
    mqStart();
  }

  var lb = document.getElementById('lightbox'), lbImg = document.getElementById('lbImg'), lbCap = document.getElementById('lbCap'), lbIdx = 0;
  function showLb(i) {
    var n = DESIGNS.length; lbIdx = (i + n) % n; var d = DESIGNS[lbIdx];
    lbImg.src = d.src; lbImg.alt = d.title; lbCap.textContent = d.title + ' · ' + d.cap;
  }
  function openLightbox(i) {
    lastFocus = document.activeElement;
    showLb(i);
    if (typeof lb.showModal === 'function') lb.showModal(); else lb.setAttribute('open', '');
    document.getElementById('lbNext').focus();
    bot.react('She designed that. I just stand next to it looking supportive.');
  }
  wireDialog(lb);
  document.getElementById('lbPrev').addEventListener('click', function () { showLb(lbIdx - 1); });
  document.getElementById('lbNext').addEventListener('click', function () { showLb(lbIdx + 1); });
  lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') showLb(lbIdx + 1); if (e.key === 'ArrowLeft') showLb(lbIdx - 1); });
  swipe(lb, function () { showLb(lbIdx + 1); }, function () { showLb(lbIdx - 1); });

  /* ---------- Copy email ---------- */
  var toastEl = document.getElementById('toast'), toastT;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 1800); }
  document.getElementById('copyEmail').addEventListener('click', function () {
    var addr = 'oshiya0404@gmail.com';
    function fallback() {
      try { var ta = document.createElement('textarea'); ta.value = addr; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); toast(ok ? 'Copied!' : addr); } catch (e) { toast(addr); }
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(addr).then(function () { toast('Copied!'); }, fallback);
      else fallback();
    } catch (e) { fallback(); }
    bot.react('Copied. Now paste it somewhere useful. Like a job offer.');
  });

  /* ---------- Nav: active link + shot clock ---------- */
  var sections = Array.prototype.slice.call(document.querySelectorAll('[data-bot]'));
  var navLinks = document.querySelectorAll('.nav-links a');
  var scNum = document.getElementById('scNum'), scQ = document.getElementById('scQ');
  function onScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var pct = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    scNum.textContent = String(Math.round(24 - pct * 24));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- O-bot: walks to each section and points ---------- */
  var LINES = {
    hero: ["That's her. The real one. I'm the budget edition.", "Same hair, fewer bugs. Okay, similar number of bugs.", "Scroll down. I'll walk you through it. Literally."],
    experience: ["Relevant experience. Proof she doesn't just make Canva decks.", "Tap a card. They flip. I've been practising mine for weeks.", "Government, startups, AWS. She's been busy. I've been charging."],
    projects: ["Open a tile for the full case study. Bring snacks.", "Six models walked in. Logistic Regression walked out.", "Finished projects only. She has standards. I have a battery icon."],
    community: ["Clubs, councils, competitions. Her calendar needs a calendar.", "She runs events. I run on batteries. We are not the same.", "Every tile has photos. Yes, that's really her."],
    design: ["She designs the posters too. Range.", "Hover to pause. Click to zoom. I'll hold your coffee.", "Marketing certificate loading. Taste: already installed."],
    offcourt: ["Sports captain. National-level hoops. Take a shot.", "Release in the green. I've missed 400 in a row.", "She calls the play. I just hold the clipboard."],
    contact: ["I've been pointing at her this whole time. Take the hint.", "That's the email. Copy button's right there. No pressure. Some pressure.", "Every great hire starts with one email. Statistically. Probably."]
  };
  // Where O-bot stands in each section: the element it points at.
  var ANCHORS = { hero: '#anchor-hero .photo-ring', experience: '#exp-h .h-anchor', projects: '#proj-h .h-anchor', community: '#com-h .h-anchor', design: '#des-h .h-anchor', offcourt: '#oc-h .h-anchor', contact: '#anchor-contact' };
  var PREFER = { contact: 'left' };
  var bot = (function () {
    var wrap = document.getElementById('obot'), bubble = document.getElementById('obotBubble'), line = document.getElementById('obotLine');
    var btn = document.getElementById('obotBtn'), close = document.getElementById('obotClose'), ret = document.getElementById('obotReturn');
    var armL = document.getElementById('armL'), armR = document.getElementById('armR');
    var current = 'hero', idx = {}, timer, hideT, walkT, pos = { x: 18, y: 0 }, BW = 96, BH = 168;
    var wideMQ = window.matchMedia('(min-width: 901px)');
    function roaming() { return !reduced() && !wrap.classList.contains('hidden'); }
    function set(text) {
      clearTimeout(timer);
      if (reduced()) { line.textContent = text; return; }
      bubble.classList.add('swap');
      timer = setTimeout(function () { line.textContent = text; bubble.classList.remove('swap'); }, 180);
      clearTimeout(hideT); bubble.classList.remove('nap');
      if (!wideMQ.matches) hideT = setTimeout(function () { bubble.classList.add('nap'); }, 4500);
    }
    function sayFor(key) { current = key; idx[key] = 0; set(LINES[key][0]); place(true); }
    function next() {
      var arr = LINES[current]; idx[current] = ((idx[current] || 0) + 1) % arr.length;
      set(arr[idx[current]]);
      if (!roaming()) { wrap.classList.remove('wave'); void wrap.offsetWidth; wrap.classList.add('wave'); }
    }
    function textRect(el) {
      if (!el) return null;
      if (el.classList.contains('h-anchor')) { var rs = el.getClientRects(); return rs.length ? rs[rs.length - 1] : el.getBoundingClientRect(); }
      return el.getBoundingClientRect();
    }
    function rest() { armL.style.transform = ''; armR.style.transform = ''; }
    function walk(d) { if (d > 60) { wrap.classList.add('walking'); clearTimeout(walkT); walkT = setTimeout(function () { wrap.classList.remove('walking'); }, 760); } }
    function placeNarrow(moved) {
      // Phones/narrow windows: perch on the hero photo's corner, then dock bottom-left.
      var bw = wrap.offsetWidth || 64, bh = (btn.offsetHeight || 112), vw = window.innerWidth, vh = window.innerHeight;
      var ring = document.querySelector(ANCHORS.hero), r = ring && ring.getBoundingClientRect();
      var x, y;
      if (current === 'hero' && r && r.bottom > 120 && r.top < vh - 60) {
        x = Math.max(6, r.left - bw * .3); y = Math.min(vh - bh - 6, r.bottom - bh * .82);
        var s2 = bw / 120, sx = x + 97 * s2, sy = y + 92 * s2;
        var ang = Math.atan2((r.top + r.height * .45) - sy, (r.left + r.width * .5) - sx) * 180 / Math.PI - 90;
        ang = Math.max(-170, Math.min(-20, ang > 180 ? ang - 360 : ang));
        armR.style.transform = 'rotate(' + ang.toFixed(1) + 'deg)'; armL.style.transform = '';
      } else { x = 10; y = vh - bh - 10; rest(); }
      var d = Math.hypot(x - pos.x, y - pos.y); pos = { x: x, y: y };
      wrap.classList.remove('flip-bubble');
      wrap.classList.toggle('bubble-side', current === 'hero' && x > 0 && y < vh - bh - 12);
      wrap.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      if (moved) walk(d);
    }
    function place(moved) {
      if (!roaming()) { wrap.style.transform = ''; rest(); return; }
      if (!wideMQ.matches) { placeNarrow(moved); return; }
      wrap.classList.remove('bubble-side');
      var el = document.querySelector(ANCHORS[current]); var r = textRect(el);
      var vw = window.innerWidth, vh = window.innerHeight, navH = 70;
      if (!r) return;
      // Target scrolled out of view: step aside to the bottom-right corner and rest.
      if (r.bottom < navH + 20 || r.top > vh - 60) {
        var cx2 = vw - BW - 14, cy2 = vh - BH - 10;
        var d2 = Math.hypot(cx2 - pos.x, cy2 - pos.y); pos = { x: cx2, y: cy2 };
        wrap.style.transform = 'translate(' + cx2 + 'px,' + cy2 + 'px)';
        wrap.classList.add('flip-bubble'); rest();
        if (d2 > 60) { wrap.classList.add('walking'); clearTimeout(walkT); walkT = setTimeout(function () { wrap.classList.remove('walking'); }, 760); }
        return;
      }
      var gap = el.closest('.hero-photo') ? 34 : current === 'contact' ? 48 : 22, x, side;
      // For section titles, stand clear of the whole heading block (title + subtitle).
      var head = el.closest('.section-head'), clearRight = r.right;
      if (head) { var sub = head.querySelector('.section-sub'); clearRight = Math.max(r.right, sub ? sub.getBoundingClientRect().right : 0); }
      if (current === 'hero' && vw - clearRight < BW + gap + 16) {
        // Not enough room right of the photo: perch on its lower-right edge so we never cover the intro text.
        x = Math.min(vw - BW - 8, r.right - BW * .55); side = 'left';
        var yH = Math.max(navH + 110, Math.min(vh - BH - 8, r.bottom - BH * .7));
        var dH = Math.hypot(x - pos.x, yH - pos.y); pos = { x: x, y: yH };
        wrap.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(yH) + 'px)';
        wrap.classList.add('flip-bubble');
        var sc = BW / 120, sxL = x + 23 * sc, syL = yH + 92 * sc;
        var aL = Math.atan2((r.top + r.height * .45) - syL, (r.left + r.width * .5) - sxL) * 180 / Math.PI - 90;
        aL = Math.max(20, Math.min(170, aL < -180 ? aL + 360 : aL));
        armL.style.transform = 'rotate(' + aL.toFixed(1) + 'deg)'; armR.style.transform = '';
        if (moved && dH > 60) walk(dH);
        return;
      }
      if (PREFER[current] === 'left' && r.left >= BW + gap + 16) { x = r.left - BW - gap; side = 'left'; }
      else if (vw - clearRight >= BW + gap + 16) { x = clearRight + gap; side = 'right'; }
      else if (r.left >= BW + gap + 16) { x = r.left - BW - gap; side = 'left'; }
      else { x = Math.min(vw - BW - 16, r.right - BW); side = 'right'; }
      var cy = r.top + r.height / 2;
      var y = cy - BH * .45;
      y = Math.max(navH + 110, Math.min(vh - BH - 8, y));
      x = Math.max(8, Math.min(vw - BW - 8, x));
      var dist = Math.hypot(x - pos.x, y - pos.y);
      pos = { x: x, y: y };
      wrap.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      wrap.classList.toggle('flip-bubble', x > vw - 300 || (side === 'left' && x > 280));
      if (moved && dist > 60) { wrap.classList.add('walking'); clearTimeout(walkT); walkT = setTimeout(function () { wrap.classList.remove('walking'); }, 760); }
      // Point the near arm at the target. Arms hang straight down at 0deg.
      var scale = BW / 120;
      var targetX = side === 'right' ? r.right : r.left, targetY = Math.max(r.top + 10, Math.min(r.bottom - 10, cy));
      var useLeft = targetX < x + BW / 2;
      var sx = x + (useLeft ? 23 : 97) * scale, sy = y + 92 * scale;
      var ang = Math.atan2(targetY - sy, targetX - sx) * 180 / Math.PI - 90;
      if (useLeft) { ang = Math.max(20, Math.min(170, ang < -180 ? ang + 360 : ang)); armL.style.transform = 'rotate(' + ang.toFixed(1) + 'deg)'; armR.style.transform = ''; }
      else { ang = Math.max(-170, Math.min(-20, ang > 180 ? ang - 360 : ang)); armR.style.transform = 'rotate(' + ang.toFixed(1) + 'deg)'; armL.style.transform = ''; }
    }
    var ticking = false;
    function onMove() { if (ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; place(false); }); }
    window.addEventListener('scroll', onMove, { passive: true });
    window.addEventListener('resize', onMove);
    if (wideMQ.addEventListener) wideMQ.addEventListener('change', function () { place(false); });

    btn.addEventListener('click', function () { next(); var r = btn.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + 10, 10); });
    close.addEventListener('click', function () { wrap.classList.add('hidden'); ret.hidden = false; ret.focus(); try { localStorage.setItem('obot', 'off'); } catch (e) {} });
    ret.addEventListener('click', function () { wrap.classList.remove('hidden'); ret.hidden = true; btn.focus(); try { localStorage.setItem('obot', 'on'); } catch (e) {} place(true); });
    try { if (localStorage.getItem('obot') === 'off') { wrap.classList.add('hidden'); ret.hidden = false; } } catch (e) {}

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var key = en.target.getAttribute('data-bot');
          if (key !== current) sayFor(key);
          var q = sections.indexOf(en.target);
          scQ.textContent = q === 0 ? 'Q1' : q === sections.length - 1 ? 'OT' : 'Q' + Math.min(4, Math.max(1, q));
          navLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id); });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      sections.forEach(function (s) { io.observe(s); });
    }
    wrap.classList.add('docked');
    line.textContent = LINES.hero[0];
    place(false);
    requestAnimationFrame(function () { requestAnimationFrame(function () { wrap.classList.remove('docked'); place(false); }); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(false); });
    window.addEventListener('load', function () { place(false); });
    return { say: function (t) { set(t); }, react: function (t) { if (t) set(t); }, section: function () { return current; } };
  })();

  /* ---------- Court cat: deterministic state machine, one rAF loop, transform-only ---------- */
  var cat = (function () {
    var lane = document.getElementById('catLane'), el = document.getElementById('cat'), say = document.getElementById('catSay');
    var yarn = document.getElementById('yarn'), ballEl = document.getElementById('catBall'), thread = document.getElementById('yarnPath');
    var CW = 90, WALK = 1.15, RUN = 2.4;
    // Fixed routine: the cat always cycles through this, so it never twitches between states.
    var SEQ = ['walk', 'groom', 'walk', 'yarn', 'stretch', 'walk', 'nap', 'walk', 'ball', 'sit'];
    var DUR = { groom: 3600, stretch: 2400, nap: 7000, sit: 2600 };
    var x = 40, dir = 1, lastFlip = 0, seq = -1, state = 'walk', until = 0, target = 300, toy = null, tapAt = 0;
    var mouse = { x: -9999, y: -9999 }, hovering = false, swatting = false, raf = null, last = 0, shownX = null, cls = '';
    function W() { return window.innerWidth; }
    function active() { return !reduced() && !document.hidden && W() > 640; }
    function setDir(d, now) { if (d !== dir && now - lastFlip > 400) { dir = d; lastFlip = now; } }
    function pose(p) {
      var c = 'cat ' + p + (dir < 0 ? ' left' : '') + (hovering ? ' say' : '');
      if (c !== cls) { el.className = c; cls = c; }
    }
    function endToy() {
      if (!toy) return;
      toy.el.classList.remove('on'); toy.el.style.transform = ''; thread.setAttribute('d', ''); toy = null;
    }
    function enter(st, now) {
      endToy(); state = st;
      if (st === 'walk') {
        var t, tries = 0;
        do { t = 20 + Math.random() * (W() - CW - 40); tries++; } while (Math.abs(t - x) < 180 && tries < 8);
        target = t; until = now + 20000;
      } else if (st === 'yarn' || st === 'ball') {
        // toy rolls in from the side the cat is facing
        var fromRight = dir > 0, k = st === 'yarn' ? yarn : ballEl;
        var sx = fromRight ? W() + 4 : -26;
        toy = { el: k, x: sx, start: sx, vx: (fromRight ? -1 : 1) * (st === 'yarn' ? 3.2 : 4), rot: 0, kind: st };
        k.classList.add('on'); until = now + 9000; tapAt = now + 600;
      } else until = now + (DUR[st] || 2500);
    }
    function next(now) { seq = (seq + 1) % SEQ.length; enter(SEQ[seq], now); }
    function nearMouse() {
      var cx = x + CW / 2, dy = window.innerHeight - mouse.y, dx = Math.abs(mouse.x - cx);
      if (swatting) swatting = dy < 150 && dx < 170; else swatting = dy < 110 && dx < 110;
      return swatting;
    }
    function tick(now) {
      raf = null;
      if (!active()) { lane.style.visibility = 'hidden'; last = 0; return; }
      lane.style.visibility = '';
      var dt = Math.min(40, now - (last || now)); last = now; var k = dt / 16.7;
      if (seq < 0) next(now);
      if (hovering) pose('sit');
      else if (state === 'walk') {
        setDir(target > x ? 1 : -1, now);
        var step = Math.min(Math.abs(target - x), WALK * k); x += step * dir;
        pose('walk');
        if (Math.abs(target - x) < 2 || now > until) next(now);
      } else if (toy) {
        toy.x += toy.vx * k; toy.vx *= Math.pow(0.985, k); toy.rot += toy.vx * 7 * k;
        var lo = -4, hi = W() - 22;
        if ((toy.x < lo && toy.vx < 0) || (toy.x > hi && toy.vx > 0)) { if (now > tapAt - 400) toy.vx *= -0.55; }
        toy.el.style.transform = 'translate3d(' + toy.x.toFixed(1) + 'px,0,0) rotate(' + toy.rot.toFixed(0) + 'deg)';
        if (toy.kind === 'yarn') { var y0 = lane.clientHeight - 17; thread.setAttribute('d', 'M' + toy.start.toFixed(0) + ' ' + y0 + ' Q ' + ((toy.start + toy.x) / 2).toFixed(0) + ' ' + (y0 - 12) + ' ' + (toy.x + 11).toFixed(0) + ' ' + y0); }
        var pawX = x + (dir > 0 ? CW - 8 : 8), gap = toy.x + 10 - pawX;
        if (Math.abs(gap) > 22) { setDir(gap > 0 ? 1 : -1, now); x += Math.min(Math.abs(gap) - 18, RUN * k) * (gap > 0 ? 1 : -1); pose('run'); }
        else { pose('bat'); if (now > tapAt) { toy.vx = dir * (2.2 + Math.random() * 1.6); tapAt = now + 1100; } }
        if (now > until) next(now);
      } else {
        if (state !== 'nap' && nearMouse()) { var mx = mouse.x - (x + CW / 2); if (Math.abs(mx) > 26) setDir(mx > 0 ? 1 : -1, now); pose('bat'); }
        else pose(state);
        if (now > until) next(now);
      }
      x = Math.max(0, Math.min(W() - CW, x));
      if (shownX === null || Math.abs(shownX - x) > 0.05) { el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)'; shownX = x; }
      raf = requestAnimationFrame(tick);
    }
    function sync() { if (active() && !raf) { last = 0; raf = requestAnimationFrame(tick); } }
    window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    el.addEventListener('pointerenter', function () { hovering = true; say.textContent = ['mrrp', 'mrrp?', 'prrr', '...meow'][(Math.random() * 4) | 0]; });
    el.addEventListener('pointerleave', function () { hovering = false; });
    el.addEventListener('click', function () {
      var r = el.getBoundingClientRect(); fx.hearts(r.left + 55, r.top + 6, 6);
      say.textContent = 'purrr';
      if (state === 'nap') enter('stretch', performance.now());
    });
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('resize', function () { x = Math.max(0, Math.min(W() - CW, x)); target = Math.max(0, Math.min(W() - CW, target)); sync(); });
    sync();
    return { sync: sync, react: function (t) { say.textContent = t; hovering = true; setTimeout(function () { hovering = false; }, 1400); }, pos: function () { return x; } };
  })();

  /* ---------- Off the court: free-throw mini game ---------- */
  (function () {
    var box = document.getElementById('game'), cv = document.getElementById('gameCanvas');
    var ctx = cv.getContext && cv.getContext('2d'); if (!ctx) return;
    var hint = document.getElementById('gHint'), live = document.getElementById('gLive');
    var elScore = document.getElementById('gScore'), elStreak = document.getElementById('gStreak'), elBest = document.getElementById('gBest');
    var LW = 640, LH = 400, FLOOR = 352, SX = 96, SY = 296, RIM_L = 498, RIM_R = 550, RIM_Y = 190, HC = 524, G = 980;
    var ZONE = [0.62, 0.72], NEAR = [0.55, 0.79];
    var score = 0, streak = 0, best = 0, charging = false, chargeStart = 0, power = 0, ball = null, raf = null, col = {}, net = 0;
    try { best = parseInt(localStorage.getItem('hoopBest'), 10) || 0; } catch (e) {}
    elBest.textContent = best;
    function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
    function colors() { col = { floor: css('--floor'), ink: css('--ink'), soft: css('--ink-soft'), line: css('--line'), green: css('--primary'), coral: css('--dot-2'), orange: '#ff8a1f', surface: css('--surface-2') }; }
    function size() { var d = Math.min(window.devicePixelRatio || 1, 2); cv.width = LW * d; cv.height = LH * d; ctx.setTransform(d, 0, 0, d, 0, 0); draw(); }
    function powerAt(now) {
      var t = (now - chargeStart) / 1000;
      if (reduced()) return Math.min(1, t / 1.6);
      var ph = (t / 1.5) % 2; return ph < 1 ? ph : 2 - ph;   // ping-pong 0..1
    }
    function drawBall(x, y, r, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
      ctx.fillStyle = col.orange; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#2b1300'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
      ctx.beginPath(); ctx.arc(-r * 1.2, 0, r * .85, -1, 1); ctx.stroke();
      ctx.beginPath(); ctx.arc(r * 1.2, 0, r * .85, 2.14, 4.14); ctx.stroke();
      ctx.restore();
    }
    function draw() {
      ctx.clearRect(0, 0, LW, LH);
      ctx.fillStyle = col.floor; ctx.fillRect(0, 0, LW, LH);
      // floor + key
      ctx.strokeStyle = col.line; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, FLOOR); ctx.lineTo(LW, FLOOR); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(SX + 40, FLOOR); ctx.lineTo(SX + 40, FLOOR - 8); ctx.stroke();
      // power meter
      ctx.fillStyle = col.surface; ctx.fillRect(28, 110, 18, 220);
      ctx.fillStyle = col.green; ctx.globalAlpha = .9;
      ctx.fillRect(28, 330 - 220 * ZONE[1], 18, 220 * (ZONE[1] - ZONE[0])); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.ink; ctx.lineWidth = 1.5; ctx.strokeRect(28, 110, 18, 220);
      if (charging || power > 0) {
        var py = 330 - 220 * power;
        ctx.fillStyle = col.ink; ctx.beginPath(); ctx.moveTo(48, py); ctx.lineTo(60, py - 7); ctx.lineTo(60, py + 7); ctx.fill();
        ctx.fillRect(26, py - 1.5, 22, 3);
      }
      // backboard, pole, rim, net
      ctx.fillStyle = col.soft; ctx.fillRect(566, 150, 6, FLOOR - 150);
      ctx.fillStyle = col.surface; ctx.strokeStyle = col.ink; ctx.lineWidth = 2;
      ctx.fillRect(552, 96, 12, 112); ctx.strokeRect(552, 96, 12, 112);
      ctx.strokeStyle = col.coral; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(RIM_L, RIM_Y); ctx.lineTo(552, RIM_Y); ctx.stroke();
      ctx.strokeStyle = col.soft; ctx.lineWidth = 1.4;
      var sw = Math.sin(net) * 4;
      for (var k = 0; k <= 4; k++) {
        var x0 = RIM_L + 2 + k * 12.5;
        ctx.beginPath(); ctx.moveTo(x0, RIM_Y + 2); ctx.lineTo(HC - 14 + k * 7 + sw, RIM_Y + 44); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(RIM_L + 6, RIM_Y + 16); ctx.lineTo(546, RIM_Y + 16); ctx.moveTo(HC - 14 + sw, RIM_Y + 44); ctx.lineTo(HC + 14 + sw, RIM_Y + 44); ctx.stroke();
      // shooter's ball
      if (ball) drawBall(ball.x, ball.y, 13, ball.rot);
      else drawBall(SX, SY - (charging ? 8 * power : 0), 13, 0);
    }
    function say(msg) { hint.textContent = msg; live.textContent = msg; }
    function aim(p) {
      if (p >= ZONE[0] && p <= ZONE[1]) return 'swish';
      if (p >= NEAR[0] && p < ZONE[0]) return 'shortrim';
      if (p > ZONE[1] && p <= NEAR[1]) return 'roll';
      return p < NEAR[0] ? 'short' : 'long';
    }
    function launch(outcome) {
      var tgt = { swish: [HC, RIM_Y - 4], roll: [RIM_R - 4, RIM_Y - 10], shortrim: [RIM_L + 2, RIM_Y - 10], short: [RIM_L - 70, RIM_Y + 40], long: [556, 128] }[outcome];
      var T = outcome === 'short' ? 0.85 : 0.95;
      ball = { x: SX, y: SY, vx: (tgt[0] - SX) / T, vy: (tgt[1] - SY) / T - 0.5 * G * T, rot: 0, t: 0, T: T, phase: 1, outcome: outcome, scored: false, bounces: 0 };
      if (reduced()) { finish(outcome); ball = null; draw(); return; }
      loop();
    }
    function finish(outcome) {
      var made = outcome === 'swish' || outcome === 'roll';
      if (made) { score++; streak++; if (score > best) { best = score; try { localStorage.setItem('hoopBest', String(best)); } catch (e) {} } }
      else streak = 0;
      elScore.textContent = score; elStreak.textContent = streak; elBest.textContent = best;
      var msgs = {
        swish: streak > 2 ? 'Swish! ' + streak + ' in a row. Captain energy.' : 'Swish! Nothing but net.',
        roll: 'Rolled around and dropped. Counts!',
        shortrim: 'Front rim. So close.',
        short: 'Air ball. The cat saw that.',
        long: 'Clank off the glass. Too much sauce.'
      };
      say(msgs[outcome]);
      var r = cv.getBoundingClientRect(), sx = r.width / LW, hx = r.left + HC * sx, hy = r.top + RIM_Y * (r.height / LH);
      if (outcome === 'swish') { fx.burst(hx, hy, 18); bot.react(streak > 2 ? 'Three straight. I\'m calling her agent.' : 'Swish! I told you. Captain.'); if (cat && cat.react) cat.react('mrrp!'); }
      else if (made) bot.react('Ugly ones count too.');
      else if (outcome === 'short') bot.react('That\'s what I shoot like. Don\'t tell her.');
    }
    function step(dt) {
      var b = ball; b.t += dt;
      b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vx * dt * 0.05;
      if (b.phase === 1 && b.t >= b.T) {
        b.phase = 2;
        if (b.outcome === 'swish') { b.x = HC; b.vx = 0; b.vy = 140; }
        else if (b.outcome === 'roll') { b.vx = -90; b.vy = -170; }
        else if (b.outcome === 'shortrim') { b.vx = -140; b.vy = -200; }
        else if (b.outcome === 'long') { b.vx = -150; b.vy = 60; }
      }
      if (b.phase === 2 && b.outcome === 'roll' && b.vy > 0 && b.y > RIM_Y - 8) { b.x += (HC - b.x) * 0.3; b.vx = 0; }
      if (!b.scored && (b.outcome === 'swish' || b.outcome === 'roll') && b.phase === 2 && b.y > RIM_Y + 20) { b.scored = true; net = 0; finish(b.outcome); }
      if (!b.scored && b.phase === 2 && b.y > FLOOR - 40 && !(b.outcome === 'swish' || b.outcome === 'roll')) { b.scored = true; finish(b.outcome); }
      if (b.y > FLOOR - 13) { b.y = FLOOR - 13; b.vy *= -0.55; b.vx *= 0.7; b.bounces++; }
      if (b.bounces > 2 || b.x < -30 || b.x > LW + 30) { ball = null; }
    }
    function loop() {
      if (raf) return;
      var lastT = 0;
      function f(now) {
        raf = null;
        var dt = Math.min(0.033, lastT ? (now - lastT) / 1000 : 0.016); lastT = now;
        if (charging) power = powerAt(now);
        if (ball) step(dt);
        if (net < 30) net += dt * 12;
        draw();
        if (charging || ball || net < 30) raf = requestAnimationFrame(f);
      }
      raf = requestAnimationFrame(f);
    }
    function press() { if (ball && ball.scored) ball = null; if (charging || ball) return; charging = true; chargeStart = performance.now(); power = 0; say('Release in the green...'); loop(); }
    function release() { if (!charging) return; charging = false; power = powerAt(performance.now()); launch(aim(power)); setTimeout(function () { if (!charging && !ball) { power = 0; draw(); } }, 1600); }
    box.addEventListener('pointerdown', function (e) { e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch (err) {} box.focus({ preventScroll: true }); press(); });
    box.addEventListener('pointerup', release);
    box.addEventListener('pointercancel', release);
    box.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') ) { e.preventDefault(); if (!e.repeat) press(); } });
    box.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(); } });
    new MutationObserver(function () { colors(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('resize', size);
    colors(); size();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  })();
})();
