// Flight model: throttle, bank-to-turn, stall, fuel, hull, landing checks.
import { PLANE, RINGS, RUNWAY, SCORE } from './config.js';
import { groundHeight } from './terrain.js';

export function newFlight() {
  return {
    screen: 'title', paused: false, time: 0, message: '', messageT: 0,
    x: PLANE.start.x, y: PLANE.start.y, alt: PLANE.start.alt,
    heading: PLANE.start.heading, speed: PLANE.start.speed,
    pitch: 0, roll: 0, throttle: 0.62, fuel: 100, hull: 100,
    flaps: false, gear: false, brake: false, ringIndex: 0,
    score: 0, ringsClean: 0, verdict: '', detail: '', shake: 0,
  };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function headingVector(deg) {
  const r = (deg - 90) * Math.PI / 180;
  return { x: Math.cos(r), y: -Math.sin(r) };
}
export function objective(f) {
  if (f.ringIndex < RINGS.length) return { ...RINGS[f.ringIndex], kind: 'ring' };
  return { x: RUNWAY.x, y: RUNWAY.y, alt: RUNWAY.alt + 60, r: 300, name: 'Lantern Field runway', kind: 'runway' };
}
function say(f, text) { f.message = text; f.messageT = 3.4; }

export function stepFlight(f, input, dt) {
  if (f.screen !== 'fly' || f.paused) return;
  f.time += dt; f.messageT = Math.max(0, f.messageT - dt);
  f.throttle = clamp(f.throttle + input.throttle * dt * 0.55, 0, 1);
  const targetRoll = input.roll * 0.85;
  f.roll += (targetRoll - f.roll) * Math.min(1, dt * 3.2);
  f.heading = (f.heading + f.roll * PLANE.turnRate * 57.3 * dt * (118 / Math.max(60, f.speed))
    + input.rudder * 9 * dt + 360) % 360;
  const targetPitch = input.pitch * 0.5;
  f.pitch += (targetPitch - f.pitch) * Math.min(1, dt * 2.6);
  const drag = 0.32 + (f.flaps ? 0.16 : 0) + (f.gear ? 0.1 : 0) + Math.abs(f.roll) * 0.12;
  const thrust = f.fuel > 0 ? f.throttle * 62 : 0;
  f.speed = clamp(f.speed + (thrust - drag * (f.speed - 52) - f.pitch * 34) * dt, 24, PLANE.maxSpeed);
  const lift = f.flaps ? 0.78 : 1;
  let climb = f.pitch * PLANE.climbRate * (f.speed / PLANE.cruiseSpeed);
  if (f.speed < PLANE.stallSpeed * lift) { climb -= (PLANE.stallSpeed * lift - f.speed) * 1.5; f.shake = 1; }
  else f.shake = Math.max(0, f.shake - dt * 2);
  f.alt += climb * dt;
  const v = headingVector(f.heading), groundSpeed = f.speed * 0.514 * 3.1;
  f.wind = Math.sin(f.time / 23) * 14 + Math.sin(f.alt / 310) * 7; // dawn crosswind, kt
  const drift = headingVector(f.heading + 90);
  f.x += (v.x * groundSpeed + drift.x * f.wind * 0.9) * dt;
  f.y += (v.y * groundSpeed + drift.y * f.wind * 0.9) * dt;
  f.fuel = Math.max(0, f.fuel - dt * (100 / PLANE.fuelSeconds) * (0.35 + f.throttle));
  if (f.fuel === 0 && !f.warnedFuel) { f.warnedFuel = true; say(f, 'Tanks dry — glide her home!'); }

  const goal = objective(f);
  const dist = Math.hypot(goal.x - f.x, goal.y - f.y, goal.alt - f.alt);
  if (goal.kind === 'ring' && dist < goal.r) {
    const clean = dist < goal.r * 0.45;
    f.score += SCORE.ring + (clean ? SCORE.cleanRing : 0);
    if (clean) f.ringsClean++;
    f.ringIndex++;
    say(f, clean ? `Dead centre through the ${goal.name}! +${SCORE.ring + SCORE.cleanRing}`
      : `Through the ${goal.name}. +${SCORE.ring}`);
    if (f.ringIndex === RINGS.length) say(f, 'All rings flown — bring her home to Lantern Field.');
  }
  const ground = Math.max(groundHeight(f.x, f.y), 0);
  if (f.alt <= ground + 6) landOrCrash(f, ground, climb);
}
function landOrCrash(f, ground, climb) {
  const along = Math.abs(((f.heading - RUNWAY.heading + 540) % 360) - 180);
  const onStrip = Math.abs(f.x - RUNWAY.x) < RUNWAY.length / 2
    && Math.abs(f.y - RUNWAY.y) < RUNWAY.width / 2 + 40 && ground < 90;
  if (f.ringIndex < RINGS.length) return crash(f, 'Down before the sortie was flown.');
  if (!onStrip) return crash(f, 'That was a field, not Lantern Field.');
  if (!f.gear) return crash(f, 'Belly landing — the gear was still up (G).');
  if (f.speed > 108) return crash(f, 'Too hot: she ran off the far hedge.');
  if (climb < -26) return crash(f, 'Slammed in. Flare with ↑ and flaps (F).');
  if (along > 42 && along < 138) return crash(f, 'Across the strip, not along it.');
  f.alt = ground + 6; f.screen = 'win';
  f.score += SCORE.landing + Math.round(f.fuel) * SCORE.fuelLeft + Math.round(f.hull) * SCORE.hullLeft;
  f.verdict = 'Home by lantern light';
  f.detail = `${RINGS.length} rings (${f.ringsClean} dead centre) · fuel ${Math.round(f.fuel)}% · hull ${Math.round(f.hull)}%`;
}
function crash(f, why) {
  f.screen = 'loss'; f.hull = Math.max(0, f.hull - 68); f.shake = 2;
  f.verdict = 'The courier walks home'; f.detail = why;
}
export function toggle(f, what) {
  if (what === 'flaps') { f.flaps = !f.flaps; say(f, f.flaps ? 'Flaps down — slower, steadier.' : 'Flaps up.'); }
  if (what === 'gear') { f.gear = !f.gear; say(f, f.gear ? 'Gear down and locked.' : 'Gear up.'); }
  if (what === 'brake') { f.brake = !f.brake; if (f.brake) f.speed = Math.max(46, f.speed - 14); }
}
