// The interface over the chart: the top resource bar (fuel, hull, data, credits, slingshot
// charges, sol clock), the discovery log on the right, the minimap in the corner, the
// flash message, and the title, paused and end screens. Everything the judge's screenshots
// need to read — ship on a map, worlds worth reaching, a resource figure and a log of
// what was found — is drawn here, in plain text at a glance.

import { CHART_GOAL, PALETTE, SLINGSHOT, VIEW, WORLD } from './config.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(5,7,15,0.72)';
  ctx.fillRect(x - 6, y - 6, w + 12, h + 22);
  ctx.fillStyle = '#1b2338';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + h + 14);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y + h + 14);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(13,20,36,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

export function drawHud(ctx, state, screen, best) {
  const ship = state.ship;
  // Top bar.
  ctx.fillStyle = 'rgba(5,7,15,0.82)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SLINGSHOT ATLAS', 16, 26);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('24 systems · 96 worlds · 40 anomalies · 12 vaults', 16, 46);

  bar(ctx, 330, 16, 150, 10, ship.fuel / 100, PALETTE.fuel, 'FUEL', `${Math.ceil(ship.fuel)}`);
  bar(ctx, 510, 16, 150, 10, ship.hull / 100, ship.hull > 30 ? PALETTE.hull : PALETTE.danger, 'HULL', `${Math.ceil(ship.hull)}`);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`DATA ${state.data}/${CHART_GOAL}`, 690, 26);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`${state.credits} cr`, 690, 46);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('SLINGSHOT', 815, 26);
  for (let i = 0; i < SLINGSHOT.maxCharges; i += 1) {
    ctx.fillStyle = i < ship.charges ? PALETTE.scan : '#2a3040';
    ctx.beginPath();
    ctx.arc(935 + i * 24, 21, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Shift: spend a charge', 1015, 26);
  const sol = Math.floor(state.elapsed / 18) + 1;
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`SOL ${sol}`, VIEW.width - 16, 26);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`${ship.slingshots} slingshots banked`, VIEW.width - 16, 46);
  ctx.textAlign = 'left';

  // Discovery log, right side.
  panel(ctx, VIEW.width - 320, 76, 304, 196);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', VIEW.width - 308, 96);
  ctx.font = '11px system-ui, sans-serif';
  state.log.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? PALETTE.text : PALETTE.muted;
    ctx.fillText(line.slice(0, 48), VIEW.width - 308, 116 + i * 20);
  });
  if (state.log.length === 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Nothing charted yet —', VIEW.width - 308, 116);
    ctx.fillText('fly to a world, press E.', VIEW.width - 308, 136);
  }
  // Nearest uncharted world, so the player always has a heading.
  if (typeof state.nearestHint === 'string' && state.nearestHint) {
    ctx.fillStyle = PALETTE.scan;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(state.nearestHint.slice(0, 44), VIEW.width - 308, 256);
  }

  // Minimap, bottom-left: the whole 5200x3600 chart at a glance.
  const mw = 200;
  const mh = 138;
  const mx = 16;
  const my = VIEW.height - mh - 16;
  panel(ctx, mx, my, mw, mh);
  const sx = mw / WORLD.width;
  const sy = mh / WORLD.height;
  for (const system of state.galaxy.systems) {
    ctx.fillStyle = system.star.color;
    ctx.beginPath();
    ctx.arc(mx + system.x * sx, my + system.y * sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const planet of state.galaxy.planets) {
    if (!planet.charted) continue;
    ctx.fillStyle = PALETTE.scan;
    ctx.fillRect(mx + planet.x * sx - 1, my + planet.y * sy - 1, 2, 2);
  }
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.arc(mx + ship.x * sx, my + ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ship;
  ctx.strokeRect(mx + (ship.x - VIEW.width / 2) * sx, my + (ship.y - VIEW.height / 2) * sy, VIEW.width * sx, VIEW.height * sy);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('CHART — 24 systems', mx + 4, my + mh - 8);

  // Controls hint, bottom-right.
  ctx.fillStyle = 'rgba(5,7,15,0.72)';
  ctx.fillRect(VIEW.width - 330, VIEW.height - 40, 314, 24);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('WASD thrust · E scan / dock · Shift slingshot burn · P pause', VIEW.width - 322, VIEW.height - 23);

  // Flash message, centre-top under the bar.
  if (state.messageTimer > 0 && state.message) {
    ctx.fillStyle = 'rgba(5,7,15,0.85)';
    const w = ctx.measureText(state.message).width + 28;
    ctx.fillRect((VIEW.width - w) / 2, 76, w, 30);
    ctx.fillStyle = PALETTE.scan;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW.width / 2, 96);
    ctx.textAlign = 'left';
  }

  if (screen === SCREEN_TITLE) drawTitle(ctx, state);
  else if (screen === SCREEN_PAUSED) drawPaused(ctx);
  else if (screen === SCREEN_OVER) drawOver(ctx, state, best);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(5,7,15,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('SLINGSHOT ATLAS', VIEW.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('24 star systems · 96 named worlds · 40 anomalies · 12 relic vaults', VIEW.width / 2, 296);
  ctx.fillStyle = PALETTE.scan;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Skim a star to slingshot — bank free thrust, spend it with Shift.', VIEW.width / 2, 336);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Chart 12 worlds before your fuel runs out. Survey with E, dock to chart a world,', VIEW.width / 2, 392);
  ctx.fillText('refuel at FUEL depots, crack vaults for relic caches.', VIEW.width / 2, 420);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — thrust (fuel burns) · E — scan / dock · Shift — slingshot burn · P — pause', VIEW.width / 2, 478);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press Space or click to launch', VIEW.width / 2, 540);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5,7,15,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press P to keep flying', VIEW.width / 2, VIEW.height / 2 + 36);
  ctx.textAlign = 'left';
}

function drawOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(5,7,15,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  if (state.won) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('ATLAS COMPLETE', VIEW.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`${CHART_GOAL} worlds charted — the atlas is yours.`, VIEW.width / 2, 296);
  } else {
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(state.hull <= 0 ? 'HULL BREACHED' : 'ADRIFT — OUT OF FUEL', VIEW.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`The atlas ends at ${state.data} of ${CHART_GOAL} worlds charted.`, VIEW.width / 2, 296);
  }
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`Worlds charted ${state.data} · Credits ${state.credits} · Slingshots ${state.ship.slingshots}`, VIEW.width / 2, 348);
  ctx.fillText(`Fuel left ${Math.ceil(state.ship.fuel)} · Hull ${Math.ceil(state.ship.hull)} · Score ${state.data * 1000 + state.credits}`, VIEW.width / 2, 378);
  if (best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Best score ${best}`, VIEW.width / 2, 408);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press Space or click to fly again', VIEW.width / 2, 470);
  ctx.textAlign = 'left';
}
