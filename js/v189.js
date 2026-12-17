// v189 (user, Dec 17): the Act II war timer ("Actia" kit: art/ui/actia/, spec in AI_HANDOVER.md).
// ACT 2 ONLY. Acts 1 and 1.5 keep their own route banner and rules.
//
// Rules
// - One shared TURN budget (A2_CFG.limit) over the 7 eligible encounters before the deadline battle at Protagonia
//   (the route's 'Boss' slot, which is not counted). Turns spent and encounters done are tracked separately:
//   the bar moves by turns, one diamond lights per settled encounter (even at 0 turns).
// - A battle costs the rounds actually played, the winning round included (state.turn starts at 1, so a first-round
//   win costs 1). A surrender win is the same path. Rerolls and single hero actions cost nothing extra.
// - An event costs what A2_CFG.eventCosts says for its ID: an explicit number, 0 included. An event with no
//   configured cost is NOT settled (no silent default) and a warning is logged. An event that launches a fight
//   settles once, as its parent event, with policy 'battle' (the fight's rounds) or a fixed number.
// - Settlement happens once, the moment the result is final (inside afterUse, before gold, rewards, the route moving
//   on or a save), and is kept in state.a2.ledger by stable slot ID with before / cost / after / ordinal.
//   A second settle of the same ID returns the first result. Saved with the run (saveRun/loadRun wrappers).
// - Overrun keeps the real turns spent; the screen shows max(0, limit - spent).
// - Deadline: the game has no rule yet for running out (open question for the user). Crossing the limit fires ONE
//   notification, the counter shows 0, the route carries on as normal. No loss, no early battle.
//
// Screen
// - Victory screen: for the 7 eligible results, vicRouteHtml's artwork is replaced by this timer (canvas 360x150 drawn
//   from the layers, live HTML labels on top); the "Next:" line stays right under it. Everything else keeps the old route.
// - The tally starts ~0.9 s after the victory appears and ends in ~1.3 s, before the rewards open. Re-renders, the
//   reward step, Team Setup and reloads draw the settled frame. Tap, reduced motion or INSTANT finish it at once.

const A2_CFG = {
  limit: ACT2.turns, // 40: the user's number (Dec 17)
  slots: 7, // eligible encounters before Protagonia
  ids: ['a2-beach', 'a2-e2', 'a2-e3', 'a2-e4', 'a2-e5', 'a2-e6', 'a2-e7'], // stable, one per route slot 0-6
  eventCosts: {}, // e.g. { 'a2-e3': 2 } once the user's Act 2 events are in. A missing ID = not settled.
  fightPolicy: {}, // for an event that launches a fight: { 'a2-e5': 'battle' } or a fixed number
  warnAt: 0.25, // alarm bar + warm label at or below 25% remaining
  deadline: 'Battle of Protagonia',
};
const a2SlotId = step => A2_CFG.ids[step] || null;
function a2New() { return { act: 2, run: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), limit: A2_CFG.limit, spent: 0, done: 0, ledger: {}, deadline: false, metBliz: false }; }
const a2On = () => state.act === 2 && state.a2 && state.a2.act === 2 && !state.testMode;
const a2Left = () => (state.a2 ? Math.max(0, state.a2.limit - state.a2.spent) : 0);

