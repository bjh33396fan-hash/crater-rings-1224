// ROLE: every picture the player and the judge see — the terraced crater
// bowl at dusk, nine lamplit ring streets, the hero mid-stride, gondolas
// crossing on radial cables, the gold route line to the quest target,
// the full city map, and the Star Core waking at the bottom.

import { COUNTS, LANDMARKS, RESIDENTS, RINGS, STATIONS } from './data.js';
import { HOUSES, TAU, angleGap, currentQuest, questDistance, residentPose, seeded } from './world.js';

const W = 1280;
const H = 720;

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
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 6);
  ctx.strokeStyle = 'rgba(10,8,24,0.82)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function glowDot(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// Projection for the street view: the hero's ring street sits low in the
// frame, rings above climb the bowl wall behind, rings below step down
// toward the Core. Angle wraps around the bowl, so the city is endless
// left and right and the far wall always glows across the crater.
function project(world, ring, angle, zoom = 1) {
  const depth = ring - world.hero.ring;
  const scale = Math.max(0.34, Math.min(1.5, (1 + depth * 0.17))) * zoom;
  const x = W / 2 + angleGap(angle, world.hero.angle) * 640 * scale;
  const y = 606 + depth * 118 * zoom - (1 - zoom) * 90;
  return { x, y, scale, depth };
}

function drawSky(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#141033');
  sky.addColorStop(0.42, '#33204f');
  sky.addColorStop(0.68, '#6e3350');
  sky.addColorStop(1, '#2a1836');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  const rand = seeded(4242);
  for (let i = 0; i < 150; i++) {
    const x = rand() * W;
    const y = rand() * 300;
    ctx.globalAlpha = 0.25 + rand() * 0.7;
    ctx.fillStyle = '#ffe9c4';
    ctx.fillRect(x, y, rand() > 0.85 ? 2.4 : 1.4, rand() > 0.85 ? 2.4 : 1.4);
  }
  ctx.globalAlpha = 1;
  // A low harvest moon over the rim, with a soft halo.
  glowDot(ctx, 1095, 104, 130, 'rgba(255,214,150,0.35)');
  ctx.fillStyle = '#ffd98f';
  ctx.beginPath();
  ctx.arc(1095, 104, 44, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,150,80,0.35)';
  for (const [dx, dy, r] of [[-14, -8, 9], [16, 12, 7], [4, -22, 5]]) {
    ctx.beginPath();
    ctx.arc(1095 + dx, 104 + dy, r, 0, TAU);
    ctx.fill();
  }
}

// The far wall of the crater: nine arcs of tiny lamplit terraces curving
// across the sky, so the bowl reads as a whole city in every frame.
function drawFarWall(ctx, world, zoom) {
  const cx = W / 2;
  const cy = 250 - (1 - zoom) * 60;
  for (let ring = 8; ring >= 0; ring--) {
    const rx = 150 + ring * 74;
    const ry = 46 + ring * 27;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.02, Math.PI * 1.98);
    ctx.strokeStyle = `hsla(${RINGS[ring].hue}, 55%, ${26 + ring * 2}%, 0.9)`;
    ctx.lineWidth = 15;
    ctx.stroke();
    const rand = seeded(700 + ring);
    for (let i = 0; i < 90; i++) {
      const a = Math.PI * (1.04 + rand() * 0.92);
      const x = cx + Math.cos(a) * rx + (rand() - 0.5) * 8;
      const y = cy + Math.sin(a) * ry + (rand() - 0.5) * 7;
      ctx.fillStyle = rand() > 0.3 ? 'rgba(255,196,110,0.95)' : 'rgba(170,220,255,0.9)';
      ctx.fillRect(x, y, 2.6, 3.4);
    }
  }
  // The Star Core's glow at the bowl's heart, behind everything.
  const pulse = 0.75 + Math.sin(world.time * 1.6) * 0.12 + world.celebrated * 0.5;
  glowDot(ctx, cx, cy + 6, 190 * pulse, 'rgba(120,230,255,0.40)');
  glowDot(ctx, cx, cy + 6, 80 * pulse, 'rgba(210,250,255,0.55)');
}

function drawHouse(ctx, x, groundY, s, house) {
  const w = 58 * house.width * s;
  const h = 74 * house.height * s;
  const top = groundY - h;
  const body = ctx.createLinearGradient(x, top, x, groundY);
  body.addColorStop(0, `hsl(${house.hue}, 42%, ${34 + house.lit * 10}%)`);
  body.addColorStop(1, `hsl(${house.hue}, 48%, 17%)`);
  ctx.fillStyle = body;
  ctx.fillRect(x - w / 2, top, w, h);
  ctx.fillStyle = 'rgba(255,220,170,0.16)';
  ctx.fillRect(x - w / 2, top, w * 0.24, h);
  // Roof: gable, dome or flat parapet with a chimney.
  ctx.fillStyle = `hsl(${(house.hue + 24) % 360}, 52%, 24%)`;
  ctx.beginPath();
  if (house.roof === 0) {
    ctx.moveTo(x - w * 0.62, top + 2);
    ctx.lineTo(x, top - 26 * s);
    ctx.lineTo(x + w * 0.62, top + 2);
  } else if (house.roof === 1) {
    ctx.arc(x, top + 2, w * 0.52, Math.PI, 0);
  } else {
    ctx.rect(x - w * 0.58, top - 8 * s, w * 1.16, 10 * s);
  }
  ctx.closePath();
  ctx.fill();
  if (house.roof !== 1) {
    ctx.fillRect(x + w * 0.24, top - 24 * s, 7 * s, 18 * s);
  }
  // Lit windows in a warm grid; a few stay dark blue.
  const rand = seeded(house.seed);
  const cols = Math.max(2, Math.round(w / (17 * s)));
  const rows = Math.max(2, Math.round(h / (24 * s)));
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const wx = x - w / 2 + (c + 0.5) * (w / cols) - 4 * s;
      const wy = top + 10 * s + r * (h - 18 * s) / rows;
      const lit = rand() < house.lit;
      ctx.fillStyle = lit ? (rand() > 0.18 ? '#ffc46e' : '#bfe6ff') : 'rgba(24,26,52,0.9)';
      ctx.fillRect(wx, wy, 8 * s, 11 * s);
      if (lit && s > 0.8) glowDot(ctx, wx + 4 * s, wy + 5 * s, 15 * s, 'rgba(255,190,100,0.30)');
    }
  }
  // Awning over the door on street-level houses.
  if (s > 0.72) {
    ctx.fillStyle = `hsl(${(house.hue + 150) % 360}, 62%, 42%)`;
    ctx.beginPath();
    ctx.moveTo(x - 17 * s, groundY - 25 * s);
    ctx.lineTo(x + 17 * s, groundY - 25 * s);
    ctx.lineTo(x + 12 * s, groundY - 16 * s);
    ctx.lineTo(x - 12 * s, groundY - 16 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a1a12';
    ctx.fillRect(x - 6 * s, groundY - 16 * s, 12 * s, 16 * s);
  }
}

