// v202 (user, Dec 30): "Let's freshen up the final boss fight and the mid boss." Both were stat blocks: they hit for 4,
// you hit back, and the final boss died on turn 2 to one good hit. Now both are the moving puzzle of the first battle, grown up:
//   First battle    one marked column.
//   Mid boss        one marked column, and squares you can't step on. Stratosphere jumps out of reach and comes down on the
//                   red column. Geopolitical closes two squares around it. Everyone out: she crashes in front of you, Off
//                   balance. Somebody still there: 4 damage, and she is back behind him. When one of them falls, the other
//                   hits the Stentor button at once.
//   Final boss      Infinite gets up again every turn change while his crew stands, so knocking him down is not the win, it is
//                   an opening: with him on the floor the crew behind him is in reach. The crew steps out beside him in
//                   turns (Penumbra on even turns, the dog on odd ones). When the crew is gone: the suit, full HP, "do or die": every column but one gets smashed,
//                   and that swing always leaves him Off balance.
// The user's numbers, dice, one-column layout and thorns stay. The Suit is no longer a random roll, it is the big moment.
// Every rule is an enemy passive (gem on the stone), the pill says what to do now, the ground shows where.
const BOSS202 = { hp: { Geopolitical: 12, Stratosphere: 10 }, sky: 4, shut: 2, rise: 5, die: 4 };
const mid202 = () => v180Kind() === 'mid' && (state.monsters || []).some(m => m.kind === 'Stratosphere') && state.monsters.some(m => m.kind === 'Geopolitical');
const boss202 = () => v180Kind() === 'boss' && (state.monsters || []).some(m => m.kind === 'Infinite') && state.monsters.some(m => m.kind === 'Penumbra');
const foe202 = k => (state.monsters || []).find(m => m.kind === k) || null;
const up202 = k => { const m = foe202(k); return m && m.hp > 0 ? m : null; };
const crew202 = () => ['Catastrophe', 'Penumbra'].map(up202).filter(Boolean);
const in202 = m => !!m && m.hp > 0 && m.air202 === state.turn;                  // she is in the air this turn
const die202 = m => !!m && m.hp > 0 && m.die202 === state.turn && !m.stunned;   // do or die this turn
const live202 = () => state.screen === 'battle' && !['won', 'lost', 'reward', 'choose', 'formation', 'map'].includes(state.phase);

