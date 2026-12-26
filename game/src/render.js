// ROLE: the sunlit third-person crater vista — illustrated backdrops
// painted for this game (assets/backdrop.jpg: nine terrace rings of
// storybook houses stepping down the bowl wall to the Star Core spire;
// assets/map.jpg: the same crater city from directly above, nine ring
// streets around the crystal; assets/core.jpg: the Core plaza at
// ground level, wardens and market stalls under the gondola cables;
// assets/ride.jpg: the gondola crossing high over the terraces, cabins
// on diagonal cables above the ring streets toward the crystal)
// with illustrated hero and gondola-cart sprites (assets/hero.png,
// assets/cart.png, generated for this entry and chroma-keyed),
// composited by this renderer with the gold route line, compass,
// quest card, round minimap and speed readout. The backdrop
// parallaxes as the hero walks the rings; a missing asset fails
// visibly instead of falling back to code-drawn art.
// One renderer draws the playable game and all four screenshot scenes:
// setting out, the city map, the gondola crossing and waking the Core.

import { COUNTS, LANDMARKS, RESIDENTS, RINGS, STATIONS } from './data.js';
import { currentQuest, questDistance } from './world.js';

const W = 1280;
const H = 720;
const TAU = Math.PI * 2;

// Illustrated assets generated for this entry. They must load before
// the first frame; a failure throws so the boot screen shows it.
const ASSETS = {};
export async function loadAssets() {
  const files = { backdrop: 'assets/backdrop.jpg', hero: 'assets/hero.png',
    cart: 'assets/cart.png', map: 'assets/map.jpg', core: 'assets/core.jpg',
    ride: 'assets/ride.jpg' };
  await Promise.all(Object.entries(files).map(([name, src]) => new Promise(
    (resolve, reject) => {
      const img = new Image();
      img.onload = () => { ASSETS[name] = img; resolve(); };
      img.onerror = () => reject(new Error('missing asset ' + src));
      img.src = src;
    })));
}

function drawBackdrop(ctx, world, zoom, focusY) {
  const img = ASSETS.backdrop;
  const scale = Math.max(W / img.width, H / img.height) * zoom;
  const w = img.width * scale;
  const h = img.height * scale;
  // parallax: the bowl swings as the hero walks the ring and sinks as
  // she descends, so the world visibly moves with the player
  const ox = -Math.sin(world.hero.angle) * 34 - (w - W) / 2;
  const oy = focusY - h / 2 + (world.hero.ring - 4) * 4;
  ctx.drawImage(img, ox, oy, w, h);
  // gold route dashes down the great road to the Core plaza
  ctx.fillStyle = 'rgba(255,181,46,0.92)';
  for (let i = 0; i < 8; i++) {
    const f = i / 8;
    const y = 706 - f * f * 218;
    const dw = 16 - f * 11;
    rr(ctx, W / 2 - dw / 2, y, dw, 22 - f * 14, dw / 2);
    ctx.fill();
  }
}

// The crossing has its own illustrated vista: high over the terraces,
// cabins on diagonal cables, the crystal ahead — a different scene
// from the street-level cover, so the four shots read as a journey.
function drawRideBackdrop(ctx, world) {
  const img = ASSETS.ride;
  const scale = Math.max(W / img.width, H / img.height) * 1.08;
  const w = img.width * scale;
  const h = img.height * scale;
  const t = world.ride ? world.ride.t : 0.46;
  const ox = -(w - W) / 2 - Math.sin(world.hero.angle) * 26 + (t - 0.46) * 60;
  const oy = (H - h) / 2 + (t - 0.46) * 26;
  ctx.drawImage(img, ox, oy, w, h);
}

function drawHeroSprite(ctx, cx, baseY, height, bob) {
  const img = ASSETS.hero;
  const w = img.width * height / img.height;
  ctx.fillStyle = 'rgba(60,38,20,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 4, w * 0.34, 13, 0, 0, TAU);
  ctx.fill();
  ctx.drawImage(img, cx - w / 2, baseY - height + bob, w, height);
}

