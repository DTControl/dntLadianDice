// v199 (user, Dec 29): "Do these make sense for our current game mechanics? Did you implement them via enemy passives?
// Communicate it!" + "Shadow idea is good as long as you implement it properly" + "it's all about flavor and showing things".
//   1. The puzzle rules of v198 are enemy passives now: a gem on the stone with a name and the rule, lit while it matters,
//      flaring with its name when it fires. Same system as Orc blood or Growing thorns, but per enemy and per fight.
//   2. Off balance is a status like the others: Rules page, chip, tap to read. ("x2" stays the word for reusing a die.)
//   3. Shown on the board: the Thief's arrow points where he runs next, a marked-up stone when he is in the open.
//   4. Shadow remnants: they share one core. Only the beast that carries it takes full damage, the others take half.
//      It jumps every turn, and the moment its carrier dies. You always see who gets it next, so you can chain it.
// Not touched (user): Act 1.5, Aelita, Snoopo.

// ======================= 1. Passives on one enemy (not on every enemy of that name) =======================
const PAS199 = {
  bigSwing: { name: 'Big Swing', color: '#ff5a3a', text: 'Every other turn: swings at a whole column of yours, marked in red. If the column is empty he misses and is Off balance next turn.' },
  getaway:  { name: 'Getaway', color: '#5fd04a', text: 'Runs one column every turn. Hides behind his crew; with nobody in front he is in the open. After 5 turns he is gone with your gold.' },
  bodyguard: { name: 'Bodyguard', color: '#4a9aff', text: 'Raises Aegis on the Thief while the Thief stands right behind him.' },
  bigShot:  { name: 'Big Shot', color: '#ffb21a', text: `Every other turn: aims Hammer 5 at your healthiest unit he can reach. ${PUZ198.lukeBreak} damage on him that turn breaks the shot and puts him Off balance.` },
  oneHeart: { name: 'One Core', color: '#c05aff', text: 'The beasts share one core. Its carrier takes full damage from hits, the others take half. It jumps every turn, and when its carrier dies.' },
};
function pas199(m) {
  if (!m || !m.intent && state.phase === 'formation') return null;
  const k = shadow199() ? 'shadow' : kind198(); if (!k || !(state.monsters || []).includes(m)) return null;
  if (k === 'swing') return m.brute198 ? 'bigSwing' : null;
  if (k === 'heist') return m.heistRole === 'thief' ? 'getaway' : m.heistRole === 'aegis' ? 'bodyguard' : null;
  if (k === 'luke') return m.kind === 'Luke Simitar' ? 'bigShot' : null;
  return SHADOW_NAMES_157.has(m.kind || m.name) ? 'oneHeart' : null;
}
unitPassives = (base => function (u) { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments), id = u && !u.hero ? pas199(u) : null;
  return id ? [...out, { id, lv: 1, ...PAS199[id] }] : out;
})(unitPassives);
passiveLit = (base => function (u, id) { // eslint-disable-line no-global-assign
  if (!PAS199[id]) return base.apply(this, arguments);
  if (id === 'bigSwing') return !!(u.intent && u.intent.roll.action === 'Slash');
  if (id === 'getaway') return !!u.intent && !cover198(u);
  if (id === 'bodyguard') { const th = heistThief(); return !!(th && th.hp > 0 && cover198(th) === u); }
  if (id === 'bigShot') return shotUp198(u);
  return !!u.heart199;
})(passiveLit);
const ping199 = (m, id, ms = 0) => { if (!INSTANT && m && typeof passivePing === 'function') setTimeout(() => { if (m.hp > 0 && state.screen === 'battle') passivePing(m.id, id); }, ms); };

// ======================= 2. Off balance, a status like the others =======================
const OFF199 = 'Loses its turn, and hits on it deal double damage. Lasts one turn.';
STATUS_INFO.off198.rule = OFF199;
if (typeof WORDS187 !== 'undefined') WORDS187['Off balance'] = OFF199;
{ const bad = RU170_STATUS.find(g => /^Bad/.test(g[0])); if (bad) bad[1].push(['off198', '!', 'Off balance', OFF199 + ' The first fight\'s brute, Luke.']); }