// ======================= 1. Where they stand, at the turn change =======================
zazaColumn = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  if (!state.testMode && state.fightKind === 'mid') for (const m of state.monsters) if (BOSS202.hp[m.kind] && m.maxHp > BOSS202.hp[m.kind]) setHp180(m, BOSS202.hp[m.kind]); // every other turn goes to dodging: less to chew through
  return r;
})(zazaColumn);
function clean202(m) { for (const k of ['burn', 'tox', 'bleed', 'weaken', 'dampen', 'shield', 'regen', 'thorns']) m[k] = 0; m.stunned = m.confused = false; }
function turn202() {
  state.shut202 = null;
  if (mid202()) {
    fell202(); // one of them may have fallen on their own turn (thorns, Retribution)
    const s = up202('Stratosphere'), g = up202('Geopolitical'); if (!s) return;
    if (s.miss202 === state.turn - 1) { // she crashed: in front of you, beside him
      s.off198 = state.turn; const c = g ? (s.mark202 === g.col ? (g.col + 1) % 3 : s.mark202) : s.mark202;
      Object.assign(s, { row: 'front', sub: 0, col: c });
      log(`${s.label} Stratosphere hit the ground hard: Off balance this turn.`);
    } else if (g && !s.suit) Object.assign(s, { row: 'back', sub: 0, col: g.col }); // back behind him
    if (state.turn % 2 === 1 && !(s.suit && s.suit.turns > 0) && s.off198 !== state.turn) s.air202 = state.turn;
  }
  if (boss202()) {
    fell202();
    const i = foe202('Infinite'), p = up202('Penumbra'), c = up202('Catastrophe');
    if (i.down202 && i.hp <= 0) {
      i.down202 = false; clean202(i); i.hp = Math.min(i.maxHp, BOSS202.rise); i.noted = false; i.rose202 = state.turn; Object.assign(i, { row: 'front', sub: 0, col: 1 });
      log(`${i.label} Infinite gets back up: his crew still stands.`);
      if (!INSTANT) setTimeout(() => foeSay(i.id, pick(['Still... I am.', 'I am. Again.']), 1700), 700);
    }
    const n = q => livingHeroes().filter(h => h.pos === q).length;
    const step = (m, out, sub) => { // out in the open beside Infinite, or home in his column
      if (out) { i.side202 = i.side202 === 0 ? 2 : i.side202 === 2 ? 0 : n(0) <= n(2) ? 0 : 2; Object.assign(m, { row: 'front', sub: 0, col: i.side202 }); }
      else Object.assign(m, { row: 'back', sub, col: 1 });
      m.free202 = out;
    };
    const dog = !!c && state.turn > 1 && state.turn % 2 === 1, bend = !!p && state.turn % 2 === 0; // turn 1 they stand in line
    if (c) step(c, dog, 0);
    if (p) step(p, bend, c && !dog ? 1 : 0);
    if (i.fin202 != null) { const n = state.turn - i.fin202; if (n > 0 && n % 2 === 1) i.die202 = state.turn; else if (n > 0) i.off198 = state.turn; }
  }
}
startTurn = (base => function () { // eslint-disable-line no-global-assign
  if (mid202() || boss202()) { try { turn202(); } catch (e) { console.warn('v202', e); } }
  const r = base.apply(this, arguments);
  if (boss202()) { const i = up202('Infinite'); if (i && off198(i)) { i.thorns202 = i.thorns; i.thorns = 0; } else if (i && i.thorns202) { i.thorns = (i.thorns || 0) + i.thorns202; i.thorns202 = 0; } }
  if (!INSTANT && live202()) {
    const s = up202('Stratosphere'), i = up202('Infinite');
    if (mid202() && in202(s)) ping199(s, 'sky202', 900);
    if (boss202() && die202(i)) ping199(i, 'die202', 900);
  }
  return r;
})(startTurn);

