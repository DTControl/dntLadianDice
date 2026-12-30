// v198 (user, Dec 29): "I want things to feel like moving puzzles the player can solve up until the bosses. That's the key.
// Within 1-3 turns the player works and solves a problem. And then onwards to the next thing!"
// Three basic fights, three different problems. Same grammar in all of them: the pill at the top says what the problem is,
// the enemies move or change it every turn, and solving it ends the fight (whoever is left runs, a normal win).
//   First battle, the big swing   A brute marks a whole column (Slash 3) every other turn. Get everyone out of it and he
//                                 swings at air: Off balance, he loses his next turn and takes x2. Or shield it, or drop
//                                 him first. The marked column can always be emptied with the moves you have.
//   Criminals, the getaway        Every hit that hurts the Thief sends him behind another crook, the way his arrow points. So
//                                 you corner him: in the open he takes one hit and is gone again, unless the crook he'd
//                                 slip behind is already down. v200: he used to run by himself, which solved the fight for
//                                 you (user: "What's the point of the thief???"). 5 turns and he's gone with your gold (user).
//   Luke, the big shot            Every other turn he aims Hammer 5. 4 damage in one turn breaks the shot: Off balance at
//                                 once, x2 for the rest of the turn. So small hits first, big ones after. Or bait the shot
//                                 with someone who can take it. His duel offer at half HP stays (user).
// Off balance is one word with one rule everywhere: he does nothing, and hits on him are doubled this turn.
// Bosses, the Arena and every other fight are untouched. No turn cap, nobody gives up because they are hurt.
const PUZ198 = {
  brute: { hp: 6, die: ['Slash 3', 'Shield 1', 'Slash 3', 'Blank', 'Sword 2', 'Sword 2'] },
  openers: [['Criminal (Knight)', 'Thief'], ['Criminal (Knight)', 'Criminal (Ranger)'], ['Criminal (Knight)', 'Criminal (Caster)'], ['Corrupted Guard', 'Thief']],
  thiefHp: 5, lukeBreak: 4,
};
const OPENER198 = 'ladiandice-last-opener';
const opener198 = () => !state.testMode && state.fightKind === 'fight' && state.act === 1 && state.smallFight <= 1;
const kind198 = () => { const k = v180Kind(); return k === 'fight' ? (opener198() ? 'swing' : null) : k === 'heist' || k === 'luke' ? k : null; };
const brute198 = () => (state.monsters || []).find(m => m.brute198);
const luke198 = () => (state.monsters || []).find(m => m.kind === 'Luke Simitar');
const off198 = m => !!m && m.hp > 0 && m.off198 === state.turn;

// ======================= 1. Who's in it =======================
pickMonsters = (base => function () { // eslint-disable-line no-global-assign
  if (!opener198()) return base.apply(this, arguments);
  state.crews197 = [];
  let last = null; try { last = localStorage.getItem(OPENER198); } catch (e) { /* private mode */ }
  const crew = pick(PUZ198.openers.filter(c => c.join('+') !== last));
  if (!state.sandbox) try { localStorage.setItem(OPENER198, crew.join('+')); } catch (e) { /* private mode */ }
  return crew.map(n => MONSTERS.find(m => m.name === n));
})(pickMonsters);
zazaColumn = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  if (opener198()) {
    const b = state.monsters.find(m => ['Criminal (Knight)', 'Corrupted Guard'].includes(m.kind || m.name));
    if (b) { v180Sides(b, PUZ198.brute.die, false); setHp180(b, PUZ198.brute.hp); b.brute198 = true; b.row = 'front'; }
  }
  const th = !state.testMode && heistThief(); if (th) { setHp180(th, PUZ198.thiefHp); th.seen198 = th.hp; }
  return r;
})(zazaColumn);

