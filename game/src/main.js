// Emberfall Tactics — game flow: selection, movement, attacks, abilities,
// the enemy phase and win/lose. Wires engine rules to render + HUD + input.

import { ABILITIES, COLS, ROWS } from './data.js';
import {
  abilityTargets, attackRing, beginPhase, checkEnd, cls, fireball, mend,
  newBattle, planEnemy, reachableTiles, strike, targetsFrom, unitAt,
} from './engine.js';
import { drawBoard } from './render.js';
import { renderForecast, renderLog, renderPhase, renderTurnStrip, renderUnitCard, showBanner, showOverlay } from './ui.js';
import { attachInput } from './input.js';
import { setSound, sfx, soundOn } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

let state = newBattle(0);
let selected = null;        // unit currently commanded
let moveTiles = null;       // Set of "x,y" the selected unit can move to
let armedTarget = null;     // enemy clicked once: forecast shown, click again to strike
let abilityArmed = false;   // ability button pressed: next click picks its target
let undoSpot = null;        // where the selected unit stood before moving
let dashing = false;        // scout's post-attack bonus move
let busy = false;           // an animation / enemy phase is resolving
let cursor = { x: 1, y: 4 };
let hover = null;
const floaters = [];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function refresh() {
  renderPhase(state);
  renderTurnStrip(state, selected);
  renderUnitCard(state, selected, abilityArmed ? 'ability' : 'idle');
  renderForecast(state, selected, armedTarget);
  renderLog(state);
  showOverlay(state);
}

function logEvent(ev) {
  const a = `<b>${ev.attacker.name}</b>`, d = `<b>${ev.defender.name}</b>`;
  if (ev.type === 'miss') {
    state.log.unshift(`${a} attacks ${d} — <span class="miss">missed, ${ev.why}</span>`);
    floaters.push({ x: ev.defender.x, y: ev.defender.y, text: 'MISS', color: '#bfe6ff', age: 0 });
    sfx.miss();
  } else if (ev.type === 'heal') {
    state.log.unshift(`${a} mends ${d} <span class="heal">+${ev.dmg} HP</span>`);
    floaters.push({ x: ev.defender.x, y: ev.defender.y, text: `+${ev.dmg}`, color: '#8ac926', age: 0 });
    sfx.heal();
  } else {
    state.log.unshift(`${a} ${ev.splash ? 'splashes' : 'hits'} ${d} <span class="hit">-${ev.dmg}${ev.crit ? ' CRIT!' : ''}</span>${ev.killed ? ' — <b>slain!</b>' : ''}`);
    floaters.push({ x: ev.defender.x, y: ev.defender.y, text: `-${ev.dmg}${ev.crit ? '!' : ''}`, color: ev.crit ? '#ffd166' : '#ff8c42', age: 0, big: ev.crit });
    if (ev.killed) sfx.death(); else if (ev.crit) sfx.crit(); else sfx.hit();
  }
}

async function animateMove(unit, tx, ty) {
  const sx = unit.drawX, sy = unit.drawY;
  const steps = Math.max(6, (Math.abs(tx - sx) + Math.abs(ty - sy)) * 7);
  for (let i = 1; i <= steps; i++) {
    unit.drawX = sx + ((tx - sx) * i) / steps;
    unit.drawY = sy + ((ty - sy) * i) / steps;
    await sleep(16);
  }
  unit.x = tx; unit.y = ty; unit.drawX = tx; unit.drawY = ty;
}

function select(unit) {
  selected = unit;
  armedTarget = null;
  abilityArmed = false;
  dashing = false;
  undoSpot = null;
  moveTiles = unit && !unit.moved && !unit.acted
    ? new Set(reachableTiles(state, unit).keys()) : null;
  if (unit) { cursor = { x: unit.x, y: unit.y }; sfx.select(); }
  refresh();
}

function finishUnit(unit) {
  unit.acted = true;
  unit.moved = true;
  select(null);
  if (checkEnd(state)) return endBattle();
  refresh();
}

function endBattle() {
  busy = false;
  if (state.over === 'victory') sfx.victory(); else sfx.defeat();
  refresh();
}

