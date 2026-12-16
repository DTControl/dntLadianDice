// LadianDice v160 (user, Dec 14): build-synergy items. Picks should push a run toward an archetype.
//   Bulwark Mantle   (Uncommon) your shields stay between turns (they still go at the end of the fight).
//   Bulwark Spikes   (Rare)     your attacks deal + your current shield. Together with the Mantle: the Bulwark build.
//   Encore Medal     (Rare)     every second Ult you use this fight fires twice (x2).
//   Spite Knuckle    (Uncommon, 5 side versions) / Spite Crown (Common, the Ult version): that face becomes a light
//                    melee that deals 1 per status stack on the field (Burn, Poison + clouds, Weaken, Dampen, Bleed,
//                    Mark, Shock), anyone, either side.
// Tier protocol (v142): upside pips minus the replaced face, x scope. Scores are in each item's `why`.
// The changing numbers (shield bonus, Spite count) sit ON the die number, like Rising Tide (v143), and lock in on use.

// ---------- the items ----------
const V160_FAMILIES = [];
const v160Plain = (name, rarity, icon, desc, mods, why) => V160_FAMILIES.push({ name, rarity, icon, why, text: desc, versions: [{ desc, mods }] });
const SPITE_TEXT = 'a light melee that deals 1 for every status stack on the field (Burn, Poison and clouds, Weaken, Dampen, Bleed, Mark, Shock; anyone, either side)';
v160Plain('Bulwark Mantle', 'Uncommon', 'tower', 'Bulwark: your shields stay between turns. They only fall off when the fight ends.', [{ type: 'keepShield' }],
  'Keyword, no pips of its own: worth about the shield you carry over each turn, 2-3. Uncommon. With Bulwark Spikes it is the Bulwark build.');
v160Plain('Bulwark Spikes', 'Rare', 'buckler', 'Bulwark: your attacks deal extra damage equal to your current shield.', [{ type: 'shieldStrike' }],
  'About +1.5 average shield x 3 attacks = 4.5: Rare. Much more next to Bulwark Mantle, Stinger\'s Iron Hide or a shield-heavy die.');
v160Plain('Encore Medal', 'Rare', 'crown', 'Every second Ult you use in a fight fires twice (x2). A gold aura shows when the next Ult is the double one.', [{ type: 'ultEcho' }],
  'x2 = the Ult\'s pips again (5-7 with its keywords), on half the Ults: about 3.5. Twin Rune scored 3 and is Rare, so Rare.');
V160_FAMILIES.push({ name: 'Spite Knuckle', rarity: 'Uncommon', icon: 'skull',
  why: 'Usually 2-4 stacks mid-fight (+0 on turn 1, 6+ with Burn/Poison teams) + Light 1 - lost side 2 = about 2: Uncommon.',
  text: `One of your sides becomes ${SPITE_TEXT}. Comes in 5 versions: Left, Top, Middle, Bottom, Right.`,
  versions: POS5.map(pos => ({ suffix: POS_LABEL[pos], desc: `Your ${POS_LABEL[pos]} side becomes ${SPITE_TEXT}.`, mods: [{ type: 'face', pos, set: 'Sword 1', spite: true }] })) });
V160_FAMILIES.push({ name: 'Spite Crown', rarity: 'Common', icon: 'skull',
  why: 'Same face as the Spite Knuckle, but it replaces your Ult (worth 5-6): about 3 - 5 = below 0, so Common. It still counts as an Ult (Encore Medal).',
  text: `Your Ult becomes ${SPITE_TEXT}. It still counts as your Ult.`,
  versions: [{ suffix: 'Ult', desc: `Your Ult becomes ${SPITE_TEXT}. It still counts as your Ult.`, mods: [{ type: 'face', pos: 'ult', set: 'Sword 1', spite: true }] }] });

