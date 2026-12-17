// LadianDice v141 (user, Dec 9): the L2/L3 heroes, their passives, the new statuses and the L1/L2/L3 items.
// game.js calls into this file at a handful of hooks (search "v141" there). Numbers are placeholders, to be honed.
//
// STATUSES (all live on the unit, reset every fight):
//   Stun     skips its next die/action.                          Mark N   the next hit on it deals +N, then Mark is gone.
//   Bleed N  N damage every time it acts or moves (permanent).   Freeze   can't move, its next hit is halved; Fire shatters it for +3.
//   Shock N  when it's hit, 1 damage jumps to N neighbours.     Thorns N melee attackers take N back.
//   Haste    its die fires twice this turn (x2).                 Echo     a side that becomes the last die used this turn.
//   Fury     +1 damage per missing heart (max +3).               Doom N   in N turns it takes 10.
//   Silence  no die next turn (Blizhard's Trash, Luke).          Guard    takes the hits meant for the ally right behind it.

// ---------- passives per hero and level (user, Dec 9) ----------
const LEVEL_PASSIVES = {
  laedina: [[1, 'herGirls'], [2, 'lolarLuck', "Lolar's Luck", 'Her Recruit pulls the rarer SGE girls 30% more often.']],
  akuma: [[1, 'fireproof'], [3, 'burnFeast', 'Burn Feast', 'His Fire hits deal +1 for every Burn on the target (max +4).']],
  gideon: [[1, 'hexEcho', 'Hex Echo', 'The statuses of his spells (his Ranged and Targeted attacks) land twice.']] /* v179 (user): no x3 at L3 */,
  stinger: [[1, 'ironHide', 'Iron Hide', 'Every turn he starts with Shield 2.'], [3, 'thorns', 'Thorns', 'Thorns 1: melee attackers take 1 back.']],
  balasar: [[1, 'holyReflex', 'Holy Reflex', 'After a heavy attack he gets a free Aegis, ready to use at once.']],
  baltus: [],
  edgar: [[1, 'undeadBoost'], [3, 'raven', 'The Raven', 'Every death on either side gives 1 charge. At 3 he raises the last fallen on your side. His heals on undead count double.']],
  rodrik: [[1, 'tideRising', 'Rising Tide', 'His Ult deals +1 for every Dampen stack on the field (anyone, either side). A blue aura shows when it is on.'], [3, 'drowning', 'Drowning', 'Dampened foes take +1 from his hits.']],
  kichiro: [[1, 'foresight', 'Foresight', 'Whenever an ally empowers or boosts, 1 damage hits a random enemy.'], [3, 'fateReroll', 'Second Look', '+1 party reroll on the first turn of every fight.']],
  kalius: [[1, 'alchemy', 'Alchemy', 'An enemy that is burning and poisoned at once gets Doom 2.'], [3, 'volatile', 'Volatile', 'His poison (a vial or a dart) landing on a burning enemy explodes: 2 damage to every enemy around it (the 3x3).']],
  dundee: [[1, 'bloodScent', 'Blood Scent', 'Every enemy that dies gives +4 to his next Ult. A green aura shows while it is stored, and the Ult\'s number includes it.'], [3, 'scales', 'Scales', 'Thorns 1, +1 for every 4 HP he is missing.']],
};
// Every passive a hero has at their level (L1 ones come from HERO_LOOKS when only the id is listed).
function passivesOf(key, level) {
  const d = HEROES[key];
  return (LEVEL_PASSIVES[key] || []).filter(p => p[0] <= (level || 1)).map(([lv, id, name, text]) => name ? { lv, id, name, text } : d && d.passive && d.passive.id === id ? { lv, ...d.passive } : null).filter(Boolean);
}
const hasPassive = (u, id) => !!u && !!u.hero && !u.dead && passivesOf(u.hero, u.level).some(p => p.id === id);
const partyHas = id => livingHeroes().some(h => hasPassive(h, id) && !h.charmed);
const gearHas = (u, type) => !!u && typeof allMods === 'function' && allMods(u).some(m => m.type === type);
const partyGear = type => livingHeroes().some(h => gearHas(h, type) && !h.charmed);
const gearSum = (u, type) => typeof allMods === 'function' ? allMods(u).filter(m => m.type === type).reduce((a, m) => a + (m.value || 0), 0) : 0;