async function doAttack(attacker, defender) {
  busy = true;
  armedTarget = null;
  const ev = strike(state, attacker, defender);
  logEvent(ev);
  refresh();
  await sleep(520);
  if (defender.alive && !checkEnd(state)) {
    const back = targetsFrom(state, defender).includes(attacker);
    if (back) {
      const counter = strike(state, defender, attacker);
      logEvent(counter);
      refresh();
      await sleep(520);
    }
  }
  busy = false;
  if (checkEnd(state)) return endBattle();
  if (attacker.side === 'ally' && cls(attacker).ability === 'dash' && attacker.alive && !dashing) {
    // The scout slips away: a short bonus move after striking.
    dashing = true;
    attacker.acted = true;
    moveTiles = new Set(reachableTiles(state, attacker, 3).keys());
    state.log.unshift(`<b>${attacker.name}</b> dashes — pick a tile to slip to, or Wait.`);
    refresh();
    return;
  }
  finishUnit(attacker);
}

async function doAbility(unit, tx, ty) {
  busy = true;
  abilityArmed = false;
  const ability = cls(unit).ability;
  if (ability === 'fireball') {
    sfx.fire();
    floaters.push({ x: tx, y: ty, text: '🔥', color: '#ff8c42', age: 0, big: true });
    for (const ev of fireball(state, unit, tx, ty)) logEvent(ev);
    state.log.unshift(`<b>${unit.name}</b> hurls a fireball!`);
  } else if (ability === 'heal') {
    logEvent(mend(state, unit, unitAt(state, tx, ty)));
  }
  refresh();
  await sleep(560);
  busy = false;
  if (checkEnd(state)) return endBattle();
  finishUnit(unit);
}

async function onTile(x, y) {
  if (busy || state.over || state.phase !== 'player') return;
  cursor = { x, y };
  const clicked = unitAt(state, x, y);

  if (selected && abilityArmed) {
    const ability = cls(selected).ability;
    const valid = ability === 'fireball'
      ? Math.abs(x - selected.x) + Math.abs(y - selected.y) >= 1
        && Math.abs(x - selected.x) + Math.abs(y - selected.y) <= 2
      : abilityTargets(state, selected).includes(clicked);
    if (valid) return doAbility(selected, x, y);
    abilityArmed = false;
    refresh();
    return;
  }

  if (selected && !selected.acted && clicked && clicked.side === 'enemy'
      && targetsFrom(state, selected).includes(clicked)) {
    if (armedTarget === clicked) return doAttack(selected, clicked);
    armedTarget = clicked;
    sfx.select();
    refresh();
    return;
  }

  if (selected && moveTiles?.has(`${x},${y}`) && (x !== selected.x || y !== selected.y)) {
    busy = true;
    undoSpot = { x: selected.x, y: selected.y };
    sfx.move();
    await animateMove(selected, x, y);
    busy = false;
    if (dashing) { dashing = false; moveTiles = null; select(null); return; }
    selected.moved = true;
    moveTiles = null;
    armedTarget = null;
    refresh();
    return;
  }

  if (clicked && clicked.side === 'ally' && !clicked.acted) return select(clicked);
  if (clicked) { // inspect any unit without commanding it
    selected = clicked; moveTiles = null; armedTarget = null; abilityArmed = false;
    refresh();
    return;
  }
  select(null);
}

async function enemyPhase() {
  busy = true;
  select(null);
  state.phase = 'enemy';
  showBanner('Enemy phase', true);
  sfx.phase();
  beginPhase(state, 'enemy');
  refresh();
  await sleep(900);
  for (const unit of state.units.filter((u) => u.side === 'enemy')) {
    if (!unit.alive || checkEnd(state)) break;
    selected = unit;
    refresh();
    const plan = planEnemy(state, unit);
    if (plan && (plan.x !== unit.x || plan.y !== unit.y)) {
      sfx.move();
      await animateMove(unit, plan.x, plan.y);
    }
    unit.moved = true;
    if (plan?.target?.alive) {
      const ev = strike(state, unit, plan.target);
      logEvent(ev);
      refresh();
      await sleep(560);
      if (plan.target.alive && targetsFrom(state, plan.target).includes(unit)) {
        logEvent(strike(state, plan.target, unit));
        refresh();
        await sleep(560);
      }
    } else {
      await sleep(220);
    }
    unit.acted = true;
    refresh();
    if (checkEnd(state)) break;
  }
  selected = null;
  busy = false;
  if (checkEnd(state)) return endBattle();
  state.phase = 'player';
  state.round++;
  beginPhase(state, 'ally');
  showBanner('Your move');
  sfx.phase();
  state.log.unshift(`— Round ${state.round}: your move —`);
  refresh();
}

