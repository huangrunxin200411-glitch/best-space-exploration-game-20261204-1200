// The chart generator: from one seed it builds the whole atlas — 24 star systems on a
// 6x4 grid, 4 named worlds per system (96 worlds), 40 anomalies, 12 relic vaults and
// 8 fuel stations — plus the background stars and nebulae the renderer paints. Nothing
// here is hand-placed: every name, orbit and hazard comes out of the seeded generator,
// so the same seed always charts the same galaxy.

import { WORLD } from './config.js';
import { pick } from './random.js';

export const SYSTEM_NAMES = [
  'AERIS', 'BOREAL', 'CYGNUS', 'DRAKO', 'ELARA', 'FENRIS',
  'HALCYON', 'IO', 'JUNO', 'KESTREL', 'LYRA', 'MIRA',
  'NEREID', 'ORION', 'PELAGIC', 'QUASAR', 'RHEA', 'SOLENNE',
  'TALOS', 'UMBRA', 'VEGA', 'WRAITH', 'XANTHE', 'ZEPHYR',
];

const ROMAN = ['I', 'II', 'III', 'IV'];

const BIOMES = [
  { kind: 'Ocean world', color: '#3f8fd2', dark: '#1d4e79' },
  { kind: 'Desert world', color: '#d9a05b', dark: '#7a5228' },
  { kind: 'Ice world', color: '#bfe3f0', dark: '#5d8296' },
  { kind: 'Jungle world', color: '#5da85d', dark: '#2c5a2c' },
  { kind: 'Volcanic world', color: '#e2603f', dark: '#7a2413' },
  { kind: 'Gas giant', color: '#c9a86a', dark: '#6d5a33' },
  { kind: 'Rocky world', color: '#9a8f85', dark: '#4d453f' },
  { kind: 'Crystal world', color: '#b48ce8', dark: '#5b3f8c' },
];

const STAR_TYPES = [
  { kind: 'blue-white star', color: '#cfe4ff', glow: '#7fb2ff' },
  { kind: 'yellow star', color: '#ffe9a8', glow: '#ffc94d' },
  { kind: 'orange giant', color: '#ffb27a', glow: '#ff7a2e' },
  { kind: 'red dwarf', color: '#ff9d8a', glow: '#e5534b' },
];

const ANOMALY_KINDS = [
  'Derelict ark', 'Signal choir', 'Comet nursery', 'Gravity well',
  'Ancient beacon', 'Ion storm', 'Frozen fleet', 'Whisper relay',
];

const VAULT_NAMES = [
  'Vault of Tides', 'Vault of Embers', 'Vault of Silence', 'Vault of Glass',
  'Vault of Thorns', 'Vault of Echoes', 'Vault of Dust', 'Vault of Light',
  'Vault of Roots', 'Vault of Frost', 'Vault of Sparks', 'Vault of Kings',
];

export function generateGalaxy(random) {
  const systems = [];
  const planets = [];
  const anomalies = [];
  const vaults = [];
  const stations = [];
  const backgroundStars = [];
  const nebulae = [];

  for (let i = 0; i < 260; i += 1) {
    backgroundStars.push({
      x: random() * WORLD.width, y: random() * WORLD.height,
      r: 0.6 + random() * 1.8, tw: random() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 14; i += 1) {
    nebulae.push({
      x: random() * WORLD.width, y: random() * WORLD.height,
      r: 260 + random() * 420, hue: pick(random, ['#1a2340', '#2a1a3a', '#14283a', '#2a1f2e']),
    });
  }

  // 24 systems on a 6x4 grid, jittered so no two charts look gridded.
  const cols = 6;
  const rows = 4;
  const cellW = WORLD.width / cols;
  const cellH = WORLD.height / rows;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const index = row * cols + col;
      const star = pick(random, STAR_TYPES);
      const system = {
        id: index,
        name: SYSTEM_NAMES[index],
        x: col * cellW + cellW / 2 + (random() - 0.5) * cellW * 0.55,
        y: row * cellH + cellH / 2 + (random() - 0.5) * cellH * 0.55,
        radius: 26 + random() * 20,
        star,
        slingshotReady: 0,
      };
      systems.push(system);
      for (let p = 0; p < 4; p += 1) {
        const biome = pick(random, BIOMES);
        const orbit = system.radius + 95 + p * 62 + random() * 30;
        const angle = random() * Math.PI * 2;
        planets.push({
          id: index * 4 + p,
          sys: index,
          system: system.name,
          name: `${system.name} ${ROMAN[p]}`,
          kind: biome.kind,
          color: biome.color,
          dark: biome.dark,
          x: system.x + Math.cos(angle) * orbit,
          y: system.y + Math.sin(angle) * orbit,
          orbit,
          angle,
          orbitSpeed: (0.05 + random() * 0.06) * (random() < 0.5 ? 1 : -1),
          radius: biome.kind === 'Gas giant' ? 20 + random() * 6 : 9 + random() * 9,
          charted: false,
          visited: false,
        });
      }
    }
  }

  for (let i = 0; i < 40; i += 1) {
    anomalies.push({
      id: i,
      name: pick(random, ANOMALY_KINDS),
      x: 120 + random() * (WORLD.width - 240),
      y: 120 + random() * (WORLD.height - 240),
      radius: 12 + random() * 8,
      charted: false,
    });
  }

  for (let i = 0; i < 12; i += 1) {
    const system = systems[Math.floor(random() * systems.length)];
    const angle = random() * Math.PI * 2;
    const orbit = system.radius + 300 + random() * 160;
    vaults.push({
      id: i,
      name: VAULT_NAMES[i],
      x: system.x + Math.cos(angle) * orbit,
      y: system.y + Math.sin(angle) * orbit,
      radius: 16,
      charted: false,
    });
  }

  const stationSystems = [1, 5, 9, 13, 16, 19, 22, 10];
  for (let i = 0; i < 8; i += 1) {
    const system = systems[stationSystems[i]];
    const angle = random() * Math.PI * 2;
    stations.push({
      id: i,
      name: `${system.name} Depot`,
      x: system.x + Math.cos(angle) * (system.radius + 210),
      y: system.y + Math.sin(angle) * (system.radius + 210),
      radius: 20,
    });
  }

  return { systems, planets, anomalies, vaults, stations, backgroundStars, nebulae };
}
