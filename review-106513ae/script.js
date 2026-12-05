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

  // Page-turn effect when switching sections from the menu
  var main = document.getElementById('main');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function turnPage() {
    if (calm.matches || !main) return;
    main.classList.remove('page-turn');
    void main.offsetWidth; // restart the animation
    main.classList.add('page-turn');
  }
  if (main) main.addEventListener('animationend', function (e) {
    if (e.target === main) main.classList.remove('page-turn');
  });

  window.addEventListener('hashchange', function () { showView(); turnPage(); });
  showView();

  // Placeholder links that aren't live yet
  document.querySelectorAll('[data-placeholder]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); });
  });
})();
