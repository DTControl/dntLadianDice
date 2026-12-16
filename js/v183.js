// v183 (user, Dec 16):
//  1. A lone enemy whose dice are only Ranged attacks (or Blank) can never act again (Ranged needs an ally in front)
//     and can't heal or call help: it surrenders right away instead of wasting the player's time.
//  2. LEADERS: a unit whose death ends the whole fight (Karibo in the spies fight; on our side, the Snoopo horse).
//     When an enemy leader stands exposed (nobody in front of it in its column), the enemy AI steps a unit in front of it
//     at the start of the turn (one square, the normal move rule), or the leader steps behind cover itself.

// ======================= 1. The lone ranger gives up =======================
const helpless183 = m => {
  const sides = m.sides || [];
  return sides.length > 0 && sides.every(sd => {
    if (!sd || sd.action === 'Blank') return true;
    const a = FOE_ACTIONS[sd.action];
    return !!(a && a.attack && a.reach === 'R'); // a Ranged attack: useless with nobody in front
  });
};
surrenderCheck = (base => function () { // eslint-disable-line no-global-assign
  if (base.apply(this, arguments)) return true;
  if (state.testMode || state.arena || ['mid', 'boss'].includes(state.fightKind) || state.phase === 'won') return false;
  const foes = livingMonsters();
  if (foes.length !== 1 || (state.awayFoes || []).length || !helpless183(foes[0])) return false;
  const m = foes[0];
  m.surrendered = true; m.hp = 0; m.noted = true;
  log(`${m.label} ${m.name} is alone with nothing but ranged shots and nobody to hide behind. ${m.name} throws down the weapon and surrenders!`);
  if (!INSTANT) foeSay(m.id, 'Alright, alright! I give up!', 2000);
  return true;
})(surrenderCheck);

// ======================= 2. Leaders =======================
// Who ends the fight when they die. Foes: Karibo (spies). Ours: the Snoopo escort horse.
function isLeader183(u) {
  if (!u) return false;
  if (state.monsters && state.monsters.includes(u)) return isSpies180() && (u.kind || u.name) === 'Karibo' || !!u.leader;
  return !!u.escort;
}
// Enemy cells as [band index, col]; band 0 = the far back, last band = the front row.
function leaderGuard183() {
  if (state.screen !== 'battle' || arenaVs()) return;
  const L = livingMonsters().find(isLeader183); if (!L || L.stunned) return;
  ensureCols();
  const bands = foeBands();
  const bi = x => bands.findIndex(([r, s]) => r === (x.row === 'back' ? 'back' : 'front') && s === (x.sub || 0));
  const free = (b, c) => b >= 0 && b < bands.length && c >= 0 && c <= 2 && !livingMonsters().some(x => bi(x) === b && x.col === c) && !takenCells().has(`${bands[b][0]}:${bands[b][1]}:${c}`);
  const covered = (b, c, except) => livingMonsters().some(x => x !== except && x.col === c && bi(x) > b);
  const put = (u, b, c) => { u.row = bands[b][0]; u.sub = bands[b][1]; u.col = c; };
  const lb = bi(L), lc = L.col;
  if (covered(lb, lc)) return; // somebody already stands in front
  const front = bands.length - 1;
  // a) the square right in front of the leader is free: a neighbour of that square steps in
  if (lb < front && free(lb + 1, lc)) {
    const tb = lb + 1, tc = lc;
    const guard = livingMonsters().filter(x => x !== L && !x.rooted && !x.stunned && ((bi(x) === tb && Math.abs(x.col - tc) === 1) || (x.col === tc && bi(x) === tb + 1)))
      .sort((a, b) => b.hp - a.hp)[0];
    if (guard) { put(guard, tb, tc); return said183(guard, L, `${guard.label} ${guard.name} steps in front of ${L.name}.`); }
  }
  // b) the leader steps sideways or back into a square that has someone in front of it
  const opts = [[lb, lc - 1], [lb, lc + 1], [lb - 1, lc]].filter(([b, c]) => free(b, c) && covered(b, c, L));
  if (opts.length) { const [b, c] = opts[0]; put(L, b, c); return said183(L, L, `${L.name} falls back behind the line.`); }
  // c) the leader is in the front row: it steps back, and a neighbour fills its square
  if (lb === front && free(lb - 1, lc)) {
    const guard = livingMonsters().find(x => x !== L && !x.rooted && !x.stunned && bi(x) === lb && Math.abs(x.col - lc) === 1);
    if (guard) { put(L, lb - 1, lc); put(guard, lb, lc); return said183(guard, L, `${L.name} falls back and ${guard.label} ${guard.name} takes the front.`); }
  }
}
function said183(mover, L, line) {
  log(line);
  if (!INSTANT) setTimeout(() => { foeSay(mover.id, mover === L ? 'Cover me!' : `Protect ${L.name}!`, 1600); flash(mover.id, 'is-attacking'); }, 120);
}
startTurn = (base => function () { // eslint-disable-line no-global-assign
  try { if (state.monsters && state.monsters.length) leaderGuard183(); } catch (e) { console.warn('v183 guard', e); }
  return base.apply(this, arguments);
})(startTurn);

// ======================= 3. The leader sash (user picked C, subtler, top-right corner, no star) =======================
// A thin diagonal sash over the stone's top-right corner with a small knot and two tails. Red = theirs, blue = ours.
function sash183() {
  if (state.screen !== 'battle') return;
  const want = new Map();
  for (const m of livingMonsters()) if (isLeader183(m)) want.set(`.monster[data-id="${m.id}"]`, 'red');
  for (const h of livingHeroes()) if (isLeader183(h)) want.set(`#party [data-unit="${h.id}"]`, 'blue');
  document.querySelectorAll('.sash183').forEach(s => { const host = s.parentElement; if (!host || ![...want.keys()].some(q => host.matches(q))) s.remove(); });
  for (const [q, col] of want) {
    const el = document.querySelector(q); if (!el || el.querySelector(':scope > .sash183')) continue;
    const s = document.createElement('i'); s.className = `sash183 is-${col}`; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<b class="sb"></b><b class="sk"></b><b class="st1"></b><b class="st2"></b>';
    el.appendChild(s);
  }
}
render = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  try { sash183(); } catch (e) { console.warn('v183 sash', e); }
  return r;
})(render);
// The ★ chip goes: the sash says it. Tapping the stone's card/HUD still explains the rule.
slabStatus = (base => function (u, foe) { // eslint-disable-line no-global-assign
  return base.apply(this, arguments).filter(x => x[0] !== 'leader');
})(slabStatus);
