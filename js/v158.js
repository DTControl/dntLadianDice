// v158 (user, Dec 11): Act 1 ends into the first "1.5 act": the Aquitar Invasion.
// Euler thanks you and says rest, a full-screen act wheel lands on the 1.5 act, its intro plays (Yota's fleet, Rika
// at her desk, the title card, Lucia's EMERGENCY call), then a 3-fight gauntlet on the beach with a total turn limit.
// No victory screen until the boss falls. Between fights the field is cleansed, everyone heals, and Coconia sends help
// (Lt. Golden Dig + Lt. Bruh, then Lt. Smacker, then Commander Rika Thatcher). After the boss: full heal, Euler,
// pick a hero of 3, a level-up point, 80 gold, and Doctor Apple Door on the way out. "That is 1.5."
// Also: Karibo's real art (she), and the new units (3 SGE lieutenants, Kitan, Katara, Karibo's 1.5 version).

// ---------- 1. Karibo: the user's art ----------
if (HEROES.karibo) {
  Object.assign(HEROES.karibo, { portrait: 'art/heroes/karibo/face.jpg', card: 'art/heroes/karibo/art.jpg', cards: { 1: 'art/heroes/karibo/art.jpg', 2: 'art/heroes/karibo/art.jpg', 3: 'art/heroes/karibo/art.jpg' } });
  HEROES.karibo.notes[1] = 'Aquitar spy. Ult: a targeted toxic dart (2 damage + Poison 2). Empower 2, Heal 2, a dodge.';
}
MONSTER_ART.karibo = 'art/heroes/karibo/face.jpg'; MONSTER_CARDS.karibo = 'art/heroes/karibo/art.jpg';

// ---------- 2. The SGE lieutenants (allies Coconia sends). The user writes u, l, t, m, b, r; dice are [u, l, m, r, t, b] ----------
const LT_158 = [
  ['ltsmacker', 'Lt. Smacker', 'SGE · Lieutenant', 6, ['Stun', 'Shield 2', 'Dodge', 'Blank', 'Damage 2', 'Antidote'], '#5a5a5a',
    'SGE lieutenant. Ult: Stun. Shield 2, a light melee 2, a self dodge, a cleanse.'],
  ['ltgoldendig', 'Lt. Golden Dig', 'SGE · Lieutenant', 4, ['Move 1', 'Damage 2 +ranged +fire', 'Dodge', 'Blank', 'Damage 1 +ranged +curse', 'Heal 1 +cleanse'], '#c8a040',
    'SGE lieutenant. Ult: Move 1. Ranged fire 2, ranged curse 1, a self dodge, heal + cleanse 1.'],
  ['ltbruh', 'Lt. Bruh', 'SGE · Lieutenant', 4, ['Heavy 2', 'Heal 2', 'Antidote', 'Blank', 'Antidote', 'Blank'], '#6a3a1a',
    'SGE lieutenant. Ult: Heavy 2. Heal 2 and two cleanses.'],
];
FACE_STYLES.sgelt = FACE_STYLES.sgelt || { border: '#e8e0c8', bg: '#14182a', ink: '#f2ecd8', thick: true };
for (const [key, name, role, hp, sides, color, notes] of LT_158) {
  HEROES[key] = { name, role, fullName: name, ultimate: sides[0], category: 'Special pawn', pool: 'Event', tag: tagOf(name), color,
    portrait: `art/heroes/${key}/face.jpg`, ...heroArt(key, { color, portrait: `art/heroes/${key}/face.jpg` }), dieStyle: 'sgelt', pics: null, group: 'SGE', notMember: true, start: false, items: [],
    levels: { 1: { hp, die: 'd6', mods: [], sides: sides.map(parseSide) }, 2: null, 3: null }, notes: { 1: notes } };
  HEROES[key].levels[1].sides[0].ult = true;
}

