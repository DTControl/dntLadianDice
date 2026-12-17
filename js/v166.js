// LadianDice v166 (user, Dec 15): the "1000 cuts" Boost build around Kichiro.
//   Electric   a new element. An Electric hit puts Thunder on the target and its 4 neighbours (no chaining). Thunder
//              doesn't stack and stays all fight. Thunder + Water (Dampen), either order = Stunned next turn, and that
//              unit is immune to Thunder for the rest of the fight.
//   Kichiro    new L1-L3 dice (data.js). From L2 his Boosts hit a 1x3 column of allies; at L3 Rewrite Fate fires twice.
//   Foresight  every Boost USE (v168: not Empower) on your side throws one of Kichiro's cards at a random enemy: 1 damage,
//              Direct at L3. It counts uses, not points (user). A card visibly flies from his stone.
//   Items      Echo Deck (Boosts x2), Rally Banner (Empower hits a row of 3), Grand Boost (Boost hits everyone),
//              Booster (your Empowers become Boosts), Grudge Spring (took damage: next die +2, counts as a Boost).
//   Stones     every hero stone shows its passive as a small gem (tap/hover = the rule); it flashes when it fires.
//   Rewrite    Rewrite Fate opens a card-table window with the ally's real 3D die: spin it, lock a side, it glides over.

// ======================= 1. Electric and Thunder =======================
if (typeof KW_ORDER_157 !== 'undefined') KW_ORDER_157.push(['electric', 'lightning']); // the colour dice: bow/orb with the bolt
if (typeof FACE_CACHE !== 'undefined') FACE_CACHE.clear();
const _kindOfRoll166 = kindOfRoll;
kindOfRoll = function (r) { return r && elementOf(r) === 'Electric' ? 'air' : _kindOfRoll166.apply(this, arguments); }; // eslint-disable-line no-global-assign

const isFoe166 = u => !!u && (state.monsters || []).includes(u);
// The 4 squares around a unit (left, right, up, down) on its own board.
function thunderNear(u) {
  if (isFoe166(u)) {
    ensureCols();
    const bands = foeBands(), bi = x => bands.findIndex(([r, s]) => r === (x.row === 'back' ? 'back' : 'front') && s === (x.sub || 0));
    const b0 = bi(u);
    return livingMonsters().filter(x => x !== u && ((bi(x) === b0 && Math.abs(x.col - u.col) === 1) || (x.col === u.col && Math.abs(bi(x) - b0) === 1)));
  }
  const ri = ROWS.indexOf(u.row);
  return livingHeroes().filter(x => x !== u && ((x.row === u.row && Math.abs(x.pos - u.pos) === 1) || (x.pos === u.pos && Math.abs(ROWS.indexOf(x.row) - ri) === 1)));
}
// v182 (user, Dec 16): Thunder STACKS. Every Electric hit adds stacks (its number on the target, 1 on each neighbour).
// At 10 stacks: Overload, stunned, and the 10 are spent. Thunder + Dampen = Shock: stunned + 3 damage, then Shocked.
function addThunder(u, n = 1) {
  if (!u || u.dead || u.hp <= 0 || u.thunderProof) return false;
  n = Math.max(1, Math.round(n || 1));
  const had = u.thunder || 0;
  u.thunder = had + n;
  log(`${unitName(u)} gets Thunder +${n} (${u.thunder}/${THUNDER_MAX}).`); thunderFx(u);
  stormCheck(u);
  if (u.thunder >= THUNDER_MAX && u.hp > 0) overloadHit(u);
  return true;
}
const THUNDER_MAX = 10, SHOCK_DMG = 3;
function comboDamage(u, d, who, how) {
  if (!u || u.hp <= 0) return 0;
  const got = tickHit(u, d);
  state.hits = { ...(state.hits || {}), [u.id]: got };
  if (u.hp === 0) {
    if (!isFoe166(u)) { u.dead = true; u.killedBy = u.killedBy || { who, how }; log(`${u.name} died. Dead stays dead.`); }
    else log(`${unitName(u)} is down.`);
  }
  return got;
}
// 10 Thunder stacks: Overload = stunned, the 10 stacks are spent.
function overloadHit(u) {
  u.thunder = Math.max(0, (u.thunder || 0) - THUNDER_MAX);
  if (isFoe166(u)) u.stunned = true; else u.stun = 1;
  log(`Overload! 10 Thunder on ${unitName(u)}: stunned${isFoe166(u) ? ', it loses its turn' : ', no roll next turn'}.`);
  if (typeof comboBanner182 === 'function') comboBanner182(u, 'overload');
  stormFx(u, 'OVERLOAD!', '✦ STUN');
}
// Thunder + Water (Dampen): Shock = stunned + 3 damage, then Shocked (immune to Thunder for the fight).
function stormCheck(u) {
  if (!u || !u.thunder || !(u.dampen > 0) || u.thunderProof || u.hp <= 0) return;
  u.thunder = 0; u.thunderProof = true;
  if (isFoe166(u)) u.stunned = true; else u.stun = 1;
  const got = comboDamage(u, SHOCK_DMG, 'Shock', 'Thunder + Water');
  log(`Shock! Water and Thunder meet on ${unitName(u)}: ${got} damage and stunned${isFoe166(u) ? ', it loses its turn' : ', no roll next turn'}. Now Shocked: immune to Thunder for the rest of the fight.`);
  if (typeof comboBanner182 === 'function') comboBanner182(u, 'shock');
  stormFx(u, 'SHOCK!', `-${SHOCK_DMG} STUN`);
}
function electricHit(t, n = 1) {
  if (!t || t.hp <= 0) return;
  const near = thunderNear(t); // who stands next to it before anything happens
  addThunder(t, n);
  const recipients = [];
  for (const x of near) if (addThunder(x, 1)) recipients.push(x.id);
  combatFx.spread(t.id, recipients);
}
const _heroHitEffects166 = heroHitEffects;
heroHitEffects = function (h, t, roll) { // eslint-disable-line no-global-assign
  const r = _heroHitEffects166.apply(this, arguments);
  if (roll && elementOf(roll) === 'Electric' && t && t.hp > 0) electricHit(t, roll.value || 1);
  return r;
};
const _addDampen166 = addDampen;
addDampen = function (u) { const r = _addDampen166.apply(this, arguments); stormCheck(u); return r; }; // eslint-disable-line no-global-assign
const _v141FightStart166 = v141FightStart;
v141FightStart = function () { for (const u of [...(state.heroes || []), ...(state.monsters || [])]) { u.thunder = 0; u.thunderProof = false; } CARDS166.q = 0; return _v141FightStart166.apply(this, arguments); }; // eslint-disable-line no-global-assign

