// v157 (user, Dec 11): the new colour dice art everywhere it fits, spells become Targeted, Growth shows on the die,
// and Act 1 events: Aquitar spies (+ Karibo), the Plague of Shadow remnants (8 beasts), a simpler Luke Simitar.

// ---------- 1. Spells (the orb) are Targeted light now, not Ranged light (user) ----------
// "This is to differentiate them from the bow, which is already ranged light." A ranged, light, single-target attack with an
// element or curse/lifesteal is a spell: it becomes Targeted. A plain ranged hit stays the bow; heavy ranged stays the crossbow.
const SPELL_KW_157 = ['fire', 'water', 'curse', 'evil', 'ice', 'lightning', 'wind', 'poison', 'toxic', 'lifesteal'];
const SPELL_SKIP_157 = /^(volley|card|stab|grab|backline|burst|tentacle|charge|knife|dart|slice)/;
function spellToTargeted157(sd) {
  if (!sd || sd.action !== 'Damage' || sd.heavy) return sd;
  const t = sd.tags || [];
  if (!t.includes('ranged') || t.includes('targeted') || t.includes('all') || t.includes('area') || t.includes('column') || sd.area) return sd;
  if (SPELL_SKIP_157.test(String(sd.face || ''))) return sd;
  if (!SPELL_KW_157.some(k => t.includes(k))) return sd;
  return { ...sd, tags: [...t.filter(x => x !== 'ranged'), 'targeted'] }; // v158 (user): no Ranged on these, they are Targeted
}
// v158 (user, Dec 11): only the casters' orbs (Gideon, Kalius). New units design ranged vs targeted spells themselves.
const SPELL_HEROES_157 = new Set(['gideon', 'kalius']);
for (const k of SPELL_HEROES_157) { const d = HEROES[k]; if (d) for (const lv of [1, 2, 3]) { const L = d.levels && d.levels[lv]; if (L && L.sides) L.sides = L.sides.map(spellToTargeted157); } }
liveSides = (base => function (unit) { const out = base.apply(this, arguments); return Array.isArray(out) && unit && SPELL_HEROES_157.has(unit.hero) ? out.map(spellToTargeted157) : out; })(liveSides); // eslint-disable-line no-global-assign

