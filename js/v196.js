// v196 (user, Dec 18): Act 2 "The Red Queen" gets its own route and events (Actia Island), replacing the 7 borrowed fights.
// The user's list: Redian tournament, Stromboli's test, Poison and plants fight, Kids defense, Protagonia army (1-2
// variants), Hamburger squad, Blizhard item, mid boss Talim / Red Devils, Yelodia fight, Blizhard item, Pasta's test,
// Bludia situation, Hunter Perri's shop, semi-final boss Captain Alex + beefy guy, final boss GEWA.
//
// Route (Claude's reading of the list's order; the user can reorder):
//   0 beach fight (v188/v189) > Blizhard hub (her pawn + the war clock)
//   1 Actia encounter (wheel, early pool) · 2 Actia encounter (early pool) · 3 Blizhard item
//   4 mid boss: Talim or the Red Devils (one of the two per run) · 5 encounter (late pool) · 6 encounter (late pool)
//   7 Blizhard item · 8 semi-final: Captain Alex + the beefy guy · 9 final boss: GEWA (the deadline battle)
// The war timer still counts 7 battles: beach, 1, 2, mid boss, 5, 6, semi-final. The Blizhard stops and GEWA don't count.
//
// Only the Redian tournament has a spec so far (2 back-to-back 1v1 Arena matches in Redia, Joseph announcing, match 1
// = Trob). Every other event is a SLOT: it has its name, icon and wheel spot, then plays a placeholder fight with
// borrowed Act 1 enemies until the user sends its spec. Perri's shop opens the normal shop.

// ---------- the route ----------
const A2_ROUTE = ['Fight', 'Event', 'Event', 'Blizhard', 'Mid boss', 'Event', 'Event', 'Blizhard', 'Semi-final', 'Boss'];
// The timer's 7 counted slots, by route step (null = not counted). Ids keep v189's names so the ledger stays stable.
A2_CFG.ids = ['a2-beach', 'a2-e2', 'a2-e3', null, 'a2-e4', 'a2-e5', 'a2-e6', null, 'a2-e7', null];
A2_CFG.slots = 7;
NODE_LOOK['Blizhard'] = { icon: 'question', name: 'Blizhard', cls: 'event' };
NODE_LOOK['Semi-final'] = { icon: 'skull', name: 'Semi-final', cls: 'mid' };
buildRoute = (base => function () { // eslint-disable-line no-global-assign
  if (state.act === 2) { state.pool = []; return [...A2_ROUTE]; }
  return base.apply(this, arguments);
})(buildRoute);

// ---------- the events ----------
// pool: 'early' (steps 1-2) or 'late' (steps 5-6). spec: false = a slot waiting for the user's design.
const A2_EVENTS = {
  redian:     { name: 'Redian Tournament', sub: 'Redia · 2 Arena 1v1s', pool: 'early', icon: 'art/icons/double_sword.png', spec: true },
  stromboli:  { name: "Stromboli's Test", sub: 'Actia Island', pool: 'early', icon: 'art/icons/arcane_star.png' },
  plants:     { name: 'Poison and Plants', sub: 'Actia jungle', pool: 'early', icon: 'art/icons/autumn_leaf.png' },
  kids:       { name: 'Kids Defense', sub: 'Actia Island', pool: 'early', icon: 'art/icons/steel_shield.png' },
  protagonia: { name: 'Protagonia Army', sub: 'Actia Island', pool: 'early', icon: 'art/icons/broken_shield.png' },
  hamburger:  { name: 'Hamburger Squad', sub: 'Actia Island', pool: 'early', icon: 'art/icons/critical_strike.png' },
  yelodia:    { name: 'Yelodia Fight', sub: 'Yelodia', pool: 'late', icon: 'art/icons/slash.png' },
  pasta:      { name: "Pasta's Test", sub: 'Actia Island', pool: 'late', icon: 'art/icons/gold_star.png' },
  bludia:     { name: 'Bludia Situation', sub: 'Bludia', pool: 'late', icon: 'art/icons/burn.png' },
  perri:      { name: "Hunter Perri's Shop", sub: 'Actia Island', pool: 'late', icon: 'art/icons/bow.png', shop: true },
};
const A2_BOSSES = {
  talim:     { name: 'Talim', sub: 'Mid boss' },
  reddevils: { name: 'The Red Devils', sub: 'Mid boss' },
  alex:      { name: 'Captain Alex', sub: 'Semi-final · with the beefy guy' },
  gewa:      { name: 'GEWA', sub: 'Final boss' },
};
for (const [k, e] of Object.entries(A2_EVENTS)) {
  ENC_ICONS['a2:' + k] = { pic: e.icon, name: e.name, px: true };
  ENC_NAMES['a2:' + k] = e.name;
}
PLACES.actia = { name: 'Actia Island', sub: 'The Locked Archipelago', pic: 'art/places/actia_jungle.jpg' };
PLACES.redia = { name: 'Redian Tournament', sub: 'Redia', pic: 'art/places/arena.jpg' };

