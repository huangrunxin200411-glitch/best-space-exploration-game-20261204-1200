// The world renderer: the star chart itself — nebulae, background stars, the 24 systems
// with their corona rings, orbiting planets, anomalies, vaults, stations, asteroids and
// the ship with its thrust flame. It paints what the camera sees; the HUD, log, minimap
// and screens live in hud.js. No game rule lives here.

import { PALETTE, SCAN, SLINGSHOT, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function cameraFor(state) {
  const ship = state.ship;
  const x = Math.min(Math.max(ship.x - VIEW.width / 2, 0), WORLD.width - VIEW.width);
  const y = Math.min(Math.max(ship.y - VIEW.height / 2, 0), WORLD.height - VIEW.height);
  return { x, y };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground(state, cam, now) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const nebula of state.galaxy.nebulae) {
      const nx = nebula.x - cam.x;
      const ny = nebula.y - cam.y;
      if (nx < -nebula.r || nx > VIEW.width + nebula.r || ny < -nebula.r || ny > VIEW.height + nebula.r) continue;
      const grad = ctx.createRadialGradient(nx, ny, 0, nx, ny, nebula.r);
      grad.addColorStop(0, nebula.hue);
      grad.addColorStop(1, 'rgba(5,7,15,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(nx, ny, nebula.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.star;
    for (const star of state.galaxy.backgroundStars) {
      const sx = star.x - cam.x;
      const sy = star.y - cam.y;
      if (sx < 0 || sx > VIEW.width || sy < 0 || sy > VIEW.height) continue;
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(now * 2 + star.tw);
      ctx.fillRect(sx, sy, star.r, star.r);
    }
    ctx.globalAlpha = 1;
  }

  function drawSystems(state, cam) {
    for (const system of state.galaxy.systems) {
      const sx = system.x - cam.x;
      const sy = system.y - cam.y;
      if (sx < -320 || sx > VIEW.width + 320 || sy < -320 || sy > VIEW.height + 320) continue;
      // Corona ring: the slingshot zone, dashed so the eye reads it as a lane.
      ctx.strokeStyle = system.star.glow;
      ctx.globalAlpha = 0.5;
      ctx.setLineDash([10, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, system.radius + SLINGSHOT.corona, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, system.radius * 2.6);
      glow.addColorStop(0, system.star.glow);
      glow.addColorStop(0.35, system.star.color);
      glow.addColorStop(1, 'rgba(5,7,15,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, system.radius * 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = system.star.color;
      ctx.beginPath();
      ctx.arc(sx, sy, system.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(system.name, sx, sy - system.radius - SLINGSHOT.corona - 8);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(system.star.kind, sx, sy - system.radius - SLINGSHOT.corona + 8);
    }
  }

  function drawPlanets(state, cam) {
    for (const planet of state.galaxy.planets) {
      const px = planet.x - cam.x;
      const py = planet.y - cam.y;
      if (px < -60 || px > VIEW.width + 60 || py < -60 || py > VIEW.height + 60) continue;
      const system = state.galaxy.systems[planet.sys];
      ctx.strokeStyle = 'rgba(139,147,163,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(system.x - cam.x, system.y - cam.y, planet.orbit, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = planet.dark;
      ctx.beginPath();
      ctx.arc(px, py, planet.radius + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = planet.color;
      ctx.beginPath();
      ctx.arc(px, py, planet.radius, 0, Math.PI * 2);
      ctx.fill();
      if (planet.kind === 'Gas giant') {
        ctx.strokeStyle = planet.dark;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(px, py, planet.radius + 7, (planet.radius + 7) * 0.32, -0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (planet.charted) {
        ctx.strokeStyle = PALETTE.scan;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, planet.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      const near = Math.hypot(planet.x - state.ship.x, planet.y - state.ship.y) < 620;
      if (near) {
        ctx.fillStyle = planet.charted ? PALETTE.scan : PALETTE.text;
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(planet.charted ? `✓ ${planet.name}` : planet.name, px, py - planet.radius - 10);
        ctx.font = '11px system-ui, sans-serif';
        ctx.fillStyle = PALETTE.muted;
        ctx.fillText(planet.charted ? 'charted' : `${planet.kind} — E surveys, dock charts`, px, py - planet.radius + 4);
      }
    }
  }

  function drawMarkers(state, cam) {
    for (const anomaly of state.galaxy.anomalies) {
      const ax = anomaly.x - cam.x;
      const ay = anomaly.y - cam.y;
      if (ax < -40 || ax > VIEW.width + 40 || ay < -40 || ay > VIEW.height + 40) continue;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = anomaly.charted ? PALETTE.scan : '#c9a86a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-8, -8, 16, 16);
      ctx.restore();
      if (Math.hypot(anomaly.x - state.ship.x, anomaly.y - state.ship.y) < 420) {
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(anomaly.charted ? `✓ ${anomaly.name}` : anomaly.name, ax, ay - 18);
      }
    }
    for (const vault of state.galaxy.vaults) {
      const vx = vault.x - cam.x;
      const vy = vault.y - cam.y;
      if (vx < -40 || vx > VIEW.width + 40 || vy < -40 || vy > VIEW.height + 40) continue;
      ctx.fillStyle = vault.opened ? PALETTE.scan : PALETTE.gold;
      ctx.beginPath();
      ctx.arc(vx, vy, vault.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#05070f';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('◆', vx, vy + 4);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(vault.opened ? 'vault opened' : vault.name, vx, vy - vault.radius - 8);
    }
    for (const station of state.galaxy.stations) {
      const sx = station.x - cam.x;
      const sy = station.y - cam.y;
      if (sx < -50 || sx > VIEW.width + 50 || sy < -50 || sy > VIEW.height + 50) continue;
      ctx.fillStyle = '#0d1424';
      ctx.strokeStyle = PALETTE.fuel;
      ctx.lineWidth = 2;
      ctx.fillRect(sx - 18, sy - 18, 36, 36);
      ctx.strokeRect(sx - 18, sy - 18, 36, 36);
      ctx.fillStyle = PALETTE.fuel;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FUEL', sx, sy + 4);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(station.name, sx, sy + 32);
    }
    for (const rock of state.asteroids) {
      const rx = rock.x - cam.x;
      const ry = rock.y - cam.y;
      if (rx < -30 || rx > VIEW.width + 30 || ry < -30 || ry > VIEW.height + 30) continue;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(rock.spin);
      ctx.fillStyle = '#6d655c';
      ctx.beginPath();
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        const r = rock.radius * (0.75 + ((i * 37) % 10) / 28);
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawShip(state, cam) {
    const ship = state.ship;
    const sx = ship.x - cam.x;
    const sy = ship.y - cam.y;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ship.angle + Math.PI / 2);
    if (ship.thrusting) {
      ctx.fillStyle = '#ff9d2e';
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.lineTo(0, 26 + Math.random() * 10);
      ctx.lineTo(6, 12);
      ctx.closePath();
      ctx.fill();
    }
    if (ship.slingshotFlash > 0 || ship.bankFlash > 0) {
      ctx.strokeStyle = ship.slingshotFlash > 0 ? PALETTE.scan : PALETTE.gold;
      ctx.globalAlpha = Math.max(ship.slingshotFlash, ship.bankFlash);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = ship.invulnerable > 0 && Math.floor(ship.invulnerable * 12) % 2 === 0 ? '#8b93a3' : PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(12, 12);
    ctx.lineTo(0, 6);
    ctx.lineTo(-12, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#05070f';
    ctx.beginPath();
    ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Scan ring while a scan is in reach.
    ctx.strokeStyle = 'rgba(126,240,212,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(sx, sy, SCAN.range, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawWorld(state, now) {
    const cam = cameraFor(state);
    drawBackground(state, cam, now);
    drawSystems(state, cam);
    drawPlanets(state, cam);
    drawMarkers(state, cam);
    drawShip(state, cam);
    return cam;
  }

  return { drawWorld, cameraFor };
}