// ---------- 3. New foes: Kitan, Katara, Karibo (1.5) ----------
Object.assign(FOE_ACTIONS, {
  Whirl:   { attack: true, verb: 'Whirls at', reach: 'M', row: true, wind: true }, // a 3x1 row of melee wind (Kitan's ult)
  Cyclone: { attack: true, verb: 'Spins',     any: true, wind: true },              // targeted wind: anyone, no cover needed
});
Object.assign(FOE_SYM, { Whirl: 'wind', Cyclone: 'wind' });
if (typeof FOE_C_157 !== 'undefined') Object.assign(FOE_C_157, { Whirl: ['sword', 'wind'], Cyclone: ['orb', 'wind'] });
foeSideHelp = (base => function (sd) { // eslint-disable-line no-global-assign
  const v = sd && sd.value;
  if (sd && sd.action === 'Whirl') return `Ultimate. Melee wind on a 3x1 row: ${v} to each hero in it, and each is shoved one square.`;
  if (sd && sd.action === 'Cyclone') return `Targeted wind: ${v} to any hero, any row, and they are shoved one square.`;
  return base.apply(this, arguments);
})(foeSideHelp);
const FOES_158 = [
  // [name, type, row, HP, role, sides [u, l, m, r, t, b] (array order), notes, art key]
  ['Kitan', 'Boss', 'front', 10, 'Champion', ['Whirl 2', 'Cyclone 2', 'Heal 2 Self', 'Blank', 'Hammer 3', 'Heal 2 Self'],
    'Champion of Aquitar. Passive Challenge: whoever he hits must attack him on their next turn, or lose that turn.', 'kitan'],
  ['Katara', 'Boss', 'back', 8, 'Queen', ['Jinx 3', 'Jinx 2', 'Jinx 2 Heavy', 'Blank', 'Curse 2', 'Curse 2 Heavy'],
    'Queen of Tercia. Passive Lingering curse: Weaken on your heroes does not wear off at the end of the turn while she stands (since v177 Weaken always stays).', 'katara'],
  ['Karibo II', 'Elite', 'back', 5, 'Healer', ['Regenerate 4', 'Heal 4', 'Purify 2', 'Venom 1', 'Purify 2', 'Venom 1'],
    'Karibo, back with the invasion. Ult: Regen 4 on her whole side. Heal 4, two heal + cleanse 2, two ranged poison 1.', 'karibo'],
];
for (const [name, type, row, hp, role, dice, notes, k] of FOES_158) {
  if (!MONSTERS.some(m => m.name === name)) MONSTERS.push({ name, type, row, hpMin: hp, hpMax: hp, die: 'd6', act: '-', role, group: 'Aquitar', notes, mods: [] });
  MONSTER_DICE[name] = [...dice]; FOE_ULT_FIRST.add(name);
}
MONSTER_ART.kitan = 'art/monsters/kitan.jpg'; MONSTER_CARDS.kitan = 'art/monsters/full/kitan.jpg';
MONSTER_ART.katara = 'art/monsters/katara.jpg'; MONSTER_CARDS.katara = 'art/monsters/full/katara.jpg';
MONSTER_ART['karibo ii'] = 'art/heroes/karibo/face.jpg'; MONSTER_CARDS['karibo ii'] = 'art/heroes/karibo/art.jpg';
FACE_STYLES.kitan = { border: '#d0302a', bg: '#2a0a0a', ink: '#ffe0d0', thick: true };
FACE_STYLES.katara = { border: '#a070d0', bg: '#1c1030', ink: '#f0e0ff', thick: true };
foeStyle = (base => function (name) { return name === 'Kitan' ? 'kitan' : name === 'Katara' ? 'katara' : name === 'Karibo II' ? 'karibo' : base.apply(this, arguments); })(foeStyle); // eslint-disable-line no-global-assign
FOE_PASSIVE.Kitan = 'kitanTaunt'; FOE_PASSIVE.Katara = 'curseHold';
if (typeof FOE_PASSIVE_TEXT !== 'undefined') Object.assign(FOE_PASSIVE_TEXT, {
  kitanTaunt: ['Challenge', 'Whoever he hits must attack him on their next turn, or lose that turn.'],
  curseHold: ['Lingering curse', 'Weaken on your heroes does not wear off at the end of the turn while she stands.'],
});
makeMonster = (base => function (m, i, hp, rank) { // eslint-disable-line no-global-assign
  const a = [...arguments];
  if (state.fightKind === 'inv15' && m) a[3] = /^Aquitar/.test(m.name) ? (inv15().stage >= 3 ? 3 : 2) : 1;
  const u = base.apply(this, a);
  if (m && m.name === 'Karibo II') u.name = 'Karibo';
  return u;
})(makeMonster);

// Kitan's Challenge: a hero he hits must attack him next turn (single-target attacks can only pick him), or lose the turn.
const kitanOf = h => { const m = h && h.kitanT && h.kitanT.turn === kitanTurn() ? state.monsters.find(x => x.id === h.kitanT.id && x.hp > 0) : null; return m || null; };
const kitanTurn = () => (state.inv15 ? state.inv15.turns : 0) * 1000 + (state.turn || 0);
foeAfterHit = (base => function (m, t) { // eslint-disable-line no-global-assign
  base.apply(this, arguments);
  if (m && passiveOf(m) === 'kitanTaunt' && t && t.hero && !t.dead && t.hp > 0) {
    t.kitanT = { id: m.id, turn: kitanTurn() + 1 };
    log(`${t.name} is challenged by ${m.name}: attack him next turn, or lose the turn.`);
  }
})(foeAfterHit);
heroTargets = (base => function (h) { // eslint-disable-line no-global-assign
  const pool = base.apply(this, arguments), k = kitanOf(h);
  return k ? pool.filter(m => m === k) : pool;
})(heroTargets);
usable = (base => function (h) { // eslint-disable-line no-global-assign
  if (!base.apply(this, arguments)) return false;
  const k = kitanOf(h); if (!k) return true;
  if (!heroAttack(h.roll)) return false;                                        // not an attack: the turn is lost
  const t = sideTags(h.roll);
  if (t.includes('all') || t.includes('area') || h.roll.area) return true;        // a wide attack can still catch him
  return heroTargets(h).length > 0;                                             // can't reach him: the turn is lost
})(usable);
// Katara's Lingering curse: your heroes keep their curse (Weaken) stacks at the end of the turn while she stands.
statusTurnEnd = (base => function (who) { // eslint-disable-line no-global-assign
  const hold = who === 'heroes' && livingMonsters().some(m => passiveOf(m) === 'curseHold');
  const keep = hold ? state.heroes.map(h => h.weaken || 0) : null;
  base.apply(this, arguments);
  if (keep) state.heroes.forEach((h, i) => { if (keep[i]) h.weaken = keep[i]; });
})(statusTurnEnd);