// ---------- item tiers (user, Dec 9): L1 basic, L2 build-changers, L3 game-breaking ----------
// v142: four tiers, 0..3 = Common, Uncommon, Rare, Super Rare (tierWeights is replaced in v142.js with the arc drop rates).
const TIER_OF = { Common: 0, Uncommon: 1, Rare: 2, 'Super Rare': 3 };
const itemTier = it => (it && TIER_OF[it.rarity]) ?? 0;
// Where each tier drops: L1 from fight 1; L2 rare from the first encounter, common from the mid boss; L3 only after the mid boss.
function tierWeights() {
  const step = state.step || 0, afterMid = step > 4 || (step === 4 && state.fightKind !== 'mid');
  if (state.fightKind === 'mid') return { 1: 0.5, 2: 4, 3: 0 };
  if (!afterMid) return { 1: 4, 2: step >= 2 ? 0.7 : 0, 3: 0 };
  return { 1: 1.5, 2: 4, 3: state.fightKind === 'typhon' ? 1.2 : 0.25 };
}

// ---------- statuses ----------
function v141Reset(u) { u.mark = 0; u.bleed = 0; u.frozen = false; u.shock = 0; u.doom = 0; u.doomX = 0; u.dooms = []; u.hexLvl = 0; u.guard = false; u.ultBonus = 0; u.riposte = 0; u.kaliusDoomed = false; u.fury = !!u.fury; }
function v141FightStart() {
  state.fightDamp = 0; state.raven = 0; state.ravenLast = null; state.deadSeen = {}; state.lastRites = false; state.lastUsed = null;
  for (const h of state.heroes) v141Reset(h);
  for (const m of state.monsters || []) v141Reset(m);
}
// Gideon's Hex Echo: his ranged statuses land 2x (v179: also at L3).
const procMult = (h, roll) => hasPassive(h, 'hexEcho') && (sideTags(roll).includes('ranged') || sideTags(roll).includes('targeted')) ? 2 : 1; /* v179 (user): x2 at every level */ // Dec 15: his orbs became Targeted in v157, they count
function addMark(u, n) { if (!u || n <= 0 || u.hp <= 0) return; u.mark = (u.mark || 0) + n; log(`${unitName(u)} is marked: the next hit on it deals +${u.mark}.`); }
function addBleed(u, n) { if (!u || n <= 0 || u.hp <= 0) return; u.bleed = (u.bleed || 0) + n; log(`${unitName(u)} bleeds (${u.bleed}): it loses ${u.bleed} every time it acts or moves.`); }
function addDoom(u, n) { if (!u || u.hp <= 0) return; u.doom = u.doom > 0 ? Math.min(u.doom, n) : n; log(`${unitName(u)} is doomed: in ${u.doom} turn${u.doom > 1 ? 's' : ''} it takes 10.`); }
function addFreeze(u) { if (!u || u.hp <= 0) return; u.frozen = true; log(`${unitName(u)} is frozen: it can't move and its next hit is halved. Fire shatters it.`); }
function bleedTick(u, why) {
  if (!u || !(u.bleed > 0) || u.hp <= 0) return;
  const d = tickHit(u, u.bleed); state.hits = { ...(state.hits || {}), [u.id]: d };
  log(`${unitName(u)} bleeds ${d} as it ${why || 'acts'}.`);
  if (u.hp <= 0) { if (u.hero || u.category) { u.dead = true; u.killedBy = u.killedBy || { who: 'Bleed', how: 'blood loss' }; log(`${u.name} died. Dead stays dead.`); } else log(`${unitName(u)} bleeds out.`); }
}
// Doom counts down when your turn ends. At 0: 10 damage, straight through shields.
function doomTick() {
  for (const m of livingMonsters().filter(x => x.doom > 0)) {
    m.doom--;
    if (m.doom > 0) continue;
    m.hp = Math.max(0, m.hp - 10); state.hits = { ...(state.hits || {}), [m.id]: 10 };
    log(`DOOM falls on ${unitName(m)}: 10 damage.`);
    if (!INSTANT) flash(m.id, 'is-doom');
    if (m.hp === 0) log(`${unitName(m)} is down.`);
  }
}
// Thorns: from passives (Stinger L3, Dundee L3) and gear (Spiked Pauldron, Thorn Mail).
function thornsOf(u) {
  if (!u || u.dead) return 0;
  let t = gearSum(u, 'thorns');
  if (hasPassive(u, 'thorns')) t += 1;
  if (hasPassive(u, 'scales')) t += 1 + Math.floor((u.maxHp - u.hp) / 4);
  return t;
}
const furyBonus = u => u && u.fury ? Math.min(3, Math.max(0, u.maxHp - u.hp)) : 0;

