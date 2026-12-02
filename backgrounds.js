/* ==========================================================================
   HALLWAY 2001 — Procedural Bayer-Dithered Pixel-Art Liminal Corridors
   Enhanced with subtle start-colour mood tinting (Blue / Yellow / Green)
   ========================================================================== */

const W = 240;
const H = 150;

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

export const PALETTES = {
  rose_school:    ['#2a1020', '#5a283d', '#8c445c', '#c77083', '#6b3348', '#b7ef47', '#fff5b8'],
  night_clinic:   ['#06131c', '#182c3a', '#355061', '#658192', '#0b2d38', '#469e72', '#c8e4d8'],
  cobalt_grate:   ['#02050d', '#081b38', '#123666', '#2b619e', '#040e1f', '#72d4ff', '#d6f5ff'],
  pastel_atrium:  ['#22193d', '#493575', '#8763b8', '#f0a6ca', '#b8f3ff', '#7afcff', '#feff9c'],
  chlorine_pool:  ['#072530', '#124c5c', '#2b8696', '#84d8de', '#1aa0b0', '#c8fff9', '#ff9ec4'],
  amber_arcade:   ['#0d051a', '#241142', '#472175', '#7c3eb0', '#180c2e', '#ff5ea8', '#ffe66d'],
  sepia_library:  ['#140c08', '#332016', '#5e3b28', '#966647', '#24150e', '#f5c76b', '#87d6b5'],
  metro_sodium:   ['#0d1114', '#262d30', '#485459', '#7f8f94', '#181e21', '#f5b82e', '#76f0c8'],
  mist_greenhouse:['#0d1f1a', '#1d4035', '#396e5a', '#7ab096', '#162e26', '#c8ff78', '#ffe0f0'],
  concrete_void:  ['#090a0f', '#21242e', '#434959', '#7d859c', '#151821', '#ff7eb6', '#7afcff'],
  peach_sunset:   ['#240e1e', '#592342', '#9e4762', '#e88b84', '#401a30', '#ffdf78', '#7afcff'],
  mint_sanatorium:['#0a1c1c', '#1b4240', '#397570', '#7eb8ae', '#102b2a', '#e8ffa8', '#ff8fb8'],
  velvet_mall:    ['#160a24', '#381b57', '#6a3894', '#b87ce0', '#241138', '#7afcff', '#ff9ecd'],
  toxic_moss:     ['#0d140a', '#24381b', '#466b32', '#82ad5a', '#172411', '#d8ff4d', '#ff6b9e'],
  ice_terminal:   ['#081321', '#183252', '#356294', '#7eb2e6', '#0f2036', '#c2f7ff', '#ffb3d9'],
  cherry_dusk:    ['#1f0915', '#4d1934', '#85325a', '#cc6a94', '#331022', '#ffd6e8', '#8cffda'],
  indigo_dream:   ['#08071f', '#1a184f', '#36328a', '#6f6cd4', '#100e36', '#ff85c0', '#feff9c'],
  sulfur_tunnel:  ['#141208', '#332e14', '#635927', '#a69646', '#1f1c0c', '#fff380', '#7afcff'],
  lavender_fog:   ['#1a142b', '#3a2f5c', '#6a5a99', '#a99bd4', '#261e3d', '#ff9ec7', '#b8fff6'],
  crimson_archive:['#1a070c', '#45121f', '#7d263b', '#bd556c', '#2b0b13', '#ffcf70', '#9ef7ff']
};

const ARCHETYPES = [
  'overgrown_school', 'flooded_clinic', 'abyssal_grate', 'pastel_atrium', 'poolrooms',
  'arcade_tunnel', 'library_stacks', 'subway_platform', 'greenhouse_dome', 'stairwell_void'
];

const ANOMALIES = [
  'pollen', 'rain', 'snow', 'bubbles', 'glitch',
  'caustics', 'embers', 'orbs', 'petals', 'sparkles', 'eyes'
];

