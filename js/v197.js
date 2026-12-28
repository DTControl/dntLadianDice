// v197 (user, Dec 28): "Each non boss fight should pose lower danger. And be faster. End within 3 turns unless it's a
// specially annoying or tank enemy. Turn 1 losses must be rarer."
//   1. Normal enemies: less HP, smaller hits, smaller shields (tables below). Every gimmick and every die layout stays.
//   2. Rank II (the second time you meet a kind) adds less HP: x1.15 (was x1.3). Rank III keeps x1.6, for the big Act 2 parties.
//   3. Fair opening: on turn 1 of a normal fight the enemies that would kill one of your units roll again.
// Boss fights (mid boss, final boss, Act 1.5 wave 3, the Yota beach landing) keep their exact old numbers.
// All tuning lives in the tables of section 1. Player dice, items and the Auto bot are not touched.

// ======================= 1. The numbers =======================
const BAL197 = {
  // name: [HP min, HP max, die or null (null = die unchanged)]                          before
  foes: {
    'Criminal (Knight)':   [4, 6, ['Sword 2', 'Shield 1', 'Sword 3', 'Blank', 'Sword 2', 'Shield 1']],     // 6-8
    'Criminal (Ranger)':   [3, 4, ['Bow 3', 'Bow 1', 'Bow 2', 'Blank', 'Bow 2', 'Bow 1']],                 // 4-5
    'Criminal (Caster)':   [3, 4, ['Fire 2', 'Wave 1', 'Wave 2', 'Blank', 'Fire 2', 'Rally 1']],           // 3-5
    'Corrupted Guard':     [5, 6, ['Hammer 3', 'Steal 2', 'Sword 2', 'Blank', 'Sword 2', 'Shield 1']],     // 7-9
    'Thief':               [3, 4, ['Steal 2', 'Sword 2', 'Backstab 2', 'Blank', 'Steal 2', 'Sword 1']],    // 4-6
    'Criminal (Assassin)': [4, 4, null],                                                                   // 5-6
    'Aquitar Warrior':     [4, 6, ['Sword 2', 'Shield 1', 'Sword 3', 'Blank', 'Sword 2', 'Shield 1']],     // 6-8
    'Aquitar Archer':      [3, 4, ['Bow 3', 'Bow 1', 'Bow 2', 'Blank', 'Bow 2', 'Bow 1']],                 // 4-5
    'Luke Simitar':        [10, 10, null],                                                                 // 12
    'Vod Blod':            [10, 10, ['Cleave 2', 'Sword 2', 'Sword 3', 'Blank', 'Sword 2', 'Shield 2']],   // 13-14
    'Vestia':              [7, 7, ['Poison 5 Heavy', 'Bolt 2', 'Bolt 2', 'Blank', 'Bolt 3', 'Bolt 2']],    // 9-10
    'Bianca':              [6, 6, ['Regenerate 3', 'Fire 2', 'Regenerate 2', 'Rally 1', 'Heal 2', 'Shield 2']], // 8-9
    'Shadow Beast':              [4, 4, null],                                                             // 5
    'Upper Shadow Beast':        [5, 5, null],                                                             // 6
    'Flying Shadow Beast':       [3, 3, ['Backstab 2 Bleed', 'Leech 2', 'Curse 1', 'Blank', 'Leech 1', 'Curse 1']],       // 4
    'Upper Flying Shadow Beast': [4, 4, ['Backstab 3 Bleed', 'Leech 2', 'Curse 2', 'Heal 2 Self', 'Leech 2', 'Curse 1']], // 5
    'Cyclops Beast':   [10, 10, ['Maul 3 Growth', 'Mend 2', 'Crush 2', 'Blank', 'Sword 3', 'Hammer 3']],   // 13
    'Horseman Beast':  [7, 7, null],                                                                       // 9
    'Boar Beast':      [9, 9, ['Stampede 2', 'Heal 3 Self', 'Reap 1', 'Blank', 'Trample 3', 'Engulf 1']],  // 12
    'Mammoth Beast':   [13, 13, ['Crush 4', 'Maul 3', 'Engulf 2', 'Heal 2', 'Maul 3', 'Heal 2']],          // 17, the tank: may take a 4th turn
  },
  ranks: { 2: { hp: 1.15, plus: 1, blank: 'Sword 1' }, 3: { hp: 1.6, plus: 1, blank: 'Sword 1' } },
  heist: { hp: { thief: 5, aegis: 4, water: 3, ranger: 3 }, aegis: ['Aegis 1', 'Sword 2', 'Sword 1', 'Blank', 'Sword 2', 'Sword 1'] },
  spies: {
    hp: { 'Aquitar Warrior': 3, 'Aquitar Archer': 3, Karibo: 4 },
    aegis: ['Aegis 1', 'Sword 1', 'Shield 1', 'Aegis 1', 'Sword 2', 'Shield 1'],
    warrior: ['Sword 2', 'Shield 1', 'Sword 1', 'Blank', 'Shield 1', 'Sword 1'],
    archer: ['Bow 2', 'Shield 1', 'Bow 1', 'Shield 1', 'Shield 1', 'Blank'],
    karibo: ['Dart 2', 'Shield 1', 'Hide', 'Heal 2', 'Shield 1', 'Blank'],
  },
  aelita: ['Doom', 'Summon', 'Zap 2', 'Curse 2', 'Wave 2', 'Spark 2'],                                      // Zap 3
  // 1 champion can't chew through 9-14 HP in 3 turns. Trob keeps the user's 8. HP only, the Arena's rules and dice stay.
  arenaHp: { Rogart: 8, Riegar: 6, Transmogar: 6, 'Ricardo Eduardo': 7, 'Vod Blod': 8, Vestia: 6, Bianca: 6, 'Kaho Byuabu': 6,
    'Lancerion Jackhaid': 7, Thermodynamics: 5, 'Mercurius Aurelius': 7, Regicide: 9, 'Stentor Dog': 8 },
  openingTries: 60,
};