for (const f of V160_FAMILIES) {
  for (const v of f.versions) {
    const name = v.suffix && f.versions.length > 1 ? `${f.name} (${v.suffix})` : f.name, key = keyOf(name);
    ITEMS[key] = { name, rarity: f.rarity, icon: f.icon, desc: v.desc, mods: v.mods, family: f.versions.length > 1 ? f.name : null, late: false, why: f.why, build: /^Bulwark/.test(f.name) ? 'Bulwark' : null };
    itemKeyByName[name] = key;
  }
  FAMILY_OF[f.name] = { name: f.name, rarity: f.rarity, icon: f.icon, keys: f.versions.map(v => keyOf(v.suffix && f.versions.length > 1 ? `${f.name} (${v.suffix})` : f.name)), text: f.text };
}

// ---------- Spite: count the status stacks on the field ----------
function statusStacksOnField() {
  if (!state || state.screen !== 'battle') return 0;
  let n = 0;
  for (const u of [...livingHeroes(), ...livingMonsters()]) {
    n += (u.burn || 0) + (u.tox || 0) + Math.floor((u.weaken || 0) / 5) /* v177: Weaken stays all fight, so 1 per 5 stacks */ + (u.dampen || 0) + (u.bleed > 0 ? 1 : 0) + (u.mark || 0) + (u.shock || 0);
  }
  for (const z of [state.zones || {}, state.pzones || {}]) for (const v of Object.values(z)) n += v > 0 ? v : 0; // poison clouds on the squares
  return n;
}
const _liveSides159 = liveSides;
liveSides = function (unit) { // eslint-disable-line no-global-assign
  const out = _liveSides159.apply(this, arguments);
  if (!unit || unit.foe || !unit.items || !unit.items.length || (unit.sides || []).length !== 6) return out;
  const sp = allMods(unit).filter(m => m.type === 'face' && m.spite);
  if (!sp.length) return out;
  const res = out.slice(), n = statusStacksOnField();
  for (const m of sp) {
    const i = posIndex(m.pos); if (i < 0 || !res[i]) continue;
    res[i] = { ...res[i], action: 'Damage', value: n + (res[i].gearPlus || 0), tags: (res[i].tags || []).filter(t => t !== 'ranged'), heavy: false, light: true, spite: true, label: 'Spite', ult: i === 0 || undefined, gear: true };
  }
  return res;
};

// ---------- numbers on the die: Spite and Bulwark Spikes follow the field until the die is used ----------
const isAtkRoll = r => r && (r.action === 'Damage' || r.action === 'Colossus');
const _applyPassives159 = applyPassives;
applyPassives = function () { // eslint-disable-line no-global-assign
  _applyPassives159();
  for (const h of state.heroes || []) {
    if (h.dead || !h.roll || h.used) continue;
    if (h.roll.spite) { // the count is locked in when the die is used
      const want = statusStacksOnField(), had = h.roll.spiteN ?? want;
      if (want !== had) h.roll.value = Math.max(0, h.roll.value + want - had);
      h.roll.spiteN = want;
    }
    if (isAtkRoll(h.roll)) {
      const want = gearHas(h, 'shieldStrike') ? Math.max(0, h.shield || 0) : 0, had = h.roll.bulwark || 0;
      if (want !== had) { h.roll.value += want - had; h.roll.bulwark = want; }
    }
    // Encore Medal: the 2nd, 4th... Ult of the fight is x2. Shown on the die the moment it lands on the Ult.
    if (gearHas(h, 'ultEcho')) {
      const charged = (h.ultN || 0) % 2 === 1;
      if (h.roll.ult && charged && !h.echoSet && h.double !== 'ready') { h.double = 'ready'; h.dblN = 2; h.echoSet = true; h.roll.x2 = true; }
      else if (h.echoSet && !(h.roll.ult && charged)) { if (h.double === 'ready') h.double = null; h.echoSet = false; }
    }
  }
};
const _rollHero159 = rollHero;
rollHero = function (hero) { // eslint-disable-line no-global-assign
  if (hero.echoSet) { if (hero.double === 'ready') hero.double = null; hero.echoSet = false; } // a reroll: applyPassives decides again
  const r = _rollHero159(hero);
  if (r.spite) r.spiteN = statusStacksOnField();
  return r;
};

