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

function log(msg) {
  state.log.unshift(msg);
  state.log.length = Math.min(state.log.length, 4);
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
  livingHeroes().forEach((h, i) => rollHero(h, i));
  // Monsters show what they'll do before you act.
  for (const m of livingMonsters()) {
    const t = pickTarget();
    m.intent = { targetId: t.id, roll: rollWithMods(m.die, allMods(m)) };
  }
  render();
}

// Roll a hero's die and remember when the tumble started, so re-renders keep the animation going.
function rollHero(h, order) {
  h.roll = rollWithMods(h.die, allMods(h));
  const sides = maxFace(h.die);
  // Faces you see flying past while it tumbles. The front face is the real result.
  h.roll.faces = [h.roll.rolls[0], ...Array.from({ length: 5 }, () => 1 + Math.floor(Math.random() * sides))];
  h.roll.spin = [720 + Math.floor(Math.random() * 360), 540 + Math.floor(Math.random() * 360) * (Math.random() < 0.5 ? -1 : 1)];
  h.roll.startedAt = performance.now() + order * ROLL_STAGGER_MS;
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
  toRoll.forEach((h, i) => rollHero(h, i));
  state.rerolls--;
  if (state.rerolls === 0) return doneRolling();
  render();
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
  const rolling = state.phase === 'rolling' && !using;
  const assign = state.phase === 'assign' && !using;
  const cls = [
    'slot', 'hero',
    h.locked && rolling ? 'is-locked' : '',
    h.used ? 'is-used' : '',
    state.selected === h.id ? 'is-selected' : '',
    state.hits[h.id] ? 'is-hit' : '',
    r && r.exploded ? 'is-boom' : '',
    using ? 'is-healable' : '',
  ].join(' ');
  const action = using ? 'use' : rolling ? 'lock' : assign ? 'select' : '';
  const enabled = action && (using || !h.used);
  const itemNames = (h.items || []).map(i => ITEMS[i].name);
  return `
    <button class="${cls}" data-action="${action}" data-id="${h.id}" ${enabled ? '' : 'disabled'}
            aria-label="${h.name}, rolled ${r ? r.total : '-'}">
      <div class="h-name">${h.name.replace('Hero ', 'H')}</div>
      ${r ? dieHtml(h.die, r) : '<div class="die-scene"></div>'}
      <div class="h-math ${r && performance.now() - r.startedAt < ROLL_MS ? 'is-pending' : ''}" style="${r ? `--delay:${Math.round(r.startedAt - performance.now())}ms` : ''}">${r && (r.rolls.length > 1 || r.bonus) ? r.text : '&nbsp;'}</div>
      <div class="h-dice">${diceLabel(h)}</div>
      ${hpBar(h.hp, h.maxHp)}
      ${itemNames.length ? `<div class="h-item" title="${ITEMS[h.items[0]].desc}">◆ ${itemNames.join(', ')}</div>` : ''}
      ${state.hits[h.id] ? `<div class="float">-${state.hits[h.id]}</div>` : ''}
      ${state.heals[h.id] != null ? `<div class="float heal">+${state.heals[h.id]}</div>` : ''}
      ${h.locked && rolling ? '<div class="lock-tag">kept</div>' : ''}
    </button>`;
}

// A 3D die: a cube whose front face is the real roll. While it tumbles the other faces fly past.
// The brass badge shows the total when bonuses or extra rolls change it.
function dieHtml(dieKey, r) {
  const delay = Math.round(r.startedAt - performance.now()); // negative = already mid-tumble
  const rolling = -delay < ROLL_MS;
  const f = r.faces;
  const showTotal = r.total !== r.rolls[0];
  return `
    <div class="die-scene ${rolling ? 'is-rolling' : ''} die-${dieKey}" style="--delay:${delay}ms; --rx:${r.spin[0]}deg; --ry:${r.spin[1]}deg">
      <div class="die-shadow"></div>
      <div class="cube">
        <div class="face f-front">${f[0]}</div>
        <div class="face f-back">${f[1]}</div>
        <div class="face f-right">${f[2]}</div>
        <div class="face f-left">${f[3]}</div>
        <div class="face f-top">${f[4]}</div>
        <div class="face f-bottom">${f[5]}</div>
      </div>
      ${showTotal ? `<div class="die-total">${r.total}</div>` : ''}
    </div>`;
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
  if (state.phase === 'rolling') {
    return `
      <p class="hint">Tap dice to keep them, then reroll the rest.</p>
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

function render() {
  const alive = livingHeroes().length;
  $app.innerHTML = `
    <header class="top">
      <div class="brand">LadianDice</div>
      <div class="meta">Fight <b>${state.fight}</b> · Turn <b>${state.turn}</b> · Party <b>${alive}/12</b></div>
    </header>
    <section class="monsters">${state.monsters.map(monsterHtml).join('')}</section>
    <ol class="log">${state.log.map(l => `<li>${l}</li>`).join('')}</ol>
    <section class="party">
      ${rowHtml('front', 'Frontline')}
      ${rowHtml('back', 'Backline')}
    </section>
    <footer class="controls">${controlsHtml()}</footer>
    ${overlayHtml()}
    ${bagHtml()}
  `;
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