// Rules: Thunder replaces the old Shock (nothing gives Shock out anymore).
if (typeof STATUS_INFO !== 'undefined') STATUS_INFO.thunder = { name: 'Thunder', rule: 'From Electric hits: the hit\'s number in stacks on the target, +1 on each of the 4 units next to it. Stacks stay all fight. 10 stacks = Overload: stunned, the 10 are spent. Thunder + Water (Dampen), either order = Shock: 3 damage + stunned, then Shocked.' };
// v166b (user): after the Storm stun the unit is Shocked (was 'Charged' until Dec 15): immune to Thunder for the rest of the fight, shown on the stone.
if (typeof STATUS_INFO !== 'undefined') {
  STATUS_INFO.shock = STATUS_INFO.thunder; // the Thunder chip uses the old Shock slot
  STATUS_INFO.charged = { name: 'Shocked', rule: 'Immune to Thunder for the rest of the fight. It already took a Shock (Thunder + Water: 3 damage + stun).' };
}
if (typeof SX163 !== 'undefined') SX163.charged = { ic: 'ϟ', fx: '<b></b><b></b><b></b>' };
if (typeof RU_STATUS !== 'undefined') { const i = RU_STATUS.findIndex(r => r[0] === 'shock'); const row = ['shock', '⚡', 'Thunder', STATUS_INFO.thunder.rule]; if (i >= 0) RU_STATUS.splice(i, 1, row, ['charged', 'ϟ', 'Charged', STATUS_INFO.charged.rule]); else RU_STATUS.push(row, ['charged', 'ϟ', 'Charged', STATUS_INFO.charged.rule]); }

const _slabStatus166 = slabStatus;
slabStatus = function (u, foe) { // eslint-disable-line no-global-assign
  const st = _slabStatus166.apply(this, arguments);
  if (!u || u.dead || u.hp <= 0) return st;
  if (u.thunder) st.push(['shock', `⚡${u.thunder}`, `Thunder ${u.thunder}/10: at 10 it Overloads (stunned). Water (Dampen) on it = Shock: 3 damage + stunned`]);
  if (u.thunderProof) st.push(['charged', 'ϟ', 'Shocked: immune to Thunder for the rest of the fight']);
  return st;
};

