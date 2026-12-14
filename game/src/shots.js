// Emberfall Tactics — screenshot staging. ?shot=cover|ability|victory puts
// the real game into a genuine mid-battle state (units moved, HP lost, a
// forecast armed) so the maker's screenshots show play as it actually looks.

import { newBattle, reachableTiles } from './engine.js';

function place(state, name, x, y, hp = null, acted = false) {
  const unit = state.units.find((u) => u.name === name);
  unit.x = x; unit.y = y; unit.drawX = x; unit.drawY = y;
  if (hp !== null) unit.hp = hp;
  unit.acted = acted;
  unit.moved = acted;
  return unit;
}

export function stageShot(shot, { floaters }) {
  if (shot === 'cover') {
    const state = newBattle(0);
    state.round = 3;
    const knight = place(state, 'Ser Branna', 8, 3, 24);
    place(state, 'Wren', 6, 2, 21, true);
    place(state, 'Pell', 5, 5, 15);
    place(state, 'Sister Alba', 6, 6, 22, true);
    place(state, 'Fenn', 7, 4, 17);
    const brute = place(state, 'Slagtooth', 9, 3, 22);
    place(state, 'Vex', 7, 1, 13);
    place(state, 'Mother Ash', 10, 5, 18);
    place(state, 'Needle', 9, 7, 20);
    place(state, 'Cragjaw', 9, 2, 30);
    place(state, 'Cinderwitch', 11, 4, 18);
    state.log = [
      '<b>Wren</b> hits <b>Vex</b> <span class="hit">-7</span> from the hill',
      '<b>Vex</b> hits <b>Fenn</b> <span class="hit">-6</span>',
      '<b>Pell</b> splashes <b>Slagtooth</b> <span class="hit">-8</span>',
      '— Round 3: your move —',
      '<b>Map 1 · Ember Ford</b> — cross the ford and rout the ash raiders.',
    ];
    floaters.push({ x: 9, y: 3, text: '-8', color: '#ff8c42', age: 120 });
    return {
      state, selected: knight,
      moveTiles: new Set(reachableTiles(state, knight).keys()),
      armedTarget: brute,
      abilityArmed: false, cursor: { x: 9, y: 3 },
    };
  }
  if (shot === 'ability') {
    const state = newBattle(1);
    state.round = 4;
    place(state, 'Ser Branna', 5, 4, 19, true);
    place(state, 'Wren', 4, 2, 21);
    const mage = place(state, 'Pell', 7, 4, 14);
    place(state, 'Sister Alba', 5, 6, 22, true);
    place(state, 'Fenn', 6, 5, 23);
    place(state, 'Grave Warden', 10, 4, 34);
    place(state, 'Gatebreaker', 8, 4, 26);
    place(state, 'Ash Oracle', 10, 1, 18);
    place(state, 'Ember Hag', 10, 7, 12);
    place(state, 'Sable', 8, 3, 20);
    place(state, 'Thorn', 8, 5, 9);
    state.log = [
      '<b>Ser Branna</b> hits <b>Gatebreaker</b> <span class="hit">-8</span>',
      '<b>Gatebreaker</b> hits <b>Ser Branna</b> <span class="hit">-11</span>',
      '<b>Sister Alba</b> mends <b>Pell</b> <span class="heal">+5 HP</span>',
      '— Round 4: your move —',
      '<b>Map 2 · Ashen Keep</b> — break the gate line, bring down the Warden.',
    ];
    mage.moved = true;
    return {
      state, selected: mage, moveTiles: null, armedTarget: null,
      abilityArmed: true, cursor: { x: 8, y: 4 },
    };
  }
  if (shot === 'victory') {
    const state = newBattle(0);
    state.round = 6;
    state.over = 'victory';
    place(state, 'Ser Branna', 9, 3, 13, true);
    place(state, 'Wren', 7, 2, 21, true);
    place(state, 'Pell', 6, 5, 9, true);
    place(state, 'Sister Alba', 7, 6, 22, true);
    place(state, 'Fenn', 10, 4, 6, true);
    for (const u of state.units.filter((u) => u.side === 'enemy')) {
      u.alive = false; u.hp = 0; u.acted = true;
    }
    state.log = [
      '<b>Fenn</b> hits <b>Cinderwitch</b> <span class="hit">-14 CRIT!</span> — <b>slain!</b>',
      '<b>Ser Branna</b> hits <b>Slagtooth</b> <span class="hit">-7</span> — <b>slain!</b>',
      '<b>Wren</b> hits <b>Needle</b> <span class="hit">-8</span> — <b>slain!</b>',
      '— Round 6: your move —',
    ];
    return {
      state, selected: null, moveTiles: null, armedTarget: null,
      abilityArmed: false, cursor: { x: 9, y: 3 },
    };
  }
  return null;
}