// What this run met: saved with the war timer (state.a2 rides in the save since v189).
function a2Enc() {
  const g = state.a2 || (state.a2 = a2New());
  if (!g.enc) g.enc = { done: [], mid: Math.random() < 0.5 ? 'talim' : 'reddevils' };
  return g.enc;
}
function a2Pool(which) { const e = a2Enc(); return Object.keys(A2_EVENTS).filter(k => A2_EVENTS[k].pool === which && !e.done.includes(k)); }
let a2Force = null; // Test Lab: play this event instead of rolling one

// Every Act 2 stop goes through here.
function a2Enter(i) {
  const type = state.route[i];
  if (i === 0) return startBattle('fight'); // the beach (fightBoard: beach)
  if (type === 'Event') {
    const pool = a2Pool(i <= 2 ? 'early' : 'late');
    const k = a2Force && A2_EVENTS[a2Force] ? a2Force : pick(pool.length ? pool : Object.keys(A2_EVENTS));
    a2Force = null;
    encPool = pool.length > 1 ? pool.map(x => 'a2:' + x) : null; // the wheel shows what could have come out
    return exploreWheel('a2:' + k);
  }
  if (type === 'Blizhard') return place('actia', () => openScene(i < 5 ? 'item1' : 'item2'));
  if (type === 'Mid boss') return a2BossFight(a2Enc().mid, 'mid');
  if (type === 'Semi-final') return a2BossFight('alex', 'mid');
  if (type === 'Boss') return a2BossFight('gewa', 'boss');
  return startBattle('fight');
}
enterNode = (base => function (i) { // eslint-disable-line no-global-assign
  if (state.act !== 2 || Number(i) !== state.step) return base.apply(this, arguments);
  return a2Enter(Number(i));
})(enterNode);
// The bosses aren't built yet: their title card, then a borrowed fight (Act 1's mid boss crew / final trio).
function a2BossFight(key, kind) {
  const b = A2_BOSSES[key];
  state.a2Foe = key;
  log(`${b.name}! (placeholder fight until the user's spec comes in)`);
  retroWipe(b.name, b.sub, () => startBattle(kind), 900);
}

// The wheel says "Exploring Actia Island" in Act 2.
exploreWheel = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  if (state.act === 2) {
    const t = [...document.querySelectorAll('.ex-wheel .ex-title')].pop();
    if (t) t.innerHTML = '<small>Act II · heading out</small>Exploring Actia Island';
  }
  return out;
})(exploreWheel);
runEncounter = (base => function (id, wheeled) { // eslint-disable-line no-global-assign
  if (!String(id).startsWith('a2:')) return base.apply(this, arguments);
  const k = id.slice(3), ev = A2_EVENTS[k];
  a2Enc().done.push(k);
  log(`Encounter: ${ev.name}.`);
  if (k === 'redian') return place('redia', () => a2TourStart());
  if (ev.shop) return retroWipe(ev.name, 'Placeholder: the normal shop', () => a2Shop(), 700);
  state.a2Foe = k;
  return retroWipe(ev.name, 'Placeholder fight · spec to come', () => startBattle('fight'), 900);
})(runEncounter);
// Perri's shop: the normal shop for now. It takes up its encounter slot at 0 turns (Claude's placeholder cost).
function a2Shop() {
  const id = a2SlotId(state.step);
  if (id && a2On()) a2Settle(id, 0, 'shop');
  openShop();
}

// ---------- Blizhard's item stops (placeholder lines: the user's come later) ----------
Object.assign(ACT_SCENES[2].scenes, {
  item1: {
    kicker: 'Blizhard Hub · Actia Island', title: 'Supplies', then: 'step',
    beats: [
      { mood: 'bored', text: 'Back already? Good.', hold: 1100 },
      { mood: 'calm', text: 'I found some gear. Pick one and hurry.', show: 'items', wait: 'pickItem', button: 'This one' },
      { mood: 'sigh', text: 'Fine. Now go, the clock is running.', wait: 'equip' },
      { mood: 'angry', text: 'Talk is over. Move.', wait: 'button', button: 'Get going' },
    ],
  },
  item2: {
    kicker: 'Blizhard Hub · Actia Island', title: 'Last Supplies', then: 'step',
    beats: [
      { mood: 'sigh', text: 'We are close to the end of this.', hold: 1300 },
      { mood: 'calm', text: 'Take one more. You will need it.', show: 'items', wait: 'pickItem', button: 'This one' },
      { mood: 'smile', text: 'Good choice.', wait: 'equip' },
      { mood: 'angry', text: 'Now go. No time left to waste.', wait: 'button', button: 'Get going' },
    ],
  },
});

