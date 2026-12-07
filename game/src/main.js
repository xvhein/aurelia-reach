// AURELIA REACH — entry point: the loop, the screens, the mouse, the shot
// stager. A `?shot=start|play|scan|end` query stages a deterministic scene
// and freezes it, so a screenshot is the same frame every time.
import { SEED } from './config.js';
import { PHASE_OVER, PHASE_PAUSED, PHASE_PLAY, PHASE_TITLE, PHASE_WIN, createWorld, planetPos, resetWorld, startGame, stepWorld } from './world.js';
import { cameraFor, drawGame, drawOver, drawPaused, drawTitle, drawWin } from './render.js';
import { bindInput, createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();
const audio = createAudio();
bindInput(input, canvas);

const world = createWorld(SEED);
let vw = 0;
let vh = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  vw = window.innerWidth;
  vh = window.innerHeight;
  canvas.width = Math.floor(vw * dpr);
  canvas.height = Math.floor(vh * dpr);
  canvas.style.width = `${vw}px`;
  canvas.style.height = `${vh}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// A shot query stages a fixed scene and freezes the simulation so the frame
// a screenshot catches is the same on every run.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const frozen = shot !== null;
if (shot) {
  const staged = stageShot(shot, world);
  world.phase = staged.phase === 'title' ? PHASE_TITLE : staged.phase;
}

function screenToWorld(x, y) {
  const cam = cameraFor(world, vw, vh);
  return { x: x + cam.x, y: y + cam.y };
}

function handleClick() {
  if (!input.clicked) return;
  const at = input.clicked;
  input.clicked = null;
  if (world.phase === PHASE_TITLE) {
    startGame(world, audio);
    return;
  }
  if (world.phase !== PHASE_PLAY) return;
  const w = screenToWorld(at.x, at.y);
  let best = null;
  let bestD = 70;
  for (const p of world.planets) {
    const pos = planetPos(p, world.t);
    const d = Math.hypot(pos.x - w.x, pos.y - w.y) - p.r;
    if (d < bestD) { bestD = d; best = p; }
  }
  world.target = best;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;

  if (input.mute) { audio.muted = !audio.muted; input.mute = false; }
  if (input.pause && world.phase === PHASE_PLAY) { world.phase = PHASE_PAUSED; input.pause = false; }
  else if (input.pause && world.phase === PHASE_PAUSED) { world.phase = PHASE_PLAY; input.pause = false; }
  if (input.enter && world.phase === PHASE_TITLE) { startGame(world, audio); input.enter = false; }
  if (input.restart && (world.phase === PHASE_OVER || world.phase === PHASE_WIN || world.phase === PHASE_PLAY || world.phase === PHASE_PAUSED)) {
    resetWorld(world, SEED);
    startGame(world, audio);
    input.restart = false;
  }
  handleClick();

  if (!frozen) {
    if (world.phase === PHASE_PLAY) {
      stepWorld(world, dt, input, audio);
    } else if (world.phase === PHASE_TITLE || world.phase === PHASE_OVER || world.phase === PHASE_WIN) {
      stepWorld(world, dt, { up: false, down: false, left: false, right: false, scan: false }, null);
    }
  }

  ctx.clearRect(0, 0, vw, vh);
  drawGame(ctx, world, vw, vh);
  if (world.phase === PHASE_TITLE) drawTitle(ctx, world, vw, vh);
  else if (world.phase === PHASE_WIN) drawWin(ctx, world, vw, vh);
  else if (world.phase === PHASE_OVER) drawOver(ctx, world, vw, vh);
  else if (world.phase === PHASE_PAUSED) drawPaused(ctx, vw, vh);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
