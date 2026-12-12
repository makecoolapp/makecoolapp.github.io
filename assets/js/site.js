/* makecool.app — liquid background, per-section palettes, scroll choreography. No build step. */
(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.add('js');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stored = (() => { try { return localStorage.getItem('motion'); } catch { return null; } })();
  let still = stored ? stored === 'off' : reduced;   // the visitor's own choice beats the system setting
  root.classList.toggle('still', still);
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ── Palettes for the shader: four flow colours, a base the band settles on, and how much it settles ── */
  const THEMES = {
    hero:       { c: ['#0c0a24', '#2b3bff', '#ff3d81', '#ffb21e'], base: '#0c0a24', veil: 0.28 },
    lobby:      { c: ['#0c0a24', '#1b1750', '#5b1f6e', '#12314f'], base: '#0c0a24', veil: 0.35 },
    monsters:   { c: ['#0e1a12', '#1f5a2c', '#5b2f8f', '#9be564'], base: '#0e1a12', veil: 0.64 },
    microworld: { c: ['#081320', '#0f4f6b', '#2e6bff', '#ff4f8b'], base: '#081320', veil: 0.55 },
    outroll:    { c: ['#2b2619', '#46502a', '#7a3d1c', '#e9a23b'], base: '#2b2619', veil: 0.72 },
    'or-sand':  { c: ['#e6dcc0', '#d9c79a', '#f3ecd8', '#e9b56a'], base: '#e6dcc0', veil: 0.4 },
    'or-sea':   { c: ['#123f57', '#1c6a8c', '#0d2c40', '#35a3c9'], base: '#123f57', veil: 0.64 },
    'or-night': { c: ['#14120d', '#2b2619', '#1d2740', '#5a3a14'], base: '#14120d', veil: 0.55 },
    castle:     { c: ['#14112e', '#2b3bff', '#b3402a', '#ff8a3d'], base: '#14112e', veil: 0.54 },
    raccoon:    { c: ['#bfe6fb', '#7fcdf7', '#fff1cf', '#ffd35a'], base: '#bfe6fb', veil: 0.35 },
    barber:     { c: ['#8fdccb', '#5fc9b4', '#fff3df', '#ffb59a'], base: '#8fdccb', veil: 0.35 },
    oneboo:     { c: ['#17173a', '#2d2d6e', '#4a3fa0', '#ffd84a'], base: '#17173a', veil: 0.69 },
    torches:    { c: ['#100c08', '#3b2413', '#8a2f0c', '#ff8f2a'], base: '#100c08', veil: 0.57 },
    sugar:      { c: ['#f6d3f1', '#d9c2ff', '#fff3e2', '#a9ecd2'], base: '#f6d3f1', veil: 0.3 },
    contact:    { c: ['#ffb21e', '#ff7a3d', '#ffe07a', '#ff4f8b'], base: '#ffb21e', veil: 0.3 },
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  for (const t of Object.values(THEMES)) t.rgb = [...t.c, t.base].flatMap(hex);

  let bands = $$('[data-theme]');
  const pointer = { x: innerWidth * 0.7, y: innerHeight * 0.35, sx: innerWidth * 0.7, sy: innerHeight * 0.35, k: 0 };
  const click = { x: 0, y: 0, t: -100 };
  let party = 0;

  /* ── WebGL ── */
  const canvas = $('#gl');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  let U = null;

  const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
  const FRAG = `
precision highp float;
uniform vec2 uRes, uCss, uMouse;
uniform float uTime, uScroll, uMouseK, uParty;
uniform vec3 uClick;
uniform vec3 uPal[20];
uniform float uVeil[4];
uniform float uEdge[4];

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0., a = .5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; }
  return v;
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) * (uCss / uRes);
  float mn = min(uCss.x, uCss.y);
  vec2 p = px / mn;

  vec2 d = p - uMouse / mn;
  float g = exp(-dot(d, d) * 7.) * uMouseK;
  p += vec2(-d.y, d.x) * g * 1.6 - d * g * .5;

  vec2 dc = px / mn - uClick.xy / mn;
  float rc = length(dc), front = uClick.z * .75;
  float rip = sin(34. * (rc - front)) * exp(-9. * abs(rc - front)) * exp(-uClick.z * 1.3);
  p += normalize(dc + 1e-4) * rip * .06;

  p.y += uScroll / mn * .32;
  float t = uTime * .055;
  vec2 q = vec2(fbm(p * 1.25 + vec2(0., t)), fbm(p * 1.25 + vec2(5.2, 1.7 - t)));
  vec2 w = vec2(fbm(p * 1.05 + 3. * q + vec2(1.7, 9.2) + t * .8), fbm(p * 1.05 + 3. * q + vec2(8.3, 2.8) - t * .6));
  float a = fbm(p + 2.6 * w);
  float b = length(w);

  float yy = px.y + (noise(vec2(px.x * .0045, uTime * .22)) - .5) * 70. + sin(px.x * .012 + uTime * .8) * 9.;
  vec3 col = vec3(0.);
  float glow = 0.;
  for (int i = 0; i < 4; i++) {
    vec3 c = mix(uPal[i * 5], uPal[i * 5 + 1], smoothstep(.3, .72, a));
    c = mix(c, uPal[i * 5 + 2], smoothstep(.68, 1.08, b + q.y * .35));
    c = mix(c, uPal[i * 5 + 3], smoothstep(.56, .8, q.x * .6 + a * .55) * .9);
    c = mix(c, uPal[i * 5 + 4], uVeil[i]);
    float e = yy - uEdge[i];
    col = mix(col, c, smoothstep(-1.5, 1.5, e));
    glow += exp(-abs(e) * .16);
  }
  col += glow * .07;
  col += rip * .12;
  if (uParty > .5) col = col.gbr * .6 + col * .4 + .12 * sin(uTime * 3. + p.xyx * 6.);
  vec2 v = px / uCss - .5;
  col *= 1. - dot(v, v) * .28;
  gl_FragColor = vec4(col, 1.);
}`;

  function initGL() {
    if (!gl) return false;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return false; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    U = {};
    for (const n of ['uRes', 'uCss', 'uMouse', 'uTime', 'uScroll', 'uMouseK', 'uParty', 'uClick', 'uPal', 'uVeil', 'uEdge']) U[n] = gl.getUniformLocation(prog, n);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('gl'); U = null; });
    return true;
  }

  function resize() {
    const w = innerWidth, h = innerHeight;
    let s = Math.min(devicePixelRatio || 1, 2) * 0.5;
    const budget = 900000;
    if (w * h * s * s > budget) s = Math.sqrt(budget / (w * h));
    canvas.width = Math.max(2, Math.round(w * s)); canvas.height = Math.max(2, Math.round(h * s));
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
  }

  const pal = new Float32Array(60), veil = new Float32Array(4), edge = new Float32Array(4);
  let current = null, topBand = null;
  const t0 = performance.now();
  let clock = 0, last = t0;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!still) clock += dt * (party ? 5 : 1);
    const vh = innerHeight;

    // Which bands are on screen, and where their top edges sit.
    let n = 0, mid = null, top = null;
    for (const el of bands) {
      if (el.hidden) continue;
      const r = el.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= vh) continue;
      if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) mid = el;
      if (r.top <= 34 && r.bottom > 34) top = el;
      if (n < 4) {
        const th = THEMES[el.dataset.theme] || THEMES.hero;
        pal.set(th.rgb, n * 5 * 3); veil[n] = th.veil; edge[n] = n === 0 ? -1e5 : r.top;
        n++;
      }
    }
    for (let i = n; i < 4; i++) edge[i] = 1e5;
    if (mid && mid !== current) { current = mid; onBand(mid); }
    if (top && top !== topBand) {   // the header takes the ink and ground of the band under it
      topBand = top;
      root.style.setProperty('--nav-ink', getComputedStyle(top).getPropertyValue('--ink'));
      root.style.setProperty('--nav-bg', (THEMES[top.dataset.theme] || THEMES.hero).base);
    }

    pointer.sx += (pointer.x - pointer.sx) * 0.08; pointer.sy += (pointer.y - pointer.sy) * 0.08;
    pointer.k += ((fine && !still ? 1 : 0) - pointer.k) * 0.03;

    if (U) {
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform2f(U.uCss, innerWidth, vh);
      gl.uniform2f(U.uMouse, pointer.sx, pointer.sy);
      gl.uniform1f(U.uMouseK, pointer.k);
      gl.uniform1f(U.uTime, clock + 12);
      gl.uniform1f(U.uScroll, scrollY);
      gl.uniform1f(U.uParty, party);
      gl.uniform3f(U.uClick, click.x, click.y, still ? 100 : (now - click.t) / 1000);
      gl.uniform3fv(U.uPal, pal); gl.uniform1fv(U.uVeil, veil); gl.uniform1fv(U.uEdge, edge);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    tiltStep();
  }

  if (initGL()) root.classList.add('gl');
  resize();
  addEventListener('resize', resize);

  /* ── Side dots follow the band in the middle of the screen ── */
  const dots = $('.dots');
  function buildDots() {
    if (!dots) return;
    dots.innerHTML = '';
    if ($$('.world').filter((w) => !w.hidden).length < 2) return;
    $$('.world').filter((w) => !w.hidden).forEach((w) => {
      const a = document.createElement('a');
      a.href = '#' + w.id; a.dataset.for = w.id;
      a.innerHTML = `<span>${w.dataset.name}</span>`;
      a.setAttribute('aria-label', w.dataset.name);
      dots.append(a);
    });
  }
  function onBand(el) {
    if (dots) $$('a', dots).forEach((a) => a.classList.toggle('is-active', a.dataset.for === el.id));
    root.style.setProperty('--mid-ink', getComputedStyle(el).getPropertyValue('--ink'));
    const m = $('meta[name="theme-color"]');
    if (m) m.content = (THEMES[el.dataset.theme] || THEMES.hero).base;
  }

  /* ── Pointer: liquid swirl, click ripple, cursor companion, device tilt ── */
  const cursor = $('.cursor');
  addEventListener('pointermove', (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    if (fine) {
      cursor.classList.add('is-on');
      cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      cursor.classList.toggle('is-hover', !!e.target.closest('a, button, .device'));
    }
  }, { passive: true });
  addEventListener('pointerdown', (e) => { click.x = e.clientX; click.y = e.clientY; click.t = performance.now(); }, { passive: true });
  document.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));

  const tilts = $$('.tilt').map((el) => {
    const world = el.closest('.world');
    const rest = world.classList.contains('world--poster') ? 0 : world.classList.contains('world--flip') ? 9 : -9;
    return { el, world, rest, rx: 4, ry: rest, tx: 4, ty: rest };
  });
  if (fine) {
    for (const t of tilts) {
      t.world.addEventListener('pointermove', (e) => {
        const r = t.el.getBoundingClientRect();
        const nx = (e.clientX - (r.left + r.width / 2)) / innerWidth, ny = (e.clientY - (r.top + r.height / 2)) / innerHeight;
        if (still) return;
        t.ty = nx * 34; t.tx = -ny * 24;
      });
      t.world.addEventListener('pointerleave', () => { t.ty = t.rest; t.tx = 4; });
    }
  }
  function tiltStep() {
    for (const t of tilts) {
      if (Math.abs(t.tx - t.rx) + Math.abs(t.ty - t.ry) < 0.01 && t.done) continue;
      t.rx += (t.tx - t.rx) * 0.07; t.ry += (t.ty - t.ry) * 0.07; t.done = true;
      t.el.style.setProperty('--rx', t.rx.toFixed(2) + 'deg'); t.el.style.setProperty('--ry', t.ry.toFixed(2) + 'deg');
    }
  }

  /* ── Smooth scroll + render loop ── */
  let lenis = null;
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.ticker.add((time) => { if (lenis) lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  function smooth(on) {
    if (on && !lenis && hasGsap && typeof Lenis !== 'undefined') { lenis = new Lenis({ lerp: 0.11 }); lenis.on('scroll', ScrollTrigger.update); }
    if (!on && lenis) { lenis.destroy(); lenis = null; }
  }

  /* ── Motion switch: stops the liquid, the smooth scroll and the pointer effects ── */
  const motionBtn = $('.nav__motion');
  function setStill(v, save) {
    still = v; root.classList.toggle('still', still); smooth(!still);
    if (motionBtn) motionBtn.setAttribute('aria-label', still ? 'Play motion' : 'Pause motion');
    if (save) { try { localStorage.setItem('motion', still ? 'off' : 'on'); } catch {} }
  }
  setStill(still, false);
  if (motionBtn) motionBtn.addEventListener('click', () => { setStill(!still, true); toast(still ? 'Motion paused' : 'Motion on'); });
  {
  }
  (function loop(now) { if (!document.hidden) frame(now); requestAnimationFrame(loop); })(performance.now());

  const scrollToEl = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.4 });
    else target.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
    if (target.tabIndex === -1) target.focus({ preventScroll: true });
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault(); scrollToEl(target); history.replaceState(null, '', a.getAttribute('href'));
  });

  /* ── Platform filter ── */
  const worlds = $$('.world');
  function applyFilter(f) {
    $$('.filter__btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === f)));
    const shown = worlds.filter((w) => { w.hidden = !(f === 'all' || w.dataset.platform.split(' ').includes(f)); return !w.hidden; });
    shown.forEach((w, i) => { const c = $('.count', w); if (c) c.textContent = shown.length < 2 ? '' : `${String(i + 1).padStart(2, '0')} / ${String(shown.length).padStart(2, '0')}`; });
    buildDots(); current = null;
    if (hasGsap) ScrollTrigger.refresh();
    return shown;
  }
  $$('.filter__btn').forEach((b) => b.addEventListener('click', () => {
    const shown = applyFilter(b.dataset.filter);
    toast(`${shown.length} ${shown.length === 1 ? 'game' : 'games'} on ${b.dataset.filter === 'all' ? 'every platform' : b.dataset.filter}`);
    if (shown[0]) setTimeout(() => scrollToEl(shown[0]), 60);
  }));
  applyFilter('all');

  /* ── Toast, copy, party ── */
  const toastEl = $('.toast'); let toastT;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2200); }
  $('#copy')?.addEventListener('click', async () => {
    const mail = $('#mail').textContent;
    try { await navigator.clipboard.writeText(mail); toast('Address copied'); }
    catch { const r = document.createRange(); r.selectNodeContents($('#mail')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Selected. Press copy'); }
  });
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let ki = 0;
  addEventListener('keydown', (e) => {
    ki = e.key === KONAMI[ki] ? ki + 1 : (e.key === KONAMI[0] ? 1 : 0);
    if (ki === KONAMI.length) { ki = 0; party = party ? 0 : 1; toast(party ? 'Cheat accepted: party mode' : 'Party over'); }
  });

  /* ── Choreography ── */
  if (!hasGsap || still) return;

  // Hero: letters land one by one.
  if ($('.hero')) {
  gsap.from('.hero__title .ch', { yPercent: 110, rotate: () => gsap.utils.random(-14, 14), opacity: 0, duration: 1.1, ease: 'back.out(1.5)', stagger: 0.055, delay: 0.15, clearProps: 'transform,opacity' });
  gsap.from('.hero__app', { scale: 0, rotate: -40, duration: 0.8, ease: 'back.out(2.4)', delay: 0.95 });
  gsap.from('.hero .eyebrow, .hero__lead, .hero__cta, .hero__hint', { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.7 });
  gsap.to('.hero__title', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  }

  // Anything marked data-reveal rises in as it enters the screen.
  $$('[data-reveal]').forEach((el) => gsap.from(el, { y: 50, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 86%' } }));

  // Magnetic buttons.
  if (fine) {
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.4, duration: 0.4, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' }));
    });
  }

  if ($('.lobby__in')) gsap.from('.lobby__in > *', { y: 50, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '.lobby__in', start: 'top 82%' } });

  const mm = gsap.matchMedia();
  worlds.forEach((w) => {
    const flip = w.classList.contains('world--flip');
    gsap.from($$('.world__copy > *', w), { y: 46, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07, scrollTrigger: { trigger: w, start: 'top 62%' } });
    gsap.from($$('.device, .poster', w), { y: 140, opacity: 0, scale: 0.86, duration: 1.3, ease: 'expo.out', stagger: 0.14, scrollTrigger: { trigger: w, start: 'top 68%' } });
    gsap.fromTo($('.world__ghost', w), { xPercent: flip ? -35 : 8 }, { xPercent: flip ? 8 : -35, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    mm.add('(min-width: 861px)', () => {
      gsap.fromTo($('.world__stage', w), { y: 90 }, { y: -90, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: 0.4 } });
    });
  });

  gsap.from('.contact__in > *', { y: 60, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: '.contact', start: 'top 60%' } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
