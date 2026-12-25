// ROLE: every picture the player and the judge see — the whole crater
// city from above at an angle, nine dense terrace rings filling the
// frame like a living map, the hero mid-journey, gondolas crossing on
// radial cables, the gold route line to the quest target, the full
// city map, and the Star Core waking at the bottom of the bowl.

import { COUNTS, LANDMARKS, RESIDENTS, RINGS, STATIONS } from './data.js';
import { HOUSES, TAU, currentQuest, questDistance, residentPose, seeded } from './world.js';

const W = 1280;
const H = 720;
const SQUASH = 0.60;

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
  ctx.strokeStyle = 'rgba(10,8,24,0.85)';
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

function planRadius(ring) {
  return 104 - ring * 10.5;
}

function makeCamera(focusRing, focusAngle, zoom, anchorX, anchorY) {
  const r = planRadius(focusRing);
  return {
    zoom,
    ox: anchorX - Math.cos(focusAngle) * r * zoom,
    oy: anchorY - Math.sin(focusAngle) * r * zoom * SQUASH
      + (8 - focusRing) * 2.1 * zoom,
  };
}

function project(cam, ring, angle) {
  const r = planRadius(ring);
  return {
    x: cam.ox + Math.cos(angle) * r * cam.zoom,
    y: cam.oy + Math.sin(angle) * r * cam.zoom * SQUASH
      - (8 - ring) * 2.1 * cam.zoom,
  };
}

function projectPlan(cam, px, py, lift = 0) {
  return {
    x: cam.ox + px * cam.zoom,
    y: cam.oy + py * cam.zoom * SQUASH - lift * cam.zoom,
  };
}

function drawRock(ctx) {
  const g = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 820);
  g.addColorStop(0, '#2c2145');
  g.addColorStop(0.55, '#1d1638');
  g.addColorStop(1, '#0d0a22');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const rand = seeded(777);
  for (let i = 0; i < 420; i++) {
    const x = rand() * W;
    const y = rand() * H;
    ctx.globalAlpha = 0.12 + rand() * 0.4;
    ctx.fillStyle = rand() > 0.82 ? '#ffe9c4' : '#8d7fc0';
    ctx.fillRect(x, y, 1 + rand() * 2.2, 1 + rand() * 2.2);
  }
  ctx.globalAlpha = 1;
}

function drawTerraces(ctx, cam) {
  for (let ring = 0; ring < 9; ring++) {
    const outer = planRadius(ring) + 5.6;
    const c = projectPlan(cam, 0, 0, (8 - ring) * 2.1);
    const hue = RINGS[ring].hue;
    const band = ctx.createRadialGradient(c.x, c.y, outer * cam.zoom * 0.55,
      c.x, c.y, outer * cam.zoom);
    band.addColorStop(0, `hsl(${hue}, 46%, ${21 + ring * 1.6}%)`);
    band.addColorStop(1, `hsl(${hue}, 52%, ${15 + ring * 1.6}%)`);
    ctx.fillStyle = band;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, outer * cam.zoom, outer * cam.zoom * SQUASH, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, planRadius(ring) * cam.zoom,
      planRadius(ring) * cam.zoom * SQUASH, 0, 0, TAU);
    ctx.strokeStyle = `hsla(${hue}, 70%, 62%, 0.5)`;
    ctx.lineWidth = Math.max(1.4, cam.zoom * 0.55);
    ctx.stroke();
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU + ring * 0.11;
      const p = project(cam, ring, a);
      if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) continue;
      ctx.fillStyle = 'rgba(255,214,150,0.95)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.3, cam.zoom * 0.34), 0, TAU);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, (planRadius(ring) - 5.4) * cam.zoom,
      (planRadius(ring) - 5.4) * cam.zoom * SQUASH, 0, 0, TAU);
    ctx.strokeStyle = 'rgba(255,226,180,0.34)';
    ctx.lineWidth = Math.max(1.2, cam.zoom * 0.4);
    ctx.stroke();
  }
  const c = projectPlan(cam, 0, 0, 0);
  ctx.fillStyle = 'hsl(196, 48%, 20%)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, 15 * cam.zoom, 15 * cam.zoom * SQUASH, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,230,255,0.55)';
  ctx.lineWidth = Math.max(1.4, cam.zoom * 0.45);
  ctx.stroke();
}

