// The game's rules and state, with no drawing and no browser in it: the ship, the charted
// galaxy, scanning, docking, slingshots, asteroids, fuel, hull, the discovery log and the
// win/lose conditions. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react (and play sounds) without the world knowing about screens.

import { ASTEROIDS, CHART_GOAL, SCAN, SHIP, STEP, WORLD } from './config.js';
import { generateGalaxy } from './galaxy.js';
import { applyThrust, checkSlingshot, createShip, integrateShip, spendCharge } from './ship.js';

export const EVENT_SCAN = 1;
export const EVENT_DOCK = 2;
export const EVENT_SLINGSHOT = 4;
export const EVENT_HIT = 8;
export const EVENT_WIN = 16;
export const EVENT_OVER = 32;
export const EVENT_BANK = 64;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const galaxy = generateGalaxy(random);
  const home = galaxy.systems[10];
  const ship = createShip(home.x + home.radius + 260, home.y);
  const asteroids = [];
  for (let i = 0; i < ASTEROIDS; i += 1) {
    const system = galaxy.systems[Math.floor(random() * galaxy.systems.length)];
    const angle = random() * Math.PI * 2;
    const orbit = system.radius + 320 + random() * 180;
    asteroids.push({
      x: system.x + Math.cos(angle) * orbit,
      y: system.y + Math.sin(angle) * orbit,
      vx: (random() - 0.5) * 24, vy: (random() - 0.5) * 24,
      radius: 6 + random() * 11, spin: random() * Math.PI * 2,
    });
  }

  const state = {
    galaxy, ship, asteroids,
    fuel: SHIP.fuelMax, hull: SHIP.hullMax,
    data: 0, credits: 0, charted: 0,
    elapsed: 0, over: false, won: false,
    log: [],
    message: '',
    messageTimer: 0,
    best: 0,
  };

  function logLine(text) {
    // No timestamp prefix: the sol clock already sits in the top bar, and the panel is
    // narrow — every character here has to earn its place.
    state.log.unshift(text);
    if (state.log.length > 7) state.log.length = 7;
  }

  function flash(text) {
    state.message = text;
    state.messageTimer = 2.6;
  }

  function reset() {
    const fresh = generateGalaxy(random);
    // Regenerate from the same stream would drift the chart, so rebuild in place: keep
    // the fresh galaxy and re-seat the ship at its home system.
    state.galaxy.systems = fresh.systems;
    state.galaxy.planets = fresh.planets;
    state.galaxy.anomalies = fresh.anomalies;
    state.galaxy.vaults = fresh.vaults;
    state.galaxy.stations = fresh.stations;
    state.galaxy.backgroundStars = fresh.backgroundStars;
    state.galaxy.nebulae = fresh.nebulae;
    const homeSystem = state.galaxy.systems[10];
    ship.x = homeSystem.x + homeSystem.radius + 260;
    ship.y = homeSystem.y;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.fuel = SHIP.fuelMax;
    ship.hull = SHIP.hullMax;
    ship.charges = 1;
    ship.slingshots = 0;
    ship.invulnerable = 0;
    for (const asteroid of asteroids) {
      const system = state.galaxy.systems[Math.floor(random() * state.galaxy.systems.length)];
      const angle = random() * Math.PI * 2;
      const orbit = system.radius + 320 + random() * 180;
      asteroid.x = system.x + Math.cos(angle) * orbit;
      asteroid.y = system.y + Math.sin(angle) * orbit;
    }
    state.fuel = SHIP.fuelMax;
    state.hull = SHIP.hullMax;
    state.data = 0;
    state.credits = 0;
    state.charted = 0;
    state.elapsed = 0;
    state.over = false;
    state.won = false;
    state.log = [];
    state.message = '';
    state.messageTimer = 0;
    logLine('Atlas opened. Chart 12 worlds — skim a star to slingshot for free.');
  }

  /** Nearest uncharted world at any distance (the autopilot's and the HUD's target). */
  function nearestUncharted() {
    let bestTarget = null;
    let bestDist = Infinity;
    const targets = [...state.galaxy.planets, ...state.galaxy.anomalies, ...state.galaxy.vaults];
    for (const target of targets) {
      if (target.charted) continue;
      const d = distance(ship.x, ship.y, target.x, target.y);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = target;
      }
    }
    return bestTarget === null ? null : { body: bestTarget, dist: bestDist };
  }

  /** Nearest fuel station at any distance, for refuel runs. */
  function nearestStation() {
    let bestStation = null;
    let bestDist = Infinity;
    for (const station of state.galaxy.stations) {
      const d = distance(ship.x, ship.y, station.x, station.y);
      if (d < bestDist) {
        bestDist = d;
        bestStation = station;
      }
    }
    return bestStation === null ? null : { body: bestStation, dist: bestDist };
  }

  /** Nearest uncharted planet, anomaly or vault inside scan range, or null. */
  function nearestScannable() {
    let bestTarget = null;
    let bestDist = SCAN.range;
    const targets = [...state.galaxy.planets, ...state.galaxy.anomalies, ...state.galaxy.vaults];
    for (const target of targets) {
      if (target.charted) continue;
      const d = distance(ship.x, ship.y, target.x, target.y);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = target;
      }
    }
    return bestTarget;
  }

  /** Nearest dockable body (planet, vault or station) inside its dock range, or null.
   *  Returns the live object (never a copy), so docking can mark it visited. */
  function nearestDockable() {
    let bestTarget = null;
    let bestDist = SCAN.stationRange;
    let bestKind = '';
    for (const station of state.galaxy.stations) {
      const d = distance(ship.x, ship.y, station.x, station.y);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = station;
        bestKind = 'station';
      }
    }
    for (const planet of state.galaxy.planets) {
      const d = distance(ship.x, ship.y, planet.x, planet.y);
      if (d < SCAN.dockRange && d < bestDist) {
        bestDist = d;
        bestTarget = planet;
        bestKind = 'planet';
      }
    }
    for (const vault of state.galaxy.vaults) {
      const d = distance(ship.x, ship.y, vault.x, vault.y);
      if (d < SCAN.dockRange && d < bestDist) {
        bestDist = d;
        bestTarget = vault;
        bestKind = 'vault';
      }
    }
    return bestTarget === null ? null : { body: bestTarget, kind: bestKind };
  }

  /** Check the win after a chart: 12 worlds and the atlas is complete. */
  function checkWin() {
    if (state.charted >= CHART_GOAL) {
      state.won = true;
      state.over = true;
      logLine(`ATLAS COMPLETE — ${CHART_GOAL} worlds charted.`);
      return EVENT_WIN;
    }
    return 0;
  }

  /**
   * Scan (E): survey what is in range. Anomalies and vaults are charted by scan alone —
   * they are signals and caches, not worlds. A planet is only surveyed (+10 cr); to
   * chart a world you must fly to it and dock. Sitting still can never win the game.
   */
  function scan() {
    const target = nearestScannable();
    if (target === null) {
      flash('Scan found nothing in range — fly closer.');
      return 0;
    }
    if (target.kind) {
      // A planet: survey only.
      if (target.surveyed) {
        flash(`${target.name} already surveyed — dock to chart it.`);
        return EVENT_SCAN;
      }
      target.surveyed = true;
      state.credits += 10;
      logLine(`Surveyed ${target.name} — ${target.kind} (+10 cr)`);
      flash(`Surveyed ${target.name} — dock to chart it`);
      return EVENT_SCAN;
    }
    if (target.charted) {
      flash(`${target.name} already charted.`);
      return EVENT_SCAN;
    }
    target.charted = true;
    state.data += 1;
    state.charted += 1;
    const gain = target.name.startsWith('Vault') ? 100 : 25;
    state.credits += gain;
    logLine(`Charted ${target.name} (+${gain} cr)`);
    flash(`Charted ${target.name}`);
    return EVENT_SCAN | checkWin();
  }

  function dock() {
    const found = nearestDockable();
    if (found === null) return 0;
    const target = found.body;
    const kind = found.kind;
    if (kind === 'station') {
      ship.fuel = SHIP.fuelMax;
      state.fuel = SHIP.fuelMax;
      logLine(`Refuelled at ${target.name} — tanks full.`);
      flash('Refuelled — tanks full.');
      return EVENT_DOCK;
    }
    if (kind === 'vault') {
      if (target.opened) {
        flash(`${target.name} already opened.`);
        return EVENT_DOCK;
      }
      target.opened = true;
      let win = 0;
      if (!target.charted) {
        target.charted = true;
        state.data += 1;
        state.charted += 1;
        win = checkWin();
      }
      state.credits += 120;
      logLine(`Opened ${target.name} — relic +120 cr.`);
      flash(`${target.name} opened — +120 cr.`);
      return EVENT_DOCK | win;
    }
    if (!target.visited) {
      // Landing charts the world: this is the only way a planet counts.
      target.visited = true;
      target.charted = true;
      state.data += 1;
      state.charted += 1;
      state.credits += 20;
      logLine(`Landed on ${target.name} — +20 cr.`);
      flash(`Landed on ${target.name} — world charted`);
      return EVENT_DOCK | checkWin();
    }
    flash(`${target.name} already surveyed.`);
    return EVENT_DOCK;
  }

  /**
   * One fixed step. `thrust` is a normalised {x,y} vector, `wantScan`/`wantBank` are
   * one-shot presses. With `harmless` set (the title screen's backdrop) the ship drifts,
   * planets orbit and nothing scores or ends the game.
   */
  function step(dt, thrust, wantScan, wantBank, harmless) {
    let events = 0;
    state.elapsed += dt;
    const near = nearestUncharted();
    state.nearestHint = near === null
      ? 'Atlas complete — every world charted.'
      : `NEAREST: ${near.body.name} — ${Math.round(near.dist)} px`;
    if (state.messageTimer > 0) state.messageTimer = Math.max(0, state.messageTimer - dt);

    // Planets keep their slow orbits around their own star.
    for (const planet of state.galaxy.planets) {
      planet.angle += planet.orbitSpeed * dt;
      const system = state.galaxy.systems[planet.sys];
      planet.x = system.x + Math.cos(planet.angle) * planet.orbit;
      planet.y = system.y + Math.sin(planet.angle) * planet.orbit;
    }
    for (const asteroid of asteroids) {
      asteroid.x += asteroid.vx * dt;
      asteroid.y += asteroid.vy * dt;
      asteroid.spin += dt * 0.4;
      if (asteroid.x < 0 || asteroid.x > WORLD.width) asteroid.vx *= -1;
      if (asteroid.y < 0 || asteroid.y > WORLD.height) asteroid.vy *= -1;
    }

    if (harmless) {
      // Title backdrop: gentle drift, no fuel burn, no endings.
      applyThrust(ship, thrust.x * 0.3, thrust.y * 0.3, dt);
      integrateShip(ship, dt);
      ship.fuel = SHIP.fuelMax;
      return 0;
    }
    if (state.over) return 0;

    applyThrust(ship, thrust.x, thrust.y, dt);
    if (wantBank && spendCharge(ship)) events |= EVENT_BANK;
    integrateShip(ship, dt);
    state.fuel = ship.fuel;
    state.hull = ship.hull;

    const slung = checkSlingshot(ship, state.galaxy.systems, state.elapsed);
    if (slung !== null) {
      events |= EVENT_SLINGSHOT;
      state.hull = ship.hull;
      logLine(`Slingshot past ${slung.name} — charge banked.`);
      flash(`SLINGSHOT past ${slung.name} — +1 charge, no fuel burned`);
    }

    if (wantScan) events |= scan();
    // Docking rides on the same press: E both scans and docks when close.
    if (wantScan) events |= dock();
    if (state.over) return events;

    // Asteroid hits.
    if (ship.invulnerable === 0) {
      for (const asteroid of asteroids) {
        if (distance(ship.x, ship.y, asteroid.x, asteroid.y) < SHIP.radius + asteroid.radius) {
          ship.hull = Math.max(0, ship.hull - 6);
          state.hull = ship.hull;
          ship.invulnerable = 1;
          ship.vx = -ship.vx * 0.6;
          ship.vy = -ship.vy * 0.6;
          events |= EVENT_HIT;
          logLine('Hull struck by an asteroid — -6 hull.');
          break;
        }
      }
    }

    // Corona burn: lingering inside a star's edge hurts.
    for (const system of state.galaxy.systems) {
      if (distance(ship.x, ship.y, system.x, system.y) < system.radius + 8) {
        ship.hull = Math.max(0, ship.hull - 12 * dt);
        state.hull = ship.hull;
      }
    }

    if (ship.hull <= 0) {
      state.over = true;
      state.won = false;
      logLine('Hull breached — the atlas ends here.');
      return events | EVENT_OVER;
    }
    if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 6) {
      state.over = true;
      state.won = false;
      logLine('Out of fuel, adrift — the atlas ends here.');
      return events | EVENT_OVER;
    }
    return events;
  }

  reset();
  return {
    state, reset, step, scan, dock,
    nearestScannable, nearestDockable, nearestUncharted, nearestStation,
    /** Score for the end screen: data first, then credits. */
    score() {
      return state.data * 1000 + state.credits;
    },
  };
}