// ---------- hero attacks: extra damage, and what each hit leaves behind ----------
function heroAttackBonus(h, t, roll) {
  let b = 0;
  if (t.mark > 0) { b += t.mark; log(`The mark on ${unitName(t)} pays off: +${t.mark}.`); t.mark = 0; }
  if (hasPassive(h, 'burnFeast') && elementOf(roll) === 'Fire') b += Math.min(4, t.burn || 0);
  if (hasPassive(h, 'drowning') && t.dampen > 0) b += 1;
  // v143 (user): Rising Tide is on the die itself now (roll.tide, v143.js): +1 per Dampen stack on the field when he rolls
  if (t.frozen && elementOf(roll) === 'Fire') { b += 3; t.frozen = false; combatFx.trigger('ice', t.id); log(`${unitName(t)}'s ice shatters: +3.`); }
  if (partyGear('banner')) b += 1;
  b += furyBonus(h);
  return b;
}
function heroHitEffects(h, t, roll, dealt, k) {
  const n = procMult(h, roll) * (k || 1);
  if (roll.mark) addMark(t, roll.mark * n);
  if (roll.bleed) addBleed(t, roll.bleed * n);
  if (roll.stun && t.hp > 0) { t.stunned = true; log(`${unitName(t)} is stunned and loses its turn.`); }
  if (roll.kraken && t.hp > 0) addFreeze(t);
  if (t.shock > 0 && dealt > 0) shockJump(t);
  if (gearHas(h, 'execute') && t.hp > 0 && t.hp <= 2) { t.hp = 0; log(`Headsman's Ledger: ${unitName(t)} is finished off.`); }
}
function shockJump(t) {
  const near = livingMonsters().filter(x => x !== t && Math.abs((x.col || 0) - (t.col || 0)) + ((x.row === 'back') !== (t.row === 'back') ? 1 : 0) === 1).slice(0, t.shock);
  for (const x of near) { x.hp = Math.max(0, x.hp - 1); state.hits[x.id] = (state.hits[x.id] || 0) + 1; log(`Shock jumps to ${unitName(x)}: 1.`); }
  t.shock = 0;
}
// After a hero's attack lands: self shield (Shield Bash), Smite's heal, Holy Reflex, overkill carry.
function heroAfterAttack(h, roll, dealtTotal, overkill) {
  if (roll.selfShield && roll.action === 'Damage') { const v = cutByDampen(h, roll.selfShield); h.shield += v; log(`${h.name} shields himself for ${v}.`); }
  if (roll.smite && dealtTotal > 0) {
    const t = livingHeroes().filter(x => x.hp < x.maxHp).sort((a, b) => (b.maxHp - b.hp) - (a.maxHp - a.hp))[0];
    if (t) { const got = Math.min(cutByDampen(t, dealtTotal), t.maxHp - t.hp); t.hp += got; state.heals = { ...(state.heals || {}), [t.id]: got }; log(`Smite: ${t.name} is healed ${got}.`); }
  }
  if (overkill > 0 && gearHas(h, 'overkill')) carryOverkill(overkill);
  if (hasPassive(h, 'holyReflex') && (roll.heavy || roll.action === 'Colossus') && !h.reflexUsed) {
    const ag = (liveSides(h).find(sd => sd.action === 'Aegis') || { value: 1 }).value || 1;
    h.reflexUsed = true; h.bonusDie = { ...h.roll };
    h.roll = { action: 'Aegis', value: ag, tags: [], label: `Aegis ${ag}`, side: 2, thrown: [], text: '', bonus: true };
    h.used = false;
    log(`Holy Reflex: ${h.name} raises a free Aegis ${ag}.`);
  }
}
// Executioner's Edge: what's left past 0 HP hits the next enemy (front first), and keeps going.
function carryOverkill(left) {
  while (left > 0) {
    const t = livingMonsters().sort((a, b) => (a.row === 'back') - (b.row === 'back') || a.hp - b.hp)[0];
    if (!t) break;
    const blocked = Math.min(t.shield || 0, left); t.shield = (t.shield || 0) - blocked;
    const d = Math.min(t.hp, left - blocked); t.hp -= d; state.hits[t.id] = (state.hits[t.id] || 0) + d;
    log(`Executioner's Edge: ${left} carries on to ${unitName(t)}.`);
    left = left - blocked - d; if (t.hp > 0) break;
    log(`${unitName(t)} is down.`);
  }
}
// The foes an area or 3x3 side hits, anchored on the one you tapped.
function areaFoes(m, roll) {
  ensureCols();
  if (sideTags(roll).includes('all')) return livingMonsters();
  if (roll.kraken) { const c2 = m.col === 2 ? 1 : m.col + 1; return livingMonsters().filter(x => x.col === m.col || x.col === c2); }
  if (!roll.area) return null;
  const [w, hgt] = roll.area, c0 = Math.min(m.col, 3 - w), rows = hgt >= 2 ? ['front', 'back'] : [m.row === 'back' ? 'back' : 'front'];
  return livingMonsters().filter(x => x.col >= c0 && x.col < c0 + w && rows.includes(x.row === 'back' ? 'back' : 'front'));
}

