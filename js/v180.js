// v180 (user, Dec 16): "the game feels repetitive, encounters are only stat and luck checks". The user gave each
// encounter its own gimmick; this file builds them. Everything here is keyed to one fight kind ONLY.
//   Heist (wheel "Criminals")  the crooks take ALL your gold and put it on the Thief. After 5 turns they run with it,
//                              unless the Thief dies. Thief: back row, 6 HP, dodges. One crook raises Aegis on him,
//                              one hits with water (Dampen). Small HP: 2 good turns should close it.
//   Snoopo escort              everyone goes for the horse: wind shoves the front line, targeted hits on the horse.
//                              Hold out 4 turns and they quit. Horse dies: they leave, no pay, no reward.
//   Aquitar spies              weaker but gimmicky: the docks are gassed before the fight (every square Poison 1),
//                              Aegis on the 2 front warriors, shields everywhere. Karibo down = they disband.
//   Luke Simitar               at half HP he offers a duel: yes = Arena 1v1 against him (his HP carries over).
//                              New side: Heavy 5 (Hammer 5).
//   Team Zaza                  one falls: the others x2 (their dice numbers double). Last one standing: x4.
//   Aelita (Secs district)     her charm: one of your stones crosses to her side every turn, from before the first roll.
//                              No Seduce sides: curse + electric combos across the board, Ult = Doom on a stone.
//                              Their attacks go for real heroes first.
// Also: Move can swap a foe with another foe; the roll camera works after fullscreen; a Common reward heals one stone.

