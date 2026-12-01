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
  hits: {},         // unit id -> damage taken this enemy phase (for the flash)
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
  for (const h of livingHeroes()) h.roll = rollWithMods(h.die, allMods(h));
  // Monsters show what they'll do before you act.
  for (const m of livingMonsters()) {
    const t = pickTarget();
    m.intent = { targetId: t.id, roll: rollWithMods(m.die, allMods(m)) };
  }
  render();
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
  for (const h of toRoll) h.roll = rollWithMods(h.die, allMods(h));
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
  const rolling = state.phase === 'rolling';
  const assign = state.phase === 'assign';
  const cls = [
    'slot', 'hero',
    h.locked && rolling ? 'is-locked' : '',
    h.used ? 'is-used' : '',
    state.selected === h.id ? 'is-selected' : '',
    state.hits[h.id] ? 'is-hit' : '',
    r && r.exploded ? 'is-boom' : '',
  ].join(' ');
  const action = rolling ? 'lock' : assign ? 'select' : '';
  const itemNames = (h.items || []).map(i => ITEMS[i].name);
  return `
    <button class="${cls}" data-action="${action}" data-id="${h.id}" ${action && !h.used ? '' : 'disabled'}
            aria-label="${h.name}, rolled ${r ? r.total : '-'}">
      <div class="h-name">${h.name.replace('Hero ', 'H')}</div>
      <div class="die">${r ? r.total : '–'}</div>
      <div class="h-math">${r && (r.rolls.length > 1 || r.bonus) ? r.text : '&nbsp;'}</div>
      <div class="h-dice">${diceLabel(h)}</div>
      ${hpBar(h.hp, h.maxHp)}
      ${itemNames.length ? `<div class="h-item" title="${ITEMS[h.items[0]].desc}">◆ ${itemNames.join(', ')}</div>` : ''}
      ${state.hits[h.id] ? `<div class="float">-${state.hits[h.id]}</div>` : ''}
      ${h.locked && rolling ? '<div class="lock-tag">kept</div>' : ''}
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

function controlsHtml() {
  if (state.phase === 'rolling') {
    return `
      <p class="hint">Tap dice to keep them, then reroll the rest.</p>
      <div class="btns">
        <button class="btn" data-action="reroll" ${state.rerolls ? '' : 'disabled'}>Reroll <span class="pill">${state.rerolls}</span></button>
        <button class="btn primary" data-action="done">Attack</button>
      </div>`;
  }
  if (state.phase === 'assign') {
    const left = livingHeroes().filter(h => !h.used).length;
    return `
      <p class="hint">${state.selected ? 'Now tap monster A or B.' : 'Tap a die, then a monster.'} ${left} ${left === 1 ? 'die' : 'dice'} left.</p>
      <div class="btns">
        <button class="btn primary" data-action="end">End turn</button>
      </div>`;
  }
  return '';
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
  `;
}

$app.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const id = el.dataset.id;
  switch (el.dataset.action) {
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