function drawHouseIso(ctx, x, y, s, house) {
  const w = 30 * house.width * s;
  const d = 15 * s;
  const h = 34 * house.height * s;
  ctx.fillStyle = `hsl(${house.hue}, 44%, 16%)`;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + w / 2, y - h + d * 0.5);
  ctx.lineTo(x + w / 2, y + d * 0.5);
  ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  const wall = ctx.createLinearGradient(x - w / 2, y - h, x, y);
  wall.addColorStop(0, `hsl(${house.hue}, 48%, ${32 + house.lit * 9}%)`);
  wall.addColorStop(1, `hsl(${house.hue}, 50%, 19%)`);
  ctx.fillStyle = wall;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h + d * 0.5);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x, y);
  ctx.lineTo(x - w / 2, y + d * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `hsl(${(house.hue + 26) % 360}, 56%, ${30 + house.lit * 8}%)`;
  ctx.beginPath();
  if (house.roof === 1) {
    ctx.moveTo(x - w / 2, y - h + d * 0.5);
    ctx.quadraticCurveTo(x, y - h - 17 * s, x + w / 2, y - h + d * 0.5);
    ctx.lineTo(x, y - h + d);
  } else {
    ctx.moveTo(x - w / 2, y - h + d * 0.5);
    ctx.lineTo(x, y - h - (house.roof === 0 ? 11 * s : 2 * s));
    ctx.lineTo(x + w / 2, y - h + d * 0.5);
    ctx.lineTo(x, y - h + d);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,180,0.28)';
  ctx.lineWidth = Math.max(0.7, s);
  ctx.stroke();
  const rand = seeded(house.seed);
  const cols = Math.max(2, Math.round(w / (13 * s)));
  const rows = Math.max(2, Math.round(h / (16 * s)));
  for (let cix = 0; cix < cols; cix++) {
    for (let rix = 0; rix < rows; rix++) {
      const t = (cix + 0.5) / cols;
      const wx = x - w / 2 + t * (w / 2) - 2.6 * s;
      const wy = y - h + d * 0.5 - t * d * 0.5 + 6 * s
        + rix * ((h - 12 * s) / rows);
      const lit = rand() < house.lit;
      ctx.fillStyle = lit ? (rand() > 0.16 ? '#ffc46e' : '#bfe6ff')
        : 'rgba(22,24,50,0.92)';
      ctx.fillRect(wx, wy, 5.2 * s, 7 * s);
    }
  }
  if (s > 0.85) glowDot(ctx, x - w / 4, y - h * 0.45, 30 * s, 'rgba(255,190,100,0.20)');
}

