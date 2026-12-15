// v154 (user, Dec 10): Act 1 drop targets: about 2 Super Rares and 5 to 7 Rares offered per run, the rest Common > Uncommon.
// The math (cards offered on reward screens, Act 1 story run):
//   fight 1 (now gives a pick, the "pick 1 of 3 after every win" rule) 3 + encounter 1 ~3 + encounter 2 ~1.5 + encounter 3 ~1.5
//   + the Typhon fight 3 = about 12 normal cards, plus the mid boss's 3 (Rare/Super Rare only).
//   At 40/22/28/10: Super Rare 12 x 10% = 1.2 + mid boss 3 x 10/38 = 0.8 -> 2.0. Rare 12 x 28% = 3.4 + mid boss 2.2 -> 5.6.
//   Common 4.8, Uncommon 2.6. Opt-in extras on top: the Typhoon pick (3 Super Rares), Team Zaza (3 Super Rares), shops.
ARC_RATES[1] = [40, 22, 28, 10];

// Fight 1 gives its pick of 3 too, then Euler's Choosing Day scene opens as before (rewardDone -> finishNode).
const fight1Story154 = () => !state.detour && state.fightInAct === 1 && state.fightKind === 'fight' && typeof sceneDef === 'function' && !!sceneDef('afterFight1');
const _winHasPick154 = winHasPick;
winHasPick = function () { // eslint-disable-line no-global-assign
  if (!state.testMode && !state.arena && fight1Story154() && storyOn()) return true;
  return _winHasPick154.apply(this, arguments);
};
const _afterWin154 = afterWin;
afterWin = function () { // eslint-disable-line no-global-assign
  const key = `${state.act}:${state.fightInAct}`;
  if (!state.testMode && !state.arena && !state.snoopoJob && storyOn() && fight1Story154() && !state.chosen[key]) {
    state.chosen[key] = true;
    return offerReward();
  }
  return _afterWin154.apply(this, arguments);
};

// v154b (user): Team Zaza and the mid boss drop at normal rates (no more Rare/Super Rare-only picks). The Typhoon's
// Super Rare pick stays. Clyde's library is rarer: 1 in 10 per wheel (was 1 in 7).
ENCOUNTER.clyde = 1 / 10;
const _afterWin154b = afterWin;
afterWin = function () { // eslint-disable-line no-global-assign
  if (!state.testMode && state.zazaRevenge) {
    state.zazaRevenge = false; state.zazaAt = null;
    log('Team Zaza is beaten. They drop their purse and their gear.');
    return offerReward();
  }
  return _afterWin154b.apply(this, arguments);
};
const _offerReward154 = offerReward;
offerReward = function () { // eslint-disable-line no-global-assign
  if (state.fightKind !== 'mid') return _offerReward154.apply(this, arguments);
  state.fightKind = 'fight'; state.midAsFight154 = true; // the plain draw: no Rare-only filter
  try { return _offerReward154.apply(this, arguments); } finally { state.fightKind = 'mid'; state.midAsFight154 = false; }
};
