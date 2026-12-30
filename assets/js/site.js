/* makecool.app — liquid backdrops, per-section palettes, scroll choreography. No build step. */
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
    outroll:    { c: ['#e6dcc0', '#d9c79a', '#f3ecd8', '#e9b56a'], base: '#e6dcc0', veil: 0.4 },
    doublepals: { c: ['#5f43b8', '#7c5cd6', '#43309a', '#b565d9'], base: '#5f43b8', veil: 0.62 },
    'dp-mint':  { c: ['#cfeee2', '#bfe3f0', '#e4dcfb', '#f6f1c9'], base: '#cfeee2', veil: 0.4 },
    'dp-plum':  { c: ['#24164f', '#3a2580', '#5a2b8a', '#1d3a6e'], base: '#24164f', veil: 0.6 },
    'dp-lilac': { c: ['#e6dcfa', '#d5c8f5', '#f7f0ff', '#ffe3ef'], base: '#e6dcfa', veil: 0.4 },
    spinbloom:  { c: ['#0e3f44', '#14705f', '#1a2f66', '#3f9a4a'], base: '#0e3f44', veil: 0.6 },
    'sb-leaf':  { c: ['#dff1c6', '#c9eccf', '#f3f7c9', '#cfe9f0'], base: '#dff1c6', veil: 0.4 },
    'sb-space': { c: ['#1d1642', '#3b2563', '#16306a', '#5a2a6a'], base: '#1d1642', veil: 0.6 },
    'sb-petal': { c: ['#fbe3ec', '#f6d3e6', '#fff1e0', '#e9dcfb'], base: '#fbe3ec', veil: 0.4 },
    oneboo:     { c: ['#17173a', '#2d2d6e', '#4a3fa0', '#2f8f86'], base: '#17173a', veil: 0.66 },
    'ob-lamp':  { c: ['#fde9c9', '#ffd9a8', '#fff5dc', '#f3cfe6'], base: '#fde9c9', veil: 0.4 },
    'ob-hotel': { c: ['#3a1838', '#5a2450', '#2a1b55', '#7a2f4a'], base: '#3a1838', veil: 0.6 },
    'ob-mint':  { c: ['#d6f5ea', '#c2ecf0', '#e6e2fb', '#f1f6cf'], base: '#d6f5ea', veil: 0.4 },
    'ob-night': { c: ['#101028', '#1f1f55', '#33206a', '#14403f'], base: '#101028', veil: 0.62 },
    halfzoo:    { c: ['#f29b7b', '#f7b48c', '#ee8a78', '#f6c9a0'], base: '#f29b7b', veil: 0.42 },
    'hz-paper': { c: ['#fcf5e0', '#f6ead0', '#fffaf0', '#f9e2d6'], base: '#fcf5e0', veil: 0.45 },
    'hz-night': { c: ['#171a45', '#33326b', '#123a52', '#3a2a6e'], base: '#171a45', veil: 0.6 },
    'hz-wash':  { c: ['#d9d2f6', '#c9dcf7', '#f3d6ea', '#e9e4fb'], base: '#d9d2f6', veil: 0.38 },
    'hz-teal':  { c: ['#14465a', '#1d5f70', '#1c2f66', '#2a6a5e'], base: '#14465a', veil: 0.6 },
    paperfling: { c: ['#9ad6f2', '#7cc6ee', '#c9ecfb', '#b8e6c0'], base: '#9ad6f2', veil: 0.4 },
    'pf-lawn':  { c: ['#1f6b3a', '#2f8a45', '#155a3f', '#5fae4a'], base: '#1f6b3a', veil: 0.6 },
    'pf-paper': { c: ['#f6f0df', '#ece3c8', '#fffaf0', '#e9dcc4'], base: '#f6f0df', veil: 0.45 },
    'pf-road':  { c: ['#27365a', '#34497a', '#1c2a4a', '#3f6a7a'], base: '#27365a', veil: 0.6 },
    'pf-sand':  { c: ['#f3e2b3', '#f7d99a', '#fbf0d2', '#cfe9f0'], base: '#f3e2b3', veil: 0.4 },
    'or-sand':  { c: ['#e6dcc0', '#d9c79a', '#f3ecd8', '#e9b56a'], base: '#e6dcc0', veil: 0.4 },
    'or-sea':   { c: ['#123f57', '#1c6a8c', '#0d2c40', '#35a3c9'], base: '#123f57', veil: 0.64 },
    'or-night': { c: ['#14120d', '#2b2619', '#1d2740', '#5a3a14'], base: '#14120d', veil: 0.55 },
    gumluck:    { c: ['#b9ead9', '#a5e0d6', '#d8f4e6', '#f7c6dc'], base: '#b9ead9', veil: 0.4 },
    'gl-ground': { c: ['#23265c', '#34387e', '#1a1c48', '#5a2a6a'], base: '#23265c', veil: 0.6 },
    'gl-peach': { c: ['#fbe3c2', '#f9d3ae', '#fff2dc', '#f7cfe0'], base: '#fbe3c2', veil: 0.4 },
    'gl-cinema': { c: ['#3b1746', '#57225f', '#2a1b55', '#7a2f5a'], base: '#3b1746', veil: 0.6 },
    squarewheels: { c: ['#b12f29', '#c9432d', '#8f2330', '#d9662f'], base: '#b12f29', veil: 0.58 },
    'sw-night': { c: ['#16204a', '#24367a', '#101a3a', '#3a2a6e'], base: '#16204a', veil: 0.6 },
    'sw-day':   { c: ['#cdeaf7', '#b8e0f5', '#e6f6fb', '#d6f0d0'], base: '#cdeaf7', veil: 0.4 },
    'sw-dusk':  { c: ['#3b1e5c', '#7b3579', '#2a1848', '#c8506a'], base: '#3b1e5c', veil: 0.6 },
    sunnygloomy: { c: ['#3f4a6e', '#56628c', '#2e3757', '#7a6f9a'], base: '#3f4a6e', veil: 0.6 },
    'sg-sky':   { c: ['#cfeeff', '#b6e2fb', '#eaf8ff', '#fff0c2'], base: '#cfeeff', veil: 0.4 },
    'sg-rain':  { c: ['#1f2540', '#333c66', '#161a30', '#3f4a6e'], base: '#1f2540', veil: 0.6 },
    'sg-meadow': { c: ['#dcf3c8', '#c9eccf', '#f1f8cf', '#cfeaf0'], base: '#dcf3c8', veil: 0.4 },
    castle:     { c: ['#14112e', '#2b3bff', '#b3402a', '#ff8a3d'], base: '#14112e', veil: 0.54 },
    raccoon:    { c: ['#bfe6fb', '#7fcdf7', '#fff1cf', '#ffd35a'], base: '#bfe6fb', veil: 0.35 },
    barber:     { c: ['#8fdccb', '#5fc9b4', '#fff3df', '#ffb59a'], base: '#8fdccb', veil: 0.35 },
    torches:    { c: ['#100c08', '#3b2413', '#8a2f0c', '#ff8f2a'], base: '#100c08', veil: 0.57 },
    sugar:      { c: ['#f6d3f1', '#d9c2ff', '#fff3e2', '#a9ecd2'], base: '#f6d3f1', veil: 0.3 },
    contact:    { c: ['#ffb21e', '#ff7a3d', '#ffe07a', '#ff4f8b'], base: '#ffb21e', veil: 0.3 },
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  for (const t of Object.values(THEMES)) t.rgb = [...t.c, t.base].flatMap(hex);

  const pointer = { x: innerWidth * 0.7, y: innerHeight * 0.35, sx: innerWidth * 0.7, sy: innerHeight * 0.35, k: 0 };
  const click = { x: 0, y: 0, t: -100 };
  let party = 0;

  /* ── Liquid ──
     Every band carries a backdrop of its own: a box cut along the wave, with a viewport-fixed canvas inside.
     The box belongs to the page, so the seam between two bands is moved by the browser's own scrolling and
     stays glued to the content even where scrolling runs off the main thread (phones, tablets, motion off).
     Script only repaints the liquid and reshapes the wave. Never draw anything that has to line up with
     the content from a scroll position read in script: it arrives a frame or two late and the seam shakes. */
  const SEAM = 48;        // px a backdrop reaches past its band, the wave lives inside this margin
  const POOL = 4;         // canvases alive at once: one per band near the screen
  const BUDGET = 700000;  // pixels per canvas
  root.style.setProperty('--seam', SEAM + 'px');

  const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
  const FRAG = `
precision highp float;
uniform vec2 uRes, uCss, uMouse;
uniform float uTime, uScroll, uMouseK, uParty, uVeil;
uniform vec3 uClick;
uniform vec3 uPal[5];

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

  vec3 col = mix(uPal[0], uPal[1], smoothstep(.3, .72, a));
  col = mix(col, uPal[2], smoothstep(.68, 1.08, b + q.y * .35));
  col = mix(col, uPal[3], smoothstep(.56, .8, q.x * .6 + a * .55) * .9);
  col = mix(col, uPal[4], uVeil);
  col += rip * .12;
  if (uParty > .5) col = col.gbr * .6 + col * .4 + .12 * sin(uTime * 3. + p.xyx * 6.);
  vec2 v = px / uCss - .5;
  col *= 1. - dot(v, v) * .28;
  gl_FragColor = vec4(col, 1.);
}`;

  // One canvas with its own WebGL context. It paints the whole viewport in the palette of the band it is lent to.
  function makeRenderer() {
    const canvas = document.createElement('canvas');
    canvas.className = 'liquid__gl';
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const r = { canvas, gl, U: null, band: null, cw: 0, ch: 0, sig: '' };
    const setup = () => {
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
      r.U = {};
      for (const n of ['uRes', 'uCss', 'uMouse', 'uTime', 'uScroll', 'uMouseK', 'uParty', 'uClick', 'uPal', 'uVeil']) r.U[n] = gl.getUniformLocation(prog, n);
      r.cw = r.ch = 0; r.sig = '';
      return true;
    };
    if (!setup()) return null;
    // A lost context leaves the band on its flat colour until the browser hands the context back.
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); r.U = null; canvas.style.visibility = 'hidden'; });
    canvas.addEventListener('webglcontextrestored', () => { if (setup()) canvas.style.visibility = ''; });
    return r;
  }

  const bands = $$('[data-theme]').map((el, i) => {
    const th = THEMES[el.dataset.theme] || THEMES.hero;
    return { el, i, th, rgb: new Float32Array(th.rgb), clip: null, rim: null, r: null, on: false, first: false, top: 0, bottom: 0, wave: '' };
  });
  const pool = [];
  {
    const r = makeRenderer();
    if (r) {
      pool.push(r);
      const second = bands.length > 1 && makeRenderer();   // the band below the fold is one flick away
      if (second) pool.push(second);
      root.classList.add('gl');
      for (const b of bands) {
        const back = document.createElement('div');
        back.className = 'liquid'; back.setAttribute('aria-hidden', 'true');
        back.innerHTML = '<div class="liquid__clip"></div><svg class="liquid__rim"><path/></svg>';
        b.back = back; b.clip = back.firstChild; b.rim = back.lastChild.firstChild;
        b.el.prepend(back);
      }
    }
  }
  // The first band on the page has a flat top, the last one a flat bottom; the rest meet along the wave.
  function markEnds() {
    const shown = bands.filter((b) => !b.el.hidden);
    shown.forEach((b, i) => {
      b.first = i === 0; b.wave = '';
      if (!b.back) return;
      b.back.classList.toggle('is-first', i === 0); b.back.classList.toggle('is-last', i === shown.length - 1);
      if (b.first) { b.clip.style.clipPath = ''; b.rim.removeAttribute('d'); }
    });
  }
  markEnds();

  // The wave of a seam: the same curve the shader used to draw, now handed to CSS as a clip shape.
  const fract = (x) => x - Math.floor(x);
  const hash2 = (x, y) => { x = fract(x * 123.34); y = fract(y * 456.21); const d = x * (x + 45.32) + y * (y + 45.32); return fract((x + d) * (y + d)); };
  const noise2 = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const top = hash2(ix, iy) + (hash2(ix + 1, iy) - hash2(ix, iy)) * ux;
    const bot = hash2(ix, iy + 1) + (hash2(ix + 1, iy + 1) - hash2(ix, iy + 1)) * ux;
    return top + (bot - top) * uy;
  };
  function waveShape(width, t) {
    let poly = '', d = '';
    for (let x = 0; ; x += 12) {
      const y = (SEAM - (noise2(x * 0.0045, t * 0.22) - 0.5) * 70 - Math.sin(x * 0.012 + t * 0.8) * 9).toFixed(1);
      poly += `${x}px ${y}px,`; d += `${x ? 'L' : 'M'}${x} ${y}`;
      if (x >= width) break;
    }
    return { poly: `polygon(${poly}100% 100%,0 100%)`, d };
  }

  function paint(r, now) {
    const b = r.band, gl = r.gl, c = r.canvas;
    const cw = c.clientWidth, ch = c.clientHeight;
    if (!r.U || !cw || !ch) return;
    if (cw !== r.cw || ch !== r.ch) {   // the canvas is as tall as the largest viewport, so a sliding toolbar does not resize it
      let s = Math.min(devicePixelRatio || 1, 2) * 0.5;
      if (cw * ch * s * s > BUDGET) s = Math.sqrt(BUDGET / (cw * ch));
      c.width = Math.max(2, Math.round(cw * s)); c.height = Math.max(2, Math.round(ch * s));
      gl.viewport(0, 0, c.width, c.height);
      r.cw = cw; r.ch = ch; r.sig = '';
    }
    // Paint only the strip the band can show, with room for the scroll to run ahead of this frame.
    const room = Math.max(240, ch * 0.3), k = c.height / ch;
    const y0 = Math.max(0, b.top - SEAM - room), y1 = Math.min(ch, b.bottom + SEAM + room);
    if (y1 <= y0) return;
    const sy = Math.floor((ch - y1) * k), sh = Math.min(c.height, Math.ceil((ch - y0) * k)) - sy;
    if (still && pointer.k < 0.002) {   // nothing moves: repaint only when the scroll or the band changes
      const sig = `${b.i}|${scrollY}|${sy}|${sh}|${party}`;
      if (sig === r.sig) return;
      r.sig = sig;
    } else r.sig = '';
    gl.disable(gl.SCISSOR_TEST);
    if (sy > 0 || sh < c.height) {
      gl.clearColor(b.rgb[12], b.rgb[13], b.rgb[14], 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, sy, c.width, sh);
    }
    const U = r.U;
    gl.uniform2f(U.uRes, c.width, c.height);
    gl.uniform2f(U.uCss, cw, ch);
    gl.uniform2f(U.uMouse, pointer.sx, pointer.sy);
    gl.uniform1f(U.uMouseK, pointer.k);
    gl.uniform1f(U.uTime, clock + 12);
    gl.uniform1f(U.uScroll, scrollY);
    gl.uniform1f(U.uParty, party);
    gl.uniform3f(U.uClick, click.x, click.y, still ? 100 : (now - click.t) / 1000);
    gl.uniform3fv(U.uPal, b.rgb); gl.uniform1f(U.uVeil, b.th.veil);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let current = null, topBand = null;
  const t0 = performance.now();
  let clock = 0, last = t0;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!still) clock += dt * (party ? 5 : 1);
    const vh = Math.max(innerHeight, pool.length ? pool[0].ch : 0), near = Math.max(240, vh * 0.3) + SEAM;

    // Which bands are on screen or about to be.
    let mid = null, top = null;
    for (const b of bands) {
      b.on = false;
      if (b.el.hidden) continue;
      const r = b.el.getBoundingClientRect();
      if (r.bottom + near <= 0 || r.top - near >= vh) continue;
      b.on = true; b.top = r.top; b.bottom = r.bottom;
      if (r.top <= innerHeight * 0.5 && r.bottom > innerHeight * 0.5) mid = b.el;
      if (r.top <= 34 && r.bottom > 34) top = b.el;
    }
    if (mid && mid !== current) { current = mid; onBand(mid); }
    if (top && top !== topBand) {   // the header takes the ink and ground of the band under it
      topBand = top;
      root.style.setProperty('--nav-ink', getComputedStyle(top).getPropertyValue('--ink'));
      root.style.setProperty('--nav-bg', (THEMES[top.dataset.theme] || THEMES.hero).base);
    }

    pointer.sx += (pointer.x - pointer.sx) * 0.08; pointer.sy += (pointer.y - pointer.sy) * 0.08;
    pointer.k += ((fine && !still ? 1 : 0) - pointer.k) * 0.03;

    if (pool.length) {
      // Lend a canvas to every band near the screen, taking them back from the bands that left.
      for (const r of pool) if (r.band && !r.band.on) { r.band.r = null; r.band = null; }
      const width = root.clientWidth, key = `${width}:${clock}`;
      let shape = null;
      for (const b of bands) {
        if (!b.on) continue;
        if (!b.r) {
          let r = pool.find((x) => !x.band);
          if (!r && pool.length < POOL && (r = makeRenderer())) pool.push(r);
          if (r) { r.band = b; b.r = r; r.sig = ''; b.clip.prepend(r.canvas); }
        }
        if (!b.first && b.wave !== key) {
          shape = shape || waveShape(width, clock + 12);
          b.clip.style.clipPath = shape.poly; b.rim.setAttribute('d', shape.d); b.wave = key;
        }
        if (b.r) paint(b.r, now);
      }
    }
    tiltStep();
  }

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
    const base = (THEMES[el.dataset.theme] || THEMES.hero).base;
    const m = $('meta[name="theme-color"]');
    if (m) m.content = base;
    document.body.style.backgroundColor = base;   // what shows when the page is pulled past its end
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
    buildDots(); markEnds(); current = null;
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
  gsap.from('.hero .eyebrow, .hero__lead, .hero__cta', { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.7 });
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
