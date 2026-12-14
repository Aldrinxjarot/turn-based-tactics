// Emberfall Tactics — static data: terrain, unit classes and the two maps.
// Everything the rules need that never changes during a battle lives here.

export const COLS = 12;
export const ROWS = 9;
export const TILE = 64;

// Terrain keyed by the map glyph. cost = movement points to enter (Infinity
// blocks), evade = hit-chance penalty for an attacker shooting into the tile,
// hit = bonus for a unit attacking FROM the tile, heal = HP restored at the
// start of the owner's phase.
export const TERRAIN = {
  '.': { name: 'Plains', cost: 1, evade: 0, hit: 0, heal: 0 },
  'F': { name: 'Forest', cost: 2, evade: 20, hit: 0, heal: 0 },
  'H': { name: 'Hill', cost: 2, evade: 15, hit: 10, heal: 0 },
  'R': { name: 'Fort', cost: 1, evade: 25, hit: 0, heal: 3 },
  'B': { name: 'Bridge', cost: 1, evade: 0, hit: 0, heal: 0 },
  'W': { name: 'River', cost: Infinity, evade: 0, hit: 0, heal: 0 },
  '#': { name: 'Keep wall', cost: Infinity, evade: 0, hit: 0, heal: 0 },
};

// Unit classes. range = [min, max] attack distance (Manhattan). ability is
// the special action a class may use instead of attacking:
//   fireball — splash damage on a tile and its neighbours
//   heal     — restore an ally's HP
//   dash     — move again after attacking
export const CLASSES = {
  knight: { label: 'Ember Knight', face: '♞', hp: 30, atk: 12, def: 5, move: 4, range: [1, 1], hit: 90, crit: 5, weapon: 'Emberbrand', ability: null },
  archer: { label: 'Thorn Archer', face: '➶', hp: 21, atk: 10, def: 2, move: 4, range: [2, 3], hit: 88, crit: 15, weapon: 'Thornbow', ability: null },
  mage: { label: 'Cinder Mage', face: '✦', hp: 19, atk: 13, def: 1, move: 4, range: [1, 2], hit: 85, crit: 10, weapon: 'Cinder staff', ability: 'fireball' },
  cleric: { label: 'Dawn Cleric', face: '✚', hp: 22, atk: 8, def: 3, move: 4, range: [1, 2], hit: 90, crit: 0, weapon: 'Dawn mace', ability: 'heal' },
  scout: { label: 'Ember Scout', face: '♟', hp: 23, atk: 9, def: 3, move: 6, range: [1, 1], hit: 95, crit: 25, weapon: 'Twin daggers', ability: 'dash' },
  brute: { label: 'Cinder Brute', face: '♜', hp: 30, atk: 12, def: 4, move: 3, range: [1, 1], hit: 80, crit: 5, weapon: 'Slag maul', ability: null },
  stinger: { label: 'Thorn Stinger', face: '♝', hp: 20, atk: 9, def: 2, move: 6, range: [1, 1], hit: 92, crit: 20, weapon: 'Venom sting', ability: null },
  hexer: { label: 'Ash Hexer', face: '☾', hp: 18, atk: 11, def: 1, move: 4, range: [1, 2], hit: 84, crit: 10, weapon: 'Ash hex', ability: null },
  warden: { label: 'Grave Warden', face: '♛', hp: 34, atk: 14, def: 5, move: 3, range: [1, 1], hit: 85, crit: 10, weapon: 'Gravebrand', ability: null },
};

export const ABILITIES = {
  fireball: { label: '🔥 Fireball', range: [1, 2], blurb: 'Splash: 8 damage to a tile and its neighbours, no counter.' },
  heal: { label: '✚ Mend', range: [1, 2], blurb: 'Restore 12 HP to an ally in range.' },
  dash: { label: '💨 Dash', range: null, blurb: 'After attacking, move again up to 3 tiles.' },
};

// The two battle maps. spawns list [classId, name, x, y] per side.
export const MAPS = [
  {
    id: 'ford',
    title: 'Map 1 · Ember Ford',
    intro: 'Ash raiders hold the far bank. Cross the ford, use the forest and hill, and rout them all.',
    grid: [
      '....FW..F...',
      '.FF.W...H.F.',
      '....W..FF...',
      '..H.BBBB..R.',
      '.F..W....F..',
      '....W.H.....',
      '..F.W...FF..',
      '.H..W..F....',
      '....W....F..',
    ],
    allies: [
      ['knight', 'Ser Branna', 1, 4],
      ['archer', 'Wren', 0, 2],
      ['mage', 'Pell', 0, 6],
      ['cleric', 'Sister Alba', 1, 6],
      ['scout', 'Fenn', 2, 3],
    ],
    enemies: [
      ['brute', 'Slagtooth', 9, 3],
      ['stinger', 'Vex', 8, 1],
      ['hexer', 'Mother Ash', 10, 5],
      ['stinger', 'Needle', 9, 7],
      ['brute', 'Cragjaw', 10, 2],
      ['hexer', 'Cinderwitch', 11, 4],
    ],
  },
  {
    id: 'keep',
    title: 'Map 2 · Ashen Keep',
    intro: 'The Grave Warden waits in his keep. Break the gate line, mind the walls, and bring him down.',
    grid: [
      '....F..#R#..',
      '.FF....#.#F.',
      '....H..#.#..',
      '..F....#B#..',
      '.H...F.....R',
      '..F....#B#..',
      '....H..#.#..',
      '.FF....#.#F.',
      '....F..#R#..',
    ],
    allies: [
      ['knight', 'Ser Branna', 1, 4],
      ['archer', 'Wren', 0, 2],
      ['mage', 'Pell', 0, 6],
      ['cleric', 'Sister Alba', 1, 6],
      ['scout', 'Fenn', 2, 4],
    ],
    enemies: [
      ['warden', 'Grave Warden', 10, 4],
      ['brute', 'Gatebreaker', 8, 3],
      ['hexer', 'Ash Oracle', 10, 1],
      ['hexer', 'Ember Hag', 10, 7],
      ['stinger', 'Sable', 7, 1],
      ['stinger', 'Thorn', 9, 7],
    ],
  },
];
