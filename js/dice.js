// LadianDice — dice math.
// Results are decided here. The tray only shows them.

function rollSide(dieKey) {
  return 1 + Math.floor(Math.random() * DICE[dieKey].sides);
}

// Collect a unit's own mods plus the mods of every item it holds.
function allMods(unit) {
  const mods = [...(unit.mods || [])];
  for (const itemId of unit.items || []) {
    const item = ITEMS[itemId];
    if (item) mods.push(...item.mods);
  }
  return mods;
}

function modFlags(unit) {
  const f = { bonus: 0, advantage: false, explode: false, atk: 0, ranged: false, heavy: false, hp: 0, shield: 0 };
  for (const m of allMods(unit)) {
    if (m.type === 'bonus') f.bonus += m.value;
    else if (m.type === 'atk') f.atk += m.value;
    else if (m.type === 'heavy') { f.heavy = true; f.atk += m.value || 0; }
    else if (m.type === 'ranged') f.ranged = true;
    else if (m.type === 'hp') f.hp += m.value;
    else if (m.type === 'shield') f.shield += m.value;
    else if (m.type === 'advantage') f.advantage = true;
    else if (m.type === 'explode') f.explode = true;
  }
  return f;
}

// The side the die really shows: gear that aims at a position (faces.js liveSides) is applied here.
function heroSide(hero, side) {
  return (typeof liveSides === 'function' ? liveSides(hero) : hero.sides)[side - 1];
}

// A hero's roll.
// Returns { thrown: [{side, kept}], action, value, text }
//   thrown = every physical die that goes in the tray, in order.
function rollHero(hero) {
  const f = modFlags(hero);
  const sides = DICE[hero.die].sides;
  const forced = hero.forced; // Roll Picker: this throw lands where the player chose
  if (forced) delete hero.forced;
  const first = forced || rollSide(hero.die);
  const thrown = [{ side: first, kept: true }];
  let side = first;

  if (f.advantage && !forced) {
    const second = rollSide(hero.die);
    const better = heroSide(hero, second).value > heroSide(hero, first).value;
    thrown.push({ side: second, kept: better });
    thrown[0].kept = !better;
    side = better ? second : first;
  }

  const hs = heroSide(hero, side); // keep every side field (heavy, recoil, ...): dropping them broke Heavy and Charge
  let { action, value, tags, pool, label, face, regen } = hs;
  const parts = [value];
  if (f.explode && side === 1 && action !== 'Blank') { // the Ult side (position 1) throws again
    const extra = rollSide(hero.die);
    thrown.push({ side: extra, kept: true, bonus: true });
    const add = heroSide(hero, extra).value;
    value += add;
    parts.push(add);
  }
  if (action !== 'Blank' && f.bonus) { value += f.bonus; parts.push(f.bonus); }
  const out = {};
  if (action === 'Damage' || action === 'Colossus') { // gear that changes attacks (v110)
    if (f.atk) { value += f.atk; parts.push(f.atk); }
    if (f.ranged && !(tags || []).includes('ranged')) tags = [...(tags || []), 'ranged'];
    if (f.heavy) out.heavy = true;
  }

  return { ...hs, ...out, thrown, side, action, value, tags, pool, label, face, regen, text: parts.length > 1 ? parts.join('+') : '' };
}

// A monster's roll: the number is the damage.
function rollMonster(m) {
  const f = modFlags(m);
  const side = rollSide(m.die);
  if (m.sides) { const sd = m.sides[side - 1] || { action: 'Blank', value: 0 }; return { thrown: [{ side, kept: true }], side, action: sd.action, value: sd.value, pink: sd.pink, neon: sd.neon, zaza: sd.zaza, heavy: sd.heavy, stun: sd.stun, curse: sd.curse, bleed: sd.bleed, ult: sd.ult, face: sd.face, fstyle: sd.fstyle }; } // v144: Stun/Curse/Bleed flags ride along
  return { thrown: [{ side, kept: true }], side, action: 'Hit', value: Math.max(0, side + f.bonus), fstyle: 'foe' };
}

// Short label for a unit's dice, e.g. "d6", "2×d6", "d6!" (! = explodes), "d8+1"
function diceLabel(unit) {
  const f = modFlags(unit);
  let s = (f.advantage ? '2×' : '') + unit.die + (f.explode ? '!' : '');
  if (f.bonus) s += (f.bonus > 0 ? '+' : '') + f.bonus;
  return s;
}
