/*!
 * obsidian-kit.js · Ezyron (v1, 2026-12-08)
 * Versiones sin React, sin GSAP y sin dependencias de 6 componentes de ObsidianUI,
 * montadas sobre el bucle único de motion-kit.js (cargar motion-kit.js ANTES que este archivo).
 *
 * Basado en ObsidianUI (MIT) – https://github.com/Atharvsinh-codez/ObsidianUI
 * Copyright (c) 2026 ObsidianUI. Aviso completo en ../vendor/obsidianui/LICENSE.
 * Reescrito en JS plano por Ezyron: mismos tiempos y curvas, sin Draggable/quickTo de GSAP.
 *
 * Uso: <script src="motion-kit.js"></script><script src="obsidian-kit.js"></script>
 *      <script>MK.auto(); OK.auto();</script>
 * Documentación: references/obsidianui.md
 */
(function (w, d) {
  'use strict';
  var MK = w.MK;
  if (!MK) { console.error('obsidian-kit: carga motion-kit.js antes'); return; }
  var clamp = MK.clamp, reduced = MK.reduced, snap = MK.snap;
  var fineHover = w.matchMedia && w.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function $$(sel, root) { return Array.prototype.slice.call((root || d).querySelectorAll(sel)); }
  function num(el, attr, def) { var v = parseFloat(el.getAttribute(attr)); return isNaN(v) ? def : v; }
  function wrap(min, max, v) { var r = max - min; return r ? ((((v - min) % r) + r) % r) + min : min; }

  /* ---------- 1. Flip text: letras que giran como un cubo, en ola ---------- */
  // <h2 data-flip-text data-duration="2.2" data-delay="0" data-loop="true" data-together="false">Texto</h2>
  function flipText(el, o) {
    o = o || {};
    var dur = o.duration || 2.2, delay = o.delay || 0, loop = o.loop !== false, together = !!o.together;
    var text = el.textContent.trim(), total = text.length, idx = 0;
    el.setAttribute('aria-label', text); el.textContent = ''; el.classList.add('ok-flip');
    text.split(' ').forEach(function (word, wi, words) {
      var ws = d.createElement('span'); ws.className = 'ok-flip__word'; ws.setAttribute('aria-hidden', 'true');
      word.split('').forEach(function (ch) {
        var c = d.createElement('span'); c.className = 'ok-flip__char'; c.textContent = ch; c.setAttribute('data-char', ch);
        var del = together ? delay : Math.sin((idx / total) * Math.PI / 2) * dur * .25 + delay;
        c.style.setProperty('--flip-duration', dur + 's'); c.style.setProperty('--flip-delay', del.toFixed(3) + 's');
        c.style.setProperty('--flip-iteration', loop ? 'infinite' : '1');
        ws.appendChild(c); idx++;
      });
      if (wi < words.length - 1) { ws.appendChild(d.createTextNode(' ')); idx++; }
      el.appendChild(ws);
    });
  }

  /* ---------- 2. Text reel: columna de palabras infinita que acelera con el scroll ---------- */
  // <div class="ok-reel" data-text-reel><p class="ok-reel__prefix">Hacemos</p>
  //   <div class="ok-reel__viewport"><div class="ok-reel__track"><div class="ok-reel__copy"><div>Webs</div><div>Sistemas</div>…</div></div></div></div>
  function textReel(root, o) {
    o = o || {};
    var base = o.speed || .6, maxBoost = o.maxBoost || 12;
    var vp = root.querySelector('.ok-reel__viewport'), track = root.querySelector('.ok-reel__track'), copy = root.querySelector('.ok-reel__copy');
    if (!vp || !track || !copy || reduced) return;
    var y = 0, v = base, target = base, dir = 1, dist = 0, lastY = w.scrollY, timer = 0;
    function measure() {
      dist = copy.offsetHeight; if (!dist) return;
      var need = Math.max(2, Math.ceil(vp.offsetHeight / dist) + 2);
      while (track.children.length < need) { var c = copy.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); }
      y = wrap(-dist, 0, y);
    }
    function push(delta) {
      if (!delta) return;
      dir = delta > 0 ? -1 : 1;
      target = dir * Math.min(maxBoost, base + Math.pow(Math.abs(delta), 1.2) * .08);
      clearTimeout(timer); timer = setTimeout(function () { target = dir * base; }, 120);
    }
    w.addEventListener('wheel', function (e) { push(e.deltaY); }, { passive: true });
    w.addEventListener('scroll', function () { push(w.scrollY - lastY); lastY = w.scrollY; }, { passive: true });
    if (w.ResizeObserver) new ResizeObserver(measure).observe(vp); else w.addEventListener('resize', measure);
    measure();
    MK.whileVisible(root, function (dt) {
      if (!dist) return;
      var f = dt * 60; v += (target - v) * .14; y = wrap(-dist, 0, y + v * f);
      track.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,0)';
    });
  }

  /* ---------- 3. Lista con miniatura que sigue al cursor (Hover Image) ---------- */
  // <div class="ok-hover-list" data-hover-list>
  //   <a class="ok-hover-list__row" href="#"><h3>Proyecto</h3><p>Etiqueta</p></a> …
  //   <div class="ok-hover-list__thumb"><img src="a.webp" alt=""><img src="b.webp" alt=""> …</div></div>
  function hoverList(root, o) {
    o = o || {};
    var rows = $$('.ok-hover-list__row', root), thumb = root.querySelector('.ok-hover-list__thumb');
    if (!thumb || !rows.length || !fineHover) return;
    var imgs = $$('img', thumb), contained = o.contained || root.hasAttribute('data-contained');
    var tx = 0, ty = 0, x = 0, y = 0, s = 0, ts = 0, shift = 0, tshift = 0, first = true, k = 1 - Math.pow(.001, 1 / 24); // ~0,4 s, power3.out
    if (contained) { root.style.position = 'relative'; thumb.style.position = 'absolute'; }
    root.addEventListener('mousemove', function (e) {
      var px = e.clientX, py = e.clientY;
      if (contained) {
        var r = root.getBoundingClientRect(), hw = thumb.offsetWidth / 2, hh = thumb.offsetHeight / 2;
        px = clamp(e.clientX - r.left, hw + 16, r.width - hw - 16); py = clamp(e.clientY - r.top, hh + 16, r.height - hh - 16);
      }
      tx = px; ty = py; if (first) { x = tx; y = ty; first = false; }
    });
    root.addEventListener('mouseleave', function () { ts = 0; });
    // Al hacer scroll el cursor puede quedar fuera sin mouseleave: comprobar con la última posición
    var mx = -1, my = -1;
    d.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    w.addEventListener('scroll', function () {
      var r = root.getBoundingClientRect();
      if (mx < r.left || mx > r.right || my < r.top || my > r.bottom) { ts = 0; if (r.bottom < 0 || r.top > w.innerHeight) { s = 0; thumb.style.transform = 'scale(0)'; } }
    }, { passive: true });
    rows.forEach(function (row, i) {
      row.addEventListener('mouseenter', function () { ts = 1; tshift = -100 * i; });
      row.addEventListener('focus', function () { tshift = -100 * i; });
    });
    MK.whileVisible(root, function () {
      var a = snap ? 1 : k;
      x += (tx - x) * a; y += (ty - y) * a; s += (ts - s) * (snap ? 1 : (ts ? k : .2)); shift += (tshift - shift) * a;
      thumb.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + s.toFixed(3) + ')';
      imgs.forEach(function (im) { im.style.transform = 'translate3d(0,' + shift.toFixed(2) + '%,0)'; });
    });
  }

  /* ---------- 4. Cinta arrastrable con inercia (Draggable Marquee) ---------- */
  // <div class="ok-drag-marquee" data-drag-marquee data-speed="1" tabindex="0" role="region" aria-label="Galería. Arrastra o usa las flechas.">
  //   <div class="ok-drag-marquee__track"><figure>…</figure> …</div></div>
  function dragMarquee(root, o) {
    o = o || {};
    var track = root.querySelector('.ok-drag-marquee__track'); if (!track || reduced) return;
    var speed = o.speed != null ? o.speed : num(root, 'data-speed', 1), friction = o.friction || .975, mult = o.throwMultiplier || 2.8, maxV = o.maxThrow || 60;
    var pauseHover = o.pauseOnHover || root.hasAttribute('data-pause-hover');
    var originals = Array.prototype.slice.call(track.children), setW = 0, x = 0, vel = 0, dragging = false, over = false, lastX = 0, lastT = 0, moved = 0;
    for (var r = 0; r < 2; r++) originals.forEach(function (n) { var c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.setAttribute('data-copy', ''); track.appendChild(c); });
    function measure() {
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      var prev = setW ? (x / -setW) : 0;
      setW = originals.reduce(function (s, n) { return s + n.getBoundingClientRect().width; }, 0) + gap * originals.length;
      x = -setW * wrap(0, 1, prev);
    }
    function lim() { x = wrap(-setW, 0, x); }
    root.addEventListener('pointerdown', function (e) {
      dragging = true; vel = 0; moved = 0; lastX = e.clientX; lastT = performance.now(); root.setPointerCapture(e.pointerId); root.classList.add('is-dragging');
    });
    root.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var now = performance.now(), dx = e.clientX - lastX, dt = now - lastT;
      x += dx; moved += Math.abs(dx); lim();
      if (dt > 0) vel = clamp((dx / dt) * 36.67 * mult, -maxV, maxV);
      lastX = e.clientX; lastT = now;
    });
    function up() { dragging = false; root.classList.remove('is-dragging'); }
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    root.addEventListener('click', function (e) { if (moved > 5) { e.preventDefault(); e.stopPropagation(); } }, true);
    root.addEventListener('dragstart', function (e) { e.preventDefault(); });
    root.addEventListener('mouseenter', function () { over = true; }); root.addEventListener('mouseleave', function () { over = false; });
    root.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); vel = 0; x += (e.key === 'ArrowLeft' ? 1 : -1) * root.clientWidth * .35; lim();
    });
    if (w.ResizeObserver) new ResizeObserver(measure).observe(track); else w.addEventListener('resize', measure);
    $$('img', track).forEach(function (im) { if (!im.complete) im.addEventListener('load', measure); });
    measure();
    MK.whileVisible(root, function (dt) {
      if (!setW) return;
      var f = dt * 60;
      if (!dragging) {
        if (!(pauseHover && over)) x -= speed * f;
        x += vel * f; vel *= Math.pow(friction, f); if (Math.abs(vel) < .01) vel = 0;
      }
      lim(); track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
    });
  }

  /* ---------- 5. Carrusel infinito con parallax dentro de cada marco (Parallax Slider) ---------- */
  // <section class="ok-pslider" data-parallax-slider data-orientation="portrait|landscape" aria-label="Galería" tabindex="0">
  //   <div class="ok-pslider__viewport"><div class="ok-pslider__track">
  //     <figure class="ok-pslider__slide"><div class="ok-pslider__frame"><img src="…" alt="…" data-focus="50% 70%"></div><figcaption>Título</figcaption></figure> …
  //   </div></div></section>
  function parallaxSlider(root, o) {
    o = o || {};
    var vp = root.querySelector('.ok-pslider__viewport'), track = root.querySelector('.ok-pslider__track'); if (!vp || !track) return;
    var land = (o.orientation || root.getAttribute('data-orientation')) === 'landscape';
    var par = o.parallax != null ? o.parallax : num(root, 'data-parallax', .2), zoom = Math.max(1, o.zoom || num(root, 'data-zoom', land ? 1.3 : 1));
    var wheelOn = o.scrollOnWheel !== false && !root.hasAttribute('data-no-wheel');
    var orig = Array.prototype.slice.call(track.children), n = orig.length; if (!n) return;
    // 2 copias delante + la legible + copias detrás, para envolver sin saltos
    var lead = 2, copies = 6;
    for (var c = 0; c < copies - 1; c++) orig.forEach(function (s) { var k = s.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.setAttribute('inert', ''); if (c < lead) track.insertBefore(k, orig[0]); else track.appendChild(k); });
    var slides = Array.prototype.slice.call(track.children), imgs = slides.map(function (s) { return s.querySelector('img'); }), room = imgs.map(function () { return { l: 0, r: 0 }; });
    var st = { cur: 0, tgt: 0, W: 0, sw: 0, sh: 0, pitch: 0, seq: 0, ptr: null, px: 0, dist: 0, last: 0 };
    function focus(im) { var p = (im.getAttribute('data-focus') || '').trim().split(/\s+/).map(function (v) { return parseFloat(v) / 100; }); var fx = isNaN(p[0]) ? .5 : clamp(p[0]), fy = isNaN(p[1]) ? fx : clamp(p[1]); return [fx, fy]; }
    function fit(i) {
      var im = imgs[i]; if (!im || !im.naturalWidth || !st.sw) return;
      var ratio = im.naturalWidth / im.naturalHeight, iw = Math.max(st.sw, st.sh * ratio) * zoom, ih = Math.max(st.sh, st.sw / ratio) * zoom, f = focus(im);
      im.style.width = iw + 'px'; im.style.height = ih + 'px'; im.style.left = (st.sw - iw) * f[0] + 'px'; im.style.top = (st.sh - ih) * f[1] + 'px';
      room[i] = { l: (iw - st.sw) * f[0], r: (iw - st.sw) * (1 - f[0]) };
    }
    function measure() {
      var r0 = slides[0].getBoundingClientRect(), r1 = slides[1].getBoundingClientRect(), fr = slides[0].querySelector('.ok-pslider__frame').getBoundingClientRect();
      var start = st.seq ? (st.cur / st.seq) : 0;
      st.W = vp.clientWidth; st.sw = fr.width; st.sh = fr.height; st.pitch = r1.left - r0.left; st.seq = st.pitch * n;
      st.cur = st.tgt = start ? start * st.seq : -st.seq * lead;
      imgs.forEach(function (im, i) { if (im.complete) fit(i); else im.addEventListener('load', function () { fit(i); }, { once: true }); });
    }
    function wrapPos() {
      if (!st.seq) return;
      while (st.cur > -st.seq) { st.cur -= st.seq; st.tgt -= st.seq; }
      while (st.cur < -st.seq * 4) { st.cur += st.seq; st.tgt += st.seq; }
    }
    function moving(on) { root.dataset.moving = on ? 'true' : 'false'; }
    root.addEventListener('pointerdown', function (e) { st.ptr = e.pointerId; st.px = e.clientX; st.dist = 0; root.setPointerCapture(e.pointerId); moving(true); });
    root.addEventListener('pointermove', function (e) {
      if (st.ptr !== e.pointerId) return;
      var dx = e.clientX - st.px; st.px = e.clientX; st.dist += Math.abs(dx);
      st.tgt += dx * (e.pointerType === 'touch' ? 1.5 : 2); st.last = performance.now();
    });
    function rel(e) { if (st.ptr === e.pointerId) st.ptr = null; }
    root.addEventListener('pointerup', rel); root.addEventListener('pointercancel', rel);
    root.addEventListener('click', function (e) { if (st.dist > 5) { e.preventDefault(); e.stopPropagation(); } }, true);
    root.addEventListener('dragstart', function (e) { e.preventDefault(); });
    if (wheelOn) root.addEventListener('wheel', function (e) {
      var dlt = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (!dlt) return;
      e.preventDefault(); st.tgt -= clamp(dlt * 1.75, -150, 150); st.last = performance.now(); moving(true);
    }, { passive: false });
    root.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); st.tgt += (e.key === 'ArrowLeft' ? 1 : -1) * st.pitch; st.last = performance.now(); moving(true);
    });
    if (w.ResizeObserver) new ResizeObserver(measure).observe(vp); else w.addEventListener('resize', measure);
    measure();
    MK.whileVisible(root, function () {
      var a = (reduced || snap) ? 1 : .05, delta = (st.tgt - st.cur) * a;
      st.cur = Math.abs(st.tgt - st.cur - delta) < .05 ? st.tgt : st.cur + delta; wrapPos();
      if (st.ptr === null && st.cur === st.tgt && performance.now() - st.last > 200) moving(false);
      track.style.transform = 'translate3d(' + st.cur.toFixed(2) + 'px,0,0)';
      for (var i = 0; i < imgs.length; i++) {
        var dd = st.cur + i * st.pitch + st.sw / 2 - st.W / 2; if (Math.abs(dd) > st.W / 2 + st.sw + 500) continue;
        var drift = reduced ? 0 : dd * -par, sh = Math.max(-room[i].r, Math.min(room[i].l, drift));
        if (imgs[i]) imgs[i].style.transform = 'translate3d(' + sh.toFixed(2) + 'px,0,0)';
      }
    });
  }

  /* ---------- auto ---------- */
  function auto(root) {
    $$('[data-flip-text]', root).forEach(function (el) {
      flipText(el, { duration: num(el, 'data-duration', 2.2), delay: num(el, 'data-delay', 0), loop: el.getAttribute('data-loop') !== 'false', together: el.getAttribute('data-together') === 'true' });
    });
    $$('[data-text-reel]', root).forEach(function (el) { textReel(el, { speed: num(el, 'data-speed', .6) }); });
    $$('[data-hover-list]', root).forEach(function (el) { hoverList(el); });
    $$('[data-drag-marquee]', root).forEach(function (el) { dragMarquee(el); });
    $$('[data-parallax-slider]', root).forEach(function (el) { parallaxSlider(el); });
  }

  w.OK = { auto: auto, flipText: flipText, textReel: textReel, hoverList: hoverList, dragMarquee: dragMarquee, parallaxSlider: parallaxSlider };
})(window, document);
