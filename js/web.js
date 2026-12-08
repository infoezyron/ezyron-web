/* Ezyron · ezyron.com v3 · escenario, escenas y formulario.
 * Fuera del HTML para que la CSP pueda prohibir scripts en línea. Sin dependencias externas:
 * motion-kit (director, fotogramas), obsidian-kit (columna de palabras) y Three.js r149 en vendor/.
 *
 * Línea de tiempo (P = progreso global 0-1, tramos solapados):
 *  01 Punto     0    – .19  el punto entra, traza la O y nacen las letras EZYRON; vuelve a ser punto
 *  02 Webs      .17  – .46  la luz crema sale del punto; una web se dibuja en alambre, se abre en
 *                           4 capas, se vuelve a apilar y el punto hace clic en su botón
 *  03 Sistemas  .44  – .70  el punto cae en un campo de puntos (onda) y conecta 6 herramientas
 *  04 Método    .66  – .88  entramos por el punto; una línea sale de él con 4 hitos y el punto la recorre
 *  05 Contacto  .84  – 1    el punto se convierte en el punto final de «Empecemos por un punto.»
 */
(function () {
'use strict';
var RED = '#E3232D', CREAM = '#F0E8DC', INK = '#0B0B0D';
var clamp = MK.clamp, sm = MK.smoothstep;
var lerp = function (a, b, t) { return a + (b - a) * t; };   // propio: el de MK ignora t con ?snap
var seg = function (p, a, b) { return clamp((p - a) / (b - a)); };
var io = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
var eOut = function (t) { return 1 - Math.pow(1 - t, 3); };
var eBack = function (t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
var hex = function (h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
var mix = function (a, b, t) { var A = hex(a), B = hex(b); return 'rgb(' + A.map(function (v, i) { return Math.round(lerp(v, B[i], t)); }).join(',') + ')'; };
var $ = function (id) { return document.getElementById(id); };
var mobile = function () { return innerWidth <= 820 || innerWidth / innerHeight < .8; };
var RM = MK.reduced;
var MOV = RM ? 0 : 1;

var stage = $('stage'), root = document.documentElement;
var W = innerWidth, H = innerHeight;

/* ---------- capa 2D: logo, punto, cruz de plano y conexiones ---------- */
var cv = $('c2d'), ctx = cv.getContext('2d'), dpr = 1;
function fit2d() { W = innerWidth; H = innerHeight; dpr = Math.min(2, Math.max(devicePixelRatio || 1, W * H > 2.4e6 ? 1.5 : 2)); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
fit2d();

/* Geometría del logotipo (la misma de ezyron.com y del manual de marca) */
var PATHS = {
  E1: 'M210,600 L379,600 L404,568 L274,568 L291,546 L361,546 L384,517 L275,517 Z',
  E2: 'M279,494 L388,494 L411,465 L302,465 Z',
  Z: 'M441,465 L552,465 L552,494 L488,568 L589,568 L562,600 L411,600 L502,494 L418,494 Z',
  Y: 'M570,465 L609,465 L654,516 L699,465 L738,465 L672,543 L672,600 L636,600 L636,543 Z',
  R: 'M759,465 L850,465 A36,42.5 0 0 1 850,550 L838,550 L903,611 L860,611 L795,550 L769,550 L769,600 L735,600 L735,522 L844,522 A11,14.5 0 0 0 844,493 L736,493 Z',
  N: 'M1074,465 L1119,465 L1192,560 L1192,465 L1227,465 L1227,600 L1182,600 L1109,506 L1109,600 L1074,600 Z',
  O: 'M 1057 533 A 76.5 73 0 1 0 904 533 A 76.5 73 0 1 0 1057 533 Z M 1025 533 A 44.5 44 0 1 1 936 533 A 44.5 44 0 1 1 1025 533 Z'
};
var PP = {}; for (var k in PATHS) PP[k] = new Path2D(PATHS[k]);
var LETTERS = [['N'], ['R'], ['Y'], ['Z'], ['E1', 'E2']];   // nacen desde el punto hacia fuera
var DX = 980.5, DY = 533;
var baseR = function () { return Math.min(W, H) * .042; };

function dot(x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); ctx.fillStyle = col || RED; ctx.fill(); }
function pulses(x, y, R, t, a) {
  if (a <= 0) return;
  for (var i = 0; i < 3; i++) { var ph = (t * .32 + i / 3) % 1; ctx.beginPath(); ctx.arc(x, y, R * (1 + ph * 6), 0, Math.PI * 2); ctx.strokeStyle = 'rgba(227,35,45,' + (1 - ph) * .45 * a + ')'; ctx.lineWidth = 1; ctx.stroke(); }
}

/* Escena 1: la firma en movimiento (punto → anillo de la O → letras → logo → punto).
   p = 0-1 con los tiempos del manual. Devuelve dónde está el punto. */
function drawLogo(p, t, intro) {
  var R0 = baseR(), s0 = R0 / 16, sL = Math.min(W * (mobile() ? .84 : .62) / 1051, H * .36 / 180);
  var z1 = io(seg(p, .3, .6)), z2 = io(seg(p, .8, 1));
  var s = lerp(lerp(s0, sL, z1), s0, z2);
  var dx = W / 2 + 265 * s * (z1 - z2), dy = H / 2 - 4 * s;
  var lit = (1 - seg(p, .1, .22)) + seg(p, .86, 1);
  pulses(dx, dy, R0, t, lit * intro * .6 * MOV);
  ctx.save(); ctx.translate(dx, dy); ctx.scale(s, s); ctx.translate(-DX, -DY);
  var oT = io(seg(p, .1, .3)), oF = 1 - seg(p, .9, .99);
  if (oT > 0 && oF > 0) {
    ctx.save(); ctx.globalAlpha = oF;
    var a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2 * oT;
    ctx.beginPath(); ctx.moveTo(DX, DY); ctx.arc(DX, DY, 220, a0, a1); ctx.closePath(); ctx.clip();
    ctx.fillStyle = CREAM; ctx.fill(PP.O, 'evenodd'); ctx.restore();
    if (oT < 1) { ctx.beginPath(); ctx.arc(DX + Math.cos(a1) * 60.5, DY + Math.sin(a1) * 58.5, 3.2, 0, Math.PI * 2); ctx.fillStyle = RED; ctx.fill(); }
  }
  var lF = 1 - seg(p, .76, .88);
  LETTERS.forEach(function (L, i) {
    var a = eOut(seg(p, .34 + i * .05, .5 + i * .05)) * lF; if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 46 * (i % 2 ? -1 : 1)); ctx.fillStyle = CREAM;
    L.forEach(function (k) { ctx.fill(PP[k]); }); ctx.restore();
  });
  ctx.restore();
  return { x: dx, y: dy, r: 16 * s };
}

/* ---------- capa de vídeo: la onda de puntos (fondo «particle-wave» de MotionSites, gratuito) ---------- */
var FR = []; for (var i = 1; i <= 100; i++) FR.push('frames/onda/' + ('00' + i).slice(-3) + '.webp');
var onda = $('onda');
var BUMP = { x: .503, y: .487 };        // centro del campo, donde cae el punto (en 0-1 de la imagen)
var seq = MK.frameSequence(onda, FR, { fit: function () { return mobile() ? 2.1 : Math.max(1, (innerHeight / innerWidth) / .5625); }, align: .5 });

/* ---------- Three.js: un renderer y un canvas para las escenas 3D ---------- */
var gl = $('gl'), renderer = null, THREEOK = typeof THREE !== 'undefined';
var webScene, webCam, pivot, inner, layers = [], sheets = [], fills = [], webCTA;
var lineScene, lineCam, pathLine, ticks = [], rings = [], STEPX = [0, 9, 18, 27];
if (THREEOK) {
  try { renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true }); } catch (e) { renderer = null; }
}
if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  var inkC = new THREE.Color(INK), creamC = new THREE.Color(CREAM), cream2C = new THREE.Color('#E4DACB');

  /* 02 · la web en capas: hoja de 8 × 5 con rejilla, tipografía, imagen y movimiento */
  webScene = new THREE.Scene();
  webCam = new THREE.PerspectiveCamera(35, W / H, .1, 100); webCam.position.set(0, 0, 12);
  pivot = new THREE.Group(); inner = new THREE.Group(); pivot.add(inner); webScene.add(pivot);
  var rect = function (a, x0, y0, x1, y1) { a.push(x0, y0, 0, x1, y0, 0, x1, y0, 0, x1, y1, 0, x1, y1, 0, x0, y1, 0, x0, y1, 0, x0, y0, 0); };
  var seg3 = function (a, x0, y0, x1, y1) { a.push(x0, y0, 0, x1, y1, 0); };
  var circ = function (a, cx, cy, r, n) { for (var j = 0; j < n; j++) { var t0 = j / n * Math.PI * 2, t1 = (j + 1) / n * Math.PI * 2; a.push(cx + Math.cos(t0) * r, cy + Math.sin(t0) * r, 0, cx + Math.cos(t1) * r, cy + Math.sin(t1) * r, 0); } };
  var pillShape = function (a, x0, y0, x1, y1) { var r = (y1 - y0) / 2, n = 10; seg3(a, x0 + r, y0, x1 - r, y0); seg3(a, x0 + r, y1, x1 - r, y1);
    for (var j = 0; j < n; j++) { var t0 = -Math.PI / 2 + j / n * Math.PI, t1 = -Math.PI / 2 + (j + 1) / n * Math.PI;
      a.push(x1 - r + Math.cos(t0) * r, (y0 + y1) / 2 + Math.sin(t0) * r, 0, x1 - r + Math.cos(t1) * r, (y0 + y1) / 2 + Math.sin(t1) * r, 0);
      a.push(x0 + r - Math.cos(t0) * r, (y0 + y1) / 2 + Math.sin(t0) * r, 0, x0 + r - Math.cos(t1) * r, (y0 + y1) / 2 + Math.sin(t1) * r, 0); } };
  var L0 = [], L1 = [], L2 = [], L3 = [];
  // 0 · rejilla: marco, barra de navegación y 12 columnas
  rect(L0, -4, -2.5, 4, 2.5); seg3(L0, -4, 1.95, 4, 1.95);
  for (var c = 0; c <= 12; c++) { var x = -3.6 + c * 7.2 / 12; seg3(L0, x, -2.3, x, 1.8); }
  // 1 · tipografía: logo, enlaces, titular en 2 líneas, texto
  rect(L1, -3.6, 2.12, -2.9, 2.3); rect(L1, -.9, 2.15, -.4, 2.27); rect(L1, -.25, 2.15, .25, 2.27); rect(L1, .4, 2.15, .9, 2.27);
  rect(L1, -3.6, .95, -.5, 1.4); rect(L1, -3.6, .38, -1.3, .83);
  seg3(L1, -3.6, -.05, -1.1, -.05); seg3(L1, -3.6, -.25, -1.5, -.25); seg3(L1, -3.6, -.45, -1.9, -.45);
  // 2 · imagen: un marco con el punto dentro
  rect(L2, .2, -1.9, 3.6, 1.5); circ(L2, 1.9, -.2, .55, 40); circ(L2, 1.9, -.2, .9, 48);
  seg3(L2, .2, -.2, 1.0, -.2); seg3(L2, 2.8, -.2, 3.6, -.2); seg3(L2, 1.9, 1.5, 1.9, .7); seg3(L2, 1.9, -1.1, 1.9, -1.9);
  // 3 · movimiento: botón principal y la curva que sigue la vista
  pillShape(L3, -3.6, -1.32, -2.0, -.94); pillShape(L3, 2.95, 2.11, 3.6, 2.31);
  var curve = new THREE.CubicBezierCurve3(new THREE.Vector3(-2.0, -1.13, 0), new THREE.Vector3(-.6, -2.1, 0), new THREE.Vector3(.4, 1.6, 0), new THREE.Vector3(1.9, .35, 0));
  var cp = curve.getPoints(40); for (var q = 0; q < cp.length - 1; q++) { if (q % 2) continue; L3.push(cp[q].x, cp[q].y, 0, cp[q + 1].x, cp[q + 1].y, 0); }
  [[L0, .3], [L1, .9], [L2, .9], [L3, .9]].forEach(function (d, li) {
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d[0], 3));
    var m = new THREE.LineBasicMaterial({ color: inkC, transparent: true, opacity: d[1], depthWrite: false });
    var ls = new THREE.LineSegments(g, m); ls.userData = { n: d[0].length / 3, base: d[1] }; ls.renderOrder = 2 + li * 2;
    var sh = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), new THREE.MeshBasicMaterial({ color: cream2C, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    sh.renderOrder = 1 + li * 2;
    var grp = new THREE.Group(); grp.add(sh); grp.add(ls); inner.add(grp);
    layers.push({ grp: grp, lines: ls }); sheets.push(sh);
  });
  // rellenos de la web terminada: titular, imagen y botón en tinta
  var fillMat = function () { return new THREE.MeshBasicMaterial({ color: inkC, transparent: true, opacity: 0, depthWrite: false }); };
  [[-3.6, .95, -.5, 1.4, 1], [-3.6, .38, -1.3, .83, 1], [.2, -1.9, 3.6, 1.5, 2], [-3.6, -1.32, -2.0, -.94, 3]].forEach(function (f) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(f[2] - f[0], f[3] - f[1]), fillMat());
    m.position.set((f[0] + f[2]) / 2, (f[1] + f[3]) / 2, .001); layers[f[4]].grp.add(m); fills.push(m); m.renderOrder = 10;
  });
  webCTA = new THREE.Vector3(-3.25, -1.13, .01); layers[3].grp.add(new THREE.Object3D()); // punto de clic

  /* 04 · el método: una línea que sale del punto, cuatro hitos y anillos en el suelo */
  lineScene = new THREE.Scene();
  lineCam = new THREE.PerspectiveCamera(38, W / H, .1, 200);
  var lp = []; for (var u = 0; u <= 120; u++) lp.push(-4 + u * (STEPX[3] + 10) / 120, 0, 0);
  var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  pathLine = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: creamC, transparent: true, opacity: .55 })); lineScene.add(pathLine);
  // una rejilla de puntos en el suelo: el plano a medianoche
  var gp = []; for (var gx = -6; gx <= 40; gx += 1) for (var gz = -6; gz <= 3; gz += 1) gp.push(gx, 0, gz);
  var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
  var grid = new THREE.Points(gg, new THREE.PointsMaterial({ color: creamC, size: 2, sizeAttenuation: false, transparent: true, opacity: .16 })); lineScene.add(grid);
  STEPX.forEach(function (sx) {
    var tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute([sx, 0, 0, sx, 1.6, 0], 3));
    var tk = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: creamC, transparent: true, opacity: 0 })); lineScene.add(tk); ticks.push(tk);
    var rp = []; for (var j = 0; j <= 64; j++) { var a = j / 64 * Math.PI * 2; rp.push(sx + Math.cos(a) * .7, 0, Math.sin(a) * .7); }
    var rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    var ring = new THREE.Line(rg, new THREE.LineBasicMaterial({ color: creamC, transparent: true, opacity: 0 })); lineScene.add(ring); rings.push(ring);
  });
  lineScene.userData.grid = grid;
}
function resizeGL() {
  if (!renderer) return;
  renderer.setSize(W, H, false);
  webCam.aspect = W / H; webCam.updateProjectionMatrix();
  lineCam.aspect = W / H; lineCam.updateProjectionMatrix();
}
resizeGL();
var V = THREEOK ? new THREE.Vector3() : null;
function project(v, cam) { V.copy(v).project(cam); return { x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H, z: V.z }; }