// ======================= 2. The Thief slips away when he is hurt (v200) =======================
// He never moves by himself. A hit that costs him HP sends him behind the nearest other crook (his arrow). Nobody left to hide behind: cornered, he stays.
// Aegis eats a hit, so that one doesn't move him. Stun, Confuse and Root pin him. Burn and poison don't move him.
HEIST.thief = ['Backstab 2', 'Blank', 'Backstab 1', 'Blank', 'Backstab 1', 'Backstab 1']; // Hide is gone: it only said "wait"
HEIST.aegis = ['Aegis 1', 'Sword 2', 'Aegis 1', 'Blank', 'Sword 2', 'Sword 1'];
const depth198 = m => m.row === 'back' ? 1 + (m.sub || 0) : 0; // 0 = the front row
const cover198 = m => livingMonsters().filter(x => x !== m && x.col === m.col && depth198(x) < depth198(m)).sort((a, b) => depth198(b) - depth198(a))[0] || null;
const pinned198 = th => !!(th.stunned || th.confused || th.rooted);
function slip198(th) { // the column a hit sends him to, or null when he is cornered or pinned
  if (!th || th.hp <= 0 || pinned198(th)) return null;
  const cols = [0, 1, 2].filter(c => c !== th.col && livingMonsters().some(x => x !== th && x.col === c && depth198(x) === 0));
  return cols.length ? cols.sort((a, b) => Math.abs(a - th.col) - Math.abs(b - th.col) || a - b)[0] : null;
}
const next198 = () => { const th = heistThief(), to = slip198(th); return to == null ? 0 : Math.sign(to - th.col); }; // -1 left, 1 right, 0 stays
function dart198(th) {
  ensureCols();
  const to = slip198(th); if (to == null) return;
  const was = { row: th.row, sub: th.sub || 0, col: th.col }, el = !INSTANT && foeEl180(th), x0 = el && el.getBoundingClientRect().left;
  const o = livingMonsters().find(x => x !== th && x.row === 'back' && !(x.sub || 0) && x.col === to);
  Object.assign(th, { row: 'back', sub: 0, col: to });
  if (o) Object.assign(o, was); // somebody was there: they swap
  const c = cover198(th);
  log(`The Thief is hurt and slips behind ${c ? `${c.label} ${c.name}` : 'the crew'}.`);
  if (INSTANT) return;
  const id = th.id; Sfx.whoosh && Sfx.whoosh();
  setTimeout(() => {
    const n = foeEl180(th); if (!n) return;
    const dx = x0 - n.getBoundingClientRect().left;
    if (x0 && Math.abs(dx) > 4 && !(typeof reduced === 'function' && reduced())) n.animate([{ transform: `translate3d(${dx}px,0,0)` }, { transform: 'translate3d(0,0,0)' }], { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' });
    setTimeout(() => foeSay(id, pick(['Too slow!', 'Behind you, boys!', 'Ow! Cover me!']), 1300), 280); // once he has landed
  }, 40);
}
startTurn = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments), th = heistThief();
  if (th) th.seen198 = th.hp; // burn and poison ticked before this don't count as hits
  return r;
})(startTurn);