// ---------- 4. The 1.5 acts and the act wheel ----------
// Only the Aquitar Invasion exists. The other tiles are locked 1.5 acts still to come (shown as ? on the reel).
const ACT15 = [
  { id: 'inv15', name: 'Aquitar Invasion', sub: 'Act 1.5', pic: 'art/monsters/yota_nua.jpg', card: 'art/monsters/full/yota_nua.jpg' },
  { id: 'lock1', name: '???', pic: null }, { id: 'lock2', name: '???', pic: null }, { id: 'lock3', name: '???', pic: null },
];
const INV15 = { turns: 24, heal: [0, 2, 3] }; // Claude's pick for the total turn limit (the user gave none)
const inv15 = () => state.inv15 || {};
function actWheel15(then) {
  if (INSTANT) return then('inv15');
  document.querySelectorAll('.ex-wheel').forEach(e => e.remove());
  const el = document.createElement('div'); el.className = 'ex-wheel is-act15';
  const reps = 8, strip = []; for (let r = 0; r < reps; r++) for (const a of ACT15) strip.push(a);
  const land = (reps - 2) * ACT15.length;
  el.innerHTML = `<div class="ex-in">
    <h2 class="ex-title"><small>Act 1 complete · what comes next</small>The 1.5 Acts</h2>
    <div class="ex-reel is-big"><i class="ex-mark"></i><div class="ex-strip">${strip.map((a, i) => `<figure class="ex-tile${a.pic ? '' : ' is-lock'}" data-i="${i}">${a.pic ? `<img src="${art(a.pic)}" alt="">` : '<b>?</b>'}</figure>`).join('')}</div></div>
    <p class="ex-got"></p>
    <div class="a15-card"><img src="${art(ACT15[0].card)}" alt=""><div><small>${ACT15[0].sub}</small><b>${ACT15[0].name}</b><span>A gauntlet on the beach. Three fights, one turn limit.</span></div></div>
  </div>`;
  document.body.appendChild(el);
  const TILE = 112, GAP = 12, reel = el.querySelector('.ex-reel'), sEl = el.querySelector('.ex-strip');
  const step = TILE + GAP, off = () => reel.clientWidth / 2 - TILE / 2, to = off() - land * step, from = off();
  let done = false;
  const finish = () => {
    if (done) return; done = true; anim.cancel(); sEl.style.transform = `translate3d(${to}px,0,0)`;
    const t = sEl.querySelector(`[data-i="${land}"]`); t && t.classList.add('is-win');
    el.querySelector('.ex-got').textContent = `Act 1.5 · ${ACT15[0].name}`;
    el.classList.add('is-landed'); Sfx.reveal ? Sfx.reveal(true) : Sfx.select && Sfx.select();
    setTimeout(() => el.classList.add('is-card'), 1000);
    setTimeout(() => { el.classList.add('is-out'); then('inv15'); setTimeout(() => el.remove(), 700); }, 3600);
  };
  const anim = sEl.animate([{ transform: `translate3d(${from}px,0,0)` }, { transform: `translate3d(${to}px,0,0)` }], { duration: 3600, delay: 700, easing: 'cubic-bezier(.12,.62,.18,1)', fill: 'both' });
  anim.finished.then(finish, () => {});
  el.addEventListener('click', () => { if (!done) finish(); });
  Sfx.whoosh && Sfx.whoosh();
}
// Euler's Act 1 end: thank you, rest. Then the wheel instead of the run's end.
if (ACT_SCENES[1] && ACT_SCENES[1].scenes.actEnd) ACT_SCENES[1].scenes.actEnd.beats = [
  { mood: 'smile', text: 'Thank you, heroes. Truly. LadTown owes you, and so do I.', hold: 1800 },
  { mood: 'calm', text: 'Now rest. You have earned it.', wait: 'button', button: 'Rest' },
];
actOver = (base => function () { // eslint-disable-line no-global-assign
  if (state.act === 1 && !state.testMode && !state.inv15Done && !state.inv15) return actWheel15(() => startInv15());
  return base.apply(this, arguments);
})(actOver);