function drawCartSprite(ctx, cx, baseY, height) {
  const img = ASSETS.cart;
  const w = img.width * height / img.height;
  ctx.strokeStyle = 'rgba(70,52,38,0.85)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx - 420, baseY - height - 150);
  ctx.lineTo(cx + w * 0.08, baseY - height + 6);
  ctx.lineTo(cx + 430, baseY - height - 120);
  ctx.stroke();
  ctx.drawImage(img, cx - w / 2, baseY - height, w, height);
}

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function label(ctx, text, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// shrink a label until it fits its panel — HUD text never clips
function fitLabel(ctx, text, x, y, size, color, maxWidth, weight = 800) {
  let s = size;
  ctx.font = `${weight} ${s}px "Trebuchet MS", Verdana, sans-serif`;
  while (ctx.measureText(text).width > maxWidth && s > 11) {
    s -= 1;
    ctx.font = `${weight} ${s}px "Trebuchet MS", Verdana, sans-serif`;
  }
  label(ctx, text, x, y, s, color, 'left', weight);
}

function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawSky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, 430);
  g.addColorStop(0, '#7ec8e8');
  g.addColorStop(0.55, '#cfe9e2');
  g.addColorStop(1, '#ffe3b3');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const sun = ctx.createRadialGradient(880, 118, 8, 880, 118, 150);
  sun.addColorStop(0, 'rgba(255,252,230,0.95)');
  sun.addColorStop(0.25, 'rgba(255,236,170,0.55)');
  sun.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(700, 0, 420, 300);
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath(); ctx.arc(880, 118, 34, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const cloud = (x, y, s) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 74 * s, 17 * s, 0, 0, TAU);
    ctx.ellipse(x + 44 * s, y + 5 * s, 52 * s, 13 * s, 0, 0, TAU);
    ctx.ellipse(x - 48 * s, y + 6 * s, 46 * s, 12 * s, 0, 0, TAU);
    ctx.fill();
  };
  cloud(210, 86, 1); cloud(520, 56, 0.75); cloud(1090, 168, 0.9); cloud(140, 176, 0.65);
  ctx.strokeStyle = 'rgba(60,80,100,0.7)';
  ctx.lineWidth = 2.4;
  for (const [bx, by] of [[330, 130], [372, 112], [1010, 84], [1052, 104]]) {
    ctx.beginPath();
    ctx.arc(bx - 8, by, 8, Math.PI * 1.15, Math.PI * 1.85);
    ctx.arc(bx + 8, by, 8, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  poly(ctx, [[0, 330], [150, 268], [330, 300], [520, 262], [720, 296], [920, 258],
    [1100, 292], [1280, 262], [1280, 380], [0, 380]], '#b98a63');
  poly(ctx, [[0, 348], [220, 302], [470, 332], [760, 300], [1030, 330], [1280, 306],
    [1280, 400], [0, 400]], '#a1764f');
}

const WALLS = ['#f6e3c2', '#f2d3a7', '#eec9a0', '#f8ecd4', '#e8b98a', '#f3dcc0'];
const ROOFS = ['#c65b3a', '#a84a32', '#d97742', '#8f5a8e', '#3f7d8c', '#b03a4b'];

function drawHouse(ctx, x, y, w, h, rand, hue) {
  const d = w * 0.34;
  poly(ctx, [[x + w, y], [x + w + d, y - d * 0.55], [x + w + d, y - h - d * 0.55],
    [x + w, y - h]], 'rgba(110,72,48,0.65)');
  const wall = WALLS[Math.floor(rand() * WALLS.length)];
  const wg = ctx.createLinearGradient(x, y - h, x + w, y);
  wg.addColorStop(0, wall);
  wg.addColorStop(1, 'rgba(150,105,70,0.55)');
  ctx.fillStyle = wg;
  ctx.fillRect(x, y - h, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(x, y - h, Math.max(3, w * 0.14), h);
  ctx.fillStyle = 'rgba(90,58,36,0.35)';
  ctx.fillRect(x, y - Math.max(5, h * 0.09), w, Math.max(5, h * 0.09));
  const roof = ROOFS[Math.floor(rand() * ROOFS.length)];
  poly(ctx, [[x - 4, y - h], [x + w / 2, y - h - h * 0.46], [x + w + 4, y - h]], roof);
  poly(ctx, [[x + w / 2, y - h - h * 0.46], [x + w + 4 + d, y - h - d * 0.55],
    [x + w + 4, y - h]], 'rgba(70,38,30,0.55)');
  ctx.strokeStyle = 'rgba(60,30,24,0.35)';
  ctx.lineWidth = Math.max(1, w * 0.012);
  for (let i = 1; i < 4; i++) {
    const fy = y - h - h * 0.46 * (i / 4);
    const fx = (w / 2 + 4) * (i / 4);
    ctx.beginPath();
    ctx.moveTo(x + fx, fy);
    ctx.lineTo(x + w - fx, fy);
    ctx.stroke();
  }
  if (rand() < 0.6) {
    ctx.fillStyle = '#9a6a4a';
    ctx.fillRect(x + w * 0.68, y - h - h * 0.42, w * 0.13, h * 0.3);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(x + w * 0.75, y - h - h * 0.5, w * 0.07, 0, TAU);
    ctx.arc(x + w * 0.8, y - h - h * 0.62, w * 0.09, 0, TAU);
    ctx.fill();
  }
  const cols = Math.max(1, Math.floor(w / 22));
  const rows = Math.max(1, Math.floor(h / 30));
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if (rand() < 0.18) continue;
      const wx = x + 6 + i * (w - 12) / cols;
      const wy = y - h + 8 + j * (h - 16) / rows;
      const ww = Math.min(13, Math.max(7, w * 0.11));
      const wh = Math.min(17, Math.max(9, h * 0.13));
      ctx.fillStyle = '#5a4028';
      ctx.fillRect(wx - 1.5, wy - 1.5, ww + 3, wh + 3);
      ctx.fillStyle = rand() < 0.5 ? '#bfe6f2' : `hsl(${hue} 75% 68%)`;
      ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(wx, wy, ww * 0.45, wh * 0.4);
    }
  }
  if (w > 56) {
    for (let i = 0; i < 5; i++) {
      poly(ctx, [[x + 4 + i * (w - 8) / 5, y - h * 0.3],
        [x + 4 + (i + 0.5) * (w - 8) / 5, y - h * 0.3 + h * 0.07],
        [x + 4 + (i + 1) * (w - 8) / 5, y - h * 0.3]],
      i % 2 ? '#f6e3c2' : roof);
    }
  }
  ctx.fillStyle = '#6b4630';
  ctx.fillRect(x + w / 2 - 6, y - 22, 12, 22);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath(); ctx.arc(x + w / 2 + 3, y - 11, 1.8, 0, TAU); ctx.fill();
}

function drawTree(ctx, x, y, s, rand) {
  ctx.fillStyle = '#7a5233';
  ctx.fillRect(x - 3 * s, y - 26 * s, 6 * s, 26 * s);
  const greens = ['#4e9a4e', '#5fae57', '#3e8a52', '#74b95e'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = greens[Math.floor(rand() * greens.length)];
    ctx.beginPath();
    ctx.arc(x + (rand() - 0.5) * 22 * s, y - (34 + i * 13) * s, (19 - i * 3.5) * s, 0, TAU);
    ctx.fill();
  }
}