const FOCALS = [
  'bright_door', 'dark_void', 'exit_sign', 'glowing_orb', 'blinking_eye', 'horizon_window'
];

export const SCENES = [
  { id: 0, archetype: 'overgrown_school', paletteKey: 'rose_school',   anomaly: 'pollen',   focal: 'bright_door',    seed: 101 },
  { id: 1, archetype: 'flooded_clinic',   paletteKey: 'night_clinic',  anomaly: 'caustics', focal: 'exit_sign',      seed: 202 },
  { id: 2, archetype: 'abyssal_grate',    paletteKey: 'cobalt_grate',  anomaly: 'glitch',   focal: 'dark_void',      seed: 303 },
  { id: 3, archetype: 'pastel_atrium',    paletteKey: 'pastel_atrium', anomaly: 'bubbles',  focal: 'horizon_window', seed: 404 }
];

const paletteKeys = Object.keys(PALETTES);
for (let i = 0; i < 100; i++) {
  const arch = ARCHETYPES[i % ARCHETYPES.length];
  const archIdx = Math.floor(i / ARCHETYPES.length);
  SCENES.push({
    id: i + 4,
    archetype: arch,
    paletteKey: paletteKeys[(i * 3 + archIdx) % paletteKeys.length],
    anomaly: ANOMALIES[(i * 5 + 2) % ANOMALIES.length],
    focal: FOCALS[(i * 7 + 1) % FOCALS.length],
    seed: 1000 + i * 37
  });
}

export const MOOD_TINTS = {
  neutral: { rgb: [128, 128, 128], strength: 0,    accent: '#0054e3' },
  blue:    { rgb: [42, 118, 224],  strength: 0.27, accent: '#1d4ed8' },
  yellow:  { rgb: [228, 186, 48],  strength: 0.26, accent: '#b45309' },
  green:   { rgb: [44, 172, 98],   strength: 0.27, accent: '#15803d' }
};

function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}

function tintPalette(basePal, tintRgb, strength) {
  if (strength <= 0.004) return basePal;
  return basePal.map((hex, idx) => {
    const [r, g, b] = hexToRgb(hex);
    const k = idx === 0 ? strength * 0.65 : (idx >= 5 ? strength * 0.6 : strength);
    return rgbToHex(
      r + (tintRgb[0] - r) * k,
      g + (tintRgb[1] - g) * k,
      b + (tintRgb[2] - b) * k
    );
  });
}

function createOffscreen() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

function fillDitherBand(ctx, x, y, w, h, cA, cB, flip) {
  ctx.fillStyle = cA;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = cB;
  const step = 2;
  for (let py = y; py < y + h; py += step) {
    const t = (py - y) / Math.max(1, h);
    const ratio = flip ? 1 - t : t;
    for (let px = x; px < x + w; px += step) {
      const thresh = (BAYER4[(py >> 1) & 3][(px >> 1) & 3] + 0.5) / 16;
      if (ratio > thresh) ctx.fillRect(px, py, step, step);
    }
  }
}

function drawCorridorShell(ctx, pal, vx, vy, vw, vh) {
  const [cVoid, cDark, cMid, cLight, cFloor] = pal;
  ctx.fillStyle = cDark;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(W, 0);
  ctx.lineTo(vx + vw / 2, vy - vh / 2); ctx.lineTo(vx - vw / 2, vy - vh / 2);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = cFloor;
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(W, H);
  ctx.lineTo(vx + vw / 2, vy + vh / 2); ctx.lineTo(vx - vw / 2, vy + vh / 2);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = cMid;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(vx - vw / 2, vy - vh / 2);
  ctx.lineTo(vx - vw / 2, vy + vh / 2); ctx.lineTo(0, H);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = cLight;
  ctx.beginPath();
  ctx.moveTo(W, 0); ctx.lineTo(vx + vw / 2, vy - vh / 2);
  ctx.lineTo(vx + vw / 2, vy + vh / 2); ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = cVoid;
  ctx.fillRect(Math.floor(vx - vw / 2), Math.floor(vy - vh / 2), Math.ceil(vw), Math.ceil(vh));

  ctx.strokeStyle = cVoid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(vx - vw / 2, vy - vh / 2);
  ctx.moveTo(W, 0); ctx.lineTo(vx + vw / 2, vy - vh / 2);
  ctx.moveTo(0, H); ctx.lineTo(vx - vw / 2, vy + vh / 2);
  ctx.moveTo(W, H); ctx.lineTo(vx + vw / 2, vy + vh / 2);
  ctx.stroke();
}

