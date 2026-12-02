// LadianDice — game data.
//
// THIS FILE MIRRORS THE SHEET, row for row:
//   https://claude.ai/artifact/QFf1pdmX3oUbGV1ShckwDJ
// Tabs: Heroes, Monsters, Items, Rules, Key. Change the sheet, then copy the rows here
// (or ask Claude to "sync the sheet"). The code under "Build" turns these rows into
// what the game uses, so nothing else needs editing for a data change.

// ===== Heroes tab =====
// One row per hero per level. Heroes level up (1/2/3), reroll, keep dice, and have a face card.
// [Hero, Level, HP, Die, [Side 1 .. Side N], Role, In starting party, Item / modifier, Notes]
// A side is "Action Value +Tag", e.g. "Shield 2 +Untargetable", or natural phrases the Key tab lists:
// "Ranged 2 damage", "Untargetable", "Recruit SGE member", "Blank".
// A level with no HP/Die/sides is "not designed yet".
const HERO_ROWS = [
  ['Laedina', 1, 8, 'd6', ['Blank', 'Untargetable', 'Untargetable', 'Ranged 2 damage', 'Ranged 3 Damage', 'Recruit SGE member'], 'Ranger / Commander', 'Yes', null, 'Full name Laedina Lolar. Ultimate: Recruit SGE member.'],
  ['Laedina', 2, null, null, [], 'Ranger / Commander', null, null, 'Design me: better dice than level 1'],
  ['Laedina', 3, null, null, [], 'Ranger / Commander', null, null, null],
  ['Akuma', 1, 12, 'd6', ['Shield 2 +Fire', 'Damage 4 +Fire', 'Shield 2 +Fire', 'Damage 4 +Fire', 'Damage 4 +Fire', 'Rage'], 'Brawler / Fire Elemental', 'No', null, 'Fire punches leave 1 Burn per hit (stacks). Fire shield also blocks all Fire damage. Ultimate: Rage.'],
  ['Akuma', 2, null, null, [], 'Brawler / Fire Elemental', null, null, 'Design me: better dice than level 1'],
  ['Akuma', 3, null, null, [], 'Brawler / Fire Elemental', null, null, null],
  ['Gideon', 1, 7, 'd10', ['Confuse', 'Ranged 2 damage +Evil', 'Ranged 2 damage +Evil', 'Ranged 2 damage +Evil', 'Empower 1', 'Empower 1', 'Empower 1', 'Empower 1', 'Blank', 'Blank'], 'Caster', 'No', null, 'Full name Gideon Starlight. Ultimate: Confuse. Evil orb = ranged magic attack. Empower = +1 to an ally\'s attack die. HP 7 is a placeholder.'],
  ['Gideon', 2, null, null, [], 'Caster', null, null, 'Design me: better dice than level 1'],
  ['Gideon', 3, null, null, [], 'Caster', null, null, null],
  ['Stinger', 1, 12, 'd6', ['Damage 2', 'Shield 3', 'Shield 3', 'Retribution', 'Damage 2', 'Taunt'], 'Barbarian / Knight', 'No', null, 'Ultimate: Retribution (reflects the damage he takes back at the attacker for 2 turns). Taunt: a monster must attack him. Sides placed to match the user\'s die layout.'],
  ['Stinger', 2, null, null, [], 'Barbarian / Knight', null, null, 'Design me: better dice than level 1'],
  ['Stinger', 3, null, null, [], 'Barbarian / Knight', null, null, null],
  ['Balasar', 1, 10, 'd6', ['Blank', 'Colossus 5', 'Heal 2', 'Divine Heal 6', 'Blank', 'Heal 2'], 'Healer / Knight', 'No', null, 'Ultimate: Divine Heal (heal 6 + Regen 3: heals 3, 2, 1 at the start of the next turns). Colossus 5 = hammer attack that can only hit the enemy with the most HP. HP 10 is a placeholder. Sides placed to match the user\'s die layout.'],
  ['Balasar', 2, null, null, [], 'Healer / Knight', null, null, 'Design me: better dice than level 1'],
  ['Balasar', 3, null, null, [], 'Healer / Knight', null, null, null],
  ['Hero 2',  1, 9,  'd6',  ['Blank', 'Damage 1', 'Damage 2', 'Damage 3', 'Damage 3', 'Damage 5'], 'Blade', 'No', 'Twin Fang', 'Placeholder hero, offered as a pick after fight 1'],
  ['Hero 3',  1, 11, 'd6',  ['Damage 1', 'Damage 2', 'Damage 2', 'Damage 3', 'Damage 4', 'Damage 6'], 'Brute', 'No', null, 'Placeholder hero, offered as a pick after fight 1'],
  ['Hero 4',  1, 7,  'd6',  ['Blank', 'Damage 1 +Ranged', 'Damage 2 +Ranged', 'Damage 2 +Ranged', 'Damage 3 +Ranged', 'Damage 3 +Ranged'], 'Archer', 'No', 'Explode', 'Placeholder hero, offered as a pick after fight 1'],
  ['Hero 5',  1, 6,  'd10', ['Blank', 'Heal 2', 'Heal 3', 'Shield 2', 'Damage 2 +Ranged', 'Damage 3 +Ranged', 'Damage 3 +Ranged', 'Damage 4 +Ranged', 'Heal 5', 'Damage 6 +Ranged'], 'Mage', 'No', null, 'Placeholder hero, offered as a pick after fight 1'],
];