function drawWindmill(ctx, x, y, s, t) {
  poly(ctx, [[x - 13 * s, y], [x - 7 * s, y - 74 * s], [x + 7 * s, y - 74 * s],
    [x + 13 * s, y]], '#e8d9bd');
  poly(ctx, [[x - 10 * s, y - 74 * s], [x, y - 92 * s], [x + 10 * s, y - 74 * s]], '#a84a32');
  ctx.save();
  ctx.translate(x, y - 78 * s);
  ctx.rotate(t * 0.7 + x);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    poly(ctx, [[0, 0], [7 * s, -10 * s], [4 * s, -44 * s], [-3 * s, -44 * s]], '#fff6e0');
  }
  ctx.restore();
  ctx.fillStyle = '#6b4630';
  ctx.beginPath(); ctx.arc(x, y - 78 * s, 5 * s, 0, TAU); ctx.fill();
}

function drawTower(ctx, x, y, s, hue, t) {
  poly(ctx, [[x - 15 * s, y], [x - 10 * s, y - 118 * s], [x + 10 * s, y - 118 * s],
    [x + 15 * s, y]], '#e9dcc2');
  poly(ctx, [[x - 15 * s, y - 118 * s], [x, y - 152 * s], [x + 15 * s, y - 118 * s]],
    `hsl(${hue} 55% 45%)`);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(x, y - 100 * s, 7 * s, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6b4630';
  ctx.fillRect(x - 5 * s, y - 26 * s, 10 * s, 26 * s);
  const flap = Math.sin(t * 3 + x) * 4 * s;
  poly(ctx, [[x, y - 150 * s], [x + 26 * s, y - 143 * s + flap], [x, y - 134 * s]],
    `hsl(${hue} 75% 52%)`);
}

function drawPersonBack(ctx, x, y, s, coat, phase, hero) {
  const bob = Math.abs(Math.sin(phase)) * 5 * s;
  const yy = y - bob;
  ctx.fillStyle = 'rgba(70,45,25,0.30)';
  ctx.beginPath(); ctx.ellipse(x, y + 4 * s, 30 * s, 8 * s, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#4a3a55';
  ctx.lineWidth = 11 * s;
  ctx.lineCap = 'round';
  const swing = Math.sin(phase) * 20 * s;
  ctx.beginPath(); ctx.moveTo(x - 8 * s, yy - 52 * s); ctx.lineTo(x - 10 * s + swing, yy - 2 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8 * s, yy - 52 * s); ctx.lineTo(x + 10 * s - swing, yy - 2 * s); ctx.stroke();
  poly(ctx, [[x - 27 * s, yy - 46 * s], [x - 20 * s, yy - 118 * s], [x + 20 * s, yy - 118 * s],
    [x + 27 * s, yy - 46 * s]], `hsl(${coat} 62% ${hero ? 44 : 50}%)`);
  poly(ctx, [[x - 27 * s, yy - 46 * s], [x + 27 * s, yy - 46 * s], [x + 24 * s, yy - 60 * s],
    [x - 24 * s, yy - 60 * s]], `hsl(${coat} 62% 34%)`);
  ctx.fillStyle = '#8a6238';
  rr(ctx, x - 30 * s, yy - 92 * s, 20 * s, 24 * s, 4 * s); ctx.fill();
  ctx.strokeStyle = `hsl(${coat} 58% 40%)`;
  ctx.lineWidth = 10 * s;
  ctx.beginPath(); ctx.moveTo(x - 20 * s, yy - 110 * s);
  ctx.lineTo(x - 32 * s, yy - 66 * s - swing * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 20 * s, yy - 110 * s);
  ctx.lineTo(x + 32 * s, yy - 66 * s + swing * 0.5); ctx.stroke();
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(x, yy - 132 * s, 15 * s, 0, TAU); ctx.fill();
  ctx.fillStyle = hero ? '#7a4a2a' : '#5d6b7a';
  ctx.beginPath(); ctx.ellipse(x, yy - 142 * s, 27 * s, 8 * s, 0, 0, TAU); ctx.fill();
  poly(ctx, [[x - 15 * s, yy - 142 * s], [x - 11 * s, yy - 164 * s], [x + 11 * s, yy - 164 * s],
    [x + 15 * s, yy - 142 * s]], hero ? '#8a5a33' : '#6d7c8c');
  const scarf = hero ? '#e8452c' : `hsl(${(coat + 140) % 360} 65% 52%)`;
  ctx.fillStyle = scarf;
  rr(ctx, x - 16 * s, yy - 124 * s, 32 * s, 11 * s, 5 * s); ctx.fill();
  const tail = Math.sin(phase * 0.9) * 6 * s;
  poly(ctx, [[x + 12 * s, yy - 118 * s], [x + 30 * s + tail, yy - 92 * s],
    [x + 16 * s, yy - 88 * s]], scarf);
  if (hero) {
    const lx = x - 36 * s, ly = yy - 58 * s - swing * 0.5;
    ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(lx, ly - 12 * s); ctx.lineTo(lx, ly); ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly + 10 * s, 2, lx, ly + 10 * s, 34 * s);
    glow.addColorStop(0, 'rgba(255,214,120,0.85)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 36 * s, ly - 26 * s, 72 * s, 72 * s);
    ctx.fillStyle = '#3a2c20';
    rr(ctx, lx - 8 * s, ly, 16 * s, 21 * s, 3 * s); ctx.fill();
    ctx.fillStyle = '#ffd678';
    rr(ctx, lx - 5 * s, ly + 3 * s, 10 * s, 15 * s, 2 * s); ctx.fill();
    poly(ctx, [[x, yy - 78 * s], [x + 7 * s, yy - 66 * s], [x, yy - 54 * s],
      [x - 7 * s, yy - 66 * s]], '#9fe8ff');
  }
}

function drawCoreSpire(ctx, x, y, s, charge, t) {
  const beam = ctx.createLinearGradient(x, y - 430 * s, x, y);
  beam.addColorStop(0, 'rgba(160,230,255,0)');
  beam.addColorStop(1, `rgba(160,230,255,${0.35 + charge * 0.4})`);
  poly(ctx, [[x - 7 * s, y - 200 * s], [x + 7 * s, y - 200 * s], [x + 30 * s, y - 430 * s],
    [x - 30 * s, y - 430 * s]], beam);
  poly(ctx, [[x - 95 * s, y], [x - 70 * s, y - 34 * s], [x + 70 * s, y - 34 * s],
    [x + 95 * s, y]], '#9a8a76');
  poly(ctx, [[x - 70 * s, y - 34 * s], [x + 70 * s, y - 34 * s], [x + 52 * s, y - 52 * s],
    [x - 52 * s, y - 52 * s]], '#b3a189');
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.4;
    if (Math.sin(a) < -0.25) continue;
    const sx = x + Math.cos(a) * 108 * s;
    const sy = y + Math.sin(a) * 16 * s;
    poly(ctx, [[sx - 9 * s, sy], [sx - 6 * s, sy - 44 * s], [sx + 7 * s, sy - 50 * s],
      [sx + 10 * s, sy]], '#8d7c66');
  }
  const pulse = 1 + Math.sin(t * 2.2) * 0.02 + charge * 0.08;
  const top = y - 268 * s * pulse;
  const mid = y - 150 * s;
  poly(ctx, [[x, top], [x + 44 * s, mid], [x, y - 46 * s]], '#57b8d8');
  poly(ctx, [[x, top], [x, y - 46 * s], [x - 44 * s, mid]], '#8fd8f2');
  poly(ctx, [[x, top], [x + 20 * s, mid - 30 * s], [x, y - 46 * s]], '#c8f2ff');
  poly(ctx, [[x - 44 * s, mid], [x - 66 * s, y - 92 * s], [x - 18 * s, y - 52 * s]], '#6fc6e4');
  poly(ctx, [[x + 44 * s, mid], [x + 68 * s, y - 98 * s], [x + 18 * s, y - 52 * s]], '#3f9ec4');
  for (let i = 0; i < 5; i++) {
    const a = t * 0.9 + i * (TAU / 5);
    const ox = x + Math.cos(a) * 74 * s;
    const oy = y - 168 * s + Math.sin(a) * 20 * s;
    poly(ctx, [[ox, oy - 11 * s], [ox + 6 * s, oy], [ox, oy + 11 * s], [ox - 6 * s, oy]],
      '#bdefff');
  }
  const halo = ctx.createRadialGradient(x, y - 160 * s, 6, x, y - 160 * s, 150 * s);
  halo.addColorStop(0, `rgba(170,235,255,${0.30 + charge * 0.35})`);
  halo.addColorStop(1, 'rgba(170,235,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - 160 * s, y - 320 * s, 320 * s, 320 * s);
}

function drawCart(ctx, x, y, s, withHero, phase) {
  ctx.fillStyle = 'rgba(70,45,25,0.30)';
  ctx.beginPath(); ctx.ellipse(x, y + 6 * s, 86 * s, 14 * s, 0, 0, TAU); ctx.fill();
  for (const wx of [-52, 52]) {
    ctx.fillStyle = '#4a3423';
    ctx.beginPath(); ctx.arc(x + wx * s, y - 18 * s, 19 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c8a165';
    ctx.beginPath(); ctx.arc(x + wx * s, y - 18 * s, 8 * s, 0, TAU); ctx.fill();
  }
  poly(ctx, [[x - 78 * s, y - 30 * s], [x - 66 * s, y - 104 * s], [x + 66 * s, y - 104 * s],
    [x + 78 * s, y - 30 * s]], '#b03a4b');
  poly(ctx, [[x - 78 * s, y - 30 * s], [x + 78 * s, y - 30 * s], [x + 72 * s, y - 52 * s],
    [x - 72 * s, y - 52 * s]], '#8e2c3c');
  ctx.fillStyle = '#ffe9c4';
  for (let i = 0; i < 4; i++) {
    rr(ctx, x - 56 * s + i * 30 * s, y - 96 * s, 20 * s, 30 * s, 4 * s); ctx.fill();
  }
  for (let i = 0; i < 6; i++) {
    poly(ctx, [[x - 84 * s + i * 28 * s, y - 104 * s], [x - 70 * s + i * 28 * s, y - 132 * s],
      [x - 56 * s + i * 28 * s, y - 104 * s]], i % 2 ? '#f6e3c2' : '#e8452c');
  }
  ctx.strokeStyle = '#5a4028';
  ctx.lineWidth = 6 * s;
  ctx.beginPath(); ctx.moveTo(x, y - 128 * s); ctx.lineTo(x, y - 196 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 196 * s); ctx.lineTo(x + 190 * s, y - 268 * s); ctx.stroke();
  ctx.fillStyle = '#ffd678';
  ctx.beginPath(); ctx.arc(x, y - 196 * s, 8 * s, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(90,64,40,0.8)';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(x - 80 * s, y - 118 * s);
  ctx.quadraticCurveTo(x, y - 96 * s, x + 80 * s, y - 118 * s);
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const px = x - 66 * s + i * 22 * s;
    const py = y - 112 * s + Math.sin(i / 6 * Math.PI) * 10 * s;
    poly(ctx, [[px, py], [px + 13 * s, py], [px + 6 * s, py + 15 * s]],
      `hsl(${(i * 51 + 10) % 360} 75% 55%)`);
  }
  if (withHero) drawPersonBack(ctx, x - 150 * s, y + 2 * s, 1.02 * s, 8, phase, true);
}

function drawBowl(ctx, world) {
  const rand = rng(1224);
  const horizon = 336;
  const bandCols = ['#c9a06b', '#bfae6d', '#a8b06a', '#8fae66', '#7aa86b',
    '#679e70', '#5b9478', '#558a80', '#6d9a8a'];
  for (let ring = 0; ring < 9; ring++) {
    const yTop = horizon + ring * 30;
    const inset = ring * 58;
    poly(ctx, [[inset - 80, yTop + 44], [inset + 130, yTop], [W - inset - 130, yTop],
      [W - inset + 80, yTop + 44], [W - inset + 80, yTop + 78], [inset - 80, yTop + 78]],
      bandCols[ring]);
    poly(ctx, [[inset - 80, yTop + 44], [W - inset + 80, yTop + 44],
      [W - inset + 80, yTop + 58], [inset - 80, yTop + 58]], 'rgba(110,76,48,0.55)');
  }
  for (let ring = 0; ring < 9; ring++) {
    const yBase = horizon + 26 + ring * 30;
    const inset = 70 + ring * 58;
    const scale = 0.55 + ring * 0.09;
    const n = 11 - Math.floor(ring / 2);
    for (let i = 0; i < n; i++) {
      const fx = inset + (W - inset * 2) * (i + 0.5) / n + (rand() - 0.5) * 26;
      if (Math.abs(fx - W / 2) < 120 - ring * 6) continue;
      if (rand() < 0.22) drawTree(ctx, fx, yBase + 8, scale * 0.9, rand);
      else drawHouse(ctx, fx - 24 * scale, yBase + 8, 48 * scale, 58 * scale, rand,
        RINGS[ring].hue);
    }
  }
  drawWindmill(ctx, 238, 512, 1.15, world.time);
  drawTower(ctx, 1052, 520, 1.1, 210, world.time);
  drawWindmill(ctx, 1096, 452, 0.72, world.time + 2);
  drawTower(ctx, 196, 446, 0.7, 24, world.time);
  ctx.strokeStyle = 'rgba(70,52,38,0.75)';
  ctx.lineWidth = 2.6;
  const cable = (x1, y1, x2, y2, sag, cabins) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
    ctx.stroke();
    for (const f of cabins) {
      const cx = x1 + (x2 - x1) * f;
      const cy = y1 + (y2 - y1) * f + Math.sin(f * Math.PI) * sag * 0.92;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + 16); ctx.stroke();
      poly(ctx, [[cx - 17, cy + 16], [cx + 17, cy + 16], [cx + 13, cy + 42],
        [cx - 13, cy + 42]], '#b03a4b');
      ctx.fillStyle = '#ffe9c4';
      ctx.fillRect(cx - 11, cy + 21, 22, 13);
    }
  };
  cable(60, 300, 640, 452, 60, [0.3, 0.62]);
  cable(1220, 292, 648, 452, 66, [0.38, 0.7]);
  cable(150, 470, 640, 520, 34, [0.45]);
  cable(1130, 462, 648, 520, 34, [0.55]);
  poly(ctx, [[470, H], [606, 452], [674, 452], [830, H]], '#d9bd8f');
  poly(ctx, [[470, H], [606, 452], [622, 452], [540, H]], '#c8a878');
  poly(ctx, [[830, H], [674, 452], [660, 452], [764, H]], '#c8a878');
  ctx.fillStyle = '#ffb52e';
  for (let i = 0; i < 9; i++) {
    const f = i / 9;
    const y = 470 + f * f * 240;
    const wDash = 4 + f * 15;
    const hDash = 5 + f * 20;
    rr(ctx, W / 2 - wDash / 2, y, wDash, hDash, wDash / 2); ctx.fill();
  }
  ctx.fillStyle = '#e6d3ab';
  ctx.beginPath(); ctx.ellipse(W / 2, 468, 168, 34, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#b98a63';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(W / 2, 468, 168, 34, 0, 0, TAU); ctx.stroke();
  const near = [
    [-30, 720, 190, 250, 32], [140, 726, 150, 185, 40], [1070, 720, 200, 260, 345],
    [950, 726, 145, 175, 210],
  ];
  for (const [hx, hy, hw, hh, hue] of near) drawHouse(ctx, hx, hy, hw, hh, rand, hue);
  drawTree(ctx, 308, 712, 1.9, rand);
  drawTree(ctx, 972, 706, 1.7, rand);
  drawTree(ctx, 398, 648, 1.15, rand);
  drawTree(ctx, 896, 642, 1.1, rand);
  // market stalls and banner strings dress the foreground street
  for (const [sx, sy, ss, hue] of [[330, 700, 1, 350], [905, 696, 0.92, 190]]) {
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(sx - 52 * ss, sy - 34 * ss, 104 * ss, 34 * ss);
    for (let i = 0; i < 6; i++) {
      poly(ctx, [[sx - 62 * ss + i * 21 * ss, sy - 62 * ss],
        [sx - 52 * ss + i * 21 * ss, sy - 96 * ss],
        [sx - 41 * ss + i * 21 * ss, sy - 62 * ss]],
      i % 2 ? '#fff3da' : `hsl(${hue} 72% 52%)`);
    }
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = `hsl(${(i * 47 + hue) % 360} 78% 58%)`;
      ctx.beginPath();
      ctx.arc(sx - 42 * ss + i * 12 * ss, sy - 42 * ss - (i % 2) * 7 * ss, 6.5 * ss, 0, TAU);
      ctx.fill();
    }
  }
  for (const [x1, y1, x2, y2] of [[250, 520, 1030, 500], [330, 600, 950, 584]]) {
    ctx.strokeStyle = 'rgba(90,64,40,0.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 44, x2, y2);
    ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const f = (i + 0.5) / 16;
      const px = x1 + (x2 - x1) * f;
      const py = y1 + (y2 - y1) * f + Math.sin(f * Math.PI) * 40;
      poly(ctx, [[px - 9, py], [px + 9, py], [px, py + 22]],
        `hsl(${(i * 53 + 8) % 360} 76% 56%)`);
    }
  }
  // cobbled foreground plaza
  ctx.strokeStyle = 'rgba(140,105,70,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.ellipse(W / 2, 760, 180 + i * 90, 34 + i * 15, 0, Math.PI, TAU);
    ctx.stroke();
  }
  const folks = [[452, 612, 0.62, 150], [842, 600, 0.58, 265], [520, 548, 0.42, 95],
    [770, 540, 0.4, 345], [596, 502, 0.3, 210], [700, 498, 0.3, 48]];
  for (const [fx, fy, fs, coat] of folks) {
    drawPersonBack(ctx, fx, fy, fs, coat, world.time * 6 + fx, false);
  }
  for (const [lx, ly, ls] of [[428, 668, 1], [872, 668, 1], [500, 566, 0.66],
    [796, 566, 0.66], [556, 500, 0.45], [730, 500, 0.45]]) {
    ctx.strokeStyle = '#5a4630';
    ctx.lineWidth = 5 * ls;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly - 74 * ls); ctx.stroke();
    ctx.fillStyle = '#ffd678';
    ctx.beginPath(); ctx.arc(lx, ly - 82 * ls, 10 * ls, 0, TAU); ctx.fill();
    poly(ctx, [[lx - 13 * ls, ly - 88 * ls], [lx, ly - 104 * ls], [lx + 13 * ls, ly - 88 * ls]],
      '#3a2c20');
  }
}