// ---------- 2. Which colour symbol a side gets ----------
// Base by attack type: melee light = sword, melee heavy = hammer, ranged light = bow, ranged heavy = crossbow,
// targeted light = knife (or the elemental orb for a spell), targeted heavy = axe, column = spear, area smash = fist.
// Keyword overlays exist for sword and bow (all 8), axe (fire, water, lightning), the orbs (all 8), and the Curse
// pentagram sits behind any base. With no overlay for that pair, the plain base is drawn (the keyword still shows in text).
const C_HAS_157 = name => typeof ART_DATA !== 'undefined' && !!ART_DATA[`art/dice/sym/${name}.png`];
const KW_ORDER_157 = [['fire', 'fire'], ['water', 'water'], ['curse', 'curse'], ['evil', 'curse'], ['lifesteal', 'lifesteal'], ['poison', 'poison'], ['toxic', 'poison'], ['wind', 'wind'], ['ice', 'ice'], ['frost', 'ice'], ['lightning', 'lightning'], ['shock', 'lightning']];
function kw157(tags, extra) {
  const t = [...(tags || []), ...(extra || [])];
  const hit = KW_ORDER_157.find(([k]) => t.includes(k));
  return hit ? hit[1] : '';
}
function cSym157(base, kw) {
  if (kw && C_HAS_157(`c_${base}_${kw}`)) return `c_${base}_${kw}`;
  return C_HAS_157(`c_${base}`) ? `c_${base}` : null;
}
const KEEP_FACE_157 = /^(volley|shieldbash|card|bite|chomp|burst|tentacle|charge|grab|backline|stab|slice|dart)/;
function heroColourSym157(sd, old) {
  const t = sd.tags || [], f = String(sd.face || '');
  switch (sd.action) {
    case 'Damage': case 'Colossus': {
      if (KEEP_FACE_157.test(f) || sd.smite || old === 'explosion' || old === 'stab' || t.includes('all') || sd.kraken) return null;
      const kw = kw157(t);
      if (t.includes('column') || f.startsWith('spear')) return cSym157('spear', kw);
      const heavy = !!sd.heavy || sd.action === 'Colossus', targeted = t.includes('targeted'), ranged = t.includes('ranged');
      if (targeted) return heavy ? cSym157('axe', kw) : kw && !/^(knife|backstab)/.test(f) ? cSym157('orb', kw) : cSym157('knife', kw); // v158: the knife has keyword art now
      if (ranged) return heavy ? cSym157('crossbow', kw) : cSym157('bow', kw);
      if (sd.area) return cSym157('fist', kw);
      return heavy ? cSym157('hammer', kw) : cSym157('sword', kw);
    }
    case 'Shield': { const kw = kw157(t); return cSym157('shield', kw || (t.includes('growth') ? 'growth' : '')); } // v158: fire/water cut from the concept sheet (Akuma)
    case 'Heal': return t.includes('cleanse') ? 'c_heartx' : 'c_heal';
    case 'Remedy': return 'c_heartx';
    case 'Antidote': case 'Cleanse': return 'c_cleanse'; // v158 (user): cleanse = the white cross
    case 'Empower': return sd.haste ? null : 'bless';    // v158 (user): Empower = the muscle
    case 'Poison': return C_HAS_157('c_vial_poison') ? 'c_vial_poison' : 'c_vial'; // v159n: the vial is green now                      // v158 (user): AoE poison = the poison vial
    case 'Dodge': return sd.riposte || f === 'stealth' ? null : 'c_dodge';
    case 'Move': return 'c_move';
    case 'Bless': return 'c_bless';
    case 'Regen': case 'Regrow': return 'c_regen';
  }
  return null;
}
// Foes: by action, then the side's own flags (heavy, curse, lifesteal...).
const FOE_C_157 = {
  Sword: 'sword', Hit: 'sword', Hammer: 'hammer', Bow: 'bow', Katana: 'bow', Backstab: 'knife', Bolt: 'crossbow', Snipe: 'axe',
  Fire: ['bow', 'fire'], Wave: ['bow', 'water'], Curse: ['bow', 'curse'], Gust: ['bow', 'wind'], Venom: ['bow', 'poison'],
  Jinx: ['orb', 'curse'], Drain: ['orb', 'lifesteal'], Splash: ['orb', 'water'],
  Flame: ['sword', 'fire'], Torrent: ['sword', 'water'], Hex: ['sword', 'curse'],
  Bash: 'fist', Crush: 'fist', Smash: 'fist', Quake: 'fist',
  Heal: 'heal', Shield: 'shield', Mend: 'heartx', Purify: 'heartx', Bless: 'bless', Regrow: 'regen', Regenerate: 'regen',
  Poison: 'vial', Gas: 'vial', Cleanse: 'cleanse', Hide: 'dodge', Rally: '=bless', // v158 (user)
};
function foeColourSym157(sd) {
  if (!sd || (sd.bleed && (sd.action === 'Sword' || sd.action === 'Hit'))) return null; // Slice keeps its own symbol
  const e = FOE_C_157[sd.action]; if (!e) return null;
  const [base, kw0] = Array.isArray(e) ? e : [e, ''];
  if (base[0] === '=') return base.slice(1); // a plain old mask (Rally = the Empower muscle)
  if (base === 'vial' && C_HAS_157('c_vial_poison')) return 'c_vial_poison'; // v159n
  if (['heal', 'shield', 'heartx', 'bless', 'regen', 'vial', 'cleanse', 'dodge'].includes(base)) return C_HAS_157(`c_${base}`) ? `c_${base}` : null;
  let b = base;
  if (sd.heavy && b === 'sword') b = 'hammer';
  if (sd.heavy && b === 'bow') b = 'crossbow';
  if (sd.heavy && (b === 'knife' || b === 'orb')) b = 'axe'; // v158: targeted heavy = the axe (Katara)
  const kw = kw0 || (sd.curse ? 'curse' : sd.lifesteal ? 'lifesteal' : sd.wind ? 'wind' : '');
  return cSym157(b, kw);
}
// stdFaceKey: swap the symbol, and mark Growth ('+g' on the symbol: the painter adds the green plus)
stdFaceKey = (base => function (sd, style, foe) { // eslint-disable-line no-global-assign
  const key = base.apply(this, arguments);
  if (!key || !sd) return key;
  const parts = key.split('|');
  const old = parts[2];
  let sym = null;
  try { sym = foe ? foeColourSym157(sd) : heroColourSym157(sd, old); } catch (e) { sym = null; }
  if (sym) parts[2] = sym;
  if (foe && sd.action === 'Hide') parts[6] = 's'; // v158 (user): Hide is just a self dodge
  const grow = (sd.tags || []).includes('growth') || sd.growth;
  if (grow && parts[2] !== 'c_shield_growth') parts[2] += '+g';
  return parts.join('|');
})(stdFaceKey);
// The painter: '+g' draws the green plus over the symbol; colour symbols get the drawn self ring from the art.
paintFace = (base => function (key) { // eslint-disable-line no-global-assign
  const parts = key.split('|'); const sym = parts[2] || '';
  if (!sym.endsWith('+g')) return base.apply(this, arguments);
  parts[2] = sym.slice(0, -2);
  base.call(this, parts.join('|'));
  const c = faceCanvas, g = c.getContext('2d'), ov = SYM_IMG.c_ov_growth;
  if (ov && ov.complete && ov.naturalWidth) {
    g.imageSmoothingEnabled = false;
    const k = 96 / 64, x = 2, y = parts[3] ? 18 : 2; // the plus lands just inside the top-left corner (under an area label)
    const blk = document.createElement('canvas'); blk.width = blk.height = 64;
    const bg = blk.getContext('2d'); bg.drawImage(ov, 0, 0); bg.globalCompositeOperation = 'source-in'; bg.fillStyle = '#000'; bg.fillRect(0, 0, 64, 64);
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2]]) g.drawImage(blk, x + dx, y + dy, 64 * k, 64 * k);
    g.drawImage(ov, x, y, 64 * k, 64 * k);
  }
  return c.toDataURL('image/png');
})(paintFace);
if (typeof FACE_CACHE !== 'undefined') FACE_CACHE.clear();

