// Lantern Skies: fly five lantern rings at dawn, then land at Lantern Field.
import { VIEW, KEYS_HELP, RINGS, RUNWAY } from './config.js';
import { newFlight, stepFlight, toggle, headingVector } from './aircraft.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { makeInput } from './input.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
let flight = newFlight();
const shot = new URLSearchParams(location.search).get('shot');

function start() {
  if (flight.screen === 'title') { flight.screen = 'fly'; flight.message = 'Through the Harbour Ring — follow the gold arrow.'; flight.messageT = 4; }
  else if (flight.screen === 'win' || flight.screen === 'loss') { flight = newFlight(); flight.screen = 'fly'; }
}
const input = makeInput(canvas, what => {
  if (what === 'pause') flight.paused = !flight.paused;
  else if (flight.screen === 'fly') toggle(flight, what);
}, start);

function titleOverlay(f) {
  ctx.fillStyle = 'rgba(10,18,38,.42)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 26px Georgia';
  ctx.fillText('T H E   L A N T E R N   P O S T', 640, 118);
  ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 92px Georgia';
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 18;
  ctx.fillText('Lantern Skies', 640, 208); ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'italic 29px Georgia';
  ctx.fillText('Island Courier — five rings at dawn, one landing home', 640, 252);
  ctx.fillStyle = 'rgba(13,22,40,.78)'; ctx.beginPath(); ctx.roundRect(330, 292, 620, 238, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,.6)'; ctx.stroke();
  ctx.fillStyle = '#eaf1ff'; ctx.font = '21px Georgia';
  ctx.fillText('Thread every glowing ring over the islands,', 640, 338);
  ctx.fillText('mind fuel, stall and hull — then land eastbound', 640, 368);
  ctx.fillText('on the lantern-lit strip at Lantern Field.', 640, 398);
  ctx.font = 'bold 19px Georgia'; ctx.fillStyle = '#ffd94d';
  KEYS_HELP.forEach(([key, what], i) => {
    const x = 430 + (i % 4) * 150, y = 448 + Math.floor(i / 4) * 42;
    ctx.fillText(key, x, y);
    ctx.fillStyle = '#c9d8f2'; ctx.font = '16px Georgia'; ctx.fillText(what, x, y + 20);
    ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 19px Georgia';
  });
  ctx.fillStyle = Math.sin(f.time * 3) > -0.2 ? '#ffe98a' : '#c9a959';
  ctx.font = 'bold 30px Georgia';
  ctx.fillText('Press ENTER or click to take off', 640, 612);
}
function endOverlay(f) {
  ctx.fillStyle = f.screen === 'win' ? 'rgba(16,34,28,.48)' : 'rgba(40,16,16,.52)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = f.screen === 'win' ? '#b8f0c0' : '#ffc4b8';
  ctx.font = 'bold 64px Georgia'; ctx.fillText(f.verdict, 640, 250);
  ctx.fillStyle = '#fff8e6'; ctx.font = '25px Georgia'; ctx.fillText(f.detail, 640, 302);
  ctx.fillStyle = 'rgba(13,22,40,.82)'; ctx.beginPath(); ctx.roundRect(440, 340, 400, 150, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,.65)'; ctx.stroke();
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 24px Georgia'; ctx.fillText('SORTIE SCORE', 640, 388);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 58px Georgia'; ctx.fillText(String(f.score), 640, 452);
  ctx.fillStyle = '#ffe98a'; ctx.font = 'bold 26px Georgia';
  ctx.fillText('ENTER — fly the dawn sortie again', 640, 580);
}
function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000); frame.last = now;
  if (!shot) { stepFlight(flight, input.read(), dt); flight.time += flight.screen === 'fly' ? 0 : dt; }
  drawScene(ctx, flight);
  if (flight.screen === 'fly') drawHud(ctx, flight);
  else if (flight.screen === 'title') titleOverlay(flight);
  else { drawHud(ctx, flight); endOverlay(flight); }
  requestAnimationFrame(frame);
}
function stageShot() {
  const f = flight; f.time = 7.3;
  if (shot === 'title') { f.screen = 'title'; f.heading = 52; f.alt = 700; }
  if (shot === 'cover') {
    const ring = RINGS[0], v = headingVector(40);
    f.screen = 'fly'; f.x = ring.x - v.x * 1050; f.y = ring.y - v.y * 1050;
    f.alt = ring.alt - 12; f.heading = 40; f.speed = 126; f.throttle = .68; f.roll = .18;
    f.message = 'Through the Harbour Ring — follow the gold arrow.'; f.messageT = 4;
  }
  if (shot === 'runway') {
    f.screen = 'fly'; f.ringIndex = RINGS.length; f.score = 2450; f.ringsClean = 3;
    f.x = RUNWAY.x - 1650; f.y = RUNWAY.y - 60; f.alt = 235; f.heading = 91;
    f.speed = 94; f.throttle = .34; f.flaps = true; f.gear = true; f.fuel = 46;
    f.message = 'Lantern Field ahead — gear down, flaps down, 94 knots.'; f.messageT = 4;
  }
  if (shot === 'win') {
    f.screen = 'win'; f.ringIndex = RINGS.length; f.score = 4218; f.ringsClean = 4;
    f.x = RUNWAY.x - 1150; f.y = RUNWAY.y; f.alt = 300; f.heading = 90; f.speed = 72;
    f.gear = true; f.flaps = true; f.fuel = 41; f.hull = 100;
    f.verdict = 'Home by lantern light';
    f.detail = '5 rings (4 dead centre) · fuel 41% · hull 100%';
  }
}
stageShot();
requestAnimationFrame(frame);