function loadMap(index) {
  state = newBattle(index);
  selected = null; moveTiles = null; armedTarget = null;
  abilityArmed = false; dashing = false; busy = false;
  floaters.length = 0;
  showBanner(state.map.title.split('·')[1].trim());
  refresh();
}

// --- wiring ---------------------------------------------------------------
attachInput(canvas, {
  tile: onTile,
  hover: (tile) => { hover = tile; },
  cursorMove: (dx, dy) => {
    cursor = {
      x: Math.max(0, Math.min(COLS - 1, cursor.x + dx)),
      y: Math.max(0, Math.min(ROWS - 1, cursor.y + dy)),
    };
  },
  confirm: () => onTile(cursor.x, cursor.y),
  cycle: () => {
    if (busy || state.phase !== 'player') return;
    const ready = state.units.filter((u) => u.alive && u.side === 'ally' && !u.acted);
    if (!ready.length) return;
    const next = ready[(ready.indexOf(selected) + 1) % ready.length];
    select(next);
  },
  endTurn: () => { if (!busy && state.phase === 'player' && !state.over) enemyPhase(); },
  cancel: () => { armedTarget = null; abilityArmed = false; refresh(); },
});

document.getElementById('btn-end-turn').addEventListener('click', () => {
  if (!busy && state.phase === 'player' && !state.over) enemyPhase();
});
document.getElementById('btn-wait').addEventListener('click', () => {
  if (selected && !busy) { dashing = false; finishUnit(selected); }
});
document.getElementById('btn-undo').addEventListener('click', async () => {
  if (!selected || !undoSpot || busy) return;
  busy = true;
  await animateMove(selected, undoSpot.x, undoSpot.y);
  busy = false;
  selected.moved = false;
  undoSpot = null;
  moveTiles = new Set(reachableTiles(state, selected).keys());
  refresh();
});
document.getElementById('btn-ability').addEventListener('click', () => {
  if (!selected || busy) return;
  if (cls(selected).ability === 'dash') {
    state.log.unshift(`<b>${selected.name}</b>: ${ABILITIES.dash.blurb}`);
    refresh();
    return;
  }
  abilityArmed = !abilityArmed;
  armedTarget = null;
  refresh();
});
document.getElementById('btn-map1').addEventListener('click', () => loadMap(0));
document.getElementById('btn-map2').addEventListener('click', () => loadMap(1));
document.getElementById('btn-sound').addEventListener('click', (event) => {
  setSound(!soundOn());
  event.target.textContent = `Sound: ${soundOn() ? 'on' : 'off'}`;
});
document.getElementById('overlay-next').addEventListener('click', () => loadMap(state.mapIndex === 0 ? 1 : 0));
document.getElementById('overlay-retry').addEventListener('click', () => loadMap(state.mapIndex));

// Screenshot staging (?shot=cover|ability|victory) arranges a real mid-game
// state so the maker's screenshots show the game as it plays.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  const staged = stageShot(shot, { loadMap, select, refresh, floaters });
  if (staged) {
    state = staged.state;
    selected = staged.selected;
    moveTiles = staged.moveTiles;
    armedTarget = staged.armedTarget;
    abilityArmed = staged.abilityArmed;
    cursor = staged.cursor;
    refresh();
  }
}

let last = performance.now();
function frame(now) {
  const dt = now - last;
  last = now;
  for (const u of state.units) u.flash = Math.max(0, u.flash - dt / 450);
  for (const f of floaters) f.age += dt;
  while (floaters.length && floaters[0].age > 1150) floaters.shift();
  const view = {
    selected,
    moveTiles: abilityArmed ? null : moveTiles,
    attackTiles: selected && selected.side === 'ally' && !selected.acted && !abilityArmed
      ? attackRing(selected) : null,
    targetTiles: abilityArmed && selected
      ? new Set(abilityTargets(state, selected).map((u) => `${u.x},${u.y}`))
      : selected && !selected.acted
        ? new Set(targetsFrom(state, selected).map((u) => `${u.x},${u.y}`))
        : null,
    cursor, hover, floaters,
  };
  drawBoard(ctx, state, view, now);
  requestAnimationFrame(frame);
}
refresh();
requestAnimationFrame(frame);