// ---------- 3. Growth: dark green, everywhere keywords are coloured ----------
if (typeof GLOSSARY_ROWS !== 'undefined') {
  const row = GLOSSARY_ROWS.find(r => r[0].includes('Growth'));
  if (row) row[1] = '#2f8f3a';
  else GLOSSARY_ROWS.push([['Growth'], '#2f8f3a', 'This side gets +1 every time it is used, for the rest of the fight. A green + on the die.']);
}
// Foe Growth: the side they used gets +1 for the rest of the fight (the beasts' Cyclops)
rollMonster = (base => function (m) { // eslint-disable-line no-global-assign
  const roll = base.apply(this, arguments);
  const sd = m && m.sides && roll && m.sides[roll.side - 1];
  if (sd) for (const k of ['lifesteal', 'wind', 'growth', 'twice', 'selfHeal']) if (sd[k]) roll[k] = sd[k];
  return roll;
})(rollMonster);

// ---------- 4. New foe sides for the beasts and Karibo ----------
Object.assign(FOE_ACTIONS, {
  Claw:     { attack: true, verb: 'Claws',     reach: 'M', lifesteal: true },                 // light melee, lifesteal
  Maul:     { attack: true, verb: 'Mauls',     reach: 'M', heavy: true, lifesteal: true },    // heavy melee, lifesteal
  Engulf:   { attack: true, verb: 'Engulfs',   reach: 'M', area: [2, 2], lifesteal: true },   // a 2x2, lifesteal
  Reap:     { attack: true, verb: 'Reaps',     reach: 'M', row: true, lifesteal: true },      // a 3x1 row, lifesteal
  Leech:    { attack: true, verb: 'Leeches',   reach: 'R', ranged: true, lifesteal: true },   // light ranged, lifesteal
  Squall:   { attack: true, verb: 'Howls at',  reach: 'M', area: [2, 2], wind: true },       // a 2x2 of wind
  Trample:  { attack: true, verb: 'Tramples',  reach: 'M', heavy: true, wind: true },         // heavy melee wind
  Stampede: { attack: true, verb: 'Stampedes', reach: 'M', row: true, twice: true },          // x2: a 3x1 row, twice
  Dart:     { attack: true, verb: 'Darts',     any: true, tox: true },                         // targeted: N damage and Poison N (no cover needed)
});
Object.assign(FOE_SYM, { Claw: 'drain', Maul: 'hammer', Engulf: 'fist', Reap: 'slice', Leech: 'drain', Squall: 'wind', Trample: 'hammer', Stampede: 'cleave', Dart: 'venom' });
Object.assign(FOE_C_157, { Claw: ['sword', 'lifesteal'], Maul: 'hammer', Engulf: 'fist', Leech: ['bow', 'lifesteal'], Squall: ['orb', 'wind'], Trample: 'hammer', Dart: ['orb', 'poison'] });
Object.assign(FOE_FX, { Claw: FOE_FX.Sword, Maul: FOE_FX.Hammer, Trample: FOE_FX.Hammer, Leech: FOE_FX.Bow || FOE_FX.Sword, Dart: FOE_FX.Backstab || FOE_FX.Sword });
// Extra words on a foe side: "Hammer 3 Growth", "Heal 1 Self"
parseFoeSide = (base => function (str) { // eslint-disable-line no-global-assign
  const s = String(str).trim(), extra = {};
  const rest = s.split(/\s+/).filter(w => { const k = w.toLowerCase(); if (k === 'growth') { extra.growth = true; return false; } if (k === 'self') { extra.selfHeal = true; return false; } return true; }).join(' ');
  return Object.assign(base.call(this, rest), extra);
})(parseFoeSide);
// A self heal heals the one who rolled it
foeShieldTarget = (base => function (m) { // eslint-disable-line no-global-assign
  if (m && m.intent && m.intent.roll && m.intent.roll.selfHeal && m.intent.roll.action === 'Heal') return m;
  return base.apply(this, arguments);
})(foeShieldTarget);
stdFaceKey = (base => function (sd, style, foe) { // eslint-disable-line no-global-assign
  const key = base.apply(this, arguments);
  if (!key || !foe || !sd || !sd.selfHeal) return key;
  const p = key.split('|'); p[6] = 's'; return p.join('|');
})(stdFaceKey);
// The extra flags ride on every roll, the test opener's too
makeIntent = (base => function (m, roll) { // eslint-disable-line no-global-assign
  const sd = m && m.sides && roll && m.sides[roll.side - 1];
  if (sd) for (const k of ['lifesteal', 'wind', 'growth', 'twice', 'selfHeal']) if (sd[k]) roll[k] = sd[k];
  return base.apply(this, arguments);
})(makeIntent);
// Growth (+1 on that side for the fight) and x2 (the hit lands a second time) after a foe attack lands
foeAfterHit = (base => function (m, t, act, raw) { // eslint-disable-line no-global-assign
  base.apply(this, arguments);
  const roll = m && m.intent && m.intent.roll; if (!roll) return;
  if (roll.growth && m.sides && m.grewAt !== `${state.turn}`) {
    m.grewAt = `${state.turn}`; const sd = m.sides[roll.side - 1];
    if (sd) { sd.value = (sd.value || 0) + 1; log(`Growth: ${m.label} ${m.name}'s ${sd.action} is now ${sd.value}.`); }
  }
  if (act && act.twice && !m.twiceNow && t && t.hp > 0) {
    m.twiceNow = true;
    const blocked = Math.min(t.shield || 0, raw), dmg = raw - blocked; t.shield -= blocked; t.hp = Math.max(0, t.hp - dmg);
    state.hits[t.id] = (state.hits[t.id] || 0) + dmg;
    log(`x2: ${m.label} ${m.name} ${act.verb.toLowerCase()} ${t.name} again for ${dmg}.`);
    if (t.hp === 0) { t.dead = true; t.killedBy = { who: m.name, how: `${roll.action} ${roll.value} x2` }; log(`${t.name} died. Dead stays dead.`); }
    m.twiceNow = false;
  }
})(foeAfterHit);
foeSideHelp = (base => function (sd) { // eslint-disable-line no-global-assign
  const v = sd.value, g = sd.growth ? ' Growth: +1 to this side every time it is used.' : '';
  const t = {
    Claw: `Claws the first hero in a column for ${v}. Lifesteal: heals itself for the damage dealt.`,
    Maul: `A heavy blow for ${v} on the hero with the most HP it can reach. Lifesteal.`,
    Engulf: `A melee 2x2 for ${v} on everyone in it. Lifesteal.`,
    Reap: `A melee 3x1 across a row for ${v} each. Lifesteal.`,
    Leech: `Ranged ${v} on any hero. Lifesteal. Needs an ally in front.`,
    Squall: `A melee 2x2 of wind for ${v}: everyone hit is shoved one square.`,
    Trample: `A heavy blow for ${v}. Wind: the hero is shoved one square.`,
    Stampede: `x2: a melee 3x1 across a row for ${v}, twice.`,
    Dart: `Targeted: ${v} to any hero, any row, and Poison ${v}.`,
  }[sd.action];
  if (sd.action === 'Heal' && sd.selfHeal) return `Heals itself for ${v}.${g}`;
  return (t || base.apply(this, arguments)) + (t ? g : (g && !String(base.apply(this, arguments)).includes('Growth') ? g : ''));
})(foeSideHelp);