// ---------- the Redian tournament ----------
// User spec (Dec 18): a 2-man bracket, two 1v1 Arena matches back to back, in Redia, Joseph announcing (the same
// announcer art as the Act 1 Arena). Match 1 = Trob, 8 HP. Match 2 = not specced yet: a random Arena regular stands in.
// Claude's calls (ask the user): the same champion fights both matches and keeps their HP; match 2 starts right after
// the match 1 win; the purse and the item pick come after match 2; a loss in either match = the Arena loss (champion
// dies, gold gone). The timer counts both matches' turns as one encounter.
FOE_ACTIONS.Leech = { attack: true, verb: 'Bites', reach: 'M', lifesteal: true }; // melee lifesteal
FOE_SYM.Leech = 'sword';
foeSideHelp = (base => function (sd) { // eslint-disable-line no-global-assign
  if (sd && sd.action === 'Leech') return `Melee Lifesteal: hits the first hero in a column for ${sd.value} and heals what it dealt.`;
  return base.apply(this, arguments);
})(foeSideHelp);
if (!MONSTERS.some(m => m.name === 'Trob')) {
  MONSTERS.push({ name: 'Trob', type: 'Elite', row: 'front', hpMin: 8, hpMax: 8, die: 'd6', act: '-', role: 'Fighter', group: null, mods: [],
    notes: 'Redian tournament, match 1. Ult: stun + 2 damage. Melee lifesteal 2, toxic 1, a dodge, two melee lifesteal 1s.' });
}
// Standard face order [Ult, Left, Middle, Right, Top, Bottom]. The user's l,t,m,b,r: L = lifesteal 2, T = toxic 1,
// M = dodge, B = lifesteal 1, R = lifesteal 1.
MONSTER_DICE.Trob = ['Sword 2 Stun', 'Leech 2', 'Hide', 'Leech 1', 'Venom 1', 'Leech 1'];
FOE_ULT_FIRST.add('Trob');
const A2_TOUR = { match1: 'Trob', match2: null, purse: 25 }; // match2 null = a random Arena regular (placeholder)

function a2TourStart() {
  const foe2 = A2_TOUR.match2 || pick(ARENA_SOLO.filter(n => MONSTERS.some(m => m.name === n)));
  state.a2tour = { match: 1, foe2, t1: 0 };
  openArena({ foes: [A2_TOUR.match1], n: 1, purse: A2_TOUR.purse });
}
// Match 1 won: straight into match 2 with the same champion (no restore, no reward yet).
arenaWon = (base => function () { // eslint-disable-line no-global-assign
  const t = state.a2tour;
  if (!t || t.match !== 1 || !state.arena) { state.a2tour = null; return base.apply(this, arguments); }
  t.match = 2; t.t1 = Math.max(1, state.turn || 1);
  const foe = MONSTERS.find(m => m.name === t.foe2);
  log(`Match 1 won! Match 2: ${t.foe2}.`);
  state.arena = { ...state.arena, foe, foes: [foe] }; // a new object: the VS intro plays again
  Tray.clear(); state.monsters = [];
  retroWipe('Match 2', 'Redian Tournament · Final', () => startBattle('arena'), 700);
})(arenaWon);
arenaLost = (base => function () { state.a2tour = null; return base.apply(this, arguments); })(arenaLost); // eslint-disable-line no-global-assign
// The timer: match 1 doesn't settle; match 2 settles both matches' turns.
fightGold = (base => function () { // eslint-disable-line no-global-assign
  const t = state.a2tour;
  if (!t || state.fightKind !== 'arena' || state.phase !== 'won') return base.apply(this, arguments);
  if (t.match === 1) return 0; // no purse and no settling yet: both come with match 2
  const id = a2SlotId(state.step);
  if (id) A2_CFG.fightPolicy[id] = t.t1 + Math.max(1, state.turn || 1);
  try { return base.apply(this, arguments); } finally { if (id) delete A2_CFG.fightPolicy[id]; }
})(fightGold);
// Joseph announces in Redia, and names the match.
function a2Annc() { return state.act === 2 && !!state.a2tour; }
annc = (base => function (text, ms) { // eslint-disable-line no-global-assign
  ANNC.name = a2Annc() ? 'Joseph' : 'Announcer East';
  const el = document.getElementById('annc'), b = el && el.querySelector('b');
  if (b) b.textContent = ANNC.name;
  if (a2Annc() && /^Ladies and gents!/.test(text)) text = text.replace('Ladies and gents!', `Redian Tournament, match ${state.a2tour.match} of 2!`);
  return base.call(this, text, ms);
})(annc);
// Redia's backdrop: the user's art when it exists (art/places/redia.jpg), else the LadTown Arena painting.
fightBgPath = (base => function () { // eslint-disable-line no-global-assign
  if (state.act === 2 && state.a2tour && ART_DATA['art/places/redia.jpg']) return 'art/places/redia.jpg';
  return base.apply(this, arguments);
})(fightBgPath);

