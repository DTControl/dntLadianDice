// LadianDice v142 (user, Dec 9): the item tier protocol and the new item pools.
// Four tiers: Common (grey), Uncommon (green), Rare (blue), Super Rare (gold). Arc 1 drop rates 50/35/10/5.
// Tier protocol: upside pips (+1 per damage/heal/shield pip; Ranged, Light, Targeted, Cleanse, Water = 1; Direct, Lifesteal,
// Fire, Growth, an AoE shape = 2; x2 = the face's pips again) minus the replaced face (2, or 0 for a Blank),
// times scope (one face x1, "all your attacks" x3). Net 0-1 Common, 2-3 Uncommon, 4-6 Rare, 7+ Super Rare.
// Face items come in 5 versions (Left, Top, Middle, Bottom, Right); a family drops as often as one plain item.
// Loaded after v141.js: it rebuilds the rarities, adds the new gear and hooks Growth, x2 faces, swaps and the area shapes.

// ---------- the four tiers ----------
for (const k of Object.keys(RARITY)) delete RARITY[k];
Object.assign(RARITY, {
  Common:       { color: '#9a9a94', price: 5 },
  Uncommon:     { color: '#4caf5c', price: 15 },
  Rare:         { color: '#3f86e0', price: 30 },
  'Super Rare': { color: '#e8b923', price: 60 },
});
const TIER_NAMES = ['Common', 'Uncommon', 'Rare', 'Super Rare'];
// Arc 1 drop rates (user). Later arcs will shift these (Claude's draft: 35/40/18/7, then 25/40/25/10).
const ARC_RATES = { 1: [50, 35, 10, 5], 2: [35, 40, 18, 7], 3: [25, 40, 25, 10] };

// ---------- existing items, re-tiered by the protocol ----------
const RETIER = {
  // consumables (one use, so they score lower than gear)
  'Stale Bread': 'Common', 'Weak Tea': 'Common', 'Pocket Lint': 'Common', 'Healing Salve': 'Common', 'Steel Die': 'Common', 'Tactical Plan': 'Common',
  'Health Potion': 'Uncommon', 'Iron Die': 'Uncommon', 'Roll Picker': 'Rare', 'Phoenix Feather': 'Rare',
  // gear
  'Twin Fang': 'Rare',
  'Leather Cap': 'Common', 'Buckler': 'Common', 'Honed Edge': 'Common', 'Spare Plate': 'Common', 'Lucky Coin': 'Common', 'Field Bandage': 'Common', "Runner's Boots": 'Common', 'Spiked Pauldron': 'Common',
  'Iron Helm': 'Uncommon', 'Leather Vest': 'Uncommon', 'Whetstone': 'Uncommon', 'Throwing Knives': 'Uncommon', 'Tower Shield': 'Uncommon', 'Headsman Axe': 'Uncommon', 'Comet Shard': 'Uncommon',
  'Mirror Charm': 'Uncommon', 'Sniper Scope': 'Uncommon', 'First Strike Hourglass': 'Uncommon', 'Thorn Mail': 'Uncommon',
  'Lucky Ring': 'Rare', 'Troll Heart': 'Rare', 'Flint Knuckles': 'Rare', 'Vampire Fang': 'Rare', "Headsman's Ledger": 'Rare', "Alchemist's Belt": 'Rare', 'Stone Skin': 'Rare',
  'Crown of Echoes': 'Super Rare', 'Dragon Heart': 'Super Rare', 'Lolar Banner': 'Super Rare', 'Chaos Die': 'Super Rare', "Executioner's Edge": 'Super Rare',
};
for (const it of [...Object.values(ITEMS), ...Object.values(CONSUMABLES)]) it.rarity = RETIER[it.name] || it.rarity;
// Whetstone is "Your attacks gain +1"; Sniper Scope now covers every attack, not only melee.
if (ITEMS.whetstone) ITEMS.whetstone.desc = 'Your attacks deal +1.';
if (ITEMS.sniperscope) { ITEMS.sniperscope.desc = 'All your attacks become Targeted: hit anyone, any row.'; ITEMS.sniperscope.mods = [{ type: 'allKw', kw: 'targeted' }]; }

// ---------- new keywords ----------
Object.assign(TAGS, {
  growth:  { label: 'Growth',  short: 'G', desc: 'Growth: this side gets +1 every time it is used, for the rest of the fight.' },
  light:   { label: 'Light',   short: 'L', desc: 'Light: free choice of target, even if the side was Heavy.' },
  cleanse: { label: 'Cleanse', short: 'C', desc: 'Cleanse: the target and its square lose every status.' },
});