// ---------- the new sides ----------
function markMonster(h, m) {
  snapshot(); h.used = true;
  const land = () => { addMark(m, h.roll.value * procMult(h, h.roll)); afterUse(); };
  if (INSTANT) return land();
  state.anim = true; fly(portraitOf(h.id), portraitOf(m.id), art(faceArt(h.roll, dieStyleOf(h))), { size: 46, spin: 0 }).then(() => { state.anim = false; flash(m.id, 'is-marked'); land(); });
}
function doomMonster(h, m) {
  snapshot(); h.used = true;
  const land = () => { addDoom(m, h.roll.value); afterUse(); };
  if (INSTANT) return land();
  state.anim = true; fly(portraitOf(h.id), portraitOf(m.id), art(faceArt(h.roll, dieStyleOf(h))), { size: 46, spin: 360 }).then(() => { state.anim = false; flash(m.id, 'is-doom'); land(); });
}
function undertowMonster(h, m) {
  snapshot(); h.used = true;
  const land = () => { if (m.row === 'back') pullForward(m); addDampen(m, h.roll.value * procMult(h, h.roll)); state.fightDamp = (state.fightDamp || 0) + h.roll.value; log(`${h.name}'s undertow drags ${unitName(m)}.`); afterUse(); };
  if (INSTANT) return land();
  state.anim = true; fly(portraitOf(h.id), portraitOf(m.id), art(faceArt(h.roll, dieStyleOf(h))), { size: 46, spin: 0 }).then(() => { state.anim = false; flash(m.id, 'is-dampen'); land(); });
}
function guardUp(h) {
  if (state.anim) return; snapshot(); h.used = true;
  const v = cutByDampen(h, h.roll.value); h.shield += v; h.guard = true; state.selected = null;
  const behind = guardedBy(h);
  log(`${h.name} stands guard (Shield ${v})${behind ? `: hits meant for ${behind.name} land on him` : ''}.`);
  afterUse(); if (!INSTANT) flash(h.id, 'is-raging');
}
const ROW_BEHIND = { front: 'mid', mid: 'back' }, ROW_AHEAD = { mid: 'front', back: 'mid' };
const guardedBy = g => g && ROW_BEHIND[g.row] ? memberAt(ROW_BEHIND[g.row], g.pos) : null;
// Who takes a hit meant for t: a guard standing right in front of them.
function guardFor(t) { const g = t && ROW_AHEAD[t.row] ? memberAt(ROW_AHEAD[t.row], t.pos) : null; return g && g.guard && !g.dead && !g.charmed ? g : null; }
function prayer(h) {
  if (state.anim) return; snapshot(); h.used = true; state.selected = null; state.heals = {};
  for (const t of livingHeroes().filter(x => !x.charmed)) { const got = Math.min(cutByDampen(t, h.roll.value + (partyGear('banner') ? 1 : 0)), t.maxHp - t.hp); t.hp += got; if (got) state.heals[t.id] = got; }
  log(`${h.name} prays: everyone heals ${h.roll.value}.`);
  afterUse(); if (!INSTANT) flash(h.id, 'is-raging');
}
// Echo turns into the last die anyone used this turn (it stays unused until you use it).
function echoSync() {
  const last = state.lastUsed; if (!last) return;
  for (const h of livingHeroes().filter(x => !x.used && x.roll && x.roll.action === 'Echo')) {
    h.roll = { ...last, echo: true, ult: false, label: `Echo: ${sideName(last)}` };
    log(`${h.name}'s Echo becomes ${sideName(last)}.`);
  }
}
function noteUsed(h) {
  if (!h || !h.roll || ['Echo', 'Blank'].includes(h.roll.action) || h.roll.echo) return;
  state.lastUsed = { ...h.roll, thrown: [] };
}
// Kichiro's Foresight: an Empower/Boost/Assist by anyone on your side zaps a random enemy for 1.
function foresight() {
  if (!partyHas('foresight')) return;
  const t = pick(livingMonsters()); if (!t) return;
  const d = tickHit(t, 1); state.hits = { ...(state.hits || {}), [t.id]: d };
  log(`Kichiro saw it coming: 1 damage to ${unitName(t)}.`);
  if (t.hp === 0) log(`${unitName(t)} is down.`);
}
// Status reactions checked after every action: Kalius's Alchemy (burning + poisoned = Doom 2), deaths (Dundee, Edgar's Raven).
function v141After() {
  if (partyHas('alchemy')) for (const m of livingMonsters().filter(x => !x.kaliusDoomed && x.burn > 0 && ((x.tox || 0) + zoneAt(x)) > 0)) { m.kaliusDoomed = true; addDoom(m, 2); }
  const seen = state.deadSeen = state.deadSeen || {};
  for (const m of state.monsters.filter(x => x.hp <= 0 && !seen[x.id])) {
    seen[m.id] = true;
    for (const d of livingHeroes().filter(x => hasPassive(x, 'bloodScent'))) { d.ultBonus = (d.ultBonus || 0) + 4; log(`${d.name} smells blood: +${d.ultBonus} on his next Ult.`); }
    ravenCharge({ kind: m.kind || m.name, name: m.name, type: m.type, portrait: m.portrait || null, live: m });
  }
  for (const h of state.heroes.filter(x => x.dead && !seen[x.id])) { seen[h.id] = true; ravenCharge(h); }
  echoSync();
}
function ravenCharge(src) {
  const ed = livingHeroes().find(x => hasPassive(x, 'raven')); if (!ed) return;
  state.raven = (state.raven || 0) + 1; state.ravenLast = src;
  log(`The raven caws (${state.raven}/3).`);
  if (state.raven < 3 || livingHeroes().length >= PARTY_MAX || src.raised) return;
  state.raven = 0;
  const tier = src.hero ? (src.category === 'Pawn' ? 'ours' : 'rare') : (src.type && src.type !== 'Grunt' ? 'rare' : 'foe');
  if (/boss/i.test(src.type || '')) return;
  const r = raiseFrom(tier, src, ed);
  if (!seat(r, newcomerRow(true))) return;
  src.raised = true; if (src.live) src.live.raised = true;
  state.heroes.push(r);
  log(`The Raven: ${ed.name} raises ${r.name} on your side.`);
}
// Start of each of your turns: Iron Hide, Stone Skin, Crown of Echoes, First Strike Hourglass, Second Look.
function v141TurnStart() {
  state.lastRites = false; state.lastUsed = null;
  for (const h of livingHeroes()) {
    h.guard = false; h.reflexUsed = false; h.riposte = 0;
    if (hasPassive(h, 'ironHide')) h.shield += 2;
    if (gearHas(h, 'stoneskin')) h.shield += 1;
    if (gearHas(h, 'crown') || (state.turn === 1 && gearHas(h, 'firstStrike'))) { if (h.double !== 'ready') { h.double = 'ready'; h.dblN = 2; } }
  }
  if (state.turn === 1 && partyHas('fateReroll')) { state.rerolls++; log('Second Look: +1 reroll this turn.'); }
}
// x2 / x4: how many times a die fires.
const firesTimes = h => h.double === 'ready' ? Math.max(2, h.dblN || 2) : 1;

