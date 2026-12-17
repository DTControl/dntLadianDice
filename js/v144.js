// v144 (user, Dec 9): the final boss trio, 6 recruits, Clyde's library, the Aquitar beach landing, Slice + Bleeding,
// a black screen after every win. Loaded last (after cine.js): it wraps functions from every other file.

// ---------- 1. After a win the board goes black, and stays black until the next fight is set up ----------
// (user: "I keep seeing stuff behind the victory screen, and every time we change something it's visible")
document.getElementById('app').insertAdjacentHTML('beforeend', '<div id="blackout" class="blackout" aria-hidden="true"></div>');
const _render144 = render;
render = function () { // eslint-disable-line no-global-assign
  if (state.phase === 'won' && state.screen === 'battle' && !state.testMode) state.blackout = true;
  if (state.phase === 'lost' || state.screen === 'title') state.blackout = false;
  document.body.classList.toggle('ld-black', !!state.blackout && state.screen === 'battle');
  return _render144.apply(this, arguments);
};
const _setupFight144 = setupFight;
setupFight = function () { state.blackout = false; document.body.classList.remove('ld-black'); return _setupFight144.apply(this, arguments); }; // eslint-disable-line no-global-assign

// ---------- 2. Slice and Bleeding (user): Bleeding doesn't stack, only procs after a character acts, always 1 HP ----------
addBleed = function (u) { // eslint-disable-line no-global-assign
  if (!u || u.hp <= 0 || u.dead) return;
  if (u.bleed > 0) return; // does not stack
  u.bleed = 1; log(`${unitName(u)} is Bleeding: it loses 1 HP every time it acts.`);
};
bleedTick = function (u, why) { // eslint-disable-line no-global-assign
  if (!u || !(u.bleed > 0) || u.hp <= 0 || why === 'moves') return; // moving is not acting
  u.bleed = 1; u.hp = Math.max(0, u.hp - 1); state.hits = { ...(state.hits || {}), [u.id]: 1 }; // always 1 HP, through shields
  combatFx.trigger('bleed', u.id);
  log(`${unitName(u)} bleeds 1 as it acts.`);
  if (u.hp <= 0) { if (u.hero || u.category) { u.dead = true; u.killedBy = u.killedBy || { who: 'Bleeding', how: 'blood loss' }; log(`${u.name} died. Dead stays dead.`); } else log(`${unitName(u)} bleeds out.`); }
};
Object.assign(TAGS, {
  slice: { label: 'Slice', short: 'B', desc: 'Slice: the hit leaves Bleeding (loses 1 HP every time it acts; does not stack).' },
  toxic: { label: 'Toxic', short: 'P', desc: 'Toxic: the hit also poisons the target.' },
});
KW.B = { name: 'Slice', tip: 'Slice: the hit leaves Bleeding. A bleeding unit loses 1 HP every time it acts, straight through shields. It does not stack and lasts the fight.' };
// Hero hits: Toxic darts poison, and a monster with Thorns (Infinite) hits melee attackers back.
const _heroHitEffects144 = heroHitEffects;
heroHitEffects = function (h, t, roll, dealt, k) { // eslint-disable-line no-global-assign
  _heroHitEffects144.apply(this, arguments);
  if (roll.tox && t.hp > 0) { t.tox = (t.tox || 0) + roll.tox; log(`${unitName(t)} is poisoned: ${t.tox} a turn.`); }
  const tg = sideTags(roll);
  if (!h.hero || !(t.thorns > 0) || tg.includes('ranged') || tg.includes('targeted') || h.dead) return;
  const d = tickHit(h, t.thorns); state.hits = { ...(state.hits || {}), [h.id]: d };
  log(`${h.name} hits ${unitName(t)}'s thorns: ${d} back.`);
  if (h.hp <= 0) { h.dead = true; h.killedBy = { who: t.name, how: 'Thorns' }; log(`${h.name} died. Dead stays dead.`); }
};