// ---------- 5. The Plague of Shadow remnants (user's stats; sides given as u, l, t, m, b, r -> [Ult, Left, Middle, Right, Top, Bottom]) ----------
FACE_STYLES.shadow = { border: '#b0182a', bg: '#0c0a0e', ink: '#f2e6e0', thick: true };
FACE_STYLES.karibo = { border: '#3ad0d8', bg: '#0a2c3c', ink: '#e6fbff', thick: true };
const UTMB_157 = (u, l, t, m, b, r) => [u, l, m, r, t, b];
const BEASTS_157 = [
  // [name, type, row, HP, role, sides, art key, notes]
  ['Shadow Beast', 'Grunt', 'front', 5, 'Beast', UTMB_157('Squall 1', 'Claw 1', 'Sword 1 Bleed', 'Hammer 2 Bleed', 'Heal 1 Self', 'Heal 1 Self'), 'standard', 'A Shadow remnant. Lifesteal and bleeding claws.'],
  ['Upper Shadow Beast', 'Grunt', 'front', 6, 'Beast', UTMB_157('Squall 2', 'Claw 2', 'Sword 2 Bleed', 'Hammer 2 Bleed', 'Heal 2 Self', 'Heal 2 Self'), 'boneman', 'A stronger Shadow remnant. (Art: the Bone Man, a placeholder pick.)'],
  ['Flying Shadow Beast', 'Grunt', 'back', 4, 'Flyer', UTMB_157('Backstab 3 Bleed', 'Leech 2', 'Leech 1', 'Curse 1', 'Curse 1', 'Blank'), 'flying', 'A Shadow remnant on wings: ranged lifesteal and curses.'],
  ['Upper Flying Shadow Beast', 'Grunt', 'back', 5, 'Flyer', UTMB_157('Backstab 4 Bleed', 'Leech 3', 'Leech 2', 'Curse 2', 'Curse 2', 'Heal 3 Self'), 'flying', 'A stronger flyer. (Same art as the flyer for now.)'],
  ['Cyclops Beast', 'Elite', 'front', 13, 'Shadow boss', UTMB_157('Maul 3 Growth', 'Mend 3', 'Sword 3', 'Crush 2', 'Hammer 3', 'Blank'), 'cyclops', 'L1 Shadow boss. Ult: heavy lifesteal that grows every use.'],
  ['Horseman Beast', 'Elite', 'back', 9, 'Shadow boss', UTMB_157('Drain 3 Bleed', 'Fire 3', 'Jinx 2', 'Reap 1', 'Fire 1', 'Blank'), 'scorpion', 'L1 Shadow boss. (No horseman art yet: the Scorpion stands in.)'],
  ['Boar Beast', 'Elite', 'front', 12, 'Shadow boss', UTMB_157('Stampede 3', 'Heal 5 Self', 'Trample 3', 'Reap 1', 'Engulf 1', 'Blank'), 'boar', 'L1 Shadow boss. Ult: x2 3x1 stampede.'],
  ['Mammoth Beast', 'Elite', 'front', 17, 'Shadow boss', UTMB_157('Crush 6', 'Maul 3', 'Maul 3', 'Engulf 2', 'Heal 2', 'Heal 2'), 'mammoth', 'L1 Shadow boss. Ult: a 2x2 for 6.'],
];
const SHADOW_NAMES_157 = new Set(BEASTS_157.map(b => b[0]));
for (const [name, type, row, hp, role, dice, key, notes] of BEASTS_157) {
  if (!MONSTERS.some(m => m.name === name)) MONSTERS.push({ name, type, row, hpMin: hp, hpMax: hp, die: 'd6', act: '-', role, group: 'Shadow', notes, mods: [] });
  MONSTER_DICE[name] = [...dice];
  MONSTER_ART[name.toLowerCase()] = `art/monsters/beast_${key}.jpg`;
  MONSTER_CARDS[name.toLowerCase()] = `art/monsters/full/beast_${key}.jpg`;
  FOE_ULT_FIRST.add(name);
}
foeStyle = (base => function (name) { return SHADOW_NAMES_157.has(name) ? 'shadow' : name === 'Karibo' ? 'karibo' : base.apply(this, arguments); })(foeStyle); // eslint-disable-line no-global-assign
const SHADOW_BOSSES_157 = ['Cyclops Beast', 'Horseman Beast', 'Boar Beast', 'Mammoth Beast'];
// Lineups by when it happens (user): first 3 standard beasts; later 2 standard + 1 upper flyer + 1 L1 boss, or 1 standard + 1 L1 boss;
// at the last encounter 2 upper + 1 flyer + 1 L1 boss. Melee in front, flyers and the Horseman behind (their rows).
function shadowLineup157(stage) {
  const boss = pick(SHADOW_BOSSES_157);
  const L = stage <= 1 ? ['Shadow Beast', 'Shadow Beast', 'Shadow Beast']
    : stage === 2 ? pick([['Shadow Beast', 'Shadow Beast', 'Upper Flying Shadow Beast', boss], ['Shadow Beast', boss]])
    : ['Upper Shadow Beast', 'Upper Shadow Beast', 'Flying Shadow Beast', boss];
  return L.map(n => MONSTERS.find(m => m.name === n)).filter(Boolean);
}