// ---------- foes hitting heroes ----------
// Returns the damage after Last Rites (nobody drops below 1 this turn) and Frozen (halved).
function foeHitAdjust(m, t, raw) {
  if (m.frozen) { raw = Math.floor(raw / 2); }
  return raw;
}
function lastRitesSave(t) { if (state.lastRites && t.hp <= 0 && !t.dead) { t.hp = 1; log(`Last Rites: ${t.name} holds on at 1 HP.`); } }
function foeAfterHit(m, t, act, raw) {
  const th = act.reach === 'M' ? thornsOf(t) : 0;
  if (th > 0 && m.hp > 0) { m.hp = Math.max(0, m.hp - th); state.hits[m.id] = (state.hits[m.id] || 0) + th; log(`${m.label} ${m.name} hits thorns: ${th} back.`); if (m.hp === 0) log(`${m.label} ${m.name} is down.`); }
}
function foeActed(m) { if (m.frozen) { m.frozen = false; log(`${unitName(m)} thaws.`); } bleedTick(m, 'attacks'); }

// ---------- Recruit extras: Lolar's Call (2 girls, Shield 1), Necromancy 2, Lolar's Luck ----------
function recruitDraw(h, pool) {
  if (pool === 'SGE' && hasPassive(h, 'lolarLuck')) {
    const list = POOLS[pool] || [], top = Math.max(...list.map(p => p.chance));
    const w = p => p.chance * (p.chance < top ? 1.3 : 1);
    let r = Math.random() * list.reduce((a, p) => a + w(p), 0);
    for (const p of list) if ((r -= w(p)) < 0) return p.key;
  }
  return drawFromPool(pool);
}