function drawLandmarkIso(ctx, x, y, s, lm, named) {
  const h = 92 * lm.height * s;
  const hue = RINGS[lm.ring].hue;
  const stone = ctx.createLinearGradient(x, y - h, x, y);
  stone.addColorStop(0, `hsl(${hue}, 42%, 44%)`);
  stone.addColorStop(1, `hsl(${hue}, 48%, 21%)`);
  ctx.fillStyle = stone;
  ctx.strokeStyle = 'rgba(255,226,180,0.55)';
  ctx.lineWidth = Math.max(1, 1.8 * s);
  const top = y - h;
  if (lm.kind === 'tower') {
    ctx.beginPath();
    ctx.moveTo(x - 17 * s, y);
    ctx.lineTo(x - 11 * s, top + 22 * s);
    ctx.lineTo(x + 11 * s, top + 22 * s);
    ctx.lineTo(x + 17 * s, y);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = `hsl(${(hue + 42) % 360}, 68%, 38%)`;
    ctx.beginPath();
    ctx.moveTo(x - 19 * s, top + 26 * s);
    ctx.lineTo(x, top - 20 * s);
    ctx.lineTo(x + 19 * s, top + 26 * s);
    ctx.closePath();
    ctx.fill();
    glowDot(ctx, x, top + 10 * s, 40 * s, 'rgba(255,205,120,0.6)');
    ctx.fillStyle = '#ffe2a8';
    ctx.beginPath(); ctx.arc(x, top + 10 * s, 7.5 * s, 0, TAU); ctx.fill();
    for (let i = 1; i <= 3; i++) {
      ctx.fillStyle = '#ffc46e';
      ctx.fillRect(x - 3.4 * s, top + 30 * s + i * h * 0.17, 6.8 * s, 9 * s);
    }
  } else if (lm.kind === 'arch') {
    ctx.fillRect(x - 34 * s, top + 26 * s, 15 * s, h - 26 * s);
    ctx.fillRect(x + 19 * s, top + 26 * s, 15 * s, h - 26 * s);
    ctx.beginPath();
    ctx.arc(x, top + 46 * s, 34 * s, Math.PI, 0);
    ctx.lineTo(x + 19 * s, top + 46 * s);
    ctx.arc(x, top + 46 * s, 19 * s, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    glowDot(ctx, x, top + 16 * s, 32 * s, 'rgba(255,205,120,0.55)');
    ctx.fillStyle = '#ffe2a8';
    ctx.beginPath(); ctx.arc(x, top + 16 * s, 6 * s, 0, TAU); ctx.fill();
  } else if (lm.kind === 'mill') {
    ctx.beginPath();
    ctx.moveTo(x - 19 * s, y);
    ctx.lineTo(x - 10 * s, top + 30 * s);
    ctx.lineTo(x + 10 * s, top + 30 * s);
    ctx.lineTo(x + 19 * s, y);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.translate(x, top + 26 * s);
    ctx.rotate(0.6);
    ctx.fillStyle = 'rgba(255,236,205,0.95)';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(8 * s, -44 * s);
      ctx.lineTo(-3 * s, -47 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath(); ctx.arc(x, top + 26 * s, 6 * s, 0, TAU); ctx.fill();
  } else if (lm.kind === 'shrine') {
    ctx.fillRect(x - 27 * s, y - 36 * s, 54 * s, 36 * s);
    ctx.fillStyle = `hsl(${(hue + 42) % 360}, 64%, 36%)`;
    ctx.beginPath();
    ctx.moveTo(x - 40 * s, y - 34 * s);
    ctx.quadraticCurveTo(x, y - 84 * s, x + 40 * s, y - 34 * s);
    ctx.quadraticCurveTo(x, y - 52 * s, x - 40 * s, y - 34 * s);
    ctx.fill();
    glowDot(ctx, x, y - 18 * s, 42 * s, 'rgba(255,190,110,0.65)');
    ctx.fillStyle = '#ffd9a0';
    ctx.fillRect(x - 8 * s, y - 30 * s, 16 * s, 22 * s);
    ctx.fillRect(x - 2.6 * s, top + 6 * s, 5.2 * s, 22 * s);
  } else if (lm.kind === 'crane') {
    ctx.lineWidth = 6.4 * s;
    ctx.strokeStyle = `hsl(${hue}, 44%, 36%)`;
    ctx.beginPath();
    ctx.moveTo(x - 6 * s, y);
    ctx.lineTo(x - 6 * s, top);
    ctx.lineTo(x + 50 * s, top + 10 * s);
    ctx.moveTo(x - 6 * s, top + 38 * s);
    ctx.lineTo(x + 30 * s, top + 8 * s);
    ctx.stroke();
    ctx.lineWidth = 2.2 * s;
    ctx.strokeStyle = 'rgba(255,230,190,0.9)';
    ctx.beginPath();
    ctx.moveTo(x + 43 * s, top + 10 * s);
    ctx.lineTo(x + 43 * s, top + 62 * s);
    ctx.stroke();
    ctx.fillStyle = '#a4713e';
    ctx.fillRect(x + 29 * s, top + 62 * s, 28 * s, 23 * s);
    ctx.strokeStyle = 'rgba(60,36,18,0.85)';
    ctx.lineWidth = 1.8 * s;
    ctx.strokeRect(x + 29 * s, top + 62 * s, 28 * s, 23 * s);
    glowDot(ctx, x - 6 * s, top, 28 * s, 'rgba(255,205,120,0.6)');
  } else {
    ctx.fillRect(x - 34 * s, y - 42 * s, 68 * s, 42 * s);
    ctx.beginPath();
    ctx.arc(x, y - 42 * s, 36 * s, Math.PI, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillRect(x - 2.6 * s, y - 104 * s, 5.2 * s, 24 * s);
    glowDot(ctx, x, y - 108 * s, 32 * s, 'rgba(160,225,255,0.6)');
    ctx.fillStyle = '#cfeeff';
    ctx.beginPath(); ctx.arc(x, y - 108 * s, 5.6 * s, 0, TAU); ctx.fill();
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = '#ffc46e';
      ctx.fillRect(x + i * 13 * s - 3.4 * s, y - 30 * s, 6.8 * s, 11 * s);
    }
  }
  if (named) label(ctx, lm.name, x, top - 30 * s, Math.max(14, 17 * s), '#ffe9c4');
}

function drawPerson(ctx, x, groundY, s, opts) {
  const { coat, facing, phase, hero } = opts;
  const h = (hero ? 116 : 88) * s;
  const bob = Math.abs(Math.sin(phase)) * 4 * s;
  const hipY = groundY - h * 0.46 - bob;
  ctx.fillStyle = 'rgba(8,6,20,0.5)';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 4 * s, 25 * s, 7 * s, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#241a30';
  ctx.lineWidth = 9 * s;
  ctx.lineCap = 'round';
  const swing = Math.sin(phase) * 16 * s * facing;
  ctx.beginPath();
  ctx.moveTo(x, hipY);
  ctx.lineTo(x + swing, groundY - 2 * s);
  ctx.moveTo(x, hipY);
  ctx.lineTo(x - swing, groundY - 2 * s);
  ctx.stroke();
  const cloak = ctx.createLinearGradient(x - 24 * s, hipY - h * 0.5, x + 24 * s, hipY);
  cloak.addColorStop(0, `hsl(${coat}, 64%, ${hero ? 48 : 40}%)`);
  cloak.addColorStop(1, `hsl(${coat}, 68%, 21%)`);
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, hipY - h * 0.44);
  ctx.quadraticCurveTo(x - 30 * s, hipY + 6 * s, x - 24 * s, hipY + h * 0.16);
  ctx.lineTo(x + 24 * s, hipY + h * 0.16);
  ctx.quadraticCurveTo(x + 30 * s, hipY + 6 * s, x + 13 * s, hipY - h * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a20';
  ctx.fillRect(x - 17 * s, hipY - h * 0.1, 34 * s, 7 * s);
  ctx.fillStyle = '#8a5a34';
  rr(ctx, x - facing * 26 * s - 9 * s, hipY - h * 0.08, 18 * s, 20 * s, 4 * s);
  ctx.fill();
  ctx.fillStyle = hero ? '#ffd166' : `hsl(${(coat + 140) % 360}, 72%, 56%)`;
  ctx.beginPath();
  const neckY = hipY - h * 0.42;
  ctx.moveTo(x, neckY);
  ctx.quadraticCurveTo(x - facing * 38 * s, neckY + 10 * s + Math.sin(phase * 0.7) * 6 * s,
    x - facing * 54 * s, neckY + 30 * s);
  ctx.quadraticCurveTo(x - facing * 30 * s, neckY + 24 * s, x, neckY + 13 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 11 * s, neckY - 3 * s, 22 * s, 9 * s);
  const headY = hipY - h * 0.56;
  ctx.fillStyle = `hsl(${coat}, 60%, 31%)`;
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
    glowDot(ctx, lx, ly, 76 * s, 'rgba(255,196,110,0.55)');
    ctx.fillStyle = '#3a2a18';
    rr(ctx, lx - 9 * s, ly - 12 * s, 18 * s, 24 * s, 4 * s);
    ctx.fill();
    ctx.fillStyle = '#ffd98f';
    rr(ctx, lx - 6 * s, ly - 8 * s, 12 * s, 16 * s, 3 * s);
    ctx.fill();
    glowDot(ctx, x + facing * 8 * s, hipY - h * 0.3, 36 * s, 'rgba(140,235,255,0.7)');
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

function drawCabin(ctx, x, y, s, heroInside) {
  ctx.strokeStyle = 'rgba(255,230,190,0.95)';
  ctx.lineWidth = 3.4 * s;
  ctx.beginPath();
  ctx.moveTo(x, y - 48 * s);
  ctx.lineTo(x, y - 16 * s);
  ctx.stroke();
  glowDot(ctx, x, y + 16 * s, 68 * s, 'rgba(255,196,110,0.38)');
  const body = ctx.createLinearGradient(x, y - 18 * s, x, y + 52 * s);
  body.addColorStop(0, '#c05a3e');
  body.addColorStop(1, '#703024');
  ctx.fillStyle = body;
  rr(ctx, x - 44 * s, y - 18 * s, 88 * s, 70 * s, 14 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,180,0.6)';
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  ctx.fillStyle = '#3a2418';
  rr(ctx, x - 50 * s, y - 26 * s, 100 * s, 14 * s, 6 * s);
  ctx.fill();
  for (let i = -1; i <= 1; i++) {
    ctx.fillStyle = '#ffd98f';
    rr(ctx, x + i * 28 * s - 11 * s, y - 6 * s, 22 * s, 30 * s, 5 * s);
    ctx.fill();
  }
  if (heroInside) {
    ctx.fillStyle = '#7a2a1e';
    ctx.beginPath();
    ctx.arc(x, y + 8 * s, 10 * s, 0, TAU);
    ctx.fill();
    ctx.fillRect(x - 11 * s, y + 14 * s, 22 * s, 12 * s);
    ctx.fillStyle = '#f2c49b';
    ctx.beginPath();
    ctx.arc(x + 3 * s, y + 9 * s, 7 * s, 0, TAU);
    ctx.fill();
    glowDot(ctx, x + 17 * s, y + 16 * s, 30 * s, 'rgba(140,235,255,0.65)');
  }
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x - 44 * s, y + 34 * s, 88 * s, 6 * s);
}

function drawGondolas(ctx, cam, world, cabinScale) {
  const hub = projectPlan(cam, 0, 0, 26);
  for (const st of STATIONS) {
    const p = project(cam, st.ring, st.angle);
    if (p.x < -320 || p.x > W + 320 || p.y < -240 || p.y > H + 200) continue;
    const towerH = 34 * cabinScale;
    ctx.strokeStyle = 'rgba(255,230,190,0.5)';
    ctx.lineWidth = Math.max(1.2, cabinScale * 1.7);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - towerH);
    ctx.lineTo(hub.x, hub.y);
    ctx.stroke();
    ctx.fillStyle = 'hsl(28, 44%, 27%)';
    ctx.fillRect(p.x - 4 * cabinScale, p.y - towerH, 8 * cabinScale, towerH);
    ctx.strokeStyle = '#ffd98f';
    ctx.lineWidth = Math.max(1.4, cabinScale * 2.2);
    ctx.beginPath();
    ctx.arc(p.x, p.y - towerH, 9 * cabinScale, 0, TAU);
    ctx.stroke();
    const t = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(world.time * 0.22 + st.id * 2.1));
    const cx = p.x + (hub.x - p.x) * t;
    const cy = (p.y - towerH) + (hub.y - (p.y - towerH)) * t
      + Math.sin(world.time * 1.7 + st.id) * 2;
    if (cx > -80 && cx < W + 80 && cy > -80 && cy < H + 80) {
      drawCabin(ctx, cx, cy, 0.5 * cabinScale, false);
    }
  }
}