// ---------- the look of it ----------
const fx166On = () => !INSTANT && !reduced() && state.screen === 'battle';
function thunderFx(u) {
  if (combatFx.apply('shock', u.id)) return;
  if (!fx166On()) return;
  setTimeout(() => {
    const slab = slabOf(u.id); if (!slab) return;
    const r = pageRect(slab), cx = r.left + r.width / 2, top = r.top;
    const bolt = fxNode('fx-bolt166', { left: cx + 'px', top: (top - 70) + 'px' }, '<svg viewBox="0 0 40 110" width="40" height="110"><path d="M24 0 L6 52 L20 52 L10 110 L36 40 L21 40 L32 0 Z" fill="#fff8a8" stroke="#f0c020" stroke-width="3" stroke-linejoin="round"/></svg>');
    fxPlay(bolt, [{ opacity: 0, transform: 'translate(-50%,-20px) scaleY(.4)' }, { opacity: 1, transform: 'translate(-50%,0) scaleY(1)', offset: .25 }, { opacity: 1, offset: .55 }, { opacity: 0, transform: 'translate(-50%,0) scaleY(1)' }], { duration: 520, easing: 'ease-out' });
    slab.animate([{ filter: 'none' }, { filter: 'brightness(1.8) drop-shadow(0 0 8px #ffe840)' }, { filter: 'none' }], { duration: 360 });
  }, 120);
}
function stormFx(u, word = 'STORM!', sub = 'STUN') {
  if (!fx166On()) return;
  setTimeout(() => {
    const slab = slabOf(u.id); if (!slab) return;
    const r = pageRect(slab), cx = r.left + r.width / 2, cy = r.top + r.height * 0.5;
    for (let j = 0; j < 12; j++) {
      const ang = j / 12 * 360 + rnd(-10, 10);
      const ln = fxNode('fx-line', { left: cx + 'px', top: cy + 'px', width: rnd(40, 76) + 'px', height: '4px', background: 'linear-gradient(90deg, transparent, #ffe84a)' });
      fxPlay(ln, [{ transform: `rotate(${ang}deg) translateX(6px) scaleX(.1)`, opacity: 0 }, { transform: `rotate(${ang}deg) translateX(26px) scaleX(1)`, opacity: 1, offset: .35 }, { transform: `rotate(${ang}deg) translateX(48px) scaleX(.4)`, opacity: 0 }], { duration: 560, easing: 'ease-out' });
    }
    const el = fxNode('fx-combo', { left: cx + 'px', top: cy + 'px' }, `<b>${word}</b><span>${sub}</span>`);
    el.style.setProperty('--c1', '#ffe84a'); el.style.setProperty('--c2', '#2a6ad8');
    fxPlay(el, [
      { transform: 'translate(-50%,-50%) scale(2.6) rotate(-10deg)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(.92) rotate(-6deg)', opacity: 1, offset: .14 },
      { transform: 'translate(-50%,-50%) scale(1.05) rotate(-6deg)', opacity: 1, offset: .22 },
      { transform: 'translate(-50%,-50%) scale(1) rotate(-6deg)', opacity: 1, offset: .78 },
      { transform: 'translate(-50%,-90%) scale(.96) rotate(-6deg)', opacity: 0 },
    ], { duration: 1500, easing: 'ease-out' });
    slab.animate([{ filter: 'none' }, { filter: 'brightness(2) drop-shadow(0 0 12px #6ab0ff)' }, { filter: 'none' }], { duration: 480 });
    Sfx.shock ? Sfx.shock() : Sfx.crit && Sfx.crit();
  }, 260);
}