// ---------- the tap card: what a status chip means, for this unit ----------
function statusCardHtml(u, key, label, tip) {
  return `<div class="stc-card c-${key}"><i class="st-chip c-${key}">${label}</i><div><b>${(STATUS_INFO[key] || {}).name || key}</b><span>${tip}</span><small>${(STATUS_INFO[key] || {}).rule || ''}</small></div></div>`;
}
const STATUS_INFO = {
  burn: { name: 'Burn', rule: 'From Fire damage. Permanent, stacks. Water puts it out.' },
  poison: { name: 'Poison', rule: 'Stacks; a cloud adds to it every turn you end there. Fades by 1 a turn out of the clouds.' },
  weaken: { name: 'Weaken', rule: 'From Curse. Stays all fight. Every 10 stacks = one Doom level. Eats Strengthen first.' },
  dampen: { name: 'Dampen', rule: 'From Water. Heals and shields on it are cut by its stacks. Erases Burn.' },
  strength: { name: 'Strengthen', rule: 'From Bless. +1 on every attack per stack, all fight.' },
  regen: { name: 'Regen', rule: 'Heals its stacks at the start of the turn, then drops by 1.' },
  stun: { name: 'Stun', rule: 'Skips its next die or action.' },
  mark: { name: 'Mark', rule: 'The next hit on it deals +N, then the Mark is gone.' },
  bleed: { name: 'Bleeding', rule: 'From Slice. Loses 1 HP every time it acts (straight through shields). Does not stack. Lasts the fight.' },
  freeze: { name: 'Freeze', rule: "Can't move; its next hit is halved. Fire shatters it for +3." },
  shock: { name: 'Shock', rule: 'When hit, 1 damage jumps to N neighbours.' },
  thorns: { name: 'Thorns', rule: 'Melee attackers take N back.' },
  haste: { name: 'x2', rule: 'This die fires twice (or more) this turn.' },
  doom: { name: 'Doom', rule: 'Counts down when your turn ends. At 0: 10 damage, through shields.' },
  guard: { name: 'Guard', rule: 'Takes the hits meant for the ally right behind it this turn.' },
  fury: { name: 'Fury', rule: '+1 damage per missing heart (max +3).' },
  silence: { name: 'Silence', rule: 'No die next turn.' },
  aegis: { name: 'Aegis', rule: 'Blocks whole attacks this turn; statuses still land.' },
  confuse: { name: 'Confuse', rule: 'Its next attack hits itself.' },
  hide: { name: 'Untargetable', rule: "Can't be picked by single attacks. Areas and poison can still be aimed at its square, but skip it that turn." },
  shield: { name: 'Shield', rule: 'Blocks damage until your next turn. Burn and poison ticks hit it first.' },
  fireshield: { name: 'Fire Shield', rule: 'Immune to Fire this turn; attackers start burning.' },
  watershield: { name: 'Water Shield', rule: 'Immune to Water this turn; attackers get soaked.' },
  x2: { name: 'x2', rule: 'This die fires twice in a row.' },
  rites: { name: 'Last Rites', rule: 'This turn nobody on your side drops below 1 HP.' },
};
// Open the card next to the chip that was tapped. Any tap closes it.
function openStatusCard(chip) {
  closeStatusCard();
  const key = (chip.className.match(/c-([a-z0-9]+)/) || [])[1] || '';
  const o = document.createElement('div');
  o.className = 'stc-pop';
  o.innerHTML = statusCardHtml(null, key, chip.innerHTML, chip.getAttribute('data-tip') || chip.title || '');
  document.body.appendChild(o);
  const r = chip.getBoundingClientRect(), w = Math.min(300, window.innerWidth - 24);
  o.style.width = w + 'px';
  o.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + 'px';
  const below = r.bottom + 8, h = o.offsetHeight;
  o.style.top = (below + h < window.innerHeight - 8 ? below : Math.max(8, r.top - h - 8)) + 'px';
  setTimeout(() => document.addEventListener('pointerdown', closeStatusCard, { once: true, capture: true }), 0);
}
function closeStatusCard() { document.querySelectorAll('.stc-pop').forEach(x => x.remove()); }
document.addEventListener('click', e => {
  const chip = e.target.closest && e.target.closest('.st-chip');
  if (!chip || !chip.closest('.st-chips')) return;
  e.stopPropagation(); e.preventDefault();
  openStatusCard(chip);
}, true);
// First time a status shows up in a run: one quiet line about it (then never again).
function statusToasts(keys) {
  const seen = state.seenSt = state.seenSt || {};
  const fresh = keys.filter(k => STATUS_INFO[k] && !seen[k]);
  if (!fresh.length || INSTANT) return;
  for (const k of fresh) seen[k] = true;
  const k = fresh[0], t = document.createElement('div');
  t.className = `stc-toast c-${k}`;
  t.innerHTML = `<b>${STATUS_INFO[k].name}</b> ${STATUS_INFO[k].rule} <small>Tap any status to read it.</small>`;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('is-out'), 3800); setTimeout(() => t.remove(), 4400);
}