function drawCore(ctx, world, x, y, s) {
  const awake = world.celebrated > 0 || world.mode === 'core';
  const charge = world.mode === 'core' ? world.coreCharge
    : (world.celebrated ? 1 : 0.3);
  glowDot(ctx, x, y - 80 * s, (210 + charge * 200) * s,
    `rgba(120,230,255,${0.32 + charge * 0.4})`);
  const rand = seeded(99);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + rand() * 0.3;
    const bx = x + Math.cos(a) * 84 * s;
    const by = y + Math.sin(a) * 26 * s;
    const bh = (52 + rand() * 82) * s;
    ctx.fillStyle = `hsla(195, 72%, ${31 + rand() * 22}%, 0.96)`;
    ctx.beginPath();
    ctx.moveTo(bx - 15 * s, by);
    ctx.lineTo(bx + Math.cos(a) * 20 * s, by - bh);
    ctx.lineTo(bx + 15 * s, by);
    ctx.closePath();
    ctx.fill();
  }
  const heart = ctx.createLinearGradient(x, y - 220 * s, x, y);
  heart.addColorStop(0, awake ? '#eafcff' : '#a8dcec');
  heart.addColorStop(0.5, awake ? '#6fd3f2' : '#4f8cae');
  heart.addColorStop(1, awake ? '#2a7fc4' : '#2a5074');
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.moveTo(x, y - 226 * s);
  ctx.lineTo(x + 70 * s, y - 122 * s);
  ctx.lineTo(x + 38 * s, y - 6 * s);
  ctx.lineTo(x - 38 * s, y - 6 * s);
  ctx.lineTo(x - 70 * s, y - 122 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(230,250,255,0.9)';
  ctx.lineWidth = 2.6 * s;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.moveTo(x, y - 226 * s);
  ctx.lineTo(x, y - 6 * s);
  ctx.moveTo(x - 70 * s, y - 122 * s);
  ctx.lineTo(x + 70 * s, y - 122 * s);
  ctx.stroke();
  if (world.mode === 'core') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 10 * s;
    ctx.beginPath();
    ctx.arc(x, y - 122 * s, 100 * s, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(x, y - 122 * s, 100 * s, -Math.PI / 2,
      -Math.PI / 2 + TAU * world.coreCharge);
    ctx.stroke();
    label(ctx, `WAKING THE CORE ${Math.round(world.coreCharge * 100)}%`,
      x, y - 272 * s, 30, '#ffe9c4');
  }
}

