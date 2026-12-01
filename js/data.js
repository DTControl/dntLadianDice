// LadianDice — game data.
// Everything the rules need lives here as plain data, so new dice, heroes,
// monsters and items are added by editing this file, not the engine.

// Dice types. Add d4, d8, d12, custom-face dice etc. here.
// `faces` is optional: if set, the die rolls one of those values instead of 1..sides.
const DICE = {
  d4:  { sides: 4 },
  d6:  { sides: 6 },
  d8:  { sides: 8 },
  d10: { sides: 10 },
};

// Modifiers are the building blocks of the dice math. Heroes and items both carry them.
//   { type: 'bonus', value: n }       flat +n to the total
//   { type: 'extraRoll', count: n }   roll the die n more times and add them all
//   { type: 'explode' }               rolling the max face rolls again and adds (chains up to 3x)
// New mechanics (reroll 1s, multiply, pierce, shield, heal...) get a new type
// here and a case in dice.js -> rollWithMods().

// Items are meant to be big. One item should change how a hero plays.
const ITEMS = {
  twinFang: {
    name: 'Twin Fang',
    desc: 'Roll this hero\'s die twice and add both.',
    mods: [{ type: 'extraRoll', count: 1 }],
  },
  // Ideas for later, not wired in yet:
  // phoenixFeather: revive this hero once when they die (needs an 'onDeath' hook)
  // warBanner: every frontline hero gets +1 (needs party-wide auras)
};

// Starting party. row: 'front' | 'back'.
// Front row gets hit first. Back row is only targeted when the front row is empty.
const STARTING_HEROES = [
  { id: 'h1', name: 'Hero 1', role: 'Guard',  die: 'd6',  maxHp: 12, row: 'front', mods: [{ type: 'bonus', value: 1 }], items: [] },
  { id: 'h2', name: 'Hero 2', role: 'Blade',  die: 'd6',  maxHp: 9,  row: 'front', mods: [],                            items: ['twinFang'] },
  { id: 'h3', name: 'Hero 3', role: 'Brute',  die: 'd6',  maxHp: 11, row: 'front', mods: [{ type: 'bonus', value: 1 }], items: [] },
  { id: 'h4', name: 'Hero 4', role: 'Archer', die: 'd6',  maxHp: 7,  row: 'back',  mods: [{ type: 'explode' }],         items: [] },
  { id: 'h5', name: 'Hero 5', role: 'Mage',   die: 'd10', maxHp: 6,  row: 'back',  mods: [],                            items: [] },
];

// Party limits: up to 6 per row, 12 total.
const ROW_SIZE = 6;

// Monster pool. Two are picked at random per fight and labelled A and B.
const MONSTERS = [
  { name: 'Goblin',   maxHp: 20, die: 'd4',  mods: [{ type: 'bonus', value: 1 }] },
  { name: 'Skeleton', maxHp: 24, die: 'd6',  mods: [] },
  { name: 'Ogre',     maxHp: 34, die: 'd6',  mods: [{ type: 'bonus', value: 2 }] },
  { name: 'Cultist',  maxHp: 18, die: 'd8',  mods: [] },
  { name: 'Slime',    maxHp: 28, die: 'd4',  mods: [] },
  { name: 'Wolf',     maxHp: 20, die: 'd6',  mods: [{ type: 'bonus', value: 1 }] },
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

// How long a die tumbles before it lands (ms). Each hero lands a bit after the previous one.
const ROLL_MS = 900;
const ROLL_STAGGER_MS = 90;
