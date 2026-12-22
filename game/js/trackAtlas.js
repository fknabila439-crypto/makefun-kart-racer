// trackAtlas.js — the six freight circuits, four weight classes and eight rival crews of BALLAST.
// Every track is a recipe of straights, curves and hills that buildSegments() expands into the
// pseudo-3D segment list the renderer drives on. A race is one track x one class x the full
// eight-crew field: 6 x 4 x 8 = 192 distinct races before a single crate is picked up.

export const SEGMENT_LENGTH = 200;
export const ROAD_WIDTH = 2100;
export const RUMBLE = 3;

// Curve strength is signed (negative = left), hill is the height gained over the piece.
function piece(enter, hold, leave, curve, hill) {
  return { enter, hold, leave, curve, hill };
}

export const TRACKS = [
  {
    id: 'harbor', name: 'HARBOR HAUL', place: 'Portside container loop',
    laps: 3, tag: 'Wide quays, one nasty hairpin.',
    sky: ['#7fd4e8', '#fdf3d8'], far: '#2e7d8c', ground: ['#3fae8a', '#35967a'],
    road: ['#4a4e69', '#454862'], rumble: ['#f4f1de', '#e07a5f'], lane: '#f2cc8f',
    prop: 'lamp', accent: '#e07a5f',
    pieces: [
      piece(25, 25, 25, 0, 0), piece(30, 30, 30, 2, 12), piece(25, 25, 25, 0, -8),
      piece(35, 35, 35, -4, 0), piece(20, 20, 20, 0, 18), piece(40, 30, 40, 5, -14),
      piece(25, 25, 25, -2, 0), piece(30, 40, 30, -6, 6), piece(25, 25, 25, 0, -12),
      piece(35, 35, 35, 3, 0),
    ],
  },
  {
    id: 'canyon', name: 'CANYON DROP', place: 'Downhill freight chute',
    laps: 3, tag: 'Heavy karts fly downhill here.',
    sky: ['#ffb26b', '#ffe8c9'], far: '#b5542d', ground: ['#d98e4a', '#c97e3e'],
    road: ['#5d4037', '#553a33'], rumble: ['#fff3e0', '#c0392b'], lane: '#ffd54f',
    prop: 'rock', accent: '#c0392b',
    pieces: [
      piece(25, 25, 25, 0, -20), piece(30, 30, 30, 3, -26), piece(25, 25, 25, -3, 10),
      piece(40, 30, 40, -5, -18), piece(20, 30, 20, 0, -30), piece(35, 35, 35, 6, 14),
      piece(25, 25, 25, 0, -10), piece(30, 30, 30, -6, 0), piece(35, 25, 35, 4, 22),
      piece(25, 25, 25, 0, 0),
    ],
  },
  {
    id: 'neon', name: 'NEON DEPOT', place: 'Night sorting yard',
    laps: 3, tag: 'Tight turns under the lights.',
    sky: ['#141b3d', '#3b2d6b'], far: '#232a5e', ground: ['#1d2447', '#181f3d'],
    road: ['#2c3357', '#272e4f'], rumble: ['#00e5ff', '#ff4081'], lane: '#ffee58',
    prop: 'lamp', accent: '#00e5ff',
    pieces: [
      piece(20, 20, 20, 0, 0), piece(25, 35, 25, -5, 0), piece(20, 20, 20, 5, 8),
      piece(30, 30, 30, 6, -8), piece(20, 20, 20, 0, 0), piece(35, 35, 35, -6, 12),
      piece(25, 25, 25, 3, -12), piece(30, 40, 30, -4, 0), piece(20, 20, 20, 0, 6),
      piece(30, 30, 30, 5, -6),
    ],
  },
  {
    id: 'terraces', name: 'RICE TERRACES', place: 'Green stair circuit',
    laps: 3, tag: 'Climb light, descend loaded.',
    sky: ['#a8e6cf', '#fef9e7'], far: '#4e9a51', ground: ['#7bc96f', '#6db863'],
    road: ['#6d5c4d', '#635445'], rumble: ['#ffffff', '#43a047'], lane: '#fff59d',
    prop: 'tree', accent: '#43a047',
    pieces: [
      piece(25, 25, 25, 0, 24), piece(35, 35, 35, 3, 30), piece(25, 25, 25, -2, -34),
      piece(30, 30, 30, -4, 18), piece(20, 20, 20, 0, -26), piece(40, 30, 40, 5, 10),
      piece(25, 25, 25, 0, -20), piece(30, 30, 30, -5, 26), piece(25, 35, 25, 2, -30),
      piece(25, 25, 25, 0, 0),
    ],
  },
  {
    id: 'volcano', name: 'ASHFALL PASS', place: 'Volcano rim road',
    laps: 3, tag: 'Ash slicks, blind crests.',
    sky: ['#5d4037', '#ffab91'], far: '#4e342e', ground: ['#6d4c41', '#5f4238'],
    road: ['#37474f', '#313f46'], rumble: ['#ffccbc', '#ff5722'], lane: '#ffeb3b',
    prop: 'rock', accent: '#ff5722',
    pieces: [
      piece(25, 25, 25, 0, 16), piece(30, 40, 30, -4, 22), piece(20, 20, 20, 4, -28),
      piece(35, 35, 35, 6, 0), piece(25, 25, 25, 0, -18), piece(30, 30, 30, -6, 14),
      piece(25, 25, 25, 2, -10), piece(40, 30, 40, -3, 24), piece(20, 30, 20, 0, -22),
      piece(30, 30, 30, 5, 0),
    ],
  },
  {
    id: 'glacier', name: 'GLACIER FREIGHT', place: 'Frozen lake causeway',
    laps: 3, tag: 'Ice grip is a rumour.',
    sky: ['#b3e5fc', '#ffffff'], far: '#81d4fa', ground: ['#e1f5fe', '#d3eefb'],
    road: ['#546e7a', '#4c646f'], rumble: ['#ffffff', '#039be5'], lane: '#fff176',
    prop: 'pine', accent: '#039be5',
    pieces: [
      piece(30, 30, 30, 0, 0), piece(40, 40, 40, 2, 8), piece(30, 30, 30, -2, -8),
      piece(45, 35, 45, -3, 0), piece(25, 25, 25, 0, 12), piece(40, 40, 40, 4, -12),
      piece(30, 30, 30, 0, 0), piece(45, 35, 45, 3, 6), piece(30, 30, 30, -4, -6),
      piece(30, 30, 30, 0, 0),
    ],
  },
];

