// v177 (user, Dec 16): drop rates. Rare and Super Rare are real rarities again, and so are characters.
//   Item tiers in Arc 1: Common 57%, Uncommon 37%, Rare 5%, Super Rare 1% (v154 had 40/22/28/10).
//   Each reward card has a 5% chance to be a character instead of gear (was "entries / (families + entries)",
//   about 1 in 3). Which character: weighted by their own tier with the same odds, so a Super Rare recruit is rare too.
//   Euler hands you one sure Super Rare at the start of Act 1 (actstart.js).
//   Later arcs keep the v142 draft rates for now.
ARC_RATES[1] = [57, 37, 5, 1];
const RECRUIT_CHANCE177 = 0.05;
recruitSwap = function (itemKey, around = []) { // eslint-disable-line no-global-assign
  const it = ITEMS[itemKey]; if (!it || state.testMode) return null;
  if (Math.random() >= RECRUIT_CHANCE177) return null;
  const taken = around.map(x => typeof x === 'string' ? (x.startsWith('hero:') ? x.slice(5) : null) : x && x.kind === 'hero' ? x.key : null).filter(Boolean);
  const tw = tierWeights();
  const tiers = TIER_NAMES.map((r, i) => [recruitEntries(r, taken), tw[i] || 0]).filter(([es, w]) => es.length && w > 0);
  if (!tiers.length) return null;
  let x = Math.random() * tiers.reduce((a, t) => a + t[1], 0);
  const got = tiers.find(t => (x -= t[1]) < 0) || tiers[tiers.length - 1];
  return pick(pick(got[0]));
};
