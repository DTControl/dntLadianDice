// v201 (after playing every fight by hand, Dec 29): enemies spread their attacks, and Team Zaza is shorter.
//   1. A Light attack still takes a kill when it has one (user, v138). Otherwise it used to lean on whoever had the least
//      HP, so every fight became "keep Gideon alive". Now it goes for someone nobody else is aiming at this turn, and not
//      the unit this enemy went for last turn. Backstab (the weakest), Heavy (the most HP) and Bow (your back row) keep their rules.
//   2. Team Zaza: less HP, and Bianca's second Regenerate is 1. Her Ultimate stays Regen 3 (user, v107).
// Not touched: boss fights, the Arena, Act 1.5, Aelita, Snoopo.
const spread201 = () => !state.testMode && !arenaVs() && !bossFight197() && !['snoopo', 'typhon', 'inv15'].includes(state.fightKind);
smartPick = (base => function (m, roll, pool) { // eslint-disable-line no-global-assign
  if (!spread201() || !isFoeAttack(roll) || pool.length < 2) return base.apply(this, arguments);
  const dmg = (roll.value || 0) + rallyFor(m);
  if (pool.some(h => h.hp + (h.shield || 0) <= dmg)) return base.apply(this, arguments);
  const now = `${state.fight}:${state.turn}`, fresh = x => x.aim201 && x.aim201.at === now;
  const last = m.aim201 ? (m.aim201.at === now ? m.aim201.last : m.aim201.id) : null;
  const load = h => 2 * livingMonsters().filter(x => x !== m && fresh(x) && x.aim201.id === h.id).length + (h.id === last ? 1 : 0);
  const low = Math.min(...pool.map(load)), t = pick(pool.filter(h => load(h) === low));
  m.aim201 = { at: now, id: t.id, last };
  return t;
})(smartPick);

Object.assign(BAL197.foes, {
  'Vod Blod': [8, 8, null], 'Vestia': [6, 6, null],
  'Bianca': [5, 5, ['Regenerate 3', 'Fire 2', 'Regenerate 1', 'Rally 1', 'Heal 2', 'Shield 2']],
});
for (const n of ['Vod Blod', 'Vestia', 'Bianca']) {
  const m = MONSTERS.find(x => x.name === n), [lo, hi, die] = BAL197.foes[n];
  m.hpMin = lo; m.hpMax = hi; if (die) MONSTER_DICE[n] = die;
}
if (typeof FACE_CACHE !== 'undefined') FACE_CACHE.clear();
