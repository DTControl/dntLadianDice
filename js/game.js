// LadianDice — game state, turn flow and rendering.
// Fight: formation -> turns until someone wins.
// Turn: monsters throw and declare who they'll hit -> you roll -> keep/reroll (2 rerolls, heroes only)
//       -> use each side in any order -> end turn -> monsters hit.
// Run: 3 acts (Run tab), each a few fights. Start = Laedina + 2 starter pawns. Events between fights.
// The party ("heroes" in the code) holds heroes, special pawns and pawns.

const state = {
  fight: 1,           // fights in the whole run (drives monster scaling)
  act: 1,
  fightInAct: 1,
  turn: 1,
  phase: 'formation', // formation | intent | rolling | assign | won | choose | lost | victory
  choice: [],         // hero keys offered in a "choose a hero" event
  fallen: [],         // dead from earlier fights (they leave the board, and stay dead)
  hidden: new Set(),  // unit ids whose die is still in the tray / in the air
  heroes: [],
  monsters: [],
  rerolls: REROLLS_PER_TURN,
  rolling: false,     // dice are in the air
  selected: null,     // hero id whose side is picked for use
  hits: {},           // unit id -> damage taken (for the flash)
  heals: {},          // unit id -> HP healed (for the flash)
  bag: {},            // consumable id -> count
  ui: null,           // null | 'bag' | { card: heroId }
  using: null,        // consumable id waiting for a target
  log: [],
};

const $app = document.getElementById('app');
// Static skeleton: the dice tray must never be re-rendered, or its 3D canvas would reset.
$app.innerHTML = `
  <header class="top" id="top"></header>
  <section class="monsters" id="monsters"></section>
  <section class="tray" id="tray" aria-label="Dice tray"></section>
  <section class="party" id="party"></section>
  <footer class="controls" id="controls"></footer>
  <svg class="aims" id="aims" aria-hidden="true"></svg>
  <div id="overlays"></div>`;
Tray.init(document.getElementById('tray'));
let INSTANT = false; // tests: skip all animation

const $ = id => document.getElementById(id);
const short = h => h.tag;
let pawnCount = {};

// A party member: a hero at one level, or a pawn, with their own HP and row.
// Pawns can appear many times, so they get a number: "SGE Member 2".
function makeMember(heroKey, level, row, items = [], pos = null) {
  const def = HEROES[heroKey];
  const lv = def.levels[level];
  const pawn = def.category !== 'Hero';
  const n = pawn ? (pawnCount[heroKey] = (pawnCount[heroKey] || 0) + 1) : 0;
  return {
    id: n ? `${heroKey}${n}` : heroKey, hero: heroKey, level, category: def.category, pawn,
    name: n ? `${def.name} ${n}` : def.name, tag: n ? `${def.tag}${n}` : def.tag, role: def.role,
    die: lv.die, sides: lv.sides, mods: lv.mods, maxHp: lv.hp, hp: lv.hp, row, items,
    pos: pos ?? freePos(row) ?? 0,
    dead: false, roll: null, locked: false, used: false, shield: 0, untargetable: false,
  };
}

