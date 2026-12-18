// LadianDice v193 (Dec 18, user: "test everything in the game"): fixes from the full skill/item/passive test pass.
//
// 1. Item numbers were text. data.js builds the stat items (HP, Shield, Attack, Bonus, Heavy) from the sheet rows with
//    String(value).split(','), so their mods held "1" instead of 1. modFlags then added text to numbers:
//      Whetstone / Lucky Ring:  a Damage 2 roll became "201" (one-shot anything). Headsman Axe: "202".
//      Leather Cap + Iron Helm: +12 max HP instead of +3 ("012"); with Troll Heart on top, +124.
//      Buckler / Tower Shield:  the fight-start shield was the text "01" / "03", and later shields glued on as text.
//    Fix: turn every numeric item value into a real number, once, before anything reads it.
// 2. A saved run made before this fix can hold a hero whose max HP was inflated by (1). gearHp() recomputes the gear
//    bonus from the items and corrects by the difference, so calling it on load repairs those heroes.
// 3. Test Lab: gear given on the Fights tab now also gives its max HP (makeMember never called gearHp there).

(function fixItemNumbers193() {
  const num = v => (typeof v === 'string' && /^\s*-?\d+(\.\d+)?\s*$/.test(v) ? Number(v) : v);
  for (const it of Object.values(typeof ITEMS !== 'undefined' ? ITEMS : {})) {
    for (const m of it.mods || []) for (const k of ['value', 'add']) if (k in m) m[k] = num(m[k]);
  }
})();

loadRun = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  try { for (const h of state.heroes || []) if (h && !h.dead && (h.items || []).length + (h.gearHp ? 1 : 0)) gearHp(h); } catch (e) { /* old save: leave it */ }
  return r;
})(loadRun);

startTest = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  if (state.screen === 'battle') for (const h of state.heroes || []) if ((h.items || []).length) gearHp(h);
  return r;
})(startTest);

// 4. Kalius L3 Volatile (user, Dec 18: "should not stack, it's just poison"): Volatile IS the fire + poison blast for
//    his poison. It used to go off AND then the v182 Fire + Poison explosion went off on the same foe, so neighbours
//    took 4. Now the Volatile blast spends that foe's Burn and Poison, so the v182 explosion has nothing left to use.
volatileBlast = (base => function (h, m) { // eslint-disable-line no-global-assign
  const fires = !!(m && hasPassive(h, 'volatile') && m.burn > 0 && m.hp > 0);
  const r = base.apply(this, arguments);
  if (fires && m) {
    // Alchemy (burning + poisoned = Doom 2) still counts before the Burn and Poison are spent.
    if (m.hp > 0 && !m.kaliusDoomed && partyHas('alchemy') && ((m.tox || 0) + zoneAt(m)) > 0) { m.kaliusDoomed = true; addDoom(m, 2); }
    m.burn = 0; m.tox = 0;
  }
  return r;
})(volatileBlast);
if (typeof LEVEL_PASSIVES !== 'undefined' && LEVEL_PASSIVES.kalius && LEVEL_PASSIVES.kalius[1])
  LEVEL_PASSIVES.kalius[1][3] = 'His poison (a vial or a dart) landing on a burning enemy explodes: 2 damage to every enemy around it (the 3x3). This is its Fire + Poison blast, so it does not also explode a second time.';