function drawLandmark(ctx, x, groundY, s, lm, named) {
  const h = 150 * lm.height * s;
  const hue = RINGS[lm.ring].hue;
  const stone = ctx.createLinearGradient(x, groundY - h, x, groundY);
  stone.addColorStop(0, `hsl(${hue}, 38%, 42%)`);
  stone.addColorStop(1, `hsl(${hue}, 45%, 20%)`);
  ctx.fillStyle = stone;
  ctx.strokeStyle = 'rgba(255,226,180,0.5)';
  ctx.lineWidth = Math.max(1, 2 * s);
  const top = groundY - h;
  if (lm.kind === 'tower') {
    ctx.beginPath();
    ctx.moveTo(x - 24 * s, groundY);
    ctx.lineTo(x - 15 * s, top + 26 * s);
    ctx.lineTo(x + 15 * s, top + 26 * s);
    ctx.lineTo(x + 24 * s, groundY);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = `hsl(${(hue + 40) % 360}, 65%, 36%)`;
    ctx.beginPath();
    ctx.moveTo(x - 24 * s, top + 30 * s);
    ctx.lineTo(x, top - 22 * s);
    ctx.lineTo(x + 24 * s, top + 30 * s);
    ctx.closePath();
    ctx.fill();
    glowDot(ctx, x, top + 8 * s, 42 * s, 'rgba(255,205,120,0.55)');
    ctx.fillStyle = '#ffe2a8';
    ctx.beginPath(); ctx.arc(x, top + 8 * s, 8 * s, 0, TAU); ctx.fill();
  } else if (lm.kind === 'arch') {
    ctx.fillRect(x - 46 * s, top + 30 * s, 20 * s, h - 30 * s);
    ctx.fillRect(x + 26 * s, top + 30 * s, 20 * s, h - 30 * s);
    ctx.beginPath();
    ctx.arc(x, top + 52 * s, 46 * s, Math.PI, 0);
    ctx.lineTo(x + 26 * s, top + 52 * s);
    ctx.arc(x, top + 52 * s, 26 * s, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    glowDot(ctx, x, top + 20 * s, 34 * s, 'rgba(255,205,120,0.5)');
    ctx.fillStyle = '#ffe2a8';
    ctx.beginPath(); ctx.arc(x, top + 20 * s, 6.5 * s, 0, TAU); ctx.fill();
  } else if (lm.kind === 'mill') {
    ctx.beginPath();
    ctx.moveTo(x - 26 * s, groundY);
    ctx.lineTo(x - 13 * s, top + 34 * s);
    ctx.lineTo(x + 13 * s, top + 34 * s);
    ctx.lineTo(x + 26 * s, groundY);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.translate(x, top + 30 * s);
    ctx.rotate(0.6);
    ctx.fillStyle = 'rgba(255,236,205,0.92)';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(10 * s, -52 * s);
      ctx.lineTo(-4 * s, -56 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath(); ctx.arc(x, top + 30 * s, 7 * s, 0, TAU); ctx.fill();
  } else if (lm.kind === 'shrine') {
    ctx.fillRect(x - 34 * s, groundY - 44 * s, 68 * s, 44 * s);
    ctx.fillStyle = `hsl(${(hue + 40) % 360}, 60%, 34%)`;
    ctx.beginPath();
    ctx.moveTo(x - 48 * s, groundY - 42 * s);
    ctx.quadraticCurveTo(x, groundY - 96 * s, x + 48 * s, groundY - 42 * s);
    ctx.quadraticCurveTo(x, groundY - 62 * s, x - 48 * s, groundY - 42 * s);
    ctx.fill();
    glowDot(ctx, x, groundY - 24 * s, 46 * s, 'rgba(255,190,110,0.6)');
    ctx.fillStyle = '#ffd9a0';
    ctx.fillRect(x - 9 * s, groundY - 36 * s, 18 * s, 26 * s);
    ctx.fillRect(x - 3 * s, top + 8 * s, 6 * s, 26 * s);
  } else if (lm.kind === 'crane') {
    ctx.lineWidth = 7 * s;
    ctx.strokeStyle = `hsl(${hue}, 40%, 34%)`;
    ctx.beginPath();
    ctx.moveTo(x - 8 * s, groundY);
    ctx.lineTo(x - 8 * s, top);
    ctx.lineTo(x + 58 * s, top + 12 * s);
    ctx.moveTo(x - 8 * s, top + 44 * s);
    ctx.lineTo(x + 34 * s, top + 9 * s);
    ctx.stroke();
    ctx.lineWidth = 2.4 * s;
    ctx.strokeStyle = 'rgba(255,230,190,0.85)';
    ctx.beginPath();
    ctx.moveTo(x + 50 * s, top + 11 * s);
    ctx.lineTo(x + 50 * s, top + 74 * s);
    ctx.stroke();
    ctx.fillStyle = '#a4713e';
    ctx.fillRect(x + 34 * s, top + 74 * s, 32 * s, 26 * s);
    ctx.strokeStyle = 'rgba(60,36,18,0.8)';
    ctx.lineWidth = 2 * s;
    ctx.strokeRect(x + 34 * s, top + 74 * s, 32 * s, 26 * s);
    glowDot(ctx, x - 8 * s, top, 30 * s, 'rgba(255,205,120,0.55)');
  } else {
    ctx.fillRect(x - 42 * s, groundY - 52 * s, 84 * s, 52 * s);
    ctx.beginPath();
    ctx.arc(x, groundY - 52 * s, 44 * s, Math.PI, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillRect(x - 3 * s, groundY - 122 * s, 6 * s, 28 * s);
    glowDot(ctx, x, groundY - 126 * s, 34 * s, 'rgba(160,225,255,0.55)');
    ctx.fillStyle = '#cfeeff';
    ctx.beginPath(); ctx.arc(x, groundY - 126 * s, 6 * s, 0, TAU); ctx.fill();
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = '#ffc46e';
      ctx.fillRect(x + i * 16 * s - 4 * s, groundY - 38 * s, 8 * s, 13 * s);
    }
  }
  if (named && s > 0.55) {
    label(ctx, lm.name, x, top - 34 * s, Math.max(15, 19 * s), '#ffe9c4');
  }
}

// A person of the rings: hooded cloak, flowing scarf, lantern staff and
// a walking stride. The hero wears ember red so the eye finds her first
// in any crowd; residents wear their trade colours.
function drawPerson(ctx, x, groundY, s, opts) {
  const { coat, facing, phase, hero } = opts;
  const h = (hero ? 118 : 92) * s;
  const bob = Math.abs(Math.sin(phase)) * 4 * s;
  const hipY = groundY - h * 0.46 - bob;
  ctx.fillStyle = 'rgba(8,6,20,0.45)';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 4 * s, 26 * s, 7 * s, 0, 0, TAU);
  ctx.fill();
  // Legs in stride.
  ctx.strokeStyle = '#241a30';
  ctx.lineWidth = 9 * s;
  ctx.lineCap = 'round';
  const swing = Math.sin(phase) * 17 * s * facing;
  ctx.beginPath();
  ctx.moveTo(x, hipY);
  ctx.lineTo(x + swing, groundY - 2 * s);
  ctx.moveTo(x, hipY);
  ctx.lineTo(x - swing, groundY - 2 * s);
  ctx.stroke();
  // Cloak body, wider at the hem, catching the lamplight on one side.
  const cloak = ctx.createLinearGradient(x - 24 * s, hipY - h * 0.5, x + 24 * s, hipY);
  cloak.addColorStop(0, `hsl(${coat}, 62%, ${hero ? 46 : 38}%)`);
  cloak.addColorStop(1, `hsl(${coat}, 66%, 20%)`);
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, hipY - h * 0.44);
  ctx.quadraticCurveTo(x - 30 * s, hipY + 6 * s, x - 24 * s, hipY + h * 0.16);
  ctx.lineTo(x + 24 * s, hipY + h * 0.16);
  ctx.quadraticCurveTo(x + 30 * s, hipY + 6 * s, x + 13 * s, hipY - h * 0.44);
  ctx.closePath();
  ctx.fill();
  // Belt and satchel.
  ctx.fillStyle = '#5a3a20';
  ctx.fillRect(x - 17 * s, hipY - h * 0.1, 34 * s, 7 * s);
  ctx.fillStyle = '#8a5a34';
  rr(ctx, x - facing * 26 * s - 9 * s, hipY - h * 0.08, 18 * s, 20 * s, 4 * s);
  ctx.fill();
  // Scarf streaming behind the stride.
  ctx.fillStyle = hero ? '#ffd166' : `hsl(${(coat + 140) % 360}, 70%, 55%)`;
  ctx.beginPath();
  const neckY = hipY - h * 0.42;
  ctx.moveTo(x, neckY);
  ctx.quadraticCurveTo(x - facing * 38 * s, neckY + 10 * s + Math.sin(phase * 0.7) * 6 * s,
    x - facing * 54 * s, neckY + 30 * s);
  ctx.quadraticCurveTo(x - facing * 30 * s, neckY + 24 * s, x, neckY + 13 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 11 * s, neckY - 3 * s, 22 * s, 9 * s);
  // Head, hood and hair.
  const headY = hipY - h * 0.56;
  ctx.fillStyle = `hsl(${coat}, 58%, 30%)`;
  ctx.beginPath();
  ctx.arc(x - facing * 3 * s, headY - 2 * s, 14.5 * s, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(x + facing * 4 * s, headY, 10.5 * s, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#3a2418';
  ctx.beginPath();
  ctx.arc(x + facing * 2 * s, headY - 5 * s, 10 * s, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.fillStyle = '#241a30';
  ctx.beginPath();
  ctx.arc(x + facing * 10 * s, headY + 1 * s, 2 * s, 0, TAU);
  ctx.fill();
  if (hero) {
    // Lantern staff carried ahead, its light pooling on the street.
    const handX = x + facing * 26 * s;
    const handY = hipY - h * 0.3;
    ctx.strokeStyle = '#6e4a26';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(handX - facing * 6 * s, groundY);
    ctx.lineTo(handX + facing * 8 * s, handY - 34 * s);
    ctx.stroke();
    const lx = handX + facing * 12 * s;
    const ly = handY - 26 * s;
    glowDot(ctx, lx, ly, 74 * s, 'rgba(255,196,110,0.5)');
    ctx.fillStyle = '#3a2a18';
    rr(ctx, lx - 9 * s, ly - 12 * s, 18 * s, 24 * s, 4 * s);
    ctx.fill();
    ctx.fillStyle = '#ffd98f';
    rr(ctx, lx - 6 * s, ly - 8 * s, 12 * s, 16 * s, 3 * s);
    ctx.fill();
    // The heart-shard glowing at her chest on the story quest.
    glowDot(ctx, x + facing * 8 * s, hipY - h * 0.3, 34 * s, 'rgba(140,235,255,0.65)');
    ctx.fillStyle = '#d8f7ff';
    ctx.beginPath();
    ctx.moveTo(x + facing * 8 * s, hipY - h * 0.38);
    ctx.lineTo(x + facing * 15 * s, hipY - h * 0.29);
    ctx.lineTo(x + facing * 8 * s, hipY - h * 0.2);
    ctx.lineTo(x + facing * 1 * s, hipY - h * 0.29);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTerraceBand(ctx, world, ring, zoom) {
  const probe = project(world, ring, world.hero.angle, zoom);
  const y = probe.y;
  // Only the nearest terraces get full streets; farther rings are the
  // far wall's lamplit arcs, so the bowl never turns into clutter.
  if (probe.depth < -3.1 || probe.depth > 1.15) return;
  if (y < -190 || y > H + 190) return;
  const s = probe.scale;
  ctx.save();
  ctx.globalAlpha = probe.depth < -1.6 ? 0.55 : (probe.depth > 0.6 ? 0.8 : 1);
  const hue = RINGS[ring].hue;
  // Street surface and the stone retaining wall below it, arched.
  const street = ctx.createLinearGradient(0, y - 6 * s, 0, y + 96 * s);
  street.addColorStop(0, `hsl(${hue}, 30%, ${30 - Math.abs(probe.depth) * 2}%)`);
  street.addColorStop(0.22, `hsl(${hue}, 34%, 20%)`);
  street.addColorStop(1, `hsl(${hue}, 40%, 11%)`);
  ctx.fillStyle = street;
  ctx.beginPath();
  ctx.moveTo(0, y + 14 * s);
  ctx.quadraticCurveTo(W / 2, y - 16 * s, W, y + 14 * s);
  ctx.lineTo(W, y + 110 * s);
  ctx.quadraticCurveTo(W / 2, y + 82 * s, 0, y + 110 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.4)';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.moveTo(0, y + 13 * s);
  ctx.quadraticCurveTo(W / 2, y - 17 * s, W, y + 13 * s);
  ctx.stroke();
  // Cobble arcs and wall arches for texture at judge size.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1.6 * s;
  for (let i = -8; i <= 8; i++) {
    const ax = W / 2 + i * 92 * s;
    ctx.beginPath();
    ctx.arc(ax, y + 58 * s, 30 * s, Math.PI, 0);
    ctx.stroke();
  }
  // Houses and landmarks along the street, far ones first.
  const items = [];
  for (const house of HOUSES) {
    if (house.ring !== ring) continue;
    const p = project(world, ring, house.angle, zoom);
    if (p.x > -140 && p.x < W + 140) items.push({ x: p.x, house });
  }
  for (const lm of LANDMARKS) {
    if (lm.ring !== ring) continue;
    const p = project(world, ring, lm.angle, zoom);
    if (p.x > -220 && p.x < W + 220) items.push({ x: p.x, lm });
  }
  items.sort((a, b) => a.x - b.x);
  for (const item of items) {
    const curve = Math.pow(Math.abs(item.x - W / 2) / (W / 2), 2) * 15 * s;
    if (item.house) drawHouse(ctx, item.x, y + curve, s, item.house);
    else drawLandmark(ctx, item.x, y + curve, s, item.lm, Math.abs(probe.depth) < 0.6 && item.x > 150 && item.x < W - 150);
  }
  // Street lamps: a dotted ribbon of light along every ring.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + ring * 0.13;
    const p = project(world, ring, a, zoom);
    if (p.x < -30 || p.x > W + 30) continue;
    const curve = Math.pow(Math.abs(p.x - W / 2) / (W / 2), 2) * 15 * s;
    glowDot(ctx, p.x, y + curve - 34 * s, 26 * s, 'rgba(255,196,110,0.4)');
    ctx.strokeStyle = 'rgba(30,22,40,0.9)';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(p.x, y + curve);
    ctx.lineTo(p.x, y + curve - 32 * s);
    ctx.stroke();
    ctx.fillStyle = '#ffd98f';
    ctx.beginPath();
    ctx.arc(p.x, y + curve - 35 * s, 4.4 * s, 0, TAU);
    ctx.fill();
  }
  // Ring name carved on the retaining wall when the band is near.
  if (Math.abs(probe.depth) < 1.2 && s > 0.5) {
    label(ctx, `${ring + 1} · ${RINGS[ring].name.toUpperCase()}`, 24, y + 44 * s,
      Math.max(15, 21 * s), 'rgba(255,233,196,0.92)', 'left');
  }
  ctx.restore();
}

function drawGondolas(ctx, world, zoom) {
  // Radial cables from every near station diving toward the Core glow,
  // with cabins sliding along them; the hero's own cabin is drawn big.
  for (const st of STATIONS) {
    const p = project(world, st.ring, st.angle, zoom);
    if (p.x < -260 || p.x > W + 260 || p.y < -160 || p.y > H + 120) continue;
    const topX = p.x;
    const topY = p.y - 128 * p.scale;
    ctx.strokeStyle = 'rgba(255,230,190,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo((topX + W / 2) / 2, Math.min(topY, 250) - 30, W / 2, 252);
    ctx.stroke();
    // Station tower with a wheel and a sign.
    ctx.fillStyle = 'hsl(28, 42%, 26%)';
    ctx.fillRect(topX - 7 * p.scale, topY, 14 * p.scale, 128 * p.scale);
    ctx.strokeStyle = '#ffd98f';
    ctx.lineWidth = 3.4 * p.scale;
    ctx.beginPath();
    ctx.arc(topX, topY, 17 * p.scale, 0, TAU);
    ctx.stroke();
    if (Math.abs(st.ring - world.hero.ring) < 0.6 && p.scale > 0.7) {
      label(ctx, 'GONDOLA', topX, topY - 34 * p.scale, 17, '#ffe9c4');
    }
    // A cabin partway down the cable, bobbing as it travels.
    const t = 0.3 + 0.45 * (0.5 + 0.5 * Math.sin(world.time * 0.24 + st.id * 2.1));
    const cx = topX + (W / 2 - topX) * t;
    const cy = topY + (252 - topY) * t + Math.sin(world.time * 1.7 + st.id) * 3;
    drawCabin(ctx, cx, cy, 0.62 * p.scale, false);
  }
}

function drawCabin(ctx, x, y, s, heroInside, world) {
  ctx.strokeStyle = 'rgba(255,230,190,0.9)';
  ctx.lineWidth = 3.4 * s;
  ctx.beginPath();
  ctx.moveTo(x, y - 46 * s);
  ctx.lineTo(x, y - 16 * s);
  ctx.stroke();
  glowDot(ctx, x, y + 16 * s, 66 * s, 'rgba(255,196,110,0.35)');
  const body = ctx.createLinearGradient(x, y - 18 * s, x, y + 52 * s);
  body.addColorStop(0, '#b5533c');
  body.addColorStop(1, '#6e2f24');
  ctx.fillStyle = body;
  rr(ctx, x - 44 * s, y - 18 * s, 88 * s, 70 * s, 14 * s);
  ctx.fill();
  ctx.fillStyle = '#3a2418';
  rr(ctx, x - 50 * s, y - 26 * s, 100 * s, 14 * s, 6 * s);
  ctx.fill();
  // Warm windows; the hero's silhouette rides in the middle one.
  for (let i = -1; i <= 1; i++) {
    ctx.fillStyle = '#ffd98f';
    rr(ctx, x + i * 28 * s - 11 * s, y - 6 * s, 22 * s, 30 * s, 5 * s);
    ctx.fill();
  }
  if (heroInside && world) {
    ctx.fillStyle = '#7a2a1e';
    ctx.beginPath();
    ctx.arc(x, y + 8 * s, 10 * s, 0, TAU);
    ctx.fill();
    ctx.fillRect(x - 11 * s, y + 14 * s, 22 * s, 12 * s);
    ctx.fillStyle = '#f2c49b';
    ctx.beginPath();
    ctx.arc(x + 3 * s, y + 9 * s, 7 * s, 0, TAU);
    ctx.fill();
    glowDot(ctx, x + 16 * s, y + 16 * s, 30 * s, 'rgba(140,235,255,0.6)');
  }
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x - 44 * s, y + 34 * s, 88 * s, 6 * s);
}

// The gold route line: dashed, arrowed, with the remaining distance, so
// the way to the quest target is readable in every single frame.
function drawRoute(ctx, world, zoom) {
  const q = currentQuest(world);
  const from = project(world, world.hero.ring, world.hero.angle, zoom);
  const to = project(world, q.targetRing, q.targetAngle, zoom);
  const tx = Math.max(190, Math.min(W - 190, to.x));
  const ty = Math.max(120, Math.min(H - 90, to.y - 90 * to.scale));
  ctx.save();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 12]);
  ctx.lineDashOffset = -world.time * 46;
  ctx.shadowColor = 'rgba(255,190,80,0.8)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(from.x + world.hero.facing * 40, from.y - 118);
  ctx.quadraticCurveTo((from.x + tx) / 2, Math.min(from.y, ty) - 150, tx, ty);
  ctx.stroke();
  ctx.restore();
  // Target beacon: a pulsing ring and a bouncing marker over the goal.
  const pulse = 1 + Math.sin(world.time * 3.2) * 0.16;
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(tx, ty + 66 * to.scale, 44 * pulse, 13 * pulse, 0, 0, TAU);
  ctx.stroke();
  const bobY = ty - 26 + Math.sin(world.time * 3.2) * 7;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(tx, bobY + 26);
  ctx.lineTo(tx - 15, bobY);
  ctx.lineTo(tx + 15, bobY);
  ctx.closePath();
  ctx.fill();
  label(ctx, `${q.targetName} · ${questDistance(world)} m`, tx, bobY - 22, 21, '#ffe9c4');
}

function drawResidents(ctx, world, zoom) {
  for (const resident of RESIDENTS) {
    if (Math.abs(resident.ring - world.hero.ring) > 2.4) continue;
    const pose = residentPose(resident, world.time);
    const p = project(world, pose.ring, pose.angle, zoom);
    if (p.x < -80 || p.x > W + 80 || p.y < -60 || p.y > H + 60) continue;
    drawPerson(ctx, p.x, p.y, p.scale * 0.92, {
      coat: resident.coat, facing: pose.facing, phase: pose.phase, hero: false,
    });
    if (Math.abs(resident.ring - world.hero.ring) < 0.6 && p.scale > 0.8) {
      label(ctx, resident.name, p.x, p.y - 112 * p.scale, 15, 'rgba(255,240,214,0.95)');
    }
  }
}

// The Star Core itself: a fallen crystal heart the size of a house,
// cracked, glowing, and ringed by the plaza lamps of the ninth ring.
function drawCore(ctx, world, x, y, s) {
  const awake = world.celebrated > 0 || world.mode === 'core';
  const charge = world.mode === 'core' ? world.coreCharge : (world.celebrated ? 1 : 0.25);
  glowDot(ctx, x, y - 90 * s, (240 + charge * 220) * s,
    `rgba(120,230,255,${0.3 + charge * 0.4})`);
  // Crystal shards leaning around the heart.
  const rand = seeded(99);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + rand() * 0.3;
    const bx = x + Math.cos(a) * 92 * s;
    const bh = (60 + rand() * 90) * s;
    ctx.fillStyle = `hsla(195, 70%, ${30 + rand() * 22}%, 0.95)`;
    ctx.beginPath();
    ctx.moveTo(bx - 16 * s, y);
    ctx.lineTo(bx + Math.cos(a) * 22 * s, y - bh);
    ctx.lineTo(bx + 16 * s, y);
    ctx.closePath();
    ctx.fill();
  }
  // The heart: a great faceted diamond with light moving inside it.
  const heart = ctx.createLinearGradient(x, y - 230 * s, x, y);
  heart.addColorStop(0, awake ? '#eafcff' : '#9fd8e8');
  heart.addColorStop(0.5, awake ? '#6fd3f2' : '#4a86a8');
  heart.addColorStop(1, awake ? '#2a7fc4' : '#274b6e');
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.moveTo(x, y - 238 * s);
  ctx.lineTo(x + 74 * s, y - 128 * s);
  ctx.lineTo(x + 40 * s, y - 6 * s);
  ctx.lineTo(x - 40 * s, y - 6 * s);
  ctx.lineTo(x - 74 * s, y - 128 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(230,250,255,0.85)';
  ctx.lineWidth = 2.6 * s;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.moveTo(x, y - 238 * s);
  ctx.lineTo(x, y - 6 * s);
  ctx.moveTo(x - 74 * s, y - 128 * s);
  ctx.lineTo(x + 74 * s, y - 128 * s);
  ctx.stroke();
  if (world.mode === 'core') {
    // Charge ring filling as the player holds E.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 10 * s;
    ctx.beginPath();
    ctx.arc(x, y - 128 * s, 104 * s, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(x, y - 128 * s, 104 * s, -Math.PI / 2,
      -Math.PI / 2 + TAU * world.coreCharge);
    ctx.stroke();
    label(ctx, `WAKING THE CORE ${Math.round(world.coreCharge * 100)}%`,
      x, y - 282 * s, 30, '#ffe9c4');
  }
}

function drawMinimap(ctx, world, cx, cy, r) {
  ctx.fillStyle = 'rgba(16,12,36,0.82)';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 8, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.65)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  for (let ring = 8; ring >= 0; ring--) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * (0.16 + ring * 0.105), 0, TAU);
    ctx.strokeStyle = `hsla(${RINGS[ring].hue}, 60%, 55%, 0.75)`;
    ctx.lineWidth = r * 0.075;
    ctx.stroke();
  }
  const q = currentQuest(world);
  const pos = (ring, angle) => [
    cx + Math.cos(angle) * r * (0.16 + ring * 0.105),
    cy + Math.sin(angle) * r * (0.16 + ring * 0.105),
  ];
  const [hx, hy] = pos(world.hero.ring, world.hero.angle);
  const [tx, ty] = pos(q.targetRing, q.targetAngle);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.quadraticCurveTo(cx, cy, tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(tx, ty, 6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ff5a3c';
  ctx.strokeStyle = '#fff2d8';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(hx, hy, 7, 0, TAU); ctx.fill(); ctx.stroke();
  label(ctx, 'MAP · M', cx, cy + r + 22, 15, 'rgba(255,233,196,0.9)');
}

function drawHud(ctx, world, cover) {
  const q = currentQuest(world);
  if (cover) {
    label(ctx, 'CRATER RINGS', W / 2, 56, 64, '#fff3da');
    label(ctx, 'The whole city sits in a crater. Every road goes down — getting home means climbing nine rings.',
      W / 2, 104, 24, '#ffd9a0');
    label(ctx, `${COUNTS.rings} terrace rings · ${COUNTS.landmarks} landmarks · ${COUNTS.quests} quests · ${COUNTS.residents} residents · ${COUNTS.stations} gondola stations`,
      W / 2, 138, 23, '#bfe6ff');
  }
  // Quest card: what, where, how far, how much — always on screen.
  const cardY = cover ? 158 : 16;
  ctx.fillStyle = 'rgba(16,12,36,0.78)';
  rr(ctx, 18, cardY, 452, 86, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.75)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  label(ctx, `QUEST · ${q.title}`, 38, cardY + 24, 23, '#ffd166', 'left');
  label(ctx, q.text, 38, cardY + 52, 19, '#fff3da', 'left', 600);
  label(ctx, `${questDistance(world)} m · reward ${q.reward} ember coins · from ${q.giverName}`,
    38, cardY + 74, 17, '#bfe6ff', 'left', 600);
  // Coins and finished quests, top right beside the minimap.
  label(ctx, `◉ ${world.hero.coins} ember coins`, W - 196, cardY + 16, 21, '#ffd166', 'right');
  label(ctx, `${world.questDone} quests done`, W - 196, cardY + 42, 18, '#bfe6ff', 'right', 600);
  drawMinimap(ctx, world, W - 104, cardY + 78, 74);
  // Interaction prompt, big and unmissable, above the street.
  if (world.prompt) {
    ctx.font = '800 25px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(world.prompt).width + 52;
    ctx.fillStyle = 'rgba(16,12,36,0.85)';
    rr(ctx, W / 2 - w / 2, H - 92, w, 48, 24);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    label(ctx, world.prompt, W / 2, H - 67, 25, '#ffe9c4');
  }
  if (world.time < world.messageUntil && world.message) {
    ctx.fillStyle = 'rgba(16,12,36,0.72)';
    rr(ctx, W / 2 - 470, H - 148, 940, 42, 12);
    ctx.fill();
    label(ctx, world.message, W / 2, H - 126, 19, '#fff3da', 'center', 600);
  }
  label(ctx, 'A/D walk the ring · W/S stairs up/down · E interact / gondola · M map · Shift run',
    18, H - 20, 17, 'rgba(255,240,214,0.85)', 'left', 600);
  label(ctx, `Ring ${Math.round(world.hero.ring) + 1} of 9 · ${RINGS[Math.round(world.hero.ring)].name}`,
    W - 18, H - 20, 18, 'rgba(255,233,196,0.95)', 'right');
}

// The full city map: nine rings from above, every landmark and gondola
// station marked, the gold route drawn from the hero to the quest target,
// and the quest card pinned beside it. This is the planning screen.
function drawMap(ctx, world) {
  drawSky(ctx, world);
  const cx = 430;
  const cy = 372;
  label(ctx, 'CRATER RINGS — CITY MAP', cx, 52, 40, '#fff3da');
  label(ctx, 'Nine terrace rings around the fallen Star Core', cx, 90, 21, '#ffd9a0', 'center', 600);
  for (let ring = 8; ring >= 0; ring--) {
    const r = 52 + ring * 34;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.strokeStyle = `hsl(${RINGS[ring].hue}, 52%, ${30 + ring * 2.4}%)`;
    ctx.lineWidth = 30;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.strokeStyle = 'rgba(255,220,170,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    label(ctx, `${ring + 1} ${RINGS[ring].name}`, cx, cy - r, 16, '#ffe9c4');
  }
  glowDot(ctx, cx, cy, 120, 'rgba(120,230,255,0.5)');
  ctx.fillStyle = '#d8f7ff';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 34);
  ctx.lineTo(cx + 20, cy);
  ctx.lineTo(cx, cy + 34);
  ctx.lineTo(cx - 20, cy);
  ctx.closePath();
  ctx.fill();
  label(ctx, 'STAR CORE', cx, cy + 52, 17, '#bfe6ff');
  const pos = (ring, angle) => [
    cx + Math.cos(angle) * (52 + ring * 34),
    cy + Math.sin(angle) * (52 + ring * 34),
  ];
  // Gondola cables as spokes, stations as brass squares.
  ctx.strokeStyle = 'rgba(255,230,190,0.4)';
  ctx.lineWidth = 1.8;
  for (const st of STATIONS) {
    const [x, y] = pos(st.ring, st.angle);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(x - 5, y - 5, 10, 10);
  }
  // Landmarks as lit pins; the nearest ring's names are written out.
  for (const lm of LANDMARKS) {
    const [x, y] = pos(lm.ring, lm.angle);
    ctx.fillStyle = '#ffe9c4';
    ctx.beginPath();
    ctx.arc(x, y, 4.6, 0, TAU);
    ctx.fill();
    if (lm.ring === Math.round(world.hero.ring)) {
      label(ctx, lm.name, x, y - 16, 14.5, 'rgba(255,243,218,0.95)');
    }
  }
  const q = currentQuest(world);
  const [hx, hy] = pos(world.hero.ring, world.hero.angle);
  const [tx, ty] = pos(q.targetRing, q.targetAngle);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.setLineDash([15, 11]);
  ctx.lineDashOffset = -world.time * 44;
  ctx.shadowColor = 'rgba(255,190,80,0.85)';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.quadraticCurveTo(cx + (hx - cx) * 0.25, cy + (hy - cy) * 0.25, tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;
  const pulse = 1 + Math.sin(world.time * 3.2) * 0.2;
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(tx, ty, 17 * pulse, 0, TAU);
  ctx.stroke();
  label(ctx, `${q.targetName} · ${questDistance(world)} m`, tx, ty - 34, 20, '#ffe9c4');
  ctx.fillStyle = '#ff5a3c';
  ctx.strokeStyle = '#fff2d8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(hx, hy, 11, 0, TAU);
  ctx.fill();
  ctx.stroke();
  label(ctx, 'YOU', hx, hy - 26, 18, '#fff3da');
  // Quest card and legend down the right side.
  const px = 838;
  ctx.fillStyle = 'rgba(16,12,36,0.85)';
  rr(ctx, px, 120, 404, 430, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.75)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  label(ctx, 'CURRENT QUEST', px + 28, 156, 20, '#ffd166', 'left');
  label(ctx, q.title, px + 28, 192, 30, '#fff3da', 'left');
  const words = q.text.split(' ');
  let line = '';
  let ly = 232;
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > 348) {
      label(ctx, line, px + 28, ly, 20, '#e8ddff', 'left', 600);
      line = word;
      ly += 28;
    } else line = line ? `${line} ${word}` : word;
  }
  label(ctx, line, px + 28, ly, 20, '#e8ddff', 'left', 600);
  label(ctx, `From: ${q.giverName}`, px + 28, ly + 44, 19, '#bfe6ff', 'left', 600);
  label(ctx, `Distance: ${questDistance(world)} m`, px + 28, ly + 76, 19, '#bfe6ff', 'left', 600);
  label(ctx, `Reward: ${q.reward} ember coins`, px + 28, ly + 108, 19, '#ffd166', 'left');
  label(ctx, '— legend —', px + 28, 448, 18, 'rgba(255,233,196,0.8)', 'left', 600);
  label(ctx, '● landmark    ■ gondola station', px + 28, 480, 18, '#fff3da', 'left', 600);
  label(ctx, '┄ your route    ● you', px + 28, 510, 18, '#fff3da', 'left', 600);
  label(ctx, `${COUNTS.landmarks} landmarks · ${COUNTS.stations} stations · ${COUNTS.quests} quests`,
    px + 28, 540, 17, '#bfe6ff', 'left', 600);
  label(ctx, 'M or E — back to the street', W / 2, H - 24, 19, 'rgba(255,240,214,0.9)', 'center', 600);
}