// Weight classes trade base mass against crate capacity and how violently load tips you.
export const WEIGHT_CLASSES = [
  { id: 'feather', name: 'FEATHER', mass: 0.7, capacity: 5, tipFactor: 0.75, accel: 1.25,
    blurb: 'Nimble, jumps off the line, caps out early.' },
  { id: 'standard', name: 'STANDARD', mass: 1.0, capacity: 8, tipFactor: 1.0, accel: 1.0,
    blurb: 'The honest hauler. Room to gamble.' },
  { id: 'hauler', name: 'HEAVY HAULER', mass: 1.35, capacity: 11, tipFactor: 1.2, accel: 0.82,
    blurb: 'Slow to wake, terrifying downhill.' },
  { id: 'king', name: 'BALLAST KING', mass: 1.7, capacity: 14, tipFactor: 1.45, accel: 0.68,
    blurb: 'A tower on wheels. Glory or gravel.' },
];

// Eight rival crews: name, colours, pace, aggression (how often they drop for boost),
// and greed (how much load they chase before shedding it).
export const RIVAL_CREWS = [
  { name: 'MIRA VOLT', crew: 'Volt Sisters', body: '#ff4081', suit: '#880e4f', pace: 0.97, aggression: 0.8, greed: 5 },
  { name: 'KOBO TAN', crew: 'Harbor Rats', body: '#ffb300', suit: '#4e342e', pace: 0.94, aggression: 0.5, greed: 8 },
  { name: 'SABLE REY', crew: 'Night Freight', body: '#7c4dff', suit: '#311b92', pace: 0.99, aggression: 0.65, greed: 6 },
  { name: 'OTTO BRIX', crew: 'Brix & Sons', body: '#26a69a', suit: '#004d40', pace: 0.92, aggression: 0.35, greed: 10 },
  { name: 'PIPPA LUNE', crew: 'Lune Postal', body: '#42a5f5', suit: '#0d47a1', pace: 0.96, aggression: 0.9, greed: 4 },
  { name: 'GORO ASH', crew: 'Ashfall Union', body: '#ef5350', suit: '#4a1010', pace: 0.95, aggression: 0.55, greed: 7 },
  { name: 'TILDE FROST', crew: 'Frost Line', body: '#80deea', suit: '#006064', pace: 0.93, aggression: 0.45, greed: 9 },
  { name: 'JUNIPER VALE', crew: 'Vale Growers', body: '#9ccc65', suit: '#33691e', pace: 0.98, aggression: 0.7, greed: 6 },
];

export const PLAYER_LIVERY = { name: 'YOU', crew: 'Ballast Works', body: '#ff6d00', suit: '#123a5c' };