// ---------- the new gear ----------
const POS5 = ['left', 'top', 'middle', 'bottom', 'right'];
const POS_LABEL = { ult: 'Ult', left: 'Left', top: 'Top', middle: 'Middle', bottom: 'Bottom', right: 'Right' };
const KW_TEXT = {
  targeted: 'becomes Targeted (hit anyone, any row)',
  light: 'becomes Light Targeted (hit anyone, free pick even if Heavy)',
  lifesteal: 'gains Lifesteal (heal 1 per damage dealt)',
  fire: 'gains Fire (+1 Burn per hit; a Shield becomes a Fire Shield)',
  direct: 'gains Direct (goes through shields)',
  water: 'gains Water (+1 Dampen per hit; a Shield becomes a Water Shield)',
  growth: 'gains Growth (+1 every time it is used this fight)',
  x2: 'fires twice (x2)',
};
// Face pools for the stones (user: bottom, useful and upper faces). Claude's picks, open to the user.
const FACE_POOLS = {
  Common: ['Sword 1', 'Bow 1', 'Shield 1', 'Heal 1', 'Move 1', 'Dodge'],
  Uncommon: ['Sword 2', 'Bow 2', 'Shield 2', 'Heal 2', 'Firebolt 1', 'Water 1'],
  Rare: ['Sword 3', 'Bow 3', 'Shield 3', 'Heal 3', 'Firebolt 2', 'Backstab 3'],
};
// [family, rarity, icon, family text, build(pos, extra) -> { desc, mods }, versions]
const FAMILIES = [];
const kwRune = (name, rarity, icon, kw, why) => FAMILIES.push({ name, rarity, icon, why, text: `One of your sides ${KW_TEXT[kw]}. Comes in 5 versions: Left, Top, Middle, Bottom, Right.`,
  versions: POS5.map(pos => ({ suffix: POS_LABEL[pos], desc: `Your ${POS_LABEL[pos]} side ${KW_TEXT[kw]}.`, mods: [{ type: 'face', pos, kw }] })) });
const faceItem = (name, rarity, icon, text, why, f) => FAMILIES.push({ name, rarity, icon, why, text: `${text} Comes in 5 versions: Left, Top, Middle, Bottom, Right.`,
  versions: POS5.map(pos => ({ suffix: POS_LABEL[pos], ...f(pos, POS_LABEL[pos]) })) });
const stone = (name, rarity, why) => FAMILIES.push({ name, rarity, icon: 'die', why, text: `One of your sides becomes a ${rarity.toLowerCase()} face: ${FACE_POOLS[rarity].join(', ')}. ${FACE_POOLS[rarity].length * 5} versions (side x face), and the item says which.`,
  versions: POS5.flatMap(pos => FACE_POOLS[rarity].map(face => ({ suffix: `${POS_LABEL[pos]}: ${face}`, desc: `Your ${POS_LABEL[pos]} side becomes ${face}.`, mods: [{ type: 'face', pos, set: face }] }))) });
const plain = (name, rarity, icon, desc, mods, why, extra) => FAMILIES.push({ name, rarity, icon, why, text: desc, versions: [{ desc, mods }], ...(extra || {}) });

// Common
kwRune('Seeker Rune', 'Common', 'eye', 'targeted', 'Targeted (1), keeps the side: 1.');
kwRune('Tide Rune', 'Common', 'potion', 'water', 'Water (1), keeps the side: 1.');
faceItem('Turnabout Charm', 'Common', 'coin', 'One of your sides swaps places with your Ult. On its own the odds stay the same; it sets up the side items (x2, runes) on your Ult.',
  'No pips on its own: 0. Combo piece.', (pos, P) => ({ desc: `Your ${P} side and your Ult swap places. Pair it with a ${P} item to aim that item at your Ult.`, mods: [{ type: 'face', pos, swap: 'ult' }] }));
