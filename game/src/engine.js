// Emberfall Tactics — battle rules: state, movement, combat maths and the
// enemy AI. Pure logic, no DOM: render.js and ui.js only read this state.

import { ABILITIES, CLASSES, COLS, MAPS, ROWS, TERRAIN } from './data.js';

let nextId = 1;

export function makeUnit(classId, name, side, x, y) {
  const c = CLASSES[classId];
  return {
    id: nextId++, classId, name, side, x, y,
    hp: c.hp, maxHp: c.hp, moved: false, acted: false, alive: true,
    drawX: x, drawY: y, flash: 0,
  };
}

export function newBattle(mapIndex) {
  const map = MAPS[mapIndex];
  nextId = 1;
  return {
    mapIndex, map, round: 1, phase: 'player', over: null,
    units: [
      ...map.allies.map(([c, n, x, y]) => makeUnit(c, n, 'ally', x, y)),
      ...map.enemies.map(([c, n, x, y]) => makeUnit(c, n, 'enemy', x, y)),
    ],
    log: [`<b>${map.title}</b> — ${map.intro}`],
  };
}

export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const terrainAt = (state, x, y) => TERRAIN[state.map.grid[y][x]];
export const unitAt = (state, x, y) => state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const cls = (unit) => CLASSES[unit.classId];

// Dijkstra over terrain costs. Enemy-occupied tiles block; ally-occupied
// tiles may be passed through but not stopped on. Returns Map "x,y" -> cost
// for every tile the unit can end its move on (including its start, cost 0).
export function reachableTiles(state, unit, budget = cls(unit).move) {
  const cost = new Map([[`${unit.x},${unit.y}`, 0]]);
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [c, x, y] = queue.shift();
    if (c > cost.get(`${x},${y}`)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inBounds(nx, ny)) continue;
      const step = terrainAt(state, nx, ny).cost;
      if (!Number.isFinite(step)) continue;
      const occupant = unitAt(state, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const nc = c + step;
      if (nc > budget) continue;
      const key = `${nx},${ny}`;
      if (nc < (cost.get(key) ?? Infinity)) {
        cost.set(key, nc);
        queue.push([nc, nx, ny]);
      }
    }
  }
  for (const key of [...cost.keys()]) {
    const [x, y] = key.split(',').map(Number);
    const occupant = unitAt(state, x, y);
    if (occupant && occupant !== unit) cost.delete(key);
  }
  return cost;
}

// Tiles a unit could attack from a given position (its weapon range ring).
export function attackRing(unit, from = unit) {
  const [lo, hi] = cls(unit).range;
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - from.x) + Math.abs(y - from.y);
    if (d >= lo && d <= hi) tiles.push([x, y]);
  }
  return tiles;
}

// Enemies the unit can attack if it stands on `from` (default: where it is).
export function targetsFrom(state, unit, from = unit) {
  const [lo, hi] = cls(unit).range;
  return state.units.filter((u) => u.alive && u.side !== unit.side
    && Math.abs(u.x - from.x) + Math.abs(u.y - from.y) >= lo
    && Math.abs(u.x - from.x) + Math.abs(u.y - from.y) <= hi);
}

