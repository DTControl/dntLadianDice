// v153 (user, Dec 10): the Thief's stolen face shows on his die as the face he took, and x2 works on (almost) every die.

// ---------- 1. Steal (user): "should have his dice modified with that face, so we see what he can roll now" ----------
// The side keeps the hero's face picture (std key) everywhere a foe face is drawn: card, net, mini card, 3D cube, intent.
// Dodge/Stealth become a foe Hide (he slips out of reach) instead of a plain sword.
const _stealSide153 = stealSide;
stealSide = function (m, t) { // eslint-disable-line no-global-assign
  const i = t && t.roll ? rolledIndex(t) : -1, sd = i >= 0 ? t.sides[i] : null, look = sd ? faceArt(sd, dieStyleOf(t)) : null;
  const j = Math.max(0, ((m.intent && m.intent.roll && m.intent.roll.side) || 1) - 1);
  const before = m.sides && m.sides[j];
  const out = _stealSide153.apply(this, arguments);
  const now = m.sides && m.sides[j];
  if (now && now !== before && now.stolenFrom) {
    let ns = now;
    if (sd.action === 'Dodge') ns = { ...parseFoeSide('Hide'), fstyle: now.fstyle, stolenFrom: now.stolenFrom };
    ns = { ...ns, stolenArt: look, stolenName: sideName(sd) };
    m.sides = m.sides.map((x, k) => k === j ? ns : x);
    if (state.ui && state.ui.foe === m.id) render();
  }
  return out;
};
const _foeFaceArt153 = foeFaceArt;
foeFaceArt = function (sd) { // eslint-disable-line no-global-assign
  return sd && sd.stolenArt ? sd.stolenArt : _foeFaceArt153.apply(this, arguments);
};
const _rollMonster153 = rollMonster;
rollMonster = function (m) { // eslint-disable-line no-global-assign
  const r = _rollMonster153.apply(this, arguments);
  const sd = r && m && m.sides && m.sides[(r.side || 1) - 1];
  if (sd && sd.stolenArt) { r.stolenArt = sd.stolenArt; r.stolenFrom = sd.stolenFrom; }
  return r;
};

// ---------- 2. x2 (user): "Laedina had a x2 and ulted. Instead of 2 ults in a row I only got one. Unacceptable." ----------
// Attacks and heals already fire twice. Every other die (Ults, Recruit, Mark, Poison, Confuse, Thick Skin, Prayer...) now
// goes again right after the first use. Only the ones where twice means nothing are left alone: Dodge, Retribution, Guard,
// Rage (Rage already stacks to x4), Move.
const NO_X2_153 = new Set(['Dodge', 'Retribution', 'Guard', 'Rage', 'Move', 'Blank']);
function x2Again153(h, left, fire) {
  const step = () => {
    if (left <= 0 || !h || h.dead || state.phase !== 'assign' || !livingMonsters().length) return;
    if (state.anim || state.makeRoom) return setTimeout(step, 120);
    if (state.placing) state.placing = null; // the first one stays where it landed
    left--; h.used = false; state.selected = h.id;
    log(`x2: ${h.name}'s ${sideName(h.roll)} goes again.`);
    if (!INSTANT) flash(h.id, 'is-x2');
    fire();
    if (left > 0) setTimeout(step, INSTANT ? 0 : 200);
  };
  setTimeout(step, INSTANT ? 0 : 250);
}
const x2Times153 = h => (h && h.double === 'ready' && !h.used && h.roll && !NO_X2_153.has(h.roll.action) ? Math.max(2, h.dblN || 2) : 0);
const _tapHero153 = tapHero;
tapHero = function (id) { // eslint-disable-line no-global-assign
  const h = hero(id), a = selectedAction();
  const self = h && state.selected === id && !(a && a.target === 'hero' && state.selected !== id);
  const n = self ? x2Times153(h) : 0;
  const out = _tapHero153.apply(this, arguments);
  if (n && h.used && h.double === 'ready') { // the side used itself up without spending the x2
    h.double = null; x2Again153(h, n - 1, () => _tapHero153(h.id));
  }
  return out;
};
const _hitMonster153 = hitMonster;
hitMonster = function (mid) { // eslint-disable-line no-global-assign
  const h = hero(state.selected), n = x2Times153(h), args = arguments;
  const out = _hitMonster153.apply(this, args);
  if (n && h.used && h.double === 'ready') {
    h.double = null;
    x2Again153(h, n - 1, () => { const m = state.monsters.find(x => x.id === mid); if (m && m.hp > 0) _hitMonster153.apply(this, args); else { h.used = true; state.selected = null; render(); } });
  }
  return out;
};

// ---------- 3. Light gear on a Heavy side (user: "Balasar's middle has become light and targeted but the image is still the same") ----------
// A Colossus (heavy) side that gear makes Light stops being a Colossus: it is a light Targeted attack, drawn as the knife.
const _applyKw153 = applyKw;
applyKw = function (sd, kw) { // eslint-disable-line no-global-assign
  const out = _applyKw153.apply(this, arguments);
  if (kw === 'light' && out && out.action === 'Colossus' && !out.smite) {
    return { ...out, action: 'Damage', heavy: false, light: true, face: 'knife', tags: (out.tags || []).filter(t => t !== 'heavy'), label: out.label && /heavy|colossus/i.test(out.label) ? null : out.label };
  }
  return out;
};