// ======================= 3. Planned sides (still real sides of their dice) =======================
// The marked column: the one with most of your stones that can really be emptied with one step each, not the same twice.
function canClear198(pos) {
  const us = livingHeroes().filter(h => !h.charmed), start = us.map(h => ROWS.indexOf(h.row) * 3 + h.pos);
  const seen = new Set(), q = [[start, 0]];
  for (let n = 0; q.length && n < 6000; n++) {
    const [at, moved] = q.shift();
    if (!at.some(c => c % 3 === pos)) return true;
    for (let i = 0; i < us.length; i++) {
      if (moved & (1 << i) || us[i].rooted || us[i].stunned) continue; // stunned: only a swap moves it
      for (let c = 0; c < 9; c++) {
        if (!stepOk({ ...us[i], row: ROWS[Math.floor(at[i] / 3)], pos: at[i] % 3 }, ROWS[Math.floor(c / 3)], c % 3)) continue;
        const j = at.indexOf(c); if (j >= 0 && us[j].rooted) continue;
        const to = at.slice(); if (j >= 0) to[j] = at[i]; to[i] = c;
        const mv = moved | (1 << i), key = to.join() + ':' + mv; if (!seen.has(key)) { seen.add(key); q.push([to, mv]); }
      }
    }
  }
  return false;
}
function mark198(m) {
  if (m.mark198 && m.mark198.turn === state.turn) return m.mark198.pos;
  const n = p => livingHeroes().filter(h => !h.charmed && h.pos === p).length, last = m.mark198 ? m.mark198.pos : -1;
  const cols = shuffle([0, 1, 2]).filter(n).sort((a, b) => (a === last) - (b === last) || n(b) - n(a));
  const pos = cols.length ? (cols.find(canClear198) ?? cols[0]) : 1;
  m.mark198 = { turn: state.turn, pos };
  return pos;
}
function want198(m) { // the side this enemy means to throw this turn, or null
  const k = kind198(); if (!k) return null;
  if (off198(m)) return r => r.action === 'Blank';
  const odd = state.turn % 2 === 1;
  if (k === 'swing' && m.brute198) return odd ? r => r.action === 'Slash' : r => r.action === 'Sword';
  if (k === 'luke' && m.kind === 'Luke Simitar') return odd ? r => r.action === 'Hammer' && r.value >= 5 : r => r.action !== 'Hammer';
  if (k === 'heist') {
    if (m.heistRole === 'aegis') return odd ? r => r.action === 'Aegis' : r => r.action !== 'Aegis';
  }
  return null;
}
rollMonster = (base => function (m) { // eslint-disable-line no-global-assign
  const want = m && m.sides && state.screen === 'battle' ? want198(m) : null;
  if (want && off198(m)) { const i = m.sides.findIndex(s => s.action === 'Blank'); if (i < 0) m.stunned = true; }
  let r = base.apply(this, arguments);
  for (let n = 0; want && n < 300 && !want(r); n++) { m.dodgeRun = 0; r = base.apply(this, arguments); }
  return r;
})(rollMonster);
makeIntent = (base => function (m, roll) { // eslint-disable-line no-global-assign
  const it = base.apply(this, arguments), k = kind198();
  if (k === 'swing' && m.brute198 && roll.action === 'Slash' && it && !it.noCover) {
    const pos = mark198(m), t = heroFirstInCol(pos);
    it.cell = `front:${pos}`; it.targetId = t ? t.id : null; it.row = 'front';
  }
  if (k === 'luke' && m.kind === 'Luke Simitar' && roll.action === 'Hammer' && !(m.shot198 && m.shot198.turn === state.turn)) m.shot198 = { turn: state.turn, hp: m.hp };
  return it;
})(makeIntent);