// The numbers the forecast panel shows, and resolveStrike rolls against.
export function forecast(state, attacker, defender) {
  const a = cls(attacker), d = cls(defender);
  const hit = clamp(a.hit + terrainAt(state, attacker.x, attacker.y).hit
    - terrainAt(state, defender.x, defender.y).evade, 5, 100);
  const dmg = Math.max(1, a.atk - d.def);
  const counterRange = dist(attacker, defender);
  const canCounter = counterRange >= d.range[0] && counterRange <= d.range[1];
  const counter = canCounter ? {
    dmg: Math.max(1, d.atk - a.def),
    hit: clamp(d.hit + terrainAt(state, defender.x, defender.y).hit
      - terrainAt(state, attacker.x, attacker.y).evade, 5, 100),
    crit: d.crit,
  } : null;
  return { dmg, hit, crit: a.crit, counter };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// One strike. Returns an event the UI animates and logs.
export function strike(state, attacker, defender, rng = Math.random) {
  const f = forecast(state, attacker, defender);
  const roll = Math.floor(rng() * 100);
  if (roll >= f.hit) {
    return { type: 'miss', attacker, defender, why: missReason(state, defender) };
  }
  const crit = Math.floor(rng() * 100) < f.crit;
  const dmg = crit ? Math.ceil(f.dmg * 1.5) : f.dmg;
  defender.hp = Math.max(0, defender.hp - dmg);
  defender.flash = 1;
  if (defender.hp === 0) defender.alive = false;
  return { type: 'hit', attacker, defender, dmg, crit, killed: !defender.alive };
}

function missReason(state, defender) {
  const t = terrainAt(state, defender.x, defender.y);
  if (t.evade >= 25) return `the fort walls turned the blow (+${t.evade} evade)`;
  if (t.evade >= 20) return `the forest swallowed the shot (+${t.evade} evade)`;
  if (t.evade > 0) return `high ground spoiled the aim (+${t.evade} evade)`;
  return 'it went wide';
}

// Fireball splash: fixed damage to every enemy on the tile and beside it.
export function fireball(state, mage, tx, ty) {
  const events = [];
  for (const u of state.units) {
    if (!u.alive || u.side === mage.side) continue;
    if (Math.abs(u.x - tx) + Math.abs(u.y - ty) <= 1) {
      u.hp = Math.max(0, u.hp - 8);
      u.flash = 1;
      if (u.hp === 0) u.alive = false;
      events.push({ type: 'hit', attacker: mage, defender: u, dmg: 8, crit: false, killed: !u.alive, splash: true });
    }
  }
  return events;
}

export function mend(state, cleric, ally) {
  const healed = Math.min(12, ally.maxHp - ally.hp);
  ally.hp += healed;
  return { type: 'heal', attacker: cleric, defender: ally, dmg: healed };
}

export function abilityTargets(state, unit) {
  const ability = ABILITIES[cls(unit).ability];
  if (!ability || !ability.range) return [];
  const [lo, hi] = ability.range;
  const wantAlly = cls(unit).ability === 'heal';
  return state.units.filter((u) => u.alive && (wantAlly ? u.side === unit.side && u.hp < u.maxHp : u.side !== unit.side)
    && dist(unit, u) >= lo && dist(unit, u) <= hi);
}

export function checkEnd(state) {
  const allies = state.units.some((u) => u.alive && u.side === 'ally');
  const enemies = state.units.some((u) => u.alive && u.side === 'enemy');
  if (!enemies) state.over = 'victory';
  else if (!allies) state.over = 'defeat';
  return state.over;
}

// Start-of-phase upkeep: fort healing, fresh move/act flags.
export function beginPhase(state, side) {
  for (const u of state.units) {
    if (!u.alive || u.side !== side) continue;
    u.moved = false;
    u.acted = false;
    const heal = terrainAt(state, u.x, u.y).heal;
    if (heal && u.hp < u.maxHp) {
      u.hp = Math.min(u.maxHp, u.hp + heal);
      state.log.unshift(`<b>${u.name}</b> rests in the fort <span class="heal">+${heal} HP</span>`);
    }
  }
}

// --- Enemy AI -------------------------------------------------------------
// For one enemy, plan a whole activation: the tile to move to and the ally
// to attack from there (or null). Scores expected damage, prefers finishing
// wounded units and standing on defensive terrain, and keeps ranged units
// out of melee reach when it can.
export function planEnemy(state, unit) {
  const reach = reachableTiles(state, unit);
  let best = null;
  for (const key of reach.keys()) {
    const [x, y] = key.split(',').map(Number);
    const terrainBonus = terrainAt(state, x, y).evade / 10;
    const targets = targetsFrom(state, unit, { x, y });
    if (!targets.length) {
      // No shot from here: value closing distance on the nearest ally.
      const nearest = Math.min(...state.units
        .filter((u) => u.alive && u.side === 'ally')
        .map((u) => Math.abs(u.x - x) + Math.abs(u.y - y)));
      const score = -nearest * 2 + terrainBonus;
      if (!best || score > best.score) best = { x, y, target: null, score };
      continue;
    }
    for (const target of targets) {
      const ghost = { ...unit, x, y };
      const f = forecast(state, ghost, target);
      let score = (f.dmg * f.hit) / 10 + terrainBonus;
      if (f.dmg >= target.hp) score += 40;               // secure the kill
      score += (1 - target.hp / target.maxHp) * 8;        // focus the wounded
      if (f.counter) score -= (f.counter.dmg * f.counter.hit) / 14;
      if (cls(unit).range[1] > 1 && dist(ghost, target) === 1) score -= 6;
      if (!best || score > best.score) best = { x, y, target, score };
    }
  }
  return best;
}
