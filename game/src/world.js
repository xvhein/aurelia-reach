// AURELIA REACH — the survey voyage: state, rules and the step function.
// The ship flies with inertia, scans planets to chart them, gathers Aether
// Crystals, minds fuel and hull, and wins by charting every planet of the
// Veyl Reach while carrying enough crystals home in spirit.
import { COUNTS, FUEL, HULL, PLANETS, SCAN_REWARD, SCAN_SECONDS, SHIP, STAR, STATION, WIN_CRYSTALS, WORLD, CRYSTAL_CREDIT } from './config.js';
import { mulberry32, range } from './rng.js';
import { sfx } from './audio.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_PAUSED = 'paused';
export const PHASE_OVER = 'over';
export const PHASE_WIN = 'win';

export function planetPos(planet, t) {
  const a = planet.a0 + planet.speed * t;
  return {
    x: STAR.x + Math.cos(a) * planet.orbit,
    y: STAR.y + Math.sin(a) * planet.orbit * 0.82,
  };
}

export function stationPos(t) {
  const a = STATION.a0 + STATION.speed * t;
  return { x: STAR.x + Math.cos(a) * STATION.orbit, y: STAR.y + Math.sin(a) * STATION.orbit * 0.82 };
}

export function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const crystals = [];
  for (let i = 0; i < COUNTS.crystals; i += 1) {
    const a = rng() * Math.PI * 2;
    const d = range(rng, 300, 2050);
    crystals.push({
      x: STAR.x + Math.cos(a) * d,
      y: STAR.y + Math.sin(a) * d * 0.82,
      taken: false, phase: rng() * Math.PI * 2, size: range(rng, 5, 8),
    });
  }
  const canisters = [];
  for (let i = 0; i < COUNTS.canisters; i += 1) {
    const a = rng() * Math.PI * 2;
    const d = range(rng, 420, 1900);
    canisters.push({
      x: STAR.x + Math.cos(a) * d,
      y: STAR.y + Math.sin(a) * d * 0.82,
      taken: false,
    });
  }
  const asteroids = [];
  for (let i = 0; i < COUNTS.asteroids; i += 1) {
    const a = rng() * Math.PI * 2;
    const d = range(rng, 1150, 1290);
    const x = STAR.x + Math.cos(a) * d;
    const y = STAR.y + Math.sin(a) * d * 0.82;
    const tangent = a + Math.PI / 2;
    const speed = range(rng, 12, 30) * (rng() < 0.5 ? 1 : -1);
    asteroids.push({
      x, y,
      vx: Math.cos(tangent) * speed, vy: Math.sin(tangent) * speed,
      r: range(rng, 9, 20), spin: range(rng, -1.2, 1.2), rot: rng() * Math.PI * 2,
    });
  }
  const stars = [];
  for (let i = 0; i < 380; i += 1) {
    stars.push({
      x: rng() * (WORLD.w + 800) - 400,
      y: rng() * (WORLD.h + 800) - 400,
      r: range(rng, 0.6, 2.1),
      tw: rng() * Math.PI * 2,
      warm: rng() < 0.25,
    });
  }
  const start = stationPos(0);
  return {
    seed,
    t: 0,
    phase: PHASE_TITLE,
    ship: { x: start.x + 70, y: start.y + 40, vx: 0, vy: 0, angle: -0.6, fuel: FUEL.max, hull: HULL.max },
    planets: PLANETS.map((p) => ({ ...p, charted: false })),
    crystals, canisters, asteroids, stars,
    credits: 0,
    log: [],
    scan: null, // { planet, progress }
    target: null, // planet chosen as the nav target
    shake: 0,
    invuln: 0,
    crystalMilestone: 0,
    warnedFuel: false,
    fuelEmpty: false,
    stats: { scanned: 0, collected: 0, hits: 0 },
  };
}

export function chartedCount(world) {
  return world.planets.filter((p) => p.charted).length;
}

export function crystalCount(world) {
  return world.crystals.filter((c) => c.taken).length;
}

export function log(world, text) {
  world.log.push({ t: fmtTime(world.t), text });
  if (world.log.length > 40) world.log.splice(0, world.log.length - 40);
}

function nearestPlanet(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of world.planets) {
    const pos = planetPos(p, world.t);
    const d = Math.hypot(pos.x - x, pos.y - y) - p.r;
    if (d < bestD) { bestD = d; best = { planet: p, pos, dist: d }; }
  }
  return best;
}