// ======================= 4. Off balance =======================
heroAttackBonus = (base => function (h, t, roll) { // eslint-disable-line no-global-assign
  const b = base.apply(this, arguments);
  if (!t || !(state.monsters || []).includes(t) || !off198(t)) return b;
  log(`${t.label} ${t.name} is off balance: double damage.`);
  return b + ((roll && roll.value) || 0) * (h.rage ? 3 : 1);
})(heroAttackBonus);
const shotUp198 = m => !!(m && m.hp > 0 && m.shot198 && m.shot198.turn === state.turn && m.intent && m.intent.roll.action === 'Hammer' && !m.stunned && !m.confused);
const shotHit198 = m => Math.max(0, m.shot198.hp - m.hp);
function tick198() { // after each of your actions, and once more right before they act (burn and poison count)
  const k = kind198(), g = state.v180; if (!k || !g || g.done) return;
  if (k === 'luke') {
    const l = luke198();
    if (shotUp198(l) && shotHit198(l) >= PUZ198.lukeBreak) {
      l.stunned = true; l.off198 = state.turn;
      log(`${PUZ198.lukeBreak} damage on Luke: his shot is broken. He is off balance, hits on him are doubled this turn.`);
      if (!INSTANT) { const id = l.id; setTimeout(() => { flash(id, 'is-fizzle'); foeSay(id, 'Argh! My aim!', 1500); }, 60); Sfx.block && Sfx.block(); }
    }
  }
  if (k === 'heist') {
    const th = heistThief(), guard = state.monsters.find(m => m.heistRole === 'aegis');
    if (!th || th.hp <= 0) return;
    if (th.aegis > 0 && guard && guard.hp <= 0) { th.aegis = 0; log('The Aegis crook is down, and his Aegis on the Thief with him.'); }
    if (th.hp < (th.seen198 ?? th.maxHp) && state.phase !== 'enemy') dart198(th);
    th.seen198 = th.hp;
  }
}
afterUse = (base => function () { // eslint-disable-line no-global-assign
  try { tick198(); } catch (e) { console.warn('v198', e); }
  return base.apply(this, arguments);
})(afterUse);
foeTurnOrder = (base => function (list) { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments), g = state.v180;
  if (state.phase !== 'enemy' || !kind198() || !g || g.acted198 === state.turn) return r;
  g.acted198 = state.turn; tick198();
  const b = kind198() === 'swing' && brute198();
  if (b && b.hp > 0 && b.intent && b.intent.roll.action === 'Slash' && !b.stunned && !b.confused && !b.intent.noCover && !hitsOf(b).length) {
    b.off198 = state.turn + 1; b.miss198 = state.turn;
    log(`${b.label} ${b.name} swings at an empty column and stumbles: off balance next turn.`);
  }
  if (solved198()) for (const m of livingMonsters()) m.intent = null; // already running: the turn change ends it
  return r;
})(foeTurnOrder);
foeStep = (base => async function (m) { // eslint-disable-line no-global-assign
  await base.apply(this, arguments);
  if (!INSTANT && m && m.hp > 0 && m.miss198 === state.turn) { foeSay(m.id, 'Whoa, whoa...!', 1500); await v180Wait(300); }
})(foeStep);

// ======================= 5. Solved: the rest run =======================
function solved198() {
  const k = kind198(), m = k === 'swing' ? brute198() : k === 'heist' ? heistThief() : k === 'luke' ? luke198() : null;
  return !!m && m.hp <= 0;
}
v180Check = (base => function (when) { // eslint-disable-line no-global-assign
  if (base.apply(this, arguments)) return true;
  const k = kind198(), g = state.v180;
  if (when === 'foes' || !k || !g || g.done || ['won', 'lost'].includes(state.phase) || !solved198() || !livingMonsters().length || !livingHeroes().length) return false;
  g.done = true;
  if (k === 'swing') foesGiveUp('The big one is down: his friend runs for it.', ['I\'m out of here!', 'He said it\'d be easy!', 'Nope!']);
  else if (k === 'heist') foesGiveUp('The Thief is down and your gold is back: the crew scatters.', ['Drop it, run!', 'Every man for himself!', 'Scatter!']);
  else foesGiveUp('Luke is down: his boys run.', ['Boss?!', 'I didn\'t sign up for this!', 'Run!']);
  return true;
})(v180Check);

