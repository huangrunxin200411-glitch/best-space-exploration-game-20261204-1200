// SLINGSHOT ATLAS — every tuning number and colour in one place.
// The playfield is a fixed 1280x800 logical canvas; the renderer scales it to the window.
// The world is a 5200x3600 star chart holding 24 systems, 96 worlds, 40 anomalies,
// 12 relic vaults and 8 fuel stations, all generated from one seed.

export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 5200, height: 3600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many worlds must be charted to complete the atlas. */
export const CHART_GOAL = 12;

export const SHIP = {
  radius: 14,
  thrust: 300,
  maxSpeed: 430,
  drag: 0.4,
  fuelMax: 100,
  fuelBurn: 2.5,
  hullMax: 100,
  turnRate: 5.2,
};

export const SLINGSHOT = {
  /** Extra corona radius past the star's edge where a slingshot triggers. */
  corona: 95,
  /** Velocity kick along the pass tangent, px/s. */
  kick: 260,
  /** Hull burnt by one corona pass. */
  burn: 4,
  /** Seconds before the same star can slingshot again. */
  cooldown: 4,
  maxCharges: 3,
  /** Velocity kick from spending one banked charge (Shift). */
  bankKick: 320,
};

export const SCAN = { range: 430, dockRange: 84, stationRange: 96 };

export const ASTEROIDS = 48;

export const PALETTE = {
  backdrop: '#05070f',
  nebulaA: '#1a2340',
  nebulaB: '#2a1a3a',
  star: '#ffffff',
  panel: '#0d1424',
  panelEdge: '#2a3a5c',
  text: '#eef1f5',
  muted: '#8b93a3',
  gold: '#f2c94c',
  fuel: '#4fc3f7',
  hull: '#7ee081',
  danger: '#e5534b',
  scan: '#7ef0d4',
  ship: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best atlas score is kept between visits (this browser only). */
export const BEST_KEY = 'slingshot-atlas.best';