// ---------- 5. The intro: Yota's fleet, Rika at her desk, the title card, then Lucia's call ----------
function inv15Intro(then) {
  if (INSTANT || reduced()) return then();
  const el = document.createElement('div'); el.className = 'i15';
  const ships = Array.from({ length: 26 }, (_, i) => { const r = (i * 7919) % 97 / 97, row = i % 3; return `<i class="i15-ship" style="--x:${(i * 37) % 100}%;--y:${row};--s:${.5 + row * .25 + r * .2};--d:${(r * 3).toFixed(2)}s"></i>`; }).join('');
  el.innerHTML = `<div class="i15-sea"><div class="i15-fleet">${ships}</div><div class="i15-yota"><img src="${art('art/monsters/full/yota_nua.jpg')}" alt=""></div></div>
    <div class="i15-desk"><img class="i15-rika" src="${art('art/heroes/rikathatcher/art.jpg')}" alt=""><i class="i15-papers"></i>
      <img class="i15-girl" src="${art('art/sge/blue_08.png')}" alt=""><p class="i15-whisper">Commander... ships. Hundreds of them.</p><b class="i15-gasp">!</b></div>
    <div class="i15-cap"></div>
    <button class="sn-skip i15-skip">Skip ▸▸</button>`;
  document.body.appendChild(el);
  const cap = t => { const c = el.querySelector('.i15-cap'); c.textContent = t; c.classList.remove('is-on'); void c.offsetWidth; c.classList.add('is-on'); };
  const T = [], at = (ms, f) => T.push(setTimeout(f, ms));
  let over = false;
  const end = () => { if (over) return; over = true; T.forEach(clearTimeout); el.classList.add('is-out'); setTimeout(() => { el.remove(); then(); }, 600); };
  el.querySelector('.i15-skip').addEventListener('click', e => { e.stopPropagation(); end(); });
  el.classList.add('s-yota'); cap('Off the coast of LadTown'); Sfx.rumble && Sfx.rumble();
  at(2600, () => { el.classList.add('s-fleet'); cap('The Aquitar fleet'); Sfx.whoosh && Sfx.whoosh(); });
  at(5600, () => { el.classList.add('s-desk'); cap('SGE Palace · Commander Rika Thatcher'); });
  at(7400, () => { el.classList.add('s-whisper'); Sfx.typeBlip && Sfx.typeBlip(); });
  at(9400, () => { el.classList.add('s-gasp'); Sfx.shock && Sfx.shock(); });
  at(11600, end); // v159: the title is on the poster roll now, so the intro ends on her gasp
}
TYPHON.inv15 = TYPHON.aquitar;
TYPHON.place.inv15 = ['SGE Palace', 'Act 1.5 · Aquitar Invasion'];
tyLeave = (base => function () { // eslint-disable-line no-global-assign
  const s = state.tycine;
  if (!s || s.stage !== 'inv15') return base.apply(this, arguments);
  if (s.leaving) return;
  s.leaving = true;
  const el = $('snoopo'); el.classList.add('is-black');
  setTimeout(() => {
    state.tycine = null; el.className = 'snoopo'; el.innerHTML = ''; delete el.dataset.who; document.body.classList.remove('snoopo-on');
    inv15Fight(1);
  }, INSTANT ? 0 : 900);
})(tyLeave);
function startInv15() {
  buryDead();
  state.inv15 = { stage: 1, turns: 0, offered: [] };
  state.screen = 'map'; state.phase = 'map'; state.monsters = []; render();
  log('Act 1.5: the Aquitar Invasion.');
  inv15Intro(() => openTyphon('inv15'));
}

