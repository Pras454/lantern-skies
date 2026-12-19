// Deterministic island terrain: height field, landmarks, ground colour.
function hash(ix, iy) {
  let n = (ix * 374761393 + iy * 668265263) | 0;
  n = (n ^ (n >> 13)) | 0; n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}
function smooth(t) { return t * t * (3 - 2 * t); }
function noise(x, y, cell) {
  const ix = Math.floor(x / cell), iy = Math.floor(y / cell);
  const fx = smooth(x / cell - ix), fy = smooth(y / cell - iy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const PEAKS = [
  { x: 1900, y: 1500, h: 520, r: 1500 }, { x: -2100, y: 900, h: 380, r: 1300 },
  { x: 400, y: -2600, h: 300, r: 1200 }, { x: -900, y: 2900, h: 240, r: 1100 },
];
export function groundHeight(x, y) {
  let h = noise(x, y, 1900) * 190 + noise(x, y, 620) * 70 - 95;
  for (const p of PEAKS) {
    const d2 = ((x - p.x) ** 2 + (y - p.y) ** 2) / (p.r * p.r);
    if (d2 < 4) h += p.h * Math.exp(-d2 * 1.6);
  }
  const shore = Math.hypot(x, y) / 5200;           // islands fall away to sea
  return h - Math.max(0, shore - 0.82) * 420;
}
export function isWater(x, y) { return groundHeight(x, y) < 4; }
export function riverDistance(x, y) {              // the silver river, south to north
  return Math.abs(x - (620 * Math.sin(y / 1500) + y * 0.16));
}
export function groundColour(x, y) {
  const h = groundHeight(x, y);
  if (h < 4) return '#2e6f8e';
  if (riverDistance(x, y) < 120 && h < 210) return '#4d93ad';
  if (h < 26) return '#e4cf9a';                    // sand
  if (h > 400) return '#8d93a4';                   // rock
  if (h > 300) return '#7d8f6d';
  const field = hash(Math.floor(x / 520), Math.floor(y / 520));
  if (field > 0.78) return '#c9a959';              // wheat
  if (field > 0.6) return '#7fae56';               // meadow
  return '#5d9450';                                // pasture
}
// Landmarks the pilot can navigate by; drawn as billboards in render.js.
export const LANDMARKS = [
  { kind: 'lighthouse', x: 1250, y: 2850, name: 'Lantern Light' },
  { kind: 'windmill', x: -620, y: -620, name: 'Old Mill' },
  { kind: 'windmill', x: 1450, y: -1500, name: 'South Mill' },
  { kind: 'village', x: -1750, y: -1750, name: 'Harbour Town' },
  { kind: 'village', x: 650, y: 1750, name: 'Riverford' },
  { kind: 'tower', x: 1950, y: 1650, name: 'Summit Beacon' },
  { kind: 'bridge', x: 300, y: 500, name: 'Silver Bridge' },
];
export function scatterTrees(cx, cy, radius) {
  const trees = [], cell = 260;
  for (let ix = Math.floor((cx - radius) / cell); ix <= Math.floor((cx + radius) / cell); ix++) {
    for (let iy = Math.floor((cy - radius) / cell); iy <= Math.floor((cy + radius) / cell); iy++) {
      const r = hash(ix * 7 + 1, iy * 13 + 5);
      if (r < 0.45) continue;
      const x = ix * cell + r * cell, y = iy * cell + hash(ix, iy * 3) * cell;
      const h = groundHeight(x, y);
      if (h > 24 && h < 330) trees.push({ x, y, h, s: 0.7 + r * 0.8 });
    }
  }
  return trees;
}
