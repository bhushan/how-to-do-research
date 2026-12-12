(function () {
  'use strict';
  var deck = document.getElementById('deck');
  var slides = Array.prototype.slice.call(deck.querySelectorAll('.slide'));
  var hud = document.getElementById('hud');
  var hudLevel = document.getElementById('hudLevel');
  var xpFill = document.getElementById('xpFill');
  var xpNum = document.getElementById('xpNum');
  var xpGain = document.getElementById('xpGain');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var palette = ['#ff4d9d', '#3ee6e0', '#ffd84d', '#8cff72'];
  var counter = document.getElementById('counter');
  var drawer = document.getElementById('drawer');
  var drawerBody = document.getElementById('drawerBody');
  var drawerTitle = document.getElementById('drawerTitle');
  var drawerTime = document.getElementById('drawerTime');
  var index = 0;
  var clockStart = null;
  var clockPaused = 0;

  // Planned start time of each slide, from data-time (seconds).
  var planned = [];
  slides.reduce(function (sum, s) { planned.push(sum); return sum + Number(s.dataset.time || 0); }, 0);
  var total = slides.reduce(function (sum, s) { return sum + Number(s.dataset.time || 0); }, 0);

  function fit() {
    var scale = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    deck.style.transform = 'scale(' + scale + ')';
  }

  function mmss(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  // Build-in order: every .pop on a slide gets its place in the sequence.
  slides.forEach(function (s) {
    Array.prototype.forEach.call(s.querySelectorAll('.pop'), function (el, n) { el.style.setProperty('--i', n); });
  });

  // Level up screens get a burst of pixels flying out from the centre.
  Array.prototype.forEach.call(deck.querySelectorAll('.burst'), function (b) {
    for (var n = 0; n < 36; n++) {
      var a = (n / 36) * Math.PI * 2, r = 260 + (n % 5) * 70;
      var px = document.createElement('i');
      px.style.setProperty('--x', Math.round(Math.cos(a) * r) + 'px');
      px.style.setProperty('--y', Math.round(Math.sin(a) * r) + 'px');
      px.style.setProperty('--c', palette[n % palette.length]);
      b.appendChild(px);
    }
  });

  // A few twinkling stars behind everything.
  var stars = document.getElementById('stars');
  for (var st = 0; st < 40; st++) {
    var star = document.createElement('i');
    star.style.left = ((st * 397) % 1600) + 'px';
    star.style.top = ((st * 233) % 900) + 'px';
    star.style.animationDelay = (st % 7) * 0.4 + 's';
    stars.appendChild(star);
  }

  function confetti(el) {
    if (calm) return;
    var box = el.getBoundingClientRect(), d = deck.getBoundingClientRect();
    var scale = d.width / 1600;
    var cx = (box.left + box.width / 2 - d.left) / scale, cy = (box.top + box.height / 2 - d.top) / scale;
    for (var n = 0; n < 40; n++) {
      var c = document.createElement('i');
      c.className = 'confetti deco';
      c.style.left = cx + 'px';
      c.style.top = cy + 'px';
      c.style.background = palette[n % palette.length];
      c.style.setProperty('--x', Math.round((Math.random() - 0.5) * 700) + 'px');
      c.style.setProperty('--y', Math.round((Math.random() - 0.7) * 500) + 'px');
      c.style.setProperty('--r', Math.round(Math.random() * 720) + 'deg');
      deck.appendChild(c);
      setTimeout(function (x) { return function () { x.remove(); }; }(c), 1500);
    }
  }

  function updateBoss(slide) {
    var fill = slide.querySelector('.hp-fill');
    if (!fill) return;
    var all = steps(slide), done = all.filter(function (el) { return el.classList.contains('shown'); }).length;
    fill.style.width = (100 - done / all.length * 100) + '%';
  }

  function updateHud(forward) {
    var max = (slides.length - 1) * 100, xp = index * 100;
    hudLevel.textContent = slides[index].dataset.hud || '';
    hud.classList.toggle('hidden', index === 0);
    xpFill.style.width = (xp / max * 100) + '%';
    xpNum.textContent = xp;
    if (forward && !calm) { xpGain.classList.remove('go'); void xpGain.offsetWidth; xpGain.classList.add('go'); }
  }

  function steps(slide) { return Array.prototype.slice.call(slide.querySelectorAll('.step')); }

  function show(i, revealAll) {
    var forward = i > index;
    index = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach(function (s, n) { s.classList.toggle('active', n === index); });
    steps(slides[index]).forEach(function (el) { el.classList.toggle('shown', !!revealAll); });
    updateHud(forward);
    updateBoss(slides[index]);
    counter.textContent = (index + 1) + ' / ' + slides.length;
    var notes = slides[index].querySelector('.notes');
    drawerBody.innerHTML = notes ? notes.innerHTML : '';
    drawerTitle.textContent = (index + 1) + '. ' + (slides[index].dataset.title || '');
    renderClock();
    if (location.hash !== '#' + (index + 1)) history.replaceState(null, '', '#' + (index + 1));
  }

  function renderClock() {
    var plan = 'plan ' + mmss(planned[index]) + ' of ' + mmss(total) + ', this slide ' + mmss(slides[index].dataset.time);
    if (clockStart === null && !clockPaused) { drawerTime.textContent = plan + '. Press T to start the clock.'; return; }
    var elapsed = clockPaused + (clockStart ? (Date.now() - clockStart) / 1000 : 0);
    var diff = elapsed - planned[index];
    drawerTime.textContent = 'clock ' + mmss(elapsed) + (clockStart ? '' : ' (paused)') + ', ' + plan + ', ' +
      (diff > 30 ? mmss(diff) + ' behind' : diff < -30 ? mmss(-diff) + ' ahead' : 'on time');
  }

  function next() {
    var hidden = steps(slides[index]).filter(function (el) { return !el.classList.contains('shown'); });
    if (hidden.length) {
      hidden[0].classList.add('shown');
      if (slides[index].classList.contains('boss')) { confetti(hidden[0]); updateBoss(slides[index]); }
      return;
    }
    if (index < slides.length - 1) show(index + 1);
  }

  function prev() {
    var shown = steps(slides[index]).filter(function (el) { return el.classList.contains('shown'); });
    if (shown.length) { shown[shown.length - 1].classList.remove('shown'); updateBoss(slides[index]); return; }
    if (index > 0) show(index - 1, true);
  }

  function toggleClock() {
    if (clockStart) { clockPaused += (Date.now() - clockStart) / 1000; clockStart = null; }
    else { clockStart = Date.now(); }
    renderClock();
  }

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === ' ' || k === 'PageDown' || k === 'Enter') { e.preventDefault(); next(); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); prev(); }
    else if (k === 'Home') show(0);
    else if (k === 'End') show(slides.length - 1);
    else if (k === 'n' || k === 'N') drawer.classList.toggle('open');
    else if (k === 't' || k === 'T') toggleClock();
    else if (k === 'f' || k === 'F') {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
    }
  });

  // Click or tap: right two thirds go forward, left third goes back.
  document.getElementById('stage').addEventListener('click', function (e) {
    if (e.clientX < window.innerWidth / 3) prev(); else next();
  });

  var touchX = null;
  document.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) { if (dx < 0) next(); else prev(); }
    touchX = null;
  }, { passive: true });

  window.addEventListener('resize', fit);
  setInterval(function () { if (clockStart) renderClock(); }, 1000);


  // ?selftest: press the real keys through the whole deck and back, and check
  // that nothing on any slide sticks out of the 1600 x 900 canvas. Used by tests.
  function selftest() {
    function press(key) { document.dispatchEvent(new KeyboardEvent('keydown', { key: key })); }
    var totalSteps = slides.reduce(function (n, s) { return n + steps(s).length; }, 0);
    var overflow = [];
    show(0);
    var fwd = 0, guard = 0;
    function check() {
      var box = slides[index].getBoundingClientRect();
      Array.prototype.forEach.call(slides[index].querySelectorAll('*'), function (el) {
        if (el.closest('.notes') || el.closest('.deco')) return;
        var r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        if (r.right > box.right + 1 || r.bottom > box.bottom + 1 || r.left < box.left - 1 || r.top < box.top - 1) {
          if (overflow.indexOf(index + 1) < 0) overflow.push(index + 1);
        }
      });
    }
    check();
    while (guard++ < 1000) {
      var before = index, shownBefore = deck.querySelectorAll('.step.shown').length;
      press('ArrowRight');
      if (index === before && deck.querySelectorAll('.step.shown').length === shownBefore) break;
      fwd++;
      if (index !== before) check();
    }
    var forwardEnd = index + 1, back = 0;
    guard = 0;
    while (guard++ < 1000) {
      var b = index, sb = deck.querySelectorAll('.step.shown').length;
      press('ArrowLeft');
      if (index === b && deck.querySelectorAll('.step.shown').length === sb) break;
      back++;
    }
    document.body.setAttribute('data-selftest', JSON.stringify({
      slides: slides.length, steps: totalSteps, forwardPresses: fwd, forwardEnd: forwardEnd,
      backPresses: back, backEnd: index + 1, overflow: overflow
    }));
  }

  fit();
  var start = parseInt(location.hash.slice(1), 10);
  show(isNaN(start) ? 0 : start - 1);
  if (location.search === '?selftest') selftest();
})();