// ---------- 6. The gauntlet ----------
// Fight 1: Kitan + 2 warriors in front, an archer behind him. Fight 2: 3 warriors in front, Katara between 2 archers.
// Fight 3: 2 warriors + Kitan in front; Katara, Lala, Karibo behind; Yota at the very back. Kitan and Katara at 3 HP.
const inv15Karibo = () => { const e = state.enc || { done: [] }; return !e.done.includes('spies') && !e.done.includes('spiesHard') && !ownedKeys().has('karibo'); };
const inv15Lala = () => !ownedKeys().has('lalalangie') && !(state.v145 && state.v145.lalaDead);
function inv15Lineup(stage) {
  const W = 'Aquitar Warrior', A = 'Aquitar Archer';
  if (stage === 1) return [[W, 'front', 0, 0], ['Kitan', 'front', 0, 1], [W, 'front', 0, 2], [A, 'back', 0, 1]];
  if (stage === 2) return [[W, 'front', 0, 0], [W, 'front', 0, 1], [W, 'front', 0, 2], [A, 'back', 0, 0], ['Katara', 'back', 0, 1], [A, 'back', 0, 2]];
  return [[W, 'front', 0, 0], ['Kitan', 'front', 0, 1, 3], [W, 'front', 0, 2], ['Katara', 'back', 0, 0, 3],
    ...(inv15Lala() ? [['Lala Langie', 'back', 0, 1]] : []), ...(inv15Karibo() ? [['Karibo II', 'back', 0, 2]] : []), ['Yota Nua', 'back', 1, 1]];
}
// Build a stage's monsters (more than 6 is fine here), in their squares.
function inv15Monsters(stage) {
  const out = [];
  inv15Lineup(stage).forEach(([name, row, sub, col, hp], i) => {
    const def = MONSTERS.find(m => m.name === name); if (!def) return;
    const u = makeMonster(def, i, null, 1);
    u.row = row; u.sub = sub; u.col = col;
    if (hp) u.hp = Math.min(u.maxHp, hp);
    state.monsters = [...(state.monsters || []), u]; out.push(u); // one by one, so the warriors' masks don't repeat
  });
  return out;
}
pickMonsters = (base => function () { // eslint-disable-line no-global-assign
  if (state.fightKind === 'inv15') return [];
  return base.apply(this, arguments);
})(pickMonsters);
zazaColumn = (base => function () { // eslint-disable-line no-global-assign
  if (state.fightKind === 'inv15') { state.monsters = []; inv15Monsters(inv15().stage || 1); return; }
  return base.apply(this, arguments);
})(zazaColumn);
fightBoard = (base => function () { return state.fightKind === 'inv15' ? 'beach' : base.apply(this, arguments); })(fightBoard); // eslint-disable-line no-global-assign
function inv15Fight(stage) {
  state.inv15.stage = stage;
  startBattle('inv15');
  if (!INSTANT) setTimeout(() => inv15Help(stage), 900); else inv15Help(stage);
}
// The total turn count. Past the limit the fleet lands in force: the run is lost.
startTurn = (base => function () { // eslint-disable-line no-global-assign
  if (state.fightKind === 'inv15' && state.inv15 && state.screen === 'battle') {
    state.inv15.turns++;
    if (state.inv15.turns > INV15.turns) {
      log(`Out of turns: ${INV15.turns} turns are up and the Aquitar fleet lands in force.`);
      state.inv15.outOfTurns = true;
      return lose();
    }
  }
  return base.apply(this, arguments);
})(startTurn);
surrenderCheck = (base => function () { return state.fightKind === 'inv15' && inv15().stage < 3 ? false : base.apply(this, arguments); })(surrenderCheck); // eslint-disable-line no-global-assign
// A wave is down: no victory screen, the next board slides in.
afterUse = (base => function () { // eslint-disable-line no-global-assign
  const g = state.inv15;
  if (state.fightKind === 'inv15' && g && g.stage < 3 && state.screen === 'battle' && !livingMonsters().length && !(state.awayFoes || []).length && !wiped() && state.phase !== 'lost' && !g.moving) {
    try { sweepCommanders(); v141Used(); v141After(); } catch (e) { /* those only add effects */ }
    if (!livingMonsters().length) return inv15Next();
  }
  return base.apply(this, arguments);
})(afterUse);
function inv15Next() {
  const g = state.inv15; g.moving = true;
  state.selected = null; state.phase = 'wave'; state.anim = true;
  const nextStage = g.stage + 1, heal = INV15.heal[g.stage] || 2;
  log(`Wave ${g.stage} is down. The field is cleansed and everyone heals ${heal}.`);
  const swap = () => {
    noteFallenFoes(); buryDead();
    state.zones = {}; state.pzones = {}; state.charmSpots = {}; state.hits = {}; state.heals = {};
    for (const h of state.heroes) {
      h.roll = null; h.shield = 0; h.used = false; h.burn = 0; h.weaken = 0; h.dampen = 0; h.tox = 0; h.stun = 0; h.stunned = false; h.silence = 0; h.kitanT = null;
      const got = Math.min(heal, h.maxHp - h.hp); h.hp += got; if (got) state.heals[h.id] = got;
    }
    g.stage = nextStage; state.monsters = []; inv15Monsters(nextStage);
    state.turn = 1; g.moving = false; state.anim = false; Tray.clear();
    render();
    if (!INSTANT) for (const m of state.monsters) { const el = document.querySelector(`.monster[data-id="${m.id}"]`); el && el.animate([{ transform: 'translateY(-160px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 650, delay: 60 * (m.col || 0), easing: 'cubic-bezier(.2,.9,.3,1.1)', fill: 'backwards' }); }
    if (!INSTANT && typeof cam149 === 'function') cam149('neutral');
    startTurn(); render();
    if (!INSTANT) setTimeout(() => inv15Help(nextStage), 900); else inv15Help(nextStage);
  };
  if (INSTANT) return swap();
  render();
  // the camera goes up to the waiting boards; the first one slides down onto the field
  const q = $('i15Queue'), b = q && q.querySelector('.i15-q[data-stage="' + nextStage + '"]'), mo = $('monsters');
  if (!q || !b || !mo) return setTimeout(swap, 400);
  window.scrollTo({ top: Math.max(0, docTop(q) - 8), behavior: 'smooth' });
  setTimeout(() => {
    const a = b.getBoundingClientRect(), z = mo.getBoundingClientRect();
    b.style.zIndex = 30;
    b.animate([{ transform: 'none' }, { transform: `translate(${z.left - a.left}px, ${z.top - a.top}px) scale(${z.width / a.width}, ${z.height / a.height})` }], { duration: 1000, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
    Sfx.whoosh && Sfx.whoosh();
    setTimeout(swap, 1050);
  }, 800);
}
// The boards still to come, above the fight (scroll up to see them).
function inv15QueueHtml() {
  const g = inv15(), out = [];
  for (let s = (g.stage || 1) + 1; s <= 3; s++) {
    const cells = {};
    for (const [name, row, sub, col] of inv15Lineup(s)) cells[`${row === 'back' ? 1 + sub : 0}:${col}`] = name;
    const rows = s === 3 ? [2, 1, 0] : [1, 0];
    const pic = n => MONSTER_ART[(n === 'Karibo II' ? 'karibo ii' : n).toLowerCase()] || (n === 'Aquitar Warrior' ? 'art/monsters/aquitar_warrior_1.jpg' : null);
    const nameOf = n => n === 'Karibo II' ? 'Karibo' : n.replace('Aquitar ', '');
    out.push(`<div class="i15-q" data-stage="${s}"><h4>Wave ${s} <small>${s === 2 ? 'Katara, Queen of Tercia' : 'Yota Nua and Lala Langie'}</small></h4>
      <div class="i15-qgrid">${rows.map(r => [0, 1, 2].map(c => { const n = cells[`${r}:${c}`]; return `<span class="i15-qc${n ? '' : ' is-empty'}">${n ? `${pic(n) ? `<img src="${art(pic(n))}" alt="">` : ''}<b>${nameOf(n)}</b>` : ''}</span>`; }).join('')).join('')}</div></div>`);
  }
  return out.reverse().join('');
}
function inv15Hud() {
  const on = state.fightKind === 'inv15' && state.screen === 'battle' && state.inv15 && !['won', 'lost', 'reward', 'choose'].includes(state.phase);
  let hud = $('i15Hud');
  if (!on) { if (hud) hud.remove(); const q = $('i15Queue'); if (q) q.remove(); document.body.classList.remove('i15-q'); return; }
  if (!hud) { hud = document.createElement('div'); hud.id = 'i15Hud'; hud.className = 'i15-hud'; document.body.appendChild(hud); }
  const g = state.inv15, left = INV15.turns - g.turns;
  const html = `<b>Act 1.5</b> Wave ${g.stage}/3 · Turn <em>${Math.max(1, g.turns)}</em>/${INV15.turns}`;
  if (hud._h !== html) { hud._h = html; hud.innerHTML = html; }
  hud.classList.toggle('is-low', left <= 3);
  const field = document.querySelector('.board > .field');
  if (field && !(state.inv15.stage >= 3)) {
    let q = $('i15Queue');
    if (!q || q.parentNode !== field) { q && q.remove(); q = document.createElement('div'); q.id = 'i15Queue'; q.className = 'i15-queue'; field.insertBefore(q, field.firstChild); }
    const key = `${state.inv15.stage}|${inv15Lala()}|${inv15Karibo()}`; if (q._k !== key) { q._k = key; q.innerHTML = inv15QueueHtml(); }
    document.body.classList.add('i15-q');
  } else { const q = $('i15Queue'); if (q) q.remove(); document.body.classList.remove('i15-q'); }
}
fightScroll = (base => function () { const r = base.apply(this, arguments); try { inv15Hud(); } catch (e) { console.warn(e); } return r; })(fightScroll); // eslint-disable-line no-global-assign

// ---------- 7. Coconia sends help: the platform on the left, the newcomers slide off it onto the board ----------
const INV15_HELP = {
  1: { text: 'Don\'t worry, heroes, we will guide you! Join up with Golden Dig and Bruh.', who: ['ltgoldendig', 'ltbruh'] },
  2: { text: 'Heroes, meet with Lt. Smacker.', who: ['ltsmacker'] },
  3: { text: 'Heroes, meet with Commander Thatcher. Stop them, good luck!', who: ['rikathatcher'] },
};
// Coconia waits until their dice have landed and the camera is back, so the newcomer's seat lands in our box.
function inv15Help(stage, tries = 0) {
  const g = state.inv15, h = INV15_HELP[stage]; if (!g || !h || state.fightKind !== 'inv15' || state.screen !== 'battle') return;
  const busy = state.rolling || state.anim || state.phase !== 'intent' || (typeof fs149 !== 'undefined' && fs149.intro);
  if (!INSTANT && busy && tries < 40) return void setTimeout(() => inv15Help(stage, tries + 1), 300);
  const owned = ownedKeys();
  g.queue = h.who.filter(k => !owned.has(k) && !g.offered.includes(k));
  g.offered.push(...g.queue);
  if (!INSTANT) coconiaSay(h.text);
  inv15PlaceNext();
}
function inv15PlaceNext() {
  const g = state.inv15; if (!g) return;
  const k = (g.queue || []).shift();
  if (!k) { coconiaBye(); return render(); }
  const m = makeMember(k, 1, 'front');
  if (!seat(m, newcomerRow(HEROES[k].role && /Lieutenant|Ranger|Caster|Cleric/.test(HEROES[k].role)))) { log(`No room on the board for ${m.name}.`); return inv15PlaceNext(); }
  state.heroes.push(m);
  log(`${m.name} joins the fight.`);
  if (INSTANT) return inv15PlaceNext();
  state.placing = m.id; state.warn = null; render();
  const el = document.querySelector('.place-seat') || document.querySelector(`[data-unit="${m.id}"]`);
  if (el && !(state.inv15 && state.inv15.say)) el.animate([{ transform: 'translateX(-60%) rotate(-6deg)', opacity: 0 }, { transform: 'translateX(8px) rotate(1deg)', opacity: 1, offset: .8 }, { transform: 'none', opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.2,.9,.3,1.1)' }); // stays inside the phone column on a PC
  Sfx.knock && Sfx.knock(1);
}
const placeHook158 = base => function () {
  const was = state.placing, r = base.apply(this, arguments);
  if (was && !state.placing && state.fightKind === 'inv15' && state.inv15) setTimeout(inv15PlaceNext, 120);
  return r;
};
placeKeep = placeHook158(placeKeep); placeHere = placeHook158(placeHere); placeTrash = placeHook158(placeTrash); // eslint-disable-line no-global-assign
function coconiaSay(text) {
  let el = $('i15Coco');
  if (!el) { el = document.createElement('div'); el.id = 'i15Coco'; el.className = 'i15-coco'; document.body.appendChild(el); }
  el.innerHTML = `<div class="i15-plat"><img src="${art('art/heroes/coconia/art.jpg')}" alt=""><i class="i15-ledge"></i></div><p><b>Coconia</b>${text}</p>`;
  el.classList.remove('is-out'); void el.offsetWidth; el.classList.add('is-on');
  Sfx.typeBlip && Sfx.typeBlip();
  clearTimeout(el._t); el._t = setTimeout(() => { if (!state.placing) coconiaBye(); }, 6000);
}
function coconiaBye() { const el = $('i15Coco'); if (!el) return; el.classList.add('is-out'); setTimeout(() => el.classList.contains('is-out') && el.remove(), 600); }

// ---------- 8. The boss falls: full heal, Euler, a hero of 3, a level-up point, 80 gold, Apple Door ----------
winHasPick = (base => function () { return state.fightKind === 'inv15' ? false : base.apply(this, arguments); })(winHasPick); // eslint-disable-line no-global-assign
fightGoldBase = (base => function () { return state.fightKind === 'inv15' ? 80 : base.apply(this, arguments); })(fightGoldBase); // eslint-disable-line no-global-assign
ACT_SCENES[1].scenes.inv15End = {
  kicker: 'Euler Hub', title: 'Act 1.5 Complete', then: 'inv15Over',
  beats: [
    { mood: 'smile', text: 'You held the beach! The Aquitar are running back to their ships.', hold: 1900 },
    { mood: 'smile', text: 'Someone else wants to join you after that. Pick one.', show: 'heroes', wait: 'pick', button: 'This one' },
    { mood: 'smile', text: 'Welcome aboard.', wait: 'place' },
    { mood: 'calm', text: 'Here is your pay, and something to grow stronger with. Go and rest.', wait: 'button', button: 'Leave' },
  ],
};
afterWin = (base => function () { // eslint-disable-line no-global-assign
  if (state.fightKind !== 'inv15' || state.testMode) return base.apply(this, arguments);
  noteFallenFoes(); buryDead();
  for (const h of state.heroes) { h.hp = h.maxHp; h.burn = 0; h.weaken = 0; h.dampen = 0; h.tox = 0; }
  log('The invasion is broken. Everyone heals to full.');
  state.fightKind = null; state.inv15.won = true;
  toMap();
  return openScene('inv15End');
})(afterWin);
sceneThen = (base => function (then) { // eslint-disable-line no-global-assign
  if (then === 'inv15Over') return inv15Over();
  return base.apply(this, arguments);
})(sceneThen);
function inv15Over() {
  state.lvPoints = (state.lvPoints || 0) + 1;
  log('+1 level-up point.');
  state.screen = 'map'; state.phase = 'map'; render();
  levelPick(() => {
    const sr = drawGear(1, i => i.rarity === 'Super Rare')[0];
    const items = [...(ownedKeys().has('appledoor') ? [] : [{ kind: 'hero', key: 'appledoor', price: 120 }]), { kind: 'revive', key: 'revive', price: 80 }, ...(sr ? [{ kind: 'gear', key: sr, price: 100 }] : [])];
    const end = j => {
      for (const k of (j && j.joined) || []) { const m = makeMember(k, 1, 'front'); if (seat(m, 'back')) state.heroes.push(m); }
      for (const h of (j && j.revived) || []) { if (seat(h, 'front')) state.heroes.push(h); }
      state.inv15Done = true; state.inv15 = null;
      log('That is Act 1.5.');
      return actOver();
    };
    openJacha({ cfg: { ...APPLE, hello: 'Psst. Heroes. Leaving so soon? You look like you need... help.', onLeave: end }, items });
  });
}
// The level-up point: pick who grows a level (their next level's die and HP). With nobody to raise, it's kept.
const canLevel = h => h && !h.dead && HEROES[h.hero] && h.level < 3 && HEROES[h.hero].levels[h.level + 1];
function levelUp158(h) {
  const n = makeMember(h.hero, h.level + 1, h.row, h.items || [], h.pos);
  Object.assign(h, { level: n.level, sides: n.sides, maxHp: n.maxHp + (h.gearHp || 0), mods: n.mods, die: n.die });
  h.hp = h.maxHp;
  state.lvPoints = Math.max(0, (state.lvPoints || 0) - 1);
  log(`${h.name} reaches level ${h.level}!`);
}
function levelPick(then) {
  const list = state.heroes.filter(canLevel);
  if (!list.length || INSTANT) { if (list.length && INSTANT) levelUp158(list[0]); return then(); }
  const el = document.createElement('div'); el.className = 'lv-pick';
  el.innerHTML = `<div class="lv-in"><h2><small>Level-up point</small>Who grows stronger?</h2>
    <div class="lv-list">${list.map(h => { const d = HEROES[h.hero], nx = d.levels[h.level + 1]; return `<button class="lv-hero" data-id="${h.id}">
      <img src="${art(Array.isArray(h.portrait) ? h.portrait[0] : (h.portrait || d.portrait))}" alt=""><b>${h.name}</b><span>Level ${h.level} → ${h.level + 1}</span>
      <span class="lv-dice">${nx.sides.map(sd => faceHtml(sd, 'mini', '', d.dieStyle)).join('')}</span><em>${nx.hp} HP</em></button>`; }).join('')}</div>
    <button class="btn lv-keep">Keep the point for later</button></div>`;
  document.body.appendChild(el);
  const close = () => { el.classList.add('is-out'); setTimeout(() => el.remove(), 400); then(); };
  el.addEventListener('click', e => {
    const b = e.target.closest('.lv-hero'); if (b) { const h = state.heroes.find(x => x.id === b.dataset.id); if (h) levelUp158(h); Sfx.reveal && Sfx.reveal(true); render(); return close(); }
    if (e.target.closest('.lv-keep')) close();
  });
}
// Losing inside the invasion ends the run like any loss; the reason shows on the log. A new run clears it.
newRun = (base => function () { state.inv15 = null; state.inv15Done = false; return base.apply(this, arguments); })(newRun); // eslint-disable-line no-global-assign
saveRun = (base => function () { if (state.inv15) return; return base.apply(this, arguments); })(saveRun); // eslint-disable-line no-global-assign

// ---------- 9. Test Lab: the act wheel, the whole 1.5 act, or one wave ----------
if (typeof LAB_EVENTS !== 'undefined') {
  LAB_EVENTS.push(['Act 1.5', [
    ['wheel15', 'Act 1 end + act wheel', 'Euler thanks you, the wheel lands on 1.5', 'art/cards/euler_smile.jpg', ['i15', 'end']],
    ['inv15', 'Aquitar Invasion (whole)', 'Intro, Lucia, then the 3 waves', 'art/monsters/yota_nua.jpg', ['i15', 'all']],
    ['inv15w1', 'Invasion wave 1', 'Kitan + 3 Aquitar', 'art/monsters/kitan.jpg', ['i15', 1]],
    ['inv15w2', 'Invasion wave 2', 'Katara + 5 Aquitar', 'art/monsters/katara.jpg', ['i15', 2]],
    ['inv15w3', 'Invasion wave 3 (boss)', 'Yota, Lala, Kitan, Katara (+ Karibo)', 'art/monsters/yota_nua.jpg', ['i15', 3]],
    ['inv15end', 'After the boss', 'Euler, hero pick, level point, Apple Door', 'art/heroes/appledoor/face.jpg', ['i15', 'over']],
  ]]);
  labRun = (base => function (id) { // eslint-disable-line no-global-assign
    const ev = labFind(id); if (!ev || ev[4][0] !== 'i15') return base.apply(this, arguments);
    const how = ev[4], se = storyEnter;
    ev[4] = ['step', 8]; storyEnter = () => {}; // eslint-disable-line no-global-assign
    try { base.call(this, id); } finally { storyEnter = se; ev[4] = how; } // eslint-disable-line no-global-assign
    state.inv15 = null; state.inv15Done = false;
    const k = how[1];
    if (k === 'end') { state.fightKind = null; state.actEndShown = 1; toMap(); return openScene('actEnd'); }
    if (k === 'all') return startInv15();
    if (k === 'over') { state.inv15 = { stage: 3, turns: 12, offered: [] }; state.fightKind = 'inv15'; return afterWin(); }
    state.inv15 = { stage: k, turns: (k - 1) * 6, offered: [] };
    return inv15Fight(k);
  })(labRun);
}
