// LadianDice — game data.
// Everything the rules need lives here as plain data, so new dice, heroes,
// monsters and items are added by editing this file, not the engine.

// Dice shapes the tray can throw.
const DICE = {
  d6:  { sides: 6 },
  d8:  { sides: 8 },
  d10: { sides: 10 },
};

// What a side of a hero die can do.
//   target: 'monster' = tap a monster, 'hero' = tap a hero (anyone, including self), null = does nothing
const ACTIONS = {
  Damage: { target: 'monster', color: '#efe8d8', ink: '#9e2f1f' },
  Shield: { target: 'hero',    color: '#cfe0f2', ink: '#1f4f8a' }, // blocks damage until your next turn
  Heal:   { target: 'hero',    color: '#d3ecd5', ink: '#256b35' },
  Blank:  { target: null,      color: '#8f979c', ink: '#5a6166' },
};

// Extra effects a side can carry on top of its action. This is where sides get crazy.
//   untargetable: the hero you target can't be attacked this turn. Monsters aiming at them pick someone else.
//   recruit:      a Recruit (a weakling) joins the party for the rest of the run, if there's room.
//   ranged:       shown on the die. Does nothing yet: it will matter once monsters have a back row.
const TAGS = {
  untargetable: { label: 'Untargetable', short: 'U', desc: 'Target can\'t be attacked this turn.' },
  recruit:      { label: 'Recruit',      short: '+', desc: 'A Recruit joins the party (max 12).' },
  ranged:       { label: 'Ranged',       short: 'R', desc: 'Ranged attack (matters once monsters have a back row).' },
};

// A side: [action, value, ...tags]
const S = (action, value, ...tags) => ({ action, value, tags });

// Heroes. Each has level 1, 2 and 3 versions. A level can change HP, die and every side.
// `null` = not designed yet. Sides come from the "LadianDice Hero Dice" sheet:
// https://claude.ai/artifact/QFf1pdmX3oUbGV1ShckwDJ
// portrait: path to an image (e.g. 'art/laedina.png'). null = a placeholder with the initial.
const HEROES = {
  laedina: {
    name: 'Laedina', role: 'Guard', tag: 'Lae', color: '#6d4fa3', portrait: null,
    levels: {
      1: { hp: 12, die: 'd6', mods: [], sides: [
        S('Blank', 0),
        S('Shield', 2, 'untargetable'),
        S('Shield', 3, 'untargetable'),
        S('Damage', 2, 'ranged'),
        S('Damage', 3, 'ranged'),
        S('Shield', 5, 'recruit'),
      ] },
      2: null,
      3: null,
    },
  },
  blade: {
    name: 'Hero 2', role: 'Blade', tag: 'H2', color: '#a14a3a', portrait: null,
    levels: {
      1: { hp: 9, die: 'd6', mods: [], sides: [S('Blank', 0), S('Damage', 1), S('Damage', 2), S('Damage', 3), S('Damage', 3), S('Damage', 5)] },
      2: null, 3: null,
    },
  },
  brute: {
    name: 'Hero 3', role: 'Brute', tag: 'H3', color: '#8a6a2e', portrait: null,
    levels: {
      1: { hp: 11, die: 'd6', mods: [], sides: [S('Damage', 1), S('Damage', 2), S('Damage', 2), S('Damage', 3), S('Damage', 4), S('Damage', 6)] },
      2: null, 3: null,
    },
  },
  archer: {
    name: 'Hero 4', role: 'Archer', tag: 'H4', color: '#3f7a52', portrait: null,
    levels: {
      1: { hp: 7, die: 'd6', mods: [{ type: 'explode' }], sides: [S('Blank', 0), S('Damage', 1), S('Damage', 2), S('Damage', 2), S('Damage', 3), S('Damage', 3)] },
      2: null, 3: null,
    },
  },
  mage: {
    name: 'Hero 5', role: 'Mage', tag: 'H5', color: '#356f9e', portrait: null,
    levels: {
      1: { hp: 6, die: 'd10', mods: [], sides: [S('Blank', 0), S('Heal', 2), S('Heal', 3), S('Shield', 2), S('Damage', 2), S('Damage', 3), S('Damage', 3), S('Damage', 4), S('Heal', 5), S('Damage', 6)] },
      2: null, 3: null,
    },
  },
  // The weakling Laedina's 6th side brings in.
  recruit: {
    name: 'Recruit', role: 'Weakling', tag: 'R', color: '#5d6670', portrait: null,
    levels: {
      1: { hp: 4, die: 'd6', mods: [], sides: [S('Blank', 0), S('Blank', 0), S('Damage', 1), S('Damage', 1), S('Shield', 1), S('Damage', 2)] },
      2: null, 3: null,
    },
  },
};

// Hero modifiers (items carry the same kinds):
//   { type: 'bonus', value: n }   +n to any side that isn't Blank
//   { type: 'advantage' }         throw 2 dice, keep the better side
//   { type: 'explode' }           landing on the last side throws again and adds that side's value
// Monster dice are plain numbers: the number is the damage, plus any 'bonus'.

// Items are meant to be big. One item should change how a hero plays.
const ITEMS = {
  twinFang: {
    name: 'Twin Fang',
    desc: 'Throw 2 dice and keep the better side.',
    mods: [{ type: 'advantage' }],
  },
  // Ideas for later, not wired in yet:
  // phoenixFeather: revive this hero once when they die (needs an 'onDeath' hook)
  // warBanner: every frontline hero gets +1 (needs party-wide auras)
};

// Starting party. row: 'front' | 'back'. The player rearranges before each fight.
const STARTING_PARTY = [
  { hero: 'laedina', level: 1, row: 'front', items: [] },
  { hero: 'blade',   level: 1, row: 'front', items: ['twinFang'] },
  { hero: 'brute',   level: 1, row: 'front', items: [] },
  { hero: 'archer',  level: 1, row: 'back',  items: [] },
  { hero: 'mage',    level: 1, row: 'back',  items: [] },
];

// Party limits: 1 to 12 heroes, at most 6 per row, and the backline can't outnumber the frontline.
const ROW_SIZE = 6;
const PARTY_MAX = 12;

// Monster pool. Two are picked at random per fight and labelled A and B.
const MONSTERS = [
  { name: 'Goblin',   maxHp: 14, die: 'd6', mods: [] },
  { name: 'Skeleton', maxHp: 16, die: 'd6', mods: [{ type: 'bonus', value: 1 }] },
  { name: 'Ogre',     maxHp: 24, die: 'd8', mods: [{ type: 'bonus', value: 1 }] },
  { name: 'Cultist',  maxHp: 12, die: 'd8', mods: [] },
  { name: 'Slime',    maxHp: 20, die: 'd6', mods: [] },
  { name: 'Wolf',     maxHp: 13, die: 'd6', mods: [{ type: 'bonus', value: 1 }] },
];

const REROLLS_PER_TURN = 2;

// Consumables live in the party bag (the Items button). Using one costs no die.
const CONSUMABLES = {
  healthPotion: {
    name: 'Health Potion',
    desc: 'Heal one hero for 5 HP. Can\'t bring back the dead.',
    icon: '♥',
    target: 'hero',
    effect: { type: 'heal', value: 5 },
  },
};

// What the bag holds at the start of a run.
const STARTING_BAG = { healthPotion: 3 };