// ===== Pawns tab =====
// Pawns and special pawns: no levels, no rerolls. They come from pools (Starter, SGE, ...).
// Chance = weight inside the pool, as a percent: the five SGE pawns are 18 each (90%), SGE Special 10%.
// [Name, Category (Pawn / Special pawn), Pool, Chance, HP, Die, [Side 1 .. Side 6], Notes]
const PAWN_ROWS = [
  ['Recruit',      'Pawn',         'Starter', 1,  4, 'd6', ['Blank', 'Blank', 'Damage 1', 'Damage 1', 'Shield 1', 'Damage 2'], 'Placeholder weakling. The run\'s 2 starting pawns are drawn from pool Starter.'],
  ['SGE Recruit',  'Pawn',         'SGE',     18, 3, 'd6', ['Blank', 'Blank', 'Blank', 'Shield 1', 'Shield 1', 'Damage 1'], 'You listed 5 sides; the 6th is a 3rd Blank. Change it here.'],
  ['Blue Skirt 1', 'Pawn',         'SGE',     18, 4, 'd6', ['Shield 1', 'Shield 1', 'Shield 1', 'Damage 1', 'Damage 1', 'Heal 2'], 'Name comes with the portrait (SGE_PORTRAITS).'],
  ['Blue Skirt 2', 'Pawn',         'SGE',     18, 4, 'd6', ['Shield 1', 'Shield 1', 'Shield 1', 'Heal 2', 'Heal 2', 'Heal 2'], 'Name comes with the portrait.'],
  ['Red Skirt 1',  'Pawn',         'SGE',     18, 5, 'd6', ['Shield 2', 'Shield 2', 'Shield 2', 'Damage 1', 'Damage 1', 'Heal 5'], 'Name comes with the portrait (SGE_PORTRAITS).'],
  ['Red Skirt 2',  'Pawn',         'SGE',     18, 5, 'd6', ['Shield 2', 'Shield 2', 'Shield 2', 'Damage 2', 'Damage 2', 'Heal 3'], 'Name comes with the portrait.'],
  ['SGE Special',  'Special pawn', 'SGE',     10, 7, 'd6', ['Blank', 'Damage 2', 'Damage 2', 'Shield 2', 'Heal 2', 'Ranged 3 damage'], 'Placeholder. Will become a set of named characters with their own dice and abilities.'],
];

// ===== SGE names =====
// Every portrait has its own fixed name. Grids are cut into art/sge/ (recruit_01..15, blue_01..30, red_01..15)
// and read left to right, top to bottom, one line per grid row. Boys have boys' names. Rename freely.
// In game: "Blue Skirt Elodie" / "Red Skirt Corvin" / "Recruit Adela" on cards, just "Elodie" on the board.
const SGE_PORTRAITS = {
  recruit: [
    'Elodie', 'Matthias', 'Linnea', 'Liesel', 'Rosalind',
    'Mirela', 'Leopold', 'Jadwiga', 'Fiora', 'Piotr',
    'Seraphine', 'Helena', 'Katarina', 'Vesna', 'Casimir',
  ],
  blue: [
    'Adela', 'Soren', 'Dorota', 'Margot', 'Rosamund', 'Petra',
    'Theodora', 'Greta', 'Darian', 'Clementine', 'Zofia', 'Odette',
    'Jarek', 'Ingrid', 'Giselle', 'Gideon', 'Tobias', 'Beatrix',
    'Rafael', 'Ottilie', 'Lucienne', 'Aldric', 'Lorenz', 'Brigitte',
    'Bastian', 'Amalia', 'Viktor', 'Juliette', 'Henrik', 'Noemi',
  ],
  red: [
    'Estelle', 'Anselm', 'Marisol', 'Ysolde', 'Freya',
    'Dagny', 'Oren', 'Florian', 'Celestine', 'Annika',
    'Corvin', 'Ilse', 'Emeric', 'Wendel', 'Sabine',
  ],
};
const SGE_TITLES = { recruit: 'Recruit', blue: 'Blue Skirt', red: 'Red Skirt' };
const sgePics = set => SGE_PORTRAITS[set].map((name, i) =>
  ({ img: `art/sge/${set}_${String(i + 1).padStart(2, '0')}.png`, name, title: SGE_TITLES[set] }));

