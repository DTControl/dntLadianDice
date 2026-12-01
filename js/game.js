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
  <ol class="log" id="log"></ol>
  <section class="party" id="party"></section>
  <footer class="controls" id="controls"></footer>
  <div id="overlays"></div>`;
Tray.init(document.getElementById('tray'));

const $ = id => document.getElementById(id);
const short = h => h.tag;
let pawnCount = {};

// A party member: a hero at one level, or a pawn, with their own HP and row.
// Pawns can appear many times, so they get a number: "SGE Member 2".
function makeMember(heroKey, level, row, items = []) {
  const def = HEROES[heroKey];
  const lv = def.levels[level];
  const pawn = def.category !== 'Hero';
  const n = pawn ? (pawnCount[heroKey] = (pawnCount[heroKey] || 0) + 1) : 0;
  return {
    id: n ? `${heroKey}${n}` : heroKey, hero: heroKey, level, category: def.category, pawn,
    name: n ? `${def.name} ${n}` : def.name, tag: n ? `${def.tag}${n}` : def.tag, role: def.role,
    die: lv.die, sides: lv.sides, mods: lv.mods, maxHp: lv.hp, hp: lv.hp, row, items,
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

// ---------- setup ----------

function newRun() {
  state.fight = 1;
  state.act = 1;
  state.fightInAct = 1;
  pawnCount = {};
  // Laedina in the back (her damage is Ranged), the starter pawns in front.
  const start = keyOf(RULES.startingHero);
  state.heroes = [makeMember(start, 1, 'back', [...HEROES[start].items])];
  for (let i = 0; i < RULES.startingPawns; i++) state.heroes.push(makeMember(drawFromPool('Starter'), 1, 'front'));
  state.log = [];
  state.bag = { ...STARTING_BAG };
  state.ui = null;
  state.using = null;
  setupFight();
}

function setupFight() {
  // Dead heroes stay dead. Living heroes heal to full between fights.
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
  h.row = h.row === 'front' ? 'back' : 'front';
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
  throwDice([], livingMonsters(), []);
}

function rollParty() {
  state.phase = 'rolling';
  for (const h of livingHeroes()) h.roll = rollHero(h);
  // Nothing to reroll without a living hero (pawns can't reroll): go straight to using dice.
  if (!canReroll()) state.rerolls = 0;
  throwDice(livingHeroes(), [], []);
}

function canReroll() { return livingHeroes().some(h => !h.pawn || RULES.pawnsCanReroll); }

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

function heroDiceKeys(h) { return h.roll ? h.roll.thrown.map((_, i) => `${h.id}:${i}`) : []; }

// Throw dice into the tray. `kept` heroes' dice stay where they landed.
function throwDice(heroes, monsters, kept) {
  const throws = [];
  for (const h of heroes) {
    h.roll.thrown.forEach((t, i) => throws.push({
      key: `${h.id}:${i}`, zone: h.pawn ? 'pawn' : 'hero', dieKey: h.die, value: t.side, label: short(h),
      faces: heroFaces(h).map(f => (t.bonus ? { ...f, bg: '#d6a23f' } : f)),
    }));
  }
  for (const m of monsters) {
    throws.push({ key: `${m.id}:0`, zone: 'monster', dieKey: m.die, value: m.intent.roll.side, label: m.label, faces: monsterFaces(m) });
  }
  const keep = [
    ...kept.flatMap(heroDiceKeys),
    ...(monsters.length ? [] : livingMonsters().map(m => `${m.id}:0`)), // on a reroll monster dice stay
  ];
  state.rolling = true;
  render();
  Tray.roll(throws, keep).then(() => {
    state.rolling = false;
    if (state.phase === 'rolling' && state.rerolls === 0) return doneRolling();
    render();
  });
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
  throwDice(toRoll, [], livingHeroes().filter(h => h.locked || !rerollable(h)));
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
    const { front, back } = rowCounts();
    const row = back + 1 <= front && back < ROW_SIZE ? 'back' : 'front';
    const r = makeMember(drawFromPool(pool), 1, row);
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
    const h = livingHeroes().find(x => x.row === 'back');
    h.row = 'front';
    front++; back--;
    log(`${h.name} steps up to the frontline.`);
  }
}

// After a won fight: run the event for this spot (if any), then move on.
function afterWin() {
  const ev = EVENTS.find(e => e.act === state.act && e.afterFight === state.fightInAct);
  if (ev && /choose a hero/i.test(ev.event)) {
    const have = new Set(state.heroes.map(h => h.hero));
    const offer = HERO_POOL.filter(k => !have.has(k));
    state.choice = [];
    while (state.choice.length < 3 && offer.length) state.choice.push(offer.splice(Math.floor(Math.random() * offer.length), 1)[0]);
    if (state.choice.length) { state.phase = 'choose'; return render(); }
  }
  nextFight();
}

function chooseHero(key) {
  const { front, back } = rowCounts();
  // Melee heroes go in front. Ranged/support heroes go back if the backline has room.
  const melee = HEROES[key].levels[1].sides.some(sd => sd.action === 'Damage' && !sd.tags.includes('ranged'));
  const row = !melee && back + 1 <= front ? 'back' : 'front';
  const h = makeMember(key, 1, row, [...HEROES[key].items]);
  state.heroes.push(h);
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

function hpBar(hp, max) {
  const pct = Math.max(0, Math.round((hp / max) * 100));
  return `<div class="hp"><div class="hp-fill" style="width:${pct}%"></div><span class="hp-num">${hp}/${max}</span></div>`;
}

function monsterHtml(m) {
  const dead = m.hp <= 0;
  const target = m.intent && hero(m.intent.targetId);
  const a = selectedAction();
  const canHit = state.phase === 'assign' && !state.rolling && a && a.target === 'monster' && canReach(hero(state.selected), m);
  const hit = state.hits[m.id];
  let intent = '';
  if (dead) intent = 'Defeated';
  else if (state.phase === 'formation') intent = `Hits with ${diceLabel(m)}`;
  else if (state.rolling && state.phase === 'intent') intent = 'Rolling…';
  else if (m.intent && !target) intent = 'No one to hit';
  else if (target) intent = `Will hit <b>${target.name}</b> for <b>${m.intent.roll.value}</b> <span class="muted">(${diceLabel(m)})</span>`;
  return `
    <button class="monster ${dead ? 'is-dead' : ''} ${canHit ? 'is-target' : ''} ${hit ? 'is-hit' : ''}"
            data-action="hit" data-id="${m.id}" ${canHit ? '' : 'disabled'} aria-label="${m.label} ${m.name}">
      <div class="m-label">${m.label}</div>
      <div class="m-row">${m.row === 'back' ? 'Back row' : 'Front row'}</div>
      <div class="m-name">${m.name}${m.type && m.type !== 'Grunt' ? ` <span class="m-type">${m.type}</span>` : ''}</div>
      ${hpBar(m.hp, m.maxHp)}
      <div class="m-intent">${intent}</div>
      ${hit ? `<div class="float">-${hit}</div>` : ''}
    </button>`;
}

// Small face card. Uses the hero's art if there is any, otherwise their initial on their color.
function portraitHtml(h, big) {
  const def = HEROES[h.hero];
  const inner = def.portrait
    ? `<img src="${def.portrait}" alt="">`
    : `<span>${def.name.startsWith('Hero ') ? def.name.slice(5) : def.name[0]}</span>`;
  const kind = def.category === 'Hero' ? '' : def.category === 'Special pawn' ? 'is-special' : 'is-pawn';
  return `<div class="portrait ${big ? 'big' : ''} ${kind}" style="--pc:${def.color}">${inner}</div>`;
}

function kindClass(h) { return h.category === 'Hero' ? 'is-hero' : h.category === 'Special pawn' ? 'is-special' : 'is-pawn'; }
function roleLine(h) { return h.pawn ? h.category : `${h.role} · L${h.level}`; }

function heroHtml(h) {
  const cardBtn = `<button class="card-btn" data-action="card" data-id="${h.id}" aria-label="Open ${h.name}'s card">${portraitHtml(h)}</button>`;
  const head = `<div class="h-head"><div class="h-name">${h.name}</div><div class="h-role">${roleLine(h)}</div></div>`;
  if (h.dead) {
    return `<div class="slot hero ${kindClass(h)} is-dead" aria-label="${h.name} dead">
      ${head}${cardBtn}
      <div class="h-body"><div class="tomb">✝</div><div class="h-dead">dead</div></div>
    </div>`;
  }
  const r = h.roll;
  const formation = state.phase === 'formation';
  const usingItem = !!state.using;
  const busy = state.rolling;
  const rolling = state.phase === 'rolling' && !usingItem && !busy;
  const assign = state.phase === 'assign' && !usingItem && !busy;
  const a = selectedAction();
  const targeting = assign && a && a.target === 'hero';
  const pending = busy && state.phase === 'rolling' && !h.locked && r;
  const act = r && ACTIONS[r.action];
  const cls = [
    'slot', 'hero', kindClass(h),
    h.locked && state.phase === 'rolling' ? 'is-locked' : '',
    h.used ? 'is-used' : '',
    state.selected === h.id ? 'is-selected' : '',
    state.hits[h.id] ? 'is-hit' : '',
    usingItem || targeting ? 'is-healable' : '',
    formation ? 'is-movable' : '',
    h.untargetable ? 'is-untargetable' : '',
    state.monsters.some(m => m.hp > 0 && m.intent && m.intent.targetId === h.id && state.phase !== 'formation' && !(state.rolling && state.phase === 'intent')) ? 'is-aimed' : '',
  ].join(' ');
  let action = '', enabled = false;
  if (formation) { action = 'swap'; enabled = true; }
  else if (usingItem) { action = 'use'; enabled = true; }
  else if (rolling) { action = 'lock'; enabled = !!r && (!h.pawn || RULES.pawnsCanReroll); }
  else if (assign) { action = 'tap'; enabled = targeting || usable(h); }
  const itemNames = (h.items || []).map(i => ITEMS[i].name);
  const showDie = r && !pending && !formation;
  const tags = r ? sideTags(r).map(t => TAGS[t].label).join(' · ') : '';
  const aimedBy = state.monsters.filter(m => m.hp > 0 && m.intent && m.intent.targetId === h.id).map(m => m.label).join('');
  return `
    <div class="${cls}">
      ${head}${cardBtn}
      <button class="h-body" data-action="${action}" data-id="${h.id}" ${enabled ? '' : 'disabled'}
              aria-label="${h.name}${showDie ? `, ${r.action} ${r.value}` : ''}">
        ${showDie
          ? `<div class="die" style="background:${r.thrown.some(t => t.bonus) ? '#d6a23f' : act.color};color:${act.ink}">${r.action === 'Blank' ? '–' : NO_NUMBER[r.action] || r.value}</div>
             <div class="h-math">${outOfReach(h) && state.phase === 'assign' ? 'out of reach' : r.action === 'Recruit' ? `Recruit ${r.pool}` : r.action}${r.text ? ' ' + r.text : ''}</div>
             ${tags ? `<div class="h-tags">${tags}</div>` : ''}`
          : `<div class="die ${pending ? 'is-pending' : 'is-empty'}">${formation || !r ? h.die : '·'}</div><div class="h-math">${formation ? diceLabel(h) : !r && state.phase !== 'intent' && state.phase !== 'formation' ? 'joins next turn' : '&nbsp;'}</div>`}
        ${hpBar(h.hp, h.maxHp)}
        <div class="h-foot">
          ${h.shield ? `<span class="h-shield">◆ ${h.shield}</span>` : ''}
          ${h.untargetable ? '<span class="h-untarget">untargetable</span>' : ''}
          ${h.pawn && state.phase === 'rolling' && r && !busy ? '<span class="h-noreroll">no reroll</span>' : ''}
          ${itemNames.length ? `<span class="h-item" title="${ITEMS[h.items[0]].desc}">${itemNames.join(', ')}</span>` : ''}
        </div>
      </button>
      ${aimedBy && state.phase !== 'formation' && !(state.rolling && state.phase === 'intent') ? `<div class="aim-tag">${aimedBy.split('').map(l => `<b>${l}</b>`).join('')}</div>` : ''}
      ${state.hits[h.id] != null ? `<div class="float">-${state.hits[h.id]}</div>` : ''}
      ${state.heals[h.id] != null ? `<div class="float heal">+${state.heals[h.id]}</div>` : ''}
      ${h.locked && state.phase === 'rolling' ? '<div class="lock-tag">kept</div>' : ''}
      ${formation ? `<div class="lock-tag move-tag">${h.row === 'front' ? '↓ back' : '↑ front'}</div>` : ''}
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

