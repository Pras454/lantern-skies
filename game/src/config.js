// Lantern Skies tuning: one dawn sortie over the lantern islands.
export const VIEW = { w: 1280, h: 720, horizon: 318, focal: 760 };
export const PLANE = {
  start: { x: -2600, y: -3400, alt: 620, heading: 38, speed: 118 },
  stallSpeed: 58, cruiseSpeed: 132, maxSpeed: 196,
  turnRate: 0.62, climbRate: 46, fuelSeconds: 300,
};
export const RINGS = [
  { x: -1500, y: -2100, alt: 640, r: 150, name: 'Harbour Ring' },
  { x: -350, y: -900, alt: 760, r: 145, name: 'Windmill Ring' },
  { x: 850, y: 250, alt: 690, r: 140, name: 'River Ring' },
  { x: 1750, y: 1350, alt: 820, r: 135, name: 'Summit Ring' },
  { x: 1050, y: 2550, alt: 560, r: 130, name: 'Lighthouse Ring' },
];
export const RUNWAY = { x: -500, y: 3300, heading: 90, length: 1500, width: 150, alt: 46 };
export const SCORE = { ring: 400, cleanRing: 150, landing: 900, fuelLeft: 4, hullLeft: 6 };
export const KEYS_HELP = [
  ['↑ ↓', 'pitch'], ['← →', 'bank & turn'], ['W / S', 'throttle'],
  ['A / D', 'rudder'], ['F', 'flaps'], ['G', 'gear'], ['B', 'brake'], ['P', 'pause'],
];