// ---------- 6. Aquitar spies and Karibo ----------
// Karibo (user): 5 HP. Targeted poison 2, Empower 2, Heal 2, Dodge, nothing, nothing. The first one listed is the Ult (Claude's reading).
const KARIBO_FACE = MONSTER_ART['aquitar archer'] || 'art/monsters/aquitar_archer.jpg';
const KARIBO_CARD = MONSTER_CARDS['aquitar archer'] || KARIBO_FACE;
if (!HEROES.karibo) {
  HEROES.karibo = { name: 'Karibo', role: 'Aquitar · Rogue', fullName: 'Karibo', ultimate: 'Toxic Dart 2', category: 'Special pawn', pool: 'Recruit', tag: tagOf('Karibo'), color: '#1a5a6a',
    portrait: KARIBO_FACE, card: KARIBO_CARD, dieStyle: 'karibo', pics: null, group: 'Recruit', start: false, items: [],
    levels: { 1: { hp: 5, die: 'd6', mods: [], sides: ['Toxic Dart 2', 'Empower 2', 'Dodge', 'Blank', 'Heal 2', 'Blank'].map(parseSide) }, 2: null, 3: null },
    notes: { 1: 'Aquitar spy. Ult: a targeted toxic dart (2 damage + Poison 2). Empower 2, Heal 2, a dodge. (No art yet: the Aquitar archer stands in.)' }, recruit: true };
  HEROES.karibo.levels[1].sides[0].ult = true;
  Object.defineProperty(RECRUITS, 'karibo', { value: { rarity: 'Rare', price: 60, event: true }, enumerable: false }); // hidden from the random recruit pools: he only comes from his event
}
if (!MONSTERS.some(m => m.name === 'Karibo')) MONSTERS.push({ name: 'Karibo', type: 'Elite', row: 'back', hpMin: 5, hpMax: 5, die: 'd6', act: '-', role: 'Spy', group: 'Aquitar', notes: 'Aquitar spy. Beat the spies and he may join you.', mods: [] });
MONSTER_DICE.Karibo = ['Dart 2', 'Rally 2', 'Hide', 'Blank', 'Heal 2', 'Blank'];
MONSTER_ART.karibo = KARIBO_FACE; MONSTER_CARDS.karibo = KARIBO_CARD; FOE_ULT_FIRST.add('Karibo');
const SPIES_157 = { spies: ['Aquitar Warrior', 'Aquitar Warrior', 'Aquitar Archer', 'Karibo'], spiesHard: ['Aquitar Warrior', 'Aquitar Warrior', 'Aquitar Warrior', 'Aquitar Archer', 'Aquitar Archer', 'Karibo'] };
pickMonsters = (base => function () { // eslint-disable-line no-global-assign
  if (SPIES_157[state.fightKind]) return SPIES_157[state.fightKind].map(n => MONSTERS.find(m => m.name === n)).filter(Boolean);
  if (state.fightKind === 'shadow') return shadowLineup157(state.shadowStage || 1);
  return base.apply(this, arguments);
})(pickMonsters);
// "Harder than criminals": the Aquitar men fight at rank II (rank III in the late version)
makeMonster = (base => function (m, i, hp, rank) { // eslint-disable-line no-global-assign
  const a = [...arguments];
  if (m && /^Aquitar/.test(m.name) && (state.fightKind === 'spies' || state.fightKind === 'spiesHard')) a[3] = state.fightKind === 'spies' ? 2 : 3;
  return base.apply(this, a);
})(makeMonster);
// Win the spies fight: Karibo is one of the 3 rewards
offerReward = (base => function () { // eslint-disable-line no-global-assign
  const kind = state.fightKind;
  base.apply(this, arguments);
  if ((kind === 'spies' || kind === 'spiesHard') && !state.testMode && Array.isArray(state.reward) && state.reward.length && !ownedKeys().has('karibo')) {
    state.reward[state.reward.length - 1] = 'hero:karibo'; render();
  }
})(offerReward);

