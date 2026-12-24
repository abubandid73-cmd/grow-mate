/* Grow Mate site motion. GSAP 3.13 + ScrollTrigger.
   Mostly transform and opacity. With reduced motion, or if GSAP fails to load,
   everything is shown at once and nothing moves. */
(function () {
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Dust in the light: small motes drifting up through the beam. Positions come from the clock,
     so the picture is the same however often it is drawn. With reduced motion it is drawn once. */
  (function dust() {
    var cv = document.querySelector('.dust');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'), parts = [], W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1), on = true;
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function size() {
      var r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed = 7; parts = [];
      var n = Math.min(110, Math.round(W * H / 14000));
      for (var i = 0; i < n; i++) {
        var g = (rnd() + rnd() + rnd()) / 3; // more motes near the middle, where the light is
        parts.push({ x: W / 2 + (g - 0.5) * W * 0.9, y: rnd() * H, r: 0.4 + rnd() * 1.5, v: 6 + rnd() * 18, a: 0.25 + rnd() * 0.6, p: rnd() * 6.28, s: 0.6 + rnd() * 1.6, w: (rnd() - 0.5) * 14 });
      }
    }
    function draw(t) {
      var sec = t / 1000;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var q = parts[i];
        var y = (q.y - q.v * sec) % H; if (y < 0) y += H;
        var x = q.x + Math.sin(sec * 0.4 + q.p) * q.w;
        var near = 1 - Math.min(1, Math.abs(x - W / 2) / (W * 0.45));
        var tw = 0.55 + 0.45 * Math.sin(sec * q.s + q.p);
        ctx.globalAlpha = q.a * tw * (0.25 + 0.75 * near) * (1 - y / H * 0.6);
        ctx.fillStyle = '#d1fae5';
        ctx.beginPath(); ctx.arc(x, y, q.r, 0, 6.283); ctx.fill();
      }
    }
    size();
    window.addEventListener('resize', function () { size(); if (reduce) draw(0); });
    if (reduce) { draw(0); return; }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { on = e[0].isIntersecting; }).observe(cv);
    (function loop(t) { if (on) draw(t || 0); requestAnimationFrame(loop); })();
  })();

  /* The header stays on top; once the page moves, it gets a dark glass background so it reads over anything. */
  (function () {
    var top = document.querySelector('.top');
    if (!top) return;
    function upd() { top.classList.toggle('scrolled', window.scrollY > 8); }
    window.addEventListener('scroll', upd, { passive: true });
    upd();
  })();

  /* The navigation follows the page: the section on screen is marked in the menu, a light pill slides to it,
     and on phones its name stands in the header. The same list opens under the header there. */
  (function () {
    var nav = document.getElementById('nav'), btn = document.querySelector('.menu');
    if (!nav || !btn) return;
    var ind = nav.querySelector('.ind'), name = btn.querySelector('.m-cur');
    var links = [].slice.call(nav.querySelectorAll('a'));
    var parts = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    var cur = -2, over = null;

    function mark() {
      var a = links[cur], to = over || a; // under the pointer first, else the section on screen
      ind.style.opacity = to ? 1 : 0;
      if (to) {
        ind.style.width = to.offsetWidth + 'px';
        ind.style.transform = 'translateX(' + to.offsetLeft + 'px)';
      }
      if (a) name.textContent = a.textContent;
      btn.classList.toggle('has-cur', !!a);
    }
    function upd() {
      var line = window.innerHeight * 0.4, i = -1;
      parts.forEach(function (p, k) { if (p && p.getBoundingClientRect().top <= line) i = k; });
      if (i === cur) return;
      cur = i;
      links.forEach(function (a, k) { if (k === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
      mark();
    }
    function open(on) { nav.classList.toggle('open', on); btn.setAttribute('aria-expanded', String(on)); }

    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', function () { upd(); mark(); });
    links.forEach(function (a) { a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { over = a; mark(); } }); });
    nav.addEventListener('pointerleave', function () { over = null; mark(); });
    document.addEventListener('gm-lang', mark);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(mark);
    btn.addEventListener('click', function () { open(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) open(false); });
    document.addEventListener('click', function (e) { if (!nav.contains(e.target) && !btn.contains(e.target)) open(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { open(false); btn.focus(); } });
    upd();
  })();

  /* Languages: the white pill slides to the one under the pointer and back to the chosen one. */
  (function () {
    var box = document.querySelector('.langs');
    if (!box) return;
    var ind = box.querySelector('.ind'), all = [].slice.call(box.querySelectorAll('button')), over = null;
    function mark() {
      var to = over || box.querySelector('[aria-pressed=true]');
      if (!to) return;
      all.forEach(function (b) { b.classList.toggle('at', b === to); });
      ind.style.width = to.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + to.offsetLeft + 'px)';
    }
    all.forEach(function (b) { b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { over = b; mark(); } }); });
    box.addEventListener('pointerleave', function () { over = null; mark(); });
    document.addEventListener('gm-lang', mark);
    window.addEventListener('resize', mark);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(mark);
    box.classList.add('slide');
    mark();
  })();

  /* Cursor: the dot is exactly where the mouse is, the ring catches up with it. Touch keeps the usual behaviour,
     and the system cursor is hidden only after the mouse has really moved. */
  (function () {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var dot = document.createElement('div'), ring = document.createElement('div');
    dot.className = 'cur-dot'; ring.className = 'cur-ring';
    dot.setAttribute('aria-hidden', 'true'); ring.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ring); document.body.appendChild(dot);
    var x = 0, y = 0, rx = 0, ry = 0, last = 0, busy = false, shown = false;
    function put(el, a, b) { el.style.transform = 'translate3d(' + a + 'px,' + b + 'px,0)'; }
    function hide() { shown = false; root.classList.remove('cursor'); }
    function step(t) {
      var k = 1 - Math.exp(-Math.max(0, Math.min(50, t - last)) / 75); // the same speed on 60 and 120 Hz screens
      last = t;
      rx += (x - rx) * k; ry += (y - ry) * k;
      if (Math.abs(x - rx) + Math.abs(y - ry) < 0.1) { rx = x; ry = y; busy = false; }
      put(ring, rx, ry);
      if (busy) requestAnimationFrame(step);
    }
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') { hide(); return; }
      x = e.clientX; y = e.clientY;
      put(dot, x, y);
      if (!shown || reduce) { rx = x; ry = y; put(ring, x, y); }
      if (!shown) { shown = true; root.classList.add('cursor'); }
      if (!busy && !reduce) { busy = true; last = performance.now(); requestAnimationFrame(step); }
    }, { passive: true });
    document.addEventListener('pointerover', function (e) {
      ring.classList.toggle('over', !!(e.target.closest && e.target.closest('a,button,.story-on .st')));
    });
    document.addEventListener('pointerdown', function () { ring.classList.add('down'); });
    ['pointerup', 'pointercancel', 'dragend'].forEach(function (n) { document.addEventListener(n, function () { ring.classList.remove('down'); }); });
    root.addEventListener('mouseleave', hide);
  })();

  /* Soft light that follows the pointer on glass cards. */
  document.querySelectorAll('.glass').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove('anim'); return; }
  gsap.registerPlugin(ScrollTrigger);
  /* Measuring jumps to the top and back; with smooth scrolling on, that jump is late and the pinned story lands on its heading. */
  ScrollTrigger.addEventListener('refreshInit', function () {
    root.style.scrollBehavior = 'auto';
    void getComputedStyle(root).scrollBehavior; void root.offsetHeight; // apply it now: the jump comes in the same moment
  });
  ScrollTrigger.addEventListener('refresh', function () { root.style.scrollBehavior = ''; });

  var mm = gsap.matchMedia();
  mm.add({
    motion: '(prefers-reduced-motion: no-preference)',
    desk: '(min-width: 960px)'
  }, function (ctx) {
    var c = ctx.conditions;
    if (!c.motion) { root.classList.remove('anim'); return; }

    /* Hero: the light switches on, the words rise, the phone lifts out of the dark. */
    var phone = document.querySelector('.hero .phone');
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.fromTo('.beam', { opacity: 0, scaleY: 0.55 }, { opacity: 1, scaleY: 1, duration: 2.2, ease: 'power2.out' }, 0)
      .fromTo('.beam-core', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 1.6 }, 0)
      .fromTo('.dust', { opacity: 0 }, { opacity: 1, duration: 2 }, 0.4)
      .fromTo('.hero .tag', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.9 }, 0.35)
      .fromTo('.hero h1', { autoAlpha: 0, y: 36, scale: 0.98 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.3 }, 0.45)
      .fromTo('.hero .lead', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1 }, 0.7)
      .fromTo('.hero .hp', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.9 }, 0.85)
      .fromTo('.hero .cta', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.9 }, 0.95)
      .fromTo('.hero .cta-note', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9 }, 1.1)
      .fromTo('.fl', { opacity: 0, y: 30 }, { opacity: function (i, el) { return el.classList.contains('d3') ? 0.55 : el.classList.contains('d2') ? 0.75 : 1; }, y: 0, duration: 1.6, stagger: 0.08 }, 0.6)
      .fromTo('.hero-phone', { autoAlpha: 0, y: 140 }, { autoAlpha: 1, y: 0, duration: 1.8, ease: 'expo.out' }, 0.9)
      .fromTo('.hero .ap-in', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.09 }, 1.3)
      .fromTo('.hero .sheen', { backgroundPosition: '120% 0' }, { backgroundPosition: '-30% 0', duration: 1.8, ease: 'power2.inOut' }, 1.6)
      .fromTo('.hero .ping', { autoAlpha: 0, y: 20, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: 'back.out(1.5)', stagger: 0.35 }, 2.0);

    /* The light breathes a little. */
    gsap.to('.beam', { opacity: 0.78, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2.4 });

    /* Floating marks: each drifts slowly; nearer ones follow the pointer more. */
    var fls = gsap.utils.toArray('.fl');
    fls.forEach(function (el, i) {
      var d = +el.getAttribute('data-d');
      gsap.to(el, { y: '+=' + (10 + i % 3 * 5), rotation: i % 2 ? 4 : -4, duration: 3 + i % 4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2.4 + i * 0.2 });
    });
    if (c.desk) {
      var movers = fls.map(function (el) {
        var d = 4 - +el.getAttribute('data-d');
        return { x: gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3.out' }), k: d * 9 };
      });
      var hero = document.querySelector('.hero');
      hero.addEventListener('pointermove', function (e) {
        var nx = e.clientX / innerWidth - 0.5;
        movers.forEach(function (m) { m.x(nx * m.k * 2); });
      });
    }

    /* Scrolling down: the phone stands up to face you, marks fly past at their own depth. */
    var heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 };
    gsap.fromTo(phone, { rotateX: 22 }, { rotateX: 0, ease: 'none', scrollTrigger: { trigger: '.hero-phone', start: 'top 95%', end: 'top 25%', scrub: 0.6 } });
    gsap.to('.floaters', { yPercent: -25, ease: 'none', scrollTrigger: heroST });
    gsap.to('.beam', { yPercent: -12, ease: 'none', scrollTrigger: heroST });

    /* Reveal: one style for the whole page. */
    var story = c.desk;
    if (story) gsap.utils.toArray('.st').forEach(function (s) { s.classList.remove('rv'); });
    ScrollTrigger.batch(gsap.utils.toArray('.rv:not(.msg)'), {
      start: 'top 88%',
      once: true,
      onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.09, overwrite: true }); }
    });

    /* Coach chat: messages arrive one after another. */
    gsap.timeline({ scrollTrigger: { trigger: '.chat', start: 'top 75%', once: true } })
      .to('.msg', { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.55 })
      .fromTo('.msg.ai li', { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.4, stagger: 0.15 }, 0.8);

    /* The giant line slides sideways as you scroll. */
    gsap.fromTo('.marq p', { xPercent: 8 }, { xPercent: -38, ease: 'none', scrollTrigger: { trigger: '.marq', start: 'top bottom', end: 'bottom top', scrub: 0.5 } });
    gsap.fromTo('.word', { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: 'footer', start: 'top bottom', end: 'bottom bottom', scrub: 0.5 } });

    function countUp(el) {
      var o = { n: 12 };
      el.textContent = '12';
      return gsap.timeline()
        .to(o, { n: 13, duration: 0.5, ease: 'none', onUpdate: function () { el.textContent = Math.round(o.n); } }, 0.35)
        .fromTo(el, { scale: 1 }, { scale: 1.18, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out', transformOrigin: '0 100%' }, 0.75);
    }

    if (!story) {
      gsap.utils.toArray('.st .scene').forEach(function (sc) {
        var cnt = sc.querySelector('.count');
        ScrollTrigger.create({ trigger: sc, start: 'top 80%', once: true, onEnter: function () {
          gsap.fromTo(sc.children, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out', delay: 0.2 });
          if (cnt) countUp(cnt).delay(0.5);
        } });
      });
      return;
    }

    /* Desktop story: the phone stays in view, its screen follows the step being read. */
    root.classList.add('story-on');
    ScrollTrigger.refresh();
    var steps = gsap.utils.toArray('.st');
    var scenes = gsap.utils.toArray('.stage .scene');
    gsap.set(scenes, { autoAlpha: 0 });
    var cur = -1;

    function show(i) {
      if (i === cur) return;
      var prev = cur, down = prev < i;
      cur = i;
      steps.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
      if (prev >= 0) gsap.to(scenes[prev], { autoAlpha: 0, y: down ? -36 : 36, scale: 0.97, duration: 0.4, ease: 'power2.in', overwrite: true });
      var sc = scenes[i];
      gsap.fromTo(sc, { autoAlpha: 0, y: down ? 44 : -44, scale: 0.97 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.7, ease: 'power3.out', delay: prev >= 0 ? 0.15 : 0, overwrite: true });
      gsap.fromTo(sc.children, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.07, ease: 'power3.out', delay: 0.25, overwrite: true });
      var cnt = sc.querySelector('.count');
      if (cnt) countUp(cnt).delay(0.3);
      var tick = sc.querySelector('.tick');
      if (tick) gsap.fromTo(tick, { scale: 0 }, { scale: 1, duration: 0.5, ease: 'back.out(2.2)', delay: 0.45 });
    }

    /* The whole story stays on screen while you scroll through the four steps. */
    var n = steps.length;
    var pin = ScrollTrigger.create({
      trigger: '.story', start: 'center center', end: '+=' + (n * 70) + '%', pin: true, scrub: true, anticipatePin: 1,
      onUpdate: function (self) {
        var x = Math.min(n - 0.0001, self.progress * n);
        var i = Math.floor(x);
        show(i);
        steps.forEach(function (s, k) { s.style.setProperty('--p', k < i ? 1 : k === i ? (x - i).toFixed(3) : 0); });
      }
    });
    show(0);
    gsap.fromTo('.stage .phone', { rotateY: -8, transformPerspective: 1400 }, { rotateY: 8, ease: 'none', scrollTrigger: { trigger: '.story', start: 'center center', end: '+=' + (n * 70) + '%', scrub: 0.6 } });

    /* A click on a step takes you to it. */
    steps.forEach(function (s, i) {
      s.setAttribute('tabindex', '0');
      function go() { if (!root.classList.contains('story-on')) return; window.scrollTo({ top: pin.start + (pin.end - pin.start) * (i + 0.5) / n, behavior: 'smooth' }); }
      s.addEventListener('click', go);
      s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });

    return function () {
      root.classList.remove('story-on');
      steps.forEach(function (s) { s.classList.remove('is-on'); s.classList.add('rv'); s.removeAttribute('tabindex'); s.style.removeProperty('--p'); });
    };
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
