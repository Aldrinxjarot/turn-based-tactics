// Emberfall Tactics — canvas rendering: terrain, range overlays, unit
// silhouettes, cursor and floating combat numbers. Reads engine state and
// the interaction state main.js owns; draws one frame per call.

import { COLS, ROWS, TILE } from './data.js';
import { cls, terrainAt } from './engine.js';

const TERRAIN_FILL = {
  '.': ['#7fa653', '#74994a'],
  'F': ['#4d7c3a', '#456f34'],
  'H': ['#b0925a', '#a58650'],
  'R': ['#9aa3ad', '#8b949e'],
  'B': ['#a97c50', '#9c7147'],
  'W': ['#3d7ea6', '#357293'],
  '#': ['#5c554e', '#524b45'],
};

// Deterministic per-tile variation so the map looks hand-placed, not noisy.
const jitter = (x, y, salt) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

function drawTerrain(ctx, state, t) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const glyph = state.map.grid[y][x];
    const px = x * TILE, py = y * TILE;
    ctx.fillStyle = TERRAIN_FILL[glyph][(x + y) % 2];
    ctx.fillRect(px, py, TILE, TILE);
    if (glyph === '.') {
      ctx.strokeStyle = '#00000014';
      for (let i = 0; i < 3; i++) {
        const gx = px + 8 + jitter(x, y, i) * 48, gy = py + 10 + jitter(x, y, i + 9) * 44;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 6); ctx.stroke();
      }
    } else if (glyph === 'F') {
      for (let i = 0; i < 3; i++) {
        const tx = px + 14 + i * 18 + jitter(x, y, i) * 6, ty = py + 40 + jitter(x, y, i + 4) * 12;
        ctx.fillStyle = '#5a3d22'; ctx.fillRect(tx - 2, ty, 4, 10);
        ctx.fillStyle = i % 2 ? '#2f6b33' : '#35793b';
        ctx.beginPath();
        ctx.moveTo(tx, ty - 30); ctx.lineTo(tx - 13, ty + 2); ctx.lineTo(tx + 13, ty + 2);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff22';
        ctx.beginPath(); ctx.moveTo(tx, ty - 30); ctx.lineTo(tx - 6, ty - 8); ctx.lineTo(tx + 2, ty - 8); ctx.closePath(); ctx.fill();
      }
    } else if (glyph === 'H') {
      ctx.fillStyle = '#8a6f42';
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 52); ctx.lineTo(px + 32, py + 14); ctx.lineTo(px + 58, py + 52);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath();
      ctx.moveTo(px + 25, py + 24); ctx.lineTo(px + 32, py + 14); ctx.lineTo(px + 39, py + 24);
      ctx.lineTo(px + 35, py + 28); ctx.lineTo(px + 32, py + 25); ctx.lineTo(px + 29, py + 28);
      ctx.closePath(); ctx.fill();
    } else if (glyph === 'W') {
      ctx.strokeStyle = '#bfe6ff66'; ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const wy = py + 18 + i * 26 + Math.sin(t / 600 + x + i) * 2;
        ctx.beginPath();
        ctx.moveTo(px + 6, wy);
        ctx.quadraticCurveTo(px + 20, wy - 5, px + 32, wy);
        ctx.quadraticCurveTo(px + 44, wy + 5, px + 58, wy);
        ctx.stroke();
      }
      ctx.lineWidth = 1;
    } else if (glyph === 'B') {
      ctx.fillStyle = '#7c5836';
      for (let i = 0; i < 4; i++) ctx.fillRect(px + 3, py + 5 + i * 15, TILE - 6, 11);
      ctx.fillStyle = '#00000030';
      ctx.fillRect(px, py, 4, TILE); ctx.fillRect(px + TILE - 4, py, 4, TILE);
    } else if (glyph === 'R') {
      ctx.fillStyle = '#7d868f';
      ctx.fillRect(px + 8, py + 16, TILE - 16, TILE - 24);
      ctx.fillStyle = '#aeb6bf';
      for (let i = 0; i < 4; i++) ctx.fillRect(px + 8 + i * 13, py + 8, 9, 12);
      ctx.fillStyle = '#3c434b';
      ctx.fillRect(px + 26, py + 34, 12, 22);
      ctx.fillStyle = '#ff8c42';
      ctx.beginPath(); ctx.moveTo(px + 32, py + 8); ctx.lineTo(px + 32, py - 2); ctx.lineTo(px + 44, py + 3); ctx.lineTo(px + 32, py + 8); ctx.fill();
    } else if (glyph === '#') {
      ctx.fillStyle = '#6e665e';
      ctx.fillRect(px + 2, py + 10, TILE - 4, TILE - 20);
      ctx.fillStyle = '#7f766c';
      for (let i = 0; i < 4; i++) ctx.fillRect(px + 3 + i * 16, py + 2, 12, 12);
      ctx.strokeStyle = '#00000033';
      ctx.strokeRect(px + 2.5, py + 10.5, TILE - 5, TILE - 21);
      ctx.beginPath(); ctx.moveTo(px + 2, py + 32); ctx.lineTo(px + TILE - 2, py + 32); ctx.stroke();
    }
  }
  ctx.strokeStyle = '#00000022';
  for (let x = 0; x <= COLS; x++) { ctx.beginPath(); ctx.moveTo(x * TILE + .5, 0); ctx.lineTo(x * TILE + .5, ROWS * TILE); ctx.stroke(); }
  for (let y = 0; y <= ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * TILE + .5); ctx.lineTo(COLS * TILE, y * TILE + .5); ctx.stroke(); }
}