stone('Grey Stone', 'Common', 'A 1-pip face for a 2 face: about 0, but it can fill a Blank.');
// Uncommon
kwRune('Feather Rune', 'Uncommon', 'feather', 'light', 'Targeted (1) + Light (1): 2.');
kwRune('Blood Rune', 'Uncommon', 'fang', 'lifesteal', 'Lifesteal: 2.');
kwRune('Ember Rune', 'Uncommon', 'fire', 'fire', 'Fire: 2.');
kwRune('Piercing Rune', 'Uncommon', 'knives', 'direct', 'Direct: 2.');
kwRune('Sprout Rune', 'Uncommon', 'heart', 'growth', 'Growth: 2.');
faceItem('Silver Sword', 'Uncommon', 'swords', 'One of your sides becomes Ranged 3.', '3 pips + Ranged 1 - lost side 2 = 2 (the user\'s example).',
  (pos, P) => ({ desc: `Your ${P} side becomes Ranged 3.`, mods: [{ type: 'face', pos, set: 'Bow 3' }] }));
faceItem('Holy Censer', 'Uncommon', 'salve', 'One of your sides becomes Heal 3 with Cleanse.', '3 pips + Cleanse 1 - lost side 2 = 2.',
  (pos, P) => ({ desc: `Your ${P} side becomes Heal 3 + Cleanse (the target and its square lose every status).`, mods: [{ type: 'face', pos, set: 'Heal 3 +cleanse' }] }));
stone('Green Stone', 'Uncommon', 'A useful face, and some carry Fire or Water: 0 to 2. The user\'s call: Uncommon.');
// Rare
kwRune('Twin Rune', 'Rare', 'die', 'x2', 'x2 = the side\'s pips again, about 3. Never on the Ult (Turnabout Charm can get it there).');
faceItem('Crown Shard', 'Rare', 'crown', 'One of your sides becomes a copy of your Ult.', 'An Ult is worth about 5-6, minus the lost side 2: 4.',
  (pos, P) => ({ desc: `Your ${P} side becomes a copy of your Ult.`, mods: [{ type: 'face', pos, copy: 'ult' }] }));
stone('Blue Stone', 'Rare', 'An upper face: 3 pips or a strong keyword. The user\'s call: Rare.');
plain('Growth Sigil', 'Rare', 'book', 'All your attacks gain Growth: +1 every time each one is used this fight.', [{ type: 'allKw', kw: 'growth' }], 'Growth 2 x 3 attacks = 6.');
plain("Reaper's Scythe", 'Rare', 'axe', 'All your attacks become a 3x1 Slash: they hit the whole enemy row.', [{ type: 'allArea', shape: 'slash' }], 'AoE 2 x 3 attacks = 6.');
plain('Long Pike', 'Rare', 'knives', 'All your attacks become a 1x3 Spear: they hit the whole column, from any row.', [{ type: 'allArea', shape: 'spear' }], 'AoE 2 x 3 attacks = 6.');
plain('Stolen Crown', 'Rare', 'crown', 'Your Ult becomes a random hero\'s Ult, new every fight. Any unit can hold it, pawns too.', [{ type: 'wildUlt' }], 'A lottery: great or awful. The user kept it Rare.');
// Super Rare
plain('Ogre Knuckles', 'Super Rare', 'axe', 'Your attacks deal +3.', [{ type: 'atk', value: 3 }], '+3 x 3 attacks = 9.');
plain('Titan Gauntlet', 'Super Rare', 'swords', 'Your attacks deal +5. Only drops after the mid boss.', [{ type: 'atk', value: 5 }], '+5 x 3 attacks = 15: the boss-killer.', { late: true });

for (const f of FAMILIES) {
  for (const v of f.versions) {
    const name = v.suffix ? `${f.name} (${v.suffix})` : f.name, key = keyOf(name);
    ITEMS[key] = { name, rarity: f.rarity, icon: f.icon, desc: v.desc, mods: v.mods, family: f.versions.length > 1 ? f.name : null, late: !!f.late };
  }
}
// The families of the older items are one item each; mark the late ones.
const FAMILY_OF = {}; // family name -> { rarity, keys, text, icon }
for (const [k, it] of Object.entries(ITEMS)) {
  const fam = it.family || it.name;
  const f = FAMILY_OF[fam] = FAMILY_OF[fam] || { name: fam, rarity: it.rarity, icon: it.icon, keys: [], text: (FAMILIES.find(x => x.name === fam) || {}).text || it.desc };
  f.keys.push(k);
}
Object.assign(itemKeyByName, Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [v.name, k])));