// Rows are only as wide as the biggest row, so 3-2 shows 3 columns, not 6.
function partyHtml() {
  const front = state.heroes.filter(h => h.row === 'front');
  const back = state.heroes.filter(h => h.row === 'back');
  const cols = Math.max(3, front.length, back.length);
  const row = (list, label, n) => `
    <div class="row-wrap">
      <div class="row-label">${label} <span class="muted">${n}</span></div>
      <div class="row" style="grid-template-columns: repeat(${cols}, minmax(0, 1fr))">
        ${list.length ? list.map(heroHtml).join('') : '<div class="slot empty">empty</div>'}
      </div>
    </div>`;
  const c = rowCounts();
  return row(front, 'Frontline', c.front) + row(back, 'Backline', c.back);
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
      <p class="hint ${problem ? 'warn' : ''}">${problem || `Tap someone to move them. Melee only hits from the front. Formation ${c.front}-${c.back}.`}</p>
      <div class="btns"><button class="btn primary" data-action="fight" ${problem ? 'disabled' : ''}>Fight</button></div>`;
  }
  if (state.phase === 'intent' && !state.rolling) {
    const aims = livingMonsters().map(m => { const t = hero(m.intent.targetId); return `${m.label} → ${t ? t.name : 'no one'} (${m.intent.roll.value})`; }).join(', ');
    return `
      <p class="hint">${aims}. Your turn.</p>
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
      <p class="hint">Tap a hero to keep their die, then reroll the rest. Pawns can't reroll.</p>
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
  $('log').innerHTML = state.log.map(l => `<li>${l}</li>`).join('');
  $('party').innerHTML = partyHtml();
  $('controls').innerHTML = controlsHtml();
  $('overlays').innerHTML = overlayHtml() + bagHtml() + cardHtml();

  // Show kept / spent / picked dice in the tray too.
  if (state.rolling) return;
  const marks = {};
  for (const h of livingHeroes()) {
    if (!h.roll) continue;
    const m = h.used ? 'used' : state.selected === h.id ? 'selected' : h.locked && state.phase === 'rolling' ? 'kept' : '';
    h.roll.thrown.forEach((t, i) => { marks[`${h.id}:${i}`] = t.kept ? m : 'dropped'; });
  }
  for (const m of state.monsters) marks[`${m.id}:0`] = m.hp <= 0 ? 'used' : 'monster';
  Tray.mark(marks);
}

$app.addEventListener('click', e => {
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