function drawRoute(ctx, cam, world) {
  const q = currentQuest(world);
  const fromRing = world.hero.ring;
  const fromAngle = world.hero.angle;
  let dA = q.targetAngle - fromAngle;
  while (dA > Math.PI) dA -= TAU;
  while (dA < -Math.PI) dA += TAU;
  ctx.save();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 6.5;
  ctx.setLineDash([18, 12]);
  ctx.lineDashOffset = -world.time * 46;
  ctx.shadowColor = 'rgba(255,190,80,0.85)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  const steps = 42;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ring = fromRing + (q.targetRing - fromRing) * t;
    const angle = fromAngle + dA * t * t;
    const p = project(cam, ring, angle);
    const lift = Math.sin(t * Math.PI) * 26;
    if (i === 0) ctx.moveTo(p.x, p.y - 64);
    else ctx.lineTo(p.x, p.y - 26 - lift);
  }
  ctx.stroke();
  ctx.restore();
  const tp = project(cam, q.targetRing, q.targetAngle);
  const tx = Math.max(200, Math.min(W - 200, tp.x));
  const ty = Math.max(150, Math.min(H - 110, tp.y));
  const pulse = 1 + Math.sin(world.time * 3.2) * 0.16;
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(tx, ty, 46 * pulse, 15 * pulse, 0, 0, TAU);
  ctx.stroke();
  const bobY = ty - 96 + Math.sin(world.time * 3.2) * 7;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(tx, bobY + 28);
  ctx.lineTo(tx - 16, bobY);
  ctx.lineTo(tx + 16, bobY);
  ctx.closePath();
  ctx.fill();
  label(ctx, `${q.targetName} · ${questDistance(world)} m`, tx, bobY - 24, 22, '#ffe9c4');
}