// ======================= 2. What they throw =======================
function want202(m) {
  if (m.suit) return null;
  if (mid202()) { // while she is up he hits lighter, and he never stuns right before she jumps (a stunned unit can't step away)
    if (m.kind !== 'Geopolitical') return r => r.action !== 'Suit';
    return in202(up202('Stratosphere')) ? r => r.action !== 'Suit' && r.value < 4 : r => !['Suit', 'Stun'].includes(r.action);
  }
  if (boss202()) return m.free202 ? r => !['Suit', 'Blank'].includes(r.action) : r => r.action !== 'Suit';
  return null;
}
rollMonster = (base => function (m) { // eslint-disable-line no-global-assign
  const on = m && m.sides && state.screen === 'battle' && (mid202() || boss202());
  let r = base.apply(this, arguments); if (!on) return r;
  const face = (a, v, from) => { const i = Math.max(0, from.findIndex(s => s.action === a)); return { ...r, thrown: [{ side: i + 1, kept: true }], side: i + 1, action: a, value: v, stun: false, curse: false, heavy: false, ult: false, face: from[i] && from[i].action === a ? from[i].face : undefined }; };
  if (off198(m)) { m.stunned = true; return face('Blank', 0, m.sides); }
  if (in202(m)) return face('Katana', BOSS202.sky, m.sides);
  if (die202(m)) return face('Smash', BOSS202.die, m.sides);
  const want = want202(m);
  for (let n = 0; want && n < 300 && !want(r); n++) r = base.apply(this, arguments);
  return r;
})(rollMonster);
makeIntent = (base => function (m, roll) { // eslint-disable-line no-global-assign
  const it = base.apply(this, arguments);
  if (mid202() && in202(m)) {
    const pos = column202(m), t = heroFirstInCol(pos);
    Object.assign(it, { cell: `front:${pos}`, targetId: t ? t.id : null, row: 'front', noCover: false });
    shut202(pos);
  }
  if (boss202() && die202(m)) { safe202(m); const t = livingHeroes().find(h => !h.charmed && h.pos !== m.safe202); Object.assign(it, { cell: 'front:1', targetId: t ? t.id : null, row: 'front', noCover: false }); }
  return it;
})(makeIntent);
function column202(m) { // the column most of you stand in that can be emptied, not the same one twice if there is a choice
  const n = p => livingHeroes().filter(h => !h.charmed && h.pos === p).length, last = m.mark202;
  const cols = shuffle([0, 1, 2]).filter(n).sort((a, b) => (a === last) - (b === last) || n(b) - n(a));
  return (m.mark202 = cols.length ? (cols.find(canClear198) ?? cols[0]) : 1);
}
// Geopolitical's borders: empty squares next to the marked column, closed for the turn. Never so many that there is no way out.
function shut202(pos) {
  state.shut202 = null; const g = up202('Geopolitical'); if (!g || g.suit || !canClear198(pos)) return;
  const near = c => Math.abs(Number(c.split(':')[1]) - pos) === 1 && memberAt(c.split(':')[0], pos) ? 1 : 0;
  const free = shuffle(ROWS.flatMap(r => [0, 1, 2].map(p => `${r}:${p}`)).filter(c => Number(c.split(':')[1]) !== pos && !memberAt(c.split(':')[0], Number(c.split(':')[1])))).sort((a, b) => near(b) - near(a));
  const got = [];
  for (const c of free) { if (got.length >= BOSS202.shut) break; state.shut202 = { turn: state.turn, cells: [...got, c] }; if (canClear198(pos)) got.push(c); }
  state.shut202 = got.length ? { turn: state.turn, cells: got } : null;
}
function closed202(row, pos) { // asked by stepOk in game.js
  const s = state.shut202; return !!(s && s.turn === state.turn && state.fightKind === 'mid' && s.cells.includes(`${row}:${pos}`) && up202('Geopolitical'));
}
// The one column that stays standing: as many of you as possible can get there, and it is not where you already are.
function safe202(m) {
  if (m.safeAt202 === state.turn) return m.safe202;
  const us = livingHeroes().filter(h => !h.charmed), can = c => Math.min(3, us.filter(h => Math.abs(h.pos - c) <= (h.rooted ? 0 : stepRange(h))).length), here = c => us.filter(h => h.pos === c).length;
  m.safe202 = shuffle([0, 1, 2]).sort((a, b) => can(b) - can(a) || here(a) - here(b))[0]; m.safeAt202 = state.turn;
  return m.safe202;
}
const zone202 = m => mid202() && in202(m) && m.intent && m.intent.roll.action === 'Katana' ? new Set(ROWS.map(r => `${r}:${m.mark202}`))
  : boss202() && die202(m) && m.intent && m.intent.roll.action === 'Smash' ? new Set(ROWS.flatMap(r => [0, 1, 2].filter(p => p !== m.safe202).map(p => `${r}:${p}`))) : null;
aoeCells = (base => function (m) { return zone202(m) || base.apply(this, arguments); })(aoeCells); // eslint-disable-line no-global-assign
hitsOf = (base => function (m) { // eslint-disable-line no-global-assign
  const z = zone202(m); if (!z) return base.apply(this, arguments);
  const dmg = Math.max(0, m.intent.roll.value + rallyFor(m) + (m.strength || 0) - (m.soaked || 0));
  return livingHeroes().filter(h => !h.untargetable && !h.charmed && z.has(`${h.row}:${h.pos}`)).map(h => ({ hero: h, dmg, pierce: false, el: m.element }));
})(hitsOf);
foeVeiled = (base => function (m) { return (mid202() && in202(m)) || base.apply(this, arguments); })(foeVeiled); // eslint-disable-line no-global-assign
const freeAim202 = m => !!m && ((boss202() && m.free202) || !!zone202(m) || (mid202() && in202(m))); // asked by foeNoCover in game.js
foeTurnOrder = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  if (state.phase === 'enemy' && mid202()) { const s = up202('Stratosphere'); if (zone202(s) && !hitsOf(s).length) s.miss202 = state.turn; }
  return r;
})(foeTurnOrder);