addEventListener('resize', function () { fit2d(); resizeGL(); });

/* ---------- elementos HTML ---------- */
var S = { s1: $('inicio'), s2: $('webs'), s3: $('sistemas'), s4: $('metodo'), s5: $('contacto') };
var cream = $('cream'), coord = $('coord');
var s1a = $('s1a'), s1b = $('s1b'), hint = $('hint');
var tags = [].slice.call(document.querySelectorAll('.tag3d'));
var nodes = [].slice.call(document.querySelectorAll('#nodes span'));
var steps = [].slice.call(document.querySelectorAll('#steps li'));
var period = $('period');
var idx = [].slice.call(document.querySelectorAll('#index a'));
var CH = [0, .19, .44, .68, .86, 1.01];   // límites de capítulo para el índice

function show(el, o, y, blur) {
  el.style.opacity = o.toFixed(3);
  if (y !== undefined) el.style.transform = 'translate3d(0,' + ((1 - o) * y).toFixed(1) + 'px,0)';
  if (blur && !RM) el.style.filter = o > .99 ? '' : 'blur(' + ((1 - o) * 6).toFixed(1) + 'px)';
}
function scene(el, o) { el.style.opacity = o.toFixed(3); el.classList.toggle('live', o > .01); }
function place(el, x, y, o) { el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; el.style.opacity = o.toFixed(3); }

