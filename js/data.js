// LadianDice — game data.
//
// THIS FILE MIRRORS THE SHEET, row for row:
//   https://claude.ai/artifact/QFf1pdmX3oUbGV1ShckwDJ
// Tabs: Heroes, Monsters, Items, Rules, Key. Change the sheet, then copy the rows here
// (or ask Claude to "sync the sheet"). The code under "Build" turns these rows into
// what the game uses, so nothing else needs editing for a data change.

// ===== Heroes tab =====
// One row per hero per level.
// [Hero, Level, HP, Die, [Side 1 .. Side N], Role, In starting party, Item / modifier, Notes]
// A side is written "Action Value +Tag +Tag", e.g. "Shield 2 +Untargetable", or just "Blank".
// A level with no HP/Die/sides is "not designed yet".
const HERO_ROWS = [
  ['Laedina', 1, 12, 'd6', ['Blank', 'Shield 2 +Untargetable', 'Shield 3 +Untargetable', 'Damage 2 +Ranged', 'Damage 3 +Ranged', 'Shield 5 +Recruit'], 'Guard', 'Yes', null, 'Old notes said sides 4/5 do 1 and 2 ranged. Using 2 and 3 until confirmed.'],
  ['Laedina', 2, null, null, [], 'Guard', null, null, 'Design me: better dice than level 1'],
  ['Laedina', 3, null, null, [], 'Guard', null, null, null],
  ['Hero 2',  1, 9,  'd6',  ['Blank', 'Damage 1', 'Damage 2', 'Damage 3', 'Damage 3', 'Damage 5'], 'Blade', 'Yes', 'Twin Fang', null],
  ['Hero 3',  1, 11, 'd6',  ['Damage 1', 'Damage 2', 'Damage 2', 'Damage 3', 'Damage 4', 'Damage 6'], 'Brute', 'Yes', null, null],
  ['Hero 4',  1, 7,  'd6',  ['Blank', 'Damage 1', 'Damage 2', 'Damage 2', 'Damage 3', 'Damage 3'], 'Archer', 'Yes', 'Explode', null],
  ['Hero 5',  1, 6,  'd10', ['Blank', 'Heal 2', 'Heal 3', 'Shield 2', 'Damage 2', 'Damage 3', 'Damage 3', 'Damage 4', 'Heal 5', 'Damage 6'], 'Mage', 'Yes', null, null],
  ['Recruit', 1, 4,  'd6',  ['Blank', 'Blank', 'Damage 1', 'Damage 1', 'Shield 1', 'Damage 2'], 'Weakling', 'No', null, 'Joins when Laedina lands side 6'],
];

// ===== Monsters tab =====
// [Monster, Type, HP min, HP max, Die, Damage bonus, First fight, Notes]
// HP is rolled between min and max each time the monster shows up.
const MONSTER_ROWS = [
  ['Goblin',   'Grunt', 12, 16, 'd6', 0, 1, null],
  ['Skeleton', 'Grunt', 14, 18, 'd6', 1, 1, null],
  ['Wolf',     'Grunt', 11, 15, 'd6', 1, 1, null],
  ['Cultist',  'Grunt', 10, 14, 'd8', 0, 1, null],
  ['Slime',    'Grunt', 17, 23, 'd6', 0, 1, null],
  ['Ogre',     'Elite', 22, 28, 'd8', 1, 3, 'Only shows up from fight 3'],
];

// ===== Items tab =====
// [Item, Kind, Effect, Value, Starts with, Notes]
//   Equip: "Starts with" = the hero who holds it.   Consumable: "Starts with" = how many in the bag.
const ITEM_ROWS = [
  ['Twin Fang',     'Equip',      'Advantage', null, 'Hero 2', 'Throw 2 dice, keep the better side'],
  ['Health Potion', 'Consumable', 'Heal',      5,    3,        null],
];

// ===== Rules tab =====
const RULES = {
  rerollsPerTurn: 2,
  monstersPerFight: 2,
  monsterHpGrowth: 0.20,     // per fight after the first
  maxParty: 12,
  maxPerRow: 6,              // and the backline can never outnumber the frontline
  healBetweenFights: true,
  deadStayDead: true,
};

// ===== Key tab (what the words mean) =====
const ACTIONS = {
  Damage: { target: 'monster', color: '#efe8d8', ink: '#9e2f1f' },
  Shield: { target: 'hero',    color: '#cfe0f2', ink: '#1f4f8a' }, // blocks damage until your next turn
  Heal:   { target: 'hero',    color: '#d3ecd5', ink: '#256b35' },
  Blank:  { target: null,      color: '#8f979c', ink: '#5a6166' },
};
const TAGS = {
  untargetable: { label: 'Untargetable', short: 'U', desc: 'Target can\'t be attacked this turn.' },
  recruit:      { label: 'Recruit',      short: '+', desc: 'A Recruit joins the party (max 12).' },
  ranged:       { label: 'Ranged',       short: 'R', desc: 'Ranged attack (matters once monsters have a back row).' },
};
// Hero modifiers, from the "Item / modifier" column (items carry the same kinds).
const MODIFIERS = {
  Explode: { type: 'explode' },            // last side throws again and adds that side's number
  Advantage: { type: 'advantage' },        // throw 2 dice, keep the better side
};

