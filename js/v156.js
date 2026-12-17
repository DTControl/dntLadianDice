// v156 (user, Dec 11): "I need buttons to test each event, each fight and each background, and items too. Organize the test area."
// The Test Lab: the old Test Mode screen gets 4 tabs.
//   Fights  = the drag-and-drop board (as before) + the board picker + every real lineup as a preset.
//   Events  = launch any story step or wheel encounter for real, in a throwaway run that is never saved.
//   Boards  = every fight background: pick one for test fights, or fight on it now.
//   Items   = every item by tier, with a try-on preview on a hero's die and "give" to a unit on the test board.
// The party for events and fights is the test board's "Your side", at the chosen hero level, with the gear you gave.

// ---------- 0. small helpers ----------
const LAB_TABS = [['fights', 'Fights'], ['events', 'Events'], ['boards', 'Boards'], ['items', 'Items']];
const labT = () => state.test || (state.test = testDefaults());
const labGear = () => labT().gear || (labT().gear = {});
const labEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Our test party: heroes/pawns on the board (enemies on our side become allies), each with the gear given to its square.
function labParty() {
  const t = labT(), B = testBoard(), out = [];
  for (const [cell, e] of Object.entries(B.P)) {
    const k = e.k === 'mon' ? foeAsAlly(e.id) : e.id;
    if (HEROES[k]) out.push({ cell, k, gear: labGear()[cell] || null });
  }
  if (!out.length) for (const [i, k] of ['laedina', 'akuma', 'gideon'].filter(x => HEROES[x]).entries()) out.push({ cell: `${['front', 'front', 'mid'][i]}:${[1, 0, 1][i]}`, k, gear: null });
  void t; return out;
}
// makeMember with the lab's gear on the square it stands on (startTest builds members row by row: we swap their item list).
function labMember(k, lv, row, col, gear) {
  const items = gear || [...(HEROES[k].items || [])];
  return makeMember(k, HEROES[k].levels[lv] ? lv : 1, row, [...items], col);
}

// ---------- 1. The screen: tabs on top, then the tab's page ----------
const _testScreen156 = testScreenHtml;
testScreenHtml = function () { // eslint-disable-line no-global-assign
  const t = labT(), tab = t.lab || 'fights';
  const tabs = `<div class="lab-tabs">${LAB_TABS.map(([k, l]) => `<button class="lab-tab${tab === k ? ' is-on' : ''}" data-action="testEdit" data-id="lab:${k}">${l}</button>`).join('')}</div>`;
  let page;
  if (tab === 'fights') {
    page = _testScreen156.apply(this, arguments)
      .replace('<h2 class="sub-title">Test Mode</h2>', '') // the Lab title sits above the tabs
      .replace('<section class="test-box frame-sm test-opts">', `${labBoardRow()}${labGearNote()}<section class="test-box frame-sm test-opts">`);
    // the outer wrapper comes from the old screen: strip it, the Lab wraps everything
    page = page.replace(/^\s*<div class="sub-screen test-screen">/, '').replace(/<\/div>\s*$/, '');
  } else if (tab === 'events') page = labEventsHtml();
  else if (tab === 'boards') page = labBoardsHtml();
  else page = labItemsHtml();
  const back = tab === 'fights' ? '' : '<button class="btn" data-action="leaveTest">Back</button>';
  return `<div class="sub-screen test-screen lab-screen"><h2 class="sub-title">Test Lab</h2>${tabs}${page}${back}</div>`;
};

