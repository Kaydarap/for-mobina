import '@fontsource/great-vibes/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import './style.css';

const NAME = 'Mobina';
const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const RM = mq.matches;
const params = new URLSearchParams(location.search);

const $ = (s) => document.querySelector(s);
const body = document.body;
const stage = $('#stage'), tap = $('#tap'), hint = $('#hint'), nameEl = $('#name'), finalEl = $('#final'), replay = $('#replay');

// Build the letters once.
const pen = nameEl.querySelector('.pen');
[...NAME].forEach((ch, i) => {
  const s = document.createElement('span');
  s.className = 'l';
  s.textContent = ch;
  s.style.setProperty('--i', i);
  s.setAttribute('aria-hidden', 'true');
  nameEl.insertBefore(s, pen);
});

let engine = null, state = 'boot', timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const setLayout = ({ heartBottom }) => {
  document.documentElement.style.setProperty('--hint-top', `${Math.round(heartBottom + 22)}px`);
};

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) {
    return false;
  }
}

async function useFallback() {
  const { createFallback } = await import('./fallback.js');
  body.classList.add('lite');
  return createFallback(stage, { RM, onLayout: setLayout });
}

async function boot() {
  if (!params.has('lite') && hasWebGL()) {
    try {
      const { createHeart3D } = await import('./heart3d.js');
      engine = createHeart3D(stage, { RM, onLayout: setLayout, onLost: recoverFromContextLoss });
    } catch (e) {
      console.warn('WebGL scene failed, using fallback', e);
      engine = null;
      stage.innerHTML = '';
    }
  }
  if (!engine) engine = await useFallback();
  // Don't let a slow font swap mid-animation.
  try { await Promise.race([document.fonts.load('80px "Great Vibes"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
  start();
}

async function recoverFromContextLoss() {
  const was = state;
  try { engine && engine.destroy(); } catch (e) {}
  engine = await useFallback();
  if (was === 'intro') engine.intro();
  else { engine.intro(); engine.reveal({ skip: true }); }
}

function start() {
  clearTimers();
  state = 'intro';
  body.classList.remove('revealed', 'intro');
  nameEl.classList.remove('write', 'done');
  finalEl.classList.remove('msg');
  replay.classList.remove('show');
  replay.tabIndex = -1;
  hint.classList.remove('show');
  tap.hidden = false;
  void body.offsetWidth; // restart CSS transitions
  body.classList.add('intro');
  engine.intro();
  later(() => hint.classList.add('show'), RM ? 900 : 3000);
  window.__state = state;
}

function reveal() {
  if (state !== 'intro') return;
  state = 'reveal';
  window.__state = state;
  tap.hidden = true;
  hint.classList.remove('show');
  try { navigator.vibrate && navigator.vibrate([14, 70, 26]); } catch (e) {}
  engine.reveal();
  body.classList.add('revealed');
  const t0 = RM ? 350 : 950;
  later(() => nameEl.classList.add('write'), t0);
  later(() => nameEl.classList.add('done'), t0 + (RM ? 1500 : 2600));
  later(() => finalEl.classList.add('msg'), t0 + (RM ? 900 : 2200));
  later(() => {
    replay.classList.add('show');
    replay.tabIndex = 0;
    state = 'final';
    window.__state = state;
  }, t0 + (RM ? 1800 : 4200));
}

tap.addEventListener('click', reveal);
replay.addEventListener('click', () => { if (state === 'final') start(); });

// Block pinch / double-tap zoom gestures that iOS ignores user-scalable for.
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

boot();
