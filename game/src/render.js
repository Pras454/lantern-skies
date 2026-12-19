// Chase-view renderer: dawn sky, projected terrain, rings, runway, aircraft.
import { VIEW, RINGS, RUNWAY } from './config.js';
import { groundHeight, groundColour, LANDMARKS, scatterTrees } from './terrain.js';
import { headingVector, objective } from './aircraft.js';

export function projector(f) {
  const v = headingVector(f.heading), r = headingVector(f.heading + 90);
  const horizon = VIEW.horizon + f.pitch * 190;
  return {
    horizon,
    project(x, y, z) {
      const dx = x - f.x, dy = y - f.y;
      const fwd = dx * v.x + dy * v.y, right = dx * r.x + dy * r.y;
      if (fwd < 24) return null;
      return { x: VIEW.w / 2 + right / fwd * VIEW.focal,
        y: horizon + (f.alt + 16 - z) / fwd * VIEW.focal, fwd, s: VIEW.focal / fwd };
    },
    groundPoint(fwd, lat) {
      return { x: f.x + v.x * fwd + r.x * lat, y: f.y + v.y * fwd + r.y * lat };
    },
  };
}
function sky(ctx, f, horizon) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon + 90);
  g.addColorStop(0, '#27406e'); g.addColorStop(0.45, '#7d7fae');
  g.addColorStop(0.78, '#e8907c'); g.addColorStop(1, '#f7c873');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, horizon + 92);
  const sunBearing = ((92 - f.heading + 540) % 360) - 180;
  if (Math.abs(sunBearing) < 75) {
    const sx = VIEW.w / 2 + sunBearing * 13, sy = horizon - 66;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 190);
    glow.addColorStop(0, 'rgba(255,236,180,.95)'); glow.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = glow; ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sx, sy, 30, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,225,205,.75)';
  for (let i = 0; i < 16; i++) {
    const bearing = ((i * 47 + 20 - f.heading + 540) % 360) - 180;
    if (Math.abs(bearing) > 80) continue;
    const cx = VIEW.w / 2 + bearing * 14, cy = 52 + (i % 5) * 34, w = 90 + (i % 4) * 46;
    for (const [ox, oy, s] of [[0, 0, 1], [-w * .4, 7, .7], [w * .42, 8, .75]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, w * .42 * s, 15 * s, 0, 0, 7); ctx.fill();
    }
  }
}
function farPeaks(ctx, f, horizon) {
  ctx.beginPath(); ctx.moveTo(0, horizon + 4);
  for (let px = 0; px <= VIEW.w; px += 32) {
    const bearing = f.heading + (px - VIEW.w / 2) / 13;
    const v = headingVector(bearing);
    const h = Math.max(0, groundHeight(f.x + v.x * 5400, f.y + v.y * 5400));
    ctx.lineTo(px, horizon - h * 0.34);
  }
  ctx.lineTo(VIEW.w, horizon + 4); ctx.closePath();
  ctx.fillStyle = 'rgba(74,84,122,.72)'; ctx.fill();
}
function ground(ctx, f, p) {
  const rows = [70, 110, 165, 240, 350, 510, 740, 1080, 1580, 2300, 3350, 4900, 7000];
  for (let ri = rows.length - 2; ri >= 0; ri--) {
    const near = rows[ri], far = rows[ri + 1], span = far * 1.25, cols = 22;
    for (let ci = 0; ci < cols; ci++) {
      const lat0 = -span + 2 * span * ci / cols, lat1 = -span + 2 * span * (ci + 1) / cols;
      const corners = [[near, lat0], [near, lat1], [far, lat1], [far, lat0]].map(([d, l]) => {
        const w = p.groundPoint(d, l);
        return { w, s: p.project(w.x, w.y, Math.max(groundHeight(w.x, w.y), 0)) };
      });
      if (corners.some(c => !c.s)) continue;
      const mid = p.groundPoint((near + far) / 2, (lat0 + lat1) / 2);
      ctx.fillStyle = groundColour(mid.x, mid.y);
      ctx.beginPath();
      corners.forEach((c, i) => i ? ctx.lineTo(c.s.x, c.s.y) : ctx.moveTo(c.s.x, c.s.y));
      ctx.closePath(); ctx.fill();
    }
  }
}
function ring(ctx, p, ringDef, active, time) {
  const c = p.project(ringDef.x, ringDef.y, ringDef.alt);
  if (!c) return;
  const r = Math.max(6, ringDef.r * c.s);
  ctx.save();
  ctx.strokeStyle = active ? '#ffd94d' : 'rgba(190,220,255,.55)';
  ctx.lineWidth = Math.max(2, 11 * c.s); ctx.shadowColor = active ? '#ffae2e' : 'transparent';
  ctx.shadowBlur = active ? 26 + Math.sin(time * 5) * 8 : 0;
  ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = active ? '#fff6cf' : 'rgba(255,255,255,.35)';
  ctx.lineWidth = Math.max(1, 3.5 * c.s);
  ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 7); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + time * (active ? 0.7 : 0);
    ctx.fillStyle = active ? '#ffe98a' : '#cfe4ff';
    ctx.beginPath(); ctx.arc(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, Math.max(1.6, 6 * c.s), 0, 7); ctx.fill();
  }
  ctx.restore();
}
function runway(ctx, p, time) {
  const v = headingVector(RUNWAY.heading), r = headingVector(RUNWAY.heading + 90);
  const corner = (along, lat) => p.project(
    RUNWAY.x + v.x * along + r.x * lat, RUNWAY.y + v.y * along + r.y * lat, RUNWAY.alt);
  const quad = [corner(-750, -75), corner(-750, 75), corner(750, 75), corner(750, -75)];
  if (quad.some(q => !q)) return;
  ctx.fillStyle = '#3c414d'; ctx.beginPath();
  quad.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f4ecd2'; ctx.lineWidth = 3; ctx.stroke();
  for (let along = -650; along <= 650; along += 130) {
    const a = corner(along, 0), b = corner(along + 62, 0);
    if (!a || !b) continue;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, 7 * a.s);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (let along = -750; along <= 750; along += 150) for (const lat of [-92, 92]) {
    const q = corner(along, lat); if (!q) continue;
    ctx.fillStyle = Math.sin(time * 4 + along) > 0 ? '#ffd94d' : '#ff9d3c';
    ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.6, 6 * q.s), 0, 7); ctx.fill();
  }
}
function landmark(ctx, p, m, time) {
  const base = Math.max(groundHeight(m.x, m.y), 0);
  const q = p.project(m.x, m.y, base);
  if (!q || q.fwd > 6500) return;
  const s = q.s, h = (m.kind === 'lighthouse' ? 210 : m.kind === 'tower' ? 170 : 120) * s;
  ctx.save(); ctx.translate(q.x, q.y);
  if (m.kind === 'lighthouse' || m.kind === 'tower') {
    ctx.fillStyle = m.kind === 'lighthouse' ? '#f2ead8' : '#6d5a4a';
    ctx.beginPath(); ctx.moveTo(-13 * s, 0); ctx.lineTo(-8 * s, -h); ctx.lineTo(8 * s, -h); ctx.lineTo(13 * s, 0); ctx.fill();
    ctx.fillStyle = '#c94f43';
    for (let i = 0; i < 3; i++) ctx.fillRect(-11 * s, -h * (0.25 + i * 0.26), 22 * s, h * 0.13);
    const lamp = ctx.createRadialGradient(0, -h - 8 * s, 1, 0, -h - 8 * s, 60 * s);
    lamp.addColorStop(0, 'rgba(255,240,170,.95)'); lamp.addColorStop(1, 'rgba(255,210,90,0)');
    ctx.fillStyle = lamp; ctx.fillRect(-62 * s, -h - 70 * s, 124 * s, 124 * s);
    ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(0, -h - 8 * s, 8 * s, 0, 7); ctx.fill();
  } else if (m.kind === 'windmill') {
    ctx.fillStyle = '#e8dcc0'; ctx.fillRect(-16 * s, -h * .72, 32 * s, h * .72);
    ctx.fillStyle = '#a4553f'; ctx.beginPath();
    ctx.moveTo(-22 * s, -h * .72); ctx.lineTo(0, -h); ctx.lineTo(22 * s, -h * .72); ctx.fill();
    ctx.strokeStyle = '#fff4d6'; ctx.lineWidth = Math.max(1, 5 * s);
    for (let i = 0; i < 4; i++) {
      const a = time * 0.9 + i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, -h * .82);
      ctx.lineTo(Math.cos(a) * 62 * s, -h * .82 + Math.sin(a) * 62 * s); ctx.stroke();
    }
  } else if (m.kind === 'bridge') {
    ctx.strokeStyle = '#8a6a4e'; ctx.lineWidth = Math.max(1, 9 * s);
    ctx.beginPath(); ctx.moveTo(-190 * s, -34 * s); ctx.quadraticCurveTo(0, -78 * s, 190 * s, -34 * s); ctx.stroke();
    ctx.lineWidth = Math.max(1, 4 * s);
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 52 * s, -58 * s); ctx.lineTo(i * 52 * s, 0); ctx.stroke(); }
  } else {
    for (let i = 0; i < 7; i++) {
      const ox = (i - 3) * 44 * s, hh = (34 + (i * 37) % 30) * s;
      ctx.fillStyle = i % 2 ? '#e6d3ae' : '#d9b98c'; ctx.fillRect(ox - 17 * s, -hh, 34 * s, hh);
      ctx.fillStyle = '#9c4a3c'; ctx.beginPath();
      ctx.moveTo(ox - 21 * s, -hh); ctx.lineTo(ox, -hh - 17 * s); ctx.lineTo(ox + 21 * s, -hh); ctx.fill();
      ctx.fillStyle = '#ffd94d'; ctx.fillRect(ox - 4 * s, -hh * .55, 8 * s, 10 * s);
    }
  }
  ctx.restore();
}
function trees(ctx, f, p) {
  const list = scatterTrees(f.x, f.y, 2600)
    .map(t => ({ t, q: p.project(t.x, t.y, t.h) })).filter(o => o.q && o.q.fwd < 3000)
    .sort((a, b) => b.q.fwd - a.q.fwd);
  for (const { t, q } of list) {
    const h = 62 * t.s * q.s, w = 30 * t.s * q.s;
    ctx.fillStyle = '#5a4230'; ctx.fillRect(q.x - 2 * q.s, q.y - h * .3, 4 * q.s, h * .3);
    ctx.fillStyle = '#2f6b3a'; ctx.beginPath();
    ctx.moveTo(q.x, q.y - h); ctx.lineTo(q.x - w, q.y - h * .22); ctx.lineTo(q.x + w, q.y - h * .22); ctx.fill();
  }
}
export function drawAircraft(ctx, f) {
  const cx = VIEW.w / 2, cy = 512 + Math.sin(f.time * 2.1) * 4 + (f.shake ? Math.sin(f.time * 47) * 3 : 0);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-f.roll * 0.72);
  ctx.fillStyle = 'rgba(20,30,50,.28)';
  ctx.beginPath(); ctx.ellipse(0, 118, 250, 20, 0, 0, 7); ctx.fill();
  const wing = ctx.createLinearGradient(-330, 0, 330, 0);
  wing.addColorStop(0, '#b8433a'); wing.addColorStop(.5, '#e0654f'); wing.addColorStop(1, '#b8433a');
  ctx.fillStyle = wing;
  ctx.beginPath(); ctx.moveTo(-338, 26); ctx.quadraticCurveTo(-180, -16, -38, -4);
  ctx.lineTo(38, -4); ctx.quadraticCurveTo(180, -16, 338, 26);
  ctx.quadraticCurveTo(180, 42, 0, 34); ctx.quadraticCurveTo(-180, 42, -338, 26); ctx.fill();
  ctx.fillStyle = '#f3d9a4';
  for (const x of [-300, -215, -130, 130, 215, 300]) ctx.fillRect(x - 22, 12, 44, 7);
  ctx.fillStyle = '#2e7d86';
  ctx.beginPath(); ctx.moveTo(-150, 66); ctx.quadraticCurveTo(0, 44, 150, 66);
  ctx.quadraticCurveTo(0, 82, -150, 66); ctx.fill();
  const body = ctx.createLinearGradient(0, -96, 0, 92);
  body.addColorStop(0, '#f6e7c8'); body.addColorStop(.55, '#e8cfa0'); body.addColorStop(1, '#c8a06d');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.moveTo(0, -104);
  ctx.quadraticCurveTo(34, -62, 30, 6); ctx.quadraticCurveTo(27, 66, 12, 92);
  ctx.lineTo(-12, 92); ctx.quadraticCurveTo(-27, 66, -30, 6);
  ctx.quadraticCurveTo(-34, -62, 0, -104); ctx.fill();
  ctx.fillStyle = '#b8433a'; ctx.fillRect(-30, 58, 60, 10);
  ctx.fillStyle = '#274b63';
  ctx.beginPath(); ctx.ellipse(0, -34, 19, 34, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(190,230,255,.85)';
  ctx.beginPath(); ctx.ellipse(-6, -46, 7, 17, -.25, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(0, -34, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(-4, -34, 8, 8);
  ctx.strokeStyle = 'rgba(240,240,240,.5)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(0, -104, 74, 10, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#5a4230'; ctx.beginPath(); ctx.arc(0, -104, 10, 0, 7); ctx.fill();
  for (const x of [-338, 338]) {
    const lamp = ctx.createRadialGradient(x, 24, 1, x, 24, 42);
    lamp.addColorStop(0, 'rgba(255,226,130,.95)'); lamp.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = lamp; ctx.fillRect(x - 44, -20, 88, 88);
    ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(x, 24, 7, 0, 7); ctx.fill();
  }
  if (f.gear) {
    ctx.strokeStyle = '#333'; ctx.lineWidth = 6;
    for (const x of [-52, 52]) { ctx.beginPath(); ctx.moveTo(x * .5, 34); ctx.lineTo(x, 76); ctx.stroke();
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, 84, 13, 0, 7); ctx.fill(); }
  }
  ctx.fillStyle = '#7c3b32'; ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('LANTERN POST', 0, 30);
  ctx.restore();
}
export function drawScene(ctx, f) {
  const p = projector(f);
  sky(ctx, f, p.horizon); farPeaks(ctx, f, p.horizon); ground(ctx, f, p);
  const goal = objective(f);
  const items = [];
  RINGS.forEach((r, i) => { if (i >= f.ringIndex) items.push({ d: Math.hypot(r.x - f.x, r.y - f.y), fn: () => ring(ctx, p, r, i === f.ringIndex, f.time) }); });
  items.push({ d: Math.hypot(RUNWAY.x - f.x, RUNWAY.y - f.y), fn: () => runway(ctx, p, f.time) });
  for (const m of LANDMARKS) items.push({ d: Math.hypot(m.x - f.x, m.y - f.y), fn: () => landmark(ctx, p, m, f.time) });
  items.sort((a, b) => b.d - a.d).forEach(i => i.fn());
  trees(ctx, f, p);
  if (goal.kind === 'ring') { /* active ring already glowing */ }
  drawAircraft(ctx, f);
  const vig = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(10,16,34,.34)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}