// ---------- 2. Fights tab extras: which board, and the gear you gave ----------
function labBoardList() { return Object.keys(BOARDS); }
const LAB_BOARD_NAMES = { street: 'LadTown street', beach: 'Aquitar beach' };
function labBoardRow() {
  const cur = labT().boardKey || 'auto';
  const chip = (k, l) => `<button class="test-chip${cur === k ? ' is-on' : ''}" data-action="testEdit" data-id="board:${k}">${l}</button>`;
  return `<section class="test-box frame-sm"><h3>Board</h3><div class="test-chips">${chip('auto', 'Normal (street)')}${labBoardList().map(k => chip(k, LAB_BOARD_NAMES[k] || k)).join('')}</div></section>`;
}
function labGearNote() {
  const g = labGear(), B = testBoard(), rows = Object.entries(g).filter(([cell, list]) => list && list.length && B.P[cell]);
  if (!rows.length) return '';
  const nameAt = cell => { const e = B.P[cell]; return e.k === 'hero' ? (HEROES[e.id] || {}).name || e.id : e.id; };
  return `<section class="test-box frame-sm"><h3>Gear given <button class="btn small" data-action="testEdit" data-id="gearClear">Clear</button></h3>
    <div class="lab-gearlist">${rows.map(([cell, list]) => `<p><b>${labEsc(nameAt(cell))}</b>: ${list.map(k => `<span class="lab-gem" style="--rar:${RARITY[ITEMS[k].rarity].color}">${labEsc(ITEMS[k].name)}</span>`).join(' ')}</p>`).join('')}</div></section>`;
}
// Presets: the real story lineups too.
const _testPresets156 = testPresets;
testPresets = function () { // eslint-disable-line no-global-assign
  const list = _testPresets156.apply(this, arguments);
  const has = n => MONSTERS.some(m => m.name === n);
  const beach = ['Yota Nua', 'Aquitar Warrior', 'Aquitar Warrior', 'Lala Langie', 'Aquitar Archer'];
  if (beach.every(has)) list.push({ name: 'Aquitar beach (Yota + Lala)', list: () => beach, board: 'beach' });
  return list;
};
// The test fight uses the picked board (and the beach preset picks the beach).
const _fightBoard156 = fightBoard;
fightBoard = function () { // eslint-disable-line no-global-assign
  const b = _fightBoard156.apply(this, arguments);
  if (!b || !state.testMode || !state.test) return b;
  const k = state.test.boardKey;
  return k && k !== 'auto' && BOARDS[k] ? k : b;
};
// Gear given in the lab goes on in test fights.
const _startTest156 = startTest;
startTest = function () { // eslint-disable-line no-global-assign
  const g = labGear(), mm = makeMember;
  makeMember = function (k, lv, row, items, col) { // eslint-disable-line no-global-assign
    const mine = g[`${row}:${col}`];
    return mm.call(this, k, lv, row, mine && mine.length ? [...mine] : items, col);
  };
  try { _startTest156.apply(this, arguments); } finally { makeMember = mm; } // eslint-disable-line no-global-assign
  // v156b (user: "a test fight shows the menus and presentation from a week ago"): the test kept the old formation
  // step (side menu, Fight button, no camera). The test board already placed everyone, so go straight in like a story fight.
  if (state.screen === 'battle' && state.phase === 'formation') {
    if (formationProblem() && typeof fixFormationAfterDeaths === 'function') fixFormationAfterDeaths();
    startFight();
  }
};

