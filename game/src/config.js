// AURELIA REACH — tuning and content for the survey voyage.
// Every name, colour and number below is original to this game.
export const VIEW = { w: 1280, h: 720 };
export const WORLD = { w: 4200, h: 3000 };
export const SEED = 1337;

export const WIN_CRYSTALS = 30;
export const SCAN_SECONDS = 1.6;
export const SCAN_REWARD = 150;
export const CRYSTAL_CREDIT = 10;

export const SHIP = {
  thrust: 520, // world units per second squared
  drag: 0.55, // velocity damping per second
  maxSpeed: 360,
  radius: 13,
};

export const STAR = { x: 2100, y: 1500, r: 92, name: 'SOLMARR' };

// Planets orbit Solmarr on slightly elliptical paths. `speed` is radians per
// game-second; `a0` is the starting angle. Ring worlds draw a tilted band.
export const PLANETS = [
  { id: 'thalassa', name: 'THALASSA', color: '#4aa8ff', dark: '#1d5fa8', glow: '#9fd0ff', r: 46, orbit: 520, speed: 0.021, a0: 0.6, blurb: 'Ocean world — bioluminescent tides under a thin sky.' },
  { id: 'kestrel', name: 'KESTREL', color: '#e0703a', dark: '#8a3a18', glow: '#ffb08a', r: 38, orbit: 780, speed: 0.016, a0: 2.4, blurb: 'Rust desert — dune seas and ancient dry riverbeds.' },
  { id: 'myrrh', name: 'MYRRH', color: '#b678e8', dark: '#5f2f8a', glow: '#d9b3ff', r: 64, orbit: 1050, speed: 0.012, a0: 4.1, ring: true, blurb: 'Ringed giant — storm bands and drifting spore clouds.' },
  { id: 'fenris', name: 'FENRIS', color: '#cfe8ff', dark: '#6f9ec4', glow: '#ffffff', r: 42, orbit: 1330, speed: 0.009, a0: 1.2, blurb: 'Ice world — glacier plains and cryo-geysers.' },
  { id: 'ember', name: 'EMBER', color: '#ff8c2e', dark: '#a34a00', glow: '#ffc27a', r: 36, orbit: 1600, speed: 0.0075, a0: 5.3, blurb: 'Volcanic world — lava rivers and obsidian fields.' },
  { id: 'verdant', name: 'VERDANT', color: '#58d68a', dark: '#1f7a44', glow: '#b5f5cd', r: 52, orbit: 1880, speed: 0.006, a0: 3.0, blurb: 'Jungle world — canopy oceans and spore forests.' },
];

// Port Aurelia, the survey station, circles Solmarr on a close orbit.
export const STATION = { orbit: 340, speed: 0.03, a0: 5.8, r: 20, name: 'PORT AURELIA' };

export const COUNTS = { crystals: 44, canisters: 10, asteroids: 26 };
export const FUEL = { max: 100, drainPerSecond: 7, canister: 35, stationPerSecond: 25, reserve: 12, reservePerSecond: 2 };
export const HULL = { max: 100, asteroidHit: 8, stationPerSecond: 20 };