// ======================= 2. Kichiro's passive: Foresight =======================
if (typeof LEVEL_PASSIVES !== 'undefined') LEVEL_PASSIVES.kichiro = [
  [1, 'foresight', 'Foresight', 'Whenever Kichiro or an ally Boosts, he throws one card per Boost point at random enemies: 1 damage each (Boost 3 = 3 cards; on 3 allies = 9). Cards ignore Weaken. Empower does not count.'],
  [3, 'foresight3', 'Foresight III', 'His cards deal Direct damage (straight through shields).'],
];
const CARDS166 = { q: 0, mute: 0 };
const seer166 = () => livingHeroes().find(h => hasPassive(h, 'foresight') && !h.charmed);
const CARD_SIDE166 = parseSide('Card Trick 1');
const cardImg166 = () => { try { return art(faceArt({ ...CARD_SIDE166, value: 1 }, 'kichiro')); } catch (e) { return art('art/dice/kichiro/boost_1.png'); } };
function cardHit166(k, t) {
  if (!t || t.hp <= 0) t = pick(livingMonsters());
  if (!t) return null;
  const direct = hasPassive(k, 'foresight3');
  let d;
  if (direct) { d = Math.min(1, t.hp); t.hp = Math.max(0, t.hp - 1); } else d = tickHit(t, 1);
  state.hits = { ...(state.hits || {}), [t.id]: d };
  log(`Kichiro's card hits ${unitName(t)}: ${d}${direct ? ' (direct)' : ''}.`);
  if (t.hp === 0) log(`${unitName(t)} is down.`);
  return t;
}
foresight = function (n) { // eslint-disable-line no-global-assign
  if (CARDS166.mute) return;
  const k = seer166(); if (!k) return;
  n = n == null ? 1 : n;
  if (INSTANT) { for (let i = 0; i < n; i++) cardHit166(k); return; }
  CARDS166.q += n;
};
// The cards fly one by one from Kichiro's stone, each lands its 1 damage, then the action finishes.
async function playCards166() {
  // v174: a card per Boost point can mean 20+ cards. They leave Kichiro's stone ~90ms apart and land on their own
  // (a machine gun, not a queue), each picking a living enemy as it leaves.
  const flights = [];
  while (CARDS166.q > 0 && livingMonsters().length) {
    CARDS166.q--;
    const k = seer166(); if (!k) break;
    const t = pick(livingMonsters().filter(m => m.hp > 0)); if (!t) break;
    passivePing(k.id, 'foresight');
    const from = portraitOf(k.id), to = portraitOf(t.id);
    const land = () => { cardHit166(k, t); if (Sfx.hit) Sfx.hit(); render(); };
    flights.push(from && to ? fly(from, to, cardImg166(), { size: 38, spin: 720 }).then(land, land) : Promise.resolve(land()));
    await pause(flights.length > 6 ? 60 : 110);
  }
  await Promise.all(flights);
  CARDS166.q = 0;
  await pause(140);
}
const _afterUse166 = afterUse;
afterUse = function () { // eslint-disable-line no-global-assign
  if (CARDS166.q > 0 && !INSTANT && state.screen === 'battle') {
    state.anim = true; render();
    return playCards166().then(() => { state.anim = false; _afterUse166(); }, () => { state.anim = false; _afterUse166(); });
  }
  return _afterUse166.apply(this, arguments);
};
// Cards owed outside an action (Grudge Spring at roll time): played as soon as the board is free.
function kickCards166() {
  if (!CARDS166.q || INSTANT) return;
  if (state.anim || state.rolling || !['rolling', 'assign', 'intent'].includes(state.phase)) return setTimeout(kickCards166, 300);
  state.anim = true;
  playCards166().then(() => { state.anim = false; if (!livingMonsters().length) _afterUse166(); else render(); });
}

// ======================= 3. Area Boost / Empower =======================
// boostArea: 'col' (Kichiro's 1x3 column, L2+), 'row' (Rally Banner: Empower on a row of 3), 'all' (Grand Boost).
function areaAllies166(h, t) {
  const kind = h.roll.boostArea, ok = h.roll.action === 'Boost' ? boostable : empowerable;
  return livingHeroes().filter(x => !x.charmed && (kind === 'all' || (kind === 'col' ? x.pos === t.pos : x.row === t.row)) && ok(x, h));
}
const _useOnHero166 = useOnHero;
useOnHero = function (targetId) { // eslint-disable-line no-global-assign
  const h = hero(state.selected), t = hero(targetId);
  if (h && t && !t.dead && !state.anim && usable(h) && h.roll && h.roll.boostArea && (h.roll.action === 'Boost' || h.roll.action === 'Empower')) {
    const list = areaAllies166(h, t);
    if (!list.length) { state.warn = `${sideName(h.roll)} needs an ally with an unused ${h.roll.action === 'Boost' ? 'attack, shield or heal' : 'attack'} die ${h.roll.boostArea === 'col' ? 'in that column' : h.roll.boostArea === 'row' ? 'in that row' : ''}.`; return render(); }
    return aoeSupport166(h, list);
  }
  if (h && t && h.roll && h.roll.action === 'Rewrite' && rewritable(t, h)) glowStone166(h.id, '#ffd34a');
  return _useOnHero166.apply(this, arguments);
};
function aoeSupport166(h, list) {
  snapshot(); state.warn = null;
  const times = h.double === 'ready' ? 2 : 1;
  if (times > 1) { h.double = null; log(`x2: ${h.name}'s ${sideName(h.roll)} works twice.`); }
  const roll = h.roll, v = roll.value;
  const once = () => {
    CARDS166.mute++;
    try { for (const t of list) if (!t.dead) applyOnce(h, t, v); } finally { CARDS166.mute--; }
    if (roll.action === 'Boost') foresight(v * list.filter(t => !t.dead).length); // v174 (user): a card per Boost point, per ally; Empower never counts (v168)
  };
  const done = () => { h.used = true; afterUse(); };
  if (INSTANT || !ACTION_FX[roll.action]) { for (let k = 0; k < times; k++) once(); return done(); }
  state.anim = true; h.used = true;
  (async () => {
    for (let k = 0; k < times; k++) {
      await Promise.all(list.map(t => fly(portraitOf(h.id), portraitOf(t.id), ACTION_FX[roll.action](roll), { size: 46, spin: 360 })));
      once(); render(); if (k + 1 < times) await pause(260);
    }
    state.anim = false; done();
  })();
}