// ===== Monsters tab =====
// [Monster, Type, Row, HP min, HP max, Die, Damage bonus, First fight, Notes]
// HP is rolled between min and max each time the monster shows up.
// Row: Back-row monsters can only be hit by Ranged sides (unless the front row is empty).
const MONSTER_ROWS = [
  ['Goblin',   'Grunt', 'Front', 12, 16, 'd6', 0, 1, null],
  ['Skeleton', 'Grunt', 'Front', 14, 18, 'd6', 1, 1, null],
  ['Wolf',     'Grunt', 'Front', 11, 15, 'd6', 1, 1, null],
  ['Cultist',  'Grunt', 'Back',  10, 14, 'd8', 0, 1, null],
  ['Slime',    'Grunt', 'Front', 17, 23, 'd6', 0, 1, null],
  ['Ogre',     'Elite', 'Front', 22, 28, 'd8', 1, 3, 'Only shows up from fight 3'],
];

// ===== Run tab =====
// Acts: [Act, Area, Fights (unused now, the map decides), Monsters per fight (one number, or one per fight in the act), Monster HP x, Monster damage +]
// Events: [Act, After fight, Event].
const ACT_ROWS = [
  [1, 'The Broken March', 4, '1,2,2,2', 0.5, -1],
  [2, 'TBD',              4, '2',       1.0,  0],
  [3, 'TBD',              4, '2',       1.3,  1],
];
// Map: [Act, Node, Step (left to right), Lane (1 top .. 3 bottom), Type (Fight / Event / Camp / Boss), Goes to]
// You start at step 1 and pick a node linked from where you are. Beating the Boss ends the act.
const MAP_ROWS = [
  [1, 'A', 1, 2, 'Fight', 'B,C'], [1, 'B', 2, 1, 'Fight', 'D'], [1, 'C', 2, 3, 'Event', 'D,E'],
  [1, 'D', 3, 1, 'Camp', 'F'],    [1, 'E', 3, 3, 'Fight', 'F'], [1, 'F', 4, 2, 'Boss', ''],
  [2, 'A', 1, 2, 'Fight', 'B,C'], [2, 'B', 2, 1, 'Event', 'D'], [2, 'C', 2, 3, 'Fight', 'D,E'],
  [2, 'D', 3, 1, 'Fight', 'F'],   [2, 'E', 3, 3, 'Camp', 'F'],  [2, 'F', 4, 2, 'Boss', ''],
  [3, 'A', 1, 2, 'Fight', 'B,C'], [3, 'B', 2, 1, 'Fight', 'D'], [3, 'C', 2, 3, 'Event', 'D,E'],
  [3, 'D', 3, 1, 'Camp', 'F'],    [3, 'E', 3, 3, 'Fight', 'F'], [3, 'F', 4, 2, 'Boss', ''],
];
const EVENT_ROWS = [
  [1, 1, 'Choose a hero (1 of 3)'],
];

// ===== Items tab =====
// [Item, Kind, Effect, Value, Starts with, Notes]
//   Equip: "Starts with" = the hero who holds it.   Consumable: "Starts with" = how many in the bag.
const ITEM_ROWS = [
  ['Twin Fang',     'Equip',      'Advantage', null, 'Hero 2', 'Throw 2 dice, keep the better side'],
  ['Health Potion', 'Consumable', 'Heal',      5,    3,        null],
  ['Healing Salve', 'Consumable', 'Heal',      3,    0,        'Heal 3 to a hero.'],
  ['Steel Die',     'Consumable', 'Boost',     1,    0,        '+1 to one rolled die.'],
  ['Tactical Plan', 'Consumable', 'Reroll',    1,    0,        'Reroll 1 extra time this turn.'],
];
// Rewards after a won fight: pick 1 of 3 consumables.