// ======================= 3. Somebody falls =======================
function button202(m, turns) { // the Stentor button. The cinematic plays now, or before the next enemy step
  const go = () => { const p = suitUp(m); if (m.suit) m.suit.turns = turns; return p; };
  if (INSTANT) return void go();
  if (state.phase === 'enemy') { m.pend202 = turns; return; }
  state.anim = true; go().finally(() => { state.anim = false; render(); });
}
function fell202() {
  if (state.phase === 'won' || state.phase === 'lost') return;
  if (mid202()) {
    const two = ['Geopolitical', 'Stratosphere'].map(up202).filter(Boolean);
    if (two.length === 1 && !two[0].last202) { const m = two[0]; m.last202 = true; state.shut202 = null; log(`${m.label} ${m.name} is alone now, and reaches for the button.`); m.strength = (m.strength || 0) + 1; button202(m, STENTOR_SUIT.turns); }
  }
  if (boss202()) {
    const i = foe202('Infinite'); if (i.fin202 != null) return;
    if (!crew202().length) { // do or die
      clean202(i); i.hp = i.maxHp; i.down202 = false; i.noted = false; i.fin202 = state.turn; i.stunned = true; Object.assign(i, { row: 'front', sub: 0, col: 1 });
      log(`${i.label} Infinite is the last one standing. He gets up with everything he has left: do or die.`);
      button202(i, 99);
    } else if (i.hp <= 0 && !i.down202) { i.down202 = true; log(`${i.label} Infinite is down, but not out. His crew is in the open until he gets up.`); }
  }
}
v141After = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  if (mid202() || boss202()) try { fell202(); } catch (e) { console.warn('v202', e); }
  return r;
})(v141After);
foeStep = (base => async function (m) { // eslint-disable-line no-global-assign
  if (m && m.pend202 && m.hp > 0) { const t = m.pend202; m.pend202 = 0; const p = suitUp(m); if (m.suit) m.suit.turns = t; await p; }
  await base.apply(this, arguments);
  if (!INSTANT && m && m.miss202 === state.turn && m.hp > 0) { foeSay(m.id, 'Missed?!', 1400); await v180Wait(300); }
})(foeStep);

// ======================= 4. Told and shown: passives, pill, ground, stones =======================
Object.assign(PAS199, {
  sky202:  { name: 'Skyfall', color: '#3ac8ff', text: `Every other turn she jumps out of reach and lands on the red column for ${BOSS202.sky}. If it is empty she crashes: Off balance next turn.` },
  shut202: { name: 'Closed Borders', color: '#ffb21a', text: `While she is in the air he closes ${BOSS202.shut} squares. Nobody can step onto them.` },
  home202: { name: 'For My Homeland', color: '#4a7aff', text: 'When one of the two falls, the other hits the button: Stentor Suit for 2 turns, and Strengthen 1.' },
  iam202:  { name: 'I Am', color: '#ff4a3a', text: `While his crew stands he gets back up next turn with ${BOSS202.rise} HP and no Thorns. When they are all down he suits up at full HP.` },
  leash202: { name: 'Off the Leash', color: '#ff9a3a', text: 'Every other turn the dog runs out in front, beside Infinite. No Thorns on him.' },
  bend202: { name: 'Contortionist', color: '#b06cff', text: 'Every other turn she bends out of line to the front, beside Infinite, and shoots without cover.' },
  die202:  { name: 'Do or Die', color: '#ff2a5a', text: `Every other turn he smashes every column but one for ${BOSS202.die}. It always leaves him Off balance next turn, without his Thorns.` },
});
const ids202 = m => !m || m.hp <= 0 || !(state.monsters || []).includes(m) ? []
  : mid202() ? [m.kind === 'Stratosphere' ? 'sky202' : 'shut202', 'home202'] : boss202() ? (m.kind === 'Infinite' ? [m.fin202 != null ? 'die202' : 'iam202'] : m.kind === 'Penumbra' ? ['bend202'] : m.kind === 'Catastrophe' ? ['leash202'] : []) : [];