function drawCompass(ctx, world) {
  ctx.fillStyle = 'rgba(24,38,52,0.78)';
  rr(ctx, 440, 16, 400, 40, 10); ctx.fill();
  const dirs = ['NW', 'N', 'NE', 'E', 'SE'];
  dirs.forEach((d, i) => {
    label(ctx, d, 492 + i * 74, 30, 19, d === 'N' ? '#ffd678' : '#dfeaf2');
    label(ctx, '·', 492 + i * 74, 47, 16, '#9fb6c6');
  });
  const q = currentQuest(world);
  ctx.fillStyle = 'rgba(24,38,52,0.55)';
  rr(ctx, 500, 60, 280, 28, 8); ctx.fill();
  label(ctx, `◆ ${questDistance(world)} m · ${RINGS[q.targetRing].name}`, 640, 74, 19,
    '#ffe9c4');
}

function drawQuestCard(ctx, world) {
  const q = currentQuest(world);
  ctx.fillStyle = 'rgba(20,34,48,0.86)';
  rr(ctx, 22, 20, 404, 132, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,120,0.65)';
  ctx.lineWidth = 2;
  rr(ctx, 22, 20, 404, 132, 14); ctx.stroke();
  label(ctx, world.questIndex < 0 ? '✦ THE DESCENT' : `✦ QUEST ${world.questDone + 1} OF ${COUNTS.quests}`,
    44, 44, 17, '#ffd678', 'left');
  label(ctx, q.title, 44, 76, 29, '#ffffff', 'left');
  fitLabel(ctx, q.text, 44, 106, 17, '#cfe2ee', 372, 600);
  fitLabel(ctx, `${questDistance(world)} m · reward ${q.reward} coins · ${q.giverName}`,
    44, 132, 17, '#9fe8ff', 372, 700);
}