// ---------- tiers and drop weights ----------
// v141.js's itemTier / tierWeights are replaced: tier 0..3 = Common..Super Rare.
const arcRates = () => ARC_RATES[state.arc || 1] || ARC_RATES[1];
tierWeights = function () { const r = arcRates(); return { 0: r[0], 1: r[1], 2: r[2], 3: r[3] }; }; // eslint-disable-line no-global-assign
const afterMidBoss = () => { const step = state.step || 0; return step > 4 || (step === 4 && state.fightKind !== 'mid'); };
// One gear piece's chance: its tier's share, split evenly over the families in that tier, then over the family's versions.
function itemDropWeight(it) {
  if (!it || NO_DROP.has(keyOf(it.name))) return 0;
  if (it.late && !afterMidBoss() && state.fightKind !== 'mid') return 0;
  const tw = tierWeights(), fam = FAMILY_OF[it.family || it.name];
  const fams = Object.values(FAMILY_OF).filter(f => f.rarity === it.rarity && f.keys.some(k => !NO_DROP.has(k) && !(ITEMS[k].late && !afterMidBoss() && state.fightKind !== 'mid'))).length || 1;
  return (tw[itemTier(it)] || 0) / fams / (fam ? fam.keys.length : 1);
}
// Bag items use the same rates, split over the consumables in each tier.
for (const k of Object.keys(RARITY_WEIGHT)) delete RARITY_WEIGHT[k];
TIER_NAMES.forEach((r, i) => { const n = Object.values(CONSUMABLES).filter(c => c.rarity === r).length; RARITY_WEIGHT[r] = n ? ARC_RATES[1][i] / n : 0; });

// ---------- dice: what the new gear does to the sides ----------
const isAtkSide = sd => sd && (sd.action === 'Damage' || sd.action === 'Colossus' || sd.action === 'Stun');
function applyKw(sd, kw) {
  if (!sd || sd.action === 'Blank') return sd;
  const tags = sd.tags || [], add = t => tags.includes(t) ? tags : [...tags, t];
  if (kw === 'x2') return { ...sd, x2: true, gear: true };
  if (kw === 'growth') return sd.value > 0 || isAtkSide(sd) ? { ...sd, tags: add('growth'), gear: true } : sd;
  if ((kw === 'fire' || kw === 'water') && sd.action === 'Shield' && !elementOf(sd)) return { ...sd, tags: add(kw), gear: true }; // Fire / Water Shield
  if (!isAtkSide(sd)) return sd; // the rest only work on attacks
  if (kw === 'fire' || kw === 'water') return elementOf(sd) ? sd : { ...sd, tags: add(kw), gear: true };
  if (kw === 'light') return { ...sd, tags: add('targeted').includes('light') ? add('targeted') : [...add('targeted'), 'light'], heavy: false, light: true, face: sd.face && !/^(sword|bow)/.test(sd.face) ? sd.face : 'knife', gear: true };
  return { ...sd, tags: add(kw), gear: true };
}
const _liveSides141 = liveSides;
liveSides = function (unit) { // eslint-disable-line no-global-assign
  const mods = typeof allMods === 'function' && !unit.foe ? allMods(unit) : [];
  const swaps = mods.filter(m => m.type === 'face' && m.swap), plainFace = mods.filter(m => !(m.type === 'face' && (m.swap || m.kw)));
  const kws = mods.filter(m => m.type === 'face' && m.kw), alls = mods.filter(m => m.type === 'allKw' || m.type === 'allArea'), wild = mods.some(m => m.type === 'wildUlt');
  const grow = unit.grow || {};
  if (!swaps.length && !kws.length && !alls.length && !wild && !Object.keys(grow).length) return _liveSides141(unit);
  if ((unit.sides || []).length !== 6) return _liveSides141(unit);
  // swaps first (slot order), so the side items aim at where the faces now sit
  const base = unit.sides.map(sd => ({ ...sd }));
  if (wild) base[0] = { ...wildUlt(unit), ult: true, gear: true };
  for (const m of swaps) { const i = posIndex(m.pos); if (i > 0) { const a = base[0]; base[0] = { ...base[i], gear: true }; base[i] = { ...a, gear: true }; } }
  const out = _liveSides141({ ...unit, sides: base, items: [], mods: [], __mods: plainFace });
  for (const m of kws) { const i = posIndex(m.pos); if (i >= 0) out[i] = applyKw(out[i], m.kw); }
  for (const m of alls) for (let i = 0; i < 6; i++) {
    if (!isAtkSide(out[i])) continue;
    if (m.type === 'allKw') out[i] = applyKw(out[i], m.kw);
    const tg = out[i].tags || [];
    if (m.type === 'allArea' && !out[i].area && !tg.includes('all') && !tg.includes('column')) {
      out[i] = m.shape === 'spear' ? { ...out[i], tags: [...tg, 'column', 'area'], gear: true } : { ...out[i], area: [3, 1], gear: true };
    }
  }
  for (const [i, n] of Object.entries(grow)) if (out[i] && out[i].action !== 'Blank' && n) out[i] = { ...out[i], value: (out[i].value || 0) + n, grown: n };
  return out;
};
// The v141 liveSides reads gear through allMods(unit); a stand-in unit carries only the plain face mods (copy/set/add, blanks, chaos...).
const _allMods141 = allMods;
allMods = function (unit) { return unit && unit.__mods ? unit.__mods : _allMods141(unit); }; // eslint-disable-line no-global-assign
// Stolen Crown: a random hero's Ult, picked once per fight.
function wildUlt(unit) {
  const key = `${state.fight || 0}:${state.act || 1}`;
  if (!unit.wild || unit.wild.key !== key) {
    const ults = (typeof HERO_POOL !== 'undefined' ? HERO_POOL : Object.keys(HEROES)).map(k => HEROES[k] && HEROES[k].levels[1] && HEROES[k].levels[1].sides[0]).filter(sd => sd && sd.action !== 'Blank' && ACTIONS[sd.action]); // the playable heroes' L1 Ults
    unit.wild = { key, sd: ults.length ? ults[Math.floor(Math.random() * ults.length)] : { action: 'Damage', value: 4, tags: [] } };
  }
  return unit.wild.sd;
}