function drawCity(ctx, cam, world, opts) {
  const items = [];
  const houseScale = cam.zoom / 6.9;
  for (const house of HOUSES) {
    const p = project(cam, house.ring, house.angle);
    if (p.x < -90 || p.x > W + 90 || p.y < -110 || p.y > H + 70) continue;
    items.push({ y: p.y, kind: 'house', x: p.x, house });
  }
  for (const lm of LANDMARKS) {
    const p = project(cam, lm.ring, lm.angle);
    if (p.x < -140 || p.x > W + 140 || p.y < -190 || p.y > H + 80) continue;
    items.push({ y: p.y, kind: 'landmark', x: p.x, lm });
  }
  for (const resident of RESIDENTS) {
    const pose = residentPose(resident, world.time);
    const p = project(cam, pose.ring, pose.angle);
    if (p.x < -70 || p.x > W + 70 || p.y < -90 || p.y > H + 60) continue;
    items.push({ y: p.y, kind: 'resident', x: p.x, resident, pose });
  }
  if (opts.hero) {
    const p = project(cam, world.hero.ring, world.hero.angle);
    items.push({ y: p.y + 2, kind: 'hero', x: p.x });
  }
  items.sort((a, b) => a.y - b.y);
  for (const item of items) {
    if (item.kind === 'house') {
      drawHouseIso(ctx, item.x, item.y, houseScale, item.house);
    } else if (item.kind === 'landmark') {
      const near = Math.abs(item.lm.ring - world.hero.ring) < 1.6;
      drawLandmarkIso(ctx, item.x, item.y, houseScale * 1.12, item.lm,
        opts.nameLandmarks && near && item.x > 170 && item.x < W - 170);
    } else if (item.kind === 'resident') {
      drawPerson(ctx, item.x, item.y, houseScale * 0.78, {
        coat: item.resident.coat, facing: item.pose.facing,
        phase: item.pose.phase, hero: false,
      });
      if (opts.nameResidents
        && Math.abs(item.resident.ring - world.hero.ring) < 0.7
        && item.x > 150 && item.x < W - 150) {
        label(ctx, item.resident.name, item.x, item.y - 92 * houseScale,
          15, 'rgba(255,240,214,0.95)');
      }
    } else if (item.kind === 'hero') {
      ctx.strokeStyle = '#ff5a3c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(item.x, item.y + 6, 40 * opts.heroScale, 13 * opts.heroScale,
        0, 0, TAU);
      ctx.stroke();
      drawPerson(ctx, item.x, item.y, opts.heroScale, {
        coat: 8, facing: world.hero.facing,
        phase: world.hero.walkPhase, hero: true,
      });
    }
  }
}

function drawRingNames(ctx, cam, world) {
  for (let ring = 0; ring < 9; ring++) {
    const a = Math.PI * 0.5 + (ring % 3 - 1) * 0.55;
    const p = project(cam, ring, a);
    if (p.x < 90 || p.x > W - 90 || p.y < 60 || p.y > H - 40) continue;
    if (Math.abs(ring - world.hero.ring) < 0.8) continue;
    label(ctx, `${ring + 1} ${RINGS[ring].name}`, p.x, p.y + 4,
      Math.max(13, cam.zoom * 2.6), 'rgba(255,240,214,0.88)');
  }
}

