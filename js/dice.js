// LadianDice — dice math.
// One function turns (die + list of modifiers) into a result with a readable breakdown.

function rollFace(dieKey) {
  const die = DICE[dieKey];
  if (die.faces) return die.faces[Math.floor(Math.random() * die.faces.length)];
  return 1 + Math.floor(Math.random() * die.sides);
}

function maxFace(dieKey) {
  const die = DICE[dieKey];
  return die.faces ? Math.max(...die.faces) : die.sides;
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

// Returns { rolls: [n...], bonus: n, total: n, text: '6+4+1', exploded: bool }
function rollWithMods(dieKey, mods) {
  let times = 1;
  let bonus = 0;
  let explode = false;
  for (const m of mods) {
    if (m.type === 'extraRoll') times += m.count;
    else if (m.type === 'bonus') bonus += m.value;
    else if (m.type === 'explode') explode = true;
  }

  const rolls = [];
  let exploded = false;
  const top = maxFace(dieKey);
  for (let i = 0; i < times; i++) {
    let r = rollFace(dieKey);
    rolls.push(r);
    let chain = 0;
    while (explode && r === top && chain < 3) {
      exploded = true;
      r = rollFace(dieKey);
      rolls.push(r);
      chain++;
    }
  }

  const total = rolls.reduce((a, b) => a + b, 0) + bonus;
  let text = rolls.join('+');
  if (bonus) text += (bonus > 0 ? '+' : '') + bonus;
  return { rolls, bonus, total, text, exploded };
}

// Short label for a unit's dice, e.g. "d6+1", "2×d6", "d6!" (! = explodes)
function diceLabel(unit) {
  const mods = allMods(unit);
  let times = 1, bonus = 0, explode = false;
  for (const m of mods) {
    if (m.type === 'extraRoll') times += m.count;
    else if (m.type === 'bonus') bonus += m.value;
    else if (m.type === 'explode') explode = true;
  }
  let s = (times > 1 ? times + '×' : '') + unit.die + (explode ? '!' : '');
  if (bonus) s += (bonus > 0 ? '+' : '') + bonus;
  return s;
}
