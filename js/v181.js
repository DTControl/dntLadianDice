// v181 (user playtest, Dec 16):
//  1. Fight-start status reset now runs in REAL fights too. v141FightStart was only called by the Test Lab fight
//     builder, so Doom, marks, Blood Scent, Raven charges etc. carried over from fight to fight in a real run.
//  2. Dundee's Blood Scent says who fed it: the chip and a callout name the last enemy that died and the kill count.
//     It resets every fight (via 1).
//  3. The dead leave their gear behind: a fallen member's items go back to your bag (state.stash).
//  (Also in this version: Euler's start-of-Act-1 Super Rare is gone (actstart.js), the Field Dressing reward always
//   asks who to heal (v180.js), and Aelita's summons never open a 2nd front row (game.js foeSummon).)

// ======================= 1. Clean statuses at the start of every real fight =======================
setupFight = (base => function () { // eslint-disable-line no-global-assign
  dropDeadGear181();
  const r = base.apply(this, arguments);
  try { v141FightStart(); } catch (e) { console.warn('v181 fight start', e); }
  return r;
})(setupFight);

// ======================= 2. Blood Scent: who died last, how many kills, resets each fight =======================
{
  const fs = v141FightStart;
  v141FightStart = function () { // eslint-disable-line no-global-assign
    for (const h of state.heroes || []) { h.scentLast = null; h.scentKills = 0; }
    return fs.apply(this, arguments);
  };
}
v141After = (base => function () { // eslint-disable-line no-global-assign
  const seen = state.deadSeen || {};
  const fresh = (state.monsters || []).filter(m => m.hp <= 0 && !seen[m.id]);
  const r = base.apply(this, arguments);
  if (fresh.length) for (const d of livingHeroes().filter(x => hasPassive(x, 'bloodScent'))) {
    const last = fresh[fresh.length - 1];
    d.scentLast = last.name; d.scentKills = (d.scentKills || 0) + fresh.length;
    const pic = d.portrait;
    if (typeof v180Call === 'function' && pic) v180Call(d.name, pic, `${last.name} is down. I smell blood: my next Ult deals <b>+${d.ultBonus}</b>.`, 2600);
  }
  return r;
})(v141After);
slabStatus = (base => function (u, foe) { // eslint-disable-line no-global-assign
  const st = base.apply(this, arguments);
  if (!foe && u && u.ultBonus > 0) {
    const i = st.findIndex(x => /Blood Scent/.test(x[2] || ''));
    const kills = u.scentKills || Math.round(u.ultBonus / 4);
    const txt = `Blood Scent: ${kills} kill${kills > 1 ? 's' : ''} this fight${u.scentLast ? `, last to die: ${u.scentLast}` : ''}. His next Ult deals +${u.ultBonus}. Resets every fight.`;
    if (i >= 0) st[i] = ['x2', `🩸+${u.ultBonus}`, txt];
  }
  return st;
})(slabStatus);
if (typeof LEVEL_PASSIVES !== 'undefined' && LEVEL_PASSIVES.dundee && LEVEL_PASSIVES.dundee[0])
  LEVEL_PASSIVES.dundee[0][3] = 'Every enemy that dies this fight gives +4 to his next Ult. The chip shows the bonus, the kill count and who died last. Resets every fight.';

// ======================= 3. The dead leave their gear behind =======================
function dropDeadGear181() {
  const dead = (state.heroes || []).filter(h => h.dead && h.items && h.items.length);
  for (const h of dead) {
    const left = h.items.filter(Boolean);
    h.itemsLeft = [...left]; // the graveyard can still say what they carried
    (state.stash = state.stash || []).push(...left);
    h.items = [];
    log(`${h.name} fell. Their gear stays with the team: ${left.map(k => ITEMS[k] ? ITEMS[k].name : k).join(', ')} (in your bag).`);
  }
  return dead.length;
}
// After a win (before the item pick and Team Setup) the fallen's gear is already in the bag.
offerReward = (base => function () { // eslint-disable-line no-global-assign
  dropDeadGear181();
  return base.apply(this, arguments);
})(offerReward);
render = (base => function () { // eslint-disable-line no-global-assign
  if (state.screen !== 'battle' || state.team) { try { if (dropDeadGear181()) saveRun && saveRun(); } catch (e) { console.warn('v181 gear', e); } }
  return base.apply(this, arguments);
})(render);
