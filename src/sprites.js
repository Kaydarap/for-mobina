// Small procedurally drawn sprites shared by the WebGL scene and the 2D fallback.

const TAU = Math.PI * 2;

function canvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}

export function heartPath(g, k, steps = 96) {
  g.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * TAU;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    if (i === 0) g.moveTo(x * k, -y * k); else g.lineTo(x * k, -y * k);
  }
  g.closePath();
}

/** Glossy heart, drawn pale so it can be tinted per particle. */
export function heartSprite(size = 128, tint = null) {
  const [c, g] = canvas(size);
  const s = size;
  g.translate(s / 2, s / 2 + s * 0.035);
  const k = (s * 0.3) / 16;
  heartPath(g, k);
  const grd = g.createRadialGradient(-s * 0.1, -s * 0.12, s * 0.02, 0, 0, s * 0.42);
  if (tint) {
    grd.addColorStop(0, tint[0]);
    grd.addColorStop(1, tint[1]);
  } else {
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.55, '#f3e4e8');
    grd.addColorStop(1, '#c9a9b2');
  }
  g.fillStyle = grd;
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.beginPath();
  g.ellipse(-s * 0.13, -s * 0.11, s * 0.065, s * 0.032, -0.65, 0, TAU);
  g.fill();
  return c;
}

/** A rose petal with a soft notch and a faint vein. */
export function petalSprite(size = 128) {
  const [c, g] = canvas(size);
  const s = size;
  g.translate(s / 2, s / 2);
  g.beginPath();
  g.moveTo(0, s * 0.4);
  g.bezierCurveTo(s * 0.34, s * 0.22, s * 0.36, -s * 0.28, s * 0.12, -s * 0.38);
  g.quadraticCurveTo(0, -s * 0.3, -s * 0.12, -s * 0.38);
  g.bezierCurveTo(-s * 0.36, -s * 0.28, -s * 0.34, s * 0.22, 0, s * 0.4);
  g.closePath();
  const grd = g.createLinearGradient(0, s * 0.4, 0, -s * 0.4);
  grd.addColorStop(0, '#7a0a26');
  grd.addColorStop(0.35, '#c2244d');
  grd.addColorStop(0.8, '#ee6f8f');
  grd.addColorStop(1, '#f9b3c3');
  g.fillStyle = grd;
  g.fill();
  const sheen = g.createRadialGradient(-s * 0.08, -s * 0.1, 0, -s * 0.08, -s * 0.1, s * 0.3);
  sheen.addColorStop(0, 'rgba(255,230,235,0.45)');
  sheen.addColorStop(1, 'rgba(255,230,235,0)');
  g.fillStyle = sheen;
  g.fill();
  g.strokeStyle = 'rgba(90,0,25,0.25)';
  g.lineWidth = s * 0.008;
  g.beginPath();
  g.moveTo(0, s * 0.36);
  g.quadraticCurveTo(s * 0.03, 0, 0, -s * 0.28);
  g.stroke();
  return c;
}

/** Soft round glow. */
export function glowSprite(size = 128, stops = [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,236,200,0.85)'], [0.6, 'rgba(255,190,120,0.18)'], [1, 'rgba(255,190,120,0)']]) {
  const [c, g] = canvas(size);
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) grd.addColorStop(o, col);
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  return c;
}

/** Four-point glint for sparkles. */
export function glintSprite(size = 128) {
  const [c, g] = canvas(size);
  const h = size / 2;
  const glow = g.createRadialGradient(h, h, 0, h, h, h * 0.55);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.2, 'rgba(255,240,210,0.7)');
  glow.addColorStop(1, 'rgba(255,200,150,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, size, size);
  g.globalCompositeOperation = 'lighter';
  for (const [w, l] of [[size * 0.022, h * 0.95], [size * 0.012, h * 0.6]]) {
    for (let r = 0; r < 2; r++) {
      g.save();
      g.translate(h, h);
      g.rotate(r * Math.PI / 2 + (l < h * 0.8 ? Math.PI / 4 : 0));
      const ray = g.createLinearGradient(-l, 0, l, 0);
      ray.addColorStop(0, 'rgba(255,230,190,0)');
      ray.addColorStop(0.5, 'rgba(255,250,240,0.95)');
      ray.addColorStop(1, 'rgba(255,230,190,0)');
      g.fillStyle = ray;
      g.beginPath();
      g.ellipse(0, 0, l, w, 0, 0, TAU);
      g.fill();
      g.restore();
    }
  }
  return c;
}

export const HEART_TINTS = ['#ff9fb8', '#ff6f96', '#ffc2d1', '#f04a78', '#ffd6c8', '#e8335f'];
export const GOLD_TINTS = ['#ffe2a8', '#f6c977', '#fff1d6', '#e9b45f'];
