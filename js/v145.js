// v145 (user, Dec 10): the Armored Stentor, the Stentor convo picture, Steve, Lucia Nancia, the SGE in the recruit pool
// (one slot each next to the item families), Wind, the Aquitar beach landing rework (Yota Nua, Lala Langie), Doctor Apple
// Door's bazaar, Clyde's library as a bazaar, and the Collection's Pawns + Enemies drawers fused into collectives.
// Loaded last (after v144.js).

// ---------- 1. Art ----------
// Stentor L2 = the Armored Stentor now (art/monsters/full/stentor_l2.jpg): the suit-up animation and the suited slab use it.
TYPHON.stentor.forEach(l => { l[2] = { ...(l[2] || {}), art: 'art/cards/stentor_convo.jpg' }; }); // the user's picture of the two of them
Object.assign(MONSTER_ART, {
  'yota nua': 'art/monsters/yota_nua.jpg', 'lala langie': 'art/heroes/lalalangie/face.jpg', 'aquitar warrior': 'art/monsters/aquitar_warrior_1.jpg',
  'aquitar archer': 'art/monsters/aquitar_archer.jpg', 'steve': 'art/monsters/steve.jpg', 'regicide': 'art/heroes/regicide/face.jpg',
});
Object.assign(MONSTER_CARDS, {
  'yota nua': 'art/monsters/full/yota_nua.jpg', 'lala langie': 'art/heroes/lalalangie/art.jpg', 'aquitar warrior': 'art/monsters/full/aquitar_warrior_1.jpg',
  'aquitar archer': 'art/monsters/full/aquitar_archer.jpg', 'steve': 'art/monsters/full/steve.jpg',
});
Object.assign(FACE_FOCUS, {
  'art/monsters/full/stentor_l2.jpg': [.53, .2], 'art/monsters/full/yota_nua.jpg': [.53, .14], 'art/monsters/full/aquitar_warrior_1.jpg': [.58, .16],
  'art/monsters/full/aquitar_warrior_2.jpg': [.5, .14], 'art/monsters/full/aquitar_warrior_3.jpg': [.5, .16], 'art/monsters/full/aquitar_archer.jpg': [.44, .25],
  'art/monsters/full/steve.jpg': [.5, .18], lucianancia: [.47, .25], lalalangie: [.44, .28], appledoor: [.52, .34], steve: [.5, .18],
});
Object.assign(FACE_STYLES, {
  aquitar:   { border: '#3ad0d8', bg: '#0a2c3c', ink: '#e6fbff', thick: true },
  appledoor: { border: '#8ab04a', bg: '#1c1216', ink: '#e8ffd0', thick: true },
});