/* ---------- la carga es la primera escena: la cruz de plano se traza mientras llegan los fotogramas ---------- */
var t0 = performance.now(), loadK = 0;
var fontsReady = false; if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fontsReady = true; }); else fontsReady = true;

/* ---------- director ---------- */
var dir = MK.director({ length: mobile() ? 1150 : 1300, k: .075, onFrame: function (P, dt, time) {
  var t = (performance.now() - t0) / 1000, mob = mobile();
  var R0 = baseR();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  loadK = MK.lerp(loadK, clamp((seq.loaded / 14) * .8 + (fontsReady ? .2 : 0)), .08);

  /* --- 01 Punto: P 0 → .19 → p del logo (con pausa con el logo completo) --- */
  var pl = P < .11 ? seg(P, .012, .11) * .75 : P < .14 ? .75 : .75 + seg(P, .14, .19) * .25;
  var intro = RM ? 1 : eBack(clamp(t / 1.1));
  var logoOn = P < .2;
  var dotA = { x: W / 2, y: H / 2, r: R0 };
  if (logoOn) {
    var lo = drawLogo(pl, t, intro); dotA = lo;
    // cruz de plano: se traza con la carga y se va al empezar a deslizar
    var cr = loadK * (1 - seg(P, .004, .03));
    if (cr > .01) {
      ctx.strokeStyle = 'rgba(240,232,220,' + (.16 * cr) + ')'; ctx.lineWidth = 1;
      var lx = W * .5 * eOut(loadK), ly = H * .5 * eOut(loadK);
      ctx.beginPath(); ctx.moveTo(lo.x - lx, lo.y); ctx.lineTo(lo.x - R0 * 2.2, lo.y); ctx.moveTo(lo.x + R0 * 2.2, lo.y); ctx.lineTo(lo.x + lx, lo.y);
      ctx.moveTo(lo.x, lo.y - ly); ctx.lineTo(lo.x, lo.y - R0 * 2.2); ctx.moveTo(lo.x, lo.y + R0 * 2.2); ctx.lineTo(lo.x, lo.y + ly); ctx.stroke();
    }
    place(coord, lo.x + R0 * 2.6, lo.y - R0 * 2.6 - 12, cr * .9);
  }
  scene(S.s1, 1 - seg(P, .17, .2));
  show(s1a, 1 - seg(P, .02, .06), -20, true);
  show(s1b, MK.windowed(P, .07, .17, .025), 20, true);
  hint.style.opacity = ((1 - seg(P, .01, .04)) * .7).toFixed(3);

  /* --- 02 Webs: la luz crema sale del punto --- */
  var cIn = io(seg(P, .185, .235)), cOut = io(seg(P, .415, .455));
  var diag = Math.hypot(W, H);
  var cRad = diag * cIn * (1 - cOut);
  var webOn = P > .19 && P < .47;
  // dónde está el punto en Webs: centro → botón de la web → centro
  var dotB = { x: W / 2, y: H / 2, r: R0 * .55 };
  var exp = 0, draw = 0, fillK = 0, tilt = 0, shrink = 0;
  if (webOn && renderer) {
    draw = seg(P, .215, .3);
    tilt = io(seg(P, .295, .325)) * (1 - io(seg(P, .365, .39)));
    exp = io(seg(P, .305, .335)) * (1 - io(seg(P, .36, .385)));
    fillK = io(seg(P, .385, .405));
    shrink = io(seg(P, .418, .45));
    // tamaño y sitio: a la derecha del texto en escritorio, abajo en móvil
    var visH = 2 * 12 * Math.tan(17.5 * Math.PI / 180), visW = visH * W / H;
    var sc = mob ? Math.min(.62, visW * .9 / 8) : Math.min(.86, visW * .52 / 8, visH * .62 / 5);
    pivot.scale.setScalar(sc * (1 - shrink * .96) * (.9 + .1 * eOut(draw)));
    webCam.clearViewOffset();
    if (mob) webCam.setViewOffset(W, H, 0, -H * .1 * (1 - shrink), W, H); else webCam.setViewOffset(W, H, -W * .17 * (1 - shrink), 0, W, H);
    pivot.rotation.set(-.98 * tilt, 0, 0); inner.rotation.set(0, 0, .62 * tilt);
    layers.forEach(function (L, li) {
      var a = clamp(draw * 4.2 - li * 1.05);     // las capas se dibujan en orden
      var n = L.lines.userData.n; L.lines.geometry.setDrawRange(0, Math.floor(n * a / 2) * 2);
      L.lines.material.opacity = L.lines.userData.base;
      L.grp.position.z = (li - 1.5) * 1.45 * exp;
      sheets[li].material.opacity = .62 * exp;
    });
    fills.forEach(function (f, fi) { f.material.opacity = fillK * (fi === 2 ? .9 : 1); });
    var cta = project(new THREE.Vector3().copy(webCTA).applyMatrix4(layers[3].grp.matrixWorld), webCam);
    pivot.updateMatrixWorld(true);
    cta = project(new THREE.Vector3().copy(webCTA).applyMatrix4(layers[3].grp.matrixWorld), webCam);
    var go = io(seg(P, .37, .395)), back = io(seg(P, .41, .44));
    var k = go * (1 - back);
    dotB.x = lerp(W / 2, cta.x, k); dotB.y = lerp(H / 2, cta.y, k);
    dotB.r = lerp(R0 * .55, Math.max(4, R0 * .26), k);
    // capas: etiquetas ancladas a la esquina derecha de cada hoja
    tags.forEach(function (tg, li) {
      var p3 = project(new THREE.Vector3(4.15, 2.35, 0).applyMatrix4(layers[li].grp.matrixWorld), webCam);
      place(tg, Math.min(p3.x, W - tg.offsetWidth - 12), p3.y - 7, exp * (mob ? .85 : 1));
    });
    // clic: una onda en el botón
    var click = seg(P, .394, .41);
    if (click > 0 && click < 1) { ctx.beginPath(); ctx.arc(cta.x, cta.y, 6 + click * 26, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(11,11,13,' + (1 - click) * .6 + ')'; ctx.lineWidth = 1; ctx.stroke(); }
  } else tags.forEach(function (tg) { tg.style.opacity = 0; });
  cream.style.clipPath = 'circle(' + cRad.toFixed(1) + 'px at ' + (W / 2).toFixed(1) + 'px ' + (H / 2).toFixed(1) + 'px)';
  scene(S.s2, MK.windowed(P, .22, .43, .02));

  /* --- 03 Sistemas: el punto cae en el campo de puntos --- */
  var wIn = io(seg(P, .44, .5)), wOut = io(seg(P, .66, .71));
  var ondaO = wIn * (1 - wOut);
  var dotC = { x: W / 2, y: H / 2, r: R0 * .7 };
  if (ondaO > .002) {
    var tw = seg(P, .44, .71);
    seq.render(tw, { scale: (1.7 - .7 * wIn) * (1 + wOut * wOut * 5), ox: BUMP.x, oy: BUMP.y });
    onda.style.opacity = ondaO.toFixed(3);
    onda.style.filter = (!RM && wOut > .01) ? 'blur(' + (wOut * 10).toFixed(1) + 'px)' : '';
    var rc = seq.rect; if (rc.w) { dotC.x = rc.x + rc.w * BUMP.x; dotC.y = rc.y + rc.h * BUMP.y - Math.min(W, H) * .01; }
    // seis herramientas en un anillo inclinado como la onda; líneas desde el punto y paquetes que circulan
    var nOn = seg(P, .48, .54) * (1 - seg(P, .64, .67));
    if (nOn > 0) {
      var rx = mob ? W * .38 : Math.min(W * .3, H * .62), ry = rx * (mob ? .62 : .34), rot = P * 2.4 + t * .04 * MOV;
      nodes.forEach(function (el, i) {
        var e = eOut(clamp(nOn * 1.6 - i * .1));
        var a = rot + i / nodes.length * Math.PI * 2, nx = dotC.x + Math.cos(a) * rx * e, ny = dotC.y + Math.sin(a) * ry * e;
        var front = .55 + .45 * (Math.sin(a) + 1) / 2;
        ctx.beginPath(); ctx.moveTo(dotC.x, dotC.y); ctx.lineTo(nx, ny); ctx.strokeStyle = 'rgba(240,232,220,' + (.32 * e * front * ondaO) + ')'; ctx.lineWidth = 1; ctx.stroke();
        var u = ((t * .35 * MOV + P * 6 + i * .37) % 1), dir2 = i % 2 ? u : 1 - u;
        dot(lerp(dotC.x, nx, dir2), lerp(dotC.y, ny, dir2), 2.2 * e * ondaO, 'rgba(240,232,220,' + (.9 * front) + ')');
        var w = el.offsetWidth, h = el.offsetHeight;
        place(el, nx - w / 2, ny - h / 2, e * front * ondaO);
      });
    } else nodes.forEach(function (el) { el.style.opacity = 0; });
  } else { onda.style.opacity = 0; nodes.forEach(function (el) { el.style.opacity = 0; }); }
  scene(S.s3, MK.windowed(P, .47, .67, .02));

  /* --- 04 Método: una línea sale del punto y el punto la recorre (70 % quieto, 30 % viaje) --- */
  var lineOn = P > .67 && P < .89 && renderer;
  var dotD = { x: W / 2, y: H / 2, r: R0 * .5 };
  if (lineOn) {
    var grow = io(seg(P, .69, .73)), retract = io(seg(P, .84, .868));
    var q0 = clamp((P - .722) / .112) * 3, si = Math.floor(q0), f = q0 - si;
    var qq = Math.min(3, si + io(clamp((f - .62) / .38)));
    var dX = STEPX[Math.min(3, Math.floor(qq))] + (STEPX[Math.min(3, Math.floor(qq) + 1)] - STEPX[Math.min(3, Math.floor(qq))]) * (qq - Math.floor(qq));
    if (qq >= 3) dX = STEPX[3];
    var camX = dX + (mob ? 0 : 2.2);
    lineCam.position.set(camX - (mob ? 1.2 : 3.2), mob ? 4.2 : 3.4, mob ? 12 : 9.5);
    lineCam.lookAt(camX + (mob ? .3 : 1.2), .2, 0);
    lineCam.clearViewOffset(); if (mob) lineCam.setViewOffset(W, H, 0, -H * .06, W, H);
    var tot = 121, from = Math.round(tot * (.033 + retract * 0)), vis = Math.round(tot * grow * (1 - retract));
    // la línea crece desde el punto (x = 0) hacia los dos lados y se recoge al final
    var startI = Math.round(4 / (STEPX[3] + 14) * 120);
    var a0 = Math.max(0, startI - Math.round(startI * grow)), a1 = Math.min(tot, startI + Math.round((tot - startI) * grow));
    if (retract > 0) { var cI = Math.round((dX + 4) / (STEPX[3] + 14) * 120); a0 = Math.round(lerp(a0, cI, retract)); a1 = Math.round(lerp(a1, cI, retract)); }
    pathLine.geometry.setDrawRange(a0, Math.max(0, a1 - a0));
    lineScene.userData.grid.material.opacity = .16 * grow * (1 - retract);
    ticks.forEach(function (tk, i) {
      var on = seg(P, .705 + i * .012, .73 + i * .012) * (1 - retract);
      var act = 1 - clamp(Math.abs(qq - i) * 1.2);
      tk.material.opacity = on * (.25 + .5 * act); rings[i].material.opacity = on * (.12 + .5 * act);
      var top3 = project(new THREE.Vector3(STEPX[i], 1.6, 0), lineCam);
      var el = steps[i]; place(el, top3.x + 10, top3.y - el.offsetHeight + 6, on * (.38 + .62 * act));
      el.style.transform += ' scale(' + (.86 + .14 * act).toFixed(3) + ')';
    });
    var dp = project(new THREE.Vector3(dX, 0, 0), lineCam);
    dotD.x = dp.x; dotD.y = dp.y;
  } else steps.forEach(function (el) { el.style.opacity = 0; });
  scene(S.s4, MK.windowed(P, .69, .855, .02));

  /* --- 05 Contacto: el punto acaba siendo el punto final de la frase --- */
  var endO = seg(P, .872, .905);
  scene(S.s5, endO);
  document.body.classList.toggle('at-end', P > .88);
  var pr = period.getBoundingClientRect();
  var fs = parseFloat(getComputedStyle(period).fontSize) || 60;
  var dotE = { x: pr.left + pr.width * .5, y: pr.top + pr.height * .5 + fs * .25, r: fs * .085 };

  /* --- el punto: un solo punto rojo en toda la web, que pasa de escena en escena --- */
  var d = dotA;
  var bl = function (A, B, k2) { return { x: lerp(A.x, B.x, k2), y: lerp(A.y, B.y, k2), r: lerp(A.r, B.r, k2) }; };
  if (P >= .17) d = bl(dotA, dotB, io(seg(P, .17, .2)));
  if (P >= .2) d = dotB;
  if (P >= .43) d = bl(dotB, dotC, io(seg(P, .43, .48)));
  if (P >= .48) d = dotC;
  if (P >= .66) d = bl(dotC, dotD, io(seg(P, .665, .7)));
  if (P >= .7) d = dotD;
  if (P >= .862) d = bl(dotD, dotE, io(seg(P, .862, .9)));
  if (P >= .9) d = dotE;
  if (P > .2) {
    var br = 1 + .04 * Math.sin(t * 2.1) * MOV;
    dot(d.x, d.y, d.r * br);
  } else {
    dot(dotA.x, dotA.y, dotA.r * intro * (1 + .04 * Math.sin(t * 2.1) * MOV));
  }

  /* --- fondo, colores y Three --- */
  var L = clamp(cRad / diag) ;
  var light = sm(.25, .6, L);
  stage.style.setProperty('--fg', mix(CREAM, INK, light));
  stage.style.setProperty('--bg', mix(INK, CREAM, light));
  root.style.setProperty('--fg', mix(CREAM, INK, light));
  root.style.setProperty('--bg', mix(INK, CREAM, light));
  if (renderer) {
    if (webOn) renderer.render(webScene, webCam);
    else if (lineOn) renderer.render(lineScene, lineCam);
    else renderer.clear();
  }

  /* índice */
  idx.forEach(function (a, i) {
    var p = clamp((P - CH[i]) / (CH[i + 1] - CH[i]));
    a.querySelector('i').style.transform = 'scaleX(' + p.toFixed(3) + ')';
    a.classList.toggle('on', P >= CH[i] - .001 && P < CH[i + 1]);
  });
}});

document.querySelectorAll('[data-go]').forEach(function (el) {
  el.addEventListener('click', function (e) { e.preventDefault(); dir.goTo(+el.dataset.go); });
});

MK.auto(); if (window.OK) OK.auto();
var HASH = { '#webs': .335, '#sistemas': .585, '#metodo': .775, '#contacto': 1 };
if (HASH[location.hash]) setTimeout(function () { dir.goTo(HASH[location.hash], false); }, 60);

/* ---------- formulario: llega directo a info.ezyron@gmail.com (FormSubmit, sin claves). Si falla, ofrece el correo. ---------- */
var MAIL_TO = 'info.ezyron@gmail.com', ENDPOINT = 'https://formsubmit.co/ajax/' + MAIL_TO;
var form = $('lead-form'), btn = $('lead-btn'), lbl = btn.querySelector('.ok-discover__text'), msg = $('form-msg');
var PH = { Web: 'Una web para mi negocio que se vea bien en el móvil…', Sistema: 'Cada lunes pasamos los pedidos del correo al ERP a mano…', 'Las dos': 'Una web nueva que mande las reservas directas a nuestra agenda…' };
form.querySelectorAll('.kind input').forEach(function (r) { r.addEventListener('change', function () { if (r.checked) $('f-tarea').placeholder = PH[r.value]; }); });
var fields = [].slice.call(form.querySelectorAll('.f input, .f textarea'));
function fieldErr(el, text) { $(el.getAttribute('aria-describedby')).textContent = text; el.setAttribute('aria-invalid', text ? 'true' : 'false'); }
function check(el) {
  var v = el.value.trim();
  if (!v) return el.name === 'nombre' ? 'Escribe tu nombre.' : el.name === 'email' ? 'Escribe tu email.' : 'Cuéntanos brevemente qué necesitas.';
  if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Revisa el email (ej. ana@empresa.com).';
  return '';
}
fields.forEach(function (el) { el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') fieldErr(el, check(el)); }); });
form.addEventListener('submit', function (e) {
  e.preventDefault(); msg.textContent = '';
  var first = null; fields.forEach(function (el) { var tx = check(el); fieldErr(el, tx); if (tx && !first) first = el; });
  if (first) { first.focus({ preventScroll: true }); return; }
  if (form.botcheck && form.botcheck.checked) return;
  var d = {}; new FormData(form).forEach(function (v, k2) { d[k2] = v; });
  var body = 'Hola Ezyron,\n\nSoy ' + d.nombre.trim() + ' (' + d.email.trim() + ').\nNecesito: ' + d.servicio + '\n\n' + d.tarea.trim() + '\n';
  btn.disabled = true; btn.setAttribute('aria-busy', 'true'); var old = lbl.textContent; lbl.textContent = 'Enviando…';
  fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ _subject: 'Diagnóstico web · ' + d.servicio + ' · ' + d.nombre.trim(), _template: 'table', _captcha: 'false', _replyto: d.email.trim(),
      nombre: d.nombre.trim(), email: d.email.trim(), necesita: d.servicio, mensaje: d.tarea.trim(), _honey: '' }) })
    .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || String(j.success) === 'false') throw new Error(j.message || r.status); }); })
    .then(function () { form.reset(); $('f-tarea').placeholder = PH.Web; msg.textContent = 'Recibido. Te respondemos por email lo antes posible.'; lbl.textContent = 'Enviado'; setTimeout(function () { lbl.textContent = old; }, 4000); })
    .catch(function () {
      lbl.textContent = old; msg.textContent = 'No se ha podido enviar. ';
      var a = document.createElement('a'); a.href = 'mailto:' + MAIL_TO + '?subject=' + encodeURIComponent('Diagnóstico · ' + d.nombre.trim()) + '&body=' + encodeURIComponent(body);
      a.textContent = 'Ábrelo como correo'; msg.append(a, ' o escríbenos a ' + MAIL_TO + '.');
    })
    .then(function () { btn.disabled = false; btn.removeAttribute('aria-busy'); });
});
})();
