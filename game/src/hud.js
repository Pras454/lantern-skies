// Lit instruments: compass, speed/altitude tapes, horizon ball, gauges, map.
import { VIEW, RINGS, RUNWAY, PLANE } from './config.js';
import { objective } from './aircraft.js';
import { groundHeight } from './terrain.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(13,22,40,.72)';
  ctx.strokeStyle = 'rgba(255,217,77,.55)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}
function compass(ctx, f) {
  panel(ctx, 440, 14, 400, 54);
  ctx.save(); ctx.beginPath(); ctx.rect(448, 14, 384, 54); ctx.clip();
  ctx.font = 'bold 19px Georgia'; ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const hdg = ((Math.round(f.heading / 15) * 15 + d) % 360 + 360) % 360;
    const x = 640 + (hdg - f.heading + ((hdg - f.heading + 540) % 360) - ((hdg - f.heading + 540) % 360)) * 0
      + (((hdg - f.heading + 540) % 360) - 180) * 3.1;
    const label = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[hdg]
      || (hdg % 30 === 0 ? String(hdg / 10).padStart(2, '0') : '');
    ctx.fillStyle = 'NSEW'.includes(label) && label.length === 1 ? '#ffd94d' : '#dbe7ff';
    if (label) ctx.fillText(label, x, 40);
    ctx.fillRect(x - 1, 48, 2, 9);
  }
  ctx.restore();
  ctx.fillStyle = '#ffdf6b'; ctx.beginPath();
  ctx.moveTo(640, 62); ctx.lineTo(630, 76); ctx.lineTo(650, 76); ctx.fill();
  ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(`HDG ${String(Math.round(f.heading)).padStart(3, '0')}°`, 640, 96);
}
function tape(ctx, x, value, label, unit, step, danger) {
  panel(ctx, x, 190, 104, 300);
  ctx.save(); ctx.beginPath(); ctx.rect(x, 198, 104, 284); ctx.clip();
  ctx.font = '16px Georgia'; ctx.textAlign = 'center';
  const base = Math.round(value / step) * step;
  for (let d = -4; d <= 4; d++) {
    const v = base + d * step, y = 340 - (v - value) * (step >= 100 ? 0.32 : 1.55);
    ctx.fillStyle = danger && v < danger ? '#ff8a7a' : '#dbe7ff';
    ctx.fillText(String(v), x + 52, y + 5);
    ctx.fillRect(x + 12, y, 18, 2); ctx.fillRect(x + 74, y, 18, 2);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,217,77,.92)'; ctx.beginPath(); ctx.roundRect(x + 8, 318, 88, 44, 8); ctx.fill();
  ctx.fillStyle = '#1c2438'; ctx.font = 'bold 25px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(value)), x + 52, 349);
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 15px Georgia';
  ctx.fillText(`${label} ${unit}`, x + 52, 176);
}
function horizonBall(ctx, f) {
  const cx = 640, cy = 632, r = 52;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(f.roll * 0.8); ctx.translate(0, f.pitch * 46);
  ctx.fillStyle = '#6fa8cf'; ctx.fillRect(-r, -r - 30, 2 * r, r + 30);
  ctx.fillStyle = '#8a6a45'; ctx.fillRect(-r, 0, 2 * r, r + 30);
  ctx.fillStyle = '#fff'; ctx.fillRect(-r, -1.5, 2 * r, 3);
  ctx.restore();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffe98a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 10, cy);
  ctx.moveTo(cx + 10, cy); ctx.lineTo(cx + 34, cy); ctx.stroke();
  ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill();
}
function gauges(ctx, f) {
  panel(ctx, 22, 556, 300, 142);
  const rows = [
    ['THROTTLE', f.throttle * 100, '#ffb84d'], ['FUEL', f.fuel, f.fuel < 22 ? '#ff7a66' : '#8fd07a'],
    ['HULL', f.hull, f.hull < 40 ? '#ff7a66' : '#7ab8d0'],
  ];
  ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'left';
  rows.forEach(([label, v, colour], i) => {
    const y = 588 + i * 36;
    ctx.fillStyle = '#dbe7ff'; ctx.fillText(label, 40, y + 5);
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.roundRect(138, y - 9, 132, 17, 8); ctx.fill();
    ctx.fillStyle = colour; ctx.beginPath();
    ctx.roundRect(138, y - 9, Math.max(8, 132 * v / 100), 17, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(`${Math.round(v)}%`, 278, y + 5);
  });
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 15px Georgia';
  ctx.fillText(`FLAPS ${f.flaps ? 'DOWN' : 'UP'} · GEAR ${f.gear ? 'DOWN' : 'UP'}`, 40, 692);
}
function objectiveCard(ctx, f) {
  const goal = objective(f);
  const dist = Math.hypot(goal.x - f.x, goal.y - f.y);
  const bearing = (Math.atan2(goal.x - f.x, goal.y - f.y) * 180 / Math.PI + 360) % 360;
  const rel = ((bearing - f.heading + 540) % 360) - 180;
  panel(ctx, 958, 556, 300, 142);
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'left';
  ctx.fillText(goal.kind === 'ring' ? `RING ${f.ringIndex + 1} OF ${RINGS.length}` : 'FINAL APPROACH', 978, 586);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 21px Georgia';
  ctx.fillText(goal.name, 978, 614);
  ctx.font = '16px Georgia'; ctx.fillStyle = '#dbe7ff';
  ctx.fillText(`${(dist / 1000).toFixed(1)} km · bearing ${String(Math.round(bearing)).padStart(3, '0')}°`, 978, 640);
  ctx.fillText(goal.kind === 'ring' ? `ring altitude ${goal.alt} ft` : 'gear G · flaps F · under 108 kt', 978, 664);
  ctx.save(); ctx.translate(1212, 606); ctx.rotate(rel * Math.PI / 180);
  ctx.fillStyle = '#ffd94d'; ctx.beginPath();
  ctx.moveTo(0, -24); ctx.lineTo(11, 12); ctx.lineTo(0, 5); ctx.lineTo(-11, 12); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 18px Georgia'; ctx.textAlign = 'right';
  ctx.fillText(`SCORE ${f.score}`, 1238, 692);
}
function minimap(ctx, f) {
  const x = 958, y = 86, s = 170, scale = s / 9800;
  panel(ctx, x - 8, y - 8, s + 16, s + 16);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, s, s, 8); ctx.clip();
  ctx.fillStyle = '#2e6f8e'; ctx.fillRect(x, y, s, s);
  for (let gy = 0; gy < 24; gy++) for (let gx = 0; gx < 24; gx++) {
    const wx = (gx / 24 - .5) * 9800, wy = (.5 - gy / 24) * 9800;
    if (groundHeight(wx, wy) > 4) { ctx.fillStyle = '#6da35c'; ctx.fillRect(x + gx * s / 24, y + gy * s / 24, s / 24 + 1, s / 24 + 1); }
  }
  const px = wx => x + s / 2 + wx * scale, py = wy => y + s / 2 - wy * scale;
  ctx.strokeStyle = '#f4ecd2'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(px(RUNWAY.x - 750), py(RUNWAY.y)); ctx.lineTo(px(RUNWAY.x + 750), py(RUNWAY.y)); ctx.stroke();
  RINGS.forEach((r, i) => {
    ctx.strokeStyle = i < f.ringIndex ? '#8fd07a' : i === f.ringIndex ? '#ffd94d' : 'rgba(255,255,255,.65)';
    ctx.lineWidth = i === f.ringIndex ? 3 : 2;
    ctx.beginPath(); ctx.arc(px(r.x), py(r.y), 8, 0, 7); ctx.stroke();
  });
  ctx.save(); ctx.translate(px(f.x), py(f.y)); ctx.rotate(f.heading * Math.PI / 180);
  ctx.fillStyle = '#fff'; ctx.beginPath();
  ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.fill(); ctx.restore();
  ctx.restore();
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('LANTERN ISLES', x + s / 2, y - 14);
}
export function drawHud(ctx, f) {
  compass(ctx, f);
  tape(ctx, 22, f.speed, 'SPEED', 'kt', 20, PLANE.stallSpeed);
  tape(ctx, 1154, f.alt, 'ALTITUDE', 'ft', 200, 0);
  horizonBall(ctx, f); gauges(ctx, f); objectiveCard(ctx, f); minimap(ctx, f);
  if (f.speed < PLANE.stallSpeed * (f.flaps ? .78 : 1)) {
    ctx.fillStyle = Math.sin(f.time * 9) > 0 ? '#ff6b57' : '#ffd0c8';
    ctx.font = 'bold 30px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('STALL — nose down, add throttle', 640, 150);
  }
  if (f.messageT > 0) {
    ctx.fillStyle = 'rgba(13,22,40,.78)'; ctx.beginPath();
    ctx.roundRect(340, 108, 600, 46, 12); ctx.fill();
    ctx.fillStyle = '#ffe98a'; ctx.font = 'bold 21px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(f.message, 640, 138);
  }
  if (f.paused) {
    ctx.fillStyle = 'rgba(10,16,34,.55)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 44px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('Paused — P to fly on', 640, 360);
  }
}
