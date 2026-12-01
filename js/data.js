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

// Every side of every hero die. Copied from the "LadianDice Hero Dice" sheet:
// https://claude.ai/artifact/QFf1pdmX3oUbGV1ShckwDJ
// Index 0 is side 1. A d6 has 6 entries, a d10 has 10.
const HERO_DICE = {
  h1: [['Blank', 0], ['Shield', 2], ['Shield', 3], ['Damage', 2], ['Damage', 3], ['Shield', 5]],
  h2: [['Blank', 0], ['Damage', 1], ['Damage', 2], ['Damage', 3], ['Damage', 3], ['Damage', 5]],
  h3: [['Damage', 1], ['Damage', 2], ['Damage', 2], ['Damage', 3], ['Damage', 4], ['Damage', 6]],
  h4: [['Blank', 0], ['Damage', 1], ['Damage', 2], ['Damage', 2], ['Damage', 3], ['Damage', 3]],
  h5: [['Blank', 0], ['Heal', 2], ['Heal', 3], ['Shield', 2], ['Damage', 2], ['Damage', 3], ['Damage', 3], ['Damage', 4], ['Heal', 5], ['Damage', 6]],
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
// Front row gets hit first. Back row is only targeted when the front row is empty.
const STARTING_HEROES = [
  { id: 'h1', name: 'Hero 1', role: 'Guard',  die: 'd6',  maxHp: 12, row: 'front', mods: [],                    items: [] },
  { id: 'h2', name: 'Hero 2', role: 'Blade',  die: 'd6',  maxHp: 9,  row: 'front', mods: [],                    items: ['twinFang'] },
  { id: 'h3', name: 'Hero 3', role: 'Brute',  die: 'd6',  maxHp: 11, row: 'front', mods: [],                    items: [] },
  { id: 'h4', name: 'Hero 4', role: 'Archer', die: 'd6',  maxHp: 7,  row: 'back',  mods: [{ type: 'explode' }], items: [] },
  { id: 'h5', name: 'Hero 5', role: 'Mage',   die: 'd10', maxHp: 6,  row: 'back',  mods: [],                    items: [] },
];

// Party limits: 1 to 12 heroes, at most 6 per row, and the backline can't outnumber the frontline.
const ROW_SIZE = 6;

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
//   target: 'hero' = tap a living hero to use it on them
//   effect types: 'heal' (more later: 'revive', 'shield', 'rerollAll'...)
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