function depthRect(z, vx, vy, vw, vh) {
  const p = Math.pow(z, 1.85);
  const left = (vx - vw / 2) * (1 - p);
  const right = (vx + vw / 2) + (W - (vx + vw / 2)) * p;
  const top = (vy - vh / 2) * (1 - p);
  const bottom = (vy + vh / 2) + (H - (vy + vh / 2)) * p;
  return { left, right, top, bottom, w: right - left, h: bottom - top };
}

function drawFocal(ctx, scene, pal, vx, vy, vw, vh, t) {
  const [cVoid, cDark, , cLight, , cAcc1, cAcc2] = pal;
  const bx = Math.floor(vx - vw / 2);
  const by = Math.floor(vy - vh / 2);
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.1 + scene.seed);

  if (scene.focal === 'bright_door') {
    ctx.fillStyle = cAcc2;
    ctx.fillRect(bx + 3, by + 2, Math.max(4, vw - 6), Math.max(6, vh - 2));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx + 5, by + 4, Math.max(2, vw - 10), Math.max(4, vh - 6));
  } else if (scene.focal === 'exit_sign') {
    ctx.fillStyle = cAcc1;
    ctx.fillRect(Math.floor(vx - 6), by - 5, 12, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.floor(vx - 4), by - 4, 8, 2);
    ctx.fillStyle = pulse > 0.25 ? cAcc2 : cDark;
    ctx.fillRect(bx + 4, by + 3, Math.max(2, vw / 2 - 5), vh - 4);
    ctx.fillRect(Math.floor(vx + 1), by + 3, Math.max(2, vw / 2 - 5), vh - 4);
  } else if (scene.focal === 'glowing_orb') {
    const r = 3 + Math.sin(t * 1.8) * 1.2;
    ctx.fillStyle = cAcc1;
    ctx.beginPath(); ctx.arc(vx, vy, r + 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(vx, vy, r * 0.6, 0, Math.PI * 2); ctx.fill();
  } else if (scene.focal === 'blinking_eye') {
    if (Math.sin(t * 0.9 + scene.seed) > -0.82) {
      ctx.fillStyle = cAcc2;
      ctx.fillRect(Math.floor(vx - 5), Math.floor(vy - 2), 10, 4);
      ctx.fillStyle = cVoid;
      ctx.fillRect(Math.floor(vx - 1), Math.floor(vy - 2), 3, 4);
    }
  } else if (scene.focal === 'horizon_window') {
    fillDitherBand(ctx, bx + 1, by + 1, Math.max(2, vw - 2), Math.max(2, vh - 2), cAcc1, cAcc2, false);
    ctx.fillStyle = cLight;
    ctx.fillRect(bx + 1, Math.floor(vy), Math.max(2, vw - 2), 1);
  } else {
    const pad = Math.floor(pulse * 2);
    ctx.fillStyle = '#000000';
    ctx.fillRect(bx + pad, by + pad, Math.max(2, vw - pad * 2), Math.max(2, vh - pad * 2));
  }
}

