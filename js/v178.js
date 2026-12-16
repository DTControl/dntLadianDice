// v178 (user, Dec 16): Kichiro's L3 Rewrite Fate x2 kept working, but after the first rewrite he was deselected and
// nothing said he had one more. Now he stays picked up, with a prompt to tap the next ally.
pickSide = (base => function () { // eslint-disable-line no-global-assign
  const by = state.rewriteBy && hero(state.rewriteBy);
  const out = base.apply(this, arguments);
  if (by && by.rewroteOnce && !by.used && !by.dead) {
    state.selected = by.id;
    state.warn = `${by.name} can rewrite one more die: tap another ally.`;
    render();
  }
  return out;
})(pickSide);
