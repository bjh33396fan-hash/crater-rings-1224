// ROLE: boot, keyboard and mouse input, the frame loop, and the four
// screenshot scenes — the hero setting out down the great road at dawn,
// the full city map, a gondola crossing over the terraces and waking
// the Star Core — each a real state of the playable game.

import { drawScene, loadAssets } from './render.js';
import { interact, makeWorld, update } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = makeWorld();
const keys = { left: false, right: false, up: false, down: false, run: false, interact: false };

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

// Each screenshot scene poses the real game at a story beat: the hero
// setting out from the rim, planning on the map, riding a gondola across
// the bowl, and pouring the heart-shard's light into the Star Core.
function poseShot(name) {
  if (name === 'cover') {
    world.hero.ring = 2;
    world.hero.angle = 1.9;
    world.hero.facing = 1;
    world.hero.walkPhase = 2.2;
    world.hero.moving = 1;
    world.time = 4;
    world.messageUntil = 0;
  } else if (name === 'map') {
    world.mode = 'map';
    world.hero.ring = 2;
    world.hero.angle = 0.9;
    world.time = 4;
  } else if (name === 'ride') {
    world.mode = 'ride';
    world.ride = { fromRing: 0, toRing: 8, angle: 0.55, t: 0.46, duration: 7 };
    world.hero.ring = 3.7;
    world.hero.angle = 0.55;
    world.time = 4;
    world.messageUntil = 0;
  } else if (name === 'core') {
    world.mode = 'core';
    world.coreCharge = 0.62;
    world.hero.ring = 8;
    world.hero.angle = 0.37 * 8;
    world.hero.facing = 1;
    world.hero.walkPhase = 1.1;
    world.time = 4;
    world.message = 'Hold E — the heart-shard pours its light into the Star Core.';
    world.messageUntil = 99;
  }
}
if (shot) poseShot(shot);

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'run', ShiftRight: 'run',
  KeyE: 'interact',
};
addEventListener('keydown', (event) => {
  if (event.code === 'KeyM') {
    if (world.mode === 'map') world.mode = 'walk';
    else if (world.mode === 'walk') world.mode = 'map';
    return;
  }
  const action = KEYMAP[event.code];
  if (!action) return;
  if (action === 'interact' && !keys.interact && world.mode !== 'core') interact(world);
  keys[action] = true;
  event.preventDefault();
});
addEventListener('keyup', (event) => {
  const action = KEYMAP[event.code];
  if (action) keys[action] = false;
});

// Mouse: click the left or right half of the street to walk that way,
// click the hero to interact, click the minimap corner for the map.
let mouseWalk = 0;
canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * 1280;
  const y = (event.clientY - rect.top) / rect.height * 720;
  if (x > 1060 && y < 210) {
    world.mode = world.mode === 'map' ? 'walk' : 'map';
    return;
  }
  if (Math.abs(x - 640) < 90 && y > 420) {
    keys.interact = true;
    if (world.mode !== 'core') interact(world);
    return;
  }
  mouseWalk = x < 640 ? -1 : 1;
});
addEventListener('pointerup', () => {
  mouseWalk = 0;
  keys.interact = false;
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    const merged = { ...keys };
    if (mouseWalk < 0) merged.left = true;
    if (mouseWalk > 0) merged.right = true;
    update(world, dt, merged);
  } else {
    world.time += dt;
    if (shot === 'ride' && world.ride) world.ride.t = 0.46;
    if (shot === 'core') world.coreCharge = 0.62;
  }
  drawScene(ctx, world, shot);
  requestAnimationFrame(frame);
}
// Illustrated assets load first; a missing file shows a loud error
// screen rather than silently falling back to code-drawn art.
loadAssets().then(
  () => requestAnimationFrame(frame),
  (err) => {
    ctx.fillStyle = '#a00060';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ASSET FAILED TO LOAD: ' + err.message, 640, 360);
    window.craterRings.assetError = String(err.message);
  });

// A tiny handle for automated playtests: the same state the player sees.
window.craterRings = { world, interact, keys };