function drawMinimap(ctx, world, cx, cy, r) {
  ctx.fillStyle = 'rgba(16,12,36,0.85)';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 8, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.7)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  for (let ring = 8; ring >= 0; ring--) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * (0.16 + ring * 0.105), 0, TAU);
    ctx.strokeStyle = `hsla(${RINGS[ring].hue}, 62%, 56%, 0.8)`;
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
  label(ctx, 'MAP · M', cx, cy + r + 22, 15, 'rgba(255,233,196,0.92)');
}

function drawHud(ctx, world, cover) {
  const q = currentQuest(world);
  if (cover) {
    label(ctx, 'CRATER RINGS', W / 2, 50, 62, '#fff3da');
    label(ctx, 'The whole city sits in a crater. Every road goes down — getting home means climbing nine rings.',
      W / 2, 96, 24, '#ffd9a0');
    label(ctx, `${COUNTS.rings} terrace rings · ${COUNTS.landmarks} landmarks · ${COUNTS.quests} quests · ${COUNTS.residents} residents · ${COUNTS.stations} gondola stations`,
      W / 2, 128, 23, '#bfe6ff');
  }
  const cardY = cover ? 146 : 16;
  ctx.fillStyle = 'rgba(16,12,36,0.8)';
  rr(ctx, 18, cardY, 452, 86, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.8)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  label(ctx, `QUEST · ${q.title}`, 38, cardY + 24, 23, '#ffd166', 'left');
  label(ctx, q.text, 38, cardY + 52, 19, '#fff3da', 'left', 600);
  label(ctx, `${questDistance(world)} m · reward ${q.reward} ember coins · from ${q.giverName}`,
    38, cardY + 74, 17, '#bfe6ff', 'left', 600);
  label(ctx, `◉ ${world.hero.coins} ember coins`, W - 196, cardY + 16, 21, '#ffd166', 'right');
  label(ctx, `${world.questDone} quests done`, W - 196, cardY + 42, 18, '#bfe6ff', 'right', 600);
  drawMinimap(ctx, world, W - 104, cardY + 78, 74);
  if (world.prompt) {
    ctx.font = '800 25px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(world.prompt).width + 52;
    ctx.fillStyle = 'rgba(16,12,36,0.88)';
    rr(ctx, W / 2 - w / 2, H - 92, w, 48, 24);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    label(ctx, world.prompt, W / 2, H - 67, 25, '#ffe9c4');
  }
  if (world.time < world.messageUntil && world.message) {
    ctx.fillStyle = 'rgba(16,12,36,0.75)';
    rr(ctx, W / 2 - 470, H - 148, 940, 42, 12);
    ctx.fill();
    label(ctx, world.message, W / 2, H - 126, 19, '#fff3da', 'center', 600);
  }
  label(ctx, 'A/D walk the ring · W/S stairs up/down · E interact / gondola · M map · Shift run',
    18, H - 20, 17, 'rgba(255,240,214,0.88)', 'left', 600);
  label(ctx, `Ring ${Math.round(world.hero.ring) + 1} of 9 · ${RINGS[Math.round(world.hero.ring)].name}`,
    W - 18, H - 20, 18, 'rgba(255,233,196,0.96)', 'right');
}