// Settle one encounter. Returns the ledger entry (the existing one on a repeat).
function a2Settle(id, cost, how) {
  const g = state.a2; if (!g || !id) return null;
  if (g.ledger[id]) return g.ledger[id];
  if (!(Number.isInteger(cost) && cost >= 0)) { console.warn(`Act 2 timer: ${id} has no valid cost (${cost}), not settled`); return null; }
  const before = g.spent, ordinal = g.done + 1;
  const e = { id, ordinal, before, cost, after: before + cost, how: how || 'battle', at: Date.now() };
  g.ledger[id] = e; g.spent = e.after; g.done = ordinal;
  if (before < g.limit && e.after >= g.limit && !g.deadline) { g.deadline = true; e.crossed = true; } // one-shot crossing
  return e;
}
// The win: a battle on an eligible slot settles with the rounds played. Hooked into fightGold(), which afterUse
// calls right after phase = 'won' and before the gold, rewards or any save (and only outside test fights).
fightGold = (base => function () { // eslint-disable-line no-global-assign
  try {
    if (a2On() && state.phase === 'won') {
      const id = a2SlotId(state.step), pol = id && A2_CFG.fightPolicy[id];
      if (id && state.route[state.step] !== 'Boss') {
        if (pol == null || pol === 'battle') a2Settle(id, Math.max(1, state.turn || 1), 'battle');
        else a2Settle(id, pol, 'event fight');
      }
    }
  } catch (e) { console.warn('v189 settle', e); }
  return base.apply(this, arguments);
})(fightGold);
// For Act 2 events (none yet): settle with the configured cost, or refuse.
function a2SettleEvent(id) {
  if (!a2On()) return null;
  if (!(id in A2_CFG.eventCosts)) { console.warn(`Act 2 timer: event ${id} has no configured cost`); return null; }
  return a2Settle(id, A2_CFG.eventCosts[id], 'event');
}

// ---------- persistence: the ledger rides in the run's save ----------
saveRun = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  try {
    if (state.testMode) return out;
    const raw = localStorage.getItem(SAVE_KEY); if (!raw) return out;
    const d = JSON.parse(raw); d.a2 = state.a2 && state.a2.act === 2 ? state.a2 : null; d.posterSeen = state.posterSeen || 0;
    localStorage.setItem(SAVE_KEY, JSON.stringify(d));
  } catch (e) { /* no save */ }
  return out;
})(saveRun);
loadRun = (base => function () { // eslint-disable-line no-global-assign
  const ok = base.apply(this, arguments);
  if (!ok) return ok;
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null') || {};
    state.posterSeen = d.posterSeen || state.posterSeen || 0;
    const g = d.a2;
    if (g && g.ledger) state.a2 = g;
    else if (g && typeof g.turns === 'number') { // the v188 counter (no history): keep its count, flag it
      state.a2 = { ...a2New(), spent: g.turns, legacy: true };
      console.warn('Act 2 timer: old save without encounter history; turns kept, diamonds unknown');
    } else if (state.act === 2) { state.a2 = { ...a2New(), legacy: true }; }
  } catch (e) { /* keep what loaded */ }
  return ok;
})(loadRun);

// ---------- the timer component ----------
const A2T_FILES = ['01-coast', '02-dusk', '03-sun', '04-ridge', '05-ridge-dusk', '06-gate', '07-surf-0', '07-surf-1', '08-bezel', '09-track', '10-gold', '10-alarm', '11-pointer', '12-empty', '12-lit', '12-new'];
const A2T = { img: null, anim: null, loop: 0, t0: performance.now(), flareAt: 0, said: {} };
function a2tImages() {
  if (A2T.img) return A2T.img;
  A2T.img = {};
  for (const f of A2T_FILES) { const im = new Image(); im.onload = () => a2tDrawAll(); im.src = art(`art/ui/actia/${f}.png`); A2T.img[f] = im; }
  return A2T.img;
}
// The result this victory screen shows: the ledger entry of the current slot, if it is one of the 7.
function a2tEntry() {
  if (!a2On() || state.phase !== 'won' && state.phase !== 'reward') return null;
  const id = a2SlotId(state.step);
  return id && state.route[state.step] !== 'Boss' ? state.a2.ledger[id] || null : null;
}
const a2Compact = () => innerHeight < 700;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function a2tHtml(e) {
  const g = state.a2, left = Math.max(0, g.limit - e.after);
  const sum = `Encounter ${e.ordinal} of ${A2_CFG.slots}: ${plural(e.cost, 'turn')} used, ${left} of ${g.limit} left before the ${A2_CFG.deadline}.`;
  return `<div class="a2t${a2Compact() ? ' is-compact' : ''}" data-id="${e.id}" role="img" aria-label="${sum}">
    <canvas class="a2t-cv" width="360" height="${a2Compact() ? 102 : 150}"></canvas>
    <div class="a2t-txt" aria-hidden="true">
      <span class="a2t-dl">${A2_CFG.deadline.toUpperCase()}</span>
      <span class="a2t-left"></span>
      <span class="a2t-used">+${plural(e.cost, 'turn')} used</span>
    </div></div>`;
}
vicRouteHtml = (base => function (settled) { // eslint-disable-line no-global-assign
  const e = a2tEntry();
  if (!e) return base.apply(this, arguments);
  const route = state.route, nx = Math.min(state.step + 1, route.length - 1);
  const next = route[nx] === 'Boss' ? `Next: the ${A2_CFG.deadline}` : `Next: ${route[nx]}`;
  return `${a2tHtml(e)}<div class="a2t-next">${next}</div><div class="a2t-sr" aria-live="polite"></div>`;
})(vicRouteHtml);

