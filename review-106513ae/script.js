(function () {
  // Mobile menu
  var toggle = document.querySelector('.nav-toggle');
  var menu = document.getElementById('nav-menu');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('open', open);
  }
  toggle.addEventListener('click', function () {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });

  // Countdown to June 3, 2027, 12:00 AM Eastern (EDT, UTC-4)
  var target = new Date('2027-06-03T00:00:00-04:00').getTime();
  var dEl = document.getElementById('cd-days');
  var hEl = document.getElementById('cd-hours');
  var mEl = document.getElementById('cd-mins');
  var boxes = document.querySelector('.countdown-boxes');
  var done = document.getElementById('cd-done');
  var timer;
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function tick() {
    var diff = target - Date.now();
    if (diff <= 0) {
      boxes.hidden = true;
      done.hidden = false;
      clearInterval(timer);
      return;
    }
    var mins = Math.floor(diff / 60000);
    dEl.textContent = Math.floor(mins / 1440);
    hEl.textContent = pad(Math.floor((mins % 1440) / 60));
    mEl.textContent = pad(mins % 60);
  }
  tick();
  timer = setInterval(tick, 1000);

  // FAQ accordion
  document.querySelectorAll('.acc-trigger').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      document.getElementById(btn.getAttribute('aria-controls')).hidden = open;
    });
  });

  // Show one section at a time. The menu and buttons switch sections
  // instead of scrolling the whole page. Without JavaScript, everything shows.
  var views = document.querySelectorAll('[data-view]');
  var navLinks = document.querySelectorAll('.nav-links a:not(.btn)');
  var names = {};
  views.forEach(function (v) { names[v.getAttribute('data-view')] = true; });
  function showView() {
    var name = location.hash.replace('#', '');
    if (name === 'top' || !names[name]) name = 'home';
    views.forEach(function (v) {
      v.classList.toggle('is-active', v.getAttribute('data-view') === name);
    });
    navLinks.forEach(function (a) {
      var target = a.getAttribute('href').replace('#', '');
      if (target === 'top') target = 'home';
      if (target === name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }
  document.documentElement.classList.add('views-on');

  // Page turn from the corner at the bottom right: copy what's on screen,
  // switch to the next section underneath, then peel the copy away.
  var main = document.getElementById('main');
  var header = document.querySelector('.site-header');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var turning = null;

  function snapshot() {
    if (calm.matches || !main) return null;
    var top = header ? header.getBoundingClientRect().bottom : 0;
    var layer = document.createElement('div');
    layer.className = 'turn-layer';
    layer.style.top = top + 'px';
    var sheet = document.createElement('div');
    sheet.className = 'turn-sheet';
    var copy = document.createElement('div');
    copy.className = 'turn-copy';
    copy.appendChild(main.cloneNode(true));
    var foot = document.querySelector('.site-footer');
    if (foot) copy.appendChild(foot.cloneNode(true));
    copy.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
    copy.setAttribute('aria-hidden', 'true');
    copy.style.top = (main.getBoundingClientRect().top - top) + 'px';
    sheet.appendChild(copy);
    var wrap = document.createElement('div');
    wrap.className = 'turn-flap-wrap';
    var flap = document.createElement('div');
    flap.className = 'turn-flap';
    wrap.appendChild(flap);
    layer.appendChild(sheet);
    layer.appendChild(wrap);
    return { layer: layer, sheet: sheet, flap: flap };
  }

  // Keep the part of a polygon on one side of a line (n . x <= c)
  function clip(poly, nx, ny, c) {
    var out = [];
    for (var i = 0; i < poly.length; i++) {
      var A = poly[i], B = poly[(i + 1) % poly.length];
      var da = nx * A[0] + ny * A[1] - c, db = nx * B[0] + ny * B[1] - c;
      if (da <= 0) out.push(A);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
        var t = da / (da - db);
        out.push([A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]);
      }
    }
    return out;
  }
  function toClip(poly) {
    if (poly.length < 3) return 'polygon(0 0, 0 0, 0 0)';
    return 'polygon(' + poly.map(function (p) { return p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px'; }).join(',') + ')';
  }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function peel(parts) {
    if (turning) { turning.layer.remove(); }
    turning = parts;
    document.body.appendChild(parts.layer);
    var W = parts.layer.clientWidth, H = parts.layer.clientHeight;
    var rect = [[0, 0], [W, 0], [W, H], [0, H]];
    var C = [W, H], dur = 1000, start = null;
    function frame(now) {
      if (turning !== parts) return;
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / dur), e = ease(t);
      // The lifted corner travels left in a gentle arc
      var P = [W - e * 2.3 * W, H - Math.sin(Math.PI * e) * H * 0.42];
      var nx = C[0] - P[0], ny = C[1] - P[1];
      var mx = (C[0] + P[0]) / 2, my = (C[1] + P[1]) / 2;
      var c = nx * mx + ny * my;
      var stay = clip(rect, nx, ny, c);                 // still-flat part of the old page
      var folded = clip(rect, -nx, -ny, -c);            // part lifting off
      var L = nx * nx + ny * ny || 1;
      var flap = folded.map(function (p) {              // mirror it across the fold
        var d = 2 * ((nx * p[0] + ny * p[1]) - c) / L;
        return [p[0] - d * nx, p[1] - d * ny];
      });
      parts.sheet.style.clipPath = toClip(stay);
      parts.flap.style.clipPath = toClip(flap);
      var ang = Math.atan2(-nx, ny) * 180 / Math.PI;
      parts.flap.style.background = 'linear-gradient(' + ang + 'deg, #ffffff 0%, #f6f1e7 35%, #e2d9c8 100%)';
      if (t < 1) requestAnimationFrame(frame);
      else { parts.layer.remove(); turning = null; }
    }
    requestAnimationFrame(frame);
  }

  // The corner always points to the next section in menu order
  var order = ['home', 'welcome', 'schedule', 'travel', 'registration', 'faq'];
  var labels = { home: 'Home', welcome: 'Welcome', schedule: 'Schedule', travel: 'Hotel & Travel', registration: 'Registration', faq: 'FAQ' };
  var corner = document.querySelector('.page-corner');
  function nextName() {
    var cur = location.hash.replace('#', '');
    if (cur === 'top' || order.indexOf(cur) < 0) cur = 'home';
    return order[(order.indexOf(cur) + 1) % order.length];
  }
  function setCorner() {
    if (!corner) return;
    var n = nextName();
    corner.setAttribute('href', n === 'home' ? '#top' : '#' + n);
    corner.setAttribute('aria-label', 'Turn the page: ' + labels[n]);
    corner.querySelector('b').textContent = labels[n];
  }
  if (corner) corner.addEventListener('click', function (e) {
    e.preventDefault();
    var parts = snapshot();
    if (parts) { document.body.appendChild(parts.layer); }
    location.hash = corner.getAttribute('href');
    if (parts) peel(parts);
  });

  window.addEventListener('hashchange', function () { showView(); setCorner(); });
  setCorner();
  showView();

  // Placeholder links that aren't live yet
  document.querySelectorAll('[data-placeholder]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); });
  });
})();
