// Lightweight no-WebGL version: an SVG heart plus a 2D-canvas particle field.
import { heartSprite, petalSprite, glowSprite, glintSprite, HEART_TINTS } from './sprites.js';

const HEART_D = 'M12 21s-7.5-4.6-10-9.2C.3 8.5 2 4 6.2 4c2.3 0 3.8 1.4 5.8 3.6C14 5.4 15.5 4 17.8 4 22 4 23.7 8.5 22 11.8 19.5 16.4 12 21 12 21z';

export function createFallback(container, { RM = false, onLayout } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'fb';
  wrap.innerHTML = `
    <style>
      .fb, .fb canvas { position:absolute; inset:0; width:100%; height:100%; }
      .fb .halo { position:absolute; left:50%; top:46%; width:120vmin; height:120vmin; margin:-60vmin 0 0 -60vmin; border-radius:50%;
        background: radial-gradient(circle, rgba(255,150,180,.45), rgba(230,60,110,.14) 40%, transparent 68%); opacity:0; transition: opacity 2.4s ease .6s, transform 1.6s ease; }
      .fb.on .halo { opacity:1; }
      .fb.gone .halo { opacity:.6; transform: scale(1.25); }
      .fb .h { position:absolute; left:50%; top:46%; width:min(64vw, 46vh); aspect-ratio: 24 / 19; transform: translate(-50%,-50%) scale(.5); opacity:0;
        filter: drop-shadow(0 0 24px rgba(255,80,130,.55)) drop-shadow(0 18px 30px rgba(40,0,10,.5));
        transition: transform 3s cubic-bezier(.16,1,.3,1), opacity 2.4s ease; }
      .fb .h svg { width:100%; height:100%; display:block; overflow:visible; }
      .fb.on .h { transform: translate(-50%,-50%) scale(1); opacity:1; }
      .fb.on .h svg { animation: fbBeat 1.25s ease-in-out 3s infinite; transform-origin: 50% 55%; }
      .fb.pop .h { transition: transform .45s cubic-bezier(.3,1.6,.5,1); transform: translate(-50%,-50%) scale(1.2); }
      .fb.gone .h { transition: transform .7s cubic-bezier(.5,0,.9,.3), opacity .6s ease; transform: translate(-50%,-50%) scale(0) rotate(30deg); opacity:0; }
      @keyframes fbBeat { 8% { transform: scale(1.05) } 18% { transform: scale(1) } 27% { transform: scale(1.03) } 40% { transform: scale(1) } }
      @media (prefers-reduced-motion: reduce) {
        .fb .h { transform: translate(-50%,-50%) scale(1); transition: opacity 1.2s ease; }
        .fb.on .h svg { animation: none; }
        .fb.pop .h { transform: translate(-50%,-50%) scale(1); }
        .fb.gone .h { transform: translate(-50%,-50%) scale(1); transition: opacity .8s ease; }
      }
    </style>
    <div class="halo"></div>
    <canvas></canvas>
    <div class="h"><svg viewBox="0 3 24 19" aria-hidden="true">
      <defs>
        <radialGradient id="fbR" cx="38%" cy="34%" r="75%">
          <stop offset="0" stop-color="#ff6d8f"/><stop offset=".45" stop-color="#c3133d"/><stop offset="1" stop-color="#5a0418"/>
        </radialGradient>
        <radialGradient id="fbS" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <path d="${HEART_D}" fill="url(#fbR)"/>
      <path d="${HEART_D}" fill="none" stroke="#ff9fb7" stroke-opacity=".45" stroke-width=".25"/>
      <ellipse cx="7" cy="8" rx="2.6" ry="1.2" transform="rotate(-35 7 8)" fill="url(#fbS)"/>
      <ellipse cx="16.8" cy="7" rx="1" ry=".5" transform="rotate(20 16.8 7)" fill="url(#fbS)" opacity=".7"/>
    </svg></div>`;
  container.appendChild(wrap);

  const cv = wrap.querySelector('canvas');
  const g = cv.getContext('2d');
  const heartEl = wrap.querySelector('.h');
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  let W = 1, H = 1;

  const sprites = {
    hearts: HEART_TINTS.map((c) => heartSprite(96, [lighten(c), c])),
    petal: petalSprite(96),
    gold: glowSprite(48),
    glint: glintSprite(64),
  };

  function resize() {
    W = container.clientWidth || innerWidth;
    H = container.clientHeight || innerHeight;
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    const r = heartEl.getBoundingClientRect();
    const fullH = Math.min(W * 0.64, H * 0.46) * (19 / 24);
    onLayout && onLayout({ heartBottom: H * 0.46 + fullH / 2 + 6 || r.bottom });
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  let parts = [], ambient = [], glints = [], raf = 0, last = 0, alive = true, ambFade = 0, mode = 'intro', t = 0;

  function makeGlints() {
    glints = Array.from({ length: RM ? 18 : 40 }, () => ({ x: Math.random(), y: Math.random(), s: 6 + Math.random() * 14, p: Math.random() * 10, sp: 0.8 + Math.random() * 2 }));
  }
  function makeAmbient() {
    ambient = Array.from({ length: RM ? 8 : 18 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: 10 + Math.random() * 16, sp: RM ? 0.004 : 0.02 + Math.random() * 0.025, seed: Math.random() * 10, img: sprites.hearts[i % sprites.hearts.length] }));
  }
  makeGlints(); makeAmbient();

  function burst() {
    const cx = W / 2, cy = H * 0.46, m = Math.min(W, H);
    const k = RM ? 0.25 : 1;
    const add = (n, f) => { for (let i = 0; i < Math.round(n * k); i++) parts.push(f(i)); };
    const dir = () => { const a = Math.random() * Math.PI * 2, v = (0.35 + Math.random() * 0.9) * m * (RM ? 0.5 : 1.25); return [Math.cos(a) * v, Math.sin(a) * v - m * 0.08]; };
    add(46, (i) => { const [vx, vy] = dir(); return { kind: 'heart', img: sprites.hearts[i % sprites.hearts.length], x: cx, y: cy, vx, vy, g: -m * 0.05, s: m * (0.04 + Math.random() * 0.06), r: Math.random() * 6, vr: (Math.random() - 0.5) * 2, life: 5 + Math.random() * 2.5, age: 0 }; });
    add(38, () => { const [vx, vy] = dir(); return { kind: 'petal', img: sprites.petal, x: cx, y: cy, vx, vy, g: m * 0.07, s: m * (0.05 + Math.random() * 0.05), r: Math.random() * 6, vr: (Math.random() - 0.5) * 3, f: Math.random() * 6, vf: 2 + Math.random() * 3, life: 5 + Math.random() * 2, age: 0 }; });
    add(140, () => { const [vx, vy] = dir(); return { kind: 'gold', img: sprites.gold, x: cx, y: cy, vx: vx * 1.2, vy: vy * 1.2, g: m * 0.01, s: m * (0.01 + Math.random() * 0.025), life: 2.5 + Math.random() * 2, age: 0 }; });
  }

  function draw(dt) {
    t += dt;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.clearRect(0, 0, W, H);

    // twinkles
    g.globalCompositeOperation = 'lighter';
    const gOn = mode === 'intro' ? Math.min(1, Math.max(0, (t - 1.2) / 2)) : 0.8;
    for (const s of glints) {
      const tw = Math.pow(0.5 + 0.5 * Math.sin(t * s.sp + s.p), 4) * gOn;
      if (tw < 0.02) continue;
      g.globalAlpha = tw;
      const sz = s.s * (0.6 + 0.6 * tw);
      g.drawImage(sprites.glint, s.x * W - sz / 2, s.y * H - sz / 2, sz, sz);
    }

    // drifting hearts behind the name
    g.globalCompositeOperation = 'source-over';
    if (ambFade > 0) {
      for (const a of ambient) {
        a.y -= a.sp * dt;
        if (a.y < -0.05) { a.y = 1.05; a.x = Math.random(); }
        const edge = Math.min(1, a.y / 0.2, (1.05 - a.y) / 0.25);
        g.globalAlpha = Math.max(0, edge) * ambFade * 0.55;
        const x = a.x * W + Math.sin(t * 0.5 + a.seed) * 12;
        g.drawImage(a.img, x - a.s / 2, a.y * H - a.s / 2, a.s, a.s);
      }
    }

    // burst
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;
      if (p.age > p.life) { parts.splice(i, 1); continue; }
      const drag = Math.exp(-2.1 * dt);
      p.vx *= drag; p.vy *= drag;
      p.vy += p.g * dt;
      p.x += p.vx * dt + (p.kind === 'petal' ? Math.sin(p.age * 1.4 + p.r) * 12 * dt : 0);
      p.y += p.vy * dt;
      const a = Math.min(1, p.age / 0.08) * (1 - Math.max(0, (p.age - p.life * 0.5) / (p.life * 0.5)));
      g.globalCompositeOperation = p.kind === 'gold' ? 'lighter' : 'source-over';
      g.globalAlpha = Math.max(0, a);
      g.save();
      g.translate(p.x, p.y);
      if (p.vr) g.rotate(p.r + p.age * p.vr);
      if (p.kind === 'petal') g.scale(Math.max(0.18, Math.abs(Math.cos(p.f + p.age * p.vf))), 1);
      g.drawImage(p.img, -p.s / 2, -p.s / 2, p.s, p.s);
      g.restore();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (last || now)) / 1000, 1 / 20);
    last = now;
    if (mode === 'reveal') ambFade = Math.min(1, ambFade + dt / 2.5);
    draw(dt);
  }

  const timers = [];
  return {
    intro() {
      mode = 'intro'; t = 0; parts = []; ambFade = 0;
      timers.splice(0).forEach(clearTimeout);
      wrap.className = 'fb';
      void wrap.offsetWidth;
      requestAnimationFrame(() => wrap.classList.add('on'));
      if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
    },
    reveal({ skip = false } = {}) {
      mode = 'reveal';
      if (skip) { wrap.className = 'fb on gone'; ambFade = 1; return; }
      wrap.classList.add('pop');
      timers.push(setTimeout(() => { burst(); wrap.classList.add('gone'); }, RM ? 150 : 420));
    },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); wrap.remove(); },
  };
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
  const m = (c) => Math.round(c + (255 - c) * 0.55);
  return `rgb(${m(r)},${m(gg)},${m(b)})`;
}