function drawMinimap(ctx, world) {
  const cx = 1156, cy = 118, r = 82;
  ctx.fillStyle = '#f3e2ba';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, TAU); ctx.clip();
  // the minimap is a crop of the illustrated city map itself, so it
  // shares the paintings' medium instead of flat vector rings
  const mapImg = ASSETS.map;
  const side = Math.min(mapImg.width, mapImg.height);
  ctx.drawImage(mapImg, (mapImg.width - side) / 2, (mapImg.height - side) / 2,
    side, side, cx - r, cy - r, r * 2, r * 2);
  const pos = (ring, angle) => {
    const rad = (r - 8) * (1 - ring / 10.5);
    return [cx + Math.cos(angle) * rad, cy + Math.sin(angle) * rad * 0.92];
  };
  const q = currentQuest(world);
  const [hx, hy] = pos(world.hero.ring, world.hero.angle);
  const [tx, ty] = pos(q.targetRing, q.targetAngle);
  ctx.strokeStyle = '#ffb52e';
  ctx.lineWidth = 4;
  ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.moveTo(hx, hy);
  ctx.quadraticCurveTo(cx, cy, tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#e8452c';
  ctx.beginPath(); ctx.arc(tx, ty, 7, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(hx, hy, 7, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2456a8';
  ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,64,40,0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
  label(ctx, 'N', cx, cy - r + 14, 19, '#5a4028');
  ctx.fillStyle = 'rgba(20,34,48,0.85)';
  rr(ctx, cx - 86, cy + r + 8, 172, 30, 8); ctx.fill();
  label(ctx, `${RINGS[Math.round(world.hero.ring)].name.split(' ')[0].toUpperCase()} RING · M MAP`,
    cx, cy + r + 23, 15, '#ffe9c4');
}

function drawReadouts(ctx, world, speedKmh, modeLabel) {
  ctx.fillStyle = 'rgba(20,34,48,0.72)'; rr(ctx, 964, 238, 292, 30, 8); ctx.fill();
  label(ctx, `◉ ${world.hero.coins} ember coins · ${world.questDone} quests done`,
    1244, 253, 18, '#ffe9c4', 'right');
  ctx.fillStyle = 'rgba(20,34,48,0.86)';
  rr(ctx, 1022, 578, 236, 96, 14); ctx.fill();
  label(ctx, modeLabel, 1044, 602, 17, '#ffd678', 'left');
  label(ctx, `${speedKmh}`, 1152, 640, 52, '#ffffff', 'right');
  label(ctx, 'km/h', 1240, 652, 20, '#cfe2ee', 'right', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  rr(ctx, 1044, 660, 192, 8, 4); ctx.fill();
  ctx.fillStyle = '#57d8b8';
  rr(ctx, 1044, 660, 192 * (0.55 + world.coreCharge * 0.45), 8, 4); ctx.fill();
  ctx.fillStyle = 'rgba(20,34,48,0.78)';
  rr(ctx, 300, 678, 680, 34, 9); ctx.fill();
  label(ctx, 'A/D walk the ring · W/S stairs · E interact / gondola · M map · Shift run',
    640, 695, 18, '#e8f2f8', 'center', 600);
}

function drawCountsStrip(ctx) {
  ctx.fillStyle = 'rgba(20,34,48,0.82)';
  rr(ctx, 22, 164, 316, 158, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,120,0.5)';
  ctx.lineWidth = 2;
  rr(ctx, 22, 164, 316, 158, 14); ctx.stroke();
  const lines = [
    `${COUNTS.rings} terrace rings`, `${COUNTS.landmarks} landmarks`,
    `${COUNTS.quests} quests`, `${COUNTS.residents} residents`,
    `${COUNTS.stations} gondola stations`,
  ];
  lines.forEach((line, i) => {
    label(ctx, '◆', 48, 192 + i * 28, 16, '#ffb52e', 'left');
    label(ctx, line, 72, 192 + i * 28, 21, '#ffe9c4', 'left', 700);
  });
}

function drawMap(ctx, world) {
  // the illustrated crater-city map fills the frame; route, markers and
  // labels are composited over the painting so the map reads as the
  // same world the hero walks, not a flat diagram
  ctx.drawImage(ASSETS.map, 0, 0, W, H);
  ctx.fillStyle = 'rgba(24,34,48,0.16)';
  ctx.fillRect(0, 0, W, H);
  const cx = 545, cy = 362;
  const pos = (ring, angle) => {
    const rx = 486 - ring * 50;
    const ry = 306 - ring * 32;
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
  };
  ctx.strokeStyle = 'rgba(255,244,214,0.5)';
  ctx.lineWidth = 2;
  for (const st of STATIONS) {
    if (st.ring !== 0) continue;
    const [sx, sy] = pos(0, st.angle);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(cx, cy); ctx.stroke();
  }
  for (const lm of LANDMARKS) {
    const [lx, ly] = pos(lm.ring, lm.angle);
    ctx.fillStyle = '#ffb52e';
    ctx.strokeStyle = 'rgba(90,52,16,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 11 * lm.height);
    ctx.lineTo(lx + 6, ly);
    ctx.lineTo(lx, ly + 6);
    ctx.lineTo(lx - 6, ly);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  for (const st of STATIONS) {
    const [sx, sy] = pos(st.ring, st.angle);
    ctx.fillStyle = '#b03a4b';
    ctx.strokeStyle = '#fff3da';
    ctx.lineWidth = 1.8;
    rr(ctx, sx - 8, sy - 7, 16, 14, 3); ctx.fill(); ctx.stroke();
  }
  for (const res of RESIDENTS) {
    const [rx, ry] = pos(res.ring, res.angle);
    ctx.fillStyle = `hsl(${res.coat} 70% 52%)`;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(rx, ry, 4.6, 0, TAU); ctx.fill(); ctx.stroke();
  }
  const q = currentQuest(world);
  const [hx, hy] = pos(world.hero.ring, world.hero.angle);
  const [tx, ty] = pos(q.targetRing, q.targetAngle);
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 10;
  ctx.setLineDash([13, 10]);
  ctx.beginPath(); ctx.moveTo(hx, hy);
  ctx.quadraticCurveTo(cx, cy - 60, tx, ty); ctx.stroke();
  ctx.strokeStyle = '#ffb52e';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(hx, hy);
  ctx.quadraticCurveTo(cx, cy - 60, tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#e8452c';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(tx, ty, 13, 0, TAU); ctx.fill(); ctx.stroke();
  label(ctx, '◆', tx, ty + 1, 16, '#ffffff');
  drawHeroSprite(ctx, hx, hy + 30, 96, Math.sin(world.hero.walkPhase) * 2);
  ctx.fillStyle = 'rgba(255,243,218,0.92)';
  rr(ctx, hx - 34, hy - 92, 68, 26, 8); ctx.fill();
  label(ctx, 'YOU', hx, hy - 79, 18, '#7a3a1e');
  RINGS.forEach((ring, i) => {
    const [nx, ny] = pos(i, -2.45);
    const text = `${i + 1} ${ring.name}`;
    ctx.font = '700 16px system-ui, sans-serif';
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = 'rgba(24,34,48,0.72)';
    rr(ctx, nx - tw - 18, ny - 13, tw + 16, 26, 8); ctx.fill();
    label(ctx, text, nx - 10, ny, 16, '#ffe9c4', 'right', 700);
  });
  ctx.fillStyle = 'rgba(20,34,48,0.9)';
  rr(ctx, 1006, 30, 252, 660, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,120,0.55)';
  ctx.lineWidth = 2;
  rr(ctx, 1006, 30, 252, 660, 16); ctx.stroke();
  label(ctx, 'CRATER RINGS', 1132, 72, 30, '#ffffff');
  label(ctx, 'the whole city sits', 1132, 104, 18, '#cfe2ee', 'center', 600);
  label(ctx, 'in a crater', 1132, 128, 18, '#cfe2ee', 'center', 600);
  const lines = [
    `${COUNTS.rings} terrace rings`, `${COUNTS.landmarks} landmarks`,
    `${COUNTS.quests} quests`, `${COUNTS.residents} residents`,
    `${COUNTS.stations} gondola stations`, '',
    '◆ your route', '● you', '▲ landmark', '▣ gondola station', '',
    `Quest: ${q.title}`, `${questDistance(world)} m · ${q.reward} coins`,
    `from ${q.giverName}`, '', 'Every road goes down.', 'Getting home means', 'climbing nine rings.',
  ];
  lines.forEach((line, i) => {
    label(ctx, line, 1132, 176 + i * 27, 19,
      line.startsWith('◆') ? '#ffb52e' : '#e8f2f8', 'center', 700);
  });
  ctx.fillStyle = 'rgba(24,34,48,0.78)';
  rr(ctx, 356, 682, 328, 30, 9); ctx.fill();
  label(ctx, 'M or E — back to the street', 520, 697, 18, '#ffe9c4', 'center', 700);
}

export function drawScene(ctx, world, shot) {
  if (world.mode === 'map') {
    drawMap(ctx, world);
    return;
  }
  const phase = world.hero.walkPhase;
  const charge = world.mode === 'core' ? Math.max(world.coreCharge, 0.62) : 0.25;
  if (shot === 'core' || world.mode === 'core') {
    // the illustrated Core plaza at ground level: crystal, wardens,
    // market stalls and gondolas overhead, hero in the foreground
    const img = ASSETS.core;
    const scale = Math.max(W / img.width, H / img.height) * 1.06;
    const w = img.width * scale;
    const h = img.height * scale;
    const ox = -Math.sin(world.hero.angle) * 22 - (w - W) / 2;
    ctx.drawImage(img, ox, (H - h) / 2, w, h);
  }
  else if (shot === 'ride' || world.mode === 'ride') drawRideBackdrop(ctx, world);
  else drawBackdrop(ctx, world, 1.1, 372);
  if (charge > 0.4) {
    const glow = ctx.createRadialGradient(W / 2, 330, 10, W / 2, 330, 300);
    glow.addColorStop(0, `rgba(170,235,255,${0.4 * charge})`);
    glow.addColorStop(1, 'rgba(170,235,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.fillStyle = 'rgba(20,34,48,0.45)';
  rr(ctx, W / 2 - 150, 182, 300, 28, 8); ctx.fill();
  label(ctx, `Star Core Spire · ${questDistance(world)} m`, W / 2, 196, 21, '#ffe9c4');

  if (shot === 'ride' || world.mode === 'ride') {
    drawCartSprite(ctx, 760, 706, 440);
    drawHeroSprite(ctx, 492, 712, 340, Math.sin(phase) * 5);
    ctx.fillStyle = 'rgba(20,34,48,0.55)';
    rr(ctx, 400, 282, 480, 40, 10); ctx.fill();
    label(ctx, `GONDOLA → ${RINGS[Math.round(world.ride ? world.ride.toRing : 8)].name.toUpperCase()}`,
      640, 302, 32, '#ffe9c4');
    drawQuestCard(ctx, world);
    drawCompass(ctx, world);
    drawMinimap(ctx, world);
    drawReadouts(ctx, world, 38, 'GONDOLA · CROSSING');
  } else if (shot === 'core' || world.mode === 'core') {
    ctx.strokeStyle = 'rgba(160,230,255,0.9)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(556, 560); ctx.quadraticCurveTo(610, 470, 640, 392); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(556, 560); ctx.quadraticCurveTo(610, 470, 640, 392); ctx.stroke();
    drawHeroSprite(ctx, 452, 716, 368, 0);
    ctx.fillStyle = 'rgba(255,243,218,0.9)';
    rr(ctx, 656, 452, 320, 28, 8); ctx.fill();
    label(ctx, 'Keeper Ansel · the wardens watch', 816, 466, 17, '#7a3a1e');
    label(ctx, 'WAKE THE STAR CORE', 660, 126, 40, '#fff8ea');
    ctx.fillStyle = 'rgba(20,34,48,0.55)';
    rr(ctx, 430, 150, 420, 34, 9); ctx.fill();
    label(ctx, `core charge ${Math.round(charge * 100)}% · hold E`, 640, 167, 21, '#9fe8ff');
    drawQuestCard(ctx, world);
    drawCompass(ctx, world);
    drawMinimap(ctx, world);
    drawReadouts(ctx, world, 0, 'CORE PLAZA · RING 9 OF 9');
  } else {
    if (shot === 'cover') {
      drawCountsStrip(ctx);
    }
    drawCartSprite(ctx, 902, 718, 318);
    ctx.fillStyle = 'rgba(255,243,218,0.88)'; rr(ctx, 764, 386, 276, 30, 8); ctx.fill();
    label(ctx, 'GONDOLA CART · E TO RIDE', 902, 401, 18, '#7a3a1e');
    drawHeroSprite(ctx, 400, 716, 344, Math.sin(phase) * 5);
    ctx.fillStyle = 'rgba(255,243,218,0.88)';
    rr(ctx, 226, 332, 348, 34, 9); ctx.fill();
    label(ctx, 'YOU · heart-shard in hand', 400, 349, 22, '#7a3a1e');
    drawQuestCard(ctx, world);
    drawCompass(ctx, world);
    drawMinimap(ctx, world);
    drawReadouts(ctx, world, world.hero.moving ? 9 : 0,
      'ON FOOT · RING ' + (Math.round(world.hero.ring) + 1) + ' OF 9');
  }
  if (world.message && world.time < world.messageUntil && shot !== 'cover') {
    ctx.fillStyle = 'rgba(20,34,48,0.88)';
    rr(ctx, 290, 596, 700, 40, 10); ctx.fill();
    label(ctx, world.message, 640, 616, 19, '#ffe9c4', 'center', 700);
  }
}
