// The ship: Newtonian thrust and drift, and the signature move — the gravity slingshot.
// Skim a star's corona and the star throws you onward: a velocity kick along your pass,
// one banked charge, and a little hull burnt for the privilege. A banked charge (Shift)
// spends later for a free burn that costs no fuel. Fuel is the game's clock: thrust burns
// it, slingshots do not.

import { SHIP, SLINGSHOT, WORLD } from './config.js';

export function createShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: SHIP.fuelMax, hull: SHIP.hullMax,
    charges: 1, slingshots: 0, invulnerable: 0,
    thrusting: false, slingshotFlash: 0, bankFlash: 0,
  };
}

/** Steer toward a thrust direction (ax, ay), already normalised, for one step. */
export function applyThrust(ship, ax, ay, dt) {
  if (ship.fuel <= 0) {
    ship.thrusting = false;
    return;
  }
  const mag = Math.hypot(ax, ay);
  if (mag < 0.05) {
    ship.thrusting = false;
    return;
  }
  ship.thrusting = true;
  ship.angle = Math.atan2(ay, ax);
  ship.vx += (ax / mag) * SHIP.thrust * dt;
  ship.vy += (ay / mag) * SHIP.thrust * dt;
  ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
}

/** Spend one banked slingshot charge for a free burn along the nose. */
export function spendCharge(ship) {
  if (ship.charges <= 0) return false;
  ship.charges -= 1;
  ship.vx += Math.cos(ship.angle) * SLINGSHOT.bankKick;
  ship.vy += Math.sin(ship.angle) * SLINGSHOT.bankKick;
  ship.bankFlash = 1;
  return true;
}

/**
 * Check every star for a corona pass. Returns the star slingshotted, or null.
 * The kick runs along the pass tangent (perpendicular to the star), the ship banks one
 * charge, and the corona burns a little hull.
 */
export function checkSlingshot(ship, systems, now) {
  for (const system of systems) {
    if (now < system.slingshotReady) continue;
    const dx = ship.x - system.x;
    const dy = ship.y - system.y;
    const dist = Math.hypot(dx, dy);
    const corona = system.radius + SLINGSHOT.corona;
    if (dist > corona || dist < system.radius + 6) continue;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed < 60) continue;
    // Tangent of the pass: perpendicular to the radius, in the direction of travel.
    let tx = -dy / dist;
    let ty = dx / dist;
    if (tx * ship.vx + ty * ship.vy < 0) {
      tx = -tx;
      ty = -ty;
    }
    ship.vx += tx * SLINGSHOT.kick;
    ship.vy += ty * SLINGSHOT.kick;
    ship.charges = Math.min(SLINGSHOT.maxCharges, ship.charges + 1);
    ship.slingshots += 1;
    ship.hull = Math.max(0, ship.hull - SLINGSHOT.burn);
    ship.slingshotFlash = 1;
    system.slingshotReady = now + SLINGSHOT.cooldown;
    return system;
  }
  return null;
}

/** Drift, drag and world bounds for one step. */
export function integrateShip(ship, dt) {
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 20) { ship.x = WORLD.width - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 20) { ship.y = WORLD.height - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }
  if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);
  if (ship.slingshotFlash > 0) ship.slingshotFlash = Math.max(0, ship.slingshotFlash - dt * 1.5);
  if (ship.bankFlash > 0) ship.bankFlash = Math.max(0, ship.bankFlash - dt * 1.5);
}