function drawAnomaly(ctx, scene, pal, t, rand) {
  const [, , , cLight, , cAcc1, cAcc2] = pal;
  const type = scene.anomaly;
  if (type === 'pollen' || type === 'petals' || type === 'sparkles' || type === 'embers') {
    for (let i = 0; i < 24; i++) {
      const bx = rand() * W;
      const by = rand() * H;
      const spd = 4 + rand() * 9;
      const px = (bx + Math.sin(t * 0.9 + i) * 7 + W) % W;
      const py = type === 'embers' ? (by - t * spd + H * 10) % H : (by + t * spd * 0.55) % H;
      ctx.fillStyle = i % 2 === 0 ? cAcc2 : cAcc1;
      if (type === 'sparkles' && Math.sin(t * 4 + i) > 0.3) {
        ctx.fillRect(Math.floor(px) - 1, Math.floor(py), 3, 1);
        ctx.fillRect(Math.floor(px), Math.floor(py) - 1, 1, 3);
      } else {
        ctx.fillRect(Math.floor(px), Math.floor(py), type === 'petals' ? 2 : 1, type === 'petals' ? 2 : 1);
      }
    }
  } else if (type === 'rain' || type === 'snow') {
    const count = type === 'rain' ? 32 : 26;
    ctx.fillStyle = cAcc2;
    for (let i = 0; i < count; i++) {
      const bx = rand() * W;
      const by = rand() * H;
      const py = (by + t * (type === 'rain' ? 55 : 14)) % H;
      const px = type === 'snow' ? (bx + Math.sin(t + i) * 5 + W) % W : bx;
      ctx.fillRect(Math.floor(px), Math.floor(py), 1, type === 'rain' ? 5 : 2);
    }
  } else if (type === 'bubbles' || type === 'orbs') {
    for (let i = 0; i < 12; i++) {
      const bx = rand() * W;
      const by = rand() * H;
      const drift = Math.sin(t * 0.4) > 0.7 ? 0 : t * 8;
      const py = (by - drift + H * 10) % H;
      const px = (bx + Math.sin(t * 0.8 + i) * 6 + W) % W;
      const rad = type === 'orbs' ? 2 : 3;
      ctx.strokeStyle = i % 2 === 0 ? cAcc1 : cAcc2;
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.floor(px), Math.floor(py), rad, rad);
    }
  } else if (type === 'caustics') {
    ctx.fillStyle = cAcc2;
    for (let i = 0; i < 14; i++) {
      const py = Math.floor(H * 0.56 + rand() * (H * 0.4));
      const px = Math.floor((rand() * W + Math.sin(t * 1.6 + i) * 14 + W) % W);
      ctx.fillRect(px, py, 6 + (i % 5) * 2, 1);
    }
  } else if (type === 'glitch') {
    if (Math.sin(t * 5.3 + scene.seed) > 0.65) {
      const gy = Math.floor(((t * 37) % 1) * H);
      ctx.fillStyle = cAcc1;
      ctx.fillRect(0, gy, W, 1);
      ctx.fillStyle = cLight;
      ctx.fillRect(Math.floor((t * 91) % W), (gy + 11) % H, 28, 2);
    }
  } else if (type === 'eyes') {
    for (let i = 0; i < 4; i++) {
      const ex = Math.floor(24 + rand() * (W - 48));
      const ey = Math.floor(22 + rand() * (H * 0.45));
      if (Math.sin(t * 1.1 + i * 2.3) > -0.4) {
        ctx.fillStyle = cAcc2;
        ctx.fillRect(ex, ey, 4, 2);
        ctx.fillStyle = '#000';
        ctx.fillRect(ex + 1, ey, 2, 2);
      }
    }
  }
}

