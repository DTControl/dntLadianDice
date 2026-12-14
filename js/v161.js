// LadianDice v161 (user, Dec 14): fight visuals pass.
//   1. Intent arrows (and area boxes) are darker, wider and see-through. Before you roll they softly breathe in and out;
//      once you roll they're hidden, and an enemy's arrow fades back in while you hover or tap that enemy (or its card is open).
//   2. The hearts row on the board is now a number panel: heart + HP (/max), what it drops to after the shown hits,
//      and a shield chip with what the hits will eat.
//   3. Enemy slabs get a red rim.

// ---------- 1. arrows ----------
const aimFocus = { hover: null, tap: null, out: null, outT: 0 };
const aimPreRoll = () => state.screen === 'battle' && state.phase === 'intent' && !state.ourRoll;
function aimFocusId() { return (state.phase === 'enemy' && state.actingFoe) || aimFocus.hover || aimFocus.tap || (state.ui && state.ui.foe) || null; }
const _drawAims160 = drawAims;
let aimLast = null, aimLastT = 0;
drawAims = function () { // eslint-disable-line no-global-assign
  _drawAims160.apply(this, arguments);
  const svg = $('aims'); if (!svg) return;
  const pre = aimPreRoll(), id = aimFocusId(), now = performance.now();
  if (id !== aimLast) { // the focus moved: the old arrow fades out, the new one fades in
    if (aimLast) { aimFocus.out = aimLast; aimFocus.outT = now; setTimeout(() => state.screen === 'battle' && drawAims(), 420); }
    aimLast = id; aimLastT = now;
  }
  svg.classList.toggle('aims-pre', pre && !id);
  svg.classList.toggle('aims-focus', !pre || !!id);
  const inAge = now - aimLastT, outAge = now - aimFocus.outT;
  const leaving = aimFocus.out && aimFocus.out !== id && outAge < 400 ? aimFocus.out : null;
  for (const el of svg.querySelectorAll('[data-foe]')) { // redraws keep the fade where it was (negative delay), so renders never restart it
    const f = !!id && el.dataset.foe === id, l = !!leaving && el.dataset.foe === leaving;
    el.classList.toggle('is-focus', f); el.classList.toggle('is-leaving', l);
    el.style.animationDelay = f && inAge < 350 ? `-${Math.round(inAge)}ms` : l ? `-${Math.round(outAge)}ms` : '';
    if (f && inAge >= 350) el.style.animation = 'none';
  }
};
function setAimFocus(kind, id) {
  const before = aimFocusId();
  aimFocus[kind] = id;
  if (before !== aimFocusId() && state.screen === 'battle') drawAims();
}
// Which enemy is under the pointer (disabled slab buttons included, so hit-test by position).
function foeAt(x, y) {
  for (const el of document.elementsFromPoint(x, y)) {
    const m = el.closest && el.closest('#monsters .monster[data-id]');
    if (m && !m.classList.contains('is-dead')) return m.dataset.id;
    if (el.id === 'monsters' || el.id === 'party') break;
  }
  return null;
}
let aimHoverRaf = 0;
window.addEventListener('pointermove', e => {
  if (state.screen !== 'battle' || e.pointerType === 'touch' || aimHoverRaf) return;
  aimHoverRaf = requestAnimationFrame(() => { aimHoverRaf = 0; setAimFocus('hover', foeAt(e.clientX, e.clientY)); });
}, { passive: true });
window.addEventListener('pointerdown', e => {
  if (state.screen !== 'battle') return;
  const id = foeAt(e.clientX, e.clientY);
  setAimFocus('tap', id && id !== aimFocus.tap ? id : null);
}, { passive: true });
// a new turn starts clean
const _startTurn161 = startTurn;
startTurn = function () { aimFocus.tap = null; aimFocus.hover = null; state.actingFoe = null; return _startTurn161.apply(this, arguments); }; // eslint-disable-line no-global-assign

// ---------- 2. the HP number panel on the board ----------
const _hearts160 = hearts;
hearts = function (hp, max, o = {}) { // eslint-disable-line no-global-assign
  if (!o.board) return _hearts160.apply(this, arguments);
  const n = Math.max(0, hp), sh = Math.max(0, o.shield || 0);
  // user (Dec 15): at 5 HP or less with no shield, back to heart symbols (one per HP left, no empty ones); above 5 or with a shield, the number
  if (n <= 5 && !sh) return _hearts160.call(this, n, n, o).replace('class="hearts', 'class="hearts is-few');
  const burn = Math.min(n, o.burn || 0), pois = Math.min(n - burn, o.poison || 0), threat = Math.min(n - burn - pois, o.threat || 0);
  const after = n - burn - pois - threat, loss = n - after;
  const shUsed = Math.min(sh, (o.shieldThreat || 0) + (o.shieldTox || 0)), shAfter = sh - shUsed;
  const tone = threat ? 'is-t' : burn ? 'is-b' : pois ? 'is-p' : '';
  const low = n > 0 && n <= Math.max(2, Math.ceil(max / 4));
  const dead = loss > 0 && after <= 0;
  const tip = `${n}/${max} HP${sh ? `, ${sh} shield` : ''}${burn ? `, ${burn} will burn away` : ''}${pois ? `, ${pois} to poison` : ''}${threat ? `, about to take ${threat}` : ''}${o.over ? `, dies with ${o.over} to spare` : ''}`;
  const hpPart = `<span class="hn-hp"><i class="ht l-f r-f"></i><b class="hn-v">${n}</b>${loss || shUsed ? '' : `<small>/${max}</small>`}</span>`; // the max steps aside when a prediction needs the room
  const drop = loss > 0 ? `<span class="hn-to ${tone}">▸${dead ? `KO${o.over > 0 ? `<small>-${o.over}</small>` : ''}` : after}</span>` : '';
  const shPart = sh ? `<span class="hn-sh${o.warded ? ' is-warded' : ''}${o.shieldTox && !o.shieldThreat ? ' is-p' : ''}"><i class="ht sh l-f r-f"></i><b>${sh}</b>${shUsed ? `<span class="hn-to">▸${shAfter}</span>` : ''}</span>` : '';
  return `<div class="hearts is-num${low ? ' is-low' : ''}${n === 0 ? ' is-zero' : ''}${loss ? ' is-threat' : ''}" title="${tip}" aria-label="${tip}">${hpPart}${drop}${shPart}</div>`;
};