// ======================= 4. The items =======================
const V166_ITEMS = [
  ['Echo Deck', 'Rare', 'scroll', 'When your die lands on a Boost, it gets x2: you use it twice, on the same ally or on two different ones. For Kichiro that is two Boosts, so twice the cards.', [{ type: 'boostTwice' }],
    'x2 on a Boost = the Boost again (+2-3) on its 1-3 Boost faces, about 3, plus a Foresight card: Rare.'],
  ['Rally Banner', 'Rare', 'star', 'Your Empower (not Boost) hits a whole row: every ally in the row you tap with an attack die gets it (3x1). Empower is not a Boost, so it throws no Kichiro cards.', [{ type: 'empowerRow' }],
    'Empower N on up to 3 allies instead of 1 = +2N, on 1-2 faces: about 4 with Empower 1-2. Rare (user: the AoE items are Rare).'],
  ['Grand Boost', 'Rare', 'crown', 'Your Boosts hit every ally (3x3). Kichiro throws a card per Boost point on every ally.', [{ type: 'boostAll' }],
    'Boost on ~4 allies instead of 1 = +3x the Boost, on 1-3 faces: 6+, capped to one Foresight card so it isn\'t a boss one-shot. Rare (user).'],
  ['Booster', 'Uncommon', 'feather', 'Your Empowers become Boosts: they also work on shields and heals, and each Boost point throws a Kichiro card.', [{ type: 'booster' }],
    'Same number, wider targets (+1 pip) on 1-2 faces, and it unlocks the Boost items: 2. Uncommon.'],
  ['Grudge Spring', 'Uncommon', 'ring', 'Boost yourself: if you took damage in the enemy turn, your next attack, shield or heal die is Boosted +2. It is a real Boost, so Kichiro throws 2 cards.', [{ type: 'grudgeBoost' }],
    '+2 on most turns you get hit (half the turns or so) = about 1-2, plus a card: Uncommon.'],
];
for (const [name, rarity, icon, desc, mods, why] of V166_ITEMS) {
  const key = keyOf(name);
  ITEMS[key] = { name, rarity, icon, desc, mods, family: null, late: false, why, build: 'Boost' };
  itemKeyByName[name] = key;
  FAMILY_OF[name] = { name, rarity, icon, keys: [key], text: desc };
}
const _liveSides166 = liveSides;
liveSides = function (unit) { // eslint-disable-line no-global-assign
  const out = _liveSides166.apply(this, arguments);
  if (!unit || unit.foe || !Array.isArray(out) || typeof allMods !== 'function') return out;
  const has = t => gearHas(unit, t);
  if (!has('booster') && !has('empowerRow') && !has('boostAll')) return out;
  return out.map(sd => {
    if (!sd) return sd;
    let s = sd;
    if (has('booster') && s.action === 'Empower' && !s.haste) s = { ...s, action: 'Boost', assist: false, label: `Boost ${s.value}`, face: undefined, gear: true };
    if (has('empowerRow') && s.action === 'Empower' && !s.haste) s = { ...s, boostArea: 'row', area: [3, 1], label: `${s.label || `Empower ${s.value}`} 3x1`, gear: true };
    if (has('boostAll') && s.action === 'Boost') s = { ...s, boostArea: 'all', area: [3, 3], label: `Boost ${s.value} 3x3`, gear: true };
    return s;
  });
};
const BOOSTABLE166 = ['Damage', 'Colossus', 'Shield', 'Heal', 'DivineHeal'];
const _applyPassives166 = applyPassives;
applyPassives = function () { // eslint-disable-line no-global-assign
  _applyPassives166.apply(this, arguments);
  for (const h of state.heroes || []) {
    if (h.dead || !h.roll || h.used || !gearHas(h, 'boostTwice')) continue;
    if (h.roll.action === 'Boost' && !h.btSet && h.double !== 'ready') { h.double = 'ready'; h.dblN = 2; h.btSet = true; h.roll.x2 = true; }
    else if (h.btSet && h.roll.action !== 'Boost') { if (h.double === 'ready') h.double = null; h.btSet = false; }
  }
};
const _rollHero166 = rollHero;
rollHero = function (u) { // eslint-disable-line no-global-assign
  if (u && u.btSet) { if (u.double === 'ready') u.double = null; u.btSet = false; } // a reroll: decide again
  const r = _rollHero166.apply(this, arguments);
  if (u && r && u.grudge && BOOSTABLE166.includes(r.action)) {
    r.value += 2; r.grudge = 2; r.text = `${r.text || r.value - 2}+2`;
    if (!u.grudgeCard) { u.grudgeCard = true; log(`Grudge Spring: ${u.name} was hurt, so ${u.name} Boosts their own die +2.`); foresight(2); setTimeout(kickCards166, 50); }
  }
  return r;
};
const _endTurn166 = endTurn;
endTurn = function () { for (const h of state.heroes || []) h.pre166 = h.hp; return _endTurn166.apply(this, arguments); }; // eslint-disable-line no-global-assign
const _startTurn166 = startTurn;
startTurn = function () { // eslint-disable-line no-global-assign
  for (const h of state.heroes || []) { h.btSet = false; h.grudge = !h.dead && h.pre166 != null && h.hp < h.pre166 && gearHas(h, 'grudgeBoost'); h.grudgeCard = false; h.pre166 = null; }
  return _startTurn166.apply(this, arguments);
};