// ---------- Encore Medal: count the Ults used this fight ----------
const _v141Used159 = v141Used;
v141Used = function () { // eslint-disable-line no-global-assign
  const seen = state.usedIds || {};
  for (const h of state.heroes.filter(x => x.used && !seen[x.id] && !x.moved && x.roll && x.roll.ult)) {
    h.ultN = (h.ultN || 0) + 1;
    if (h.echoSet) { h.echoSet = false; log(`Encore Medal: ${h.name}'s Ult fired twice.`); }
    else if (gearHas(h, 'ultEcho')) log(`Encore Medal: ${h.name}'s next Ult fires twice.`);
  }
  return _v141Used159();
};
const _v141FightStart159 = v141FightStart;
v141FightStart = function () { for (const h of state.heroes) { h.ultN = 0; h.echoSet = false; } return _v141FightStart159(); }; // eslint-disable-line no-global-assign

// ---------- Bulwark Mantle: shields stay between turns ----------
const _startTurn159 = startTurn;
startTurn = function () { // eslint-disable-line no-global-assign
  const kept = {};
  for (const h of state.heroes || []) if (!h.dead && h.shield > 0 && gearHas(h, 'keepShield')) kept[h.id] = h.shield;
  for (const h of state.heroes || []) h.echoSet = false;
  const r = _startTurn159.apply(this, arguments);
  for (const h of state.heroes || []) if (kept[h.id] && !h.dead) { h.shield = (h.shield || 0) + kept[h.id]; log(`Bulwark: ${h.name} keeps Shield ${kept[h.id]}.`); }
  return r;
};

// ---------- the slab: chips and auras ----------
const _slabStatus159 = slabStatus;
slabStatus = function (u, foe) { // eslint-disable-line no-global-assign
  const st = _slabStatus159(u, foe);
  if (foe || !u || u.dead) return st;
  if (gearHas(u, 'keepShield') && u.shield > 0) st.push(['shield', `⛨${u.shield} keep`, `Bulwark Mantle: this Shield ${u.shield} stays into next turn`]);
  if (gearHas(u, 'shieldStrike') && u.shield > 0) st.push(['shield', `⛨→+${u.shield}`, `Bulwark Spikes: attacks deal +${u.shield} (the current shield)`]);
  if (gearHas(u, 'ultEcho') && (u.ultN || 0) % 2 === 1) st.push(['x2', 'Ult x2', 'Encore Medal: the next Ult this fight fires twice']);
  return st;
};
const _v143Aura159 = v143Aura;
v143Aura = function (h) { // eslint-disable-line no-global-assign
  const a = _v143Aura159(h);
  if (a || !h || h.dead || state.screen !== 'battle' || h.charmed) return a;
  if (gearHas(h, 'shieldStrike') && h.shield > 0 && h.roll && !h.used && isAtkRoll(h.roll)) return 'is-bulwark-aura';
  if (gearHas(h, 'ultEcho') && h.echoSet && h.roll && !h.used) return 'is-encore-aura';
  if (h.roll && h.roll.spite && !h.used && h.roll.value > 0) return 'is-spite-aura';
  return '';
};

// ---------- die help text ----------
const _sideHelp159 = sideHelp;
sideHelp = function (sd) { // eslint-disable-line no-global-assign
  const t = _sideHelp159(sd) || '';
  if (!sd || !sd.spite) return t;
  return `Spite: melee, light (free pick of the exposed foes). Deals 1 for every status stack on the field, anyone, either side (Burn, Poison and clouds, Weaken, Dampen, Bleed, Mark, Shock). Now ${statusStacksOnField()}.`;
};