// ======================= 0. Small shared bits (copied looks: retro choice box, speech bubbles, the i15 pill) =======================
const V180 = {
  heistTurns: 5, escortTurns: 4, horseHp: 4, spiesPoison: 1, lukeDuelAt: 0.5,
  zazaMult: { 3: 1, 2: 2, 1: 4 }, healChance: 1 / 3, doomTurns: 5,
};
const v180Kind = () => state.screen === 'battle' && !state.testMode ? state.fightKind : null;
const v180Wait = ms => new Promise(r => setTimeout(r, INSTANT ? 0 : ms));
// A character line at the bottom of the screen (the same pop as Regicide's line): face, name, text.
function v180Call(name, pic, text, ms = 3600) {
  if (INSTANT) return;
  document.querySelectorAll('.v180-call').forEach(e => e.remove());
  const b = document.createElement('div'); b.className = 'v144-say v180-call';
  b.innerHTML = `<img src="${art(pic)}" alt=""><p><b>${name}</b>${text}</p>`;
  document.body.appendChild(b); Sfx.reveal && Sfx.reveal(false);
  setTimeout(() => b.classList.add('is-out'), ms); setTimeout(() => b.remove(), ms + 600);
}
// The retro choice box (retroAsk) as its own overlay, for choices in the middle of a fight or a reward.
function v180Ask(cfg, onPick) {
  document.querySelectorAll('.v180-ask').forEach(e => e.remove());
  const wrap = document.createElement('div'); wrap.className = 'v180-ask';
  wrap.innerHTML = retroAsk({ ...cfg, opts: cfg.opts.map((o, i) => ({ label: o.label, action: 'v180ask', id: i })) });
  document.body.appendChild(wrap);
  Sfx.reveal && Sfx.reveal(false);
  let done = false;
  wrap.addEventListener('click', e => {
    const b = e.target.closest('[data-action="v180ask"]'); if (!b || done) return;
    e.stopPropagation(); done = true; Sfx.select && Sfx.select();
    wrap.classList.add('is-out'); setTimeout(() => wrap.remove(), 250);
    onPick(cfg.opts[Number(b.dataset.id)].id);
  });
}
// Coins flying from one element to another (the victory coins), then done.
function v180Coins(fromEl, toEl, n) {
  if (INSTANT || !fromEl || !toEl || !n || reduced()) return Promise.resolve();
  const fr = fromEl.getBoundingClientRect(), tr = toEl.getBoundingClientRect();
  const sx = fr.left + fr.width / 2, sy = fr.top + fr.height / 2, tx = tr.left + tr.width / 2, ty = tr.top + tr.height / 2;
  const count = Math.min(14, 3 + n), all = [];
  for (let k = 0; k < count; k++) {
    const c = document.createElement('i'); c.className = 'vic-coin'; c.innerHTML = icon('coin'); document.body.appendChild(c);
    const mx = (sx + tx) / 2 + (Math.random() - .5) * 120, my = Math.min(sy, ty) - 40 - Math.random() * 50;
    all.push(c.animate([
      { transform: `translate3d(${sx}px,${sy}px,0) scale(.4)`, opacity: 0 },
      { transform: `translate3d(${mx}px,${my}px,0) scale(1.05)`, opacity: 1, offset: .4 },
      { transform: `translate3d(${tx}px,${ty}px,0) scale(.6)`, opacity: 1 },
    ], { duration: 900, delay: k * 70, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' }).finished.then(() => { c.remove(); Sfx.pop && Sfx.pop(k % 5); }));
  }
  return Promise.all(all);
}
const foeEl180 = m => m && document.querySelector(`.monster[data-id="${m.id}"]`);
const goldEl180 = () => document.querySelector('.hud-gold') || document.querySelector('.fs-btn') || document.querySelector('.board');
// One side list for one monster, built like its normal die (style, pink, neon, ult on the first side).
function v180Sides(m, list, ultFirst = true) {
  const name = m.kind || m.name, was = MONSTER_DICE[name];
  MONSTER_DICE[name] = list;
  try { m.sides = foeSides(name, 1, PINK_DICE.has(name) ? DISTRICT.find(d => d.img === m.portrait) : null) || m.sides; } finally { MONSTER_DICE[name] = was; }
  if (ultFirst && m.sides && m.sides[0]) m.sides[0].ult = true;
  return m;
}
const setHp180 = (m, hp) => { m.maxHp = hp; m.hp = hp; return m; };

// ======================= 1. New foe sides: Aegis, Zap (ranged electric), Spark (targeted electric), Doom =======================
Object.assign(FOE_ACTIONS, {
  Aegis: { attack: false, verb: 'Raises Aegis' },                                                   // blocks the next N whole attacks this turn
  Zap:   { attack: true, verb: 'Zaps', reach: 'R', ranged: true, element: 'Electric', electric: true }, // ranged electric: Thunder on it and its 4 neighbours
  Spark: { attack: true, verb: 'Sparks', any: true, element: 'Electric', electric: true },            // targeted electric
  Doom:  { attack: false, verb: 'Dooms', aims: true, any: true },                                     // Aelita's Ult: Doom on a stone
});
Object.assign(FOE_SYM, { Aegis: 'aegis', Zap: 'bolt', Spark: 'bolt', Doom: 'doom' });
if (typeof FOE_C_157 !== 'undefined') Object.assign(FOE_C_157, { Zap: ['bow', 'lightning'], Spark: ['orb', 'lightning'] });
Object.assign(FOE_FX, { Zap: FOE_FX.Bow || FOE_FX.Sword, Spark: FOE_FX.Backstab || FOE_FX.Bow || FOE_FX.Sword });
if (typeof FACE_CACHE !== 'undefined') FACE_CACHE.clear();
foeSideHelp = (base => function (sd) { // eslint-disable-line no-global-assign
  const v = sd && sd.value;
  const t = sd && {
    Aegis: `Aegis ${v}: blocks the next ${v > 1 ? v + ' whole attacks' : 'whole attack'} on ${state.fightKind === 'heist' ? 'the Thief' : 'itself'} this turn. Statuses still land.`,
    Zap: `Ranged electric: ${v} damage and Thunder on the hero and the 4 next to them. Thunder + Dampen = stunned.`,
    Spark: `Targeted electric: ${v} to any hero, any row, and Thunder on them and the 4 next to them.`,
    Doom: `Ultimate. Doom on a stone: ${DOOM_HP} damage in ${V180.doomTurns} turns, straight through shields.`,
  }[sd.action];
  return t || base.apply(this, arguments);
})(foeSideHelp);
foeIntentText0 = (base => function (m, target) { // eslint-disable-line no-global-assign
  const r = m.intent.roll, a = r.action;
  if (a === 'Aegis') { const to = state.monsters.find(x => x.id === m.intent.allyId); return `Aegis on <b>${to && to !== m ? to.label + ' ' + to.name : 'itself'}</b>: blocks the next <b>${r.value > 1 ? r.value + ' attacks' : 'attack'}</b>`; }
  if (a === 'Doom') return target ? `<b>Dooms ${target.name}</b>: ${DOOM_HP} damage in ${V180.doomTurns} turns` : 'No one to doom';
  if ((a === 'Zap' || a === 'Spark') && target) return `${a === 'Zap' ? 'Zaps' : 'Sparks'} <b>${target.name}</b> for <b>${r.value + rallyFor(m)}</b> + <b>Thunder</b> around them`;
  return base.apply(this, arguments);
})(foeIntentText0);
// Electric hits on heroes: Thunder on the target and its 4 neighbours (the same rule as ours).
foeAfterHit = (base => function (m, t, act) { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  if (act && act.electric && t && t.hp > 0 && typeof electricHit === 'function') electricHit(t, (m && m.intent && m.intent.roll && m.intent.roll.value) || 1);
  return r;
})(foeAfterHit);
// Aegis goes up as soon as the die lands (like their shields): on the Thief in the heist, else on itself.
function aegisTo180(m) {
  if (state.fightKind === 'heist') { const th = heistThief(); if (th && th.hp > 0) return th; }
  return m;
}
makeIntent = (base => function (m, roll) { // eslint-disable-line no-global-assign
  if (roll && roll.action === 'Aegis') {
    const to = aegisTo180(m);
    if (!roll.aegisOn) { roll.aegisOn = to.id; to.aegis = (to.aegis || 0) + (roll.value || 1); log(`${m.label} ${m.name} raises Aegis on ${to === m ? 'itself' : to.label + ' ' + to.name}: the next ${roll.value > 1 ? roll.value + ' attacks are' : 'attack is'} blocked.`); }
    return { targetId: null, roll, allyId: roll.aegisOn, done: true };
  }
  return base.apply(this, arguments);
})(makeIntent);
// A hero's hit on a foe with Aegis: the whole hit is blocked (the shield math sees a wall), statuses still land.
heroAttackBonus = (base => function (h, t) { // eslint-disable-line no-global-assign
  const b = base.apply(this, arguments);
  if (t && (state.monsters || []).includes(t) && (t.aegis || 0) > 0) {
    t.aegis--; t.aegisWall = t.shield || 0; t.shield = 9999;
    log(`${t.label} ${t.name}'s Aegis blocks ${h.name}'s hit completely.`);
    if (!INSTANT) { const id = t.id; setTimeout(() => flash(id, 'is-aegis-hit'), 30); Sfx.block && Sfx.block(); }
  }
  return b;
})(heroAttackBonus);
heroHitEffects = (base => function (h, t) { // eslint-disable-line no-global-assign
  if (t && t.aegisWall != null) { t.shield = t.aegisWall; t.aegisWall = null; }
  return base.apply(this, arguments);
})(heroHitEffects);
slabStatus = (base => function (u, foe) { // eslint-disable-line no-global-assign
  const st = base.apply(this, arguments);
  if (foe && u && u.hp > 0 && u.aegis > 0 && !(state.hidden && state.hidden.has && state.hidden.has(u.id))) st.push(['aegis', `◎${u.aegis}`, `Aegis: the next ${u.aegis > 1 ? u.aegis + ' attacks are' : 'attack is'} blocked completely this turn`]);
  if (foe && u && u.hp > 0 && u.loot > 0) st.push(['loot', `💰${u.loot}`, `Carries your ${u.loot} gold. Kill him to get it back.`]);
  if (foe && u && u.hp > 0 && u.zMult > 1) st.push(['zrage', `x${u.zMult}`, `Team Zaza rage: every number on its die is x${u.zMult}, except Regenerate`]);
  if (foe && u && u.hp > 0 && isSpies180() && (u.kind || u.name) === 'Karibo') st.push(['leader', '★', 'Leader: take Karibo down and the spies scatter']);
  return st;
})(slabStatus);
// Aelita's Ult: Doom lands when she acts (so killing or stunning her first stops it).
foeStep = (base => async function (m) { // eslint-disable-line no-global-assign
  await base.apply(this, arguments);
  const r = m && m.intent && m.intent.roll;
  if (!r || r.action !== 'Doom' || m.intent.doomDone || m.hp <= 0 || m.stunned || m.confused || m.silenced) return;
  m.intent.doomDone = true;
  let t = hero(m.intent.targetId);
  if (!t || t.dead || t.charmed || t.untargetable) t = aimFor(m, r);
  if (!t) return log(`${m.label} ${m.name} finds no one to doom.`);
  flash(m.id, 'is-attacking'); await v180Wait(300);
  await fly(portraitOf(m.id), portraitOf(t.id), art(foeFaceArt(r)), { size: 52, spin: 360 });
  addDoom(t, V180.doomTurns, 1);
  render(); await v180Wait(500);
})(foeStep);

// ======================= 2. Who's in each gimmick fight (sides, HP, places) =======================
// The wheel's "Criminals" encounter is the heist now (the first fight of the act stays as it was).
runEncounter = (base => function (id, wheeled) { // eslint-disable-line no-global-assign
  if (id !== 'criminals') return base.apply(this, arguments);
  const e = encState(); e.done.push(id); log('Encounter: criminals, after your gold.');
  const go = () => startBattle('heist');
  return wheeled ? go() : place('street', go);
})(runEncounter);
const HEIST = {
  thief:  ['Backstab 2', 'Hide', 'Backstab 1', 'Blank', 'Hide', 'Backstab 1'],
  aegis:  ['Aegis 1', 'Sword 2', 'Aegis 1', 'Blank', 'Sword 2', 'Sword 1'],
  water:  ['Torrent 2', 'Sword 2', 'Torrent 1', 'Blank', 'Torrent 2', 'Sword 1'],
  ranger: ['Bow 2', 'Bow 1', 'Bow 2', 'Blank', 'Bow 1', 'Rally 1'],
  hp: { thief: 6, aegis: 4, water: 4, ranger: 3 },
};
pickMonsters = (base => function () { // eslint-disable-line no-global-assign
  if (state.fightKind === 'heist') {
    const late = (state.step || 0) >= 3; // encounter 2: one more crook, a ranger at the back
    return ['Criminal (Knight)', 'Criminal (Knight)', 'Thief', ...(late ? ['Criminal (Ranger)'] : [])].map(n => MONSTERS.find(m => m.name === n)).filter(Boolean);
  }
  return base.apply(this, arguments);
})(pickMonsters);
const heistThief = () => state.fightKind === 'heist' ? (state.monsters || []).find(m => m.heistRole === 'thief') : null;
const SPIES180 = {
  aegis:  ['Aegis 1', 'Sword 1', 'Shield 2', 'Aegis 1', 'Sword 2', 'Shield 2'],
  warrior: ['Sword 2', 'Shield 2', 'Sword 1', 'Blank', 'Shield 2', 'Sword 1'],
  archer: ['Bow 2', 'Shield 2', 'Bow 1', 'Shield 1', 'Shield 2', 'Blank'],
  karibo: ['Dart 2', 'Shield 2', 'Hide', 'Heal 2', 'Shield 2', 'Blank'],
  hp: { 'Aquitar Warrior': 4, 'Aquitar Archer': 3, Karibo: 5 },
};
const SNOOPO180 = {
  wind:    ['Whirl 1', 'Sword 2', 'Whirl 1', 'Blank', 'Sword 1', 'Whirl 1'],     // melee wind on a row: throws your front line around
  shove:   ['Cyclone 1', 'Sword 2', 'Cyclone 1', 'Blank', 'Whirl 1', 'Sword 1'], // targeted wind: hits the horse and shoves it out of cover
  hunter:  ['Dart 1', 'Backstab 2', 'Dart 1', 'Blank', 'Backstab 1', 'Dart 1'],   // targeted, all at the horse
};
const AELITA180 = {
  'Aelita Braum':     ['Doom', 'Summon', 'Zap 3', 'Curse 2', 'Wave 2', 'Spark 2'],
  'District Bouncer': ['Hex 2', 'Sword 2', 'Hex 1', 'Shield 1', 'Sword 1', 'Blank'],
  'District Hostess': ['Torrent 1', 'Heal 1', 'Hex 1', 'Shield 1', 'Torrent 1', 'Blank'],
  'District Teller':  ['Zap 2', 'Curse 1', 'Zap 1', 'Rally 1', 'Curse 1', 'Blank'],
  'Owa Betsy':        ['Purify 2', 'Shield 2', 'Heal 2', 'Hex 1', 'Torrent 1', 'Heal 1'],
  'Kaho Byuabu':      ['Spark 2', 'Hammer 2', 'Hex 2', 'Sword 1', 'Sword 2', 'Shield 2'],
  'Mano Shishi':      ['Spark 2', 'Curse 2', 'Zap 2', 'Rally 1', 'Curse 1', 'Zap 1'],
};
// Aelita's district rolls the new dice everywhere (v186, user: no more Seduce sides): her fight, summoned workers,
// Kaho in the Arena, Test Mode / Test Lab and the Collection. Her charm is a passive now (aelitaCharm).
foeSides = (base => function (name) { // eslint-disable-line no-global-assign
  const alt = AELITA180[name];
  if (!alt) return base.apply(this, arguments);
  const was = MONSTER_DICE[name]; MONSTER_DICE[name] = alt;
  try { const s = base.apply(this, arguments); if (s && s[0]) s[0].ult = true; return s; } finally { MONSTER_DICE[name] = was; }
})(foeSides);
// Luke: one Heavy 5 (user). HP stays 12.
MONSTER_DICE['Luke Simitar'] = ['Silence 2', 'Hide', 'Hammer 5', 'Sword 2', 'Hammer 4', 'Hide'];
// The horse gets a little more life now that everyone hunts it (Claude's call: 2 -> 4).
if (HEROES.headoflabor && HEROES.headoflabor.levels[1]) HEROES.headoflabor.levels[1].hp = V180.horseHp;

// Right after the lineup is made (before the first roll): sides, HP and places for this fight's gimmick.
function v180Setup() {
  const k = state.fightKind; if (state.testMode) return;
  state.v180 = { kind: k, intro: false, turnsLeft: null, done: false };
  if (k === 'heist') {
    const [k1, k2, ...rest] = state.monsters.filter(m => m.kind === 'Criminal (Knight)');
    const th = state.monsters.find(m => m.kind === 'Thief'), rg = state.monsters.find(m => m.kind === 'Criminal (Ranger)');
    if (k1) { v180Sides(k1, HEIST.aegis, false); setHp180(k1, HEIST.hp.aegis); k1.heistRole = 'aegis'; Object.assign(k1, { row: 'front', sub: 0, col: 1 }); }
    if (k2) { v180Sides(k2, HEIST.water, false); setHp180(k2, HEIST.hp.water); k2.heistRole = 'water'; Object.assign(k2, { row: 'front', sub: 0, col: 0 }); }
    if (th) { v180Sides(th, HEIST.thief, false); setHp180(th, HEIST.hp.thief); th.heistRole = 'thief'; Object.assign(th, { row: 'back', sub: 0, col: 1 }); }
    if (rg) { v180Sides(rg, HEIST.ranger, false); setHp180(rg, HEIST.hp.ranger); Object.assign(rg, { row: 'back', sub: 0, col: 0 }); }
    rest.forEach((m, i) => Object.assign(m, { row: 'front', sub: 0, col: 2 - i }));
  }
  if (k === 'snoopo') {
    const front = state.monsters.filter(m => m.row !== 'back'), back = state.monsters.filter(m => m.row === 'back');
    front.forEach((m, i) => v180Sides(m, i === 0 ? SNOOPO180.wind : SNOOPO180.shove, false));
    back.forEach(m => v180Sides(m, SNOOPO180.hunter, false));
    const horse = state.heroes.find(h => h.escort); if (horse && horse.maxHp < V180.horseHp) { horse.maxHp = V180.horseHp; horse.hp = V180.horseHp; }
  }
  if (k === 'spies' || k === 'spiesHard') {
    let aeg = 0;
    for (const m of state.monsters) {
      const n = m.kind || m.name;
      if (SPIES180.hp[n]) setHp180(m, SPIES180.hp[n]);
      if (n === 'Aquitar Warrior') v180Sides(m, aeg++ < 2 ? SPIES180.aegis : SPIES180.warrior, false);
      if (n === 'Aquitar Archer') v180Sides(m, SPIES180.archer, false);
      if (n === 'Karibo') v180Sides(m, SPIES180.karibo, true);
      m.rank = 1;
    }
  }
}
zazaColumn = (base => function () { const r = base.apply(this, arguments); try { v180Setup(); } catch (e) { console.warn('v180 setup', e); } return r; })(zazaColumn); // eslint-disable-line no-global-assign
// The fight kind 'spiesHard' plays by the spies' rules too.
const isSpies180 = () => state.fightKind === 'spies' || state.fightKind === 'spiesHard';

// ======================= 3. Targeting: the horse, and Aelita's girls go for real heroes =======================
aimFor = (base => function (m, roll) { // eslint-disable-line no-global-assign
  const k = state.fightKind, fa = foeAct(roll);
  if (k === 'snoopo' && !state.testMode && (fa.any || isFoeAttack(roll))) {
    const horse = livingHeroes().find(h => h.escort && !h.untargetable && !h.charmed);
    if (horse && (fa.any || foeTargets(m, roll).includes(horse))) return horse; // brute force: the horse whenever it can be reached
  }
  const t = base.apply(this, arguments);
  if (k === 'typhon' && !state.testMode && t && t.pawn && (isFoeAttack(roll) || fa.aims)) {
    const heroes = (fa.any ? livingHeroes().filter(h => !h.untargetable && !h.charmed) : foeTargets(m, roll)).filter(h => !h.pawn && !h.escort);
    if (heroes.length) return isFoeAttack(roll) && !fa.heavy ? smartPick(m, roll, heroes) : pick(heroes);
  }
  return t;
})(aimFor);

// ======================= 4. The fight intro: the gimmick is shown before the first roll =======================
const INTRO180 = {
  heist: async () => {
    const th = heistThief(); if (!th) return;
    const n = state.gold || 0;
    v180Call('Thief', MONSTER_ART.thief || 'art/monsters/thief.jpg', n ? `Your purse, please. All ${n} gold. Catch me in ${V180.heistTurns} turns... if you can.` : `Empty purse? We'll take it anyway. Catch me in ${V180.heistTurns} turns.`, 4200);
    await v180Wait(900);
    const from = goldEl180(), to = foeEl180(th);
    const fly = v180Coins(from, to, n);
    state.gold = 0; th.loot = n; render();
    await fly; if (!INSTANT && to) flash(th.id, 'is-attacking');
    await v180Wait(1600);
  },
  snoopo: async () => {
    v180Call('Brogo', 'art/snoopo/brogo_face.jpg', `They're after our Head of Labor! Keep him alive for ${V180.escortTurns} turns and they'll give up.`, 4200);
    await v180Wait(3200);
  },
  spies: async () => {
    const kar = state.monsters.find(m => (m.kind || m.name) === 'Karibo');
    if (kar) speechBubble(kar, 'Gas the docks!', true); else v180Call('Karibo', KARIBO_FACE, 'Gas the docks!', 2200);
    await v180Wait(900);
    const cells = ROWS.flatMap(r => [0, 1, 2].map(p => `${r}:${p}`));
    Sfx.poison && Sfx.poison();
    for (const c of cells) { addPzone(c, V180.spiesPoison); if (!INSTANT) { render(); await v180Wait(90); } }
    log(`The docks are gassed: every square of your board has a Poison ${V180.spiesPoison} cloud.`);
    v180Call('Euler Lolar', 'art/cards/euler_stern.jpg', `Every square is poisoned! Karibo leads them: take her down and the spies scatter.`, 4400);
    await v180Wait(3400);
  },
  zaza: async () => {
    const vb = state.monsters.find(m => m.kind === 'Vod Blod');
    v180Call('Vod Blod', 'art/zaza/vod_blod.jpg', 'Drop one of us and the rest fight twice as hard. The last one standing? Four times.', 4200);
    if (vb) flash(vb.id, 'is-thorngrow');
    await v180Wait(3200);
  },
  typhon: async () => {
    const ae = state.monsters.find(m => m.kind === 'Aelita Braum');
    v180Call('Aelita Braum', 'art/cards/aelita.jpg', 'Every turn, one of your darlings comes over to play on my side~', 4200);
    if (ae) flash(ae.id, 'is-charm-hit');
    await v180Wait(3000);
  },
};
INTRO180.spiesHard = INTRO180.spies;
const introKey180 = () => { const k = v180Kind(); return k && INTRO180[k] ? k : null; };

// ======================= 5. Turn start: countdowns, the charm, and the deferred first roll =======================
startTurn = (base => function () { // eslint-disable-line no-global-assign
  const k = v180Kind(), g = state.v180;
  if (k && g && g.kind === k && state.monsters.length) {
    for (const m of state.monsters) m.aegis = 0; // last turn's Aegis falls off
    if (v180Check('turn')) return; // the fight ended at the turn change (they ran, they quit, they scattered)
    if (k === 'typhon') aelitaCharm();
    if (state.turn === 1 && !g.intro && introKey180()) {
      g.intro = true;
      if (INSTANT) { INTRO180[introKey180()](); return base.apply(this, arguments); }
      const args = arguments, self = this;
      state.phase = 'intent'; state.rolling = true; render();
      if (typeof cam149 === 'function') cam149('neutral', true);
      (async () => {
        await v180Wait(700);
        try { await INTRO180[introKey180()](); } catch (e) { console.warn('v180 intro', e); }
        state.rolling = false;
        if (typeof fs149 !== 'undefined') fs149.intro = false; // they've had their look
        base.apply(self, args);
        for (const h of livingHeroes()) { const gs = modFlags({ items: h.items || [] }); if (gs.shield) h.shield = gs.shield; } // gear shields, as startFight gives them
        render();
      })();
      return;
    }
  }
  return base.apply(this, arguments);
})(startTurn);
// Aelita's charm: before every roll (the first one too), one of your stones walks over to her side.
function aelitaCharm() {
  const alive = livingHeroes().filter(h => !h.escort);
  if (alive.length < 2 || !state.monsters.some(m => m.kind === 'Aelita Braum' && m.hp > 0)) return;
  for (const h of state.heroes) h.seduce = 0;
  const pool = alive.filter(h => h.id !== state.v180.charmLast);
  const h = pick(pool.length ? pool : alive);
  h.seduce = 1; state.v180.charmLast = h.id;
  log(`Aelita's charm: ${h.name} walks over to her side for this turn.`);
  if (!INSTANT) setTimeout(() => { const ae = state.monsters.find(m => m.kind === 'Aelita Braum' && m.hp > 0); if (ae) foeSay(ae.id, pick(['Come here, darling~', 'You\'re mine this turn~', 'Over here, cutie~']), 1800); }, 500);
}

// ======================= 6. The rules that can end a fight =======================
// Called at the turn change, after each of your actions, and before the enemies act.
function v180Check(when) {
  const k = v180Kind(), g = state.v180;
  if (!k || !g || g.kind !== k || g.done || state.phase === 'won' || state.phase === 'lost') return false;
  if (k === 'heist') {
    const th = heistThief();
    if (th && th.hp <= 0 && th.loot != null && !g.gotGold) { g.gotGold = true; heistGoldBack(th); }
    if (when === 'turn' && th && th.hp > 0 && state.turn > V180.heistTurns && livingMonsters().length) {
      g.done = true; const n = th.loot || 0;
      v180Leave('They got away', n ? `The crooks ran off with all your gold (${n}). No reward.` : 'The crooks ran off. No reward.', 'coin', 'The Thief and his crew vanish into the alleys.');
      return true;
    }
  }
  if (k === 'snoopo') {
    const horse = state.heroes.find(h => h.escort);
    if (horse && (horse.dead || horse.hp <= 0) && livingMonsters().length) {
      g.done = true;
      v180Leave('The Head of Labor fell', 'The criminals got what they came for and left. No pay, no reward. The Snoopo Brothers will remember this.', 'skull', 'Job done. The criminals walk off.', () => { if (typeof snoopoSettle === 'function') snoopoSettle(); });
      return true;
    }
    if (when === 'turn' && horse && horse.hp > 0 && state.turn > V180.escortTurns && livingMonsters().length) {
      g.done = true; foesGiveUp('They can\'t get to the horse. They give up and run!', ['Forget the horse!', 'Let\'s go!', 'Not worth it!']);
      return true;
    }
  }
  if (isSpies180()) {
    const kar = state.monsters.find(m => (m.kind || m.name) === 'Karibo');
    if (kar && kar.hp <= 0 && livingMonsters().length) {
      g.done = true; foesGiveUp('Karibo is down: the spies scatter!', ['Scatter!', 'Back to the ships!', 'Run!']);
      return true;
    }
  }
  if (k === 'zaza') zazaRage();
  return false;
}
// The rest of them throw it in: a normal win (gold, the pick of 3).
function foesGiveUp(line, shouts) {
  const foes = livingMonsters();
  log(line);
  if (!INSTANT) foes.forEach((m, i) => setTimeout(() => foeSay(m.id, shouts[i % shouts.length], 1400), i * 180));
  const end = () => {
    for (const m of foes) { m.surrendered = true; m.hp = 0; m.noted = true; }
    state.phase = 'assign'; state.anim = false; afterUse();
  };
  if (INSTANT) return end();
  state.anim = true; render();
  setTimeout(end, 1500);
}
// They walk off the board: no win, no reward. The route moves on.
function v180Leave(title, text, ic, line, before) {
  log(line);
  const go = () => {
    for (const m of state.monsters) { m.fled = true; m.noted = true; }
    if (before) before();
    state.monsters = []; state.anim = false; state.rolling = false; Tray.clear && Tray.clear();
    state.screen = 'map'; state.phase = 'map'; render();
    notice(title, text, ic, () => finishNode());
  };
  if (INSTANT) return go();
  state.anim = true; state.phase = 'enemy'; render();
  const els = livingMonsters().map(foeEl180).filter(Boolean);
  els.forEach((el, i) => el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-26px)', opacity: 1, offset: .3 }, { transform: 'translateY(-160px)', opacity: 0 }], { duration: 800, delay: i * 90, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }));
  Sfx.whoosh && Sfx.whoosh();
  setTimeout(go, 1100 + els.length * 90);
}
// The Thief is down: the gold flies back to you.
function heistGoldBack(th) {
  const n = th.loot || 0; th.loot = 0;
  log(n ? `The Thief drops your purse: ${n} gold back.` : 'The Thief is down.');
  state.gold = (state.gold || 0) + n;
  if (!INSTANT && n) { const from = foeEl180(th); setTimeout(() => v180Coins(from, goldEl180(), n), 200); v180Call('Euler Lolar', 'art/cards/euler_smile.jpg', `Got it back! All ${n} gold.`, 2400); }
}
// Team Zaza: x2 for the others when one falls, x4 for the last one. Their dice numbers (and this turn's roll) change at once.
function zazaRage() {
  const team = state.monsters.filter(m => ['Vod Blod', 'Vestia', 'Bianca'].includes(m.kind));
  if (team.length < 2) return;
  const alive = team.filter(m => m.hp > 0), want = V180.zazaMult[alive.length] || 1;
  for (const m of alive) {
    if ((m.zMult || 1) === want) continue;
    const was = m.zMult || 1; m.zMult = want;
    for (const sd of m.sides || []) { if (sd.zBase == null) sd.zBase = sd.value; if (sd.zBase && sd.action !== 'Regenerate') sd.value = sd.zBase * want; } // v200: Regen stacks, x4 on it healed her 24 a turn
    const r = m.intent && m.intent.roll; if (r) { if (r.zBase == null) r.zBase = r.value; if (r.zBase && r.action !== 'Regenerate') r.value = r.zBase * want; }
    log(`${m.label} ${m.name} goes into a rage: x${want}${was > 1 ? ` (was x${was})` : ''}. Every number on its die is x${want}, except Regenerate.`);
    if (!INSTANT) { const id = m.id; setTimeout(() => { flash(id, 'is-thorngrow'); foeSay(id, want >= 4 ? 'YOU WILL PAY!' : 'For Team Zaza!', 1600); }, 120); }
  }
  if (!INSTANT) render();
}
afterUse = (base => function () { // eslint-disable-line no-global-assign
  if (v180Check('use')) return;
  const r = base.apply(this, arguments);
  lukeDuelCheck();
  return r;
})(afterUse);
foeTurnOrder = (base => function (list) { // eslint-disable-line no-global-assign
  if (state.phase === 'enemy') v180Check('foes'); // only when they are about to act (predictions call this too)
  return base.call(this, list.filter(m => m.hp > 0));
})(foeTurnOrder);

// ======================= 7. Luke: half HP, a balloon, a duel =======================
function lukeDuelCheck() {
  if (v180Kind() !== 'luke' || INSTANT || state.phase !== 'assign' || state.v180 && state.v180.lukeAsked) return;
  const luke = state.monsters.find(m => m.kind === 'Luke Simitar' && m.hp > 0);
  if (!luke || luke.hp > luke.maxHp * V180.lukeDuelAt || livingMonsters().length < 2) return;
  state.v180.lukeAsked = true;
  foeSay(luke.id, 'Hold it, partner! Just you and me?', 2600);
  setTimeout(() => {
    if (state.phase !== 'assign' || !luke.hp) return;
    v180Ask({ who: { name: 'Luke Simitar', portrait: 'art/luke/face.jpg' }, line: 'Hold it, partner! How about a duel? Just you and me in the Arena. My boys stay out of it.', place: 'LadTown · Luke\'s offer', bg: 'art/places/arena.jpg',
      opts: [{ label: 'Accept the duel (1 vs 1)', id: 'duel' }, { label: 'Keep fighting the whole gang', id: 'no' }] }, id => {
      if (id !== 'duel') { foeSay(luke.id, 'Your funeral, partner.', 1800); return; }
      lukeDuelGo(luke);
    });
  }, 900);
}
function lukeDuelGo(luke) {
  state.lukeDuel = { hp: luke.hp, maxHp: luke.maxHp, rank: luke.rank || 1 };
  log(`Luke Simitar calls a duel. His boys step back. (He has ${luke.hp} HP left.)`);
  for (const m of state.monsters) m.noted = true;
  state.monsters = []; state.selected = null; Tray.clear && Tray.clear();
  state.screen = 'map'; state.phase = 'map'; render();
  place('arena', () => openArena({ foes: ['Luke Simitar'], n: 1, purse: 0 }));
}
makeMonster = (base => function (m) { // eslint-disable-line no-global-assign
  const duel = state.lukeDuel && state.fightKind === 'arena' && m && m.name === 'Luke Simitar', a = [...arguments];
  if (duel) a[3] = state.lukeDuel.rank; // the same Luke you were fighting, not a fresh, ranked-up one
  const u = base.apply(this, a);
  if (duel) { u.maxHp = state.lukeDuel.maxHp; u.hp = Math.min(state.lukeDuel.hp, u.maxHp); }
  return u;
})(makeMonster);
arenaWon = (base => function () { // eslint-disable-line no-global-assign
  if (!state.lukeDuel) return base.apply(this, arguments);
  state.lukeDuel = null;
  const champ = arenaRestore();
  log(`${champ ? champ.name : 'Your champion'} wins the duel!`);
  state.monsters = [];
  return lukeBeaten();
})(arenaWon);
arenaLost = (base => function () { // eslint-disable-line no-global-assign
  if (!state.lukeDuel) return base.apply(this, arguments);
  state.lukeDuel = null;
  const champ = arenaRestore();
  log(`${champ ? champ.name : 'Your champion'} loses the duel to Luke Simitar.`);
  state.monsters = []; state.phase = 'map'; state.screen = 'map'; render();
  notice('Luke wins the duel', `${champ ? champ.name : 'Your champion'} fell and stays dead. Luke tips his hat and walks off with his boys. No reward.`, 'skull', () => finishNode());
})(arenaLost);

// ======================= 8. The rule pill (the Act 1.5 turn pill's look) =======================
function v180Hud() {
  const k = v180Kind(), g = state.v180;
  const on = k && g && g.kind === k && !g.done && state.monsters.length && !['won', 'lost', 'reward', 'choose', 'formation', 'map'].includes(state.phase);
  let hud = $('v180Hud');
  if (!on) { if (hud) hud.remove(); return; }
  let html = '', low = false;
  if (k === 'heist') {
    const th = heistThief(), left = V180.heistTurns - state.turn + 1;
    html = th && th.hp > 0 ? `<b>Heist</b> ${left <= 1 ? '<em>Last turn!</em>' : `Getaway in <em>${left}</em> turns`} · Kill the Thief` : '<b>Heist</b> Gold recovered!';
    low = th && th.hp > 0 && left <= 2;
  } else if (k === 'snoopo') { const t = Math.min(state.turn, V180.escortTurns); html = `<b>Escort</b> Keep the horse alive · Turn <em>${t}</em>/${V180.escortTurns}`; low = t >= V180.escortTurns; }
  else if (isSpies180()) html = '<b>Spies</b> Take down Karibo: they scatter';
  else if (k === 'zaza') { const n = state.monsters.filter(m => ['Vod Blod', 'Vestia', 'Bianca'].includes(m.kind) && m.hp > 0).length; html = `<b>Team Zaza</b> ${n >= 3 ? 'One falls: the rest x2' : n === 2 ? 'Rage <em>x2</em> · last one x4' : 'Last one: <em>x4</em>'}`; low = n < 3; }
  else if (k === 'typhon') html = '<b>Aelita\'s charm</b> One stone joins her each turn';
  else { if (hud) hud.remove(); return; }
  if (!hud) { hud = document.createElement('div'); hud.id = 'v180Hud'; hud.className = 'i15-hud v180-hud'; document.body.appendChild(hud); }
  if (hud._h !== html) { hud._h = html; hud.innerHTML = html; }
  hud.classList.toggle('is-low', !!low);
}

// ======================= 9. Move: a foe can be shoved onto another foe's square (they swap) =======================
const foeAtCell180 = (row, sub, col) => livingMonsters().find(x => (x.row === 'back' ? 'back' : 'front') === row && (x.sub || 0) === sub && x.col === col);
foeMoveOk = (base => function (row, sub, col, bands) { // eslint-disable-line no-global-assign
  if (base.apply(this, arguments)) return true;
  const mf = state.moveFoe; if (!mf || state.phase !== 'assign') return false;
  const m = state.monsters.find(x => x.id === mf.id), by = hero(mf.by), o = foeAtCell180(row, sub, col);
  if (!m || !by || !o || o === m || m.hp <= 0) return false;
  bands = bands || foeBands();
  const li = bands.findIndex(([r, s]) => r === row && s === sub), mi = bands.findIndex(([r, s]) => r === (m.row === 'back' ? 'back' : 'front') && s === (m.sub || 0));
  return li >= 0 && mi >= 0 && Math.abs(li - mi) + Math.abs(col - m.col) <= by.roll.value;
})(foeMoveOk);
foeMoveHere = (base => function (cell) { // eslint-disable-line no-global-assign
  const mf = state.moveFoe, m = mf && state.monsters.find(x => x.id === mf.id);
  const [row, subS, colS] = String(cell).split(':'), o = m && foeAtCell180(row, Number(subS), Number(colS));
  const was = m && { row: m.row, sub: m.sub || 0, col: m.col };
  const r = base.apply(this, arguments);
  if (o && o !== m && was && m.row === row && (m.sub || 0) === Number(subS) && m.col === Number(colS)) {
    Object.assign(o, was);
    log(`${o.label} ${o.name} is knocked into the old square: they swap.`);
    if (zoneAt(o) > 0) poisonOne(o, true);
    render();
  }
  return r;
})(foeMoveHere);
// The foe stones you can swap with light up, and a tap on them moves the shoved foe there.
function v180MoveMarks() {
  document.querySelectorAll('.monster.v180-swap').forEach(e => e.classList.remove('v180-swap'));
  const mf = state.moveFoe; if (!mf || state.phase !== 'assign') return;
  const bands = foeBands();
  for (const o of livingMonsters()) {
    if (o.id === mf.id) continue;
    const row = o.row === 'back' ? 'back' : 'front';
    if (foeMoveOk(row, o.sub || 0, o.col, bands)) { const el = foeEl180(o); if (el) { el.classList.add('v180-swap'); el.disabled = false; el.dataset.swap = `${row}:${o.sub || 0}:${o.col}`; } }
  }
}
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('.monster.v180-swap');
  if (!el || !state.moveFoe || !el.dataset.swap) return;
  e.preventDefault(); e.stopPropagation();
  foeMoveHere(el.dataset.swap);
}, true);

// ======================= 10. Fullscreen roll camera (user: "camera didn't pan down to roll, had to do it manually") =======================
// v149 only went down to our box when the page sat exactly at the neutral stop (40 px). Going fullscreen resizes the
// screen and moves the stops, so it thought you had scrolled away. Now it follows unless YOU scrolled since its last move.
if (typeof fs149 !== 'undefined') {
  fs149.manual = false;
  const userScrolled = () => { if (state.screen === 'battle') fs149.manual = true; };
  addEventListener('wheel', userScrolled, { passive: true });
  let ty180 = null; // a finger that really drags (not the wobble of a tap on Roll)
  addEventListener('touchstart', e => { ty180 = e.touches && e.touches[0] ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener('touchmove', e => { const y = e.touches && e.touches[0] ? e.touches[0].clientY : null; if (ty180 != null && y != null && Math.abs(y - ty180) > 14) userScrolled(); }, { passive: true });
  addEventListener('keydown', e => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) userScrolled(); });
  addEventListener('pointermove', e => { if (e.buttons && e.pointerType !== 'touch' && state.screen === 'battle') fs149.manual = true; }, { passive: true });
  cam149 = (base => function () { fs149.manual = false; return base.apply(this, arguments); })(cam149); // eslint-disable-line no-global-assign
  rollParty = (base => function () { // eslint-disable-line no-global-assign
    if (!state.rolling && !arenaVs() && document.body.classList.contains('fs2') && !fs149.manual && !atNeutral149()) cam149('ours');
    return base.apply(this, arguments);
  })(rollParty);
  // entering / leaving fullscreen: the stops move, so the camera re-settles where it was (unless you were scrolling)
  const resettle = () => setTimeout(() => {
    if (state.screen !== 'battle' || fs149.manual || state.rolling || !document.body.classList.contains('fs2')) return;
    if (state.phase === 'assign' || state.phase === 'intent') cam149(state.ourRoll && state.phase === 'intent' ? 'ours' : 'neutral', true);
  }, 260);
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, resettle));
}

