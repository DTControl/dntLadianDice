// v174 (user, Dec 15): from any hero's card, even mid-fight, tap L1 / L2 / L3 to see that level's die, HP and passive.
// It's a look only: the unit in the fight doesn't change. The tab of the hero's real level carries a "now" pip.
(() => {
  const peekable = h => h && !h.pawn && !h.foe && HEROES[h.hero] && !HEROES[h.hero].foe;
  const base = cardHtml;
  cardHtml = function () { // eslint-disable-line no-global-assign
    const ui = state.ui;
    if (!ui || !ui.card || ui.foe) return base.apply(this, arguments);
    const h = hero(ui.card);
    if (!peekable(h)) return base.apply(this, arguments);
    const def = HEROES[h.hero], peek = ui.peek && ui.peek !== h.level && def.levels[ui.peek] ? ui.peek : null;
    let out;
    if (peek) { // draw it as the Collection would, then put the real card state back
      state.ui = { def: h.hero, lvl: peek, side: ui.side };
      try { out = base.apply(this, arguments); } finally { state.ui = ui; }
    } else out = base.apply(this, arguments);
    const shown = peek || h.level;
    const tabs = [1, 2, 3].map(l => {
      const now = l === h.level ? ' is-now' : '', on = l === shown ? ' is-on' : '';
      return def.levels[l] ? `<button class="lvl-tab${on}${now}" data-action="cardPeek" data-id="${l}">L${l}</button>` : `<span class="lvl-tab is-todo${now}">L${l}</span>`;
    }).join('');
    out = out.replace(/<div class="hc-levels">[\s\S]*?<\/div>/, `<div class="hc-levels">${tabs}</div>`);
    if (peek) out = out.replace('<div class="hc-caption">', `<div class="hc-peek">Looking at <b>L${peek}</b>. ${escA(h.name)} is <b>L${h.level}</b> in this run. <button data-action="cardPeek" data-id="${h.level}">Back to L${h.level}</button></div><div class="hc-caption">`);
    return out;
  };
  // Capture phase, so it works in any fight phase (the main handler ignores most taps while enemies act).
  $app.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-action="cardPeek"]');
    if (!el || !state.ui || !state.ui.card) return;
    e.stopPropagation(); e.preventDefault();
    state.ui = { card: state.ui.card, peek: +el.dataset.id }; // the picked face belongs to the other level's die: clear it
    render();
  }, true);
})();