// ---------- 3. Final boss: Infinite's passive, the foe faces ----------
SELF_FOE.add('Cleanse');
Object.assign(FOE_SYM, { Slash: 'cleave', Cleanse: 'cleanse', Purify: 'antidote', Venom: 'venom', Daze: 'stun', Sweep: 'slice', Flame: 'firefist', Bloodsuck: 'bloodsuck' });
const _foeSym144 = foeSym;
foeSym = function (sd) { if (sd && sd.bleed && (sd.action === 'Sword' || sd.action === 'Hit')) return 'slice'; return _foeSym144(sd); }; // eslint-disable-line no-global-assign
const _areaLabel144 = areaLabel;
areaLabel = function (sd, foe) { if (foe && FOE_ACTIONS[sd.action] && FOE_ACTIONS[sd.action].col) return '1x3'; return _areaLabel144(sd, foe); }; // eslint-disable-line no-global-assign

// ---------- 4. The recruits (user): they may drop next to the items, or sell at N. Jacha's ----------
// [key, name, role, HP, sides [Ult, Left, Middle, Right, Top, Bottom], rarity, price, face style, notes]
// The user lists sides as l, t, m, b, r: Left, Top, Middle, Bottom, Right.
Object.assign(FACE_STYLES, {
  lancerion: { border: '#8a1a1a', bg: '#141018', ink: '#c8ffb0', thick: true },
  pikestorm: { border: '#e0b030', bg: '#2a2a6a', ink: '#ffffff', thick: true },
  mercurius: { border: '#f0d070', bg: '#0f4f1c', ink: '#ffffff', thick: true },
  rika:      { border: '#e3201b', bg: '#1a0a0a', ink: '#ffd6d6', thick: true },
});
const RECRUIT_ROWS = [
  ['regicide', 'Regicide', 'Stentor · Knight', 6, ['Suit', 'Shield Bash 2', 'Heal 2', 'Blank', 'Water 2', 'Blank'], 'Rare', 40, 'neon', 'Stentor. Ult: the Stentor Suit (2 turns of the Stentor L2 die). Shield Bash 2, ranged light Water 2, Heal 2.'],
  ['lancerionjackhaid', 'Lancerion Jackhaid', 'Undead · Fighter', 9, ['Bloodsuck 2', 'Bleeding Slash 1', 'Slice 1', 'Blank', 'Slice 1', 'Blank'], 'Super Rare', 40, 'lancerion', 'Undead fighter. Ult: steals 2 HP from every bleeding enemy. Bleeding Slash: a 3x1 row, 1 each and Bleeding.'],
  ['acepikestorm', 'Ace Pikestorm', 'Rogue', 5, ['Heavy Shot 4', 'Row Volley 1', 'Knife Slice 1', 'Blank', 'Row Volley 1', 'Blank'], 'Rare', 40, 'pikestorm', 'The bird. Ult: Heavy ranged 4. Ranged 3x1 volleys and a targeted slice.'],
  ['thermodynamics', 'Thermodynamics', 'Stentor · Rogue', 6, ['Suit', 'Vial 2', 'Jolt', 'Dodge', 'Jolt', 'Dodge'], 'Rare', 40, 'neon', 'Stentor rogue. Ult: the Stentor Suit. A 1x1 toxic vial, targeted stuns, two dodges.'],
  ['mercuriusaurelius', 'Mercurius Aurelius', 'Knight', 9, ['Ladian Might 2', 'Slice 3', 'Toxic Dart 1', 'Blank', 'Damage 2 +Fire', 'Dodge'], 'Super Rare', 80, 'mercurius', 'Knight. Ult: Ladian Might, a 2x2 for 2. Slice 3, melee fire 2, a targeted toxic dart, a dodge.'],
  ['rikathatcher', 'Rika Thatcher', 'Fighter', 7, ['Blood Thirster 1', 'Damage 2 +lifesteal', 'Riposte 2', 'Blank', 'Damage 2 +lifesteal', 'Blank'], 'Super Rare', 80, 'rika', 'Fighter. Ult: Blood Thirster, a 3x3 for 1 that leaves everyone Bleeding. Two lifesteal swords and Riposte 2.'],
];
const RECRUITS = {};
ACTIONS.Suit = { target: null, color: '#cfe8f2', ink: '#0a4a6a' };       // instant: the Stentor suit for 2 turns
ACTIONS.Bloodsuck = { target: null, color: '#f2c8c8', ink: '#6a0a0a' };  // instant: drink from every bleeding enemy
const _parseSide144 = parseSide;
parseSide = function (text) { // eslint-disable-line no-global-assign
  const body = String(text).trim().split(/\s+/).filter(p => !p.startsWith('+')).join(' '), tags = String(text).trim().split(/\s+/).filter(p => p.startsWith('+')).map(p => p.slice(1).toLowerCase());
  const T = (...t) => [...new Set([...t, ...tags])]; let m;
  if (/^suit$/i.test(body)) return { action: 'Suit', value: 0, tags, label: 'Stentor Suit' };
  if ((m = body.match(/^bloodsuck\s+(\d+)$/i))) return { action: 'Bloodsuck', value: Number(m[1]), tags, face: 'bloodsuck', label: `Bloodsuck ${m[1]}` };
  if ((m = body.match(/^bleeding\s+slash\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: T('slice'), area: [3, 1], bleed: 1, face: 'slice', label: `Bleeding Slash ${m[1]}` };
  if ((m = body.match(/^knife\s+slice\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: T('ranged', 'targeted', 'slice'), bleed: 1, face: 'slice', label: `Knife Slice ${m[1]}` };
  if ((m = body.match(/^slice\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: T('slice'), bleed: 1, face: 'slice', label: `Slice ${m[1]}` };
  if ((m = body.match(/^heavy\s+shot\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: T('ranged'), heavy: true, label: `Heavy Shot ${m[1]}` };
  if ((m = body.match(/^row\s+volley\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: T('ranged'), area: [3, 1], face: 'volley', label: `Row Volley ${m[1]}` };
  if (/^jolt$/i.test(body)) return { action: 'Stun', value: 0, tags: T('ranged', 'targeted'), label: 'Targeted Stun' };
  if ((m = body.match(/^toxic\s+dart\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: T('ranged', 'targeted', 'toxic'), tox: Number(m[1]), face: 'dart', label: `Toxic Dart ${m[1]}` };
  if ((m = body.match(/^ladian\s+might\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags, area: [2, 2], face: 'might', label: `Ladian Might ${m[1]}` };
  if ((m = body.match(/^blood\s+thirster\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: T('all', 'slice'), bleed: 1, face: 'slice', label: `Blood Thirster ${m[1]}` };
  if ((m = body.match(/^quake\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: T('ranged', 'all'), face: 'quake', label: `Quake ${m[1]}` };
  if ((m = body.match(/^smash\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags, area: [2, 2], face: 'might', label: `Smash ${m[1]}` };
  return _parseSide144(text);
};
const _heroSym144 = heroSym;
heroSym = function (sd) { // eslint-disable-line no-global-assign
  const f = String(sd.face || '');
  if (sd.action === 'Suit') return 'suit';
  if (sd.action === 'Bloodsuck') return 'bloodsuck';
  if (sd.action === 'Damage' && f === 'slice') return 'slice';
  if (sd.action === 'Damage' && f === 'might') return 'fist';
  if (sd.action === 'Damage' && f === 'quake') return 'quake';
  if (sd.action === 'Damage' && f === 'dart') return 'venom';
  return _heroSym144(sd);
};
NO_NUM.add('Suit');
for (const [key, name, role, hp, sides, rarity, price, style, notes] of RECRUIT_ROWS) {
  const looks = { color: '#3a2a4a', portrait: `art/heroes/${key}/face.jpg`, dieStyle: style };
  HEROES[key] = { name, role, fullName: name, ultimate: sides[0], category: 'Special pawn', pool: 'Recruit', tag: tagOf(name), color: looks.color, portrait: looks.portrait, ...heroArt(key, looks), dieStyle: style, pics: null, group: 'Recruit', start: false, items: [],
    levels: { 1: { hp, die: 'd6', mods: [], sides: sides.map(parseSide) }, 2: null, 3: null }, notes: { 1: notes }, recruit: true };
  HEROES[key].levels[1].sides[0].ult = true;
  RECRUITS[key] = { rarity, price };
}
// The Stentor Suit on a hero: the next 2 turns they roll the Stentor L2 die (Quake 1, Gas 1 x3, Smash 1 x2).
// Heroes have no whole-board gas, so Gas is a 2x2 poison cloud (Great Vial 1).
const HERO_SUIT_SIDES = ['Quake 1', 'Great Vial 1', 'Great Vial 1', 'Great Vial 1', 'Smash 1', 'Smash 1'].map(s => ({ ...parseSide(s), suit: true }));
const heroSuited = u => !!u && !u.foe && u.hsuit && u.hsuit.fight === state.fight && state.turn >= u.hsuit.from && state.turn <= u.hsuit.to;
const _liveSides144 = liveSides;
liveSides = function (unit) { // eslint-disable-line no-global-assign
  if (heroSuited(unit)) return HERO_SUIT_SIDES.map(sd => ({ ...sd }));
  const out = _liveSides144.apply(this, arguments);
  const mods = typeof allMods === 'function' && !unit.foe ? allMods(unit) : [];
  if (!mods.some(m => m.type === 'allHeavy')) return out;
  return out.map(sd => isAtkSide(sd) ? { ...sd, heavy: true, light: false, gear: true } : sd); // Clyde's Giant's Hex
};
function heroSuit(h) {
  if (state.anim) return;
  snapshot(); h.used = true; state.selected = null;
  h.hsuit = { fight: state.fight, from: state.turn + 1, to: state.turn + 2 };
  log(`${h.name} hits the button: the next 2 turns ${h.name} rolls the Stentor L2 die.`);
  if (INSTANT) return afterUse();
  const el = document.querySelector(`[data-unit="${h.id}"]`);
  stentorUlt(h.name, el, () => render()).then(() => { flash(h.id, 'is-suited'); afterUse(); });
}
function bloodsuck(h) {
  if (state.anim) return;
  snapshot(); h.used = true; state.selected = null;
  const bleeders = livingMonsters().filter(m => m.bleed > 0); let got = 0; state.hits = {};
  for (const m of bleeders) { const d = Math.min(m.hp, h.roll.value); m.hp -= d; got += d; state.hits[m.id] = d; if (m.hp === 0) log(`${m.label} ${m.name} is down.`); }
  log(bleeders.length ? `${h.name} drinks from everyone bleeding: ${got} HP stolen.` : `${h.name} smells no blood: nobody is bleeding.`);
  if (got) lifeSteal(h, got);
  if (!INSTANT) { flash(h.id, 'is-raging'); Sfx.chomp && Sfx.chomp(); }
  afterUse();
}
const _tapHero144 = tapHero;
tapHero = function (id) { // eslint-disable-line no-global-assign
  const h = hero(id), a = selectedAction();
  const targeting = a && a.target === 'hero' && usable(hero(state.selected));
  if (!targeting && h && state.selected === id && usable(h) && canTapNow(h)) {
    if (h.roll.action === 'Suit') return heroSuit(h);
    if (h.roll.action === 'Bloodsuck') return bloodsuck(h);
  }
  return _tapHero144.apply(this, arguments);
};
const _sideHelp144 = sideHelp;
sideHelp = function (sd) { // eslint-disable-line no-global-assign
  if (!sd || sd.foe) return _sideHelp144.apply(this, arguments);
  const v = sd.value, l = sd.label || '';
  if (sd.action === 'Suit') return 'Ultimate. Tap twice: the Stentor Suit. The next 2 turns this unit rolls the Stentor L2 die: Quake 1 (every enemy), three 2x2 poison clouds, two 2x2 smashes.';
  if (sd.action === 'Bloodsuck') return `Ultimate. Tap twice: steals ${v} HP from every enemy that is Bleeding.`;
  if (l.startsWith('Bleeding Slash')) return `Melee 3x1: ${v} to every enemy in the row, and each starts Bleeding (1 HP every time it acts).`;
  if (l.startsWith('Knife Slice')) return `Targeted (the knife): ${v} to anyone, and it starts Bleeding.`;
  if (l.startsWith('Slice')) return `Melee: ${v} and the enemy starts Bleeding (it loses 1 HP every time it acts, no stacking).`;
  if (l.startsWith('Heavy Shot')) return `Ultimate. Heavy ranged ${v}: the enemy with the most HP, any row. Needs an ally in front.`;
  if (l.startsWith('Row Volley')) return `Ranged 3x1: ${v} to every enemy in a row. Needs an ally in front.`;
  if (l === 'Targeted Stun') return 'Targeted: pick any enemy. No damage, but it loses its turn.';
  if (l.startsWith('Toxic Dart')) return `Targeted: ${v} damage to anyone and Poison ${sd.tox}.`;
  if (l.startsWith('Ladian Might')) return `Ultimate. Melee 2x2: ${v} to every enemy in the block.`;
  if (l.startsWith('Blood Thirster')) return `Ultimate. 3x3: ${v} to every enemy, and they all start Bleeding.`;
  if (l.startsWith('Quake')) return `Stentor Suit: ${v} to every enemy.`;
  if (l.startsWith('Smash')) return `Stentor Suit: a 2x2 fist, ${v} to every enemy in it.`;
  return _sideHelp144.apply(this, arguments);
};
// Their art as enemies too (arena, the Stentor smoke animation)
for (const [key, name] of RECRUIT_ROWS) { MONSTER_ART[name.toLowerCase()] = `art/heroes/${key}/face.jpg`; MONSTER_CARDS[name.toLowerCase()] = `art/heroes/${key}/art.jpg`; }

// Recruit offers: a Rare or Super Rare reward slot can be a recruit of the same tier instead (Claude's rate: 30%, one per pick).
const ownedKeys = () => new Set([...(state.heroes || []), ...(state.dock || []), ...(state.fallen || [])].map(h => h.hero));
const recruitPool = rarity => Object.keys(RECRUITS).filter(k => RECRUITS[k].rarity === rarity && !ownedKeys().has(k));
const _offerReward144 = offerReward;
offerReward = function () { // eslint-disable-line no-global-assign
  _offerReward144.apply(this, arguments);
  if (state.testMode) return;
  for (let i = 0; i < state.reward.length; i++) {
    const it = ITEMS[state.reward[i]]; if (!it || !['Rare', 'Super Rare'].includes(it.rarity) || Math.random() >= 0.3) continue;
    const pool = recruitPool(it.rarity); if (!pool.length) continue;
    state.reward[i] = 'hero:' + pick(pool);
    if (state.reward[i] === 'hero:regicide') regicideSays();
    render(); break;
  }
};
const recruitDiceHtml = k => HEROES[k].levels[1].sides.map(sd => faceHtml(sd, 'mini', '', HEROES[k].dieStyle)).join('');
const _itemCard144 = itemCard;
itemCard = function (key, action, id, disabled = false, foot = '') { // eslint-disable-line no-global-assign
  if (!String(key).startsWith('hero:')) return _itemCard144.apply(this, arguments);
  const k = key.slice(5), d = HEROES[k], r = RECRUITS[k];
  return `<button class="reward rar" data-recruit="1" style="--rar:${RARITY[r.rarity].color}" data-action="${action}" data-id="${id}" ${disabled ? 'disabled' : ''}>
    <img class="rc-face" src="${art(d.portrait)}" alt="">
    <b>${d.name}</b>
    <i class="rar-tag">${r.rarity} recruit</i>
    <span>${d.role} · ${d.levels[1].hp} HP. Joins the party.</span>
    <div class="pick-sides">${recruitDiceHtml(k)}</div>
    ${foot ? `<em class="price">${foot}</em>` : ''}
  </button>`;
};
function recruitJoin(k, after) {
  const h = makeMember(k, 1, 'front');
  if (INSTANT) { (state.dock = state.dock || []); state.heroes.push({ ...h, row: 'front', pos: 0 }); log(`${h.name} joins the party.`); return h; }
  welcome(h, after); render(); return h;
}
const _takeReward144 = takeReward;
takeReward = function (key) { // eslint-disable-line no-global-assign
  if (!String(key).startsWith('hero:')) return _takeReward144.apply(this, arguments);
  if (state.rewardTaken) return;
  state.rewardTaken = key; Sfx.pop && Sfx.pop(3);
  if (INSTANT) { recruitJoin(key.slice(5)); return rewardDone(); }
  recruitJoin(key.slice(5), 'reward');
};
// Regicide's line when he shows up (user)
function regicideSays() {
  if (INSTANT) return;
  setTimeout(() => {
    document.querySelectorAll('.v144-say').forEach(e => e.remove());
    const b = document.createElement('div'); b.className = 'v144-say';
    b.innerHTML = `<img src="${art('art/heroes/regicide/face.jpg')}" alt=""><p><b>Regicide</b>I believe more in you than in Infinite at this point.</p>`;
    document.body.appendChild(b); Sfx.reveal && Sfx.reveal(false);
    setTimeout(() => b.classList.add('is-out'), 4200); setTimeout(() => b.remove(), 4800);
  }, 600);
}

// ---------- 5. Arena: Lancerion, Thermodynamics and Mercurius join the 1v1 pool (enemy versions of their dice) ----------
const ARENA_RECRUITS = [
  ['Lancerion Jackhaid', 'front', 9, 'Fighter', ['Bloodsuck 2', 'Sweep 1 Bleed', 'Sword 1 Bleed', 'Blank', 'Sword 1 Bleed', 'Blank'], 'lancerion', 'Undead fighter. Slices that leave Bleeding; his ult drinks from everyone bleeding.'],
  ['Thermodynamics', 'back', 6, 'Rogue', ['Suit', 'Poison 2', 'Daze', 'Hide', 'Daze', 'Hide'], 'neon', 'Stentor rogue. Toxic vial, targeted stuns, two dodges, and the Stentor Suit.'],
  ['Mercurius Aurelius', 'front', 9, 'Knight', ['Crush 2', 'Sword 3 Bleed', 'Venom 1', 'Blank', 'Flame 2', 'Hide'], 'mercurius', 'Knight. Ladian Might 2x2, Slice 3, melee fire, a toxic dart, a dodge.'],
];
for (const [name, row, hp, role, dice, style, notes] of ARENA_RECRUITS) {
  if (!MONSTERS.some(m => m.name === name)) MONSTERS.push({ name, type: 'Elite', row, hpMin: hp, hpMax: hp, die: 'd6', act: '-', role, group: null, notes, mods: [] });
  MONSTER_DICE[name] = dice; FOE_ULT_FIRST.add(name);
  if (!ARENA_SOLO.includes(name)) ARENA_SOLO.push(name);
  if (!ARENA_REGULARS.includes(name)) ARENA_REGULARS.push(name);
}
const _foeStyle144 = foeStyle;
foeStyle = function (name) { const r = ARENA_RECRUITS.find(x => x[0] === name); return r ? r[5] : _foeStyle144(name); }; // eslint-disable-line no-global-assign

// ---------- 6. Clyde Magnus's spells (user): 4 Super Rare items. Clyde's library offers 3 of them, and they can drop too ----------
const CLYDE_SPELLS = [
  ['Mending Spell', 'heart', 'Your Right side becomes Heal 4 + Cleanse (the target and its square lose every status).', [{ type: 'face', pos: 'right', set: 'Heal 4 +cleanse' }]],
  ['Firebrand Spell', 'fire', 'Your Right side becomes Targeted Fire 3 (hit anyone, any row, +1 Burn).', [{ type: 'face', pos: 'right', set: 'Firebolt 3 +targeted' }]],
  ['Piercing Spell', 'knives', 'All your attacks become Direct: they go straight through shields.', [{ type: 'allKw', kw: 'direct' }]],
  ["Giant's Hex", 'axe', 'Your attacks deal +3, but they all become Heavy (they must hit the enemy with the most HP).', [{ type: 'atk', value: 3 }, { type: 'allHeavy' }]],
];
const CLYDE_KEYS = CLYDE_SPELLS.map(([name, icon, desc, mods]) => {
  const key = keyOf(name);
  ITEMS[key] = { name, rarity: 'Super Rare', icon, desc, mods, family: null, late: false, clyde: true };
  FAMILY_OF[name] = { name, rarity: 'Super Rare', icon, keys: [key], text: desc };
  itemKeyByName[name] = key;
  return key;
});

// ---------- 7. Two LadTown exploration events: Clyde's library and the Aquitar beach landing ----------
// Both play on the Typhoon stage (full art, a name plate, a typed line). Neither moves the story on.
EXPLORE_POOL[1].push('clyde', 'aquitar'); // same odds as N. Jacha's (user)
Object.assign(TYPHON.who, {
  n: { name: 'Library Tower', color: '#4a3a8a' },
  cl: { name: 'Clyde Magnus', color: '#6a4ad0' },
  lu: { name: 'Lucia Nancia', color: '#a04a8a' },
});
TYPHON.clyde = [
  ['n', 'Euler said they had something here.', { art: 'art/places/clyde_calm.jpg' }],
  ['cl', 'Hello Team ██████! I, the genius wizard Clyde, have some spells you might want to take with you.', { art: 'art/places/clyde_happy.jpg', html: 'Hello Team <span class="evs-secret" title="Locked. Something to uncover later.">Vulcan</span>! I, the genius wizard Clyde, have some spells you might want to take with you.' }],
];
TYPHON.aquitar = [
  ['lu', 'Enemy army at the beach!', { art: NPC_ART.lucia, fx: 'flash' }],
  ['lu', 'Ships!'],
  ['lu', 'Go help!!', { fx: 'flash' }],
];
TYPHON.place.clyde = ['LadTown', 'The Library Tower'];
TYPHON.place.aquitar = ['Aquitar', 'Beach Landing'];
TYPHON.bgs = { clyde: null, aquitar: null }; // no art yet: a placeholder gradient (CSS)
const _openExplore144 = openExplore;
openExplore = function () { // eslint-disable-line no-global-assign
  const id = pick(EXPLORE_POOL[state.act] || ['jacha']);
  if (id === 'clyde' || id === 'aquitar') { state.event = null; return openTyphon(id); }
  if (id === 'jacha') { state.event = null; return openJacha(); }
  if (id === 'snoopo') { state.event = null; return openSnoopo(); }
  return _openExplore144.apply(this, arguments);
};
const _tyNext144 = tyNext;
tyNext = function () { // eslint-disable-line no-global-assign
  const s = state.tycine; _tyNext144.apply(this, arguments);
  if (!s || s !== state.tycine || s.i >= s.lines.length) return;
  const o = s.lines[s.i][2] || {};
  if (!o.html) return;
  const p = document.querySelector('#snoopo .sn-say');
  const watch = setInterval(() => { if (!p.isConnected || state.tycine !== s) return clearInterval(watch); if (!s.typing) { p.innerHTML = o.html; clearInterval(watch); } }, 60);
};
const _tyTap144 = tyTap;
tyTap = function () { // eslint-disable-line no-global-assign
  const s = state.tycine, typing = s && s.typing;
  _tyTap144.apply(this, arguments);
  if (typing && s.i >= 0 && s.lines[s.i] && (s.lines[s.i][2] || {}).html) document.querySelector('#snoopo .sn-say').innerHTML = s.lines[s.i][2].html;
};
const _tyLeave144 = tyLeave;
tyLeave = function () { // eslint-disable-line no-global-assign
  const s = state.tycine;
  if (!s || s.leaving || !['clyde', 'aquitar'].includes(s.stage)) return _tyLeave144.apply(this, arguments);
  s.leaving = true;
  const el = $('snoopo'); el.classList.add('is-leaving');
  const go = () => {
    state.tycine = null;
    el.className = 'snoopo'; el.innerHTML = ''; delete el.dataset.who; document.body.classList.remove('snoopo-on');
    if (s.stage === 'clyde') return clydePick();
    return aquitarJoin();
  };
  if (INSTANT) return go();
  setTimeout(go, 700);
};
// Clyde: free, pick 1 of 3 of his spells. Leaving: "Tell Euler I said hi" (wink).
function clydePick() {
  state.reward = shuffle([...CLYDE_KEYS]).slice(0, 3); state.rewardTaken = null; state.rewardFrom = 'clyde';
  state.screen = 'map'; state.phase = 'reward';
  render();
}
const _rewardDone144 = rewardDone;
rewardDone = function () { // eslint-disable-line no-global-assign
  if (state.rewardFrom !== 'clyde') return _rewardDone144.apply(this, arguments);
  state.reward = []; state.rewardTaken = null; state.team = null; state.rewardFrom = null; state.phase = 'map';
  if (INSTANT) return eventDone();
  render();
  const b = document.createElement('div'); b.className = 'v144-say';
  b.innerHTML = `<img src="${art('art/places/clyde_happy.jpg')}" alt=""><p><b>Clyde Magnus</b>Tell Euler I said hi. <i class="wink">😉</i></p>`;
  document.body.appendChild(b); Sfx.reveal && Sfx.reveal(false);
  setTimeout(() => b.classList.add('is-out'), 2600); setTimeout(() => { b.remove(); eventDone(); }, 3100);
};
const _victoryHtml144 = victoryHtml;
victoryHtml = function () { // eslint-disable-line no-global-assign
  let h = _victoryHtml144.apply(this, arguments);
  if (state.rewardFrom === 'clyde') h = h.replace(/<h2 class="rv-title">[\s\S]*?<\/h2>/, '<h2 class="rv-title"><small>The Library Tower</small>Clyde\'s spells</h2>').replace('Wounds stay. Choose well.', 'Free. Take one.');
  return h;
};
// Aquitar: a Ladian marine and Rika Thatcher join you (for good, if they live), then the beach fight.
function aquitarJoin() {
  const marine = drawFromPool('Ladian') || 'ruisalgado';
  state.screen = 'map'; state.phase = 'map';
  if (INSTANT) { recruitJoin(marine); if (!ownedKeys().has('rikathatcher')) recruitJoin('rikathatcher'); return startBattle('beach'); }
  recruitJoin(marine, 'beach');
  if (!ownedKeys().has('rikathatcher')) recruitJoin('rikathatcher', 'beach');
}
const _closeTeam144 = closeTeam;
closeTeam = function () { // eslint-disable-line no-global-assign
  const after = state.team && state.team.after;
  if (after !== 'beach') return _closeTeam144.apply(this, arguments);
  if ((state.dock || []).length) return _closeTeam144.apply(this, arguments); // the platform must be empty first
  state.team = null; state.teamSel = null; state.teamPick = null;
  log('Ships on the horizon. You run for the beach.');
  startBattle('beach');
};
const _pickMonsters144 = pickMonsters;
pickMonsters = function () { // eslint-disable-line no-global-assign
  if (state.fightKind === 'beach') { // the landing party: 4 criminals (placeholder until the user designs the army)
    const pool = ['Criminal (Knight)', 'Criminal (Knight)', 'Thief', 'Criminal (Ranger)', 'Criminal (Caster)', 'Corrupted Guard'];
    return shuffle(pool).slice(0, 4).map(n => MONSTERS.find(m => m.name === n)).filter(Boolean);
  }
  return _pickMonsters144.apply(this, arguments);
};
VIC_TITLES.beach = 'The beach holds';