// ---------- 3. Events tab: every story step and every wheel encounter, for real ----------
// [id, name, sub, pic, how]  how = ['step', i] (the story route step) | ['enc', id] (a wheel encounter, no wheel)
const LAB_EVENTS = [
  ['Story route', [
    ['start', 'Act 1 opening', 'Intro + Euler hands over 2 guards and 20g', 'art/cards/euler_smile.jpg', ['start']],
    ['s0', 'Fight 1', 'The first street fight (with its reward pick)', 'art/monsters/criminal_knight.jpg', ['step', 0]],
    ['s1', 'Euler Hub: Choosing Day', 'After fight 1', 'art/places/tvhouse.jpg', ['step', 1]],
    ['s2', 'Wheel: encounter 1', 'Spins the real wheel', 'art/icons/double_sword.png', ['step', 2]],
    ['s3', 'Wheel: encounter 2', 'Spins the real wheel', 'art/icons/double_sword.png', ['step', 3]],
    ['s4', 'Euler Hub → Mid boss', 'Geopolitical + Stratosphere', 'art/places/tvhouse.jpg', ['step', 4]],
    ['s5', 'Wheel: encounter 3', 'Spins the real wheel', 'art/icons/double_sword.png', ['step', 5]],
    ['s6', 'Euler Hub: the Typhoon pick', 'Heal / Super Rare item / Super Rare pawn', 'art/places/tvhouse.jpg', ['step', 6]],
    ['s7', 'The Typhoon: Secs district fight', 'Aelita and her district', 'art/cards/district_bar.jpg', ['step', 7]],
    ['s8', 'Final boss', 'Tops handover, then Infinite + Catastrophe + Penumbra', 'art/cards/district_bar.jpg', ['step', 8]],
  ]],
  ['Encounters (skip the wheel)', [
    ['criminals', 'Criminals', 'A street fight', null, ['enc', 'criminals']],
    ['snoopo', 'Snoopo Brothers', 'Horse escort fight', null, ['enc', 'snoopo']],
    ['zaza', 'Team Zaza', 'After a good escort ("we need that 30g back")', null, ['enc', 'zaza']],
    ['zazaMad', 'Team Zaza (horse died)', '"You punked us. Now pay."', 'art/snoopo/duo_face.jpg', ['zazaMad']],
    ['luke', 'Luke Simitar', 'Him + 2 goons, duel offer at half HP', null, ['enc', 'luke']],
    ['lukeGang', 'Luke Simitar + goons', 'Straight to the fight', null, ['enc', 'lukeGang']],
    ['jacha', "N. Jacha's Emporium", 'Shop (you get 300g here)', null, ['enc', 'jacha']],
    ['clyde', "Clyde's Library", 'Pick 1 of 3 spells', null, ['enc', 'clyde']],
    ['appledoor', 'Doctor Apple Door', 'Recruit / revive / SR item', null, ['enc', 'appledoor']],
    ['aquitar', 'Aquitar beach landing', 'Lucia, SGE, then the beach fight', null, ['enc', 'aquitar']],
    ['ogres', 'Arena 2 vs 2', 'Two of Team Zaza, or the orcs', null, ['enc', 'ogres']],
    ['vampire', 'Arena 1 vs 1', 'The 1v1 pool', null, ['enc', 'vampire']],
  ]],
];
function labEventsHtml() {
  const party = labParty();
  const who = party.map(p => labEsc((HEROES[p.k] || {}).name || p.k)).join(', ');
  const card = ([id, name, sub, pic, how]) => {
    const p = pic || (how[0] === 'enc' && ENC_ICONS[how[1]] ? ENC_ICONS[how[1]].pic : null);
    const img = p && ART_DATA[p] ? `<img src="${art(p)}" alt="">` : '';
    return `<button class="lab-ev" data-action="testEdit" data-id="ev:${id}">${img}<b>${labEsc(name)}</b><span>${labEsc(sub)}</span></button>`;
  };
  return `<p class="muted lab-note">Starts a throwaway run right at that moment. It is never saved and never touches your real run. Party: <b>${who}</b> (L${labT().level}${Object.keys(labGear()).length ? ', with the gear you gave' : ''}), 300 gold. Change the party in Custom fight.</p>
    ${LAB_EVENTS.map(([g, list]) => `<section class="test-box frame-sm"><h3>${g}</h3><div class="lab-evs">${list.map(card).join('')}</div></section>`).join('')}`;
}
function labFind(id) { for (const [, list] of LAB_EVENTS) { const e = list.find(x => x[0] === id); if (e) return e; } return null; }
// whatever scene is still up (a fight, a shop, a story card, the wheel) goes away first
function labCloseAll() {
  for (const fn of ['closeJacha', 'closeSnoopo']) if (typeof window[fn] === 'function') try { window[fn](); } catch (e) { /* not open */ }
  const sn = document.getElementById('snoopo'); if (sn) { sn.className = 'snoopo'; sn.innerHTML = ''; delete sn.dataset.who; }
  document.body.classList.remove('snoopo-on', 'ld-black'); state.blackout = false;
  document.querySelectorAll('.ex-wheel, .retro-wipe, .gl-pop').forEach(x => x.remove());
  state.tycine = null; state.jacha = null; state.event = null; state.anim = false; state.rolling = false;
}
function labRun(id) {
  const ev = labFind(id); if (!ev) return;
  const how = ev[4], t = labT();
  // a fresh, unsaved run
  labCloseAll();
  state.testMode = false; state.sandbox = true; document.body.classList.add('ld-sandbox');
  state.act = 1; pawnCount = {}; state.heroes = []; state.fallen = []; state.fallenFoes = []; state.log = [];
  state.bag = { ...STARTING_BAG }; state.ui = null; state.using = null; state.fight = 0; state.fightInAct = 0; state.smallFight = 0;
  state.detour = false; state.snoopoJob = null; state.zazaAt = null; state.zazaRevenge = false;
  state.chosen = {}; state.sold = []; state.stash = []; state.dock = []; state.actStart = null; state.team = null; state.seenEvents = []; state.met = {}; state.luke = null; state.aelita = null;
  state.enc = null; state.actEndShown = null; state.typhoonAsk = false; state.tyChoice = null; state.reward = []; state.rewardTaken = null; state.rewardFrom = null; state.lukeGoons = null; state.arena = null;
  state.monsters = []; state.gold = 300; state.v145 = {}; state.tycine = null;
  Tray.clear();
  for (const p of labParty()) { const [row, col] = p.cell.split(':'); const h = labMember(p.k, t.level, row, Number(col), p.gear); h.row = row; h.pos = Number(col); state.heroes.push(h); }
  if (how[0] === 'start') { state.heroes = state.heroes.slice(0, 1); return startAct(); }
  state.route = buildRoute(); state.cine = false; state.choosing = false;
  const step = how[0] === 'step' ? how[1] : 3;
  state.step = step;
  // the fights the route would have had by then, so foes are as strong as in a real run
  state.fightInAct = state.route.slice(0, step).filter(x => /Fight|boss/i.test(x)).length; state.smallFight = state.route.slice(0, step).filter(x => x === 'Fight').length;
  const e = encState(); e.done = step > 2 ? ['snoopo'] : [];
  state.screen = 'map'; state.phase = 'map';
  if (how[0] === 'step') return storyEnter(step);
  storyEntered = step; // eslint-disable-line no-global-assign
  render();
  if (how[0] === 'zazaMad') { e.horseDied = true; return runEncounter('zaza'); }
  return runEncounter(how[1]);
}
// A throwaway run never saves and never wipes the real save.
const _saveRun156 = saveRun;
saveRun = function () { if (state.sandbox) return; return _saveRun156.apply(this, arguments); }; // eslint-disable-line no-global-assign
const _clearSave156 = clearSave;
clearSave = function () { if (state.sandbox) return; return _clearSave156.apply(this, arguments); }; // eslint-disable-line no-global-assign
const labEndSandbox = () => { state.sandbox = false; document.body.classList.remove('ld-sandbox'); };
for (const fn of ['newRun', 'continueRun', 'openTest', 'leaveTest']) {
  const was = window[fn];
  const wrapped = function () { if (fn !== 'openTest' || state.sandbox) labEndSandbox(); return was.apply(this, arguments); };
  if (fn === 'newRun') newRun = wrapped; // eslint-disable-line no-global-assign
  if (fn === 'continueRun') continueRun = wrapped; // eslint-disable-line no-global-assign
  if (fn === 'openTest') openTest = wrapped; // eslint-disable-line no-global-assign
  if (fn === 'leaveTest') leaveTest = wrapped; // eslint-disable-line no-global-assign
}

