/*!
 * motion-kit.js · Ezyron (v1, 2026-11-25)
 * Kit de movimiento sin dependencias para las webs de Ezyron.
 * Uso: cargar este archivo con una etiqueta script y después llamar a MK.auto() o a las funciones sueltas.
 * Todo comparte UN bucle rAF, se pausa fuera de pantalla y respeta prefers-reduced-motion.
 * Con ?snap en la URL se desactiva el lerp (capturas automáticas sin estados retrasados).
 * Licencia: código propio de Ezyron. Las técnicas están documentadas en references/kit-motion.md.
 */
(function (w, d) {
  'use strict';
  var reduced = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var snap = /[?&]snap\b/.test(w.location.search);
  var touch = w.matchMedia && w.matchMedia('(hover: none)').matches;
  var clamp = function (v, a, b) { return Math.min(Math.max(v, a === undefined ? 0 : a), b === undefined ? 1 : b); };
  var lerp = function (a, b, t) { return a + (b - a) * (snap ? 1 : t); };
  var smooth = function (a, b, v) { var t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  var ease = { out: function (t) { return 1 - Math.pow(1 - t, 3); }, expo: function (t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }, inOut: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; } };

  /* ---------- Un solo bucle rAF ---------- */
  var tasks = new Set(), running = false, last = 0;
  function frame(now) {
    var dt = Math.min((now - last) / 1000, .05); last = now;
    tasks.forEach(function (fn) { try { fn(dt, now / 1000); } catch (e) { console.error(e); tasks.delete(fn); } });
    if (tasks.size) w.requestAnimationFrame(frame); else running = false;
  }
  function loop(fn) { tasks.add(fn); if (!running) { running = true; last = performance.now(); w.requestAnimationFrame(frame); } return function () { tasks.delete(fn); }; }

  /* Ejecuta fn solo mientras el elemento está cerca de la pantalla */
  function whileVisible(el, fn, margin) {
    var stop = null;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && !stop) stop = loop(fn); else if (!e.isIntersecting && stop) { stop(); stop = null; } });
    }, { rootMargin: margin || '20% 0px' });
    io.observe(el); return function () { io.disconnect(); if (stop) stop(); };
  }

  /* ---------- Progreso de una sección sticky (0 → 1) ---------- */
  function progress(section) {
    var r = section.getBoundingClientRect(), h = r.height - w.innerHeight;
    return h <= 0 ? clamp(-r.top / w.innerHeight) : clamp(-r.top / h);
  }
  /* Engancha un callback suavizado: cb(p, pRaw). Se suaviza con lerp k (0.08-0.12). */
  function scrub(section, cb, k) {
    var sp = progress(section);
    return whileVisible(section, function () { var p = progress(section); sp = lerp(sp, p, k || .1); if (Math.abs(sp - p) < 1e-4) sp = p; cb(sp, p); }, '50% 0px');
  }

  /* ---------- Revelados al entrar (una vez) ---------- */
  function reveal(sel, opts) {
    opts = opts || {};
    var els = typeof sel === 'string' ? d.querySelectorAll(sel) : sel;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: opts.threshold || .25, rootMargin: opts.margin || '0px 0px -8% 0px' });
    Array.prototype.forEach.call(els, function (el) { if (reduced) el.classList.add('is-in'); else io.observe(el); });
  }

  /* ---------- Texto partido (palabras o letras) con blur, escalonado ---------- */
  function split(el, opts) {
    opts = opts || {};
    if (el.dataset.mkSplit) return el;
    var by = opts.by || el.dataset.split || 'word', stagger = +(opts.stagger || el.dataset.stagger || (by === 'char' ? 22 : 70));
    var text = el.textContent; el.setAttribute('aria-label', text.trim()); el.dataset.mkSplit = by;
    var i = 0, html = '';
    // Respeta <br> y <em>: recorre nodos de texto y elementos de una línea
    var walk = function (node) {
      var out = '';
      node.childNodes.forEach(function (n) {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach(function (word) {
            if (!word) return;
            if (/^\s+$/.test(word)) { out += ' '; return; }
            if (by === 'char') {
              out += '<span class="mk-w" aria-hidden="true">' + Array.from(word).map(function (c) { return '<span class="mk-c" style="--i:' + (i++) + ';--d:' + stagger + 'ms">' + c + '</span>'; }).join('') + '</span>';
            } else out += '<span class="mk-w" aria-hidden="true"><span class="mk-c" style="--i:' + (i++) + ';--d:' + stagger + 'ms">' + word + '</span></span>';
          });
        } else if (n.nodeName === 'BR') out += '<br>';
        else { var c = n.cloneNode(false); c.innerHTML = walk(n); c.setAttribute('aria-hidden', 'true'); out += c.outerHTML; }
      });
      return out;
    };
    html = walk(el); el.innerHTML = html; el.classList.add('mk-split');
    return el;
  }

  /* ---------- Texto que se descifra ---------- */
  function scramble(el, opts) {
    opts = opts || {};
    var final = el.dataset.text || el.textContent, glyphs = opts.glyphs || '*#%&/<>_=+', dur = opts.duration || 1200;
    el.dataset.text = final; el.setAttribute('aria-label', final);
    if (reduced) { el.textContent = final; return; }
    var t0 = performance.now(), lastT = 0;
    var stop = loop(function () {
      var t = performance.now() - t0; if (t - lastT < 30) return; lastT = t;
      var fixed = Math.floor(clamp(t / dur) * final.length);
      el.textContent = Array.from(final).map(function (c, i) { return i < fixed || c === ' ' ? c : glyphs[(Math.random() * glyphs.length) | 0]; }).join('');
      if (fixed >= final.length) { el.textContent = final; stop(); }
    });
  }

  /* ---------- Cifras que cuentan una vez (tabular-nums) ---------- */
  function counter(el, opts) {
    opts = opts || {};
    var to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), dur = opts.duration || 1600;
    var fmt = new Intl.NumberFormat(d.documentElement.lang || 'es', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    el.style.fontVariantNumeric = 'tabular-nums';
    var go = function () {
      if (reduced || snap) { el.textContent = fmt.format(to); return; }
      var t0 = performance.now();
      var stop = loop(function () { var t = clamp((performance.now() - t0) / dur); el.textContent = fmt.format(to * ease.expo(t)); if (t >= 1) stop(); });
    };
    el.textContent = fmt.format(0);
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); go(); } }, { threshold: .4 }); io.observe(el);
  }

  /* ---------- Botón magnético ---------- */
  function magnetic(el, strength) {
    if (touch || reduced) return;
    strength = strength || .35; var x = 0, y = 0, tx = 0, ty = 0, stop = null;
    var tick = function () { x = lerp(x, tx, .15); y = lerp(y, ty, .15); el.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)'; if (!tx && !ty && Math.abs(x) + Math.abs(y) < .1) { el.style.transform = ''; stop(); stop = null; } };
    el.addEventListener('pointermove', function (e) { var r = el.getBoundingClientRect(); tx = (e.clientX - r.left - r.width / 2) * strength; ty = (e.clientY - r.top - r.height / 2) * strength; if (!stop) stop = loop(tick); });
    el.addEventListener('pointerleave', function () { tx = ty = 0; if (!stop) stop = loop(tick); });
  }

  /* ---------- Cursor propio con etiqueta (data-cursor="Ver") ---------- */
  function cursor() {
    if (touch || reduced) return;
    var c = d.createElement('div'); c.className = 'mk-cursor'; c.innerHTML = '<span></span>'; d.body.appendChild(c);
    var label = c.firstChild, x = -100, y = -100, tx = -100, ty = -100;
    w.addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; }, { passive: true });
    d.addEventListener('pointerover', function (e) { var t = e.target.closest('[data-cursor]'); c.classList.toggle('has-label', !!t); label.textContent = t ? t.dataset.cursor : ''; c.classList.toggle('is-link', !t && !!e.target.closest('a,button')); });
    loop(function () { x = lerp(x, tx, .2); y = lerp(y, ty, .2); c.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; });
  }

  /* ---------- Cinta infinita medida en px/s (no en duración fija) ---------- */
  function marquee(el, pxPerSec) {
    var track = el.firstElementChild; if (!track) return;
    var speed = +(el.dataset.speed || pxPerSec || 60), x = 0, boost = 0, lastY = w.scrollY;
    track.innerHTML += track.innerHTML; // duplicado para el bucle sin costura
    track.querySelectorAll('*').forEach(function (n, i) { if (i >= track.children.length / 2) n.setAttribute('aria-hidden', 'true'); });
    if (reduced) return;
    whileVisible(el, function (dt) {
      var vy = w.scrollY - lastY; lastY = w.scrollY; boost = lerp(boost, Math.abs(vy) * 4, .1);
      x -= (speed + boost) * dt; var half = track.scrollWidth / 2; if (-x >= half) x += half;
      track.style.transform = 'translate3d(' + x + 'px,0,0)';
    });
  }

  /* ---------- Parallax por data-speed (-1…1) ---------- */
  function parallax(sel) {
    if (reduced) return;
    Array.prototype.forEach.call(d.querySelectorAll(sel || '[data-speed]'), function (el) {
      var s = +el.dataset.speed, cur = 0;
      whileVisible(el, function () { var r = el.getBoundingClientRect(); var c = (r.top + r.height / 2 - w.innerHeight / 2); cur = lerp(cur, -c * s, .12); el.style.transform = 'translate3d(0,' + cur.toFixed(1) + 'px,0)'; });
    });
  }

  /* ---------- Inclinación hacia el cursor (máx. 6°) ---------- */
  function tilt(el, max) {
    if (touch || reduced) return; max = max || 6; var rx = 0, ry = 0, tx = 0, ty = 0;
    el.addEventListener('pointermove', function (e) { var r = el.getBoundingClientRect(); ty = ((e.clientX - r.left) / r.width - .5) * 2 * max; tx = -((e.clientY - r.top) / r.height - .5) * 2 * max; });
    el.addEventListener('pointerleave', function () { tx = ty = 0; });
    whileVisible(el, function () { rx = lerp(rx, tx, .08); ry = lerp(ry, ty, .08); el.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)'; });
  }

  /* ---------- Vídeo en bucle que funde antes de acabar (no se nota el corte) ---------- */
  function fadingLoop(video, fade) {
    fade = fade || .55; video.muted = true; video.playsInline = true; video.loop = false;
    var p = video.play(); if (p && p.catch) p.catch(function () {});
    video.addEventListener('ended', function () { video.currentTime = 0; video.play().catch(function () {}); });
    whileVisible(video, function () {
      var t = video.currentTime, dur = video.duration || 0; if (!dur) return;
      var o = t < fade ? t / fade : (dur - t < fade ? (dur - t) / fade : 1);
      video.style.opacity = reduced ? 1 : clamp(o).toFixed(3);
    });
  }

  /* ---------- Scrub de fotogramas en canvas (lo preferido para vídeo + scroll) ----------
     frames: array de URLs (WebP). Carga progresiva: primero 1 de cada 8, luego el resto.
     Pinta siempre el fotograma CARGADO más cercano: nunca una pantalla vacía.
     opts.fit: 'cover' | 'contain' | número (escala sobre el ancho, p. ej. 1.8 en móvil vertical) | función que devuelve uno de ellos.
     opts.onLoad(cargados, total): para una barra de carga real.
     opts.align: 0-1, alineación vertical (0 arriba, .5 centro, 1 abajo). Útil con vídeos de cielo blanco + multiply. */
  function frameScrub(canvas, frames, section, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d'), imgs = new Array(frames.length), ok = new Array(frames.length).fill(false);
    var cur = -1, nLoaded = 0, dpr = Math.min(w.devicePixelRatio || 1, 2);
    function load(i) { if (imgs[i]) return; var im = new Image(); im.decoding = 'async'; im.onload = function () { ok[i] = true; nLoaded++; if (opts.onLoad) opts.onLoad(nLoaded, frames.length); if (cur < 0 || i === Math.round(target)) draw(true); }; im.src = frames[i]; imgs[i] = im; }
    var step = 8; for (var i = 0; i < frames.length; i += step) load(i); load(frames.length - 1);
    setTimeout(function () { for (var i = 0; i < frames.length; i++) load(i); }, 400);
    function nearest(i) { for (var k = 0; k < frames.length; k++) { if (ok[i - k]) return i - k; if (ok[i + k]) return i + k; } return -1; }
    function resize() { canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr; draw(true); }
    var target = 0, shown = 0;
    function draw(force) {
      var n = nearest(Math.round(shown)); if (n < 0 || (n === cur && !force)) return; cur = n;
      var im = imgs[n], cw = canvas.width, ch = canvas.height, iw = im.naturalWidth, ih = im.naturalHeight, s;
      var fit = typeof opts.fit === 'function' ? opts.fit() : opts.fit;
      if (typeof fit === 'number') s = (cw * fit) / iw; else if (fit === 'contain') s = Math.min(cw / iw, ch / ih); else s = Math.max(cw / iw, ch / ih);
      var al = typeof opts.align === 'function' ? opts.align() : (opts.align === undefined ? .5 : opts.align);
      ctx.clearRect(0, 0, cw, ch); ctx.drawImage(im, (cw - iw * s) / 2, (ch - ih * s) * al, iw * s, ih * s);
      if (opts.onDraw) opts.onDraw(ctx, n);
    }
    w.addEventListener('resize', resize); resize();
    return scrub(section, function (p) { var a = opts.from || 0, b = opts.to || 1; target = clamp((p - a) / (b - a)) * (frames.length - 1); shown = target; draw(false); if (opts.onProgress) opts.onProgress(p); }, opts.k || .12);
  }

  /* ---------- Secuencia de fotogramas controlada a mano (para el director) ----------
     var seq = MK.frameSequence(canvas, urls, {fit, align, onLoad}); seq.render(t 0-1, {scale, ox, oy});
     seq.rect = {x,y,w,h} del último dibujo en px CSS (para anclar zooms o textos a un punto de la imagen). */
  function frameSequence(canvas, frames, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d'), imgs = new Array(frames.length), ok = new Array(frames.length).fill(false), nLoaded = 0;
    var dpr = Math.min(w.devicePixelRatio || 1, 2), api = { rect: { x: 0, y: 0, w: 0, h: 0 }, loaded: 0, total: frames.length };
    var lastKey = '';
    function load(i) { if (imgs[i]) return; var im = new Image(); im.decoding = 'async'; im.onload = function () { ok[i] = true; api.loaded = ++nLoaded; if (opts.onLoad) opts.onLoad(nLoaded, frames.length); lastKey = ''; }; im.src = frames[i]; imgs[i] = im; }
    for (var i = 0; i < frames.length; i += 8) load(i); load(frames.length - 1);
    setTimeout(function () { for (var i = 0; i < frames.length; i++) load(i); }, 300);
    function nearest(i) { for (var k = 0; k < frames.length; k++) { if (ok[i - k]) return i - k; if (ok[i + k]) return i + k; } return -1; }
    function resize() { canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); lastKey = ''; }
    w.addEventListener('resize', resize); resize();
    api.render = function (t, o) {
      o = o || {}; var n = nearest(Math.round(clamp(t) * (frames.length - 1))); if (n < 0) return;
      var sc = o.scale || 1, ox = o.ox === undefined ? .5 : o.ox, oy = o.oy === undefined ? .5 : o.oy;
      var key = n + '|' + sc.toFixed(4) + '|' + ox + '|' + oy + '|' + canvas.width; if (key === lastKey) return; lastKey = key;
      var im = imgs[n], cw = canvas.width, ch = canvas.height, iw = im.naturalWidth, ih = im.naturalHeight, s;
      var fit = typeof opts.fit === 'function' ? opts.fit() : opts.fit;
      if (typeof fit === 'number') s = (cw * fit) / iw; else if (fit === 'contain') s = Math.min(cw / iw, ch / ih); else s = Math.max(cw / iw, ch / ih);
      var al = typeof opts.align === 'function' ? opts.align() : (opts.align === undefined ? .5 : opts.align);
      var dw = iw * s, dh = ih * s, dx = (cw - dw) / 2, dy = (ch - dh) * al;
      // zoom hacia un punto de la IMAGEN (ox, oy en 0-1 de la imagen): ese punto queda fijo en pantalla
      var px = dx + dw * ox, py = dy + dh * oy; dx = px - (px - dx) * sc; dy = py - (py - dy) * sc; dw *= sc; dh *= sc;
      ctx.clearRect(0, 0, cw, ch); ctx.drawImage(im, dx, dy, dw, dh);
      api.rect = { x: dx / dpr, y: dy / dpr, w: dw / dpr, h: dh / dpr };
    };
    return api;
  }

  /* ---------- Director de escenas (motor 4, el de las "experiencias") ----------
     Toda la web es UN escenario fijo. El scroll solo da un progreso global P (0-1) suavizado;
     cada escena tiene su tramo [a, b] y recibe su t local (0-1). Las escenas se solapan para que
     una se transforme en la siguiente (nunca "pasa una página").
     MK.director({ length: 1100 (vh de scroll), k: .08, scenes: [{ a, b, pad, update(t, P, dt) }], onFrame(P, dt) })
     Devuelve { goTo(P), P }. ?p=0.42 en la URL salta a ese punto (capturas). */
  function director(cfg) {
    var spacer = d.createElement('div'); spacer.className = 'mk-spacer'; spacer.setAttribute('aria-hidden', 'true');
    spacer.style.height = (cfg.length || 1000) + 'vh'; d.body.appendChild(spacer);
    var P = 0, raw = 0, api = {};
    var max = function () { return Math.max(1, d.documentElement.scrollHeight - w.innerHeight); };
    var qp = /[?&]p=([\d.]+)/.exec(w.location.search);
    if (qp) setTimeout(function () { w.scrollTo(0, parseFloat(qp[1]) * max()); }, 50);
    api.goTo = function (p, smooth) { w.scrollTo({ top: clamp(p) * max(), behavior: smooth === false ? 'auto' : 'smooth' }); };
    loop(function (dt, time) {
      raw = clamp(w.scrollY / max()); P = lerp(P, raw, cfg.k || .08); if (Math.abs(P - raw) < 1e-5) P = raw; api.P = P;
      (cfg.scenes || []).forEach(function (s) {
        var pad = s.pad === undefined ? .02 : s.pad, on = P >= s.a - pad && P <= s.b + pad;
        if (on || s._on) { s.update(clamp((P - s.a) / (s.b - s.a)), P, dt, time); }
        s._on = on;
      });
      if (cfg.onFrame) cfg.onFrame(P, dt, time);
    });
    return api;
  }
  /* Ventana de visibilidad dentro de una escena: 0 fuera, 1 dentro de [a+f, b-f], rampa suave en los bordes */
  function windowed(t, a, b, f) { f = f === undefined ? .08 : f; return smooth(a, a + f, t) * (1 - smooth(b - f, b, t)); }

  /* ---------- Tramos de texto dentro de un sticky: data-a / data-b (0-1) ---------- */
  function beats(section, sel) {
    var els = section.querySelectorAll(sel || '[data-a]');
    return scrub(section, function (p) {
      els.forEach(function (el) {
        var a = +el.dataset.a, b = +el.dataset.b, f = .06;
        var o = smooth(a, a + f, p) * (1 - smooth(b - f, b, p));
        el.style.opacity = o.toFixed(3);
        el.style.transform = 'translate3d(0,' + ((1 - o) * (p < (a + b) / 2 ? 24 : -24)).toFixed(1) + 'px,0)';
        el.style.filter = reduced ? '' : 'blur(' + ((1 - o) * 8).toFixed(1) + 'px)';
        el.style.visibility = o < .01 ? 'hidden' : 'visible';
      });
    });
  }

  /* ---------- Barra de progreso de lectura ---------- */
  function progressBar(el) { loop(function () { var h = d.documentElement.scrollHeight - w.innerHeight; el.style.transform = 'scaleX(' + (h > 0 ? w.scrollY / h : 0).toFixed(4) + ')'; }); }

  /* ---------- Velocidad de scroll (para skew/blur por velocidad) ---------- */
  var velocity = 0; (function () { var ly = w.scrollY; loop(function () { var v = w.scrollY - ly; ly = w.scrollY; velocity = lerp(velocity, v, .1); }); })();

  /* ---------- Arranque automático por atributos ---------- */
  function auto() {
    d.documentElement.classList.add('mk');
    d.querySelectorAll('[data-split]').forEach(function (el) { split(el); });
    reveal('[data-reveal], .mk-split');
    d.querySelectorAll('[data-count]').forEach(function (el) { counter(el); });
    d.querySelectorAll('[data-magnetic]').forEach(function (el) { magnetic(el, +el.dataset.magnetic || .35); });
    d.querySelectorAll('[data-marquee]').forEach(function (el) { marquee(el); });
    d.querySelectorAll('[data-tilt]').forEach(function (el) { tilt(el, +el.dataset.tilt || 6); });
    d.querySelectorAll('video[data-fade-loop]').forEach(function (v) { fadingLoop(v, +v.dataset.fadeLoop || .55); });
    d.querySelectorAll('[data-scramble]').forEach(function (el) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); scramble(el); } }, { threshold: .5 }); io.observe(el);
    });
    d.querySelectorAll('[data-beats]').forEach(function (s) { beats(s); });
    parallax();
    if (d.querySelector('[data-cursor]')) cursor();
    var bar = d.querySelector('[data-progress-bar]'); if (bar) progressBar(bar);
  }

  w.MK = { auto: auto, loop: loop, whileVisible: whileVisible, progress: progress, scrub: scrub, reveal: reveal, split: split, scramble: scramble, counter: counter, magnetic: magnetic, cursor: cursor, marquee: marquee, parallax: parallax, tilt: tilt, fadingLoop: fadingLoop, frameScrub: frameScrub, frameSequence: frameSequence, director: director, windowed: windowed, beats: beats, progressBar: progressBar, clamp: clamp, lerp: lerp, smoothstep: smooth, ease: ease, get velocity() { return velocity; }, reduced: reduced, snap: snap, touch: touch };
})(window, document);