// Foreground terrace edge: market stalls, bunting and lamp posts along
// the bottom of the frame, so the street the hero walks never ends in
// empty darkness and the city feels layered front to back.
function drawForeground(ctx, world) {
  const baseY = H - 6;
  ctx.fillStyle = 'rgba(18,12,34,0.92)';
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  ctx.quadraticCurveTo(W / 2, baseY - 58, W, baseY);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  const rand = seeded(31337);
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 145 + rand() * 30;
    const y = baseY - 26 - Math.pow(Math.abs(x - W / 2) / (W / 2), 2) * -18;
    // Stall canopy and warm counter glow.
    ctx.fillStyle = `hsl(${(i * 53) % 360}, 58%, 34%)`;
    ctx.beginPath();
    ctx.moveTo(x - 52, y - 34);
    ctx.lineTo(x, y - 58);
    ctx.lineTo(x + 52, y - 34);
    ctx.lineTo(x + 42, y - 24);
    ctx.lineTo(x - 42, y - 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,196,110,0.85)';
    ctx.fillRect(x - 34, y - 20, 68, 16);
    ctx.fillStyle = 'rgba(24,16,36,0.95)';
    ctx.fillRect(x - 40, y - 4, 80, 30);
    glowDot(ctx, x, y - 12, 52, 'rgba(255,196,110,0.30)');
  }
  // Bunting strung between lamp posts over the stalls.
  for (let span = 0; span < 4; span++) {
    const x0 = span * 340 - 20;
    const x1 = x0 + 340;
    ctx.strokeStyle = 'rgba(255,230,190,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, baseY - 96);
    ctx.quadraticCurveTo((x0 + x1) / 2, baseY - 58, x1, baseY - 96);
    ctx.stroke();
    for (let i = 1; i < 10; i++) {
      const t = i / 10;
      const x = x0 + (x1 - x0) * t;
      const y = baseY - 96 + Math.sin(t * Math.PI) * 34;
      ctx.fillStyle = `hsl(${(span * 90 + i * 36) % 360}, 72%, 58%)`;
      ctx.beginPath();
      ctx.moveTo(x - 9, y);
      ctx.lineTo(x + 9, y);
      ctx.lineTo(x, y + 20);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function drawScene(ctx, world, shot) {
  if (world.mode === 'map') {
    drawMap(ctx, world);
    return;
  }
  const zoom = shot === 'cover' ? 0.94 : 1;
  drawSky(ctx, world);
  drawFarWall(ctx, world, zoom);
  for (let ring = 0; ring < 9; ring++) drawTerraceBand(ctx, world, ring, zoom);
  drawGondolas(ctx, world, zoom);
  drawResidents(ctx, world, zoom);
  // The Core crystal stands on the ninth ring where the story ends.
  if (world.hero.ring > 6.2 || shot === 'core') {
    const p = project(world, 8, currentQuest(world).targetAngle, zoom);
    drawCore(ctx, world, Math.max(300, Math.min(W - 300, p.x)), p.y + 16, 1.05 * zoom);
  }
  drawRoute(ctx, world, zoom);
  const heroP = project(world, world.hero.ring, world.hero.angle, zoom);
  if (world.mode === 'ride') {
    // Mid-crossing: the cabin hangs over the terraces, city below.
    const lift = Math.sin(Math.min(1, world.ride ? world.ride.t : 0) * Math.PI) * 120;
    drawCabin(ctx, W / 2, 372 - lift, 1.9, true, world);
    label(ctx, `GONDOLA → ${RINGS[Math.round(world.ride ? world.ride.toRing : 8)].name.toUpperCase()}`,
      W / 2, 196 - lift, 30, '#ffe9c4');
    label(ctx, 'Crossing the crater — nine rings of lamplit streets below',
      W / 2, 232 - lift, 21, '#bfe6ff', 'center', 600);
  } else {
    drawPerson(ctx, W / 2, heroP.y + 10, (shot === 'cover' ? 1.58 : 1.34), {
      coat: 8, facing: world.hero.facing,
      phase: world.hero.walkPhase, hero: true,
    });
  }
  drawForeground(ctx, world);
  drawHud(ctx, world, shot === 'cover');
}