// ===== Rules tab =====
const RULES = {
  rerollsPerTurn: 2,
  monstersPerFight: 2,
  monsterHpGrowth: 0.20,     // per fight after the first one of each act (on top of the act's HP x)
  maxParty: 9,
  maxPerRow: 3,              // 3x3 grid: Frontline, Midline, Backline. No row can have more people than the frontline
  healBetweenFights: true,
  deadStayDead: true,
  startingHero: 'Laedina',
  startingPawns: 2,          // drawn from pool Starter
  pawnsCanReroll: false,
};

// ===== Key tab (what the words mean) =====
const ACTIONS = {
  Damage:       { target: 'monster', color: '#efe8d8', ink: '#9e2f1f' }, // front row only, unless +Ranged
  Shield:       { target: 'hero',    color: '#cfe0f2', ink: '#1f4f8a' }, // blocks damage until your next turn
  Heal:         { target: 'hero',    color: '#d3ecd5', ink: '#256b35' },
  Untargetable: { target: 'hero',    color: '#e3d6f2', ink: '#5b3a8c' }, // target can't be attacked this turn
  Recruit:      { target: null,      color: '#f2e2b8', ink: '#7a5512' }, // instant: a pawn from the pool joins
  Empower:      { target: 'hero',    color: '#f2dfa8', ink: '#8a5a12' }, // +N to an ally's unused attack die
  Confuse:      { target: 'monster', color: '#e7c8f2', ink: '#5b2a86' }, // that monster's next attack hits itself
  DivineHeal:   { target: 'hero',    color: '#d3ecd5', ink: '#1d3a6b' }, // heal N and Regen 3
  Colossus:     { target: 'monster', color: '#efe8d8', ink: '#1d3a6b' }, // attack, only the enemy with the most HP
  Retribution:  { target: null,      color: '#d8d4cc', ink: '#5a1a14' }, // instant: reflect the damage he takes for 2 turns
  Taunt:        { target: 'monster', color: '#e8c8c0', ink: '#7a1a14' }, // that monster must attack him
  Rage:         { target: null,      color: '#f4c9a8', ink: '#8a2412' }, // instant: next attack x3 and hits the whole column
  Blank:        { target: null,      color: '#8f979c', ink: '#5a6166' },
};
// Which face a side shows. Standard face names: blank, untargetable, recruit, sword_N, bow_N, shield_N, heal_N (N 1-6).
// A hero with a dieStyle (HERO_LOOKS) uses art/dice/<style>/<name>.png when it exists; everyone else
// (and any face a style lacks) uses the plain Retro Dice kit faces in art/dice/. No match = the old drawn face.
const KIT_FACE = { blank: 'blank', untargetable: 'untargetable_U', recruit: 'recruit' };
function faceName(sd) {
  if (!sd) return null;
  const n = sd.value, num = base => (n >= 1 && n <= 6 ? `${base}_${n}` : null);
  switch (sd.action) {
    case 'Blank': return 'blank';
    case 'Untargetable': return 'untargetable';
    case 'Recruit': return 'recruit';
    case 'Rage': return 'rage';
    case 'Confuse': return 'confuse';
    case 'Retribution': return 'retribution';
    case 'DivineHeal': return 'divine_heal';
    case 'Colossus': return 'colossus';
    case 'Taunt': return 'taunt';
    case 'Empower': return num('empower');
    case 'Damage': return num((sd.tags || []).includes('ranged') ? 'bow' : 'sword');
    case 'Shield': return num('shield');
    case 'Heal': return num('heal');
  }
  return null;
}
// d10 styles whose faces are kites on a transparent square (drawn on the d10 template).
const KITE_STYLES = new Set(['gideon']);
function faceArt(sd, style) {
  const name = faceName(sd);
  if (!name) return null;
  for (const st of String(style || '').split(',').filter(Boolean)) // "laedina_card,laedina": first style that has the face
    if (typeof ART_DATA !== 'undefined' && ART_DATA[`art/dice/${st}/${name}.png`]) return `art/dice/${st}/${name}.png`;
  return `art/dice/${KIT_FACE[name] || name}.png`;
}
// Monster dice: plain numbered faces (the number is the damage).
function monsterFaceArt(n) { return n >= 1 && n <= 6 ? `art/dice/damage_${n}.png` : null; }
const TAGS = {
  untargetable: { label: 'Untargetable', short: 'U', desc: 'Target can\'t be attacked this turn.' },
  ranged:       { label: 'Ranged',       short: 'R', desc: 'Works from the backline and can hit monsters in the back row.' },
};
// ===== Elements (Key tab) =====
// An attack can carry one element, written as a tag: "Damage 4 +Fire". A Shield with an element
// ("Shield 2 +Fire") also blocks ALL damage of that element until your next turn.
const ELEMENTS = {
  Fire:     'Burns. Each Fire hit adds 1 Burn; a burning target takes its Burn as damage every turn, and it stacks.',
  Air:      'Wind and lightning: fast strikes that push and knock things around.',
  Water:    'Waves and ice: soaks, slows and washes effects away.',
  Poison:   'Lingers and weakens, eating at the target over time.',
  Heavenly: 'Holy light: strong against evil, and it can protect and restore.',
  Evil:     'Dark, cursed power: drains, frightens and corrupts.',
  Special:  'Fits no element. Unique tricks that only follow their own rules.',
};
for (const [el, desc] of Object.entries(ELEMENTS)) TAGS[el.toLowerCase()] = { label: el, short: el[0], desc, element: true };
const elementOf = sd => { const t = (sd && sd.tags || []).find(t => TAGS[t] && TAGS[t].element); return t ? TAGS[t].label : null; };
// Hero modifiers, from the "Item / modifier" column (items carry the same kinds).
const MODIFIERS = {
  Explode: { type: 'explode' },            // last side throws again and adds that side's number
  Advantage: { type: 'advantage' },        // throw 2 dice, keep the better side
};