// ---------- small hooks ----------
// Heals: Lolar Banner +1, Edgar's Raven doubles heals on undead.
function healBoost(h, t, v) {
  if (partyGear('banner')) v += 1;
  if (hasPassive(h, 'raven') && t.undead) v *= 2;
  return v;
}
// After each action: whoever just spent their die (or moved) is the "last die used" for Echo, and Bleed bites them.
function v141Used() {
  const seen = state.usedIds = state.usedIds || {};
  for (const h of state.heroes.filter(x => x.used && !seen[x.id])) {
    seen[h.id] = true;
    if (!h.moved) noteUsed(h);
    if (h.bleed > 0 && !h.dead) bleedTick(h, h.moved ? 'moves' : 'acts');
  }
}
// The text on a die face for the v141 sides.
function sideHelp141(sd) {
  const tg = sd.tags || [], v = sd.value;
  if (sd.action === 'Mark') return `Targeted: tap any enemy. The next hit on it deals +${v}.`;
  if (sd.action === 'Doom') return `Targeted: tap any enemy. In ${v} turns it takes 10 damage, straight through shields.`;
  if (sd.action === 'Undertow') return `Targeted: tap any enemy. A back-row foe is dragged to the front, and it gets Dampen ${v}.`;
  if (sd.action === 'Guard') return `Tap twice: Shield ${v} on himself, and this turn he takes the hits meant for the ally right behind him.`;
  if (sd.action === 'Prayer') return `Tap twice: the whole party heals ${v}.`;
  if (sd.action === 'Echo') return 'Becomes the last die anyone on your side used this turn. Use another die first.';
  if (sd.action === 'Antidote') return 'Tap an ally: they and their square are cleansed of every status.';
  if (sd.face === 'volley') return `A 3x3 volley: ${v} damage to every enemy.`;
  if (sd.face === 'burst') return `A 2x2 Fire area on the enemy you tap: ${v} to each and +1 Burn.`;
  if (sd.action === 'Taunt' && sd.selfShield) return `Tap an enemy about to attack: it must attack him. He also gets ${elementOf(sd) === 'Fire' ? 'a Fire Shield' : 'Shield'} ${sd.selfShield}.`;
  if (sd.action === 'Rage' && sd.times > 2) return `Tap twice: his NEXT die (next turn) is used ${sd.times} times in a row (x${sd.times}).`;
  if (sd.action === 'Confuse' && sd.area) return 'Tap an enemy: it and the one next to it (a 2x1 area) hit themselves with their next attack.';
  if (sd.action === 'Confuse' && tg.includes('all')) return 'Every enemy is confused: their next attacks hit themselves.';
  if (sd.label && sd.label.startsWith('Heavy Curse')) return `Ranged, Heavy and Curse: ${v} to the enemy with the most HP, and Weaken for the damage dealt.`;
  if (sd.face === 'shieldbash') return `Melee: hit for ${v}, and Shield ${sd.selfShield} on himself.`;
  if (sd.action === 'Retribution' && sd.forever) return 'Tap twice: for the rest of the fight, any attacker takes DOUBLE the damage it deals him. Does NOT work on area (AoE) attacks.';
  if (sd.smite) return `Heavy hammer for ${v}. The most hurt ally heals what it dealt.`;
  if (sd.lastRites) return `Heal someone ${v} + Regen ${sd.regen}. This turn, nobody on your side can drop below 1 HP.`;
  if (sd.face === 'knife') return `Targeted (the knife): ${v} to any enemy, any row.`;
  if (sd.haste) return `Tap an ally with an unused attack: +${v}, and their die gets x2 (fires twice).`;
  if (sd.riposte) return `Tap twice: dodge (attacks on this unit are cancelled), and every enemy attacking it takes ${sd.riposte} right away.`;
  if (sd.label === 'Necromancy' && sd.count > 1) return 'Tap twice: two things rise from the grave and join the party. They fall if Edgar falls.';
  if (sd.face === 'drain') return `Targeted, Lifesteal: ${v} to any enemy, and he heals what it dealt.`;
  if (sd.kraken) return `Pick a column: the Kraken slams it and the next one, ${v} to each, Dampen and Freeze.`;
  if (sd.face === 'card') return `Ranged: ${v} damage and Mark ${sd.mark} (the next hit on it +${sd.mark}).`;
  if (sd.action === 'Rewrite' && sd.times > 1) return 'Pick two allies with unused dice, one after the other, and set each die to any of its sides. He can\'t be targeted this turn.';
  if (sd.action === 'Poison' && sd.area) return `A 2x2 area: a ${v} poison cloud on four squares.`;
  if (sd.face === 'bite') return `Melee: bite for ${v} and Bleeding (it loses 1 HP every time it acts).`;
  if (sd.label && sd.label.startsWith('Death Roll')) return `Heavy bite for ${v} with Lifesteal, and the enemy is stunned.`;
  if (sd.label === "Lolar's Call") return 'Tap twice: two SGE girls join, each with Shield 1.';
  return '';
}
// Kalius L3 Volatile: poison landing on a burning foe explodes, 2 to everyone in the 3x3 around it.
function volatileBlast(h, m) {
  if (!hasPassive(h, 'volatile') || !(m.burn > 0) || m.hp <= 0) return;
  ensureCols(); state.hits = state.hits || {};
  for (const x of livingMonsters().filter(x => Math.abs(x.col - m.col) <= 1)) { const d = tickHit(x, 2); state.hits[x.id] = (state.hits[x.id] || 0) + d; if (x.hp === 0) log(`${unitName(x)} is down.`); }
  log(`Volatile! The poison meets the fire around ${unitName(m)}: 2 to everything near it.`);
  if (!INSTANT) flash(m.id, 'is-burning');
}