function easeIn(a, b, t) { return a + (b - a) * t * t; }
function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }
function lastY(segments) { return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y; }

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { y: lastY(segments), z: n * SEGMENT_LENGTH }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
    sprites: [],
    crates: [],
    pads: [],
    colorBand: Math.floor(n / RUMBLE) % 2,
    shortcut: 0, // -1 left apron, +1 right apron, 0 none
    fog: 0,
  });
}

function addRoad(segments, enter, hold, leave, curve, hill) {
  const startY = lastY(segments);
  const endY = startY + hill * SEGMENT_LENGTH;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) {
    addSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  }
  for (let n = 0; n < hold; n++) {
    addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  }
  for (let n = 0; n < leave; n++) {
    addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  }
}

// Deterministic pseudo-random from a seed, so a staged screenshot and a replay agree.
export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Expand a track recipe into segments, then dress it: roadside props, crate rows the racers
// fight over, gyro stabilisers, boost pads and golden shortcut aprons on the inside of
// the hardest curves (fast if you dare, and they never slow a loaded kart).
export function buildTrack(track, seed = 7) {
  const segments = [];
  for (const p of track.pieces) addRoad(segments, p.enter, p.hold, p.leave, p.curve, p.hill);
  // Flatten the seam so lap two starts where lap one ended.
  const seam = lastY(segments);
  const tail = Math.min(60, segments.length);
  for (let i = 0; i < tail; i++) {
    const seg = segments[segments.length - tail + i];
    const t = i / tail;
    seg.p1.world.y -= seam * t;
    seg.p2.world.y -= seam * Math.min(1, t + 1 / tail);
  }
  const rand = seededRandom(seed * 7919 + track.id.length * 131);
  const total = segments.length;
  for (let n = 0; n < total; n++) {
    const seg = segments[n];
    if (n % 6 === 0) {
      seg.sprites.push({ kind: track.prop, offset: -2.6 - rand() * 2.2, scale: 0.9 + rand() * 0.9 });
    }
    if (n % 6 === 3) {
      seg.sprites.push({ kind: track.prop, offset: 2.6 + rand() * 2.2, scale: 0.9 + rand() * 0.9 });
    }
    if (Math.abs(seg.curve) >= 4.6) seg.shortcut = seg.curve > 0 ? 1 : -1;
  }
  // Crate rows: a line of three to five crates across the road every ~55 segments.
  for (let n = 40; n < total - 20; n += 66 + Math.floor(rand() * 26)) {
    const lane = -0.55 + rand() * 1.1;
    const count = 3;
    for (let k = 0; k < count; k++) {
      const seg = segments[n + k * 2];
      if (seg) seg.crates.push({ offset: lane + (k % 2 === 0 ? 0 : 0.22), taken: false, kind: 'crate' });
    }
  }
  // Gyro stabilisers sit on the racing line before the worst curves; boost pads on straights.
  for (let n = 70; n < total - 20; n += 150 + Math.floor(rand() * 60)) {
    const seg = segments[n];
    if (seg) seg.crates.push({ offset: -0.3 + rand() * 0.6, taken: false, kind: 'gyro' });
  }
  for (let n = 90; n < total - 20; n += 170 + Math.floor(rand() * 70)) {
    const seg = segments[n];
    if (seg && Math.abs(seg.curve) < 1.5) seg.pads.push({ offset: -0.4 + rand() * 0.8 });
  }
  return { segments, length: total * SEGMENT_LENGTH, track };
}

export function findSegment(segments, z) {
  const n = segments.length;
  const idx = Math.floor(z / SEGMENT_LENGTH) % n;
  return segments[(idx + n) % n];
}

// A little top-down outline of a track for the atlas screen, traced from its curve recipe.
export function trackOutline(track) {
  const pts = [{ x: 0, y: 0 }];
  let heading = -Math.PI / 2;
  let x = 0;
  let y = 0;
  for (const p of track.pieces) {
    const steps = Math.round((p.enter + p.hold + p.leave) / 6);
    for (let i = 0; i < steps; i++) {
      heading += p.curve * 0.011;
      x += Math.cos(heading) * 10;
      y += Math.sin(heading) * 10;
      pts.push({ x, y });
    }
  }
  // Close the loop gently back to the start so the outline reads as a circuit.
  const last = pts[pts.length - 1];
  for (let i = 1; i <= 8; i++) {
    pts.push({ x: last.x + (0 - last.x) * (i / 8), y: last.y + (0 - last.y) * (i / 8) });
  }
  let minX = 1e9; let maxX = -1e9; let minY = 1e9; let maxY = -1e9;
  for (const p of pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  return pts.map((p) => ({
    x: (p.x - minX) / Math.max(1, maxX - minX),
    y: (p.y - minY) / Math.max(1, maxY - minY),
  }));
}