// Item icons (pixel sprites from js/look.js).
const ITEM_LOOKS = { 'Health Potion': 'potion', 'Healing Salve': 'salve', 'Steel Die': 'die', 'Tactical Plan': 'scroll', 'Twin Fang': 'fang' };

// Dice shapes the tray can throw.
const DICE = { d6: { sides: 6 }, d8: { sides: 8 }, d10: { sides: 10 } };

// Looks only (not in the sheet): portrait color and image per hero. Drop images in art/.
// Stand-in art cut from the mockup: art/laedina.png, art/recruit-a.png, art/recruit-b.png.
const HERO_LOOKS = {
  // Card art is picked up from art/heroes/<name>/art.jpg (9:16, no text): the card draws name, stats and dice on top.
  // fullName: shown on the card. ultimate: the side shown in the emblem next to the name (her signature move).
  'Laedina': { color: '#1f5a32', fullName: 'Laedina Lolar', portrait: 'art/laedina.png', dieStyle: 'laedina', ultimate: 'Recruit SGE member' },
  'Akuma':   { color: '#8a2412', fullName: 'Akuma', portrait: 'art/akuma.png', dieStyle: 'akuma', ultimate: 'Rage' },
  'Gideon':  { color: '#5b2a86', fullName: 'Gideon Starlight', portrait: 'art/gideon.png', dieStyle: 'gideon', ultimate: 'Confuse' },
  'Stinger': { color: '#5f5c57', fullName: 'Stinger', portrait: 'art/stinger.png', dieStyle: 'stinger', ultimate: 'Retribution' },
  'Balasar': { color: '#23346b', fullName: 'Balasar', portrait: 'art/balasar.png', dieStyle: 'balasar', ultimate: 'Divine Heal 6' },
  'Hero 2':  { color: '#a14a3a', portrait: null },
  'Hero 3':  { color: '#8a6a2e', portrait: null },
  'Hero 4':  { color: '#3f7a52', portrait: null },
  'Hero 5':  { color: '#356f9e', portrait: null },
  'Recruit':     { color: '#5d6670', portrait: ['art/recruit-a.png', 'art/recruit-b.png'] },
  // SGE: blue-and-white dice. A summon picks one portrait (and a matching name) from its set.
  'SGE Recruit':  { color: '#2c4a8c', portrait: 'art/sge/recruit_01.png', pics: sgePics('recruit'), dieStyle: 'sge', group: 'SGE' },
  'Blue Skirt 1': { color: '#2c4a8c', portrait: 'art/sge/blue_01.png', pics: sgePics('blue'), dieStyle: 'sge', group: 'SGE' },
  'Blue Skirt 2': { color: '#2c4a8c', portrait: 'art/sge/blue_08.png', pics: sgePics('blue'), dieStyle: 'sge', group: 'SGE' },
  'Red Skirt 1':  { color: '#8c2c2c', portrait: 'art/sge/red_01.png', pics: sgePics('red'), dieStyle: 'sge', group: 'SGE' },
  'Red Skirt 2':  { color: '#8c2c2c', portrait: 'art/sge/red_02.png', pics: sgePics('red'), dieStyle: 'sge', group: 'SGE' },
  'SGE Special':  { color: '#9a7a2a', portrait: 'art/cards/sge_palace.jpg', dieStyle: 'sge', group: 'SGE' },
};