// ---------- 7. The encounter pools ----------
// The Yota/Lala beach landing is out of Act 1 (user). Aquitar spies can come from the first wheel; if it hasn't by
// the third, it may come back harder. The Shadow remnants come from any wheel, stronger the later it is.
ENCOUNTER.aquitar = 0;
Object.assign(ENC_ICONS, {
  spies: { pic: 'art/monsters/aquitar_warrior_1.jpg', name: 'Aquitar spies' },
  spiesHard: { pic: 'art/monsters/aquitar_warrior_2.jpg', name: 'Aquitar spies (all of them)' },
  shadow: { pic: 'art/monsters/beast_standard.jpg', name: 'Plague of Shadow remnants' },
});
Object.assign(ENC_NAMES, { spies: 'the Aquitar spies', spiesHard: 'the whole Aquitar spy cell', shadow: 'the Plague of Shadow remnants' });
Object.assign(PLACES, { docks: { name: 'Aquitar spies', sub: 'LadTown docks', pic: 'art/jacha/alley.jpg' }, shadow: { name: 'Shadow remnants', sub: 'The plague spreads', pic: 'art/monsters/full/beast_standard.jpg' } });
const dropAquitar157 = () => { if (encPool) encPool = encPool.filter(k => k !== 'aquitar'); };
encounter1 = function () { // eslint-disable-line no-global-assign
  const e = encState(), all = ['criminals', 'ogres', 'snoopo', 'spies', 'shadow'], got = pick(all);
  e.missed = all.filter(x => x !== got);
  encPool = all; state.shadowStage = 1;
  return got;
};
encounter2 = (base => function () { // eslint-disable-line no-global-assign
  const got = base.apply(this, arguments); dropAquitar157(); state.shadowStage = 2;
  return got === 'aquitar' ? pick(['criminals', 'luke']) : got;
})(encounter2);
encounter3 = (base => function () { // eslint-disable-line no-global-assign
  let got = base.apply(this, arguments); dropAquitar157(); state.shadowStage = 3;
  if (!encPool) return got; // a set event (Team Zaza after a dead horse): no wheel
  const e = encState(), extra = [...(e.done.includes('spies') ? [] : ['spiesHard']), ...(e.done.includes('shadow') ? [] : ['shadow'])];
  encPool = [...encPool, ...extra];
  if (got === 'aquitar') got = null;
  if (!got || (extra.length && Math.random() < extra.length / encPool.length)) got = extra.length ? pick(extra) : got || 'criminals';
  return got;
})(encounter3);
runEncounter = (base => function (id, wheeled) { // eslint-disable-line no-global-assign
  if (!['spies', 'spiesHard', 'shadow'].includes(id)) return base.apply(this, arguments);
  const e = encState(); e.done.push(id === 'spiesHard' ? 'spies' : id); log(`Encounter: ${ENC_NAMES[id]}.`);
  const go = () => startBattle(id);
  return wheeled ? go() : place(id === 'shadow' ? 'shadow' : 'docks', go);
})(runEncounter);
// The fight title in the log and the board
startBattle = (base => function (kind) { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  if (kind === 'spies' || kind === 'spiesHard') log(kind === 'spies' ? 'Aquitar spies! Karibo and his men were watching the docks.' : 'The whole Aquitar spy cell! Karibo brought everyone.');
  if (kind === 'shadow') log('A Plague of Shadow remnants pours out of the dark.');
  return out;
})(startBattle);