// ======================= 3. One line in character instead of an explaining box =======================
Object.defineProperty(INTRO180, 'fight', { configurable: true, enumerable: true, get: () => opener198() ? async () => {
  const b = brute198(); if (!b) return;
  if (!INSTANT) { foeSay(b.id, pick(['I\'ll flatten the whole lot of you!', 'Line up. I only swing once!', 'Stand still, will ya?']), 1700); ping199(b, 'bigSwing', 300); }
  await v180Wait(1500);
} : null });
INTRO180.luke = async () => {
  const l = luke198(); if (!l) return;
  if (!INSTANT) { foeSay(l.id, pick(['I never miss, partner. Unless you make me.', 'Biggest one drops first, partner.']), 1900); ping199(l, 'bigShot', 300); }
  await v180Wait(1700);
};
INTRO180.heist = (base => async () => {
  await base();
  const th = heistThief(); if (!th) return;
  if (!INSTANT) { document.querySelectorAll('.v180-call').forEach(e => e.remove()); foeSay(th.id, 'Cover me, boys! I\'m running!', 1500); ping199(th, 'getaway', 200); }
  await v180Wait(1300);
})(INTRO180.heist);
INTRO180.shadow = async () => {
  const m = heart199(); if (!m) return;
  if (!INSTANT) { foeSay(m.id, 'Hrrr... one core... many teeth...', 1900); ping199(m, 'oneHeart', 300); }
  await v180Wait(1700);
};
startTurn = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  if (!INSTANT && state.turn > 1 && state.screen === 'battle' && state.phase !== 'won') {
    const k = kind198();
    if (k === 'heist') ping199(heistThief(), 'getaway', 300);
    if (k === 'swing' && brute198() && brute198().intent && brute198().intent.roll.action === 'Slash') ping199(brute198(), 'bigSwing', 900);
    if (k === 'luke' && shotUp198(luke198())) ping199(luke198(), 'bigShot', 900);
  }
  return r;
})(startTurn);

// ======================= 4. Shadow remnants: one core =======================
const shadow199 = () => v180Kind() === 'shadow';
const heart199 = () => (state.monsters || []).find(m => m.heart199 && m.hp > 0) || null;
const next199 = () => (state.monsters || []).find(m => m.next199 && m.hp > 0) || null;
function setHeart199(to) { // the core goes to `to`, and somebody else is up next
  if (!to) return;
  for (const m of state.monsters) { m.heart199 = m === to; m.next199 = false; }
  const rest = livingMonsters().filter(m => m !== to);
  if (rest.length) { const fresh = rest.filter(m => (m.heartAt199 || 0) < state.turn - 1 || !m.heartAt199); pick(fresh.length ? fresh : rest).next199 = true; }
  to.heartAt199 = state.turn;
}
function jumpHeart199(why) {
  const from = state.monsters.find(m => m.heart199) || null, to = next199() || livingMonsters().find(m => m !== from) || null;
  if (!to || !livingMonsters().length) return;
  const a = from && foeEl180(from), ar = a && a.getBoundingClientRect();
  setHeart199(to);
  log(why === 'death' ? `The core leaps out of the dead beast into ${to.label} ${to.name}: full damage on that one now.` : `The core jumps to ${to.label} ${to.name}.`);
  if (!INSTANT) { heartFly199(ar, to); ping199(to, 'oneHeart', why === 'death' ? 620 : 1000); }
}
// A dark core flies from one stone to the other (transform + opacity only).
function heartFly199(ar, to) {
  if (!ar || (typeof reduced === 'function' && reduced())) return;
  requestAnimationFrame(() => {
    const el = foeEl180(to); if (!el) return;
    const br = el.getBoundingClientRect(), x1 = ar.left + ar.width / 2 - 17, y1 = ar.top + ar.height / 2 - 17, x2 = br.left + br.width / 2 - 17, y2 = br.top + br.height / 2 - 17;
    const o = document.createElement('i'); o.className = 'heart-orb199'; o.textContent = '◆'; document.body.appendChild(o);
    o.animate([{ transform: `translate3d(${x1}px,${y1}px,0) scale(.6)`, opacity: 0 }, { transform: `translate3d(${x1}px,${y1 - 22}px,0) scale(1.25)`, opacity: 1, offset: .25 }, { transform: `translate3d(${x2}px,${y2}px,0) scale(1)`, opacity: 1 }],
      { duration: 560, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' }).finished.then(() => o.remove(), () => o.remove());
  });
}
zazaColumn = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  if (state.fightKind === 'shadow' && !state.testMode && state.monsters.length) {
    for (const m of state.monsters) { m.heart199 = m.next199 = false; m.heartAt199 = 0; }
    const front = state.monsters.filter(m => m.row !== 'back'); setHeart199(pick(front.length ? front : state.monsters)); // the first carrier can always be reached
  }
  return r;
})(zazaColumn);
startTurn = (base => function () { // eslint-disable-line no-global-assign
  if (shadow199() && state.turn > 1 && livingMonsters().length > 1) jumpHeart199('turn');
  return base.apply(this, arguments);
})(startTurn);
function heartCheck199() { // its carrier fell: it leaps at once
  if (shadow199() && livingMonsters().length && !heart199()) jumpHeart199('death');
}
afterUse = (base => function () { // eslint-disable-line no-global-assign
  heartCheck199();
  return base.apply(this, arguments);
})(afterUse);
foeTurnOrder = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  if (state.phase === 'enemy') heartCheck199();
  return r;
})(foeTurnOrder);
// Half on the others: rounded down, never under 1. Burn, Poison, Bleed, Doom and thorns are not hits and ignore it.
heroAttackBonus = (base => function (h, t, roll) { // eslint-disable-line no-global-assign
  const b = base.apply(this, arguments);
  if (!shadow199() || !t || !(state.monsters || []).includes(t) || t.heart199 || livingMonsters().length < 2) return b;
  const full = ((roll && roll.value) || 0) * (h.rage ? 3 : 1) + (h.strength || 0) + b; if (full <= 1) return b;
  const half = Math.floor(full / 2);
  log(`${t.label} ${t.name} doesn't carry the core: ${full} becomes ${half}.`);
  return b - (full - half);
})(heroAttackBonus);

