// v195 (user, Dec 18): "put a button so I can go to a finish of Act 1 in the test area".
// Test Lab > "Act 1 finish" (menu tile, and the last card of Events > Story route) starts a throwaway run with the
// final boss (Infinite + Catastrophe + Penumbra) just beaten: the real victory screen, Euler's "Act 1 Complete"
// scene, then the next-act roll. Nothing is saved (sandbox run, see v156 labRun).
// Test fixture only: no gameplay values change.

if (typeof LAB_EVENTS !== 'undefined') {
  const story = LAB_EVENTS.find(g => /Story/.test(g[0]));
  if (story && !story[1].some(x => x[0] === 'act1fin'))
    story[1].push(['act1fin', 'Act 1 finish', 'Final boss just beaten: victory, Euler\'s thanks, then the next act', 'art/cards/euler_smile.jpg', ['act1fin']]);

  labRun = (base => function (id) { // eslint-disable-line no-global-assign
    const ev = labFind(id); if (!ev || ev[4][0] !== 'act1fin') return base.apply(this, arguments);
    // the run as it stands at the final boss (step 8), without the Tops handover scene
    const how = ev[4], se = storyEnter;
    ev[4] = ['step', 8]; storyEnter = () => {}; // eslint-disable-line no-global-assign
    try { base.call(this, id); } finally { storyEnter = se; ev[4] = how; } // eslint-disable-line no-global-assign
    state.inv15 = null; state.inv15Done = false; state.tops = true;
    state.typhoonAsk = true; state.actEndShown = null;
    // set up the real final boss lineup, skip its intro, and drop it at once
    const sf = startFight;
    startFight = () => {}; // eslint-disable-line no-global-assign
    try { startBattle('boss'); } finally { startFight = sf; } // eslint-disable-line no-global-assign
    for (const m of state.monsters) { m.hp = 0; m.shield = 0; }
    log('Test Lab: the final boss is down.');
    return afterUse(); // the real "won" path: victory screen, then Euler's Act 1 end, then the next act
  })(labRun);
}

// Its own tile on the Test Lab menu, so it is one tap away.
if (typeof LAB_MENU !== 'undefined' && !LAB_MENU.some(x => x[0] === 'act1fin'))
  LAB_MENU.splice(LAB_MENU.findIndex(x => x[0] === 'events') + 1, 0,
    ['act1fin', '⚑', 'Act 1 finish', 'Final boss just beaten: victory, Euler\'s thanks, the next-act roll.']);
testEdit = (base => function (what, id) { // eslint-disable-line no-global-assign
  if (what === 'lab' && id === 'act1fin') return labRun('act1fin');
  return base.apply(this, arguments);
})(testEdit);
