// LadianDice v143 (user, Dec 9 playtest): passive auras + bonuses on the die, no one-time items, Vampire Fang shows on the dice,
// and a short input lock whenever the screen changes (taps were landing on the screen underneath mid-transition).

// ---------- passives that change a rolled number: put it on the die, and glow ----------
const dampenOnField = () => [...livingHeroes(), ...livingMonsters()].reduce((a, u) => a + (u.dampen || 0), 0);
const _applyPassives142 = applyPassives;
applyPassives = function () { // eslint-disable-line no-global-assign
  _applyPassives142();
  for (const h of state.heroes || []) {
    if (h.dead || !h.roll || h.used || !h.roll.ult) continue;
    // Rodrik's Rising Tide: +1 per Dampen stack on the field, locked in when the die is used
    if (hasPassive(h, 'tideRising') && (h.roll.action === 'Damage' || h.roll.kraken)) {
      const want = dampenOnField(), had = h.roll.tide || 0;
      if (want !== had) { h.roll.value += want - had; h.roll.tide = want; }
    }
    // Dundee's Blood Scent: the stored bonus is on the Ult's number (hitMonster then spends it)
    if (hasPassive(h, 'bloodScent')) {
      const want = h.ultBonus || 0, had = h.roll.scent || 0;
      if (want !== had) { h.roll.value += want - had; h.roll.scent = want; }
    }
  }
};
function v143Aura(h) {
  if (!h || h.dead || state.screen !== 'battle' || h.charmed) return '';
  if (hasPassive(h, 'tideRising') && dampenOnField() > 0) return 'is-tide-aura';
  if (hasPassive(h, 'bloodScent') && h.ultBonus > 0) return 'is-scent-aura';
  if (hasPassive(h, 'burnFeast') && h.roll && !h.used && elementOf(h.roll) === 'Fire' && livingMonsters().some(m => m.burn > 0)) return 'is-feast-aura';
  return '';
}

// ---------- Vampire Fang: the melee sides really carry Lifesteal, so the dice show it ----------
const _liveSides142 = liveSides;
liveSides = function (unit) { // eslint-disable-line no-global-assign
  const out = _liveSides142(unit);
  if (!unit || unit.foe || !gearHas(unit, 'meleeLifesteal')) return out;
  return out.map(sd => (sd.action === 'Damage' || sd.action === 'Colossus') && !(sd.tags || []).includes('ranged') && !(sd.tags || []).includes('lifesteal') ? { ...sd, tags: [...(sd.tags || []), 'lifesteal'], gear: true } : sd);
};

// ---------- one-time items are gone (user): no bag items drop, sell or start in the bag ----------
for (const k of Object.keys(STARTING_BAG)) STARTING_BAG[k] = 0;
drawItems = function () { return []; }; // eslint-disable-line no-global-assign

// ---------- input lock while the screen changes ----------
let uiLockUntil = 0, uiSig = '';
const _render142 = render;
render = function () { // eslint-disable-line no-global-assign
  const r = _render142.apply(this, arguments);
  const sig = [state.screen, state.phase, state.ui ? (state.ui.card || state.ui.foe || state.ui.def || 'ui') : '', state.team ? 'team' : '', state.rules ? 'rules' : '', state.event ? state.event.stage || 'ev' : '', state.scene ? 'scene' : ''].join('|');
  if (sig !== uiSig) {
    const first = !uiSig; uiSig = sig;
    if (!first && !INSTANT) {
      uiLockUntil = performance.now() + 300;
      document.body.classList.add('ui-lock');
      setTimeout(() => { if (performance.now() >= uiLockUntil - 5) document.body.classList.remove('ui-lock'); }, 310);
    }
  }
  return r;
};
for (const ev of ['click', 'pointerdown']) window.addEventListener(ev, e => {
  if (performance.now() < uiLockUntil && !(e.target.closest && e.target.closest('.cine, .act-intro'))) { e.stopImmediatePropagation(); e.preventDefault(); }
}, true);