// p (0-1) and the numbers on screen right now: animated during the tally, else the settled values.
function a2tView(e) {
  const g = state.a2, a = A2T.anim && A2T.anim.id === e.id && !A2T.anim.done ? A2T.anim : null;
  const pending = !e.shown; // the victory just appeared: the timer still shows the turns before this result
  const spent = pending ? e.before : a ? a.shown : e.after, pv = pending ? e.before : a ? a.pv : e.after;
  return { spent, p: Math.min(1, Math.max(0, pv / g.limit)), left: Math.max(0, g.limit - spent), lit: !pending && (!a || a.lit) };
}
function a2tDraw(root, e, now) {
  const cv = root.querySelector('canvas'); if (!cv) return;
  const I = a2tImages(), x = cv.getContext('2d'), v = a2tView(e), p = v.p, oy = cv.height === 150 ? 0 : -48;
  const ok = k => I[k] && I[k].complete && I[k].naturalWidth;
  const img = (k, X, Y, a = 1, w, h) => { if (!ok(k) || a <= 0) return; x.globalAlpha = Math.min(1, a); if (w != null) x.drawImage(I[k], 0, 0, w, h, X, Y + oy, w, h); else x.drawImage(I[k], X, Y + oy); };
  const t = reduced() ? 0 : (now - A2T.t0) / 1000;
  x.imageSmoothingEnabled = false;
  x.clearRect(0, 0, cv.width, cv.height);
  const dusk = Math.pow(p, 1.5);
  img('01-coast', 0, 0); img('02-dusk', 0, 0, dusk);
  x.save(); x.beginPath(); x.rect(0, oy, 360, 104); x.clip(); // the sun stays inside the scene
  img('03-sun', 179, Math.round(17 + 50 * p) - 28, Math.min(1, 9 * (1 - p)));
  x.restore();
  img('04-ridge', 0, 0); img('05-ridge-dusk', 0, 0, dusk);
  const flare = A2T.flareAt && now - A2T.flareAt < 700 ? Math.sin(Math.PI * (now - A2T.flareAt) / 700) : 0;
  img('06-gate', 0, 0, 0.08 + p * p * (0.8 + 0.12 * Math.sin(7 * t)) + flare);
  img(Math.floor(t * 4) % 2 ? '07-surf-1' : '07-surf-0', 0, 0, 0.6 - 0.3 * p);
  img('08-bezel', 0, 0); img('09-track', 0, 0);
  const w = Math.round(324 * p), warn = v.left <= state.a2.limit * A2_CFG.warnAt;
  if (w > 0) img(warn ? '10-alarm' : '10-gold', 18, 99, 1, w, 5);
  img('11-pointer', 9 + w, 92);
  for (let i = 0; i < 7; i++) {
    const k = i < e.ordinal - 1 ? '12-lit' : i === e.ordinal - 1 ? (v.lit ? '12-new' : '12-empty') : '12-empty';
    img(k, 228 + 17 * i, 128);
  }
  x.globalAlpha = 1;
  // live labels
  const L = root.querySelector('.a2t-left');
  const txt = `${plural(v.left, 'turn')} left`;
  if (L && L.textContent !== txt) L.textContent = txt;
  if (L) L.classList.toggle('is-warn', warn);
  root.classList.toggle('is-compact', oy !== 0);
  root.classList.toggle('is-pending', !v.lit); // the "+N turns used" delta shows with the new diamond
}
// Scale the 360-wide label layer to the timer's width and squeeze labels that would leave their column.
function a2tFit(root) {
  const t = root.querySelector('.a2t-txt'), k = root.clientWidth / 360; if (!t || !k) return;
  t.style.transform = `scale(${k}) translateY(${root.classList.contains('is-compact') ? -48 : 0}px)`;
  for (const [sel, max] of [['.a2t-dl', 205], ['.a2t-left', 205], ['.a2t-used', 113]]) {
    const s = t.querySelector(sel); if (!s) continue;
    s.style.setProperty('--sq', 1);
    const wd = s.scrollWidth; if (wd > max) s.style.setProperty('--sq', (max / wd).toFixed(3));
  }
}
function a2tDrawAll(now = performance.now()) {
  document.querySelectorAll('.a2t').forEach(r => { const e = state.a2 && state.a2.ledger[r.dataset.id]; if (e) a2tDraw(r, e, now); });
}
// One loop while a timer is on screen and visible: the gate glow and the surf. Frozen when hidden or reduced motion.
function a2tLoop() {
  cancelAnimationFrame(A2T.loop);
  const tick = now => {
    const roots = document.querySelectorAll('.a2t');
    if (!roots.length) { A2T.loop = 0; return; }
    if (!document.hidden) a2tStep(now), a2tDrawAll(now);
    if (reduced() && !(A2T.anim && !A2T.anim.done)) { A2T.loop = 0; return; } // the still frame stays
    A2T.loop = requestAnimationFrame(tick);
  };
  A2T.loop = requestAnimationFrame(tick);
}
// The tally: the new diamond lights, then the turns step in over ~1.3 s, the count going down in sync.
function a2tStart(e) {
  if (!e || e.shown) return;
  e.shown = true; // a reopen, the reward step or a reload shows the settled frame from now on
  if (INSTANT || reduced() || state.phase !== 'won') return a2tSettled(e);
  A2T.anim = { id: e.id, from: e.before, to: e.after, t0: performance.now() + 250, shown: e.before, pv: e.before, lit: false, ticks: 0, done: false, dur: 1300 };
  Sfx.reveal ? Sfx.reveal(false) : Sfx.pop && Sfx.pop(2);
  a2tLoop();
}
function a2tStep(now) {
  const a = A2T.anim; if (!a || a.done) return;
  if (state.phase !== 'won' && state.phase !== 'reward') return a2tFinish(); // navigated away: settle, no stale callback
  a.lit = true;
  const n = a.to - a.from, u = Math.min(1, Math.max(0, (now - a.t0) / a.dur));
  const k = n ? Math.min(n, Math.floor(u * n + 1e-6)) : 0; // whole turns: 17 -> 16 -> 15 -> 14
  const shown = a.from + (u >= 1 ? n : k);
  if (shown !== a.shown) {
    a.shown = shown;
    if (a.ticks < 6) { a.ticks++; Sfx.typeBlip && Sfx.typeBlip(); }
    if (state.a2.limit - shown <= 0 && state.a2.limit - (shown - 1) > 0) A2T.flareAt = now; // reaching zero: the gate flares once
  }
  a.pv = a.from + n * (1 - Math.pow(1 - u, 2)); // the bar glides, the numbers step
  if (u >= 1) a2tFinish();
}
function a2tFinish() {
  const a = A2T.anim; if (!a || a.done) return;
  a.done = true;
  const e = state.a2 && state.a2.ledger[a.id];
  a2tSettled(e);
}
function a2tSettled(e) {
  if (!e) return;
  a2tDrawAll();
  const sr = document.querySelector('.a2t-sr');
  if (sr && !A2T.said[e.id]) { A2T.said[e.id] = true; sr.textContent = document.querySelector('.a2t')?.getAttribute('aria-label') || ''; }
  if (e.crossed && !e.toldDeadline) { e.toldDeadline = true; a2DeadlineNotice(); }
}
// The one-shot deadline notice (no rule decided yet: the route carries on).
function a2DeadlineNotice() {
  log(`Act II: the turn budget is spent. ${A2_CFG.deadline} is at hand.`);
  const el = document.createElement('div'); el.className = 'a2-deadline'; el.setAttribute('role', 'status');
  el.innerHTML = `<b>No turns left</b><span>The ${A2_CFG.deadline} won't wait any longer.</span>`;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('is-out'), 3200); setTimeout(() => el.remove(), 3800);
}
// The victory sequence: start the tally ~0.9 s in (the coins and the old route walk use the same clock).
vicSequence = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  const e = a2tEntry();
  clearTimeout(A2T.startT);
  if (e && !e.shown) A2T.startT = setTimeout(() => { if (state.phase === 'won') a2tStart(a2tEntry()); }, 900);
  return out;
})(vicSequence);
// Every render: draw whatever timer is on screen, fit its labels, keep the loop alive. Never touches the budget.
render = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  try {
    const roots = document.querySelectorAll('.a2t');
    if (roots.length) {
      roots.forEach(a2tFit);
      const e = a2tEntry();
      if (e && !e.shown && (state.phase !== 'won' || INSTANT || reduced())) { e.shown = true; } // no tally to wait for: settled frame
      if (e && e.shown && !(A2T.anim && A2T.anim.id === e.id && !A2T.anim.done)) a2tSettled(e); // reopen / reward / reload
      a2tDrawAll();
      if (!A2T.loop) a2tLoop();
    }
    a2Hud();
  } catch (err) { console.warn('v189 timer', err); }
  return out;
})(render);
addEventListener('resize', () => document.querySelectorAll('.a2t').forEach(a2tFit));
// A tap on the victory screen while the tally runs finishes it (and does nothing else).
document.addEventListener('click', ev => {
  if (!ev.target.closest || !ev.target.closest('.rv')) return;
  if (A2T.anim && !A2T.anim.done) return a2tFinish();
  const e = a2tEntry();
  if (e && !e.shown) { clearTimeout(A2T.startT); e.shown = true; a2tSettled(e); } // tapped before the tally began
}, true);
// A victory left early (INSTANT, or the next screen came first): the result shows settled.
if (typeof INSTANT !== 'undefined' && INSTANT) A2T.instant = true;