function renderScene(ctx, scene, t, tintRgb, tintStrength) {
  const basePal = PALETTES[scene.paletteKey] || PALETTES.rose_school;
  const pal = tintPalette(basePal, tintRgb, tintStrength);
  const [cVoid, cDark, cMid, cLight, cFloor, cAcc1, cAcc2] = pal;
  const rand = mulberry32(scene.seed);

  const swayX = Math.sin(t * 0.45 + scene.seed) * 1.5;
  const swayY = Math.cos(t * 0.35 + scene.seed) * 1.0;
  const vx = W / 2 + swayX;
  const vy = H * 0.44 + swayY;
  const vw = 26;
  const vh = 20;

  drawCorridorShell(ctx, pal, vx, vy, vw, vh);
  const arch = scene.archetype;

  if (arch === 'overgrown_school') {
    ctx.strokeStyle = cVoid;
    ctx.lineWidth = 1;
    for (let i = 1; i <= 7; i++) {
      const r = depthRect(i / 8, vx, vy, vw, vh);
      ctx.beginPath(); ctx.moveTo(r.left, r.top); ctx.lineTo(r.right, r.top); ctx.stroke();
      if (i % 2 === 0) {
        ctx.fillStyle = cDark;
        ctx.fillRect(Math.floor(vx - r.w * 0.08), Math.floor(r.top + 1), Math.max(2, Math.floor(r.w * 0.16)), Math.max(1, Math.floor(r.h * 0.04)));
      }
    }
    for (let i = 2; i <= 7; i++) {
      const r1 = depthRect(i / 8, vx, vy, vw, vh);
      const r2 = depthRect((i + 0.65) / 8, vx, vy, vw, vh);
      ctx.fillStyle = cAcc2;
      ctx.beginPath();
      ctx.moveTo(r1.right, r1.top + r1.h * 0.18);
      ctx.lineTo(r2.right, r2.top + r2.h * 0.18);
      ctx.lineTo(r2.right, r2.top + r2.h * 0.56);
      ctx.lineTo(r1.right, r1.top + r1.h * 0.56);
      ctx.closePath(); ctx.fill();

      const gx = vx - (r1.w * 0.08) * (i % 2 === 0 ? 1 : -0.4);
      const gy = (r1.bottom + r2.bottom) * 0.5;
      const rx = r1.w * 0.28;
      const ry = Math.max(2, (r2.bottom - r1.bottom) * 0.42);
      ctx.fillStyle = cAcc1;
      ctx.beginPath(); ctx.ellipse(gx, gy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = cLight;
      ctx.fillRect(Math.floor(gx - rx * 0.35), Math.floor(gy - 1), 2, 2);
      ctx.fillRect(Math.floor(gx + rx * 0.25), Math.floor(gy), 2, 2);
    }
    for (let i = 2; i <= 6; i += 2) {
      const r1 = depthRect(i / 8, vx, vy, vw, vh);
      const r2 = depthRect((i + 0.8) / 8, vx, vy, vw, vh);
      ctx.fillStyle = cDark;
      ctx.beginPath();
      ctx.moveTo(r1.left, r1.top + r1.h * 0.2);
      ctx.lineTo(r2.left, r2.top + r2.h * 0.2);
      ctx.lineTo(r2.left, r2.bottom);
      ctx.lineTo(r1.left, r1.bottom);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = cVoid;
    ctx.fillRect(34, 62, 7, 5); ctx.fillRect(39, 59, 4, 4); ctx.fillRect(43, 60, 2, 1);
  } else if (arch === 'flooded_clinic') {
    const flicker = Math.sin(t * 17) > -0.78;
    for (let i = 1; i <= 7; i++) {
      const r = depthRect(i / 8, vx, vy, vw, vh);
      ctx.fillStyle = cMid;
      ctx.fillRect(Math.floor(r.left), Math.floor(r.bottom), Math.ceil(r.w), 1);
      if (i % 2 === 1) {
        const lw = Math.max(4, Math.floor(r.w * 0.16));
        const lh = Math.max(2, Math.floor(r.h * 0.05));
        ctx.fillStyle = (i === 5 && !flicker) ? cDark : cAcc2;
        ctx.fillRect(Math.floor(vx - lw / 2), Math.floor(r.top + 2), lw, lh);
        ctx.fillStyle = (i === 5 && !flicker) ? cVoid : cLight;
        ctx.fillRect(Math.floor(vx - lw / 2), Math.floor(r.bottom - lh - 2), lw, Math.max(1, lh - 1));
      }
    }
    ctx.strokeStyle = cVoid; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, H * 0.62); ctx.lineTo(vx - vw / 2, vy + vh * 0.12); ctx.stroke();
    const d1 = depthRect(0.45, vx, vy, vw, vh);
    const d2 = depthRect(0.68, vx, vy, vw, vh);
    ctx.fillStyle = cAcc1;
    ctx.beginPath();
    ctx.moveTo(d1.left, d1.top + d1.h * 0.2); ctx.lineTo(d2.left, d2.top + d2.h * 0.2);
    ctx.lineTo(d2.left, d2.bottom); ctx.lineTo(d1.left, d1.bottom);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = cDark; ctx.fillRect(W - 24, 52, 22, 66);
    ctx.fillStyle = cAcc2; ctx.fillRect(W - 20, 58, 12, 24);
    ctx.fillStyle = cAcc1; ctx.fillRect(W - 20, 92, 12, 16);
  } else if (arch === 'abyssal_grate') {
    for (let i = 1; i <= 9; i++) {
      const r = depthRect(i / 10, vx, vy, vw, vh);
      ctx.strokeStyle = cVoid; ctx.lineWidth = i > 6 ? 3 : 2;
      ctx.strokeRect(Math.floor(r.left), Math.floor(r.top), Math.ceil(r.w), Math.ceil(r.h));
      ctx.fillStyle = i % 2 === 0 ? cAcc1 : cLight;
      ctx.fillRect(Math.floor(r.left + 2), Math.floor(r.bottom), Math.max(2, Math.floor(r.w - 4)), i > 6 ? 2 : 1);
    }
    ctx.strokeStyle = cAcc1; ctx.lineWidth = 1;
    for (let s = -3; s <= 3; s++) {
      ctx.beginPath(); ctx.moveTo(vx + s * 3.5, vy + vh / 2); ctx.lineTo(vx + s * 38, H); ctx.stroke();
    }
  } else if (arch === 'pastel_atrium') {
    for (let i = 1; i <= 8; i++) {
      const r1 = depthRect((i - 1) / 8, vx, vy, vw, vh);
      const r2 = depthRect(i / 8, vx, vy, vw, vh);
      const cols = 6;
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (i + c) % 2 === 0 ? cAcc1 : cAcc2;
        const x1a = r1.left + (r1.w * c) / cols;
        const x1b = r1.left + (r1.w * (c + 1)) / cols;
        const x2a = r2.left + (r2.w * c) / cols;
        const x2b = r2.left + (r2.w * (c + 1)) / cols;
        ctx.beginPath();
        ctx.moveTo(x1a, r1.bottom); ctx.lineTo(x1b, r1.bottom);
        ctx.lineTo(x2b, r2.bottom); ctx.lineTo(x2a, r2.bottom);
        ctx.closePath(); ctx.fill();
      }
    }
    for (let i = 2; i <= 7; i += 2) {
      const r = depthRect(i / 8, vx, vy, vw, vh);
      ctx.strokeStyle = cAcc2; ctx.lineWidth = 2;
      ctx.strokeRect(Math.floor(r.left), Math.floor(r.top), Math.ceil(r.w), Math.ceil(r.h));
    }
  } else if (arch === 'poolrooms') {
    fillDitherBand(ctx, 0, Math.floor(vy + vh / 2), W, Math.ceil(H - (vy + vh / 2)), cAcc1, cFloor, false);
    for (let i = 1; i <= 8; i++) {
      const r = depthRect(i / 8, vx, vy, vw, vh);
      ctx.strokeStyle = cDark; ctx.lineWidth = 1;
      ctx.strokeRect(Math.floor(r.left), Math.floor(r.top), Math.ceil(r.w), Math.ceil(r.h));
      if (i % 2 === 0) {
        const rNext = depthRect((i + 0.7) / 8, vx, vy, vw, vh);
        ctx.fillStyle = cVoid;
        ctx.fillRect(Math.floor(r.left), Math.floor(r.top + r.h * 0.25), Math.max(2, Math.floor(rNext.left - r.left)), Math.floor(r.h * 0.75));
        ctx.fillRect(Math.floor(rNext.right), Math.floor(r.top + r.h * 0.25), Math.max(2, Math.floor(r.right - rNext.right)), Math.floor(r.h * 0.75));
      }
    }
  } else if (arch === 'arcade_tunnel') {
    for (let i = 1; i <= 8; i++) {
      const r = depthRect(i / 8, vx, vy, vw, vh);
      const rNext = depthRect((i + 0.75) / 8, vx, vy, vw, vh);
      ctx.fillStyle = i % 2 === 0 ? cAcc1 : cAcc2;
      ctx.fillRect(Math.floor(vx - r.w * 0.12), Math.floor(r.top + 1), Math.max(2, Math.floor(r.w * 0.24)), 2);
      if (i >= 2) {
        ctx.fillStyle = (i + Math.floor(t * 2)) % 2 === 0 ? cAcc1 : cAcc2;
        const sy = Math.floor(r.top + r.h * 0.34);
        const sh = Math.max(3, Math.floor(r.h * 0.24));
        ctx.fillRect(Math.floor(rNext.left + 2), sy, Math.max(3, Math.floor((r.left - rNext.left) * 0.6)), sh);
        ctx.fillRect(Math.floor(r.right + 1), sy, Math.max(3, Math.floor((rNext.right - r.right) * 0.6)), sh);
      }
    }
  } else if (arch === 'library_stacks') {
    for (let i = 1; i <= 8; i++) {
      const r = depthRect(i / 8, vx, vy, vw, vh);
      ctx.strokeStyle = cVoid; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(r.left, r.top); ctx.lineTo(r.left, r.bottom);
      ctx.moveTo(r.right, r.top); ctx.lineTo(r.right, r.bottom);
      ctx.stroke();
      for (let row = 1; row <= 4; row++) {
        const y = Math.floor(r.top + (r.h * row) / 5);
        ctx.fillStyle = row % 2 === 0 ? cAcc1 : cDark;
        ctx.fillRect(0, y, Math.floor(r.left), 2);
        ctx.fillRect(Math.floor(r.right), y, W - Math.floor(r.right), 2);
      }
      if (i % 2 === 0) {
        ctx.fillStyle = cAcc1;
        ctx.fillRect(Math.floor(vx - 3), Math.floor(r.top + 2), 6, 2);
      }
    }
  } else if (arch === 'subway_platform') {
    ctx.fillStyle = cVoid;
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(W * 0.34, H);
    ctx.lineTo(vx - vw * 0.1, vy + vh / 2); ctx.lineTo(vx - vw / 2, vy + vh / 2);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = cAcc1; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W * 0.37, H); ctx.lineTo(vx - vw * 0.05, vy + vh / 2); ctx.stroke();
    for (let i = 2; i <= 8; i += 2) {
      const r = depthRect(i / 8, vx, vy, vw, vh);
      ctx.fillStyle = cDark;
      ctx.fillRect(Math.floor(r.left + r.w * 0.56), Math.floor(r.top), Math.max(2, Math.floor(r.w * 0.05)), Math.ceil(r.h));
    }
  } else if (arch === 'greenhouse_dome') {
    for (let i = 1; i <= 7; i++) {
      const r = depthRect(i / 8, vx, vy, vw, vh);
      ctx.strokeStyle = cAcc2; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(vx, r.bottom - r.h * 0.35, r.w * 0.52, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = cAcc1;
      const vineX = Math.floor(r.left + (i * 19) % Math.max(10, r.w));
      ctx.fillRect(vineX, Math.floor(r.top), 2, Math.floor(8 + (i % 3) * 6));
    }
  } else {
    for (let i = 1; i <= 9; i++) {
      const r = depthRect(i / 10, vx, vy, vw, vh);
      const stepH = Math.max(2, Math.floor(r.h * 0.09));
      ctx.fillStyle = i % 2 === 0 ? cMid : cDark;
      ctx.fillRect(Math.floor(r.left), Math.floor(r.bottom - stepH), Math.ceil(r.w), stepH);
      ctx.fillStyle = cAcc1;
      ctx.fillRect(Math.floor(r.left), Math.floor(r.bottom - stepH), Math.ceil(r.w), 1);
    }
  }

  drawFocal(ctx, scene, pal, vx, vy, vw, vh, t);
  drawAnomaly(ctx, scene, pal, t, rand);
}