function drawMap(ctx, world) {
  drawRock(ctx);
  const cx = 428;
  const cy = 386;
  label(ctx, 'CRATER RINGS — CITY MAP', cx, 48, 40, '#fff3da');
  label(ctx, 'Nine terrace rings around the fallen Star Core', cx, 84, 21, '#ffd9a0', 'center', 600);
  const cam = { zoom: 3.35, ox: cx, oy: cy };
  drawTerraces(ctx, cam);
  const pos = (ring, angle) => {
    const p = project(cam, ring, angle);
    return [p.x, p.y];
  };
  ctx.strokeStyle = 'rgba(255,230,190,0.42)';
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
  for (const lm of LANDMARKS) {
    const [x, y] = pos(lm.ring, lm.angle);
    ctx.fillStyle = '#ffe9c4';
    ctx.beginPath();
    ctx.arc(x, y, 4.6, 0, TAU);
    ctx.fill();
    if (lm.ring === Math.round(world.hero.ring)) {
      label(ctx, lm.name, x, y - 16, 14.5, 'rgba(255,243,218,0.96)');
    }
  }
  for (let ring = 0; ring < 9; ring++) {
    const [x, y] = pos(ring, -Math.PI / 2);
    label(ctx, `${ring + 1} ${RINGS[ring].name}`, x, y, 15.5, '#ffe9c4');
  }
  glowDot(ctx, cx, cy, 110, 'rgba(120,230,255,0.55)');
  ctx.fillStyle = '#d8f7ff';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 32);
  ctx.lineTo(cx + 19, cy);
  ctx.lineTo(cx, cy + 32);
  ctx.lineTo(cx - 19, cy);
  ctx.closePath();
  ctx.fill();
  label(ctx, 'STAR CORE', cx, cy + 50, 17, '#bfe6ff');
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
  const px = 838;
  ctx.fillStyle = 'rgba(16,12,36,0.88)';
  rr(ctx, px, 120, 404, 430, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.8)';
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
  label(ctx, '— legend —', px + 28, 448, 18, 'rgba(255,233,196,0.85)', 'left', 600);
  label(ctx, '● landmark    ■ gondola station', px + 28, 480, 18, '#fff3da', 'left', 600);
  label(ctx, '┄ your route    ● you', px + 28, 510, 18, '#fff3da', 'left', 600);
  label(ctx, `${COUNTS.landmarks} landmarks · ${COUNTS.stations} stations · ${COUNTS.quests} quests`,
    px + 28, 540, 17, '#bfe6ff', 'left', 600);
  label(ctx, 'M or E — back to the street', W / 2, H - 24, 19, 'rgba(255,240,214,0.92)', 'center', 600);
}

export function drawScene(ctx, world, shot) {
  if (world.mode === 'map') {
    drawMap(ctx, world);
    return;
  }
  drawRock(ctx);
  let cam;
  let heroScale = 1.3;
  let cabinScale = 1;
  let showHero = true;
  if (shot === 'cover') {
    cam = { zoom: 5.55, ox: W / 2, oy: 408 };
    heroScale = 1.5;
    cabinScale = 1.05;
    showHero = false; // drawn in the foreground after the route
  } else if (shot === 'ride' || world.mode === 'ride') {
    cam = makeCamera(world.hero.ring, world.hero.angle, 6.4, W / 2, 470);
    cabinScale = 1.25;
    showHero = false;
  } else if (shot === 'core' || world.mode === 'core') {
    cam = makeCamera(8, currentQuest(world).targetAngle, 7.6, W / 2, 470);
    heroScale = 1.45;
    cabinScale = 1.1;
  } else {
    cam = makeCamera(world.hero.ring, world.hero.angle, 7.4, W / 2, 430);
    heroScale = 1.34;
    cabinScale = 1.15;
  }
  drawTerraces(ctx, cam);
  drawGondolas(ctx, cam, world, cabinScale);
  drawCity(ctx, cam, world, {
    hero: showHero,
    heroScale,
    nameLandmarks: shot !== 'cover',
    nameResidents: shot !== 'cover',
  });
  // The Core crystal rises over the plaza rooftops, never buried.
  const coreP = projectPlan(cam, 0, 0, 0);
  drawCore(ctx, world, coreP.x, coreP.y + 8,
    shot === 'cover' ? 0.66 : (shot === 'core' || world.mode === 'core' ? 1.25 : 0.85));
  drawRingNames(ctx, cam, world);
  drawRoute(ctx, cam, world);
  if (shot === 'cover') {
    // The hero strides in the foreground of her own city, route ahead.
    const heroP = project(cam, world.hero.ring, world.hero.angle);
    ctx.strokeStyle = '#ff5a3c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(heroP.x, heroP.y + 8, 62, 20, 0, 0, TAU);
    ctx.stroke();
    drawPerson(ctx, heroP.x, heroP.y, 1.72, {
      coat: 8, facing: world.hero.facing,
      phase: world.hero.walkPhase, hero: true,
    });
    label(ctx, 'YOU · heart-shard in hand', heroP.x, heroP.y - 238, 21, '#fff3da');
  }
  if (world.mode === 'ride') {
    const lift = Math.sin(Math.min(1, world.ride ? world.ride.t : 0) * Math.PI) * 90;
    const heroP = project(cam, world.hero.ring, world.hero.angle);
    drawCabin(ctx, heroP.x, heroP.y - 120 - lift, 2.0, true);
    label(ctx, `GONDOLA → ${RINGS[Math.round(world.ride ? world.ride.toRing : 8)].name.toUpperCase()}`,
      heroP.x, heroP.y - 248 - lift, 31, '#ffe9c4');
    label(ctx, 'Crossing the crater — nine rings of lamplit streets below',
      heroP.x, heroP.y - 212 - lift, 21, '#bfe6ff', 'center', 600);
  }
  drawHud(ctx, world, shot === 'cover');
}