function tileOverlay(ctx, x, y, fill, stroke) {
  ctx.fillStyle = fill;
  ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.strokeRect(x * TILE + 3, y * TILE + 3, TILE - 6, TILE - 6); ctx.lineWidth = 1; }
}

// Unit silhouettes: a coloured disc, a class glyph, a weapon hint and an HP
// bar. Allies gold, enemies crimson; spent units grey out.
function drawUnit(ctx, unit, t, selected) {
  const cx = unit.drawX * TILE + TILE / 2;
  const cy = unit.drawY * TILE + TILE / 2 + Math.sin(t / 500 + unit.id * 1.7) * 1.6;
  const spent = unit.side === 'ally' && unit.acted;
  ctx.fillStyle = '#00000045';
  ctx.beginPath(); ctx.ellipse(cx, cy + 22, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  const body = spent ? '#8a8378' : unit.side === 'ally' ? '#e8a13a' : '#c22e4d';
  const rim = spent ? '#5c564c' : unit.side === 'ally' ? '#ffe3a3' : '#ffb3c2';
  const grad = ctx.createRadialGradient(cx - 7, cy - 10, 4, cx, cy, 26);
  grad.addColorStop(0, rim); grad.addColorStop(0.45, body); grad.addColorStop(1, shade(body));
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(cx, cy, 23, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = selected ? '#ffffff' : '#00000088';
  ctx.lineWidth = selected ? 3.5 : 2;
  ctx.stroke(); ctx.lineWidth = 1;
  if (unit.flash > 0) {
    ctx.fillStyle = `rgba(255,60,40,${unit.flash * 0.55})`;
    ctx.beginPath(); ctx.arc(cx, cy, 23, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#fff8ec';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = '#000a'; ctx.shadowBlur = 3;
  ctx.fillText(cls(unit).face, cx, cy + 1);
  ctx.shadowBlur = 0;
  // HP bar with numeric HP for readability at a glance.
  const w = 44, frac = unit.hp / unit.maxHp;
  ctx.fillStyle = '#000000aa'; ctx.fillRect(cx - w / 2 - 1, cy + 25, w + 2, 9);
  ctx.fillStyle = frac > 0.5 ? '#8ac926' : frac > 0.25 ? '#ffca3a' : '#ff595e';
  ctx.fillRect(cx - w / 2, cy + 26, w * frac, 7);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif';
  ctx.fillText(`${unit.hp}`, cx, cy + 30);
}

function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.floor(v * 0.55));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// view: { selected, moveTiles:Set, attackTiles:[], targetTiles:Set,
//         cursor:{x,y}, hover:{x,y}|null, floaters:[], pathPreview:[] }
export function drawBoard(ctx, state, view, t) {
  ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  drawTerrain(ctx, state, t);

  if (view.moveTiles) {
    for (const key of view.moveTiles) {
      const [x, y] = key.split(',').map(Number);
      tileOverlay(ctx, x, y, 'rgba(90,170,255,0.34)');
    }
  }
  if (view.attackTiles) {
    for (const [x, y] of view.attackTiles) tileOverlay(ctx, x, y, 'rgba(255,70,60,0.20)');
  }
  if (view.targetTiles) {
    for (const key of view.targetTiles) {
      const [x, y] = key.split(',').map(Number);
      tileOverlay(ctx, x, y, 'rgba(255,60,50,0.28)', '#ff5040');
    }
  }
  if (view.hover && view.moveTiles?.has(`${view.hover.x},${view.hover.y}`)) {
    tileOverlay(ctx, view.hover.x, view.hover.y, 'rgba(255,255,255,0.25)', '#ffffff');
  }
  if (view.cursor) {
    const { x, y } = view.cursor;
    ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 3;
    const p = 4, l = 14, px = x * TILE, py = y * TILE;
    for (const [cx, cy, dx, dy] of [[px + p, py + p, 1, 1], [px + TILE - p, py + p, -1, 1], [px + p, py + TILE - p, 1, -1], [px + TILE - p, py + TILE - p, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + dx * l, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * l); ctx.stroke();
    }
    ctx.lineWidth = 1;
  }

  const units = [...state.units].filter((u) => u.alive).sort((a, b) => a.drawY - b.drawY);
  for (const u of units) drawUnit(ctx, u, t, view.selected === u);

  for (const f of view.floaters) {
    ctx.font = `bold ${f.big ? 30 : 22}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1100);
    ctx.strokeStyle = '#000c'; ctx.lineWidth = 4;
    const fy = f.y * TILE + 18 - f.age / 22;
    ctx.strokeText(f.text, f.x * TILE + TILE / 2, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x * TILE + TILE / 2, fy);
    ctx.globalAlpha = 1; ctx.lineWidth = 1;
  }
}

export function terrainLabel(state, x, y) {
  const t = terrainAt(state, x, y);
  const bits = [t.name];
  if (t.evade) bits.push(`+${t.evade} evade`);
  if (t.hit) bits.push(`+${t.hit} hit`);
  if (t.heal) bits.push(`heals ${t.heal}`);
  return bits.join(' · ');
}
