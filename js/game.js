// LadianDice — game state, turn flow and rendering.
// Turn: roll all hero dice -> lock/reroll (2 rerolls) -> assign each die to a monster -> end turn -> monsters hit.

const state = {
  fight: 1,
  turn: 1,
  phase: 'rolling', // rolling | assign | won | lost
  heroes: [],
  monsters: [],
  rerolls: REROLLS_PER_TURN,
  selected: null,   // hero id whose die is picked for assigning
  hits: {},         // unit id -> damage taken (for the flash)
  heals: {},        // unit id -> HP healed (for the flash)
  bag: {},          // consumable id -> count
  ui: null,         // null | 'bag'
  using: null,      // consumable id waiting for a target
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

function log(msg) {
  state.log.unshift(msg);
  state.log.length = Math.min(state.log.length, 2);
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// ---------- setup ----------

function newRun() {
  state.fight = 1;
  state.heroes = STARTING_HEROES.map(h => ({ ...h, hp: h.maxHp, dead: false, roll: null, locked: false, used: false }));
  state.log = [];
  state.bag = { ...STARTING_BAG };
  state.ui = null;
  state.using = null;
  startFight();
}

function startFight() {
  // Dead heroes stay dead. Living heroes heal to full between fights.
  for (const h of state.heroes) if (!h.dead) h.hp = h.maxHp;

  const scale = 1 + 0.2 * (state.fight - 1); // monsters get tougher each fight
  const pool = [...MONSTERS];
  state.monsters = ['A', 'B'].map(label => {
    const m = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const maxHp = Math.round(m.maxHp * scale);
    return { id: 'm' + label, label, name: m.name, die: m.die, mods: m.mods, items: [], maxHp, hp: maxHp, intent: null };
  });
  state.turn = 1;
  log(`Fight ${state.fight}: ${state.monsters.map(m => m.label + ' ' + m.name).join(' and ')} appear.`);
  startTurn();
}

function livingHeroes() { return state.heroes.filter(h => !h.dead); }
function livingMonsters() { return state.monsters.filter(m => m.hp > 0); }

// Front row is hit first. Back row only when no one is left in front.
function pickTarget() {
  const front = livingHeroes().filter(h => h.row === 'front');
  return pick(front.length ? front : livingHeroes());
}

function startTurn() {
  state.phase = 'rolling';
  state.rerolls = REROLLS_PER_TURN;
  state.selected = null;
  for (const h of state.heroes) { h.locked = false; h.used = false; h.roll = null; }
  livingHeroes().forEach(rollHero);
  // Monsters show what they'll do before you act.
  for (const m of livingMonsters()) {
    const t = pickTarget();
    m.intent = { targetId: t.id, roll: rollWithMods(m.die, allMods(m)) };
  }
  throwDice(livingHeroes(), []);
}

function rollHero(h) { h.roll = rollWithMods(h.die, allMods(h)); }

// One physical die per number rolled: Twin Fang throws 2, an exploding die throws an extra one.
function diceKeys(h) { return h.roll.rolls.map((_, i) => `${h.id}:${i}`); }

const DIE_COLORS = {
  d6:    { bg: '#efe8d8', fg: '#1b1b1b' },
  d10:   { bg: '#e2c992', fg: '#1b1b1b' },
  extra: { bg: '#d6a23f', fg: '#1b1b1b' }, // bonus dice from explode / extra rolls
};

// Throw the dice of `heroes` into the tray. Dice of `kept` heroes stay where they landed.
function throwDice(heroes, kept) {
  const throws = heroes.flatMap(h => h.roll.rolls.map((value, i) => ({
    key: `${h.id}:${i}`, dieKey: h.die, value,
    label: h.name.replace('Hero ', 'H'),
    colors: i > 0 ? DIE_COLORS.extra : DIE_COLORS[h.die] || DIE_COLORS.d6,
  })));
  state.rolling = true;
  render();
  Tray.roll(throws, kept.flatMap(diceKeys)).then(() => {
    state.rolling = false;
    if (state.phase === 'rolling' && state.rerolls === 0) return doneRolling();
    render();
  });
}

// ---------- player actions ----------

function toggleLock(id) {
  const h = state.heroes.find(x => x.id === id);
  if (!h || h.dead) return;
  h.locked = !h.locked;
  render();
}

function reroll() {
  if (state.rerolls <= 0) return;
  const toRoll = livingHeroes().filter(h => !h.locked);
  if (!toRoll.length) return;
  toRoll.forEach(rollHero);
  state.rerolls--;
  throwDice(toRoll, livingHeroes().filter(h => h.locked));
}

function doneRolling() {
  state.phase = 'assign';
  const first = livingHeroes()[0];
  state.selected = first ? first.id : null;
  render();
}

function selectDie(id) {
  const h = state.heroes.find(x => x.id === id);
  if (!h || h.dead || h.used) return;
  state.selected = state.selected === id ? null : id;
  render();
}

function hitMonster(mid) {
  const h = state.heroes.find(x => x.id === state.selected);
  const m = state.monsters.find(x => x.id === mid);
  if (!h || !m || m.hp <= 0) return;
  const dmg = h.roll.total;
  m.hp = Math.max(0, m.hp - dmg);
  h.used = true;
  state.selected = null;
  state.hits = { [m.id]: dmg };
  log(`${h.name} hits ${m.label} ${m.name} for ${dmg}${h.roll.rolls.length > 1 ? ' (' + h.roll.text + ')' : ''}.`);
  if (m.hp === 0) log(`${m.label} ${m.name} is down.`);

  if (!livingMonsters().length) {
    state.phase = 'won';
    log(`Fight ${state.fight} won.`);
  } else if (livingHeroes().every(x => x.used)) {
    // Auto-select the next die is not needed; all dice spent -> enemies act.
    return endTurn();
  } else {
    // Auto-pick the next unused die to keep tapping short.
    const next = livingHeroes().find(x => !x.used);
    state.selected = next ? next.id : null;
  }
  render();
}

function openBag() { state.ui = 'bag'; render(); }
function closeBag() { state.ui = null; render(); }

function startUsing(cid) {
  if (!state.bag[cid]) return;
  state.ui = null;
  state.using = cid;
  render();
}

function cancelUsing() { state.using = null; render(); }

function useOn(heroId) {
  const c = CONSUMABLES[state.using];
  const h = state.heroes.find(x => x.id === heroId);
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
  for (const m of livingMonsters()) {
    let target = state.heroes.find(h => h.id === m.intent.targetId);
    if (!target || target.dead) target = pickTarget(); // original target died, swing at someone else
    if (!target) break;
    const dmg = m.intent.roll.total;
    target.hp = Math.max(0, target.hp - dmg);
    state.hits[target.id] = (state.hits[target.id] || 0) + dmg;
    log(`${m.label} ${m.name} hits ${target.name} for ${dmg}.`);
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
  state.turn++;
  startTurn();
}

function nextFight() {
  state.fight++;
  state.hits = {};
  startFight();
}

// ---------- render ----------

function hpBar(hp, max) {
  const pct = Math.max(0, Math.round((hp / max) * 100));
  return `<div class="hp"><div class="hp-fill" style="width:${pct}%"></div><span class="hp-num">${hp}/${max}</span></div>`;
}

function monsterHtml(m) {
  const dead = m.hp <= 0;
  const target = m.intent && state.heroes.find(h => h.id === m.intent.targetId);
  const canHit = state.phase === 'assign' && state.selected && !dead;
  const hit = state.hits[m.id];
  return `
    <button class="monster ${dead ? 'is-dead' : ''} ${canHit ? 'is-target' : ''} ${hit ? 'is-hit' : ''}"
            data-action="hit" data-id="${m.id}" ${canHit ? '' : 'disabled'} aria-label="${m.label} ${m.name}">
      <div class="m-label">${m.label}</div>
      <div class="m-name">${m.name}</div>
      ${hpBar(m.hp, m.maxHp)}
      <div class="m-intent">${dead ? 'Defeated' : target
        ? `Will hit <b>${target.name}</b> for <b>${m.intent.roll.total}</b> <span class="muted">(${diceLabel(m)})</span>`
        : ''}</div>
      ${hit ? `<div class="float">-${hit}</div>` : ''}
    </button>`;
}

function heroHtml(h) {
  if (h.dead) {
    return `<div class="slot hero is-dead" aria-label="${h.name} dead">
      <div class="h-name">${h.name.replace('Hero ', 'H')}</div>
      <div class="tomb">✝</div>
      <div class="h-role">dead</div>
    </div>`;
  }
  const r = h.roll;
  const using = !!state.using;
  const busy = state.rolling;
  const rolling = state.phase === 'rolling' && !using && !busy;
  const assign = state.phase === 'assign' && !using && !busy;
  const pending = busy && !h.locked; // die still in the air
  const cls = [
    'slot', 'hero',
    h.locked && state.phase === 'rolling' ? 'is-locked' : '',
    h.used ? 'is-used' : '',
    state.selected === h.id ? 'is-selected' : '',
    state.hits[h.id] ? 'is-hit' : '',
    r && r.exploded && !pending ? 'is-boom' : '',
    using ? 'is-healable' : '',
  ].join(' ');
  const action = using ? 'use' : rolling ? 'lock' : assign ? 'select' : '';
  const enabled = action && (using || !h.used);
  const itemNames = (h.items || []).map(i => ITEMS[i].name);
  return `
    <button class="${cls}" data-action="${action}" data-id="${h.id}" ${enabled ? '' : 'disabled'}
            aria-label="${h.name}, rolled ${r ? r.total : '-'}">
      <div class="h-name">${h.name.replace('Hero ', 'H')}</div>
      <div class="die die-${h.die} ${pending ? 'is-pending' : ''}">${!r || pending ? '·' : r.total}</div>
      <div class="h-math">${r && !pending && (r.rolls.length > 1 || r.bonus) ? r.text : '&nbsp;'}</div>
      <div class="h-dice">${diceLabel(h)}</div>
      ${hpBar(h.hp, h.maxHp)}
      ${itemNames.length ? `<div class="h-item" title="${ITEMS[h.items[0]].desc}">◆ ${itemNames.join(', ')}</div>` : ''}
      ${state.hits[h.id] ? `<div class="float">-${state.hits[h.id]}</div>` : ''}
      ${state.heals[h.id] != null ? `<div class="float heal">+${state.heals[h.id]}</div>` : ''}
      ${h.locked && state.phase === 'rolling' ? '<div class="lock-tag">kept</div>' : ''}
    </button>`;
}

function rowHtml(row, label) {
  const heroes = state.heroes.filter(h => h.row === row);
  const empty = Math.max(0, ROW_SIZE - heroes.length);
  return `
    <div class="row-wrap">
      <div class="row-label">${label} <span class="muted">${heroes.filter(h => !h.dead).length}/${ROW_SIZE}</span></div>
      <div class="row">
        ${heroes.map(heroHtml).join('')}
        ${'<div class="slot empty" aria-hidden="true"></div>'.repeat(empty)}
      </div>
    </div>`;
}

function itemsBtn() {
  const n = Object.values(state.bag).reduce((a, b) => a + b, 0);
  return `<button class="btn" data-action="bag">Items <span class="pill">${n}</span></button>`;
}

function controlsHtml() {
  if (state.using) {
    return `
      <p class="hint">Tap a hero to use the ${CONSUMABLES[state.using].name}.</p>
      <div class="btns"><button class="btn" data-action="cancel">Cancel</button></div>`;
  }
  if (state.rolling) {
    return `
      <p class="hint">Rolling…</p>
      <div class="btns"><button class="btn" disabled>Items</button><button class="btn" disabled>Reroll</button><button class="btn primary" disabled>Attack</button></div>`;
  }
  if (state.phase === 'rolling') {
    return `
      <p class="hint">Tap a hero to keep their dice, then reroll the rest.</p>
      <div class="btns">
        ${itemsBtn()}
        <button class="btn" data-action="reroll" ${state.rerolls ? '' : 'disabled'}>Reroll <span class="pill">${state.rerolls}</span></button>
        <button class="btn primary" data-action="done">Attack</button>
      </div>`;
  }
  if (state.phase === 'assign') {
    const left = livingHeroes().filter(h => !h.used).length;
    return `
      <p class="hint">${state.selected ? 'Now tap monster A or B.' : 'Tap a die, then a monster.'} ${left} ${left === 1 ? 'die' : 'dice'} left.</p>
      <div class="btns">
        ${itemsBtn()}
        <button class="btn primary" data-action="end">End turn</button>
      </div>`;
  }
  return '';
}

function bagHtml() {
  if (state.ui !== 'bag') return '';
  const canUse = state.phase === 'rolling' || state.phase === 'assign';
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
      <h2>Fight ${state.fight} won</h2>
      <p>${fallen ? `${fallen} fallen ${fallen === 1 ? 'hero stays' : 'heroes stay'} dead. ` : ''}The rest heal to full.</p>
      <button class="btn primary" data-action="next">Next fight</button>
    </div></div>`;
  }
  if (state.phase === 'lost') {
    return `<div class="overlay"><div class="panel">
      <h2>Party wiped</h2>
      <p>You made it to fight ${state.fight}.</p>
      <button class="btn primary" data-action="restart">New run</button>
    </div></div>`;
  }
  return '';
}

const $ = id => document.getElementById(id);

function render() {
  const alive = livingHeroes().length;
  $('top').innerHTML = `
    <div class="brand">LadianDice</div>
    <div class="meta">Fight <b>${state.fight}</b> · Turn <b>${state.turn}</b> · Party <b>${alive}/12</b></div>`;
  $('monsters').innerHTML = state.monsters.map(monsterHtml).join('');
  $('log').innerHTML = state.log.map(l => `<li>${l}</li>`).join('');
  $('party').innerHTML = rowHtml('front', 'Frontline') + rowHtml('back', 'Backline');
  $('controls').innerHTML = controlsHtml();
  $('overlays').innerHTML = overlayHtml() + bagHtml();

  // Show kept / spent / picked dice in the tray too.
  const marks = {};
  for (const h of livingHeroes()) {
    if (!h.roll) continue;
    const m = h.used ? 'used' : state.selected === h.id ? 'selected' : h.locked && state.phase === 'rolling' ? 'kept' : '';
    for (const k of diceKeys(h)) marks[k] = m;
  }
  if (!state.rolling) Tray.mark(marks);
}

$app.addEventListener('click', e => {
  const el = e.target.closest('[data-action], [data-stop]');
  if (!el || el.disabled || el.hasAttribute('data-stop')) return; // taps inside the bag panel don't close it
  const id = el.dataset.id;
  state.hits = {}; state.heals = {}; // old damage numbers shouldn't replay on every tap
  switch (el.dataset.action) {
    case 'bag': return openBag();
    case 'closeBag': return closeBag();
    case 'useItem': return startUsing(id);
    case 'use': return useOn(id);
    case 'cancel': return cancelUsing();
    case 'lock': return toggleLock(id);
    case 'reroll': return reroll();
    case 'done': return doneRolling();
    case 'select': return selectDie(id);
    case 'hit': return hitMonster(id);
    case 'end': return endTurn();
    case 'next': return nextFight();
    case 'restart': return newRun();
  }
});

newRun();
