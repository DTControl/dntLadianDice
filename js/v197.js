// v197 (user, Dec 28): "Each non boss fight should pose lower danger. And be faster. End within 3 turns unless it's a
// specially annoying or tank enemy. Turn 1 losses must be rarer."
// Same day, after playing with the first version: "I don't mind losing a unit. It's about the length and repetitiveness of
// certain battles." So the enemies hit as hard as before v197 again, and the work went into length and variety:
//   1. Normal enemies have less HP and smaller shields / heals (tables below). Attack numbers are the old ones.
//   2. Rank II (the second time you meet a kind) adds less HP: x1.15 (was x1.3).
//   3. Turn 1 can cost you a unit, but never the whole fight (your last unit, your champion, the escorted horse).
//   4. No enemy throws the same face two turns running, or stalls (shield, heal, hide, blank) two turns running.
//   5. The last grunt standing gives up at half HP: no mop-up turns.
//   6. More two-criminal openers, never the same one as your last run; street crews don't repeat inside a run. Luke brings
//      two different goons from all five kinds; the late heist's extra man changes, and the crew's sides can be mirrored.
//   7. No normal fight goes past 5 turns: whoever is left when turn 6 starts gives up, and you win.
// Boss fights (mid boss, final boss, Act 1.5 wave 3, the Yota beach landing) keep their exact old numbers.
// All tuning lives in the tables of section 1. Player dice, items and the Auto bot are not touched.