// ======================= 11. A Common reward: heal one stone to full (you pick who) =======================
const HEAL180 = 'heal:full';
offerReward = (base => function () { // eslint-disable-line no-global-assign
  base.apply(this, arguments);
  if (state.testMode || !Array.isArray(state.reward) || !state.reward.length) return;
  if (!livingHeroes().some(h => !h.escort && h.hp < h.maxHp)) return;
  // v182d (user): a plain 1 in 3 roll, never forced (keeps the odds simple to reason about).
  if (Math.random() >= V180.healChance) return;
  const i = state.reward.findIndex(k => ITEMS[k] && ITEMS[k].rarity === 'Common');
  state.reward[i >= 0 ? i : state.reward.length - 1] = HEAL180;
  render();
})(offerReward);
itemCard = (base => function (key, action, id, disabled = false, foot = '') { // eslint-disable-line no-global-assign
  if (key !== HEAL180) return base.apply(this, arguments);
  return `<button class="reward rar v180-heal" style="--rar:${RARITY.Common.color}" data-action="${action}" data-id="${id}" ${disabled ? 'disabled' : ''}>
    <img class="rc-face" src="${art('art/icons/heart.png')}" alt="">
    <b>Field Dressing</b>
    <i class="rar-tag">Common</i>
    <span>Heal one stone to <b>full HP</b>. You pick who.</span>
    ${foot ? `<em class="price">${foot}</em>` : ''}
  </button>`;
})(itemCard);
takeReward = (base => function (key) { // eslint-disable-line no-global-assign
  if (key !== HEAL180) return base.apply(this, arguments);
  if (state.rewardTaken) return;
  state.rewardTaken = key; Sfx.pop && Sfx.pop(3);
  // v181 (user): always let the player pick, from every living stone (most hurt first), even when only one is hurt.
  const list = livingHeroes().filter(h => !h.escort).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
  const heal = h => {
    const got = h.maxHp - h.hp; h.hp = h.maxHp;
    log(got ? `Field Dressing: ${h.name} heals ${got}, back to full (${h.maxHp}).` : `Field Dressing: ${h.name} was already at full HP.`);
    Sfx.heal && Sfx.heal();
    if (INSTANT) return rewardDone();
    state.team = { tab: 'team', after: 'reward' }; state.teamPick = h.id; state.teamSel = null;
    render();
  };
  if (INSTANT || !list.length) return heal(list[0] || livingHeroes()[0]);
  v180Ask({ who: leadHero(), line: 'Field Dressing: who gets patched up to full HP?', place: 'After the fight', bg: 'art/places/tvhouse.jpg',
    opts: list.map(h => ({ label: `${h.name} · ${h.hp}/${h.maxHp} HP${h.hp >= h.maxHp ? ' (full)' : ''}`, id: h.id })) }, id => heal(hero(id) || list[0]));
})(takeReward);