// Boss fights never read the new numbers.
const bossFight197 = () => ['mid', 'boss', 'beach'].includes(state.fightKind) || (state.fightKind === 'inv15' && inv15().stage >= 3);
const OLD197 = { foes: {}, ranks: { 2: MONSTER_RANKS[2], 3: MONSTER_RANKS[3] } };
for (const [name, [lo, hi, die]] of Object.entries(BAL197.foes)) {
  const m = MONSTERS.find(x => x.name === name); if (!m) { console.warn('v197: no monster', name); continue; }
  OLD197.foes[name] = { hpMin: m.hpMin, hpMax: m.hpMax, die: MONSTER_DICE[name] };
  m.hpMin = lo; m.hpMax = hi; if (die) MONSTER_DICE[name] = die;
}
Object.assign(MONSTER_RANKS, BAL197.ranks);
Object.assign(HEIST, { hp: BAL197.heist.hp, aegis: BAL197.heist.aegis });
Object.assign(SPIES180, BAL197.spies);
AELITA180['Aelita Braum'] = BAL197.aelita;
if (typeof FACE_CACHE !== 'undefined') FACE_CACHE.clear();

makeMonster = (base => function (m, i, hp, rank) { // eslint-disable-line no-global-assign
  const a = [...arguments];
  if (!m || state.testMode) return base.apply(this, a);
  if (bossFight197()) { // the old sheet for this one monster, then the new one back
    const o = OLD197.foes[m.name], die = MONSTER_DICE[m.name];
    if (o) { a[0] = { ...m, hpMin: o.hpMin, hpMax: o.hpMax }; MONSTER_DICE[m.name] = o.die; }
    Object.assign(MONSTER_RANKS, OLD197.ranks);
    try { return base.apply(this, a); } finally { Object.assign(MONSTER_RANKS, BAL197.ranks); if (o) MONSTER_DICE[m.name] = die; }
  }
  if (state.fightKind === 'snoopo') a[3] = 1; // like the heist: the gimmick is the fight, not the rank
  const u = base.apply(this, a), cap = state.fightKind === 'arena' && !state.lukeDuel && BAL197.arenaHp[m.name];
  if (cap && u.maxHp > cap) u.maxHp = u.hp = cap;
  return u;
})(makeMonster);

// ======================= 2. The spies' gas stays at 1 a turn =======================
// "All squares get poisoned by 1" (user). The cloud used to add up (1, 2, 3...), so turn 3 alone cost every stone 3 HP.
// Poison you already carry still fades by 1 a turn as usual; the gas just never stacks on top of itself.
pzoneTick = (base => async function () { // eslint-disable-line no-global-assign
  if (isSpies180() && !state.testMode) for (const h of livingHeroes()) if (!h.charmed && h.tox > 0 && pzoneAt(h.row, h.pos) > 0) h.tox = Math.max(0, h.tox - 1 - V180.spiesPoison);
  return base.apply(this, arguments);
})(pzoneTick);

// ======================= 3. Fair opening =======================
// Before the enemy dice are thrown on turn 1, add up what every one of your units would take if you did nothing. While
// someone would die, the enemies hitting them roll again. Nothing is shown: they simply never open with that throw.
const opening197 = () => state.screen === 'battle' && state.turn === 1 && !state.testMode && !bossFight197();
function openingDamage197() { // hero id -> { dmg, from: [monsters] }
  const out = new Map(), add = (h, d, m) => { const e = out.get(h.id) || { h, dmg: 0, from: [] }; e.dmg += d; if (m && !e.from.includes(m)) e.from.push(m); out.set(h.id, e); };
  for (const m of livingMonsters()) {
    const r = m.intent && m.intent.roll; if (!r) continue;
    const fa = foeAct(r);
    for (const x of hitsOf(m)) add(x.hero, x.dmg * (r.twice || fa.twice ? 2 : 1) + (fa.tox ? r.value : 0) + (x.el === 'Fire' ? 1 : 0) + (fa.bleed ? 1 : 0), m);
    if (r.action === 'Poison' && !m.intent.noCover) { const t = hero(m.intent.targetId); if (t) add(t, r.value, m); }
  }
  for (const e of out.values()) e.dmg += pzoneAt(e.h.row, e.h.pos);
  return out;
}
const lethal197 = () => [...openingDamage197().values()].filter(e => e.from.length && !e.h.dead && e.dmg >= e.h.hp);
function calmOpening197() {
  for (let n = 0; n < BAL197.openingTries; n++) {
    const bad = lethal197(); if (!bad.length) return n;
    const rally = livingMonsters().filter(m => m.intent && m.intent.roll.action === 'Rally'); // their +N is part of the blow
    for (const m of new Set([...bad.flatMap(e => e.from), ...rally])) { m.dodgeRun = 0; m.dodgeLast = null; m.intent = makeIntent(m, rollMonster(m)); }
  }
  return BAL197.openingTries;
}
animateRoll = (base => function (groups) { // eslint-disable-line no-global-assign
  if (groups && groups[0] && groups[0].title === 'Monsters roll' && opening197()) try { calmOpening197(); } catch (e) { console.warn('v197 opening', e); }
  return base.apply(this, arguments);
})(animateRoll);
startTurn = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  if (opening197() && arenaVs() && state.arenaShields) try { calmOpening197(); } catch (e) { console.warn('v197 opening', e); } // the Arena throws later, with yours
  return r;
})(startTurn);