// ---------- x2 on one side (Twin Rune): landing on it readies the die to fire twice ----------
const _rollHero = rollHero;
rollHero = function (hero) { // eslint-disable-line no-global-assign
  const r = _rollHero(hero);
  if (r.x2) { if (hero.double !== 'ready') { hero.double = 'ready'; hero.dblN = 2; hero.x2Face = true; } }
  else if (hero.x2Face) { if (hero.double === 'ready') hero.double = null; hero.x2Face = false; }
  return r;
};

// ---------- Growth: +1 to that side every time it's used, for the fight ----------
const _v141Used = v141Used;
v141Used = function () { // eslint-disable-line no-global-assign
  const seen = state.usedIds || {};
  for (const h of state.heroes.filter(x => x.used && !seen[x.id] && !x.moved && x.roll)) {
    if ((h.roll.tags || []).includes('growth') && h.roll.side) { h.grow = h.grow || {}; const i = h.roll.side - 1; h.grow[i] = (h.grow[i] || 0) + 1; log(`Growth: ${h.name}'s side is now +${h.grow[i]} for this fight.`); }
  }
  return _v141Used();
};
const _v141FightStart = v141FightStart;
v141FightStart = function () { for (const h of state.heroes) { h.grow = {}; h.x2Face = false; } return _v141FightStart(); }; // eslint-disable-line no-global-assign

// ---------- side help: say what the gear added ----------
const _sideHelp = sideHelp;
sideHelp = function (sd) { // eslint-disable-line no-global-assign
  let t = _sideHelp(sd) || '';
  if (!sd || sd.foe) return t;
  const tg = sd.tags || [], add = [];
  if (sd.area && sd.area[0] === 3 && sd.area[1] === 1 && isAtkSide(sd)) add.push('3x1 Slash: it hits the whole row of the enemy you tap.');
  if (tg.includes('targeted') && !/Targeted/.test(t)) add.push(`Targeted: any enemy, any row.${sd.light ? ' Light: free pick.' : ''}`);
  if (tg.includes('lifesteal') && !/Lifesteal/i.test(t)) add.push('Lifesteal: heals 1 per damage dealt.');
  if (tg.includes('direct') && !/Direct/.test(t)) add.push('Direct: goes through shields.');
  if (tg.includes('water') && isAtkSide(sd) && !/Dampen/.test(t)) add.push('Water: +1 Dampen per hit.');
  if (tg.includes('cleanse')) add.push('Cleanse: the target and its square lose every status.');
  if (tg.includes('growth')) add.push(`Growth: +1 every time it is used this fight${sd.grown ? ` (now +${sd.grown})` : ''}.`);
  if (sd.x2) add.push('x2: it fires twice.');
  return [t, ...add].filter(Boolean).join(' ');
};