// ======================= 1. The numbers =======================
const BAL197 = {
  // name: [HP min, HP max, die or null (null = die unchanged)]                          before
  foes: {
    'Criminal (Knight)':   [4, 6, ['Sword 3', 'Shield 1', 'Sword 3', 'Blank', 'Sword 2', 'Shield 1']],     // 6-8
    'Criminal (Ranger)':   [3, 4, null],                 // 4-5
    'Criminal (Caster)':   [3, 4, null],           // 3-5
    'Corrupted Guard':     [5, 6, ['Hammer 3', 'Steal 2', 'Sword 3', 'Blank', 'Sword 2', 'Shield 1']],     // 7-9
    'Thief':               [3, 4, null],    // 4-6
    'Criminal (Assassin)': [4, 4, null],                                                                   // 5-6
    'Aquitar Warrior':     [4, 6, ['Sword 3', 'Shield 1', 'Sword 3', 'Blank', 'Sword 2', 'Shield 1']],     // 6-8
    'Aquitar Archer':      [3, 4, null],                 // 4-5
    'Luke Simitar':        [9, 9, null],                                                                 // 12
    'Vod Blod':            [10, 10, null],   // 13-14
    'Vestia':              [7, 7, null],    // 9-10
    'Bianca':              [6, 6, ['Regenerate 3', 'Fire 2', 'Regenerate 2', 'Rally 1', 'Heal 2', 'Shield 2']], // 8-9
    'Shadow Beast':              [4, 4, null],                                                             // 5
    'Upper Shadow Beast':        [5, 5, null],                                                             // 6
    'Flying Shadow Beast':       [3, 3, null],       // 4
    'Upper Flying Shadow Beast': [4, 4, ['Backstab 4 Bleed', 'Leech 3', 'Curse 2', 'Heal 2 Self', 'Leech 2', 'Curse 2']], // 5
    'Cyclops Beast':   [9, 9, ['Maul 3 Growth', 'Mend 2', 'Crush 2', 'Blank', 'Sword 3', 'Hammer 3']],   // 13
    'Horseman Beast':  [6, 6, null],                                                                       // 9
    'Boar Beast':      [8, 8, ['Stampede 3', 'Heal 3 Self', 'Reap 1', 'Blank', 'Trample 3', 'Engulf 1']],  // 12
    'Mammoth Beast':   [11, 11, null],          // 17, the tank: may take a 4th turn
  },
  ranks: { 2: { hp: 1.15, plus: 1, blank: 'Sword 1' }, 3: { hp: 1.6, plus: 1, blank: 'Sword 2' } },
  heist: { hp: { thief: 5, aegis: 4, water: 3, ranger: 3 }, aegis: ['Aegis 1', 'Sword 2', 'Sword 1', 'Blank', 'Sword 2', 'Sword 1'] },
  spies: {
    hp: { 'Aquitar Warrior': 3, 'Aquitar Archer': 3, Karibo: 4 },
    aegis: ['Aegis 1', 'Sword 1', 'Shield 1', 'Aegis 1', 'Sword 2', 'Shield 1'],
    warrior: ['Sword 2', 'Shield 1', 'Sword 1', 'Blank', 'Shield 1', 'Sword 1'],
    archer: ['Bow 2', 'Shield 1', 'Bow 1', 'Shield 1', 'Shield 1', 'Blank'],
    karibo: ['Dart 2', 'Shield 1', 'Hide', 'Heal 2', 'Shield 1', 'Blank'],
  },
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
  if (['snoopo', 'heist', 'luke'].includes(state.fightKind)) a[3] = 1; // the gimmick is the fight, not the rank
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

// ======================= 3. Turn 1 never costs the whole fight =======================
// Losing a unit on turn 1 is fine (user). Only an opening that would end the fight if you did nothing is thrown again:
// everyone dead, the Arena champion(s) dead, or the escorted horse dead.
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
const lethal197 = () => {
  const dead = [...openingDamage197().values()].filter(e => e.from.length && !e.h.dead && e.dmg >= e.h.hp), ids = new Set(dead.map(e => e.h.id));
  const horse = dead.filter(e => e.h.escort); if (horse.length) return horse;
  return livingHeroes().filter(h => !h.escort).every(h => ids.has(h.id)) ? dead : [];
};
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

// ======================= 4. No repeated enemy turns =======================
const STALL197 = new Set(['Shield', 'Heal', 'Hide', 'Blank', 'Aegis', 'Mend', 'Regrow', 'Purify', 'Regenerate', 'Cleanse', 'Rally', 'Bless']);
const face197 = r => `${r.action} ${r.value || 0}`;
rollMonster = (base => function (m) { // eslint-disable-line no-global-assign
  let r = base.apply(this, arguments);
  if (!m || !m.sides || state.testMode || state.screen !== 'battle' || bossFight197()) return r;
  const now = `${state.fight}:${state.turn}`, t = m.last197 || (m.last197 = {});
  if (t.at !== now) { t.prev = t.cur; t.at = now; } // a second roll in the same turn still compares with last turn
  for (let n = 0; n < 12 && t.prev && (face197(r) === face197(t.prev) || (STALL197.has(r.action) && STALL197.has(t.prev.action))); n++) r = base.apply(this, arguments);
  t.cur = { action: r.action, value: r.value };
  return r;
})(rollMonster);

// ======================= 5. The last grunt gives up =======================
surrenderCheck = (base => function () { // eslint-disable-line no-global-assign
  if (base.apply(this, arguments)) return true;
  if (state.testMode || state.phase === 'won' || state.arena || state.fightKind === 'inv15' || bossFight197() || (state.awayFoes || []).length) return false;
  const foes = livingMonsters(), m = foes[0];
  if (foes.length !== 1 || state.monsters.length < 2 || m.type !== 'Grunt' || m.hp > m.maxHp / 2 || m.heistRole === 'thief') return false;
  const beast = SHADOW_NAMES_157.has(m.kind || m.name);
  m.surrendered = true; m.hp = 0; m.noted = true;
  log(beast ? `${m.label} ${m.name} is the last one and badly hurt. It melts back into the dark.` : `${m.label} ${m.name} is the last one standing and badly hurt: that's enough, he surrenders.`);
  if (!INSTANT) foeSay(m.id, beast ? 'Hsss...' : pick(['I\'m done! Take it!', 'Not worth it!', 'Alright, you win!']), 1800);
  return true;
})(surrenderCheck);

// ======================= 6. Crews don't repeat =======================
SQUADS.push({ act: 1, from: 1, to: 1, name: 'Purse cutters', members: ['Thief', 'Criminal (Ranger)'] },
  { act: 1, from: 1, to: 1, name: 'Hexed thugs', members: ['Criminal (Knight)', 'Criminal (Caster)'] }); // still 2 criminals (user, v115)
const OPENER197 = 'ladiandice-last-opener';
pickMonsters = (base => function () { // eslint-disable-line no-global-assign
  let out = base.apply(this, arguments);
  if (state.fightKind !== 'fight' || state.testMode) return out;
  const key = l => l.map(m => m.name).sort().join('+'), first = state.act === 1 && state.smallFight <= 1;
  if (first || !state.crews197) state.crews197 = [];
  let last = null; if (first) try { last = localStorage.getItem(OPENER197); } catch (e) { /* private mode */ }
  for (let n = 0; n < 12 && (key(out) === last || state.crews197.includes(key(out))); n++) out = base.apply(this, arguments);
  state.crews197.push(key(out));
  if (first && !state.sandbox) try { localStorage.setItem(OPENER197, key(out)); } catch (e) { /* private mode */ }
  return out;
})(pickMonsters);
// Luke's goons: any two different street criminals (it was Knight / Ranger / Caster, often the same one twice).
lukeCrew = function () { // eslint-disable-line no-global-assign
  const kinds = shuffle(['Criminal (Knight)', 'Criminal (Ranger)', 'Criminal (Caster)', 'Thief', 'Corrupted Guard']);
  return ['Luke Simitar', ...kinds.slice(0, state.lukeGoons || 2)].map(n => MONSTERS.find(m => m.name === n)).filter(Boolean);
};
// The heist keeps the user's Thief + Aegis crook + Dampen crook. The 4th man (encounter 2) is a Ranger, a Caster or a Guard.
pickMonsters = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  if (state.fightKind !== 'heist' || out.length < 4) return out;
  const extra = pick(['Criminal (Ranger)', 'Criminal (Caster)', 'Corrupted Guard']);
  return out.map(m => m.name === 'Criminal (Ranger)' ? MONSTERS.find(x => x.name === extra) : m);
})(pickMonsters);
zazaColumn = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  if (state.fightKind === 'heist' && !state.testMode) {
    const x = state.monsters.find(m => !m.heistRole && m.kind !== 'Criminal (Ranger)');
    if (x) Object.assign(x, x.kind === 'Corrupted Guard' ? { row: 'front', sub: 0, col: 2 } : { row: 'back', sub: 0, col: 0 });
    if (Math.random() < 0.5) for (const m of state.monsters) if (m.col != null) m.col = 2 - m.col;
  }
  return r;
})(zazaColumn);

// ======================= 7. Nothing past 5 turns =======================
// The heist (gone after 5 with your gold) and the escort (4) keep the user's own clocks: they end before this one.
const MAX_TURNS197 = 5;
startTurn = (base => function () { // eslint-disable-line no-global-assign
  if (state.screen === 'battle' && !state.testMode && !bossFight197() && state.fightKind !== 'heist' && state.turn > MAX_TURNS197 && livingMonsters().length && !wiped() && !['won', 'lost'].includes(state.phase)) {
    const beast = state.fightKind === 'shadow';
    return foesGiveUp(beast ? 'The beasts have had enough: they melt back into the dark.' : 'They have had enough: the fight is yours.', beast ? ['Hsss...', 'Grrr...'] : ['Enough!', "You're too stubborn!", 'We are done here!']);
  }
  return base.apply(this, arguments);
})(startTurn);