// ---------- Test Lab: every Act 2 stop ----------
if (typeof LAB_EVENTS !== 'undefined') {
  const g = LAB_EVENTS.find(x => x[0] === 'Act 2');
  const list = g ? g[1] : (LAB_EVENTS.push(['Act 2', []]), LAB_EVENTS[LAB_EVENTS.length - 1][1]);
  for (const [k, e] of Object.entries(A2_EVENTS)) {
    list.push([`a2ev-${k}`, e.name, e.spec ? e.sub : `${e.sub} · slot, placeholder`, e.icon, ['a2jump', e.pool === 'early' ? 1 : 5, k]]);
  }
  list.push(['a2bliz1', 'Blizhard item stop', 'Step 3: pick 1 of 3 items', 'art/cards/bliz_calm.jpg', ['a2jump', 3]]);
  list.push(['a2midboss', 'Mid boss (Talim / Red Devils)', 'Step 4, placeholder fight', 'art/cards/bliz_angry.jpg', ['a2jump', 4]]);
  list.push(['a2semi', 'Semi-final: Captain Alex', 'Step 8, placeholder fight', 'art/cards/bliz_angry.jpg', ['a2jump', 8]]);
  list.push(['a2gewa', 'Final boss: GEWA', 'Step 9, placeholder fight', 'art/cards/bliz_sad.jpg', ['a2jump', 9]]);
  const A2_COUNTED = [0, 1, 2, 4, 5, 6, 8];
  // Jump: start Act 2 at the beach (v188's path), leave it, settle the counted slots before `step` at 4 turns each,
  // then enter that stop. The v188 timer fixtures (a2mid / a2late) are remapped onto the new route the same way.
  const jump = (step, k, costs) => {
    labRun('a2beach');
    Tray.clear(); state.monsters = []; state.screen = 'map'; state.phase = 'map'; state.fightKind = null;
    const before = A2_COUNTED.filter(s => s < step);
    before.forEach((s, i) => { state.step = s; a2Settle(a2SlotId(s), costs ? costs[i] : 4, 'fixture'); });
    state.a2.metBliz = true;
    state.step = step;
    state.fightInAct = step; state.smallFight = step;
    if (k) a2Force = k;
    toMap();
    enterNode(step);
  };
  labRun = (base => function (id) { // eslint-disable-line no-global-assign
    if (id === 'a2mid') return jump(4, null, [2, 5, 4]);
    if (id === 'a2late') return jump(8, null, [3, 6, 5, 4, 7, 5]);
    const ev = labFind(id); if (!ev || ev[4][0] !== 'a2jump') return base.apply(this, arguments);
    return jump(ev[4][1], ev[4][2]);
  })(labRun);
  const mid = list.find(x => x[0] === 'a2mid'); if (mid) mid[2] = 'Mid boss (encounter 4 of 7), 11 turns already spent (2+5+4)';
  const late = list.find(x => x[0] === 'a2late'); if (late) late[2] = 'Semi-final (encounter 7 of 7), 30 of 40 spent: the alarm, maybe the deadline';
}
// Trob's faces: the colour sword with lifesteal (the default mapping drew a bow), and his ult as the stun sword.
stdFaceKey = (base => function (sd, style, foe) { // eslint-disable-line no-global-assign
  const key = base.apply(this, arguments);
  if (!foe || !sd || !key || (sd.action !== 'Leech' && !(sd.action === 'Sword' && sd.stun))) return key;
  const s = C184(sd.action === 'Leech' ? 'c_sword_lifesteal' : sd.ult ? 'c_u_stun' : 'c_sword_stun');
  if (!s) return key;
  const p = key.split('|'); p[2] = s; return p.join('|');
})(stdFaceKey);
if (typeof FACE_CACHE !== 'undefined') FACE_CACHE.clear();
// The fighter select says where you are.
openArenaSelect = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  if (state.a2tour) { const s = [...document.querySelectorAll('.as-title small')].pop(); if (s) s.textContent = `Redia · Redian Tournament · Match ${state.a2tour.match} of 2`; }
  return out;
})(openArenaSelect);
// Her table says whose gifts they are.
buildEvs = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  if (state.act === 2 && state.actStart && /^item/.test(state.actStart.scene || '')) document.querySelectorAll('#evs .evs-gift-head span').forEach(s => { s.textContent = s.textContent.replace("Euler's gifts", "Blizhard's gifts"); });
  return out;
})(buildEvs);