// ======================= 5. Help text =======================
const _sideHelp166 = sideHelp;
sideHelp = function (sd) { // eslint-disable-line no-global-assign
  const t = _sideHelp166.apply(this, arguments) || '';
  if (!sd) return t;
  const v = sd.value;
  if (sd.boostArea === 'col') return `Boost +${v} on a 1x3 COLUMN: tap any ally, every ally in that column with an unused attack, shield or heal die gets +${v}. Kichiro throws ${v} cards per ally.`;
  if (sd.boostArea === 'all') return `Boost +${v} on EVERY ally with an unused attack, shield or heal die (Grand Boost). Kichiro throws ${v} cards per ally.`;
  if (sd.boostArea === 'row') return `Empower +${v} on a ROW of 3: tap an ally, every ally in that row with an unused attack die gets +${v} (Rally Banner).`;
  const THUNDER_DAMPEN = 'Thunder + Dampen, in either order = Stunned, then Shocked.';
  if (sd.action === 'Damage' && elementOf(sd) === 'Electric') return `${sd.area ? `${v} to every enemy in a 2x2` : `Hit for ${v}`} + Thunder (it jumps once to the 4 units next to the target). ${typeLine(sd)} ${THUNDER_DAMPEN}`;
  if (sd.action === 'Damage' && sd.area && elementOf(sd) === 'Water') return `${v} to every enemy in a 2x2 + 1 Dampen each. ${typeLine(sd)} ${THUNDER_DAMPEN}`;
  return t;
};

// ======================= 6. Passives on the stone: see v167 (passive gems v2) =======================
function glowStone166(id, c) {
  if (!fx166On()) return;
  const slab = slabOf(id); if (!slab) return;
  const p = slab.querySelector('.portrait') || slab;
  p.animate([{ filter: 'none' }, { filter: `brightness(1.7) drop-shadow(0 0 10px ${c})` }, { filter: 'none' }], { duration: 560, easing: 'ease-out' });
}