function log(msg) {
  state.log.unshift(msg);
  state.log.length = Math.min(state.log.length, 2);
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function livingHeroes() { return state.heroes.filter(h => !h.dead); }
function livingMonsters() { return state.monsters.filter(m => m.hp > 0); }
function hero(id) { return state.heroes.find(h => h.id === id); }

// ---------- board positions: 2 rows x 6 cells ----------

function memberAt(row, pos) { return state.heroes.find(h => h.row === row && h.pos === pos); }
function freePos(row) {
  for (let p = 0; p < ROW_SIZE; p++) if (!memberAt(row, p)) return p;
  return null;
}
// Put a new member in their preferred row, or the other one if it's full. False = no room.
function seat(m, row) {
  for (const r of [row, row === 'front' ? 'back' : 'front']) {
    const p = freePos(r);
    if (p != null) { m.row = r; m.pos = p; return true; }
  }
  return false;
}
// Where a newcomer goes: back if that keeps back <= front, else front.
function newcomerRow(preferBack) {
  const { front, back } = rowCounts();
  return preferBack && back + 1 <= front ? 'back' : 'front';
}

// ---------- setup ----------

function newRun() {
  state.fight = 1;
  state.act = 1;
  state.fightInAct = 1;
  pawnCount = {};
  state.heroes = [];
  state.fallen = [];
  // Laedina in the back (her damage is Ranged), the starter pawns in front.
  for (let i = 0; i < RULES.startingPawns; i++) state.heroes.push(makeMember(drawFromPool('Starter'), 1, 'front', [], i));
  const start = keyOf(RULES.startingHero);
  state.heroes.push(makeMember(start, 1, 'back', [...HEROES[start].items], 0));
  state.log = [];
  state.bag = { ...STARTING_BAG };
  state.ui = null;
  state.using = null;
  setupFight();
}

function setupFight() {
  // Dead stay dead and leave the board. The living heal to full between fights.
  state.fallen.push(...state.heroes.filter(h => h.dead));
  state.heroes = state.heroes.filter(h => !h.dead);
  state.hidden = new Set();
  for (const h of state.heroes) { if (!h.dead && RULES.healBetweenFights) h.hp = h.maxHp; h.roll = null; h.shield = 0; h.used = false; h.locked = false; h.untargetable = false; }

  // Monster strength comes from the act (Run tab), plus growth for each fight inside the act.
  const act = ACTS[state.act - 1];
  const scale = act.hpX * (1 + RULES.monsterHpGrowth * (state.fightInAct - 1));
  const pool = MONSTERS.filter(m => (m.firstFight || 1) <= state.fight);
  const labels = 'ABCDEF'.slice(0, act.monsters(state.fightInAct - 1)).split('');
  state.monsters = labels.map(label => {
    const m = pool.length ? pool.splice(Math.floor(Math.random() * pool.length), 1)[0] : pick(MONSTERS);
    // Random HP between the sheet's min and max, then scaled.
    const maxHp = Math.max(1, Math.round((m.hpMin + Math.floor(Math.random() * (m.hpMax - m.hpMin + 1))) * scale));
    const mods = act.dmg ? [...m.mods, { type: 'bonus', value: act.dmg }] : m.mods;
    return { id: 'm' + label, label, name: m.name, type: m.type, row: m.row, die: m.die, mods, items: [], maxHp, hp: maxHp, intent: null };
  });
  state.turn = 1;
  state.phase = 'formation';
  state.hits = {}; state.heals = {};
  Tray.clear();
  log(`Act ${state.act}, fight ${state.fightInAct}: ${state.monsters.map(m => m.label + ' ' + m.name).join(' and ')} ${state.monsters.length > 1 ? 'appear' : 'appears'}.`);
  render();
}

// ---------- formation ----------

function rowCounts() {
  const alive = livingHeroes();
  return { front: alive.filter(h => h.row === 'front').length, back: alive.filter(h => h.row === 'back').length };
}

// Backline can't outnumber the frontline, and each row holds at most 6.
function formationProblem() {
  const { front, back } = rowCounts();
  if (front > ROW_SIZE || back > ROW_SIZE) return `A row holds at most ${ROW_SIZE}.`;
  if (back > front) return 'The backline can\'t have more people than the frontline.';
  return null;
}

function swapRow(id) {
  const h = hero(id);
  if (!h || h.dead) return;
  const to = h.row === 'front' ? 'back' : 'front';
  const p = freePos(to);
  if (p == null) return;
  tryMove(() => { h.row = to; h.pos = p; });
}

// Drag and drop: move to a cell (or to the end of a row with pos "any"), swapping with whoever is there.
function moveTo(id, row, pos) {
  const h = hero(id);
  if (!h) return render();
  if (pos === 'any') { if (h.row === row) return render(); pos = freePos(row); if (pos == null) return render(); }
  if (h.row === row && h.pos === pos) return render();
  const other = memberAt(row, pos);
  tryMove(() => {
    if (other) { other.row = h.row; other.pos = h.pos; }
    h.row = row; h.pos = pos;
  });
}

// Before a fight you can leave a bad formation (Fight stays locked). Mid-fight a bad move is undone.
function tryMove(change) {
  const saved = state.heroes.map(h => [h, h.row, h.pos]);
  change();
  state.warn = null;
  if (state.phase !== 'formation' && formationProblem()) {
    state.warn = formationProblem();
    for (const [h, row, pos] of saved) { h.row = row; h.pos = pos; }
  }
  render();
}

function startFight() {
  if (formationProblem()) return;
  startTurn();
}

// Front row is hit first. Back row only when no one is left in front. Untargetable heroes are skipped.
function pickTarget() {
  const open = livingHeroes().filter(h => !h.untargetable);
  const front = open.filter(h => h.row === 'front');
  return pick(front.length ? front : open) || null;
}

// Monsters aiming at someone who died or became untargetable pick someone else, right away, so you see it.
function retarget() {
  for (const m of livingMonsters()) {
    const t = hero(m.intent.targetId);
    if (!t || t.dead || t.untargetable) {
      const n = pickTarget();
      m.intent.targetId = n ? n.id : null;
      if (n) log(`${m.label} ${m.name} turns to ${n.name}.`);
    }
  }
}

// ---------- turns ----------

// Monsters go first: they throw and declare who they'll hit. Then you roll.
function startTurn() {
  state.phase = 'intent';
  state.rerolls = REROLLS_PER_TURN;
  state.selected = null;
  for (const h of state.heroes) { h.locked = false; h.used = false; h.roll = null; h.shield = 0; h.untargetable = false; }
  for (const m of livingMonsters()) m.intent = { targetId: pickTarget().id, roll: rollMonster(m) };
  animateRoll([{ title: 'Monsters roll', units: livingMonsters() }], () => render());
}

// Your roll comes in phases: pawns first, then heroes (heroes can reroll after).
function rollParty() {
  state.phase = 'rolling';
  state.warn = null;
  for (const h of livingHeroes()) h.roll = rollHero(h);
  if (!canReroll()) state.rerolls = 0; // pawns can't reroll, so nothing to wait for
  const pawns = livingHeroes().filter(h => h.pawn), heroes = livingHeroes().filter(h => !h.pawn);
  animateRoll([{ title: 'Pawns roll', units: pawns }, { title: 'Heroes roll', units: heroes }], afterRoll);
}

function canReroll() { return livingHeroes().some(h => !h.pawn || RULES.pawnsCanReroll); }

function afterRoll() {
  if (state.phase === 'rolling' && state.rerolls === 0) return doneRolling();
  render();
}

// ---------- the tray ----------

function sideFace(side) {
  const a = ACTIONS[side.action];
  const sub = (side.tags || []).map(t => TAGS[t].short).join('');
  const text = side.action === 'Blank' ? '' : NO_NUMBER[side.action] || side.value;
  return { text, bg: a.color, fg: a.ink, glyph: side.action, sub: side.pool ? side.pool.slice(0, 3).toUpperCase() : sub };
}
function heroFaces(h) { return h.sides.map(sideFace); }
// Faces for the sides with no number.
const NO_NUMBER = { Untargetable: 'U', Recruit: '+' };

function monsterFaces(m) {
  return Array.from({ length: DICE[m.die].sides }, (_, i) => ({
    text: i + 1, bg: '#a8342a', fg: '#fbeee6', mark: i + 1 === 6 || i + 1 === 9,
  }));
}

function throwsFor(u) {
  if (u.intent) return [{ key: `${u.id}:0`, monster: true, dieKey: u.die, value: u.intent.roll.side, label: u.label, faces: monsterFaces(u) }];
  return u.roll.thrown.map((t, i) => ({
    key: `${u.id}:${i}`, dieKey: u.die, value: t.side, label: short(u),
    faces: heroFaces(u).map(f => (t.bonus ? { ...f, bg: '#d6a23f' } : f)),
  }));
}

// Zoom the tray in, throw each phase's dice, fly each die to its owner, zoom back out. Then `after`.
function animateRoll(phases, after) {
  phases = phases.filter(p => p.units.length);
  state.rolling = true;
  state.hidden = new Set(phases.flatMap(p => p.units.map(u => u.id)));
  if (INSTANT || !phases.length) { state.hidden.clear(); state.rolling = false; return after(); }
  render();
  (async () => {
    for (let i = 0; i < phases.length; i++) {
      const { title, units } = phases[i];
      await Tray.open(title);
      await Tray.roll(units.flatMap(throwsFor));
      const targets = {};
      for (const u of units) for (const t of throwsFor(u)) targets[t.key] = document.querySelector(`[data-die="${u.id}"]`);
      await Tray.flyOut(targets, i < phases.length - 1);
      for (const u of units) state.hidden.delete(u.id);
      render();
    }
    state.rolling = false;
    after();
  })();
}

// ---------- player actions ----------

function toggleLock(id) {
  const h = hero(id);
  if (!h || h.dead || (h.pawn && !RULES.pawnsCanReroll)) return;
  h.locked = !h.locked;
  render();
}

function reroll() {
  if (state.rerolls <= 0 || state.rolling) return;
  const rerollable = h => !h.pawn || RULES.pawnsCanReroll;
  const toRoll = livingHeroes().filter(h => !h.locked && rerollable(h));
  if (!toRoll.length) return;
  for (const h of toRoll) h.roll = rollHero(h);
  state.rerolls--;
  animateRoll([{ title: 'Reroll', units: toRoll }], afterRoll);
}

function sideTags(r) { return r.tags || []; }
function isRanged(r) { return sideTags(r).includes('ranged'); }

// Melee damage only works from the frontline. Ranged works from anywhere.
function outOfReach(h) { return h.roll && h.roll.action === 'Damage' && !isRanged(h.roll) && h.row === 'back'; }

function usable(h) { return h && !h.dead && !h.used && h.roll && h.roll.action !== 'Blank' && !outOfReach(h); }

// Back-row monsters can only be hit by Ranged sides, unless nobody is left in their front row.
function canReach(h, m) {
  if (!h || !m || m.hp <= 0) return false;
  if (m.row !== 'back' || isRanged(h.roll)) return true;
  return !livingMonsters().some(x => x.row !== 'back');
}

function selectNext() {
  const next = livingHeroes().find(usable);
  state.selected = next ? next.id : null;
}

function doneRolling() {
  state.phase = 'assign';
  // Blank sides do nothing, and melee from the backline can't reach: spend them right away.
  for (const h of livingHeroes()) {
    if (!h.roll) continue;
    if (h.roll.action === 'Blank') h.used = true;
    else if (outOfReach(h)) { h.used = true; log(`${h.name} can't reach from the backline.`); }
  }
  selectNext();
  if (!state.selected) return endTurn();
  render();
}

function selectedAction() {
  const h = hero(state.selected);
  return h ? ACTIONS[h.roll.action] : null;
}

// In the assign phase a tap on a hero either picks their die, or (with a Shield/Heal die picked) targets them.
function tapHero(id) {
  const a = selectedAction();
  if (a && a.target === 'hero') return useOnHero(id);
  const h = hero(id);
  if (!usable(h)) return;
  if (h.roll.action === 'Recruit') return recruit(h); // no target: fires right away
  state.selected = state.selected === id ? null : id;
  render();
}

function recruit(h) {
  const pool = h.roll.pool;
  if (livingHeroes().length >= PARTY_MAX) log('The party is full. No one joins.');
  else {
    const r = makeMember(drawFromPool(pool), 1, 'front');
    if (!seat(r, newcomerRow(true))) { log('No room on the board. No one joins.'); h.used = true; return afterUse(); }
    state.heroes.push(r);
    log(`${h.name} recruits ${r.name}${r.category === 'Special pawn' ? ' (special!)' : ''}. They roll next turn.`);
  }
  h.used = true;
  afterUse();
}

function afterUse() {
  if (!livingMonsters().length) {
    state.phase = 'won';
    state.selected = null;
    log(`Fight ${state.fight} won.`);
    return render();
  }
  selectNext();
  if (!state.selected) return endTurn();
  render();
}

function hitMonster(mid) {
  const h = hero(state.selected);
  const m = state.monsters.find(x => x.id === mid);
  if (!usable(h) || h.roll.action !== 'Damage' || !canReach(h, m)) return;
  const dmg = h.roll.value;
  m.hp = Math.max(0, m.hp - dmg);
  h.used = true;
  state.hits = { [m.id]: dmg };
  log(`${h.name} hits ${m.label} ${m.name} for ${dmg}.`);
  if (m.hp === 0) log(`${m.label} ${m.name} is down.`);
  afterUse();
}

function useOnHero(targetId) {
  const h = hero(state.selected);
  const t = hero(targetId);
  if (!usable(h) || !t || t.dead) return;
  const v = h.roll.value;
  if (h.roll.action === 'Shield') {
    t.shield += v;
    log(`${h.name} shields ${t === h ? 'themself' : t.name} for ${v}.`);
  } else if (h.roll.action === 'Heal') {
    const healed = Math.min(v, t.maxHp - t.hp);
    t.hp += healed;
    state.heals = { [t.id]: healed };
    log(`${h.name} heals ${t === h ? 'themself' : t.name} for ${healed}.`);
  }
  if (h.roll.action === 'Untargetable' || sideTags(h.roll).includes('untargetable')) {
    t.untargetable = true;
    log(`${t.name} can't be targeted this turn.`);
    retarget();
  }
  h.used = true;
  afterUse();
}

function cancelSelect() { state.selected = null; render(); }

function openBag() { state.ui = 'bag'; render(); }
function closeBag() { state.ui = null; render(); }

function startUsing(cid) {
  if (!state.bag[cid]) return;
  state.ui = null;
  state.using = cid;
  render();
}

function cancelUsing() { state.using = null; render(); }

function useItemOn(heroId) {
  const c = CONSUMABLES[state.using];
  const h = hero(heroId);
  if (!c || !h || h.dead) return;
  if (c.effect.type === 'heal') {
    const healed = Math.min(c.effect.value, h.maxHp - h.hp);
    h.hp += healed;
    state.heals = { [h.id]: healed };
    log(`${h.name} drinks a ${c.name}: +${healed} HP.`);
  }
  state.bag[state.using]--;
  state.using = null;
  render();
}

function endTurn() {
  state.hits = {};
  state.selected = null;
  for (const m of livingMonsters()) {
    let target = m.intent.targetId && hero(m.intent.targetId);
    if (!target || target.dead || target.untargetable) target = pickTarget(); // swing at someone else
    if (!target) { log(`${m.label} ${m.name} finds no one to hit.`); continue; }
    const raw = m.intent.roll.value;
    const blocked = Math.min(target.shield, raw);
    target.shield -= blocked;
    const dmg = raw - blocked;
    target.hp = Math.max(0, target.hp - dmg);
    state.hits[target.id] = (state.hits[target.id] || 0) + dmg;
    log(`${m.label} ${m.name} hits ${target.name} for ${dmg}${blocked ? ` (${blocked} blocked)` : ''}.`);
    if (target.hp === 0) {
      target.dead = true;
      log(`${target.name} died. Dead stays dead.`);
    }
    if (!livingHeroes().length) break;
  }
  if (!livingHeroes().length) {
    state.phase = 'lost';
    render();
    return;
  }
  // A row that empties out: the backline steps up so it never outnumbers the front.
  fixFormationAfterDeaths();
  state.turn++;
  startTurn();
}

function fixFormationAfterDeaths() {
  let { front, back } = rowCounts();
  while (back > front) {
    const h = livingHeroes().filter(x => x.row === 'back').sort((a, b) => a.pos - b.pos)[0];
    const p = freePos('front');
    if (p == null) break;
    h.row = 'front'; h.pos = p;
    front++; back--;
    log(`${h.name} steps up to the frontline.`);
  }
}

// After a won fight: run the event for this spot (if any), then move on.
function afterWin() {
  const ev = EVENTS.find(e => e.act === state.act && e.afterFight === state.fightInAct);
  if (ev && /choose a hero/i.test(ev.event)) {
    const have = new Set([...state.heroes, ...state.fallen].map(h => h.hero));
    const offer = HERO_POOL.filter(k => !have.has(k));
    state.choice = [];
    while (state.choice.length < 3 && offer.length) state.choice.push(offer.splice(Math.floor(Math.random() * offer.length), 1)[0]);
    if (state.choice.length) { state.phase = 'choose'; return render(); }
  }
  nextFight();
}

function chooseHero(key) {
  // Melee heroes go in front. Ranged/support heroes go back if the backline has room.
  const melee = HEROES[key].levels[1].sides.some(sd => sd.action === 'Damage' && !sd.tags.includes('ranged'));
  const h = makeMember(key, 1, 'front', [...HEROES[key].items]);
  if (seat(h, newcomerRow(!melee))) state.heroes.push(h);
  log(`${h.name} joins the party.`);
  state.choice = [];
  nextFight();
}

function nextFight() {
  state.fight++;
  state.fightInAct++;
  if (state.fightInAct > ACTS[state.act - 1].fights) {
    state.act++;
    state.fightInAct = 1;
    if (state.act > ACTS.length) { state.phase = 'victory'; return render(); }
    log(`Act ${state.act} begins.`);
  }
  setupFight();
}

// ---------- render ----------

// HP as pixel hearts: one heart per point.
function hearts(hp, max) {
  const n = Math.max(0, hp);
  let out = '';
  for (let i = 0; i < max; i++) out += `<i class="ht ${i < n ? 'full' : ''}"></i>`;
  return `<div class="hearts" title="${n}/${max} HP" aria-label="${n} of ${max} HP">${out}</div>`;
}

function hpBar(hp, max) {
  const pct = Math.max(0, Math.round((hp / max) * 100));
  return `<div class="hp"><div class="hp-fill" style="width:${pct}%"></div><span class="hp-num">${hp}/${max}</span></div>`;
}

function aimVisible(m) { return m.hp > 0 && m.intent && !state.hidden.has(m.id) && state.phase !== 'formation'; }

const MONSTER_COLORS = { Grunt: '#7a4a32', Elite: '#9a6a1c', Boss: '#8a1f1f' };

function monsterHtml(m) {
  const dead = m.hp <= 0;
  const target = m.intent && hero(m.intent.targetId);
  const a = selectedAction();
  const canHit = state.phase === 'assign' && !state.rolling && a && a.target === 'monster' && canReach(hero(state.selected), m);
  const hit = state.hits[m.id];
  const shown = aimVisible(m);
  let intent = '';
  if (dead) intent = 'Defeated';
  else if (state.phase === 'formation') intent = `Hits with ${diceLabel(m)}`;
  else if (!shown) intent = 'Rolling…';
  else if (!target) intent = 'No one to hit';
  else intent = `Hits <b>${target.name}</b> for <b>${m.intent.roll.value}</b>`;
  const die = shown
    ? `<div class="die badge m-die" data-die="${m.id}">${m.intent.roll.value}</div>`
    : `<div class="die badge ${dead ? 'is-empty' : 'is-pending'}" data-die="${m.id}">${state.phase === 'formation' || dead ? '' : '·'}</div>`;
  return `
    <button class="monster ${dead ? 'is-dead' : ''} ${canHit ? 'is-target' : ''} ${hit ? 'is-hit' : ''}"
            data-action="hit" data-id="${m.id}" ${canHit ? '' : 'disabled'} aria-label="${m.label} ${m.name}">
      <div class="m-top">
        <div class="pf-wrap">${portraitHtml({ name: m.name, color: MONSTER_COLORS[m.type] || MONSTER_COLORS.Grunt, kind: 'is-monster' })}${die}</div>
        <div class="m-info">
          <div class="m-row">${m.row === 'back' ? 'Back row' : 'Front row'}${m.type && m.type !== 'Grunt' ? ` · <span class="m-type">${m.type}</span>` : ''}</div>
          <div class="m-name">${m.name}</div>
        </div>
        <div class="m-label">${m.label}</div>
      </div>
      ${hearts(m.hp, m.maxHp)}
      <div class="m-intent">${intent}</div>
      ${hit ? `<div class="float">-${hit}</div>` : ''}
    </button>`;
}

// Face token. Uses art if there is any, otherwise an initial on the character's color.
// Accepts a party member ({hero}) or a plain look ({name, color, portrait, kind}).
function portraitHtml(u, big) {
  const def = u.hero ? HEROES[u.hero] : u;
  const inner = def.portrait
    ? `<img src="${def.portrait}" alt="">`
    : `<span>${def.name.startsWith('Hero ') ? def.name.slice(5) : def.name[0]}</span>`;
  const kind = u.kind || (def.category === 'Special pawn' ? 'is-special' : def.category === 'Pawn' ? 'is-pawn' : 'is-hero');
  return `<div class="portrait ${big ? 'big' : ''} ${kind}" style="--pc:${def.color}">${inner}</div>`;
}

function kindClass(h) { return h.category === 'Hero' ? 'is-hero' : h.category === 'Special pawn' ? 'is-special' : 'is-pawn'; }
function roleLine(h) { return h.pawn ? h.category : `${h.role} · L${h.level}`; }

function dieBadge(h) {
  const r = h.roll;
  if (state.phase === 'formation') return `<div class="die badge is-empty" data-die="${h.id}">${h.die}</div>`;
  if (!r || state.hidden.has(h.id)) return `<div class="die badge ${state.hidden.has(h.id) ? 'is-pending' : 'is-empty'}" data-die="${h.id}">${state.hidden.has(h.id) ? '·' : ''}</div>`;
  const act = ACTIONS[r.action];
  const reach = outOfReach(h) && state.phase === 'assign' ? ' is-noreach' : '';
  const tip = r.action === 'Recruit' ? `Recruit ${r.pool}` : `${r.action}${r.value ? ' ' + r.value : ''}${r.text ? ' (' + r.text + ')' : ''}${isRanged(r) ? ', ranged' : ''}${reach ? ': can\'t reach from the back' : ''}`;
  return `<div class="die badge${reach}" title="${tip}" data-die="${h.id}" style="background:${r.thrown.some(t => t.bonus) ? '#d6a23f' : act.color};color:${act.ink}">${r.action === 'Blank' ? '–' : NO_NUMBER[r.action] || r.value}</div>`;
}

function heroHtml(h) {
  const formation = state.phase === 'formation';
  const canMove = formation || (state.phase === 'intent' && !state.rolling && !state.using);
  const info = `<button class="info-btn" data-action="card" data-id="${h.id}" aria-label="Open ${h.name}'s card">i</button>`;
  const drag = canMove ? `data-drag="${h.id}" data-cell="${h.row}:${h.pos}"` : '';
  if (h.dead) {
    return `<div class="slot hero ${kindClass(h)} is-dead" aria-label="${h.name} dead">
      <div class="h-name">${h.name}</div>
      <div class="pf-wrap">${portraitHtml(h)}<div class="tomb">✝</div></div>
      <div class="h-dead">dead</div>
    </div>`;
  }
  const r = h.roll;
  const usingItem = !!state.using;
  const busy = state.rolling;
  const rolling = state.phase === 'rolling' && !usingItem && !busy;
  const assign = state.phase === 'assign' && !usingItem && !busy;
  const a = selectedAction();
  const targeting = assign && a && a.target === 'hero';
  const showRoll = r && !state.hidden.has(h.id) && !formation;
  const aimers = state.monsters.filter(m => aimVisible(m) && m.intent.targetId === h.id);
  const cls = [
    'slot', 'hero', kindClass(h),
    h.locked && state.phase === 'rolling' ? 'is-locked' : '',
    h.used ? 'is-used' : '',
    state.selected === h.id ? 'is-selected' : '',
    state.hits[h.id] ? 'is-hit' : '',
    usingItem || targeting ? 'is-healable' : '',
    canMove ? 'is-movable' : '',
    h.untargetable ? 'is-untargetable' : '',
    aimers.length ? 'is-aimed' : '',
  ].join(' ');
  let action = '', enabled = false;
  if (canMove) { action = 'swap'; enabled = true; }
  else if (usingItem) { action = 'use'; enabled = true; }
  else if (rolling) { action = 'lock'; enabled = !!r && (!h.pawn || RULES.pawnsCanReroll); }
  else if (assign) { action = 'tap'; enabled = targeting || usable(h); }
  if (!enabled && !busy) { action = 'card'; enabled = true; } // nothing to do with this one: a tap opens their card
  return `
    <div class="${cls}" ${drag} data-unit="${h.id}">
      <button class="h-body" data-action="${action}" data-id="${h.id}" ${enabled ? '' : 'disabled'}
              aria-label="${h.name}${showRoll ? `, ${r.action} ${r.value}` : ''}">
        <div class="h-name">${h.name}</div>
        <div class="pf-wrap">${portraitHtml(h)}${dieBadge(h)}</div>
        ${hearts(h.hp, h.maxHp)}
        ${h.shield || h.untargetable ? `<div class="h-foot">
          ${h.shield ? `<span class="h-shield" title="Shield: blocks ${h.shield} damage">◆${h.shield}</span>` : ''}
          ${h.untargetable ? '<span class="h-untarget" title="Can\'t be attacked this turn">⊘</span>' : ''}
        </div>` : ''}
      </button>
      ${info}
      ${(h.items || []).map((it, k) => `<span class="item-gem" style="--k:${k}" tabindex="0" aria-label="${ITEMS[it].name}: ${ITEMS[it].desc}">◆<span class="tip"><b>${ITEMS[it].name}</b>${ITEMS[it].desc}</span></span>`).join('')}
      ${aimers.length ? `<div class="aim-tag">${aimers.map(m => `<b>${m.label}</b>`).join('')}</div>` : ''}
      ${state.hits[h.id] != null ? `<div class="float">-${state.hits[h.id]}</div>` : ''}
      ${state.heals[h.id] != null ? `<div class="float heal">+${state.heals[h.id]}</div>` : ''}
      ${h.locked && state.phase === 'rolling' ? '<div class="lock-tag">kept</div>' : ''}
    </div>`;
}

const SIDE_HELP = {
  Untargetable: 'Pick someone: they can\'t be attacked this turn.',
  Recruit: 'A pawn from this pool joins (sometimes a special one).',
  Damage: '',
};

// The hero's full card: illustration, level, and every side of their die.
function cardHtml() {
  if (!state.ui || !state.ui.card) return '';
  const h = hero(state.ui.card);
  if (!h) return '';
  const def = HEROES[h.hero];
  const levels = h.pawn ? `<span class="lvl is-on">${h.category}</span>` : [1, 2, 3].map(l => `<span class="lvl ${l === h.level ? 'is-on' : ''} ${def.levels[l] ? '' : 'is-todo'}">L${l}</span>`).join('');
  const sides = h.sides.map((sd, i) => {
    const a = ACTIONS[sd.action];
    const tags = (sd.tags || []).map(t => `<div class="side-tag" title="${TAGS[t].desc}">${TAGS[t].label}: <span class="muted">${TAGS[t].desc}</span></div>`).join('');
    const name = sd.action === 'Recruit' ? `Recruit ${sd.pool} member` : NO_NUMBER[sd.action] || sd.action === 'Blank' ? sd.action : `${sd.action} ${sd.value}`;
    return `<li class="side">
      <div class="side-n">${i + 1}</div>
      <div class="die mini" style="background:${a.color};color:${a.ink}">${sd.action === 'Blank' ? '–' : NO_NUMBER[sd.action] || sd.value}</div>
      <div class="side-text"><b>${name}</b>${tags}${SIDE_HELP[sd.action] ? `<div class="side-tag"><span class="muted">${SIDE_HELP[sd.action]}</span></div>` : ''}</div>
    </li>`;
  }).join('');
  const next = def.levels[h.level + 1];
  return `<div class="overlay" data-action="closeCard"><div class="panel sheet card" data-stop>
    <div class="card-art" style="--pc:${def.color}">${portraitHtml(h, true)}</div>
    <div class="card-title"><h2>${h.name}</h2><div class="levels">${levels}</div></div>
    <p class="card-meta">${h.pawn ? `${h.category} · pool ${def.pool} · can't reroll` : h.role} · ${h.hp}/${h.maxHp} HP · ${diceLabel(h)} · ${h.row}line${h.items.length ? ' · ' + h.items.map(i => ITEMS[i].name).join(', ') : ''}</p>
    <ul class="sides">${sides}</ul>
    ${def.notes[h.level] ? `<p class="card-next">${def.notes[h.level]}</p>` : ''}
    ${h.level < 3 && !h.pawn ? `<p class="muted card-next">Level ${h.level + 1}: ${next ? `ready (${next.hp} HP, ${next.die})` : 'not designed yet'}.</p>` : ''}
    <button class="btn" data-action="closeCard">Close</button>
  </div></div>`;
}

// Formation: the full 6x2 board, drag anyone to any cell (or tap to switch rows).
// In a fight: only the used cells, packed, so 3-2 shows 3 columns, not 6.
const PF_SIZES = { 3: 60, 4: 50, 5: 42, 6: 36 };
function partyHtml() {
  const formation = state.phase === 'formation';
  const inRow = r => state.heroes.filter(h => h.row === r).sort((a, b) => a.pos - b.pos);
  const front = inRow('front'), back = inRow('back');
  const cols = formation ? ROW_SIZE : Math.max(3, front.length, back.length);
  const c = rowCounts();
  const row = (name, list, label, n) => {
    const cells = formation
      ? Array.from({ length: ROW_SIZE }, (_, p) => { const h = list.find(x => x.pos === p); return h ? heroHtml(h) : `<div class="slot empty cell" data-cell="${name}:${p}"></div>`; }).join('')
      : list.length ? list.map(heroHtml).join('') : '<div class="slot empty">empty</div>';
    return `
    <div class="row-wrap">
      <div class="row-label">${label} <span class="muted">${n}</span></div>
      <div class="row ${cols >= 5 ? 'is-compact' : ''}" data-cell="${name}:any" style="grid-template-columns: repeat(${cols}, minmax(0, 1fr)); --pf:${PF_SIZES[cols] || 36}px">${cells}</div>
    </div>`;
  };
  return row('front', front, 'Frontline', c.front) + row('back', back, 'Backline', c.back);
}

function itemsBtn(disabled) {
  const n = Object.values(state.bag).reduce((a, b) => a + b, 0);
  return `<button class="btn" data-action="bag" ${disabled ? 'disabled' : ''}>Items <span class="pill">${n}</span></button>`;
}

function controlsHtml() {
  if (state.phase === 'formation') {
    const problem = formationProblem();
    const c = rowCounts();
    return `
      <p class="hint ${problem ? 'warn' : ''}">${problem || `Drag anyone to a spot, or tap to switch rows. Melee only hits from the front. Formation ${c.front}-${c.back}.`}</p>
      <div class="btns"><button class="btn primary" data-action="fight" ${problem ? 'disabled' : ''}>Fight</button></div>`;
  }
  if (state.phase === 'intent' && !state.rolling) {
    return `
      <p class="hint ${state.warn ? 'warn' : ''}">${state.warn || 'Tap or drag to rearrange, then Roll.'}</p>
      <div class="btns">${itemsBtn()}<button class="btn primary" data-action="roll">Roll</button></div>`;
  }
  if (state.using) {
    return `
      <p class="hint">Tap a hero to use the ${CONSUMABLES[state.using].name}.</p>
      <div class="btns"><button class="btn" data-action="cancel">Cancel</button></div>`;
  }
  if (state.rolling) {
    return `
      <p class="hint">${state.phase === 'intent' ? 'Monsters are rolling…' : 'Rolling…'}</p>
      <div class="btns">${itemsBtn(true)}<button class="btn" disabled>Reroll</button><button class="btn primary" disabled>Use dice</button></div>`;
  }
  if (state.phase === 'rolling') {
    return `
      <p class="hint">Tap a hero to keep their die, then reroll the rest.</p>
      <div class="btns">
        ${itemsBtn()}
        <button class="btn" data-action="reroll" ${state.rerolls ? '' : 'disabled'}>Reroll <span class="pill">${state.rerolls}</span></button>
        <button class="btn primary" data-action="done">Use dice</button>
      </div>`;
  }
  if (state.phase === 'assign') {
    const h = hero(state.selected);
    const left = livingHeroes().filter(usable).length;
    let hint = 'Tap a hero\'s die to use it.';
    if (h) {
      const verb = {
        Damage: `Tap a monster to hit it for ${h.roll.value}${isRanged(h.roll) ? ' (ranged, any row)' : ' (front row)'}.`,
        Shield: `Tap someone to shield them for ${h.roll.value}.`,
        Heal: `Tap someone to heal them for ${h.roll.value}.`,
        Untargetable: 'Tap someone: monsters can\'t attack them this turn.',
        Recruit: `Tap ${h.name} again to recruit from ${h.roll.pool}.`,
      };
      hint = `${short(h)}: ${verb[h.roll.action]}`;
    }
    return `
      <p class="hint">${hint} <span class="muted">${left} left.</span></p>
      <div class="btns">
        ${itemsBtn()}
        ${h ? '<button class="btn" data-action="deselect">Pick another</button>' : ''}
        <button class="btn primary" data-action="end">End turn</button>
      </div>`;
  }
  return '';
}

function bagHtml() {
  if (state.ui !== 'bag') return '';
  const canUse = state.phase === 'rolling' || state.phase === 'assign' || state.phase === 'intent';
  const consumables = Object.entries(CONSUMABLES).map(([id, c]) => {
    const n = state.bag[id] || 0;
    return `<li class="bag-item">
      <div class="bag-icon">${c.icon}</div>
      <div class="bag-text"><b>${c.name}</b> <span class="muted">×${n}</span><br><span class="muted">${c.desc}</span></div>
      <button class="btn small primary" data-action="useItem" data-id="${id}" ${n && canUse ? '' : 'disabled'}>Use</button>
    </li>`;
  }).join('');
  const equipped = state.heroes.filter(h => h.items.length).map(h => h.items.map(i => `
    <li class="bag-item">
      <div class="bag-icon equip">◆</div>
      <div class="bag-text"><b>${ITEMS[i].name}</b> <span class="muted">on ${h.name}${h.dead ? ' (dead)' : ''}</span><br><span class="muted">${ITEMS[i].desc}</span></div>
    </li>`).join('')).join('');
  return `<div class="overlay" data-action="closeBag"><div class="panel sheet" data-stop>
    <h2>Items</h2>
    <div class="bag-label">Bag</div>
    <ul class="bag">${consumables}</ul>
    ${equipped ? `<div class="bag-label">Equipped</div><ul class="bag">${equipped}</ul>` : ''}
    <button class="btn" data-action="closeBag">Close</button>
  </div></div>`;
}

function overlayHtml() {
  if (state.phase === 'won') {
    const fallen = state.heroes.filter(h => h.dead).length;
    return `<div class="overlay"><div class="panel">
      <h2>Fight won</h2>
      <p>${fallen ? `${fallen} fallen stay dead. ` : ''}The rest heal to full.</p>
      <button class="btn primary" data-action="next">Continue</button>
    </div></div>`;
  }
  if (state.phase === 'choose') {
    const opts = state.choice.map(k => {
      const d = HEROES[k], lv = d.levels[1];
      const sides = lv.sides.map(sd => { const a = ACTIONS[sd.action]; return `<span class="die mini" style="background:${a.color};color:${a.ink}">${sd.action === 'Blank' ? '–' : NO_NUMBER[sd.action] || sd.value}</span>`; }).join('');
      return `<button class="pick" data-action="choose" data-id="${k}">
        ${portraitHtml({ hero: k })}
        <div class="pick-text"><b>${d.name}</b> <span class="muted">${d.role} · ${lv.hp} HP · ${lv.die}${d.items.length ? ' · ' + d.items.map(i => ITEMS[i].name).join(', ') : ''}</span>
        <div class="pick-sides">${sides}</div></div>
      </button>`;
    }).join('');
    return `<div class="overlay"><div class="panel sheet">
      <h2>Choose a hero</h2>
      <p class="muted">One of them joins the party for the rest of the run.</p>
      <div class="picks">${opts}</div>
    </div></div>`;
  }
  if (state.phase === 'victory') {
    return `<div class="overlay"><div class="panel">
      <h2>Run complete</h2>
      <p>All ${ACTS.length} acts cleared with ${livingHeroes().length} still standing.</p>
      <button class="btn primary" data-action="restart">New run</button>
    </div></div>`;
  }
  if (state.phase === 'lost') {
    return `<div class="overlay"><div class="panel">
      <h2>Party wiped</h2>
      <p>You made it to act ${state.act}, fight ${state.fightInAct}.</p>
      <button class="btn primary" data-action="restart">New run</button>
    </div></div>`;
  }
  return '';
}

function render() {
  const alive = livingHeroes().length;
  $('top').innerHTML = `
    <div class="brand">LadianDice</div>
    <div class="meta">Act <b>${state.act}</b> · Fight <b>${state.fightInAct}/${ACTS[Math.min(state.act, ACTS.length) - 1].fights}</b> · Turn <b>${state.turn}</b> · <b>${alive}/${PARTY_MAX}</b></div>`;
  $('monsters').innerHTML = state.monsters.map(monsterHtml).join('');
  $('party').innerHTML = partyHtml();
  $('controls').innerHTML = controlsHtml();
  $('overlays').innerHTML = overlayHtml() + bagHtml() + cardHtml();

  drawAims();
}

// Dotted line from each monster to whoever it's going to hit.
function drawAims() {
  const svg = $('aims');
  const box = $app.getBoundingClientRect();
  svg.setAttribute('width', box.width);
  svg.setAttribute('height', $app.scrollHeight);
  if (state.phase === 'formation' || state.phase === 'won' || state.phase === 'lost') { svg.innerHTML = ''; return; }
  const paths = [];
  for (const m of state.monsters) {
    if (!aimVisible(m)) continue;
    const from = document.querySelector(`[data-die="${m.id}"]`);
    const to = document.querySelector(`[data-unit="${m.intent.targetId}"] .portrait`);
    if (!from || !to) continue;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const x1 = a.left + a.width / 2 - box.left, y1 = a.bottom - box.top;
    const x2 = b.left + b.width / 2 - box.left, y2 = b.top - box.top;
    const bend = (x2 - x1) * 0.25;
    paths.push(`<path d="M${x1},${y1} C${x1 + bend},${y1 + 60} ${x2 - bend},${y2 - 80} ${x2},${y2 - 4}" />`);
  }
  svg.innerHTML = `<defs><marker id="aim-head" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#d2483a"/></marker></defs>` +
    `<g class="aim-lines">${paths.join('')}</g>`;
}
window.addEventListener('resize', () => drawAims());

// ---------- drag and drop (formation) ----------
let drag = null, dragEndAt = 0;
$app.addEventListener('pointerdown', e => {
  const canMove = state.phase === 'formation' || (state.phase === 'intent' && !state.rolling && !state.using);
  if (!canMove || e.target.closest('.info-btn, .item-gem')) return;
  const el = e.target.closest('[data-drag]');
  if (el) drag = { id: el.dataset.drag, el, x: e.clientX, y: e.clientY, ghost: null };
});
window.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    const r = drag.el.getBoundingClientRect();
    drag.ghost = drag.el.cloneNode(true);
    drag.ghost.classList.add('drag-ghost');
    Object.assign(drag.ghost.style, { width: r.width + 'px', height: r.height + 'px' });
    drag.dx = drag.x - r.left; drag.dy = drag.y - r.top;
    document.body.appendChild(drag.ghost);
    drag.el.classList.add('is-dragging');
  }
  e.preventDefault();
  drag.ghost.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy}px) rotate(-3deg) scale(1.05)`;
  document.querySelectorAll('.is-over').forEach(c => c.classList.remove('is-over'));
  const under = document.elementFromPoint(e.clientX, e.clientY);
  const cell = under && under.closest('[data-cell]');
  if (cell) cell.classList.add('is-over');
  drag.cell = cell ? cell.dataset.cell : null;
}, { passive: false });
window.addEventListener('pointerup', () => {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (!d.ghost) return; // just a tap: the click handler does it
  d.ghost.remove();
  dragEndAt = performance.now();
  if (d.cell) { const [row, pos] = d.cell.split(':'); moveTo(d.id, row, pos === 'any' ? 'any' : Number(pos)); }
  else render();
});

$app.addEventListener('click', e => {
  if (performance.now() - dragEndAt < 400 && e.target.closest('[data-cell]')) return; // the end of a drag isn't a tap
  const el = e.target.closest('[data-action], [data-stop]');
  if (!el || el.disabled || el.hasAttribute('data-stop')) return; // taps inside the bag panel don't close it
  const id = el.dataset.id;
  state.hits = {}; state.heals = {}; // old damage numbers shouldn't replay on every tap
  switch (el.dataset.action) {
    case 'swap': return swapRow(id);
    case 'fight': return startFight();
    case 'roll': return rollParty();
    case 'card': state.ui = { card: id }; return render();
    case 'closeCard': state.ui = null; return render();
    case 'bag': return openBag();
    case 'closeBag': return closeBag();
    case 'useItem': return startUsing(id);
    case 'use': return useItemOn(id);
    case 'cancel': return cancelUsing();
    case 'lock': return toggleLock(id);
    case 'reroll': return reroll();
    case 'done': return doneRolling();
    case 'tap': return tapHero(id);
    case 'deselect': return cancelSelect();
    case 'hit': return hitMonster(id);
    case 'end': return endTurn();
    case 'next': return afterWin();
    case 'choose': return chooseHero(id);
    case 'restart': return newRun();
  }
});

newRun();