// Dice shapes the tray can throw.
const DICE = { d6: { sides: 6 }, d8: { sides: 8 }, d10: { sides: 10 } };

// Looks only (not in the sheet): portrait color and image per hero. Drop images in art/.
const HERO_LOOKS = {
  'Laedina': { color: '#6d4fa3', portrait: null },
  'Hero 2':  { color: '#a14a3a', portrait: null },
  'Hero 3':  { color: '#8a6a2e', portrait: null },
  'Hero 4':  { color: '#3f7a52', portrait: null },
  'Hero 5':  { color: '#356f9e', portrait: null },
  'Recruit': { color: '#5d6670', portrait: null },
};

// ===================================================================
// Build: turns the rows above into the shapes the game uses. No data below this line.
// ===================================================================

const keyOf = name => name.toLowerCase().replace(/[^a-z0-9]/g, '');
const tagOf = name => name.startsWith('Hero ') ? 'H' + name.slice(5) : name === 'Recruit' ? 'R' : name.slice(0, 3);

// "Shield 2 +Untargetable" -> { action: 'Shield', value: 2, tags: ['untargetable'] }
function parseSide(text) {
  const parts = String(text).trim().split(/\s+/);
  const action = parts[0];
  if (!ACTIONS[action]) console.warn(`Unknown action "${action}" in side "${text}"`);
  const value = parts[1] && !parts[1].startsWith('+') ? Number(parts[1]) : 0;
  const tags = parts.filter(p => p.startsWith('+')).map(p => p.slice(1).toLowerCase());
  for (const t of tags) if (!TAGS[t]) console.warn(`Unknown tag "+${t}" in side "${text}"`);
  return { action, value, tags };
}

const ITEMS = {};
const CONSUMABLES = {};
const STARTING_BAG = {};
for (const [name, kind, effect, value, starts, notes] of ITEM_ROWS) {
  const key = keyOf(name);
  if (kind === 'Equip') {
    ITEMS[key] = { name, desc: notes || effect, mods: MODIFIERS[effect] ? [MODIFIERS[effect]] : [], holder: starts };
  } else {
    CONSUMABLES[key] = { name, desc: notes || `${effect} ${value ?? ''}`.trim(), icon: effect === 'Heal' ? '♥' : '◆', target: 'hero', effect: { type: effect.toLowerCase(), value } };
    if (effect === 'Heal' && !notes) CONSUMABLES[key].desc = `Heal one hero for ${value} HP. Can't bring back the dead.`;
    STARTING_BAG[key] = Number(starts) || 0;
  }
}
const itemKeyByName = Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [v.name, k]));

const HEROES = {};
for (const [name, level, hp, die, sides, role, start, mod, notes] of HERO_ROWS) {
  const key = keyOf(name);
  const looks = HERO_LOOKS[name] || { color: '#5d6670', portrait: null };
  HEROES[key] = HEROES[key] || { name, role, tag: tagOf(name), color: looks.color, portrait: looks.portrait, start: false, items: [], levels: { 1: null, 2: null, 3: null }, notes: {} };
  const h = HEROES[key];
  h.notes[level] = notes;
  if (!hp || !die || !sides.length) continue; // not designed yet
  const mods = [];
  for (const m of String(mod || '').split(',').map(s => s.trim()).filter(Boolean)) {
    if (MODIFIERS[m]) mods.push(MODIFIERS[m]);
    else if (/^Bonus\s*\+?\d+$/i.test(m)) mods.push({ type: 'bonus', value: Number(m.match(/\d+/)[0]) });
    else if (itemKeyByName[m] && level === 1) h.items.push(itemKeyByName[m]);
  }
  h.levels[level] = { hp, die, mods, sides: sides.map(parseSide) };
  if (level === 1 && start === 'Yes') h.start = true;
}

// Starting party: everyone marked "Yes", first 3 in front. The player rearranges before each fight.
const STARTING_PARTY = Object.entries(HEROES).filter(([, h]) => h.start)
  .map(([key, h], i) => ({ hero: key, level: 1, row: i < 3 ? 'front' : 'back', items: [...h.items] }));

const MONSTERS = MONSTER_ROWS.map(([name, type, hpMin, hpMax, die, bonus, firstFight, notes]) => ({
  name, type, hpMin, hpMax, die, firstFight, notes, mods: bonus ? [{ type: 'bonus', value: bonus }] : [],
}));

const REROLLS_PER_TURN = RULES.rerollsPerTurn;
const ROW_SIZE = RULES.maxPerRow;
const PARTY_MAX = RULES.maxParty;