export class BackgroundEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true });
    this.ctx.imageSmoothingEnabled = false;
    this.bufA = createOffscreen();
    this.bufB = createOffscreen();
    this.outImg = this.ctx.createImageData(W, H);

    this.currentIndex = 3;
    this.prevIndex = 3;
    this.transitionStart = 0;
    this.transitionDuration = 560;
    this.isTransitioning = false;
    this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.currTintRgb = [128, 128, 128];
    this.currTintStrength = 0;
    this.targetTintRgb = [128, 128, 128];
    this.targetTintStrength = 0;

    this.rafId = null;
    this.startTime = performance.now();
  }

  setMood(moodKey) {
    const cfg = MOOD_TINTS[moodKey] || MOOD_TINTS.neutral;
    this.targetTintRgb = cfg.rgb.slice();
    this.targetTintStrength = cfg.strength;
    if (this.reducedMotion) {
      this.currTintRgb = cfg.rgb.slice();
      this.currTintStrength = cfg.strength;
    }
  }

  setScene(index, instant) {
    const clamped = ((index % SCENES.length) + SCENES.length) % SCENES.length;
    if (clamped === this.currentIndex && !instant) return SCENES[clamped];
    this.prevIndex = this.currentIndex;
    this.currentIndex = clamped;
    if (instant || this.reducedMotion) {
      this.isTransitioning = false;
    } else {
      this.transitionStart = performance.now();
      this.isTransitioning = true;
    }
    return SCENES[clamped];
  }

  getCurrentScene() {
    return SCENES[this.currentIndex];
  }

  start() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    const loop = (now) => {
      const t = (now - this.startTime) / 1000;
      const lerp = 0.08;
      this.currTintRgb[0] += (this.targetTintRgb[0] - this.currTintRgb[0]) * lerp;
      this.currTintRgb[1] += (this.targetTintRgb[1] - this.currTintRgb[1]) * lerp;
      this.currTintRgb[2] += (this.targetTintRgb[2] - this.currTintRgb[2]) * lerp;
      this.currTintStrength += (this.targetTintStrength - this.currTintStrength) * lerp;

      const currScene = SCENES[this.currentIndex];
      if (this.isTransitioning) {
        const progress = Math.min(1, (now - this.transitionStart) / this.transitionDuration);
        const prevScene = SCENES[this.prevIndex];
        renderScene(this.bufA.ctx, prevScene, t, this.currTintRgb, this.currTintStrength);
        renderScene(this.bufB.ctx, currScene, t, this.currTintRgb, this.currTintStrength);

        const dataA = this.bufA.ctx.getImageData(0, 0, W, H).data;
        const dataB = this.bufB.ctx.getImageData(0, 0, W, H).data;
        const out = this.outImg.data;
        for (let y = 0; y < H; y++) {
          const row = BAYER4[y & 3];
          for (let x = 0; x < W; x++) {
            const idx = (y * W + x) * 4;
            const thresh = (row[x & 3] + 0.5) / 16;
            const src = progress > thresh ? dataB : dataA;
            out[idx] = src[idx];
            out[idx + 1] = src[idx + 1];
            out[idx + 2] = src[idx + 2];
            out[idx + 3] = 255;
          }
        }
        this.ctx.putImageData(this.outImg, 0, 0);
        if (progress >= 1) this.isTransitioning = false;
      } else {
        renderScene(this.ctx, currScene, t, this.currTintRgb, this.currTintStrength);
      }

      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }
}