unitPassives = (base => function (u) { const out = base.apply(this, arguments); return u && !u.hero ? [...out, ...ids202(u).map(id => ({ id, lv: 1, ...PAS199[id] }))] : out; })(unitPassives); // eslint-disable-line no-global-assign
passiveLit = (base => function (u, id) { // eslint-disable-line no-global-assign
  switch (id) {
    case 'sky202': return in202(u);
    case 'shut202': return !!(state.shut202 && state.shut202.turn === state.turn);
    case 'home202': return !!u.last202;
    case 'iam202': return u.rose202 === state.turn;
    case 'bend202': case 'leash202': return !!u.free202;
    case 'die202': return die202(u);
  }
  return base.apply(this, arguments);
})(passiveLit);
function pill202() {
  if (mid202()) {
    const s = up202('Stratosphere'), g = up202('Geopolitical'), m = s || g; if (!m) return null;
    if (!m.intent) return ['<b>Skyfall</b> Get out from under her', false];
    if (s && in202(s)) return hitsOf(s).length ? ['<b>Skyfall</b> Empty the red column', true] : ['<b>Skyfall</b> Column empty: <em>she\'ll crash</em>', false];
    if (s && off198(s)) return ['<b>Off balance!</b> Hits on her do <em>double</em>', true];
    if (m.suit) return ['<b>Stentor Suit</b> Last one standing', true];
    return s ? ['<b>Skyfall</b> She jumps again <em>next turn</em>', false] : ['<b>Geopolitical</b> Finish him', false];
  }
  if (boss202()) {
    const i = foe202('Infinite');
    if (i.fin202 != null) return die202(i) ? hitsOf(i).length ? ['<b>Do or die</b> Get to the green column', true] : ['<b>Do or die</b> Everyone is <em>safe</em>', false] : off198(i) ? ['<b>Off balance!</b> Hits on him do <em>double</em>', true] : ['<b>Do or die</b> He is getting up. <em>Hit him now</em>', false];
    return i.down202 ? ['<b>He\'s down!</b> Hit his crew before he gets up', true] : [crew202().some(m => m.free202) ? '<b>Out in the open</b> Hit the one <em>beside</em> him' : '<b>Infinite</b> He gets back up while his <em>crew</em> stands', false];
  }
  return null;
}
v180Hud = (base => function () { // eslint-disable-line no-global-assign
  const p = (mid202() || boss202()) && live202() && livingMonsters().length ? pill202() : null;
  if (!p) return base.apply(this, arguments);
  let hud = $('v180Hud');
  if (!hud) { hud = document.createElement('div'); hud.id = 'v180Hud'; hud.className = 'i15-hud v180-hud'; document.body.appendChild(hud); }
  if (hud._h !== p[0]) { hud._h = p[0]; hud.innerHTML = p[0]; }
  hud.classList.toggle('is-low', !!p[1]);
})(v180Hud);
Object.assign(SX163, { air202: { ic: '▲', fx: '' }, suit202: { ic: '⚡', fx: '' } });
Object.assign(STATUS_INFO, { air202: { name: 'In the air', rule: 'Out of reach. She lands on the red column when your turn ends.' } });
slabStatus = (base => function (u, foe) { // eslint-disable-line no-global-assign
  let st = base.apply(this, arguments);
  if (!foe || !u || u.hp <= 0 || !(mid202() || boss202())) return st;
  if (off198(u)) st.push(['off198', '!', 'Off balance: loses its turn, and hits on it deal double damage']);
  if (mid202() && in202(u)) st = [...st.filter(x => x[0] !== 'hide'), ['air202', '▲', 'In the air: out of reach until she lands']];
  return st;
})(slabStatus);
function ground202() { // inside the squares, so it scrolls with the board
  document.querySelectorAll('.lane202, .shut202').forEach(e => e.remove());
  if (!live202() || !(mid202() || boss202())) return;
  const add = (cell, cls) => { const el = partyCellEl(cell); if (!el) return; if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; const i = document.createElement('i'); i.className = cls; i.setAttribute('aria-hidden', 'true'); el.appendChild(i); };
  for (const m of livingMonsters()) {
    const z = zone202(m); if (!z || state.hidden?.has(m.id)) continue;
    const clear = !hitsOf(m).length;
    for (const c of z) add(c, `lane198 lane202${clear ? ' is-clear' : ''}`);
    if (boss202()) for (const r of ROWS) add(`${r}:${m.safe202}`, 'lane198 lane202 is-clear');
    if (mid202() && state.shut202 && state.shut202.turn === state.turn && up202('Geopolitical')) for (const c of state.shut202.cells) add(c, 'shut202');
  }
}
drawAims = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  try { ground202(); } catch (e) { console.warn('v202 ground', e); }
  return r;
})(drawAims);
