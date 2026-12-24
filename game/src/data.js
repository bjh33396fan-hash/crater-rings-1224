// ROLE: the whole crater city as data tables — 9 terrace rings, 54 named
// landmarks, 72 quests, 36 residents and 18 gondola stations. Every count
// the game shows is counted from these tables, never typed by hand twice.

// The city of Crater Rings fills a meteor crater: nine ring streets step
// down the bowl wall to the fallen Star Core at the bottom. Ring 0 is the
// rim where every traveller arrives; ring 8 is the Core plaza. Every road
// goes down, and getting home means climbing nine rings.
export const RINGS = [
  { name: 'Rim Gate', trade: 'arrivals and mule yards', hue: 32 },
  { name: 'Windmill Ring', trade: 'grain mills and kite lofts', hue: 40 },
  { name: 'Copper Ring', trade: 'smelters and bell foundries', hue: 24 },
  { name: 'Garden Ring', trade: 'terraced orchards and cisterns', hue: 95 },
  { name: 'Market Ring', trade: 'night stalls and spice arcades', hue: 345 },
  { name: 'Lantern Ring', trade: 'lampwrights and glass kilns', hue: 48 },
  { name: 'Scholars Ring', trade: 'observatories and map vaults', hue: 210 },
  { name: 'Deep Ring', trade: 'miners, divers and core wardens', hue: 265 },
  { name: 'Core Plaza', trade: 'the fallen Star Core itself', hue: 190 },
];

// Six landmarks stand on every ring, each with its own silhouette so a
// player can navigate by eye: tower, arch, mill, shrine, crane or dome.
const LANDMARK_KINDS = ['tower', 'arch', 'mill', 'shrine', 'crane', 'dome'];
const LANDMARK_NAMES = [
  ['Rim Gate Arch', 'First Bell Tower', 'Mule Yard Crane', 'Arrival Shrine', 'Wind Sock Mill', 'Customs Dome'],
  ['Nine Sails Mill', 'Kite Loft Tower', 'Grain Arch', 'Harvest Shrine', 'Sack Hoist Crane', 'Seed Vault Dome'],
  ['Copper Bell Tower', 'Smelter Arch', 'Ingot Crane', 'Forge Shrine', 'Vent Mill', 'Assay Dome'],
  ['Orchard Arch', 'Cistern Tower', 'Beehive Shrine', 'Irrigation Mill', 'Fruit Crane', 'Glasshouse Dome'],
  ['Spice Arcade Arch', 'Auction Tower', 'Night Market Crane', 'Coin Shrine', 'Pepper Mill', 'Bazaar Dome'],
  ['Great Lantern Tower', 'Glass Kiln Arch', 'Lamp Crane', 'First Light Shrine', 'Prism Mill', 'Beacon Dome'],
  ['Star Chart Tower', 'Map Vault Arch', 'Telescope Crane', 'Comet Shrine', 'Orrery Mill', 'Planetarium Dome'],
  ['Warden Tower', 'Deep Gate Arch', 'Ore Crane', 'Core Shrine', 'Pump Mill', 'Diving Bell Dome'],
  ['Star Core Spire', 'Fallen Arch', 'Relic Crane', 'Heart Shrine', 'Gravity Mill', 'Core Dome'],
];

export const LANDMARKS = [];
for (let ring = 0; ring < 9; ring++) {
  for (let slot = 0; slot < 6; slot++) {
    LANDMARKS.push({
      id: ring * 6 + slot,
      name: LANDMARK_NAMES[ring][slot],
      kind: LANDMARK_KINDS[(slot + ring) % 6],
      ring,
      angle: (slot / 6) * Math.PI * 2 + ring * 0.37,
      height: 0.8 + ((ring * 7 + slot * 13) % 5) * 0.14,
    });
  }
}