// ---------- 4. Boards tab ----------
function labBoardsHtml() {
  const cur = labT().boardKey || 'auto';
  const strip = b => `<div class="lab-strip"><img src="${art(b.l)}" alt=""><img src="${art(b.c)}" alt=""><img src="${art(b.r)}" alt=""></div>`;
  const ready = testCount('P') && testCount('F');
  const boards = labBoardList().map(k => `<section class="test-box frame-sm lab-board${cur === k ? ' is-on' : ''}">
      <h3>${labEsc(LAB_BOARD_NAMES[k] || k)}</h3>${strip(BOARDS[k])}
      <div class="test-chips"><button class="test-chip${cur === k ? ' is-on' : ''}" data-action="testEdit" data-id="board:${k}">${cur === k ? 'Used for test fights' : 'Use for test fights'}</button>
      <button class="btn small primary" data-action="testEdit" data-id="boardFight:${k}" ${ready ? '' : 'disabled'}>Fight here now</button></div></section>`).join('');
  const others = [['Arena', 'art/places/arena.jpg', 'Used by every Arena fight (Fights tab → Arena fight)']]
    .filter(([, p]) => ART_DATA[p]).map(([n, p, s]) => `<section class="test-box frame-sm"><h3>${n}</h3><div class="lab-strip is-one"><img src="${art(p)}" alt=""></div><p class="muted lab-note">${s}</p></section>`).join('');
  return `<p class="muted lab-note">"Fight here now" starts the fight you set up on the Fights tab${ready ? '' : ' (put someone on both sides first)'}.</p>
    <div class="test-chips"><button class="test-chip${cur === 'auto' ? ' is-on' : ''}" data-action="testEdit" data-id="board:auto">Normal (each fight picks its own)</button></div>${boards}${others}`;
}