// ===================================================================
// Build: turns the rows above into the shapes the game uses. No data below this line.
// ===================================================================

const keyOf = name => name.toLowerCase().replace(/[^a-z0-9]/g, '');
const tagOf = name => {
  if (name.startsWith('Hero ')) return 'H' + name.slice(5);
  const words = name.split(' ');
  return words.length > 1 ? words.map(w => w[0]).join('').toUpperCase() : name.slice(0, 3);
};

// Turns a side's text into { action, value, tags, pool }. Accepts:
//   "Shield 2 +Untargetable"  "Damage 3 +Ranged"  "Ranged 2 damage"  "Untargetable"  "Recruit SGE member"  "Blank"
const ACTION_NAMES = Object.fromEntries(Object.keys(ACTIONS).map(a => [a.toLowerCase(), a]));
function parseSide(text) {
  const raw = String(text).trim();
  const words = raw.split(/\s+/);
  const tags = words.filter(p => p.startsWith('+')).map(p => p.slice(1).toLowerCase());
  const body = words.filter(p => !p.startsWith('+')).join(' ');
  let m;
  if ((m = body.match(/^ranged\s+(\d+)\s*damage$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', ...tags])] };
  if ((m = body.match(/^divine\s+heal\s+(\d+)$/i))) return { action: 'DivineHeal', value: Number(m[1]), regen: 3, tags };
  if ((m = body.match(/^recruit\s+(.+?)(\s+members?)?$/i))) return { action: 'Recruit', value: 0, tags, pool: poolName(m[1]) };
  const [first, num] = body.split(' ');
  const action = ACTION_NAMES[(first || '').toLowerCase()];
  if (!action) console.warn(`Unknown action in side "${raw}"`);
  for (const t of tags) if (!TAGS[t]) console.warn(`Unknown tag "+${t}" in side "${raw}"`);
  return { action: action || 'Blank', value: num ? Number(num) : 0, tags };
}
function poolName(s) {
  const want = s.trim().toLowerCase();
  const pools = [...new Set(PAWN_ROWS.map(r => r[2]))];
  return pools.find(p => p.toLowerCase() === want) || (console.warn(`Unknown pool "${s}"`), s.trim());
}

const ITEMS = {};
const CONSUMABLES = {};
const STARTING_BAG = {};
for (const [name, kind, effect, value, starts, notes] of ITEM_ROWS) {
  const key = keyOf(name);
  if (kind === 'Equip') {
    ITEMS[key] = { name, icon: ITEM_LOOKS[name] || 'fang', desc: notes || effect, mods: MODIFIERS[effect] ? [MODIFIERS[effect]] : [], holder: starts };
  } else {
    CONSUMABLES[key] = { name, desc: notes || `${effect} ${value ?? ''}`.trim(), icon: ITEM_LOOKS[name] || 'potion', target: effect === 'Reroll' ? null : 'hero', effect: { type: effect.toLowerCase(), value } };
    if (effect === 'Heal' && !notes) CONSUMABLES[key].desc = `Heal one hero for ${value} HP. Can't bring back the dead.`;
    STARTING_BAG[key] = Number(starts) || 0;
  }
}
const itemKeyByName = Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [v.name, k]));

// Standard per-hero art folder: art/heroes/<key>/{art.jpg, emblem.png, badge.png, die.png}.
function heroArt(key, looks) {
  const has = f => typeof ART_DATA !== 'undefined' && ART_DATA[`art/heroes/${key}/${f}`] ? `art/heroes/${key}/${f}` : null;
  return { card: looks.card || has('art.jpg') || has('art.png'), emblem: looks.emblem || has('emblem.png'), badge: looks.badge || has('badge.png'), cardDie: looks.cardDie || has('die.png'), cardStyle: [looks.cardStyle, looks.dieStyle].filter(Boolean).join(',') || null };
}

// Roles: what each one means (shown on the hero card). A hero can have several: "Ranger / Commander".
const ROLES = {
  Ranger:    'Tricky to hit, and can target the backline.',
  Commander: 'Summons and controls units that empower them.',
  Brawler:   'Fights up close from the frontline, trading heavy hits.',
  Healer:    'Keeps the party standing: heals and restores allies.',
  Barbarian: 'Raw fury on the frontline: hits back hard and shrugs off pain.',
  Knight:    'A protector: shields the party and draws enemy attacks onto himself.',
  Caster:    'Casts magic from any row: spells, curses and boosts for allies.',
  'Fire Elemental': 'Wields fire: their attacks carry the Fire element and leave enemies burning.',
};

const HEROES = {};
for (const [name, level, hp, die, sides, role, start, mod, notes] of HERO_ROWS) {
  const key = keyOf(name);
  const looks = HERO_LOOKS[name] || { color: '#5d6670', portrait: null };
  HEROES[key] = HEROES[key] || { name, role, category: 'Hero', tag: tagOf(name), color: looks.color, fullName: looks.fullName || name, ultimate: looks.ultimate || null, portrait: looks.portrait, ...heroArt(key, looks), dieStyle: looks.dieStyle || null, start: false, items: [], levels: { 1: null, 2: null, 3: null }, notes: {} };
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

// Pawns live in the same HEROES map (one "level", no rerolls), grouped by pool.
const POOLS = {};
for (const [name, category, pool, chance, hp, die, sides, notes] of PAWN_ROWS) {
  const key = keyOf(name);
  const looks = HERO_LOOKS[name] || { color: category === 'Special pawn' ? '#8a6a2e' : '#5d6670', portrait: null };
  HEROES[key] = { name, role: category, category, pool, tag: tagOf(name), color: looks.color, portrait: looks.portrait, ...heroArt(key, looks), dieStyle: looks.dieStyle || null, pics: looks.pics || null, group: looks.group || null, start: false, items: [],
    levels: { 1: { hp, die, mods: [], sides: sides.map(parseSide) }, 2: null, 3: null }, notes: { 1: notes } };
  (POOLS[pool] = POOLS[pool] || []).push({ key, chance: Number(chance) || 1 });
}
// Draw one pawn key from a pool, weighted by Chance.
function drawFromPool(pool) {
  const list = POOLS[pool] || [];
  let r = Math.random() * list.reduce((a, p) => a + p.chance, 0);
  for (const p of list) if ((r -= p.chance) < 0) return p.key;
  return list.length ? list[list.length - 1].key : null;
}
const isPawn = key => HEROES[key] && HEROES[key].category !== 'Hero';

// Heroes you can be offered in the "choose a hero" event: designed at level 1, not the starter.
const HERO_POOL = Object.keys(HEROES).filter(k => HEROES[k].category === 'Hero' && HEROES[k].levels[1] && HEROES[k].name !== RULES.startingHero);

const ACTS = ACT_ROWS.map(([act, area, fights, perFight, hpX, dmg]) => {
  const n = String(perFight || RULES.monstersPerFight).split(',').map(Number);
  return { act, area, fights, monsters: i => n[Math.min(i, n.length - 1)], hpX: hpX ?? 1, dmg: dmg || 0 };
});
const EVENTS = EVENT_ROWS.map(([act, afterFight, event]) => ({ act, afterFight, event }));
const MAPS = {};
for (const [act, id, step, lane, type, to] of MAP_ROWS) {
  (MAPS[act] = MAPS[act] || {})[id] = { id, step, lane, type: type.toLowerCase(), to: String(to || '').split(',').map(t => t.trim()).filter(Boolean) };
}

const MONSTERS = MONSTER_ROWS.map(([name, type, row, hpMin, hpMax, die, bonus, firstFight, notes]) => ({
  name, type, row: String(row || 'Front').toLowerCase(), hpMin, hpMax, die, firstFight, notes, mods: bonus ? [{ type: 'bonus', value: bonus }] : [],
}));

const REROLLS_PER_TURN = RULES.rerollsPerTurn;
const ROW_SIZE = RULES.maxPerRow;
const PARTY_MAX = RULES.maxParty;
