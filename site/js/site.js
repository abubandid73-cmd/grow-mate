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
      ring.classList.toggle('over', !!(e.target.closest && e.target.closest('a,button')));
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

  /* The flying phone. It stays on screen while the page passes: every stop (a part of the page) has a pose, and the scroll
     position says how far the phone is between two stops. In the hero and beside the install steps it belongs to a place
     in the page (.hero-phone, .slot) and moves exactly with it. */
  function flight(desk) {
    var q = function (s) { return document.querySelector(s); };
    var all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
    root.classList.add('fly-on');
    var layer = q('.fly'), pos = q('.fly-pos'), rot = q('.fly-rot'), front = q('.fly-front'), glare = q('.fly-glare i');
    var from = q('.hero-phone'), slot = q('.slot'), intro = { v: 0 };
    var H = 680, W = 340, D = 24;

    /* Thickness: thin copies of the outline behind the glass. */
    var edges = [], n = desk ? 9 : 6;
    for (var i = 0; i < n; i++) {
      var e = document.createElement('div');
      e.className = 'fly-edge';
      e.style.transform = 'translateZ(' + (-D / 2 + 0.5 + (D - 1) * i / (n - 1)) + 'px)';
      rot.insertBefore(e, front); edges.push(e);
    }
    front.style.transform = 'translateZ(' + D / 2 + 'px)';

    /* Words that appear beside the phone and fade as they leave. */
    var words = all('.st > div:first-child, #how .head, #coach .head').concat(desk ? [] : all('#features .head, #features .feat'));
    var mine = all('.st').concat(all('#how .head > *, #coach .head > *'), desk ? [] : all('#features .head > *, #features .feat'));
    mine.forEach(function (el) { el.classList.remove('rv'); });

    var stops = [], vw = 0, vh = 0;
    function mid(el) { var b = el.getBoundingClientRect(); return b.top + window.scrollY + b.height / 2 - vh / 2; }
    function measure() {
      vw = root.clientWidth; vh = window.innerHeight;
      var fit = desk ? Math.min(1.08, (vh - 150) / H) : Math.min(0.95, vh * 0.47 / H);
      var side = Math.min(vw * 0.21, 270), up = desk ? 32 : -vh * 0.125; // under the header
      var st = all('.st'), rev = q('.reveal');
      var add = function (at, scene, x, y, s, rx, ry, rz) { stops.push({ at: at, scene: scene, x: x, y: y, s: s, rx: rx, ry: ry, rz: rz }); };
      stops = [];
      var b = from.getBoundingClientRect(), k0 = desk ? 1.02 : 0.86;
      add(0, 'home', 0, b.top + window.scrollY + H * k0 / 2 - vh / 2, k0, 34, 0, 0);
      add(mid(rev) - vh * 0.42, 'talk', 0, desk ? 32 : 20, desk ? fit * 1.05 : 0.9 * Math.min(1, vh * 0.7 / H), 4, -26, desk ? 3 : 2);
      add(mid(rev) + vh * 0.38, 'stats', 0, desk ? 32 : 20, desk ? fit * 1.05 : 0.9 * Math.min(1, vh * 0.7 / H), -4, 26, desk ? -4 : -2);
      var L = desk ? 24 : 16;
      add(mid(q('#how .head')), 'hub', desk ? side : 0, up, fit, 4, -L, desk ? 3 : 0);
      st.forEach(function (el, i) {
        var left = i % 2; // words on the right, phone on the left
        add(mid(el), i === 3 ? 'ok' : 'step' + (i + 1), desk ? (left ? -side : side) : 0, up, fit, 3, left ? L : -L, desk ? (left ? -3 : 3) : 0);
      });
      add(mid(q('#coach .head')), 'chat', desk ? side : 0, up, fit, 3, -L, desk ? 3 : 0);
      if (desk) add(mid(q('#features .wrap')), 'trust', 0, 0, Math.min(fit, 330 / W), 0, 0, 0);
      else {
        add(mid(q('#features .head')), 'stats', 0, up, fit, 3, L, 0);
        all('#features .feat').forEach(function (el, i) { add(mid(el), ['trust', 'step4', 'hub'][i], 0, up, fit, 3, i % 2 ? L : -L, 0); });
      }
      var d = slot.getBoundingClientRect(), at = mid(slot);
      add(at, 'go', d.left + d.width / 2 - vw / 2, 0, d.height / H, 0, desk ? -10 : 0, 0);
    }

    var scenes = {}, cur = null;
    all('.fly .scene').forEach(function (s) { scenes[s.getAttribute('data-s')] = s; });
    function show(name) {
      if (name === cur) return;
      var old = scenes[cur], sc = scenes[name];
      cur = name;
      Object.keys(scenes).forEach(function (k) { if (scenes[k] !== old && scenes[k] !== sc) gsap.set(scenes[k], { autoAlpha: 0, overwrite: true }); });
      if (old) gsap.to(old, { autoAlpha: 0, y: -26, duration: 0.3, ease: 'power2.in', overwrite: true });
      gsap.fromTo(sc, { autoAlpha: 0, y: old ? 34 : 0 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', delay: old ? 0.12 : 0, overwrite: true });
      if (old) gsap.fromTo(sc.children, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.55, stagger: name === 'chat' || name === 'talk' ? 0.16 : 0.06, ease: 'power3.out', delay: 0.2, overwrite: true });
      var num = sc.querySelector('.count');
      if (num) {
        var o = { n: 12 };
        num.textContent = '12';
        gsap.to(o, { n: 13, duration: 0.4, delay: 0.7, ease: 'none', onUpdate: function () { num.textContent = Math.round(o.n); } });
        gsap.fromTo(num, { scale: 1 }, { scale: 1.18, duration: 0.18, delay: 1, yoyo: true, repeat: 1, ease: 'power2.out', transformOrigin: '0 100%' });
      }
    }

    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function ease(t) { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); }
    function mix(a, b, t) { return a + (b - a) * t; }

    var ss = window.scrollY, mx = 0, my = 0, tx = 0, ty = 0;
    function move(e) { if (e.pointerType === 'mouse') { tx = e.clientX / vw - 0.5; ty = e.clientY / vh - 0.5; } }
    window.addEventListener('pointermove', move, { passive: true });

    function frame(time, dt) {
      if (stops.length < 3) return;
      var y = window.scrollY, k = 1 - Math.exp(-Math.min(60, dt) / 95);
      ss = Math.abs(y - ss) < 0.2 ? y : mix(ss, y, k);
      mx = mix(mx, tx, k * 0.6); my = mix(my, ty, k * 0.6);

      var j = 0;
      while (j < stops.length - 2 && ss > stops[j + 1].at) j++;
      var a = stops[j], b = stops[j + 1], t = (ss - a.at) / Math.max(1, b.at - a.at);
      show(t < 0.5 ? a.scene : b.scene);
      t = ease(j === 0 ? t : (t - 0.14) / 0.72); // rests a little at every stop
      var X = mix(a.x, b.x, t), Y = mix(a.y, b.y, t), S = mix(a.s, b.s, t), RX = mix(a.rx, b.rx, t), RY = mix(a.ry, b.ry, t), RZ = mix(a.rz, b.rz, t);

      /* Tied to its place in the page at both ends. */
      if (j === 0) Y = mix(a.y - y, b.y, t);
      var last = stops[stops.length - 1], w = ease((ss - (last.at - vh * 0.55)) / (vh * 0.55));
      if (w > 0) { var r = slot.getBoundingClientRect(); X = mix(X, r.left + r.width / 2 - vw / 2, w); Y = mix(Y, r.top + r.height / 2 - vh / 2, w); }

      var gone = Y < -vh / 2 - H * S;
      if (gone !== (layer.style.visibility === 'hidden')) layer.style.visibility = gone ? 'hidden' : '';
      if (!gone) {
        var free = 1 - w;
        Y += Math.sin(time * 1.1) * 6 * free + (1 - intro.v) * vh * 0.35;
        pos.style.transform = 'translate3d(' + X.toFixed(2) + 'px,' + Y.toFixed(2) + 'px,0) scale(' + S.toFixed(4) + ')';
        pos.style.opacity = Math.min(1, intro.v * 1.4).toFixed(3);
        var ry = RY + mx * 14 + Math.sin(time * 0.7) * 2 * free;
        rot.style.transform = 'rotateX(' + (RX - my * 8).toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) rotateZ(' + RZ.toFixed(2) + 'deg)';
        var turn = ((ry + 180) % 360 + 360) % 360 - 180;
        glare.style.transform = 'translateX(' + (25 - turn * 3).toFixed(1) + '%) skewX(-12deg)';
      }

      words.forEach(function (el) {
        var r = el.getBoundingClientRect(), o;
        if (r.bottom < -50 || r.top > vh + 50) return;
        if (desk) o = 1 - ease((Math.abs(r.top + r.height / 2 - vh / 2) / vh - 0.2) / 0.34);
        else { var p = parseFloat(getComputedStyle(el).paddingTop) || 0, top = (r.top + p) / vh; o = Math.min(clamp((top - 0.47) / 0.12), clamp((1.02 - top) / 0.14)); }
        el.style.opacity = o.toFixed(3);
      });
    }

    measure(); show('home');
    ScrollTrigger.addEventListener('refresh', measure);
    gsap.ticker.add(frame);
    return {
      intro: intro,
      owns: function (el) { return mine.indexOf(el) >= 0; },
      stop: function () {
        gsap.ticker.remove(frame);
        ScrollTrigger.removeEventListener('refresh', measure);
        window.removeEventListener('pointermove', move);
        edges.forEach(function (e) { e.remove(); });
        words.forEach(function (el) { el.style.opacity = ''; });
        mine.forEach(function (el) { el.classList.add('rv'); });
        root.classList.remove('fly-on');
      }
    };
  }

  var mm = gsap.matchMedia();
  mm.add({
    motion: '(prefers-reduced-motion: no-preference)',
    desk: '(min-width: 960px)'
  }, function (ctx) {
    var c = ctx.conditions;
    if (!c.motion) { root.classList.remove('anim'); return; }

    /* Hero: the light switches on, the words rise, the phone lifts out of the dark. */
    var fly = flight(c.desk);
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
      .set('.hero-phone', { autoAlpha: 1 }, 0)
      .fromTo(fly.intro, { v: 0 }, { v: 1, duration: 2, ease: 'expo.out' }, 0.7)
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
    gsap.to('.floaters', { yPercent: -25, ease: 'none', scrollTrigger: heroST });
    gsap.to('.beam', { yPercent: -12, ease: 'none', scrollTrigger: heroST });

    /* Reveal: one style for the whole page. */
    ScrollTrigger.batch(gsap.utils.toArray('.rv:not(.msg)').filter(function (el) { return !fly.owns(el); }), {
      start: 'top 88%',
      once: true,
      onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.09, overwrite: true }); }
    });

    /* The giant line slides sideways as you scroll. */
    var past = { trigger: '.reveal', start: 'top bottom', end: 'bottom top', scrub: 0.5 };
    gsap.fromTo('.marq p:not(.line)', { xPercent: 12 }, { xPercent: -72, ease: 'none', scrollTrigger: past });
    gsap.fromTo('.marq .line', { xPercent: -72 }, { xPercent: 4, ease: 'none', scrollTrigger: past });
    gsap.fromTo('.word', { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: 'footer', start: 'top bottom', end: 'bottom bottom', scrub: 0.5 } });

    return fly.stop;
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