// ---------- the HUD: the settled turns left, in the top bar and as a pill during fights ----------
function a2ClockHtml() {
  const left = a2Left(), low = left <= state.a2.limit * A2_CFG.warnAt ? ' is-low' : '';
  return `<span class="hud-chip a2-clock${low}" title="Turns left before the ${A2_CFG.deadline}"><i class="a2-glass"></i><b>${left}</b></span>`;
}
hudHtml = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  return a2On() ? out.replace('<div class="hud-right">', `<div class="hud-right">${a2ClockHtml()}`) : out;
})(hudHtml);
function a2Hud() {
  const on = a2On() && state.screen === 'battle' && !['won', 'lost', 'reward', 'choose'].includes(state.phase) && state.route[state.step] !== 'Boss';
  let hud = $('a2Hud');
  if (!on) { if (hud) hud.remove(); return; }
  if (!hud) { hud = document.createElement('div'); hud.id = 'a2Hud'; hud.className = 'i15-hud a2-hud'; document.body.appendChild(hud); }
  const left = a2Left(), html = `<i class="a2-glass"></i> <em>${left}</em> left · round <b>${state.turn || 1}</b>`;
  if (hud._h !== html) { hud._h = html; hud.innerHTML = html; }
  hud.classList.toggle('is-low', left <= state.a2.limit * A2_CFG.warnAt);
}