// ======================= 12. Every render: the pill, the move marks =======================
render = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  try { v180Hud(); v180MoveMarks(); } catch (e) { console.warn('v180', e); }
  return r;
})(render);

// ======================= 13. Test Lab: the gimmick fights, 1:1 with the real ones =======================
if (typeof LAB_EVENTS !== 'undefined') {
  const enc = LAB_EVENTS.find(g => /Encounters/.test(g[0]));
  if (enc) {
    const crim = enc[1].find(x => x[0] === 'criminals'); if (crim) { crim[1] = 'Criminals: the heist'; crim[2] = 'They take your gold. Kill the Thief in 5 turns'; }
    const sn = enc[1].find(x => x[0] === 'snoopo'); if (sn) sn[2] = 'Keep the horse alive 4 turns: they quit';
    const lg = enc[1].find(x => x[0] === 'lukeGang'); if (lg) lg[2] = 'At half HP he offers a 1v1 duel';
    const z = enc[1].find(x => x[0] === 'zaza'); if (z) z[2] = 'One falls: the rest x2, the last one x4';
    const sp = enc[1].find(x => x[0] === 'spies'); if (sp) sp[2] = 'Gassed docks, Aegis, shields. Karibo down = they scatter';
    const sh = enc[1].find(x => x[0] === 'spiesHard'); if (sh) sh[2] = 'The bigger cell, same rules';
    if (!enc[1].some(x => x[0] === 'heistLate')) enc[1].splice(enc[1].indexOf(crim) + 1, 0, ['heistLate', 'Criminals: the heist (encounter 2)', 'One more crook: a ranger at the back', 'art/monsters/thief.jpg', ['enc', 'criminals']]);
  }
  const story = LAB_EVENTS.find(g => /Story/.test(g[0]));
  const s7 = story && story[1].find(x => x[0] === 's7'); if (s7) s7[2] = 'Aelita charms a stone every turn. Curse, electric, Doom';
  // the Lab starts wheel encounters at step 3 (encounter 2): the plain button plays the encounter-1 crew
  testEdit = (base => function (what, id) { // eslint-disable-line no-global-assign
    if (what === 'ev' && id === 'criminals') state.labHeistEarly = true;
    if (what === 'ev' && id === 'heistLate') state.labHeistEarly = false;
    return base.apply(this, arguments);
  })(testEdit);
  pickMonsters = (base => function () { // eslint-disable-line no-global-assign
    if (state.fightKind === 'heist' && state.sandbox && state.labHeistEarly != null) {
      const step = state.step; state.step = state.labHeistEarly ? 2 : 3;
      try { return base.apply(this, arguments); } finally { state.step = step; }
    }
    return base.apply(this, arguments);
  })(pickMonsters);
}
