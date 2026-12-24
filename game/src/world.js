// ROLE: the living city simulation — the hero walking the ring streets,
// gondola rides across the bowl, residents strolling their stretches,
// and the quest chain that sends the player down nine rings and home.

import { LANDMARKS, QUESTS, RESIDENTS, RINGS, STATIONS, STORY_QUEST } from './data.js';

export const TAU = Math.PI * 2;

// Deterministic pseudo-random from an integer seed, so the city is the
// same on every load and every screenshot shows the real built world.
export function seeded(seed) {
  let s = (seed * 2654435761) % 4294967296;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

// Houses crowd every ring street shoulder to shoulder: each ring gets a
// full terrace of homes with lit windows, awnings and roof shapes, so no
// screen of the city ever looks empty.
export const HOUSES = [];
for (let ring = 0; ring < 9; ring++) {
  const rand = seeded(1000 + ring * 77);
  const count = 46 - ring * 2;
  for (let i = 0; i < count; i++) {
    HOUSES.push({
      ring,
      angle: (i / count) * TAU + rand() * 0.05,
      width: 0.75 + rand() * 0.6,
      height: 0.7 + rand() * 0.9,
      hue: (RINGS[ring].hue + rand() * 50 - 25 + 360) % 360,
      roof: Math.floor(rand() * 3),
      lit: 0.35 + rand() * 0.6,
      seed: Math.floor(rand() * 1e9),
    });
  }
}

export function angleGap(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export function makeWorld() {
  return {
    time: 0,
    hero: {
      ring: 0, angle: 0.55, facing: 1, walkPhase: 0, moving: 0,
      coins: 0, shards: 1,
    },
    mode: 'walk', // walk | ride | map | core
    ride: null,
    questIndex: -1, // -1 is the opening story quest
    questDone: 0,
    message: 'Keeper Ansel pressed a warm heart-shard into your hand. "Down nine rings, child. Wake the Core."',
    messageUntil: 9,
    prompt: '',
    coreCharge: 0,
    celebrated: 0,
  };
}

export function currentQuest(world) {
  if (world.questIndex < 0) {
    return {
      title: STORY_QUEST.title, text: STORY_QUEST.text,
      targetRing: STORY_QUEST.targetRing, targetAngle: STORY_QUEST.targetAngle,
      targetName: STORY_QUEST.targetName, reward: STORY_QUEST.reward,
      giverName: 'Keeper Ansel',
    };
  }
  const q = QUESTS[world.questIndex % QUESTS.length];
  const target = LANDMARKS[q.target];
  return {
    title: q.title, text: q.text,
    targetRing: target.ring, targetAngle: target.angle,
    targetName: target.name, reward: q.reward,
    giverName: RESIDENTS[q.giver].name,
  };
}

// Distance the player still has to travel, in metres of street and stair,
// shown on the quest card and the route line so the goal always reads.
export function questDistance(world) {
  const q = currentQuest(world);
  const arc = Math.abs(angleGap(world.hero.angle, q.targetAngle)) * (320 - q.targetRing * 24);
  const drop = Math.abs(world.hero.ring - q.targetRing) * 46;
  return Math.round(arc + drop);
}

function nearestStation(world) {
  let best = null;
  for (const st of STATIONS) {
    if (Math.abs(st.ring - world.hero.ring) > 0.4) continue;
    const gap = Math.abs(angleGap(world.hero.angle, st.angle));
    if (!best || gap < best.gap) best = { station: st, gap };
  }
  return best && best.gap < 0.16 ? best.station : null;
}

function atQuestTarget(world) {
  const q = currentQuest(world);
  return Math.abs(world.hero.ring - q.targetRing) < 0.45
    && Math.abs(angleGap(world.hero.angle, q.targetAngle)) < 0.22;
}

export function interact(world) {
  if (world.mode === 'ride') return;
  if (world.mode === 'map') { world.mode = 'walk'; return; }
  if (atQuestTarget(world)) {
    const q = currentQuest(world);
    if (world.questIndex < 0) {
      world.mode = 'core';
      world.coreCharge = 0;
      world.message = 'The heart-shard rises from your palm. Hold E to pour its light into the Star Core.';
    } else {
      world.hero.coins += q.reward;
      world.questDone += 1;
      world.questIndex += 1;
      const next = currentQuest(world);
      world.message = `Quest complete: +${q.reward} ember coins. Next: ${next.text}`;
    }
    world.messageUntil = world.time + 7;
    return;
  }
  const station = nearestStation(world);
  if (station) {
    const q = currentQuest(world);
    const destRing = q.targetRing === station.ring
      ? (station.ring === 8 ? 0 : 8) : q.targetRing;
    world.mode = 'ride';
    world.ride = {
      fromRing: station.ring, toRing: destRing,
      angle: station.angle, t: 0,
      duration: 2.6 + Math.abs(destRing - station.ring) * 0.55,
    };
    world.message = `Gondola to ${RINGS[destRing].name} — hold on, the whole city slides by below.`;
    world.messageUntil = world.time + 5;
    return;
  }
  world.message = 'Nothing to do here. Follow the gold route line, or press M for the city map.';
  world.messageUntil = world.time + 4;
}

export function update(world, dt, keys) {
  world.time += dt;
  const hero = world.hero;
  hero.moving = 0;
  world.prompt = '';

  if (world.mode === 'ride' && world.ride) {
    const ride = world.ride;
    ride.t += dt / ride.duration;
    const e = ride.t >= 1 ? 1 : ride.t * ride.t * (3 - 2 * ride.t);
    hero.ring = ride.fromRing + (ride.toRing - ride.fromRing) * e;
    hero.angle = ride.angle;
    hero.walkPhase += dt * 2;
    if (ride.t >= 1) {
      hero.ring = ride.toRing;
      world.mode = 'walk';
      world.ride = null;
      world.message = `Arrived: ${RINGS[hero.ring].name} — ${RINGS[hero.ring].trade}.`;
      world.messageUntil = world.time + 5;
    }
    return;
  }

  if (world.mode === 'core') {
    if (keys.interact) {
      world.coreCharge = Math.min(1, world.coreCharge + dt / 2.4);
      if (world.coreCharge >= 1 && world.celebrated === 0) {
        world.celebrated = 1;
        world.hero.coins += STORY_QUEST.reward;
        world.questDone += 1;
        world.questIndex = 0;
        world.mode = 'walk';
        const next = currentQuest(world);
        world.message = `The Star Core blazes awake over all nine rings! +${STORY_QUEST.reward} ember coins. The city is yours to roam — next: ${next.text}`;
        world.messageUntil = world.time + 10;
      }
    }
    return;
  }

  if (world.mode === 'map') return;

  const speed = keys.run ? 1.65 : 1;
  const arcSpeed = 0.42 * speed / (1.15 - hero.ring * 0.055);
  if (keys.left) { hero.angle -= arcSpeed * dt; hero.facing = -1; hero.moving = 1; }
  if (keys.right) { hero.angle += arcSpeed * dt; hero.facing = 1; hero.moving = 1; }
  if (keys.down) { hero.ring = Math.min(8, hero.ring + dt * 1.15 * speed); hero.moving = 1; }
  if (keys.up) { hero.ring = Math.max(0, hero.ring - dt * 1.15 * speed); hero.moving = 1; }
  hero.angle = ((hero.angle % TAU) + TAU) % TAU;
  if (hero.moving) hero.walkPhase += dt * (keys.run ? 13 : 9);

  if (atQuestTarget(world)) {
    const q = currentQuest(world);
    world.prompt = world.questIndex < 0
      ? 'E — Wake the Star Core' : `E — Complete: ${q.title} (+${q.reward})`;
  } else {
    const station = nearestStation(world);
    if (station) {
      const q = currentQuest(world);
      const dest = q.targetRing === station.ring
        ? (station.ring === 8 ? 0 : 8) : q.targetRing;
      world.prompt = `E — Ride the gondola to ${RINGS[dest].name}`;
    }
  }
}

// Residents stroll a home stretch of their ring, turning at its ends, so
// the streets always have neighbours to pass, greet and take quests from.
export function residentPose(resident, time) {
  const swing = Math.sin(time * 0.11 + resident.id * 1.7);
  return {
    ring: resident.ring,
    angle: resident.angle + swing * 0.34,
    facing: Math.cos(time * 0.11 + resident.id * 1.7) >= 0 ? 1 : -1,
    phase: time * 7 + resident.id * 2.3,
  };
}
