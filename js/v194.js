// LadianDice v194 (user, Dec 18): xN = REUSE the die N times.
// "the x2 should let you reuse the dice ... if it's at x4 you use it and then it has x3 and then x2 and then x1."
// Before: x2/x4 fired the same effect on the SAME target back to back (two hits on one foe, two heals on one ally).
// Now: a die with xN is used once on whatever you pick, then it stays unused with x(N-1) and stays selected, so you
// pick again (another foe, another ally, or the same one). x1 is a plain die: its last use spends it.
// Covers every source of xN: Rage/Inferno (next turn), Crown of Echoes, First Strike Hourglass, Twin Rune faces,
// Shadow Partner, Encore Medal, Echo Deck. Kichiro's Rewrite Fate x2 already worked this way and is left alone.
//
// How: the entry points that START a use (tapHero, hitMonster, hitColumn, useOnHero, pickSide, moveHere) hide the x
// from the older code (h.double = null) so it does a single use, and remember the count in h.xnLeft. afterUse then
// gives the die back with one less. Rage stays out: Rage multiplies the NEXT turn's x (x2 Rage = x4), as before.
// Dodge, Retribution and Guard twice in one turn mean nothing, so their x is simply spent, as before.

const XN_SKIP194 = new Set(['Rage', 'Dodge', 'Retribution', 'Guard', 'Blank', 'Echo']);
const xnCount194 = h => (h && !h.dead && !h.used && h.roll && h.double === 'ready' && !XN_SKIP194.has(h.roll.action) ? Math.max(2, h.dblN || 2) : 0);
const midFlow194 = h => !!h && (state.picking === h.id || state.rewriteBy === h.id && state.picking || state.moving && state.moveBy === h.id || state.placing === h.id || (state.operate && state.operate.by === h.id));

// Take the x off the die for one use. Returns an undo for when nothing got used (a tap on an invalid target).
function xnTake194(h) {
  if (!h || h.xnLeft) return null; // already taken for this use (a wrapper calls another wrapper)
  const n = xnCount194(h); if (!n) return null;
  h.xnLeft = n; h.double = null;
  return () => {
    if (h.used || state.anim || midFlow194(h) || !h.xnLeft) return;
    h.double = 'ready'; h.dblN = h.xnLeft; h.xnLeft = 0; // the tap did nothing: the x stays as it was
  };
}
const xnWrap194 = (fn, who) => function () {
  const h = who.apply(this, arguments);
  const undo = xnTake194(h);
  const out = fn.apply(this, arguments);
  if (undo) undo();
  return out;
};
const selHero194 = () => hero(state.selected);
tapHero = xnWrap194(tapHero, function (id) { // eslint-disable-line no-global-assign
  const s = selHero194(), a = selectedAction();
  if (s && a && a.target === 'hero') return s; // a support die picked: this tap aims it at someone
  const h = hero(id);
  return h && state.selected === id ? h : null; // the second tap on an instant (Recruit, Prayer, Suit...) fires it
});
hitMonster = xnWrap194(hitMonster, selHero194); // eslint-disable-line no-global-assign
hitColumn = xnWrap194(hitColumn, selHero194); // eslint-disable-line no-global-assign
useOnHero = xnWrap194(useOnHero, selHero194); // eslint-disable-line no-global-assign

// Give the die back after each use, one x less.
function xnGiveBack194() {
  for (const h of state.heroes || []) {
    if (!h.xnLeft) continue;
    if (midFlow194(h)) continue; // Move / Rewrite / Operate still choosing: not used yet
    if (!h.used) continue; // still flying (the animation sets used at the end)
    const left = h.xnLeft - 1; h.xnLeft = 0;
    if (h.dead || left < 1 || state.phase !== 'assign' || !livingMonsters().length || !h.roll) continue;
    h.used = false;
    if (left >= 2) { h.double = 'ready'; h.dblN = left; } else { h.double = null; h.dblN = 0; }
    state.selected = h.id; state.warn = null;
    log(`${h.name}'s ${sideName(h.roll)} can be used again${left >= 2 ? ` (x${left} left)` : ' (last use)'}: pick a target.`);
    if (!INSTANT) { try { flash(h.id, 'is-x2'); } catch (e) { /* fx only */ } }
  }
}
afterUse = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  if (out && typeof out.then === 'function') return out.then(r => { xnGiveBack194(); render(); return r; });
  xnGiveBack194(); if ((state.heroes || []).some(h => h.xnLeft === 0 && state.selected === h.id)) render();
  return out;
})(afterUse);
// A side that is chosen in a second step (Move: tap the ally, then the square) gives the die back once it lands.
moveHere = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  if ((state.heroes || []).some(h => h.xnLeft && h.used && !midFlow194(h))) { xnGiveBack194(); render(); }
  return out;
})(moveHere);

// A new roll or a new turn: nothing pending carries over.
startTurn = (base => function () { // eslint-disable-line no-global-assign
  for (const h of state.heroes || []) h.xnLeft = 0;
  return base.apply(this, arguments);
})(startTurn);

// The die shows how many uses are left: x4, x3, x2.
dieBadge = (base => function (h) { // eslint-disable-line no-global-assign
  const html = base.apply(this, arguments);
  const n = h && h.double === 'ready' && !h.used ? Math.max(2, h.dblN || 2) : 0;
  return n > 2 ? html.replace('<i class="x2-tag">x2</i>', `<i class="x2-tag">x${n}</i>`) : html;
})(dieBadge);

// Rules text.
if (typeof WORDS187 !== 'undefined' && WORDS187 && typeof WORDS187 === 'object') {
  for (const k of Object.keys(WORDS187)) if (typeof WORDS187[k] === 'string' && /twice in a row|activates twice/i.test(WORDS187[k]) && /x2/i.test(k + WORDS187[k])) WORDS187[k] = 'xN: the die can be used N times. Use it, and it stays with one x less (x4, x3, x2, then a plain die): pick a new target every time.';
}
ruSupportHtml = (base => function () { // eslint-disable-line no-global-assign
  return String(base.apply(this, arguments)).replace(/<b>x2 on a die<\/b><span>[^<]*(<b>[^<]*<\/b>[^<]*)*<\/span>/,
    '<b>xN on a die</b><span>The die can be used N times: use it, and it stays with one x less (x4, x3, x2, then a plain die). Pick a new target every time: two foes, two allies, or the same one twice. Akuma\'s Rage puts it on his next die.</span>');
})(ruSupportHtml);
slabStatus = (base => function (u, foe) { // eslint-disable-line no-global-assign
  const st = base.apply(this, arguments);
  if (Array.isArray(st)) for (const s of st) if (s && s[0] === 'x2' && /in a row/.test(s[2] || '')) s[2] = `x${u.dblN || 2}: this die can be used ${u.dblN || 2} times, on a new target each time`;
  return st;
})(slabStatus);
// Item texts: "fires twice" now means two uses, each on its own target.
for (const it of Object.values(typeof ITEMS !== 'undefined' ? ITEMS : {})) {
  if (it && typeof it.desc === 'string') it.desc = it.desc.replace(/fires twice \(x2\)/g, 'can be used twice (x2), on a new target each time').replace('Every die this hero uses fires twice. Always x2.', 'Every die this hero rolls can be used twice, on a new target each time. Always x2.').replace(/this die fires twice/, 'this die can be used twice (x2)');
}