// ---------- 2. Wind (user): a new keyword. Its status is MOVE: the unit is shoved one square in a random direction ----------
Object.assign(TAGS, { wind: { label: 'Wind', short: 'G', desc: 'Wind: the hit shoves the target one square in a random direction (it swaps with whoever stands there).' } });
KW.G = { name: 'Wind', tip: 'Wind: the hit shoves the target one square in a random direction, by force. If someone stands there, they swap. Rooted or frozen units hold.' };
RU_STATUS.push(['wind', '🌀', 'Wind (Move)', 'From Wind attacks. The target is shoved one square in a random direction, by force (up, down, left or right; it swaps with whoever is there). Rooted and frozen units hold. Lala Langie.']);
STATUS_INFO.wind = { name: 'Wind', rule: 'Shoved one square in a random direction.' };
function windPush(u) {
  if (!u || u.hp <= 0 || u.dead || u.rooted || u.frozen) return false;
  if (state.heroes.includes(u)) { // a hero: one step on your 3x3
    const ri = ROWS.indexOf(u.row), opts = [[ri - 1, u.pos], [ri + 1, u.pos], [ri, u.pos - 1], [ri, u.pos + 1]]
      .filter(([r, p]) => r >= 0 && r < ROWS.length && p >= 0 && p < ROW_SIZE).filter(([r, p]) => { const o = memberAt(ROWS[r], p); return !o || !o.rooted; });
    if (!opts.length) return false;
    const [r, p] = pick(opts), o = memberAt(ROWS[r], p);
    if (o) { o.row = u.row; o.pos = u.pos; }
    log(`The wind throws ${u.name} to the ${ROWS[r]} row${o ? `, swapping with ${o.name}` : ''}.`);
    u.row = ROWS[r]; u.pos = p;
  } else { // a monster: one band up/down or one column across, on their side
    ensureCols();
    const bands = foeBands(), bi = bands.findIndex(([r, s]) => r === (u.row === 'back' ? 'back' : 'front') && s === (u.sub || 0));
    const opts = [[bi - 1, u.col], [bi + 1, u.col], [bi, u.col - 1], [bi, u.col + 1]].filter(([b, c]) => b >= 0 && b < bands.length && c >= 0 && c < 3)
      .filter(([b, c]) => { const o = livingMonsters().find(x => x !== u && x.row === bands[b][0] && (x.sub || 0) === bands[b][1] && x.col === c); return !o || !o.rooted; });
    if (!opts.length) return false;
    const [b, c] = pick(opts), o = livingMonsters().find(x => x !== u && x.row === bands[b][0] && (x.sub || 0) === bands[b][1] && x.col === c);
    if (o) { o.row = u.row; o.sub = u.sub || 0; o.col = u.col; }
    u.row = bands[b][0]; u.sub = bands[b][1]; u.col = c;
    log(`The wind throws ${unitName(u)} to the ${u.row} row${o ? `, swapping with ${unitName(o)}` : ''}.`);
    if (zoneAt(u) > 0) { poisonOne(u, true); log('Straight into the gas.'); }
  }
  if (!INSTANT) { const id = u.id; setTimeout(() => flash(id, 'is-blown'), 60); Sfx.whoosh && Sfx.whoosh(); }
  return true;
}
// Foe sides: Yota's water (targeted, a 2x2, melee), her targeted heavy ult, Lala's wind
Object.assign(FOE_ACTIONS, {
  Splash:  { attack: true, verb: 'Splashes', any: true, element: 'Water' },                 // targeted water: anyone, no cover needed
  Tide:    { attack: true, verb: 'Floods', ranged: true, area: [2, 2], element: 'Water' },  // a 2x2 of water, anywhere
  Torrent: { attack: true, verb: 'Drowns', reach: 'M', element: 'Water' },                   // melee water
  Snipe:   { attack: true, verb: 'Snipes', any: true, heavy: true },                         // targeted heavy: the most HP, anywhere
  Gust:    { attack: true, verb: 'Blows', reach: 'R', ranged: true, wind: true },            // ranged wind
  Gale:    { attack: true, verb: 'Blows', all: true, wind: true },                           // 3x3 wind
});
Object.assign(FOE_SYM, { Splash: 'water', Tide: 'water', Torrent: 'watersword', Snipe: 'knife', Gust: 'wind', Gale: 'wind' });
const _foeAfterHit145 = foeAfterHit;
foeAfterHit = function (m, t, act) { // eslint-disable-line no-global-assign
  _foeAfterHit145.apply(this, arguments);
  if (act && act.wind && t.hp > 0) windPush(t);
};
const _foeSideHelp145 = foeSideHelp;
foeSideHelp = function (sd) { // eslint-disable-line no-global-assign
  const v = sd.value;
  const t = { Splash: `Targeted water: ${v} to any hero, any row, and 1 Dampen.`, Tide: `A 2x2 wave anywhere on your board: ${v} to everyone in it, and 1 Dampen each.`,
    Torrent: `Melee water: ${v} to the first hero in a column, and 1 Dampen.`, Snipe: `Ultimate. Targeted heavy: ${v} to the hero with the most HP, any row.`,
    Gust: `Ranged wind: ${v}, and the hero is shoved one square in a random direction.`, Gale: `Ultimate. A 3x3 storm: ${v} to every hero, and each is shoved one square in a random direction.` }[sd.action];
  return t || _foeSideHelp145.apply(this, arguments);
};
const _foeIntentText145 = foeIntentText0;
foeIntentText0 = function (m, target) { // eslint-disable-line no-global-assign
  const r = m.intent.roll;
  if (r.action === 'Gale') return `A storm: <b>${r.value}</b> to everyone, and each is <b>shoved</b> one square`;
  if (r.action === 'Gust' && target) return `Blows <b>${target.name}</b> for <b>${r.value}</b> and <b>shoves</b> them`;
  return _foeIntentText145.apply(this, arguments);
};
// Hero sides with wind (Lala Langie as a recruit)
const _parseSide145 = parseSide;
parseSide = function (text) { // eslint-disable-line no-global-assign
  const body = String(text).trim().split(/\s+/).filter(p => !p.startsWith('+')).join(' '), tags = String(text).trim().split(/\s+/).filter(p => p.startsWith('+')).map(p => p.slice(1).toLowerCase());
  const T = (...t) => [...new Set([...t, ...tags])]; let m;
  if ((m = body.match(/^gust\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: T('ranged', 'wind'), face: 'wind', label: `Gust ${m[1]}` };
  if ((m = body.match(/^gale\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: T('ranged', 'all', 'wind'), face: 'wind', label: `Gale ${m[1]}` };
  if (/^blood\s*pact$/i.test(body)) return { action: 'Bloodpact', value: 0, tags, label: 'Blood Pact' };
  return _parseSide145(text);
};
const _heroSym145 = heroSym;
heroSym = function (sd) { // eslint-disable-line no-global-assign
  if (sd.face === 'wind') return 'wind';
  if (sd.action === 'Bloodpact') return 'drain';
  return _heroSym145(sd);
};
NO_NUM.add('Bloodpact');
const _heroHitEffects145 = heroHitEffects;
heroHitEffects = function (h, t, roll) { // eslint-disable-line no-global-assign
  _heroHitEffects145.apply(this, arguments);
  if (sideTags(roll).includes('wind') && t && t.hp > 0) windPush(t);
};

// ---------- 3. Lucia Nancia (user): SGE. Ult Blood Pact: an ally's rolled side gets Lifesteal + Targeted for the fight ----------
ACTIONS.Bloodpact = { target: 'hero', color: '#f2c8d8', ink: '#6a0a2a' };
const _useOnHero145 = useOnHero;
useOnHero = function (targetId) { // eslint-disable-line no-global-assign
  const h = hero(state.selected), t = hero(targetId);
  if (!h || !h.roll || h.roll.action !== 'Bloodpact' || state.anim || !usable(h) || !t || t.dead) return _useOnHero145.apply(this, arguments);
  if (t === h || !t.roll || !['Damage', 'Colossus'].includes(t.roll.action)) { state.warn = 'Blood Pact needs an ally whose rolled side is an attack.'; return render(); }
  snapshot(); state.warn = null; h.used = true; state.selected = null;
  const i = rolledIndex(t), sd = t.sides[i], add = sd2 => ({ ...sd2, tags: [...new Set([...(sd2.tags || []), 'lifesteal', 'targeted'])], face: sd2.face || 'knife' });
  (t.pact = t.pact || []).push({ i, sd });
  t.sides = t.sides.map((x, k) => k === i ? add(x) : x);
  t.roll = add(t.roll);
  log(`${h.name} seals a Blood Pact: ${t.name}'s ${sideName(sd)} is Targeted and Lifesteal for the rest of the fight.`);
  if (!INSTANT) { flash(t.id, 'is-raging'); Sfx.reveal && Sfx.reveal(false); }
  afterUse();
};
const _setupFight145 = setupFight;
setupFight = function () { // eslint-disable-line no-global-assign
  for (const h of state.heroes || []) if (h.pact) { for (const x of h.pact.reverse()) h.sides[x.i] = x.sd; h.pact = null; } // a pact ends with the fight
  const out = _setupFight145.apply(this, arguments);
  if (state.fightKind === 'beach' && !INSTANT) setTimeout(beachTalk, 1300);
  return out;
};
const _sideHelp145 = sideHelp;
sideHelp = function (sd) { // eslint-disable-line no-global-assign
  if (sd && sd.action === 'Bloodpact') return 'Ultimate. Tap an ally whose rolled side is an attack: that side becomes Targeted and Lifesteal for the rest of the fight.';
  if (sd && sd.face === 'wind') return (sd.tags || []).includes('all') ? `Ultimate. A 3x3 storm: ${sd.value} to every enemy, and each is shoved one square in a random direction.` : `Ranged wind: ${sd.value}, and the enemy is shoved one square in a random direction. Needs an ally in front.`;
  return _sideHelp145.apply(this, arguments);
};

// ---------- 4. New special pawns: Steve (Stentor), Lucia Nancia (SGE), Lala Langie (Aquitar), Doctor Apple Door (Undead) ----------
// [key, name, role, HP, [Ult, Left, Middle, Right, Top, Bottom], pool, face style, group, notes]. The user writes l, t, m, b, r.
const V145_PAWNS = [
  ['steve', 'Steve', 'Stentor · Knight', 6, ['Suit', 'Damage 2', 'Shield 2', 'Blank', 'Damage 2', 'Heal 1'], 'Recruit', 'neon', 'Stentor',
    'Stentor in a black suit. Ult: the Stentor Suit. PLACEHOLDER dice and HP (Claude): Sword 2 x2, Shield 2, Heal 1.'],
  ['lucianancia', 'Lucia Nancia', 'SGE · Cleric', 5, ['Blood Pact', 'Heal 2', 'Antidote', 'Heal 1', 'Damage 1 +ranged +curse', 'Heal 1'], 'SGE', 'sgexs', 'SGE',
    'SGE. Ult Blood Pact: an ally\'s rolled attack side becomes Targeted + Lifesteal for the fight. Heals, a cleanse, a ranged curse. HP 5 is a placeholder.'],
  ['lalalangie', 'Lala Langie', 'Aquitar · Caster', 5, ['Gale 1', 'Gust 1', 'Heal 4 +cleanse', 'Blank', 'Gust 1', 'Shield 2'], 'Recruit', 'aquitar', 'Aquitar',
    'Aquitar caster. "Niahaha! Praise Acteon!" Ult Gale: a 3x3 storm for 1 that shoves everyone. Ranged wind, Heal 4 + cleanse, Shield 2.'],
  ['appledoor', 'Doctor Apple Door', 'Undead · Caster', 6, ['Necromancy', 'Damage 2 +ranged +lifesteal', 'Doom 6', 'Heal 2', 'Damage 2 +ranged +lifesteal', 'Doom 6'], 'Event', 'appledoor', 'Undead',
    'Undead caster. Ult: Necromancy (like Edgar\'s). Two ranged lifesteal 2, two Doom 6, Heal 2. HP 6 is a placeholder.'],
];
for (const [key, name, role, hp, sides, pool, style, group, notes] of V145_PAWNS) {
  const looks = { color: '#3a2a4a', portrait: `art/heroes/${key}/face.jpg`, dieStyle: style };
  HEROES[key] = { name, role, fullName: name, ultimate: sides[0], category: 'Special pawn', pool, tag: tagOf(name), color: looks.color, portrait: looks.portrait, ...heroArt(key, looks), dieStyle: style, pics: null, group, start: false, items: [],
    levels: { 1: { hp, die: 'd6', mods: [], sides: sides.map(parseSide) }, 2: null, 3: null }, notes: { 1: notes }, recruit: true };
  HEROES[key].levels[1].sides[0].ult = true;
}
(POOLS.SGE = POOLS.SGE || []).push({ key: 'lucianancia', chance: 2 }); // Laedina's Recruit: a special like the other five (2%)

// ---------- 5. The recruit pool (user): SGE girls too, and each recruit is ONE slot next to the item families of its tier ----------
// Blue and Red Skirts: Uncommon, 80g (one entry each, a random portrait). SGE specials: Rare, 60g.
Object.assign(RECRUITS, {
  steve: { rarity: 'Rare', price: 40 },
  grey: { rarity: 'Rare', price: 60 }, blizhard: { rarity: 'Rare', price: 60 }, paleturquoise: { rarity: 'Rare', price: 60 },
  coconia: { rarity: 'Rare', price: 60 }, noir: { rarity: 'Rare', price: 60 }, lucianancia: { rarity: 'Rare', price: 60 },
  lalalangie: { rarity: 'Rare', price: 60 },
  blueskirt1: { rarity: 'Uncommon', price: 80, entry: 'sgeblue', dup: true }, blueskirt2: { rarity: 'Uncommon', price: 80, entry: 'sgeblue', dup: true },
  redskirt1: { rarity: 'Uncommon', price: 80, entry: 'sgered', dup: true }, redskirt2: { rarity: 'Uncommon', price: 80, entry: 'sgered', dup: true },
  appledoor: { rarity: 'Super Rare', price: 120, event: true }, // only through her own event
});
state.v145 = state.v145 || {};
// The entries that can show up now: [entry id, its keys]. A unique recruit you already have (or lost) is out; Lala is out once killed.
function recruitEntries(rarity, taken = []) {
  const owned = ownedKeys(), by = {};
  for (const [k, r] of Object.entries(RECRUITS)) {
    if (r.rarity !== rarity || r.event || !HEROES[k]) continue;
    if (!r.dup && owned.has(k)) continue;
    if (k === 'lalalangie' && (state.v145 || {}).lalaDead) continue;
    if (taken.some(x => x === k || (RECRUITS[x] && r.entry && RECRUITS[x].entry === r.entry))) continue;
    (by[r.entry || k] = by[r.entry || k] || []).push(k);
  }
  return Object.values(by);
}
const tierFamilies = rarity => Object.values(FAMILY_OF).filter(f => f.rarity === rarity && f.keys.some(k => !NO_DROP.has(k) && itemDropWeight(ITEMS[k]) > 0)).length;
// One item slot: becomes a recruit with chance (entries of its tier) / (families of its tier + entries). Returns a hero key or null.
function recruitSwap(itemKey, around = []) {
  const it = ITEMS[itemKey]; if (!it || state.testMode) return null;
  const taken = around.map(x => typeof x === 'string' ? (x.startsWith('hero:') ? x.slice(5) : null) : x && x.kind === 'hero' ? x.key : null).filter(Boolean);
  const es = recruitEntries(it.rarity, taken); if (!es.length) return null;
  if (Math.random() >= es.length / (tierFamilies(it.rarity) + es.length)) return null;
  return pick(pick(es));
}
offerReward = function () { // eslint-disable-line no-global-assign
  _offerReward144Base.apply(this, arguments); // the plain draw (gear only), not v144's 30% rule
  if (state.testMode) return;
  if (state.fightKind === 'beach') return beachReward();
  let changed = false;
  for (let i = 0; i < state.reward.length; i++) {
    const k = recruitSwap(state.reward[i], state.reward); if (!k) continue;
    state.reward[i] = 'hero:' + k; changed = true;
    if (k === 'regicide') regicideSays();
  }
  if (changed) render();
};
const _offerReward144Base = _offerReward144;
const _itemCard145 = itemCard;
itemCard = function (key) { // eslint-disable-line no-global-assign
  const out = _itemCard145.apply(this, arguments);
  if (!String(key).startsWith('hero:')) return out;
  const d = HEROES[key.slice(5)];
  return d ? out.replace(`<b>${d.name}</b>`, `<b>${d.name.replace(/ \d$/, '')}</b>`) : out;
};

// ---------- 6. The Aquitar beach landing (user) ----------
// From stage 3 (encounters 2 and 3) the exploration wheel can land on it. Lucia's EMERGENCY card, the four SGE faces,
// "By the LADS!", black, then the Team screen with Rika and a Ladian marine, then the fight.
const V145_MON = [
  // [name, type, row, HP, role, sides [Ult, L, M, R, T, B], notes]
  ['Yota Nua', 'Boss', 'front', 8, 'Commander', ['Snipe 5', 'Splash 2', 'Torrent 2', 'Hide', 'Tide 2', 'Hide'], 'Aquitar boss. Passive: untargetable on turns 1, 4, 7... Ult: targeted heavy 5. Water: targeted 2, a 2x2 for 2, melee 2. Two dodges.'],
  ['Lala Langie', 'Elite', 'back', 5, 'Caster', ['Gale 1', 'Gust 1', 'Purify 4', 'Blank', 'Gust 1', 'Shield 2'], 'Aquitar caster. Ult Gale: a 3x3 storm for 1 that shoves everyone. Ranged wind, heal + cleanse 4, Shield 2. Spare her and she can join you later.'],
  ['Aquitar Warrior', 'Grunt', 'front', 6, 'Knight', MONSTER_DICE['Criminal (Knight)'], 'Masked Aquitar warrior. (A reskin of the criminal knight.)'],
  ['Aquitar Archer', 'Grunt', 'back', 4, 'Ranger', MONSTER_DICE['Criminal (Ranger)'], 'Aquitar archer. (A reskin of the criminal ranger.)'],
];
for (const [name, type, row, hp, role, dice, notes] of V145_MON) {
  if (!MONSTERS.some(m => m.name === name)) MONSTERS.push({ name, type, row, hpMin: name.startsWith('Aquitar') ? hp : hp, hpMax: name === 'Aquitar Warrior' ? 8 : name === 'Aquitar Archer' ? 5 : hp, die: 'd6', act: '-', role, group: 'Aquitar', notes, mods: [] });
  MONSTER_DICE[name] = [...dice];
}
FOE_PASSIVE['Yota Nua'] = 'tideVeil';
function foeVeiled(m) { return !!m && m.hp > 0 && passiveOf(m) === 'tideVeil' && ((state.turn || 1) - 1) % 3 === 0; }
const _foeStyle145 = foeStyle;
foeStyle = function (name) { return ['Yota Nua', 'Lala Langie', 'Aquitar Warrior', 'Aquitar Archer'].includes(name) ? 'aquitar' : _foeStyle145(name); }; // eslint-disable-line no-global-assign
const _makeMonster145 = makeMonster;
makeMonster = function (m) { // eslint-disable-line no-global-assign
  const u = _makeMonster145.apply(this, arguments);
  if (m && m.name === 'Aquitar Warrior') { // three masks: nobody on the board wears the same one
    const taken = new Set((state.monsters || []).map(x => x.portrait));
    u.portrait = ['art/monsters/aquitar_warrior_1.jpg', 'art/monsters/aquitar_warrior_2.jpg', 'art/monsters/aquitar_warrior_3.jpg'].find(p => !taken.has(p)) || 'art/monsters/aquitar_warrior_1.jpg';
  }
  return u;
};
pickMonsters = function () { // eslint-disable-line no-global-assign
  if (state.fightKind === 'beach') return ['Yota Nua', 'Aquitar Warrior', 'Aquitar Warrior', 'Lala Langie', 'Aquitar Archer'].map(n => MONSTERS.find(m => m.name === n)); // Yota + 2 up front, Lala + the archer behind
  return _pickMonsters144.apply(this, arguments);
};
TYPHON.aquitar = [
  ['lu', 'Calling all SGE members. Gather all fighters and troops at the beach. Incoming army.', { art: 'art/heroes/lucianancia/art.jpg', fx: 'emergency' }],
  ['lu', 'By the LADS!', { fx: 'sgeFaces' }],
];
TYPHON.place.aquitar = ['SGE Palace', 'Aquitar beach landing'];
const _tyFx145 = tyFx;
tyFx = function (fx) { // eslint-disable-line no-global-assign
  const el = $('snoopo'); if (!el) return;
  if (fx === 'emergency') {
    el.insertAdjacentHTML('beforeend', '<div class="ty-emergency"><b>EMERGENCY!</b></div>');
    Sfx.shock && Sfx.shock(); setTimeout(() => Sfx.shock && Sfx.shock(), 380);
    return;
  }
  if (fx === 'sgeFaces') { // Blizhard, Coconia, Paleturquoise and Greta (a Blue Skirt) around her face
    const faces = ['art/heroes/blizhard/face.jpg', 'art/heroes/coconia/face.jpg', 'art/heroes/paleturquoise/face.jpg', 'art/sge/blue_08.png'];
    el.insertAdjacentHTML('beforeend', `<div class="ty-sgefaces">${faces.map((f, i) => `<img src="${art(f)}" style="--i:${i}" alt="">`).join('')}</div>`);
    el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash'); Sfx.reveal && Sfx.reveal(true);
    return;
  }
  return _tyFx145.apply(this, arguments);
};
const _tyLeave145 = tyLeave;
tyLeave = function () { // eslint-disable-line no-global-assign
  const s = state.tycine;
  if (s && !s.leaving && !s.blackDone && s.stage === 'aquitar' && !INSTANT) { $('snoopo').classList.add('is-black'); setTimeout(() => { s.leaving = false; s.blackDone = true; tyLeave(); }, 900); s.leaving = true; return; } // fade to black first
  return _tyLeave145.apply(this, arguments);
};
// Rika joins carrying one Rare item: if she dies on the beach, that item is the whole reward.
const _aquitarJoin144 = aquitarJoin;
aquitarJoin = function () { // eslint-disable-line no-global-assign
  const had = ownedKeys().has('rikathatcher');
  _aquitarJoin145Inner();
  if (had) return;
  const rika = [...(state.heroes || []), ...(state.dock || [])].find(h => h.hero === 'rikathatcher');
  const item = drawGear(1, i => i.rarity === 'Rare', itemDropWeight)[0];
  if (rika && item) { rika.items = [...(rika.items || []), item]; gearHp(rika); state.v145.rikaItem = item; state.v145.rikaFight = (state.fight || 0) + 1; }
};
function _aquitarJoin145Inner() { // v144's join, but the fight waits until Rika has her item (INSTANT tests start it right away)
  const marine = drawFromPool('Ladian') || 'ruisalgado';
  state.screen = 'map'; state.phase = 'map';
  if (INSTANT) { recruitJoin(marine); if (!ownedKeys().has('rikathatcher')) recruitJoin('rikathatcher'); setTimeout(() => startBattle('beach'), 0); return; }
  recruitJoin(marine, 'beach');
  if (!ownedKeys().has('rikathatcher')) recruitJoin('rikathatcher', 'beach');
}
function beachReward() {
  const lala = (state.monsters || []).find(m => m.kind === 'Lala Langie');
  if (lala && lala.hp <= 0) state.v145.lalaDead = true; // she only joins the recruit pool while she lives
  const rika = (state.fallen || []).find(h => h.hero === 'rikathatcher' && h.diedFight === state.fight);
  const item = state.v145.rikaItem;
  if (rika && item) {
    rika.items = (rika.items || []).filter(k => k !== item);
    state.reward = [item]; state.v145.rikaItem = null;
    log(`Rika Thatcher fell on the beach. She dropped her ${ITEMS[item].name}.`);
  } else state.v145.rikaItem = null;
  render();
}
const _victoryHtml145 = victoryHtml;
victoryHtml = function () { // eslint-disable-line no-global-assign
  let h = _victoryHtml145.apply(this, arguments);
  if (state.fightKind === 'beach' && state.reward && state.reward.length === 1 && !state.rewardFrom) h = h.replace('Wounds stay. Choose well.', 'Rika fell. This is what she left behind.');
  return h;
};
// The speech bubbles at the start of the fight (user's lines)
function beachTalk() {
  if (state.fightKind !== 'beach' || state.screen !== 'battle') return;
  const yota = state.monsters.find(m => m.kind === 'Yota Nua'), lala = state.monsters.find(m => m.kind === 'Lala Langie'), rika = state.heroes.find(h => h.hero === 'rikathatcher' && !h.dead);
  const lines = [[yota, "It is the Aquitar's destiny to win", true], [rika, 'Good luck with that.', false], [lala, 'Niahaha! Praise Acteon!', true]].filter(l => l[0]);
  lines.forEach(([u, text, foe], i) => setTimeout(() => speechBubble(u, text, foe), i * 2100));
}
function speechBubble(u, text, foe) {
  const at = foe ? document.querySelector(`.monster[data-id="${u.id}"]`) : document.querySelector(`[data-unit="${u.id}"]`);
  if (!at) return;
  const r = at.getBoundingClientRect(), b = document.createElement('div');
  b.className = 'v145-bubble' + (foe ? ' is-foe' : ''); b.textContent = text;
  b.style.left = `${Math.round(r.left + r.width / 2)}px`; b.style.top = `${Math.round(foe ? r.bottom + 8 : r.top - 8)}px`;
  document.body.appendChild(b); Sfx.typeBlip && Sfx.typeBlip();
  const w = b.offsetWidth, cx = r.left + r.width / 2; b.style.left = `${Math.round(Math.min(Math.max(cx, w / 2 + 6), innerWidth - w / 2 - 6))}px`; // stay on screen
  setTimeout(() => b.classList.add('is-out'), 1900); setTimeout(() => b.remove(), 2300);
}

// ---------- 7. Doctor Apple Door (user): black, "Psst. I need money.", her card, then a bazaar like N. Jacha's ----------
const APPLE = {
  who: 'Dr. Apple Door', title: "Doctor Apple Door's Clinic", sub: 'Cash only. No questions.', intro: 'psst', psst: 'Psst. I need money.', card: 'art/heroes/appledoor/art.jpg',
  hello: 'Psst. I need money. You need... help. Let\'s help each other.', deal: 'Gold first. Then the miracle.', sold: ['Pleasure doing business.', 'Don\'t tell the church.', 'He\'ll feel a bit cold. That\'s normal.'],
  broke: 'No gold? Then no miracle.', bye: 'You know where to find me. In the dark.', noDead: 'Nobody in your graveyard. Lucky you.',
  bg: 'art/cards/cemetery.jpg', faces: { sly: 'art/heroes/appledoor/art.jpg', laugh: 'art/heroes/appledoor/art.jpg', facepalm: 'art/heroes/appledoor/art.jpg' }, faceAt: '52% 30%',
  shelf: true, rain: false, cls: 'is-apple',
};
function openAppleDoor(opts = {}) {
  const sr = drawGear(1, i => i.rarity === 'Super Rare')[0];
  const items = [
    ...(ownedKeys().has('appledoor') ? [] : [{ kind: 'hero', key: 'appledoor', price: 120 }]),
    { kind: 'revive', key: 'revive', price: 80 },
    ...(sr ? [{ kind: 'gear', key: sr, price: 100 }] : []),
  ];
  openJacha({ ...opts, cfg: APPLE, items });
}
// ---------- 8. Clyde's library (user): a bazaar like N. Jacha's, but books. 3 of his 4 spells, free, take one ----------
const CLYDE_SHOP = {
  who: 'Clyde Magnus', title: "Clyde's Library", sub: 'The Library Tower · take one', intro: 'none', free: true, limit: 1, gearTag: 'Spell',
  hello: 'Pick one. Only one! They are very rare. I wrote them myself.', deal: 'Go on, take one.', sold: ['Excellent choice. Obviously.', 'Use it wisely. Or loudly.'],
  broke: '', bye: 'Tell Euler I said hi. 😉', bg: 'art/places/clyde_calm.jpg',
  faces: { sly: 'art/places/clyde_calm.jpg', laugh: 'art/places/clyde_happy.jpg', facepalm: 'art/places/clyde_calm.jpg' }, faceAt: '50% 25%', shelf: true, rain: false, cls: 'is-library',
};
clydePick = function (opts = {}) { // eslint-disable-line no-global-assign
  if (!opts.preview) { state.screen = 'map'; state.phase = 'map'; }
  openJacha({ ...opts, cfg: CLYDE_SHOP, items: shuffle([...CLYDE_KEYS]).slice(0, 3).map(key => ({ kind: 'gear', key })) });
};

// ---------- 9. The exploration wheel: Clyde (Jacha's odds, from encounter 2), Aquitar and Apple Door from stage 3 ----------
EXPLORE_POOL[1] = EXPLORE_POOL[1].filter(x => x !== 'aquitar');
ENCOUNTER.clyde = 1 / 7; ENCOUNTER.aquitar = 1 / 6; ENCOUNTER.appledoor = 1 / 7; // Claude's odds, per wheel, once a run each
Object.assign(ENC_ICONS, {
  clyde: { pic: 'art/places/clyde_happy.jpg', name: "Clyde's Library" },
  aquitar: { pic: 'art/monsters/yota_nua.jpg', name: 'Aquitar Beach Landing' },
  appledoor: { pic: 'art/heroes/appledoor/face.jpg', name: 'Doctor Apple Door' },
});
Object.assign(ENC_NAMES, { clyde: "Clyde's library", aquitar: 'the Aquitar beach landing', appledoor: 'Doctor Apple Door' });
function withSpecials(enc) {
  return function () {
    const got = enc.apply(this, arguments), e = encState();
    if (!encPool) return got; // a set event (Team Zaza after a dead horse): no wheel, no surprise
    const extra = ['clyde', 'aquitar', 'appledoor'].filter(k => !e.done.includes(k));
    encPool = [...encPool, ...extra];
    for (const k of shuffle(extra)) if (Math.random() < ENCOUNTER[k]) return k;
    return got;
  };
}
encounter2 = withSpecials(encounter2); // eslint-disable-line no-global-assign
encounter3 = withSpecials(encounter3); // eslint-disable-line no-global-assign
const _runEncounter145 = runEncounter;
runEncounter = function (id) { // eslint-disable-line no-global-assign
  if (!['clyde', 'aquitar', 'appledoor'].includes(id)) return _runEncounter145.apply(this, arguments);
  const e = encState(); e.done.push(id); log(`Encounter: ${ENC_NAMES[id]}.`);
  if (id === 'appledoor') return openAppleDoor();
  return openTyphon(id);
};
// The Anims tab: play them without the luck
ANIMS.push(
  { id: 'v145_aquitar', group: 'Events', name: 'Aquitar beach landing: EMERGENCY!', note: 'Lucia calls the SGE to the beach. Preview: no fight.', pic: 'art/heroes/lucianancia/art.jpg' },
  { id: 'v145_apple', group: 'Events', name: "Doctor Apple Door's clinic", note: '"Psst. I need money." Preview: buying costs nothing.', pic: 'art/heroes/appledoor/art.jpg' },
  { id: 'v145_clyde', group: 'Events', name: "Clyde's library", note: 'Three of his spells, take one. Preview: nothing is kept.', pic: 'art/places/clyde_happy.jpg' },
);
const _playAnim145 = playAnim;
playAnim = async function (id) { // eslint-disable-line no-global-assign
  if (id === 'v145_apple') return new Promise(done => openAppleDoor({ preview: true, done: () => { render(); done(); } }));
  if (id === 'v145_clyde') return new Promise(done => clydePick({ preview: true, done: () => { state.screen = 'collection'; render(); done(); } }));
  if (id === 'v145_aquitar') {
    const was = state.screen;
    openTyphon('aquitar'); state.tycine.preview = true; state.tycine.back = was;
    return;
  }
  return _playAnim145.apply(this, arguments);
};
const _tyLeave145b = tyLeave;
tyLeave = function () { // eslint-disable-line no-global-assign
  const s = state.tycine;
  if (!s || !s.preview || (!s.blackDone && !INSTANT)) return _tyLeave145b.apply(this, arguments);
  state.tycine = null; const el = $('snoopo'); el.className = 'snoopo'; el.innerHTML = ''; delete el.dataset.who; document.body.classList.remove('snoopo-on');
  state.screen = s.back || 'collection'; render();
};

// ---------- 10. Save what the run must remember (Lala's fate, Rika's item) ----------
const _saveRun145 = saveRun;
saveRun = function () { // eslint-disable-line no-global-assign
  _saveRun145.apply(this, arguments);
  try { const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (d) { d.v145 = state.v145 || {}; localStorage.setItem(SAVE_KEY, JSON.stringify(d)); } } catch (e) { /* no storage */ }
};
const _loadRun145 = loadRun;
loadRun = function () { // eslint-disable-line no-global-assign
  const ok = _loadRun145.apply(this, arguments);
  try { const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); state.v145 = (d && d.v145) || {}; } catch (e) { state.v145 = {}; }
  return ok;
};
const _newRun145 = newRun;
newRun = function () { state.v145 = {}; return _newRun145.apply(this, arguments); }; // eslint-disable-line no-global-assign

// ---------- 11. Collection (user): Pawns and Enemies fused into one drawer, in collectives ----------
// "Put everyone with that suit under Stentor. Infinite portrait can be the image for that."
const COLLECTIVES = [
  { id: 'stentor', name: 'The Stentor', sub: 'Everyone in the suit', pic: 'art/monsters/full/infinite.jpg', note: 'The blue button and the suit. The mid boss duo, the final boss trio, and the ones who switched sides.',
    foes: ['Geopolitical', 'Stratosphere', 'Stentor L2', 'Infinite', 'Catastrophe', 'Penumbra', 'Thermodynamics'], pawns: ['regicide', 'thermodynamics', 'steve'] },
  { id: 'sge', name: 'SGE', sub: "Laedina's girls", pic: 'art/cards/sge_palace.jpg', note: 'Laedina recruits them; the specials and the Skirts also turn up as rewards.',
    pawns: ['grey', 'blizhard', 'paleturquoise', 'coconia', 'noir', 'lucianancia'], extra: () => sgeGalleryCard() },
  { id: 'aquitar', name: 'Aquitar', sub: 'The beach landing', pic: 'art/monsters/full/yota_nua.jpg', note: 'They land on the beach from stage 3 on. Spare Lala and she can join you.',
    foes: ['Yota Nua', 'Lala Langie', 'Aquitar Warrior', 'Aquitar Archer'], pawns: ['lalalangie'] },
  { id: 'district', name: "Aelita's District", sub: 'The Typhoon', pic: 'art/cards/aelita.jpg', note: 'Aelita Braum, her three specials and her workers.',
    foes: ['Aelita Braum', 'Owa Betsy', 'Kaho Byuabu', 'Mano Shishi', 'District Bouncer', 'District Hostess', 'District Teller'],
    extra: () => colTile('district', { name: 'District Workers', color: '#c23a86', card: 'art/cards/district_logo.jpg' }, 0, { action: 'data-action="district"', sub: 'Her 3 specials and 12 workers' }) },
  { id: 'zaza', name: 'Team Zaza', sub: 'The Snoopo Brothers\' hires', pic: 'art/zaza/bianca_full.jpg', note: 'Vod Blod, Vestia and Bianca.', foes: ['Vod Blod', 'Vestia', 'Bianca'] },
  { id: 'streets', name: 'LadTown streets', sub: 'Criminals and Luke', pic: 'art/monsters/criminal_knight.jpg', note: 'The street crews, Luke Simitar and the escort\'s assassin.',
    foes: ['Criminal (Knight)', 'Criminal (Ranger)', 'Criminal (Caster)', 'Corrupted Guard', 'Thief', 'Criminal (Assassin)', 'Luke Simitar', 'Jet Set'], pawns: ['lukesimitar', 'headoflabor'] },
  { id: 'arena', name: 'The Arena', sub: '1v1 and 2v2', pic: 'art/places/arena.jpg', note: 'LadTown\'s arena fighters.', foes: ['Rogart', 'Riegar', 'Transmogar', 'Ricardo Eduardo', 'Mercurius Aurelius', 'Lancerion Jackhaid'] },
  { id: 'undead', name: 'The Undead', sub: 'Edgar\'s and Apple Door\'s', pic: 'art/heroes/appledoor/art.jpg', note: 'What Necromancy brings back, Lancerion, and the doctor herself.',
    pawns: ['appledoor', 'lancerionjackhaid', 'undeadrogue', 'undeadknight', 'undeadhorse', 'undeadcaster'] },
  { id: 'ladian', name: 'Ladian Guard', sub: 'Guards and marines', pic: 'art/heroes/ruisalgado/face.jpg', note: 'Euler\'s guards and the Ladian marines.', pawnPool: 'Ladian' },
  { id: 'freelance', name: 'Freelancers', sub: 'Recruits for hire', pic: 'art/heroes/mercuriusaurelius/art.jpg', note: 'They join from the rewards or N. Jacha\'s case.', pawns: ['acepikestorm', 'mercuriusaurelius', 'rikathatcher'] },
];
const colPawns = c => (c.pawns || []).concat(c.pawnPool ? Object.keys(HEROES).filter(k => HEROES[k].pool === c.pawnPool && HEROES[k].category !== 'Hero') : []).filter(k => HEROES[k] && HEROES[k].levels[1]);
const colFoes = c => (c.foes || []).filter(n => MONSTERS.some(m => m.name === n));
function collectiveOthers() {
  const inF = new Set(COLLECTIVES.flatMap(colFoes)), inP = new Set(COLLECTIVES.flatMap(colPawns));
  const foes = MONSTERS.filter(m => m.act === 1 && !inF.has(m.name)).map(m => m.name);
  const pawns = Object.keys(HEROES).filter(k => HEROES[k].category !== 'Hero' && HEROES[k].levels[1] && !inP.has(k) && !HEROES[k].escort && HEROES[k].pool !== 'SGE' && HEROES[k].pool !== 'Undead' && !/^undead/.test(k));
  return { id: 'others', name: 'Others', sub: 'Everyone else', pic: 'art/places/tvhouse.jpg', note: 'Nobody else\'s.', foes, pawns };
}
function foeCardSimple(m) {
  const pic = MONSTER_CARDS[m.name.toLowerCase()] || MONSTER_ART[m.name.toLowerCase()] || null;
  const dice = MONSTER_DICE[m.name] ? `<div class="foe-dice">${foeSides(m.name, 1).map(sd => `<img src="${art(foeFaceArt(sd))}" alt="">`).join('')}</div>` : '';
  return `<li class="foe-card" style="--pc:${MONSTER_COLORS[m.type] || MONSTER_COLORS.Grunt}"><button class="foe-pic${MONSTER_CARDS[m.name.toLowerCase()] ? '' : ' is-square'}" ${pic ? zoomA(pic, m.name) : ''}>${pic ? `<img src="${art(pic)}" alt="">` : `<span class="ct-letter">${m.name[0]}</span>`}</button>
    <div class="foe-body"><div class="foe-top"><b>${m.name}</b> <span class="type-tag t-${keyOf(m.type)}">${m.type}</span></div><div class="foe-stats">${m.role ? m.role + ' · ' : ''}${m.row} row · ${m.hpMin === m.hpMax ? m.hpMin : m.hpMin + '-' + m.hpMax} HP</div>
    ${m.notes ? `<div class="muted foe-notes">${m.notes}</div>` : ''}${dice}</div></li>`;
}
COL_TABS.splice(0, COL_TABS.length, ...COL_TABS.filter(t => t[0] !== 'pawns' && t[0] !== 'enemies').flatMap(t => t[0] === 'heroes' ? [t, ['units', 'Units', 'swords']] : [t]));
const _collectionHtml145 = collectionHtml;
collectionHtml = function () { // eslint-disable-line no-global-assign
  if (state.colTab === 'pawns' || state.colTab === 'enemies') state.colTab = 'units';
  if (state.colTab !== 'units') return _collectionHtml145.apply(this, arguments);
  // the old Enemies drawer still writes the best foe cards (encounter odds, ranks): borrow them by name
  state.colTab = 'enemies'; COL_TABS.push(['enemies', '', '']);
  let old = ''; try { old = _collectionHtml145.apply(this, arguments); } finally { COL_TABS.pop(); state.colTab = 'units'; }
  const tpl = document.createElement('template'); tpl.innerHTML = old;
  const cards = {}; tpl.content.querySelectorAll('li.foe-card').forEach(li => { const n = (li.querySelector('.foe-top b') || {}).textContent; if (n && !cards[n]) cards[n] = li.outerHTML; });
  const tail = [...tpl.content.querySelectorAll('.drawer > details')].map(d => d.outerHTML).join(''); // Old test monsters, Events
  const all = [...COLLECTIVES, collectiveOthers()], g = all.find(c => c.id === state.colGroup);
  let body;
  if (g) {
    const pawns = colPawns(g), foes = colFoes(g).map(n => MONSTERS.find(m => m.name === n));
    body = `<button class="btn col-back" data-action="colGroup" data-id="">← All groups</button><div class="col-sec">${g.name}</div><p class="muted col-note">${g.note}</p>
      ${pawns.length || g.extra ? `<div class="col-sec is-sub">On your side</div><div class="ct-grid">${g.extra ? g.extra() : ''}${pawns.map((k, i) => colTile(k, HEROES[k], i + 1, { name: HEROES[k].name.replace(/ \d$/, '') })).join('')}</div>` : ''}
      ${foes.length ? `<div class="col-sec is-sub">As enemies</div><ul class="foe-list">${foes.map(m => cards[m.name] || foeCardSimple(m)).join('')}</ul>` : ''}`;
  } else {
    body = `<p class="muted col-note">Everyone you fight with or against, by group. Tap a group.</p>
      <div class="ct-grid">${all.map((c, i) => colTile(c.id, { name: c.name, color: '#3b4560', card: c.pic }, i, { action: `data-action="colGroup" data-id="${c.id}"`, sub: `${c.sub} · ${colPawns(c).length + colFoes(c).length}` })).join('')}</div>${tail}`;
  }
  const tabs = COL_TABS.map(([t, label, ic]) => `<button class="col-tab ${t === 'units' ? 'is-on' : ''}" data-action="colTab" data-id="${t}">${icon(ic)}<span>${label}</span></button>`).join('');
  return `<div class="sub-screen col-screen"><h2 class="sub-title">Collection</h2><nav class="col-tabs drawers">${tabs}</nav><div class="drawer" data-tab="units">${body}</div><button class="btn" data-action="back">Back</button></div>`;
};