// ---------- 8. Luke Simitar, simpler (user: "his event makes no sense") ----------
// He says you've been hitting his gang and he's not pleased, then it's him + 3 criminals.
LUKE_TALK.intro = ['Well, well. So you\'re the ones been bustin\' up my boys all over LadTown.', 'I ain\'t pleased, partner. Not one bit.', 'Boys! Let\'s teach \'em some manners!'];
LUKE_TALK.beaten = ['Alright, alright! Holster it, I yield.', 'My boys had it comin\'. We\'re square.'];
lkDone = (base => function () { // eslint-disable-line no-global-assign
  const s = state.lukeTalk;
  if (s && s.stage === 'intro') { lkClose(); state.lukeGoons = 2; /* v182 */ return startBattle('luke'); }
  return base.apply(this, arguments);
})(lkDone);

// ---------- 9. Test Lab buttons ----------
if (typeof LAB_EVENTS !== 'undefined') {
  const enc = LAB_EVENTS.find(g => /Encounters/.test(g[0]));
  if (enc) {
    enc[1] = enc[1].filter(x => x[0] !== 'aquitar');
    enc[1].push(
      ['spies', 'Aquitar spies', '2 warriors + archer (rank II) + Karibo', 'art/monsters/aquitar_warrior_1.jpg', ['enc', 'spies']],
      ['spiesHard', 'Aquitar spies (late)', '3 warriors + 2 archers (rank III) + Karibo', 'art/monsters/aquitar_warrior_2.jpg', ['enc', 'spiesHard']],
      ['shadow1', 'Shadow remnants (early)', '3 Shadow beasts', 'art/monsters/beast_standard.jpg', ['enc', 'shadow']],
      ['shadow2', 'Shadow remnants (mid)', 'Beasts + an upper flyer + an L1 boss', 'art/monsters/beast_cyclops.jpg', ['enc', 'shadow']],
      ['shadow3', 'Shadow remnants (late)', '2 upper + a flyer + an L1 boss', 'art/monsters/beast_mammoth.jpg', ['enc', 'shadow']],
      ['aquitarOld', 'Old: Aquitar beach landing', 'Out of Act 1 now (Yota + Lala)', 'art/monsters/yota_nua.jpg', ['enc', 'aquitar']],
    );
  }
  runEncounter = (base => function (id) { // eslint-disable-line no-global-assign
    if (id === 'shadow' && state.sandbox && state.labShadow) state.shadowStage = state.labShadow;
    return base.apply(this, arguments);
  })(runEncounter);
  testEdit = (base => function (what, id) { // eslint-disable-line no-global-assign
    if (what === 'ev') state.labShadow = /^shadow\d$/.test(id) ? Number(id.slice(6)) : null;
    return base.apply(this, arguments);
  })(testEdit);
  // Test Fights presets: every Shadow lineup and both spy cells
  testPresets = (base => function () { // eslint-disable-line no-global-assign
    const list = base.apply(this, arguments);
    list.push({ name: 'Aquitar spies + Karibo', list: () => SPIES_157.spies }, { name: 'Aquitar spies (late)', list: () => SPIES_157.spiesHard },
      { name: 'Shadow: 3 beasts', list: () => shadowLineup157(1).map(m => m.name) },
      ...SHADOW_BOSSES_157.map(b => ({ name: `Shadow: ${b.replace(' Beast', '')} + beasts`, list: () => ['Shadow Beast', 'Shadow Beast', 'Upper Flying Shadow Beast', b] })));
    return list;
  })(testPresets);
}