// ---------- 5. Items tab ----------
const LAB_RAR = ['Common', 'Uncommon', 'Rare', 'Super Rare'];
function labItemGroups() { // one entry per family (its 5 side versions together), else the item alone
  const seen = new Map();
  for (const [k, it] of Object.entries(ITEMS)) {
    if (!it || !it.name) continue;
    const g = it.family || it.name;
    if (!seen.has(g)) seen.set(g, { name: g, rarity: it.rarity, keys: [] });
    seen.get(g).keys.push(k);
  }
  return [...seen.values()];
}
function labItemsHtml() {
  const t = labT(), rar = t.itRar || 'all', q = (t.itQ || '').toLowerCase();
  const groups = labItemGroups().filter(g => (rar === 'all' || g.rarity === rar) && (!q || g.name.toLowerCase().includes(q) || g.keys.some(k => (ITEMS[k].desc || '').toLowerCase().includes(q))));
  const count = r => labItemGroups().filter(g => r === 'all' || g.rarity === r).length;
  const chips = [['all', 'All'], ...LAB_RAR.map(r => [r, r])].map(([k, l]) => `<button class="test-chip${rar === k ? ' is-on' : ''}" data-action="testEdit" data-id="itRar:${k}" ${k !== 'all' ? `style="--rar:${RARITY[k].color}"` : ''}>${l} <i>${count(k)}</i></button>`).join('');
  const sel = t.itSel && ITEMS[t.itSel] ? t.itSel : null;
  const tile = g => { const k = g.keys.includes(sel) ? sel : g.keys[0], it = ITEMS[k];
    return `<button class="lab-it${g.keys.includes(sel) ? ' is-on' : ''}" style="--rar:${RARITY[it.rarity].color}" data-action="testEdit" data-id="itSel:${k}">${icon(it.icon, 'big')}<b>${labEsc(g.name)}</b>${g.keys.length > 1 ? `<i>${g.keys.length} sides</i>` : ''}</button>`; };
  const byTier = (rar === 'all' ? LAB_RAR : [rar]).map(r => { const gs = groups.filter(g => g.rarity === r); return gs.length ? `<p class="tr-group" style="color:${RARITY[r].color}">${r}</p><div class="lab-its">${gs.map(tile).join('')}</div>` : ''; }).join('');
  return `<section class="test-box frame-sm"><div class="test-chips">${chips}</div>
      <input class="lab-search" type="search" placeholder="Search name or text…" value="${labEsc(t.itQ || '')}" data-labq></section>
    ${sel ? labItemDetail(sel) : '<p class="muted lab-note">Tap an item to read it, see it on a die and give it to someone.</p>'}
    <section class="test-box frame-sm lab-itbox">${byTier || '<p class="muted">Nothing matches.</p>'}</section>`;
}
function labItemDetail(key) {
  const it = ITEMS[key], t = labT();
  const fam = it.family ? Object.keys(ITEMS).filter(k => ITEMS[k].family === it.family) : [];
  const vers = fam.length > 1 ? `<div class="test-chips">${fam.map(k => `<button class="test-chip${k === key ? ' is-on' : ''}" data-action="testEdit" data-id="itSel:${k}">${labEsc(ITEMS[k].name.replace(it.family, '').replace(/[()]/g, '').trim() || ITEMS[k].name)}</button>`).join('')}</div>` : '';
  const party = labParty();
  const on = party.find(p => p.cell === t.itOn) || party[0];
  const who = party.map(p => `<button class="test-chip${p === on ? ' is-on' : ''}" data-action="testEdit" data-id="itOn:${p.cell}">${labEsc(HEROES[p.k].name)}</button>`).join('');
  let nets = '';
  if (on) { // before / after on that unit's die (gear already given stays on)
    const keep = { ...pawnCount };
    try {
      const [row, col] = on.cell.split(':'), base = on.gear || [];
      const a = labMember(on.k, t.level, row, Number(col), base), b = labMember(on.k, t.level, row, Number(col), [...base.filter(k => k !== key), key].slice(-ITEM_SLOTS));
      const st = HEROES[on.k].dieStyle, quiet = h => h.replace(/data-action="side"/g, 'data-action="noop"');
      nets = `<div class="lab-nets"><figure><figcaption>Now · ${a.maxHp} HP</figcaption>${quiet(netHtml(liveSides(a), -1, st))}</figure>
        <figure><figcaption>With it · ${b.maxHp} HP</figcaption>${quiet(netHtml(liveSides(b), -1, st))}</figure></div>`;
    } catch (e) { nets = `<p class="muted">Can't preview this one on ${labEsc(HEROES[on.k].name)} (${labEsc(e.message)}).</p>`; }
    pawnCount = keep; // eslint-disable-line no-global-assign
  }
  const given = on && (labGear()[on.cell] || []).includes(key);
  const onBoard = on && testBoard().P[on.cell];
  return `<section class="test-box frame-sm lab-detail" style="--rar:${RARITY[it.rarity].color}">
    <div class="lab-dhead">${icon(it.icon, 'big')}<div><b>${labEsc(it.name)}</b><i class="rar-tag">${it.rarity}</i>${it.late ? '<i class="rar-tag">after mid boss</i>' : ''}${it.clyde ? "<i class=\"rar-tag\">Clyde's</i>" : ''}</div>
      <button class="btn small" data-action="testEdit" data-id="itSel:">✕</button></div>
    <p class="lab-desc">${typeof glossHtml === 'function' ? glossHtml(labEsc(it.desc)) : labEsc(it.desc)}</p>${vers}
    <p class="muted test-sub">Try it on</p><div class="test-chips">${who}</div>${nets}
    ${onBoard ? `<button class="btn ${given ? '' : 'primary'}" data-action="testEdit" data-id="give:${on.cell}:${key}">${given ? 'Take it off' : `Give to ${labEsc(HEROES[on.k].name)} for test fights + events`}</button>`
      : '<p class="muted lab-note">Put units on "Your side" (Fights tab) to give them gear.</p>'}
  </section>`;
}
// the search box: re-render as you type, keep the focus
document.addEventListener('input', e => {
  const el = e.target; if (!(el instanceof HTMLInputElement) || !el.hasAttribute('data-labq')) return;
  labT().itQ = el.value; const pos = el.selectionStart; render();
  const n = document.querySelector('[data-labq]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) { /* type=search */ } }
});

// ---------- 6. The new taps, through testEdit ----------
const _testEdit156 = testEdit;
testEdit = function (what, id) { // eslint-disable-line no-global-assign
  const t = labT();
  switch (what) {
    case 'lab': t.lab = id; window.scrollTo(0, 0); return render();
    case 'board': t.boardKey = id; return render();
    case 'boardFight': t.boardKey = id; return startTest();
    case 'ev': return labRun(id);
    case 'itRar': t.itRar = id; return render();
    case 'itSel': t.itSel = id || null; return render();
    case 'itOn': t.itOn = id; return render();
    case 'gearClear': t.gear = {}; return render();
    case 'give': {
      const [row, col, ...rest] = id.split(':'), key = rest.join(':'), cell = `${row}:${col}`, g = labGear();
      const list = g[cell] || (g[cell] = []);
      const i = list.indexOf(key);
      if (i >= 0) list.splice(i, 1); else { list.push(key); while (list.length > ITEM_SLOTS) list.shift(); }
      if (!list.length) delete g[cell];
      Sfx.select && Sfx.select(); return render();
    }
    case 'preset': { // a preset may bring its board (the beach)
      const f = testPresets().find(x => x.name === id);
      if (f && f.board) t.boardKey = f.board; else if (f && t.boardKey === 'beach') t.boardKey = 'auto';
      break;
    }
    case 'reset': { const keep = { lab: t.lab, itRar: t.itRar }; _testEdit156.apply(this, arguments); Object.assign(state.test, keep); return render(); }
    case 'del': case 'clearUnit': { // gear given to a square goes with the unit
      const g = labGear();
      if (what === 'clearUnit') t.gear = {}; else { const [side, row, col] = id.split(':'); if (side === 'P') delete g[`${row}:${col}`]; }
      break;
    }
  }
  return _testEdit156.apply(this, arguments);
};