// ======================= 6. Reading it: intro line, pill, chips =======================
// v199 (user: "embarrassed at the text boxes"): no explaining boxes. The enemy says one line in character, the passive
// on its stone carries the rule, and the board shows it (marked column, run arrow, glow).
function pill198() { // [html, low]
  const k = kind198();
  if (k === 'swing') {
    const b = brute198(); if (!b || b.hp <= 0) return null;
    if (!b.intent) return ['<b>Big swing</b> Empty the column he marks', false];
    if (off198(b)) return ['<b>Off balance!</b> Hits on him do <em>double</em>', true];
    if (b.intent && b.intent.roll.action === 'Slash' && !b.stunned && !b.confused) return hitsOf(b).length ? ['<b>Big swing</b> Empty the red column', true] : ['<b>Big swing</b> Column empty: <em>he\'ll miss</em>', false];
    return ['<b>Big swing</b> Next one comes <em>next turn</em>', false];
  }
  if (k === 'heist') {
    const th = heistThief(); if (!th || th.hp <= 0) return null;
    const left = V180.heistTurns - state.turn + 1, open = !cover198(th);
    return [`<b>Heist</b> ${left <= 1 ? '<em>Last turn!</em>' : `<em>${left}</em> turns left`} · ${next198() ? open ? '<em>Thief in the open!</em>' : 'Hit him and he slips away' : '<em>Thief cornered!</em>'}`, open || left <= 2];
  }
  if (k === 'luke') {
    const l = luke198(); if (!l || l.hp <= 0) return null;
    if (!l.intent) return [`<b>Luke</b> ${PUZ198.lukeBreak} damage breaks his shot`, false];
    if (off198(l)) return ['<b>Shot broken!</b> Hits on Luke do <em>double</em>', true];
    if (shotUp198(l)) return [`<b>Luke aims</b> Break it: <em>${Math.min(PUZ198.lukeBreak, shotHit198(l))}/${PUZ198.lukeBreak}</em> damage`, true];
    return ['<b>Luke</b> Next big shot <em>next turn</em>', false];
  }
  return null;
}
v180Hud = (base => function () { // eslint-disable-line no-global-assign
  const g = state.v180, p = kind198() && g && !g.done && !['won', 'lost', 'reward', 'choose', 'formation', 'map'].includes(state.phase) ? pill198() : null;
  if (!p) return base.apply(this, arguments);
  let hud = $('v180Hud');
  if (!hud) { hud = document.createElement('div'); hud.id = 'v180Hud'; hud.className = 'i15-hud v180-hud'; document.body.appendChild(hud); }
  if (hud._h !== p[0]) { hud._h = p[0]; hud.innerHTML = p[0]; }
  hud.classList.toggle('is-low', !!p[1]);
})(v180Hud);
Object.assign(SX163, { off198: { ic: '!', fx: '' }, shot198: { ic: '⌖', fx: '' } });
Object.assign(STATUS_INFO, {
  off198: { name: 'Off balance', rule: 'He does nothing, and hits on him are doubled this turn.' },
  shot198: { name: 'Big shot', rule: 'Enough damage in one turn breaks it and puts him off balance.' },
});
slabStatus = (base => function (u, foe) { // eslint-disable-line no-global-assign
  const st = base.apply(this, arguments), k = foe && u && u.hp > 0 && state.v180 && !state.v180.done ? kind198() : null;
  if (!k) return st;
  if (off198(u)) st.push(['off198', '!', 'Off balance: he does nothing, and hits on him are doubled this turn']);
  if (k === 'luke' && u.kind === 'Luke Simitar' && shotUp198(u)) { const n = PUZ198.lukeBreak - shotHit198(u); if (n > 0) st.push(['shot198', `⌖${n}`, `${n} more damage this turn breaks his shot`]); }
  return st;
})(slabStatus);

// The brute's column stays marked on the ground all turn (arrows and area boxes only show on a tap since v161).
function lane198() {
  const b = kind198() === 'swing' && state.v180 && !state.v180.done && !['won', 'lost', 'reward', 'choose', 'formation', 'map'].includes(state.phase) ? brute198() : null;
  const cells = b && b.hp > 0 && b.intent && b.intent.roll.action === 'Slash' && !state.hidden?.has(b.id) ? aoeCells(b) : null;
  document.querySelectorAll('.lane198').forEach(e => e.remove());
  if (!cells) return;
  const clear = !hitsOf(b).length;
  for (const c of cells) { // inside the square itself, so it scrolls with the board
    const el = partyCellEl(c); if (!el) continue;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    const i = document.createElement('i'); i.className = `lane198${clear ? ' is-clear' : ''}`; i.setAttribute('aria-hidden', 'true'); el.appendChild(i);
  }
}
drawAims = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  try { lane198(); } catch (e) { console.warn('v198 lane', e); }
  return r;
})(drawAims);
