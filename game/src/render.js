// AURELIA REACH — every pixel the game draws, on one canvas: the starfield,
// the Veyl Reach, the ship, the HUD with its gauges, chart, discovery log
// and minimap, and the title / victory / lost / paused overlays.
import { FUEL, HULL, STAR, STATION, VIEW, WIN_CRYSTALS, WORLD } from './config.js';
import { chartedCount, crystalCount, fmtTime, planetPos, stationPos } from './world.js';

const PANEL_W = 264;
const INK = '#dfe9ff';
const DIM = '#8fa3c8';
const CYAN = '#7fd4ff';
const AMBER = '#ffc46b';
const GREEN = '#6fe3a5';

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function bar(ctx, x, y, w, h, frac, fill, label, value) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = INK;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + h + 10);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w, y + h + 10);
}

// --- background: a pre-rendered nebula, drawn once, reused every frame ---
let nebula = null;
function getNebula() {
  if (nebula) return nebula;
  nebula = document.createElement('canvas');
  nebula.width = 1400;
  nebula.height = 1000;
  const c = nebula.getContext('2d');
  const blobs = [
    [300, 250, 420, 'rgba(88,60,180,0.20)'],
    [1050, 180, 360, 'rgba(20,110,160,0.18)'],
    [1150, 800, 460, 'rgba(160,50,90,0.14)'],
    [420, 820, 380, 'rgba(30,140,110,0.12)'],
    [760, 480, 520, 'rgba(70,90,200,0.10)'],
  ];
  for (const [x, y, r, col] of blobs) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return nebula;
}

export function cameraFor(world, vw, vh) {
  const playW = vw - PANEL_W;
  const cx = Math.max(0, Math.min(WORLD.w - playW, world.ship.x - playW / 2));
  const cy = Math.max(0, Math.min(WORLD.h - vh, world.ship.y - vh / 2));
  return { x: cx, y: cy, w: playW };
}