// One fixed step of the voyage. `input` carries the held keys; `audio` may be
// null (the shot stager runs headless). Returns nothing; the phase changes.
export function stepWorld(world, dt, input, audio) {
  world.t += dt;
  if (world.phase === PHASE_TITLE || world.phase === PHASE_OVER || world.phase === PHASE_WIN) return;
  if (world.phase === PHASE_PAUSED) return;
  const ship = world.ship;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 2.2);
  if (world.invuln > 0) world.invuln -= dt;

  // --- thrust: WASD / arrows push the ship; fuel burns while thrusting ---
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  const thrusting = (ax !== 0 || ay !== 0) && ship.fuel > 0;
  if (thrusting) {
    const len = Math.hypot(ax, ay);
    ship.vx += (ax / len) * SHIP.thrust * dt;
    ship.vy += (ay / len) * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL.drainPerSecond * dt);
    if (ship.fuel <= 0 && !world.fuelEmpty) {
      world.fuelEmpty = true;
      log(world, 'Fuel exhausted — emergency reserve trickling in.');
    }
  } else if (ship.fuel < FUEL.reserve) {
    // A slow emergency reserve keeps the ship from ever being stranded.
    ship.fuel = Math.min(FUEL.reserve, ship.fuel + FUEL.reservePerSecond * dt);
  }
  if (ship.fuel > 5) world.fuelEmpty = false;
  // Drag and speed cap, then integrate.
  const damp = Math.exp(-SHIP.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft world bounds.
  if (ship.x < 30) { ship.x = 30; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.w - 30) { ship.x = WORLD.w - 30; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 30) { ship.y = 30; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.h - 30) { ship.y = WORLD.h - 30; ship.vy = -Math.abs(ship.vy) * 0.5; }
  if (speed > 40) ship.angle = Math.atan2(ship.vy, ship.vx);

  // --- station: refuel and repair while docked close ---
  const st = stationPos(world.t);
  if (Math.hypot(st.x - ship.x, st.y - ship.y) < 120) {
    const before = ship.fuel;
    ship.fuel = Math.min(FUEL.max, ship.fuel + FUEL.stationPerSecond * dt);
    ship.hull = Math.min(HULL.max, ship.hull + HULL.stationPerSecond * dt);
    if (before < FUEL.max - 1 && ship.fuel >= FUEL.max - 1 && audio) sfx.fuel(audio);
  }

  // --- crystals: fly over them to gather Aether ---
  for (const c of world.crystals) {
    if (c.taken) continue;
    if (Math.hypot(c.x - ship.x, c.y - ship.y) < 30) {
      c.taken = true;
      world.credits += CRYSTAL_CREDIT;
      world.stats.collected += 1;
      if (audio) sfx.pickup(audio);
      const n = world.stats.collected;
      if (n === 10 || n === 20) {
        world.credits += 50;
        log(world, `${n} Aether Crystals banked — survey bonus +50 cr.`);
      }
    }
  }

  // --- fuel canisters ---
  for (const c of world.canisters) {
    if (c.taken) continue;
    if (Math.hypot(c.x - ship.x, c.y - ship.y) < 30) {
      c.taken = true;
      ship.fuel = Math.min(FUEL.max, ship.fuel + FUEL.canister);
      log(world, `Fuel canister recovered (+${FUEL.canister} fuel).`);
      if (audio) sfx.fuel(audio);
    }
  }

  // --- asteroids drift and hurt on impact ---
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    // Keep the belt in its ring: steer strays back toward the star.
    const d = Math.hypot(a.x - STAR.x, a.y - STAR.y);
    if (d < 1080 || d > 1360) {
      const back = Math.atan2(STAR.y - a.y, STAR.x - a.x);
      a.vx += Math.cos(back) * 14 * dt;
      a.vy += Math.sin(back) * 14 * dt;
    }
    if (world.invuln <= 0 && Math.hypot(a.x - ship.x, a.y - ship.y) < a.r + SHIP.radius) {
      const away = Math.atan2(ship.y - a.y, ship.x - a.x);
      ship.vx += Math.cos(away) * 260;
      ship.vy += Math.sin(away) * 260;
      ship.hull = Math.max(0, ship.hull - HULL.asteroidHit);
      world.stats.hits += 1;
      world.shake = 1;
      world.invuln = 0.9;
      log(world, `Hull struck by an asteroid — ${HULL.asteroidHit} integrity lost.`);
      if (audio) sfx.thud(audio);
      if (ship.hull <= 0) {
        world.phase = PHASE_OVER;
        log(world, 'The Aurelia broke apart. The survey is over.');
        if (audio) sfx.over(audio);
        return;
      }
    }
  }

  // --- scanning: hold E / Space near a planet to chart it ---
  const near = nearestPlanet(world, ship.x, ship.y, 110);
  if (near && !near.planet.charted && input.scan) {
    if (!world.scan || world.scan.planet !== near.planet) {
      world.scan = { planet: near.planet, progress: 0 };
    }
    world.scan.progress += dt / SCAN_SECONDS;
    if (Math.random() < dt * 6 && audio) sfx.scanTick(audio);
    if (world.scan.progress >= 1) {
      const p = near.planet;
      p.charted = true;
      world.stats.scanned += 1;
      world.credits += SCAN_REWARD;
      world.scan = null;
      log(world, `${p.name} charted — ${p.blurb} (+${SCAN_REWARD} cr)`);
      if (audio) sfx.charted(audio);
      if (world.target === p) world.target = null;
    }
  } else {
    world.scan = null;
  }

  // --- low-fuel warning, once per dip ---
  if (ship.fuel < 20 && !world.warnedFuel) {
    world.warnedFuel = true;
    log(world, 'Warning: fuel below 20 — find a canister or return to Port Aurelia.');
    if (audio) sfx.warn(audio);
  } else if (ship.fuel > 40) {
    world.warnedFuel = false;
  }

  // --- victory: every planet charted and enough crystals gathered ---
  if (chartedCount(world) === world.planets.length && crystalCount(world) >= WIN_CRYSTALS) {
    world.phase = PHASE_WIN;
    log(world, `SURVEY COMPLETE — all ${world.planets.length} worlds charted, ${crystalCount(world)} crystals aboard.`);
    if (audio) sfx.win(audio);
  }
}

export function startGame(world, audio) {
  world.phase = PHASE_PLAY;
  log(world, 'Survey launched from Port Aurelia. Chart all six worlds and gather 30 Aether Crystals.');
  log(world, 'Fly with WASD or arrows. Hold E near a planet to scan it.');
  if (audio) sfx.charted(audio);
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed);
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
}