// ======================= 7. Rewrite Fate: spin the die, lock a side =======================
const RW166 = { open: false, el: null, R: null, scene: null, cam: null, die: null, raf: 0, cur: 0, drag: null, snap: null, heroId: null, selSeen: null };
const RW_SIDE = [1, 6, 2, 5, 3, 4]; // material index -> side number (the tray's layout, like the title dice)
const rwGL = () => { try { const c = document.createElement('canvas'); return !!(window.THREE && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } };
// The orientation that shows material i straight at the camera, upright.
function rwTarget(i) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const N = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)][i];
  const U = [V(0, 1, 0), V(0, 1, 0), V(0, 0, -1), V(0, 0, 1), V(0, 1, 0), V(0, 1, 0)][i];
  const Rt = new THREE.Vector3().crossVectors(U, N);
  const m = new THREE.Matrix4().makeBasis(Rt, U, N);
  const q = new THREE.Quaternion().setFromRotationMatrix(m).invert();
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(0.32, -0.42, 0)).multiply(q); // a slight tilt, so it reads as a real die
}
function rwFront() { // which material faces the camera now
  const q = RW166.die.quaternion, V = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q).z;
  const zs = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)];
  return zs.indexOf(Math.max(...zs));
}
function rwMat(src) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter;
  const im = new Image(); im.onload = () => { g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, 128, 128); tex.needsUpdate = true; }; im.src = src;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.05 });
}
function rwOpen(h) {
  RW166.open = true; RW166.heroId = h.id;
  const by = hero(state.rewriteBy), sides = liveSides(h), style = dieStyleOf(h);
  const el = document.createElement('div'); el.id = 'rw166'; el.className = 'rw166';
  el.innerHTML = `<div class="rw-panel"><i class="rw-suit s1">♠</i><i class="rw-suit s2">♥</i><i class="rw-suit s3">♦</i><i class="rw-suit s4">♣</i>
    <div class="rw-head"><img src="${art('art/dice/kichiro/rewrite.png')}" alt=""><div><b>Rewrite Fate</b><span>${escA(by ? by.name : 'Kichiro')} turns ${escA(h.nick || h.name)}'s die</span></div></div>
    <div class="rw-stage"><canvas></canvas><div class="rw-hint">Drag to spin</div></div>
    <div class="rw-name"></div>
    <div class="rw-net">${sides.map((sd, i) => `<button data-n="${i + 1}" aria-label="${escA(sideName(sd))}">${faceHtml(sd, '', '', style)}</button>`).join('')}</div>
    <div class="rw-btns"><button class="btn" data-rw="cancel">Cancel</button><button class="btn primary" data-rw="lock">Lock in</button></div></div>`;
  document.body.appendChild(el); RW166.el = el; document.body.classList.add('rw166-on');
  const canvas = el.querySelector('canvas');
  const R = RW166.R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.outputEncoding = THREE.sRGBEncoding;
  const sc = RW166.scene = new THREE.Scene(), cam = RW166.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 30); cam.position.set(0, 0, 3.5);
  sc.add(new THREE.HemisphereLight(0xfff2d8, 0x183020, 0.8));
  const key = new THREE.DirectionalLight(0xffffff, 1.0); key.position.set(-3, 4, 6); sc.add(key);
  const rim = new THREE.PointLight(0xffc860, 0.9, 20); rim.position.set(3, -3, 3); sc.add(rim);
  const mats = RW_SIDE.map(n => { let src = 'art/dice/blank.png'; try { src = faceArt(sides[n - 1], style) || src; } catch (e) {} return rwMat(art(src)); });
  const die = RW166.die = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mats); sc.add(die);
  const startSide = (h.roll && h.roll.side) || 1;
  die.quaternion.copy(rwTarget(RW_SIDE.indexOf(startSide)));
  die.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.1, 1.4, 0.4))); // arrives tumbling
  rwSnapTo(RW_SIDE.indexOf(startSide), 700);
  const size = () => { const r = canvas.parentElement.getBoundingClientRect(); const s = Math.max(120, Math.min(r.width, r.height)); R.setSize(s, s, false); canvas.style.width = canvas.style.height = s + 'px'; };
  size();
  // drag to spin (world axes, so it turns the way the finger moves)
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); RW166.drag = { x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0 }; RW166.snap = null; el.querySelector('.rw-hint').classList.add('is-gone'); });
  canvas.addEventListener('pointermove', e => {
    const d = RW166.drag; if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
    rwSpin(dx, dy); d.vx = dx; d.vy = dy;
  });
  const up = () => { const d = RW166.drag; if (!d) return; RW166.drag = null; rwFling(d.vx, d.vy); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  el.querySelector('.rw-net').addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (b) { Sfx.select && Sfx.select(); rwSnapTo(RW_SIDE.indexOf(Number(b.dataset.n)), 420); } });
  el.addEventListener('click', e => { const b = e.target.closest('[data-rw]'); if (!b) return; if (b.dataset.rw === 'cancel') rwClose(true); else rwLock(); });
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
  el.querySelector('.rw-panel').animate([{ transform: 'translateY(30px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,1.3,.4,1)' });
  Sfx.reveal && Sfx.reveal(false);
  const loop = () => { RW166.raf = requestAnimationFrame(loop); rwTick(); R.render(sc, cam); };
  loop();
}
function rwSpin(dx, dy) {
  const ax = new THREE.Vector3(dy, dx, 0); const len = ax.length(); if (!len) return;
  RW166.die.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(ax.normalize(), len * 0.012));
}
function rwFling(vx, vy) { // a little momentum, then it settles on the face nearest the camera
  let n = 0; const go = () => { if (RW166.drag || !RW166.open) return; vx *= 0.82; vy *= 0.82; rwSpin(vx, vy); if (++n < 14 && Math.hypot(vx, vy) > 0.6) requestAnimationFrame(go); else rwSnapTo(rwFront(), 300); };
  go();
}
function rwSnapTo(i, ms) { RW166.snap = { from: RW166.die.quaternion.clone(), to: rwTarget(i), t0: performance.now(), ms, i }; }
function rwTick() {
  const s = RW166.snap;
  if (s) {
    const k = Math.min(1, (performance.now() - s.t0) / s.ms), e = 1 - Math.pow(1 - k, 3);
    RW166.die.quaternion.copy(s.from).slerp(s.to, e);
    if (k >= 1) { RW166.snap = null; Sfx.select && s.ms < 500 && Sfx.select(); }
  }
  const i = rwFront();
  if (i !== RW166.cur || !RW166.el.dataset.ready) {
    RW166.cur = i; RW166.el.dataset.ready = '1';
    const h = hero(RW166.heroId), n = RW_SIDE[i], sd = h && liveSides(h)[n - 1];
    RW166.el.querySelector('.rw-name').textContent = sd ? sideName(sd) : '';
    RW166.el.querySelectorAll('.rw-net button').forEach(b => b.classList.toggle('is-on', Number(b.dataset.n) === n));
  }
}
function rwTeardown() {
  cancelAnimationFrame(RW166.raf); RW166.raf = 0;
  try { RW166.R && RW166.R.dispose(); } catch (e) { /* gone */ }
  if (RW166.el) RW166.el.remove();
  Object.assign(RW166, { open: false, el: null, R: null, die: null, scene: null, snap: null, drag: null, heroId: null });
  document.body.classList.remove('rw166-on');
}
function rwClose(cancel) {
  rwTeardown();
  if (cancel) { state.picking = null; state.rewriteBy = null; render(); }
}
function rwLock() {
  if (RW166.snap || RW166.drag) return;
  const n = RW_SIDE[rwFront()], h = hero(RW166.heroId);
  const canvas = RW166.el.querySelector('canvas'), slot = h && (document.querySelector(`[data-die="${h.id}"]`) || slabOf(h.id));
  RW166.el.querySelector('.rw-btns').style.pointerEvents = 'none';
  const finish = () => { rwTeardown(); pickSide(n); };
  if (!slot || reduced()) return finish();
  // the die leaves the window and glides onto the ally's stone, shrinking as it goes
  const a = canvas.getBoundingClientRect(), b = slot.getBoundingClientRect();
  const fly = canvas.cloneNode(false); // keep the WebGL frame: copy it into a 2D canvas
  fly.width = canvas.width; fly.height = canvas.height;
  try { RW166.R.render(RW166.scene, RW166.cam); fly.getContext('2d').drawImage(canvas, 0, 0); } catch (e) { /* tainted? fine */ }
  Object.assign(fly.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', zIndex: 9999, pointerEvents: 'none', margin: 0 });
  document.body.appendChild(fly);
  canvas.style.visibility = 'hidden';
  const s = Math.max(0.12, Math.min(b.width, b.height) / a.width), dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  RW166.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' });
  Sfx.launch ? Sfx.launch() : Sfx.select && Sfx.select();
  fly.animate([
    { transform: 'translate(0,0) scale(1) rotate(0deg)' },
    { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 40}px) scale(${(1 + s) / 2}) rotate(200deg)`, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(${s}) rotate(360deg)` },
  ], { duration: 640, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' }).finished.then(() => { fly.remove(); finish(); }, () => { fly.remove(); finish(); });
}
const _render166 = render;
render = function () { // eslint-disable-line no-global-assign
  const r = _render166.apply(this, arguments);
  try {
    // Kichiro's portrait lights up when his Rewrite die is picked up
    const sel = state.selected && hero(state.selected);
    const rw = sel && sel.roll && sel.roll.action === 'Rewrite' && !sel.used ? sel.id : null;
    if (rw && RW166.selSeen !== rw) glowStone166(rw, '#ffd34a');
    RW166.selSeen = rw;
    const want = state.screen === 'battle' && state.picking && state.rewriteBy && !INSTANT && rwGL();
    if (want && !RW166.open) { const h = hero(state.picking); if (h) rwOpen(h); }
    else if (!want && RW166.open) rwTeardown();
  } catch (e) { console.warn('v166 rewrite', e); }
  return r;
};
