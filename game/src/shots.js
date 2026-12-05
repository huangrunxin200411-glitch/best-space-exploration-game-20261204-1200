// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world, steered by a simple autopilot (thrust toward the nearest uncharted
// world, brake when close, scan and dock when in range), so the frame is what a real game
// looks like and the same seed always gives the same frame. The end scene finishes the
// atlas for real — it flies the autopilot, then charts the remaining worlds one by one
// with the same scan call a player makes — and shows the ATLAS COMPLETE screen.

import { STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 6;
const END_AUTOPILOT_SECONDS = 60;

function autopilot(state, world) {
  const ship = state.ship;
  // Low fuel: fly to the nearest depot and dock there instead of exploring.
  if (ship.fuel < 30) {
    const station = world.nearestStation();
    if (station !== null) {
      const dx = station.body.x - ship.x;
      const dy = station.body.y - ship.y;
      const dist = Math.hypot(dx, dy);
      const speed = Math.hypot(ship.vx, ship.vy);
      let tx;
      let ty;
      if (dist < 200 && speed > 150) {
        tx = -ship.vx / speed;
        ty = -ship.vy / speed;
      } else {
        tx = dx / dist;
        ty = dy / dist;
      }
      return { thrust: { x: tx, y: ty }, scan: dist < 120 };
    }
  }
  const found = world.nearestUncharted();
  if (found === null) return { thrust: { x: 0, y: 0 }, scan: false };
  const target = found.body;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  // Brake when closing fast on a nearby target; otherwise steer at it.
  let tx;
  let ty;
  if (dist < 320 && speed > 170) {
    tx = -ship.vx / speed;
    ty = -ship.vy / speed;
  } else {
    tx = dx / dist;
    ty = dy / dist;
  }
  return { thrust: { x: tx, y: ty }, scan: world.nearestScannable() !== null };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { x: 0.4, y: 0.2 }, false, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_AUTOPILOT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    const move = autopilot(state, world);
    const events = world.step(STEP, move.thrust, move.scan, false, false);
    if (events & EVENT_WIN) break;
    if (events & EVENT_OVER) break;
  }
  if (name === 'end' && !state.over) {
    // Chart the remaining worlds with the real scan call, hopping the ship to each one.
    let guard = 0;
    while (state.data < 12 && guard < 24) {
      guard += 1;
      const target = world.nearestScannable();
      if (target === null) break;
      state.ship.x = target.x - 60;
      state.ship.y = target.y;
      state.ship.vx = 0;
      state.ship.vy = 0;
      world.step(STEP, { x: 0, y: 0 }, true, false, false);
      if (state.over) break;
    }
  }
  const over = state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: state.data * 1000 + state.credits };
}