export function drawGame(ctx, world, vw, vh) {
  const cam = cameraFor(world, vw, vh);
  const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 10 : 0;
  const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 10 : 0;
  const ox = -cam.x + shakeX;
  const oy = -cam.y + shakeY;

  // Deep space.
  const bg = ctx.createLinearGradient(0, 0, 0, vh);
  bg.addColorStop(0, '#070d24');
  bg.addColorStop(0.55, '#050914');
  bg.addColorStop(1, '#0a0f28');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, vw, vh);

  // Nebula, drifting slowly against the camera.
  ctx.drawImage(getNebula(), -cam.x * 0.25 - 60, -cam.y * 0.25 - 60);

  // Stars.
  for (const s of world.stars) {
    const sx = s.x + ox;
    const sy = s.y + oy;
    if (sx < -4 || sx > vw + 4 || sy < -4 || sy > vh + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(world.t * 1.4 + s.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.warm ? '#ffe9c4' : '#cfe0ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Solmarr, the system's star.
  const starGlow = ctx.createRadialGradient(STAR.x + ox, STAR.y + oy, 0, STAR.x + ox, STAR.y + oy, STAR.r * 3.2);
  starGlow.addColorStop(0, 'rgba(255,214,120,0.55)');
  starGlow.addColorStop(0.4, 'rgba(255,150,60,0.16)');
  starGlow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = starGlow;
  ctx.fillRect(STAR.x + ox - STAR.r * 3.2, STAR.y + oy - STAR.r * 3.2, STAR.r * 6.4, STAR.r * 6.4);
  const sg = ctx.createRadialGradient(STAR.x + ox - 18, STAR.y + oy - 18, 8, STAR.x + ox, STAR.y + oy, STAR.r);
  sg.addColorStop(0, '#fff6d8');
  sg.addColorStop(0.55, '#ffd76a');
  sg.addColorStop(1, '#ff9a2e');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(STAR.x + ox, STAR.y + oy, STAR.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff2c0';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SOLMARR', STAR.x + ox, STAR.y + oy + STAR.r + 18);

  drawPlanets(ctx, world, ox, oy);
  drawStation(ctx, world, ox, oy);
  drawCrystals(ctx, world, ox, oy);
  drawCanisters(ctx, world, ox, oy);
  drawAsteroids(ctx, world, ox, oy);
  drawNavLine(ctx, world, ox, oy);
  drawShip(ctx, world, ox, oy);
  drawHUD(ctx, world, vw, vh, cam);
}

function drawPlanets(ctx, world, ox, oy) {
  for (const p of world.planets) {
    const pos = planetPos(p, world.t);
    const x = pos.x + ox;
    const y = pos.y + oy;
    // Orbit path.
    ctx.strokeStyle = 'rgba(160,190,255,0.10)';
    ctx.beginPath();
    ctx.ellipse(STAR.x + ox, STAR.y + oy, p.orbit, p.orbit * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Atmosphere glow.
    const glow = ctx.createRadialGradient(x, y, p.r * 0.6, x, y, p.r * 1.9);
    glow.addColorStop(0, p.color + '44');
    glow.addColorStop(1, p.color + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, p.r * 1.9, 0, Math.PI * 2);
    ctx.fill();
    // Ring for the ringed giant.
    if (p.ring) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.42);
      ctx.strokeStyle = 'rgba(220,190,255,0.55)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.75, p.r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(220,190,255,0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 2.0, p.r * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Sphere, lit from the star.
    const lx = STAR.x - pos.x;
    const ly = STAR.y - pos.y;
    const ll = Math.hypot(lx, ly) || 1;
    const g = ctx.createRadialGradient(x + (lx / ll) * p.r * 0.35, y + (ly / ll) * p.r * 0.35, p.r * 0.1, x, y, p.r);
    g.addColorStop(0, p.color);
    g.addColorStop(0.7, p.dark);
    g.addColorStop(1, '#0a0d1a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, p.r, 0, Math.PI * 2);
    ctx.fill();
    // Surface marks, seeded per planet so they never move.
    const rng = hash(p.id);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 5; i += 1) {
      const a = ((rng >> (i * 5)) % 628) / 100;
      const d = p.r * (0.25 + (((rng >> (i * 3 + 1)) % 100) / 100) * 0.55);
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, p.r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    // Name and chart state.
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = p.charted ? GREEN : '#ffffff';
    ctx.fillText(p.charted ? `✓ ${p.name}` : p.name, x, y - p.r - 12);
    if (!p.charted) {
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = DIM;
      ctx.fillText('UNCHARTED', x, y - p.r + 2);
    }
    // Scan progress ring.
    if (world.scan && world.scan.planet === p) {
      ctx.strokeStyle = CYAN;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, p.r + 12, -Math.PI / 2, -Math.PI / 2 + world.scan.progress * Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(127,212,255,0.3)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, p.r + 12, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawStation(ctx, world, ox, oy) {
  const pos = stationPos(world.t);
  const x = pos.x + ox;
  const y = pos.y + oy;
  ctx.strokeStyle = 'rgba(255,196,107,0.35)';
  ctx.beginPath();
  ctx.ellipse(STAR.x + ox, STAR.y + oy, STATION.orbit, STATION.orbit * 0.82, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(world.t * 0.4);
  ctx.fillStyle = '#2b3f66';
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 1.5;
  ctx.fillRect(-16, -6, 32, 12);
  ctx.strokeRect(-16, -6, 32, 12);
  ctx.fillRect(-4, -14, 8, 28);
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PORT AURELIA', x, y - 24);
}

function drawCrystals(ctx, world, ox, oy) {
  for (const c of world.crystals) {
    if (c.taken) continue;
    const x = c.x + ox;
    const y = c.y + oy;
    const pulse = 0.7 + 0.3 * Math.sin(world.t * 3 + c.phase);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.globalAlpha = pulse;
    ctx.shadowColor = '#7ff5d4';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#8ffce0';
    const s = c.size;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function drawCanisters(ctx, world, ox, oy) {
  for (const c of world.canisters) {
    if (c.taken) continue;
    const x = c.x + ox;
    const y = c.y + oy;
    ctx.fillStyle = '#ffcf5e';
    ctx.strokeStyle = '#7a5a00';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7a5a00';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('F', x, y);
  }
  ctx.textBaseline = 'alphabetic';
}

function drawAsteroids(ctx, world, ox, oy) {
  for (const a of world.asteroids) {
    const x = a.x + ox;
    const y = a.y + oy;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.rot);
    ctx.fillStyle = '#6b6f7d';
    ctx.strokeStyle = '#3c4050';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const ang = (i / 8) * Math.PI * 2;
      const rr = a.r * (0.8 + 0.25 * Math.sin(i * 2.7 + a.r));
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawNavLine(ctx, world, ox, oy) {
  if (!world.target) return;
  const pos = planetPos(world.target, world.t);
  const x0 = world.ship.x + ox;
  const y0 = world.ship.y + oy;
  const x1 = pos.x + ox;
  const y1 = pos.y + oy;
  ctx.save();
  ctx.strokeStyle = 'rgba(127,212,255,0.7)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
  const km = Math.round(Math.hypot(pos.x - world.ship.x, pos.y - world.ship.y) / 10);
  ctx.fillStyle = CYAN;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${world.target.name} — ${km.toLocaleString('en-US')} km`, (x0 + x1) / 2, (y0 + y1) / 2 - 10);
}

function drawShip(ctx, world, ox, oy) {
  const ship = world.ship;
  const x = ship.x + ox;
  const y = ship.y + oy;
  const blink = world.invuln > 0 && Math.floor(world.t * 12) % 2 === 0;
  if (blink) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  // Engine flame, flickering with time.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 30) {
    const fl = 12 + Math.sin(world.t * 30) * 4 + speed * 0.03;
    const fg = ctx.createLinearGradient(-12, 0, -12 - fl, 0);
    fg.addColorStop(0, 'rgba(255,220,120,0.95)');
    fg.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-11, -5);
    ctx.lineTo(-12 - fl, 0);
    ctx.lineTo(-11, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept survey dart.
  ctx.fillStyle = '#e8f1ff';
  ctx.strokeStyle = '#5a7bb5';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = CYAN;
  ctx.beginPath();
  ctx.arc(4, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Ship marker ring so it reads at a glance.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(x, y, 20, 0, Math.PI * 2);
  ctx.stroke();
}

function drawHUD(ctx, world, vw, vh) {
  // Top bar.
  ctx.fillStyle = 'rgba(5,10,24,0.78)';
  ctx.fillRect(0, 0, vw, 52);
  ctx.fillStyle = INK;
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('AURELIA REACH', 14, 18);
  ctx.fillStyle = DIM;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(`MISSION ${fmtTime(world.t)}  •  VEYL REACH SURVEY`, 14, 38);

  const midX = vw / 2 - 190;
  bar(ctx, midX, 12, 150, 10, world.ship.fuel / FUEL.max, world.ship.fuel < 20 ? '#ff7a5e' : AMBER, 'FUEL', `${Math.round(world.ship.fuel)}`);
  bar(ctx, midX + 170, 12, 150, 10, world.ship.hull / HULL.max, world.ship.hull < 30 ? '#ff7a5e' : GREEN, 'HULL', `${Math.round(world.ship.hull)}`);

  ctx.textAlign = 'right';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#8ffce0';
  ctx.fillText(`◆ ${crystalCount(world)} / ${WIN_CRYSTALS}`, vw - PANEL_W - 150, 18);
  ctx.fillStyle = AMBER;
  ctx.fillText(`${world.credits.toLocaleString('en-US')} cr`, vw - PANEL_W - 150, 38);
  ctx.fillStyle = CYAN;
  ctx.fillText(`CHARTED ${chartedCount(world)} / ${world.planets.length}`, vw - PANEL_W - 16, 18);
  ctx.textBaseline = 'alphabetic';

  // Right panel.
  const px = vw - PANEL_W;
  ctx.fillStyle = 'rgba(6,12,26,0.86)';
  ctx.fillRect(px, 52, PANEL_W, vh - 52);
  ctx.fillStyle = 'rgba(127,212,255,0.25)';
  ctx.fillRect(px, 52, 1, vh - 52);

  let y = 76;
  ctx.fillStyle = CYAN;
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SURVEY CHART', px + 14, y);
  y += 8;
  ctx.font = '12px system-ui, sans-serif';
  for (const p of world.planets) {
    y += 20;
    ctx.fillStyle = p.charted ? GREEN : DIM;
    ctx.fillText(p.charted ? '✓' : '○', px + 14, y);
    ctx.fillStyle = p.charted ? INK : DIM;
    ctx.fillText(p.name, px + 32, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = p.color;
    ctx.fillText(p.charted ? 'CHARTED' : '—', px + PANEL_W - 14, y);
    ctx.textAlign = 'left';
  }
  y += 24;
  ctx.fillStyle = AMBER;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('GOAL: 6 worlds  •  30 crystals', px + 14, y);

  y += 30;
  ctx.fillStyle = CYAN;
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', px + 14, y);
  y += 6;
  ctx.font = '11px system-ui, sans-serif';
  const entries = world.log.slice(-6);
  if (entries.length === 0) {
    ctx.fillStyle = DIM;
    ctx.fillText('No discoveries yet. Fly out', px + 14, y + 16);
    ctx.fillText('and scan a world.', px + 14, y + 32);
    y += 32;
  } else {
    for (const e of entries) {
      const lines = wrapText(ctx, `[${e.t}] ${e.text}`, PANEL_W - 28);
      for (const line of lines.slice(0, 2)) {
        y += 15;
        ctx.fillStyle = line.startsWith('[') ? INK : DIM;
        ctx.fillText(line, px + 14, y);
      }
    }
  }

  // Minimap.
  const mw = PANEL_W - 28;
  const mh = 132;
  const mx = px + 14;
  const my = vh - mh - 14;
  ctx.fillStyle = 'rgba(3,6,16,0.9)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(127,212,255,0.35)';
  ctx.strokeRect(mx + 0.5, my + 0.5, mw, mh);
  const sx = mw / WORLD.w;
  const sy = mh / WORLD.h;
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(mx + STAR.x * sx, my + STAR.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const p of world.planets) {
    const pos = planetPos(p, world.t);
    ctx.fillStyle = p.charted ? GREEN : p.color;
    ctx.beginPath();
    ctx.arc(mx + pos.x * sx, my + pos.y * sy, p.charted ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const st = stationPos(world.t);
  ctx.fillStyle = AMBER;
  ctx.fillRect(mx + st.x * sx - 2.5, my + st.y * sy - 2.5, 5, 5);
  ctx.fillStyle = '#ffffff';
  const shipX = mx + world.ship.x * sx;
  const shipY = my + world.ship.y * sy;
  ctx.beginPath();
  ctx.arc(shipX, shipY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(mx + cameraFor(world, vw, vh).x * sx, my + cameraFor(world, vw, vh).y * sy, cameraFor(world, vw, vh).w * sx, vh * sy);
  ctx.fillStyle = DIM;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VEYL REACH — MINIMAP', mx, my - 6);

  // Scan prompt / progress.
  const near = nearestUncharted(world);
  if (world.scan) {
    const p = world.scan.planet;
    const bw = 340;
    const bx = (vw - PANEL_W) / 2 - bw / 2;
    const by = vh - 64;
    ctx.fillStyle = 'rgba(5,10,24,0.85)';
    ctx.fillRect(bx - 12, by - 26, bw + 24, 52);
    ctx.fillStyle = CYAN;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SCANNING ${p.name} — ${Math.floor(world.scan.progress * 100)}%`, bx + bw / 2, by - 8);
    bar(ctx, bx, by + 2, bw, 10, world.scan.progress, CYAN, '', '');
  } else if (near) {
    ctx.fillStyle = INK;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Hold E to scan ${near.name}`, (vw - PANEL_W) / 2, vh - 24);
  }

  // Persistent controls hint along the bottom of the play area.
  ctx.fillStyle = 'rgba(143,163,200,0.85)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD fly  •  E scan  •  Click a planet to navigate  •  P pause  •  M mute', 14, vh - 12);
}

function nearestUncharted(world) {
  let best = null;
  let bestD = 130;
  for (const p of world.planets) {
    if (p.charted) continue;
    const pos = planetPos(p, world.t);
    const d = Math.hypot(pos.x - world.ship.x, pos.y - world.ship.y) - p.r;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function veil(ctx, vw, vh) {
  const g = ctx.createLinearGradient(0, 0, 0, vh);
  g.addColorStop(0, 'rgba(4,8,20,0.82)');
  g.addColorStop(1, 'rgba(4,8,20,0.94)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, vw, vh);
}

export function drawTitle(ctx, world, vw, vh) {
  veil(ctx, vw, vh);
  const cx = (vw - PANEL_W) / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = CYAN;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('A STELLAR CARTOGRAPHY VOYAGE', cx, vh * 0.2);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText('AURELIA REACH', cx, vh * 0.2 + 66);
  ctx.fillStyle = AMBER;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('Chart the six uncharted worlds of the Veyl Reach', cx, vh * 0.2 + 100);
  ctx.fillStyle = DIM;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Pilot the survey ship Aurelia. Scan planets, gather Aether Crystals,', cx, vh * 0.2 + 132);
  ctx.fillText('mind your fuel and hull — and bring the map home.', cx, vh * 0.2 + 154);

  const rows = [
    ['WASD / ARROWS', 'Fly the ship'],
    ['E (hold)', 'Scan a planet when close'],
    ['CLICK A PLANET', 'Set it as your navigation target'],
    ['P', 'Pause    •    M  Mute    •    R  Restart'],
  ];
  ctx.font = '13px system-ui, sans-serif';
  let y = vh * 0.2 + 200;
  for (const [k, v] of rows) {
    ctx.fillStyle = CYAN;
    ctx.textAlign = 'right';
    ctx.fillText(k, cx - 12, y);
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(v, cx + 12, y);
    y += 26;
  }
  const blink = Math.floor(world.t * 1.6) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', cx, vh * 0.2 + 330);
  }
  ctx.fillStyle = DIM;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Goal: chart all 6 worlds  •  gather 30 Aether Crystals  •  mind fuel & hull', cx, vh - 28);
}

export function drawWin(ctx, world, vw, vh) {
  veil(ctx, vw, vh);
  const cx = (vw - PANEL_W) / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = GREEN;
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.fillText('SURVEY COMPLETE', cx, vh * 0.3);
  ctx.fillStyle = INK;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Every world of the Veyl Reach is charted. The map is yours, Captain.', cx, vh * 0.3 + 40);
  const lines = [
    `Mission time  ${fmtTime(world.t)}`,
    `Aether Crystals  ${crystalCount(world)}`,
    `Credits earned  ${world.credits.toLocaleString('en-US')} cr`,
    `Worlds charted  ${chartedCount(world)} / ${world.planets.length}`,
    `Hull remaining  ${Math.round(world.ship.hull)}%`,
  ];
  ctx.font = '600 15px system-ui, sans-serif';
  let y = vh * 0.3 + 92;
  for (const line of lines) {
    ctx.fillText(line, cx, y);
    y += 28;
  }
  const blink = Math.floor(world.t * 1.6) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText('PRESS R TO FLY AGAIN', cx, y + 24);
  }
}

export function drawOver(ctx, world, vw, vh) {
  veil(ctx, vw, vh);
  const cx = (vw - PANEL_W) / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff7a5e';
  ctx.font = '800 48px system-ui, sans-serif';
  ctx.fillText('THE AURELIA IS LOST', cx, vh * 0.32);
  ctx.fillStyle = INK;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Hull integrity reached zero in the dark between worlds.', cx, vh * 0.32 + 40);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(`Worlds charted ${chartedCount(world)} / ${world.planets.length}   •   Crystals ${crystalCount(world)}   •   ${fmtTime(world.t)}`, cx, vh * 0.32 + 84);
  const blink = Math.floor(world.t * 1.6) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText('PRESS R TO TRY AGAIN', cx, vh * 0.32 + 130);
  }
}

export function drawPaused(ctx, vw, vh) {
  veil(ctx, vw, vh);
  const cx = (vw - PANEL_W) / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', cx, vh * 0.42);
  ctx.fillStyle = DIM;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press P to resume the survey.', cx, vh * 0.42 + 36);
}

export { VIEW };
