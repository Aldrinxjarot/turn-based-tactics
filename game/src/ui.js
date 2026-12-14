// Emberfall Tactics — DOM HUD: turn-order strip, unit card, battle
// forecast, log, phase banner and the victory/defeat overlay.

import { ABILITIES } from './data.js';
import { cls, forecast } from './engine.js';
import { terrainLabel } from './render.js';

const $ = (id) => document.getElementById(id);

export function renderTurnStrip(state, activeUnit) {
  const strip = $('turn-strip');
  strip.innerHTML = '';
  const order = [...state.units].filter((u) => u.alive)
    .sort((a, b) => (a.side === b.side ? a.id - b.id : a.side === 'ally' ? -1 : 1));
  for (const u of order) {
    const chip = document.createElement('div');
    chip.className = `turn-chip ${u.side}${u.acted ? ' done' : ''}${u === activeUnit ? ' active' : ''}`;
    chip.title = `${u.name} — ${cls(u).label}, ${u.hp}/${u.maxHp} HP`;
    chip.innerHTML = `${cls(u).face}<span class="hpbar"><i style="width:${(u.hp / u.maxHp) * 100}%"></i></span>`;
    strip.appendChild(chip);
  }
}

export function renderPhase(state) {
  const label = $('phase-label');
  if (state.over === 'victory') { label.textContent = 'Victory!'; label.className = ''; }
  else if (state.over === 'defeat') { label.textContent = 'Defeat'; label.className = 'enemy'; }
  else if (state.phase === 'player') { label.textContent = 'Your move'; label.className = ''; }
  else { label.textContent = 'Enemy phase'; label.className = 'enemy'; }
  $('round-label').textContent = `Round ${state.round}`;
  $('map-name').textContent = state.map.title;
  $('btn-end-turn').disabled = state.phase !== 'player' || !!state.over;
}

export function renderUnitCard(state, unit, mode) {
  const name = $('unit-name'), sub = $('unit-class'), stats = $('unit-stats');
  const abilityBtn = $('btn-ability'), waitBtn = $('btn-wait'), undoBtn = $('btn-undo');
  if (!unit) {
    name.textContent = 'Select a unit';
    sub.textContent = 'Click one of your ember knights, or press Tab.';
    stats.innerHTML = '';
    abilityBtn.classList.add('hidden'); waitBtn.classList.add('hidden'); undoBtn.classList.add('hidden');
    return;
  }
  const c = cls(unit);
  name.textContent = `${c.face} ${unit.name}`;
  sub.textContent = `${c.label} · ${c.weapon} · standing on ${terrainLabel(state, unit.x, unit.y)}`
    + (c.ability ? ` · ${ABILITIES[c.ability].blurb}` : '');
  const range = c.range[0] === c.range[1] ? `${c.range[0]}` : `${c.range[0]}–${c.range[1]}`;
  stats.innerHTML = [
    [`${unit.hp}/${unit.maxHp}`, 'HP'], [c.atk, 'Attack'], [c.def, 'Defence'], [c.move, 'Move'],
    [range, 'Range'], [`${c.hit}%`, 'Hit'], [`${c.crit}%`, 'Crit'],
    [unit.acted ? 'Done' : unit.moved ? 'Moved' : 'Ready', 'Status'],
  ].map(([v, k]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('');

  const mine = unit.side === 'ally' && state.phase === 'player' && !state.over;
  if (mine && c.ability && !unit.acted) {
    abilityBtn.textContent = ABILITIES[c.ability].label;
    abilityBtn.classList.remove('hidden');
    abilityBtn.classList.toggle('armed', mode === 'ability');
  } else abilityBtn.classList.add('hidden');
  waitBtn.classList.toggle('hidden', !(mine && !unit.acted));
  undoBtn.classList.toggle('hidden', !(mine && unit.moved && !unit.acted));
}

export function renderForecast(state, attacker, defender) {
  const panel = $('forecast-panel');
  if (!attacker || !defender) { panel.classList.add('hidden'); return; }
  const f = forecast(state, attacker, defender);
  const a = cls(attacker), d = cls(defender);
  const counter = f.counter
    ? `<b>${f.counter.dmg}</b> dmg · <b>${f.counter.hit}%</b> hit · ${f.counter.crit}% crit`
    : 'no counterattack';
  $('forecast-body').innerHTML = `
    <div class="fighter ally"><div class="face">${a.face}</div><div class="fname">${attacker.name}</div>
      <div class="fnums">HP ${attacker.hp}/${attacker.maxHp}<br><b>${f.dmg}</b> dmg · <b>${f.hit}%</b> hit · ${f.crit}% crit</div></div>
    <div class="vs">⚔</div>
    <div class="fighter enemy"><div class="face">${d.face}</div><div class="fname">${defender.name}</div>
      <div class="fnums">HP ${defender.hp}/${defender.maxHp}<br>${counter}</div></div>`;
  $('forecast-note').textContent = f.dmg >= defender.hp
    ? 'A hit finishes them — no counterattack from the fallen.'
    : `Terrain: ${defender.name} on ${terrainLabel(state, defender.x, defender.y)}. Click again to strike.`;
  panel.classList.remove('hidden');
}

export function renderLog(state) {
  $('log').innerHTML = state.log.slice(0, 9).map((line) => `<li>${line}</li>`).join('');
}

let bannerTimer = null;
export function showBanner(text, enemy = false) {
  const banner = $('banner');
  $('banner-text').textContent = text;
  banner.className = enemy ? 'enemy' : '';
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => banner.classList.add('hidden'), 1150);
}

export function showOverlay(state) {
  const overlay = $('overlay');
  if (!state.over) { overlay.classList.add('hidden'); return; }
  const won = state.over === 'victory';
  const survivors = state.units.filter((u) => u.alive && u.side === 'ally').length;
  $('overlay-title').textContent = won ? '🏆 Victory!' : '☠ Defeat';
  $('overlay-text').textContent = won
    ? `${state.map.title} is yours in ${state.round} rounds with ${survivors} of your band standing. The embers burn on.`
    : `Your band has fallen on ${state.map.title}. Regroup, use the terrain, and try the ford again.`;
  $('overlay-next').textContent = state.mapIndex === 0 ? 'Next map · Ashen Keep' : 'Back to Map 1';
  overlay.classList.remove('hidden');
}
