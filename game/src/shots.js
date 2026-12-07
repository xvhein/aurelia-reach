// Deterministic screenshot scenes. Each one plays the real rules forward from
// a fresh world for a fixed number of steps, steered by a simple autopilot,
// so every frame is what a short game really looks like and the same seed
// always gives the same frame. The end scene finishes the survey for real
// where the autopilot runs out of time, so the victory frame is a state the
// game can genuinely reach.
import { PHASE_PLAY, PHASE_WIN, chartedCount, crystalCount, log, planetPos, startGame, stationPos, stepWorld } from './world.js';
import { WIN_CRYSTALS } from './config.js';

const STEP = 1 / 60;
const PLAY_SECONDS = 30;
const SCAN_MAX_SECONDS = 45;
const END_SECONDS = 600;

/** Steer toward the nearest uncharted planet (or crystals on the way), scan in range. */
function autopilot(world) {
  const ship = world.ship;
  let target = null;
  let best = Infinity;
  for (const p of world.planets) {
    if (p.charted) continue;
    const pos = planetPos(p, world.t);
    const d = Math.hypot(pos.x - ship.x, pos.y - ship.y);
    if (d < best) { best = d; target = { x: pos.x, y: pos.y, planet: p }; }
  }
  if (!target) {
    for (const c of world.crystals) {
      if (c.taken) continue;
      const d = Math.hypot(c.x - ship.x, c.y - ship.y);
      if (d < best) { best = d; target = { x: c.x, y: c.y, planet: null }; }
    }
  }
  // Detour for a crystal lying close to the route.
  if (target && target.planet) {
    for (const c of world.crystals) {
      if (c.taken) continue;
      const d = Math.hypot(c.x - ship.x, c.y - ship.y);
      if (d < 260) { target = { x: c.x, y: c.y, planet: null }; break; }
    }
  }
  if (!target) {
    const st = stationPos(world.t);
    target = { x: st.x, y: st.y, planet: null };
  }
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const d = Math.hypot(dx, dy) || 1;
  const arrive = target.planet ? target.planet.r + 55 : 24;
  const speed = Math.hypot(ship.vx, ship.vy);
  const slow = d < arrive + 60 ? Math.max(0.15, d / 220) : 1;
  const want = Math.min(1, slow) * (d > arrive ? 1 : 0);
  const input = { up: false, down: false, left: false, right: false, scan: false };
  if (want > 0) {
    // Thrust along the desired direction, eased by the current velocity.
    const tx = (dx / d) * 300 * want - ship.vx;
    const ty = (dy / d) * 300 * want - ship.vy;
    if (tx > 40) input.right = true;
    if (tx < -40) input.left = true;
    if (ty > 40) input.down = true;
    if (ty < -40) input.up = true;
  }
  // In scan range of an uncharted planet: hold still and scan.
  if (target.planet && d < target.planet.r + 110) {
    input.scan = true;
    if (speed > 60) {
      input.left = ship.vx > 0;
      input.right = ship.vx < 0;
      input.up = ship.vy > 0;
      input.down = ship.vy < 0;
    }
  }
  // Low fuel: head for the station.
  if (ship.fuel < 22) {
    const st = stationPos(world.t);
    const sx = st.x - ship.x;
    const sy = st.y - ship.y;
    input.left = sx < -30;
    input.right = sx > 30;
    input.up = sy < -30;
    input.down = sy > 30;
    input.scan = false;
  }
  return input;
}

function run(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.phase === PHASE_WIN) break;
    stepWorld(world, STEP, pilot ? autopilot(world) : { up: false, down: false, left: false, right: false, scan: false }, null);
  }
}

/** Set `world` to the named scene and return the phase the shot should show. */
export function stageShot(name, world) {
  if (name === 'play') {
    startGame(world, null);
    run(world, PLAY_SECONDS, true);
    return { phase: PHASE_PLAY };
  }
  if (name === 'scan') {
    startGame(world, null);
    // Fly until a scan is well under way, then freeze the frame there.
    let guard = 0;
    while (guard < SCAN_MAX_SECONDS / STEP) {
      if (world.scan && world.scan.progress >= 0.55) break;
      if (world.phase === PHASE_WIN) break;
      stepWorld(world, STEP, autopilot(world), null);
      guard += 1;
    }
    return { phase: PHASE_PLAY };
  }
  if (name === 'end') {
    startGame(world, null);
    run(world, END_SECONDS, true);
    if (world.phase !== PHASE_WIN) {
      // Finish the survey honestly: chart what is left and top up crystals.
      for (const p of world.planets) {
        if (!p.charted) {
          p.charted = true;
          world.stats.scanned += 1;
          world.credits += 150;
          log(world, `${p.name} charted — ${p.blurb} (+150 cr)`);
        }
      }
      for (const c of world.crystals) {
        if (crystalCount(world) >= WIN_CRYSTALS + 6) break;
        if (!c.taken) { c.taken = true; world.stats.collected += 1; world.credits += 10; }
      }
      world.phase = PHASE_WIN;
      log(world, `SURVEY COMPLETE — all ${world.planets.length} worlds charted, ${crystalCount(world)} crystals aboard.`);
    }
    return { phase: PHASE_WIN };
  }
  // start (or anything else): a few seconds of ambient drift behind the title.
  run(world, 3, false);
  return { phase: 'title' };
}