// ======================= 5. Shown on the stones and in the pill =======================
Object.assign(SX163, { heart199: { ic: '◆', fx: '' }, next199: { ic: '◇', fx: '' }, dark199: { ic: '½', fx: '' }, open199: { ic: '!', fx: '' } });
Object.assign(STATUS_INFO, {
  heart199: { name: 'The core', rule: 'Takes full damage. It jumps every turn, and when its carrier dies.' },
  next199: { name: 'Next core', rule: 'The core jumps here next.' },
  dark199: { name: 'No core', rule: 'Hits on it deal half damage.' },
  open199: { name: 'In the open', rule: 'Nobody in front of him: no Aegis, no hiding.' },
});
slabStatus = (base => function (u, foe) { // eslint-disable-line no-global-assign
  let st = base.apply(this, arguments);
  if (!foe || !u || u.hp <= 0 || !u.intent) return st;
  if (shadow199()) {
    if (u.heart199) st.push(['heart199', '◆', 'Carries the core: hits deal full damage']);
    else st.push(['dark199', '½', 'No core: hits deal half damage']);
    if (u.next199) st.push(['next199', '◇', 'The core jumps here next']);
  }
  if (u.heistRole === 'thief' && kind198() === 'heist') { st = st.filter(x => !/^run[lr]198$/.test(x[0])); if (!cover198(u)) st.push(['open199', '!', 'In the open: nobody in front of him']); }
  return st;
})(slabStatus);
// Drawn inside the stone, so it moves with it: the core's glow, a dashed ring on the next one, an amber ring on a Thief
// in the open, and the Thief's arrow on the side he runs to.
monsterHtml = (base => function (m) { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  if (!m || m.hp <= 0 || !m.intent) return out;
  let a = '';
  if (shadow199()) a = m.heart199 ? '<i class="ring199 is-core" aria-hidden="true"></i>' : m.next199 ? '<i class="ring199 is-next" aria-hidden="true"></i>' : '';
  else if (m.heistRole === 'thief' && kind198() === 'heist') {
    const d = next198();
    if (!cover198(m)) a += '<i class="ring199 is-open" aria-hidden="true"></i>';
    if (d) a += `<i class="run199 ${d < 0 ? 'is-l' : 'is-r'}" title="Next turn he runs one column ${d < 0 ? 'left' : 'right'}" aria-hidden="true"></i>`;
  }
  const i = a ? out.lastIndexOf('</button>') : -1;
  return i < 0 ? out : out.slice(0, i) + a + out.slice(i);
})(monsterHtml);
// Speech bubbles stay inside the phone column (they ran off the left edge over the first column).
foeSay = (base => function () { // eslint-disable-line no-global-assign
  const had = new Set(document.querySelectorAll('.foe-say')), r = base.apply(this, arguments);
  const col = $('monsters'); if (!col) return r;
  const c = col.getBoundingClientRect();
  for (const b of document.querySelectorAll('.foe-say')) {
    if (had.has(b)) continue;
    const w = b.offsetWidth / 2, x = parseFloat(b.style.left), lo = c.left + w, hi = c.right - w;
    if (x === x && lo <= hi) b.style.left = `${Math.min(Math.max(x, lo), hi)}px`;
  }
  return r;
})(foeSay);
pill198 = (base => function () { // eslint-disable-line no-global-assign
  if (!shadow199()) return base.apply(this, arguments);
  return livingMonsters().length > 1 ? ['<b>One core</b> Hit the <em>glowing</em> beast', false] : ['<b>One core</b> Last beast: <em>finish it</em>', false];
})(pill198);
v180Hud = (base => function () { // eslint-disable-line no-global-assign
  const on = shadow199() && state.v180 && !state.v180.done && state.monsters.length && livingMonsters().length && !['won', 'lost', 'reward', 'choose', 'formation', 'map'].includes(state.phase);
  if (!on) return base.apply(this, arguments);
  let hud = $('v180Hud'); const [html] = pill198();
  if (!hud) { hud = document.createElement('div'); hud.id = 'v180Hud'; hud.className = 'i15-hud v180-hud'; document.body.appendChild(hud); }
  if (hud._h !== html) { hud._h = html; hud.innerHTML = html; }
  hud.classList.remove('is-low');
})(v180Hud);