// Thirty-six residents live and work on the rings; each gives quests,
// walks a stretch of street, and has a trade the player can read at a
// glance from their coat colour and the sign over their door.
const RESIDENT_ROWS = [
  ['Mara the Gatekeeper', 'gatekeeper'], ['Old Fenwick', 'muleteer'],
  ['Sella Vane', 'kite maker'], ['Bram Tiller', 'miller'],
  ['Ivo Copperhand', 'bell founder'], ['Petra Ash', 'smelter'],
  ['Junie Orchard', 'orchardist'], ['Tomas Reed', 'cistern keeper'],
  ['Vesper Lin', 'spice merchant'], ['Cato Brass', 'auctioneer'],
  ['Lumen Hart', 'lampwright'], ['Odile Glass', 'glassblower'],
  ['Professor Aurel', 'astronomer'], ['Nix Cartwright', 'map maker'],
  ['Warden Sable', 'core warden'], ['Diver Moss', 'deep diver'],
  ['Rook Delver', 'miner'], ['Alma Pyre', 'kiln master'],
  ['Hector Vale', 'caravan master'], ['Ines Marrow', 'herbalist'],
  ['Silas Quill', 'archivist'], ['Runa Feld', 'beekeeper'],
  ['Marco Tin', 'tinker'], ['Yara Solace', 'shrine keeper'],
  ['Felix Crane', 'crane operator'], ['Noor Haddad', 'tea seller'],
  ['Elif Storm', 'weather watcher'], ['Goran Pike', 'fishmonger'],
  ['Tilda Marsh', 'rope maker'], ['Oscar Flint', 'stone mason'],
  ['Priya Nair', 'weaver'], ['Dario Lenz', 'clockmaker'],
  ['Mina Corvath', 'gondola pilot'], ['Hugo Brandt', 'gondola pilot'],
  ['Sana Ivers', 'star reader'], ['Keeper Ansel', 'core keeper'],
];
export const RESIDENTS = RESIDENT_ROWS.map(([name, trade], i) => ({
  id: i,
  name,
  trade,
  ring: i % 9,
  angle: ((i * 2.399) % (Math.PI * 2)),
  coat: (i * 47) % 360,
}));

// Eighteen gondola stations, two per ring, run radial cables across the
// bowl: board at any station and ride straight to the ring you choose,
// watching the whole terraced city slide past below the cabin.
export const STATIONS = [];
for (let ring = 0; ring < 9; ring++) {
  for (let side = 0; side < 2; side++) {
    STATIONS.push({
      id: ring * 2 + side,
      name: `${RINGS[ring].name} Station ${side === 0 ? 'East' : 'West'}`,
      ring,
      angle: side * Math.PI + ring * 0.21,
    });
  }
}

// Seventy-two quests chain the city together: carry, fetch, light, mend
// and escort jobs that send the player down the rings and back up again.
// Each row names its giver, its destination landmark and its reward in
// ember coins, so the quest card can always say where, what and how much.
const QUEST_VERBS = [
  ['Carry', 'a crate of star-glass to'], ['Deliver', 'a sealed letter to'],
  ['Fetch', 'a bundle of copper wire from'], ['Light', 'the beacon lamps at'],
  ['Mend', 'the broken hoist at'], ['Escort', 'a nervous traveller to'],
  ['Bring', 'a sack of orchard apples to'], ['Take', 'a jar of core-light to'],
];
export const QUESTS = [];
for (let i = 0; i < 72; i++) {
  const giver = RESIDENTS[i % 36];
  const target = LANDMARKS[(i * 11 + 7) % 54];
  const [verb, what] = QUEST_VERBS[i % 8];
  QUESTS.push({
    id: i,
    title: `${verb} ${what.split(' ').slice(1, 4).join(' ')}`,
    verb,
    text: `${verb} ${what} ${target.name} on ${RINGS[target.ring].name}.`,
    giver: giver.id,
    target: target.id,
    reward: 12 + ((i * 37) % 9) * 8,
    ringsCrossed: Math.abs(target.ring - giver.ring),
  });
}

// The opening story quest every player starts with: the Star Core has
// gone dim, and Keeper Ansel at the rim needs its heart-shard carried
// down nine rings to wake it before the festival bells.
export const STORY_QUEST = {
  title: 'Wake the Star Core',
  text: 'Carry the heart-shard down nine rings to the Core.',
  targetName: 'Star Core Spire',
  targetRing: 8,
  targetAngle: LANDMARKS[48].angle,
  reward: 240,
};

export const COUNTS = {
  rings: RINGS.length,
  landmarks: LANDMARKS.length,
  quests: QUESTS.length,
  residents: RESIDENTS.length,
  stations: STATIONS.length,
};
COUNTS.total = COUNTS.rings + COUNTS.landmarks + COUNTS.quests
  + COUNTS.residents + COUNTS.stations;
