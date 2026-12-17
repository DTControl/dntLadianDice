// v187 (user, Dec 17): "Remake the rules animations. Check every tooltip and explanation and clarify and make it more
// obvious and minimal." Loaded last. Three parts:
//   1. WORDS187: ONE short, plain text per keyword. The glossary pop-ups, the keyword chips, the status cards, the
//      first-time status toasts, the stone chip tips and the Rules all read it. Same names everywhere.
//   2. Text clean-up on side help, enemy side help, side names, items and passives: outdated rules out (Thunder that
//      "jumps once", Curse that adds damage, Weaken that wears off, "Doom 0"), "monster" -> "enemy", dev notes out.
//   3. The Rules animations, rebuilt from the game's own parts: real colour die faces (v184 art, v186 area grids),
//      stone tiles, the gem status chips from the stones (v163) and the combo stamps (v182). CSS keyframes on
//      transform/opacity only (60 fps), paused while off screen.

// =====================================================================================================
// 1. One text per keyword
// =====================================================================================================
const WORDS187 = {
  // attack types and weights
  Melee: 'Hits the first unit in a column. Only usable with nobody of yours in front of you.',
  Ranged: 'Hits any unit. Only usable with an ally in front of you.',
  Targeted: 'Hits any unit, no cover rules. Only Untargetable stops it.',
  Area: 'Hits every unit in a block of squares (the grid on the die shows the block). Usable from any row. The block stays put once shown: step out of it in time.',
  Light: 'You pick the target.',
  Heavy: 'Must hit the reachable unit with the most HP.',
  Self: 'Only affects the user. A symbol in a circle means Self.',
  Ultimate: 'The back side of the die, with a gold ring. The best side. Rolled like any other.',
  Rooted: 'Can\'t move.',
  // damage types
  Fire: 'Adds 1 Burn per hit.',
  Water: 'Adds 1 Dampen per hit.',
  Curse: 'Adds Weaken equal to the damage. Removes Strengthen first.',
  Electric: 'Adds Thunder: the hit\'s number on the target, +1 on each of its 4 neighbours.',
  Poison: 'Deals its stacks at the end of each turn, then drops by 1. Vials leave a cloud: end your turn in it and you gain its Poison.',
  Slice: 'The hit leaves Bleeding.',
  Wind: 'Shoves the target 1 square in a random direction, swapping with whoever is there. Rooted and Frozen units hold.',
  Lifesteal: 'The attacker heals 1 for each damage that reaches HP.',
  Direct: 'Ignores shields.',
  Bless: 'Adds Strengthen.',
  Growth: 'This side gets +1 each time it is used, for the fight.',
  // statuses
  Burn: 'Deals 1 per stack at the end of each turn. Stays all fight. Water puts it out.',
  Dampen: 'Heals, shields and Regen on it are N lower. Lasts a turn. Puts out Burn; Fire dries it.',
  Weaken: 'Stays all fight and does no damage by itself. Every 10 stacks = one Doom.',
  Strengthen: '+1 on every attack per stack. Stays all fight.',
  Regen: 'Heals its stacks at the start of your turn, then drops by 1.',
  Bleeding: 'Loses 1 HP each time it acts, through shields. Doesn\'t stack. Stays all fight.',
  Thunder: 'Stays all fight. 10 stacks = Overload. Thunder + Dampen = Shock.',
  Shocked: 'Took a Shock: immune to Thunder for the fight.',
  Stun: 'Skips its next turn: a hero doesn\'t roll, an enemy doesn\'t act.',
  Freeze: 'Can\'t move, and its next attack deals half. Thaws after it acts.',
  Mark: 'The next hit on it deals +N.',
  Doom: 'Counts down at the end of each turn. At 0: 10 damage through shields (x2 = 20). Each Doom counts down on its own.',
  Untargetable: 'Single attacks can\'t pick it; areas and clouds skip it. This turn only. Max 3 turns in a row.',
  Dodge: 'Self: Untargetable this turn. Max 3 turns in a row.',
  Thorns: 'Melee attackers take N damage back.',
  // support
  Shield: 'Blocks N damage until your next turn. Burn and Poison hit it first; Direct, Bleeding and Doom go through.',
  Cleanse: 'Removes every bad status, and the cloud under it.',
  Empower: '+N to an ally\'s unused attack die.',
  Boost: '+N to an ally\'s unused die: attack, shield or heal.',
  // combos
  Shock: 'Thunder + Dampen on one unit: 3 damage and stunned. Then it is Shocked.',
  Overload: '10 Thunder on one unit: stunned, and 10 stacks are spent.',
  Explosion: 'Burn + Poison on one unit: 2 damage to each of its 4 neighbours. Its Burn and Poison are spent.',
  'Cursed Thunder': 'Curse + Thunder on one unit: the Weaken also lands on its 4 neighbours (once).',
  Hexed: 'Every 10 Weaken adds a Doom that falls 5 turns later.',
  // the rest of the old glossary, shortened
  Necromancy: 'An undead rises from the graveyard and joins the party.',
  'Stentor Suit': 'The blue button: the next 2 turns this unit rolls the Stentor L2 die.',
};
WORDS187.Shock = `Thunder + Dampen on one unit: ${typeof SHOCK_DMG !== 'undefined' ? SHOCK_DMG : 3} damage and stunned. Then it is Shocked.`;
WORDS187.Explosion = `Burn + Poison on one unit: ${typeof EXPLODE_DMG !== 'undefined' ? EXPLODE_DMG : 2} damage to each of its 4 neighbours. Its Burn and Poison are spent.`;
// Glossary colours for the new words (the old ones keep theirs).
const GLOSS187_NEW = [
  [['Shock'], '#7fd8ff'], [['Overload'], '#fff36a'], [['Explosion', 'BOOM'], '#ffb040'], [['Dodge'], '#b8c0d8'], [['Aegis'], '#8ab8ff'],
];
const WORDS187_AEGIS = 'Blocks the next N whole attacks this turn. Statuses on them still land.';
(function () {
  if (typeof GLOSSARY_ROWS === 'undefined') return;
  WORDS187.Aegis = WORDS187_AEGIS;
  for (const [words, color] of GLOSS187_NEW) if (!GLOSSARY_ROWS.find(r => r[0][0] === words[0])) GLOSSARY_ROWS.push([words, color, WORDS187[words[0]] || '']);
  // "Toxic" stays a word that opens Poison; Charged is gone for good (v171)
  for (const r of GLOSSARY_ROWS) { const t = WORDS187[r[0][0]]; if (t) r[2] = t; }
  for (const k of Object.keys(GLOSSARY)) delete GLOSSARY[k];
  GLOSSARY_ROWS.forEach(([words, color, text]) => { const e = { title: words[0], color, text }; for (const w of words) GLOSSARY[w.toLowerCase()] = e; });
  const re = new RegExp(`\\b(${Object.keys(GLOSSARY).sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'gi');
  glossHtml = function (html, skip) { // eslint-disable-line no-global-assign
    if (!html || typeof html !== 'string') return html;
    let inGloss = 0;
    return html.split(/(<[^>]+>)/).map(part => {
      if (part.startsWith('<')) { if (/^<b class="gl"/.test(part)) inGloss++; else if (inGloss && part === '</b>') inGloss--; return part; }
      if (inGloss) return part;
      return part.replace(re, w => { const e = GLOSSARY[w.toLowerCase()]; return e && e.title !== skip ? `<b class="gl" data-gl="${escA(w.toLowerCase())}" style="--gc:${e.color}">${w}</b>` : w; });
    }).join('');
  };
})();
// The keyword chips on every side.
(function () {
  if (typeof KW === 'undefined') return;
  const map = { M: 'Melee', R: 'Ranged', T: 'Targeted', L: 'Light', H: 'Heavy', A: 'Area', X: 'Rooted', F: 'Fire', W: 'Water', C: 'Curse', V: 'Lifesteal', D: 'Direct', S: 'Self', E: 'Electric', B: 'Slice', G: 'Wind' };
  for (const [k, w] of Object.entries(map)) if (KW[k]) KW[k].tip = WORDS187[w];
  if (KW.P) { KW.P.name = 'Poison'; KW.P.tip = WORDS187.Poison; }
  if (typeof V170_WORDS !== 'undefined') for (const k of Object.keys(V170_WORDS)) if (WORDS187[k]) V170_WORDS[k] = WORDS187[k];
})();
// The status cards (tap a chip on a stone) and the first-time toasts.
const STATUS187 = {
  burn: 'Burn', poison: 'Poison', weaken: 'Weaken', dampen: 'Dampen', strength: 'Strengthen', regen: 'Regen', stun: 'Stun', mark: 'Mark',
  bleed: 'Bleeding', freeze: 'Freeze', shock: 'Thunder', thunder: 'Thunder', charged: 'Shocked', thorns: 'Thorns', doom: 'Doom', hide: 'Untargetable', shield: 'Shield', aegis: 'Aegis',
};
(function () {
  if (typeof STATUS_INFO === 'undefined') return;
  for (const [k, w] of Object.entries(STATUS187)) if (STATUS_INFO[k]) { STATUS_INFO[k].name = w; STATUS_INFO[k].rule = WORDS187[w]; }
  const extra = {
    haste: 'This die is used twice (or more) this turn.', x2: 'This die is used twice in a row.', guard: 'Takes the hits meant for the ally right behind it this turn.',
    fury: '+1 damage per missing heart (max +3).', silence: 'No die next turn.', confuse: 'Its next attack hits itself.',
    fireshield: 'Immune to Fire this turn. Attackers start burning.', watershield: 'Immune to Water this turn. Attackers deal 1 less next attack.',
    rites: 'This turn nobody on your side drops below 1 HP.', wind: 'Shoved 1 square in a random direction.',
  };
  for (const [k, t] of Object.entries(extra)) if (STATUS_INFO[k]) STATUS_INFO[k].rule = t;
})();
// Stone chip tips: short, with the unit's own numbers.
const CHIPTIP187 = {
  burn: n => `Burn ${n}: ${n} damage at the end of each turn.`,
  poison: n => `Poison ${n}: ${n} damage at the end of the turn, then 1 less.`,
  weaken: n => `Weaken ${n}: every 10 = a Doom.`,
  dampen: n => `Dampen ${n}: heals and shields on it are ${n} lower.`,
  strength: n => `Strengthen ${n}: +${n} on every attack.`,
  regen: (n, t) => /∞|Orc/.test(t) ? 'Orc blood: heals 1 at the start of every turn.' : `Regen ${n}: heals ${n} next turn, then 1 less.`,
  shock: n => `Thunder ${n}/10: at 10 it Overloads (stunned). Dampen on it = Shock.`,
  charged: () => 'Shocked: immune to Thunder for the fight.',
  mark: n => `Mark ${n}: the next hit on it deals +${n}.`,
  bleed: () => 'Bleeding: loses 1 HP each time it acts.',
  freeze: () => 'Frozen: can\'t move, next attack deals half. Fire shatters it for +3.',
  thorns: n => `Thorns ${n}: melee attackers take ${n} back.`,
  aegis: (n, t) => /Rites/.test(t) ? t : `Aegis ${n}: blocks the next ${n > 1 ? n + ' attacks' : 'attack'} this turn.`,
};
const _slabStatus187 = slabStatus;
slabStatus = function (u, foe) { // eslint-disable-line no-global-assign
  const st = _slabStatus187.apply(this, arguments);
  return st.map(x => {
    const f = CHIPTIP187[x[0]]; if (!f) return x;
    const n = Number((String(x[1]).match(/\d+/) || [0])[0]);
    const t = f(n, String(x[2] || '') + ' ' + String(x[1]));
    return [x[0], x[1], t, ...x.slice(3)];
  });
};

// =====================================================================================================
// 2. Side help, side names, items, passives, callouts
// =====================================================================================================
const unGloss187 = h => String(h).replace(/<b class="gl" data-gl="[^"]*" style="[^"]*">([^<]*)<\/b>/g, '$1');
// [pattern, replacement]: outdated rules and loose wording, everywhere a side is described.
const FIX187 = [
  [/\+ Thunder \(it jumps once to the 4 units next to the target\)/g, '+ Thunder (the hit\'s number, +1 on each neighbour)'],
  [/Thunder \(it jumps once to the 4 units next to the target\)/g, 'Thunder (the hit\'s number, +1 on each neighbour)'],
  [/\s*Thunder \+ Dampen, in either order = Stunned, then Shocked\./g, ' Thunder + Dampen = Shock.'],
  [/ \(\+1 taken per stack this turn\)/g, ''],
  [/Effects like Burn, poison or stun still land\./g, 'Statuses on it still land.'],
  [/Does NOT work on area \(AoE\) attacks\./g, 'Area attacks don\'t count.'],
  [/\bmonsters\b/g, 'enemies'], [/\bMonsters\b/g, 'Enemies'], [/\bmonster's\b/g, 'enemy\'s'], [/\bmonster\b/g, 'enemy'], [/\bfoe\b/g, 'enemy'],
  [/Lifesteal: heals 1 per damage dealt\./g, 'Lifesteal: heals what reaches HP.'],
  [/\(it loses 1 HP every time it acts, no stacking\)/g, '(1 HP each time it acts)'],
  [/\(1 HP lost every time they act\)/g, '(1 HP each time they act)'],
  [/\(it loses 1 HP every time it acts\)/g, '(1 HP each time it acts)'],
  [/\ba enemy\b/g, 'an enemy'], [/\bA enemy\b/g, 'An enemy'],
  [/\s+/g, ' '],
];
const fix187 = s => FIX187.reduce((t, [a, b]) => t.replace(a, b), String(s)).trim();
const _sideHelp187 = sideHelp;
sideHelp = function () { return glossHtml(fix187(unGloss187(_sideHelp187.apply(this, arguments)))); }; // eslint-disable-line no-global-assign
const _foeSideHelp187 = foeSideHelp;
foeSideHelp = function () { return glossHtml(fix187(unGloss187(_foeSideHelp187.apply(this, arguments)))); }; // eslint-disable-line no-global-assign
// Side names: labels keep their own number when the side has no value ("Confuse + Doom 5", not "Doom 0"), a Stun
// with no damage is just "Stun", and a plain damage side is named by its damage type or its symbol, not "Damage 2".
const _sideName187 = sideName;
sideName = function (sd) { // eslint-disable-line no-global-assign
  if (!sd || sd.foe) return _sideName187.apply(this, arguments);
  if (sd.label && !sd.value) return sd.label;
  if (sd.action === 'Stun' && !sd.value) return 'Stun';
  if (sd.action === 'Damage' && !sd.label) {
    const t = sd.tags || [], ty = heroSideType(sd), heavy = !!sd.heavy || t.includes('heavy');
    const el = t.includes('fire') ? 'Fire' : t.includes('water') ? 'Water' : t.includes('curse') ? 'Curse' : t.includes('electric') ? 'Spark' : t.includes('toxic') ? 'Poison' : t.includes('wind') ? 'Gust' : t.includes('slice') ? 'Slice' : null;
    if (el === 'Fire' && ty === 'R') return `Firebolt ${sd.value}`;
    if (el === 'Fire' && ty === 'M') return `Fire Punch ${sd.value}`;
    if (el) return `${el} ${sd.value}`;
    const sym = ty === 'T' ? (heavy ? 'Axe' : 'Knife') : ty === 'R' ? (heavy ? 'Crossbow' : 'Bow') : ty === 'A' ? 'Area' : (heavy ? 'Hammer' : 'Sword');
    return `${sym} ${sd.value}`;
  }
  return _sideName187.apply(this, arguments);
};
// Items: dev notes out, consistent words.
(function () {
  if (typeof ITEMS === 'undefined') return;
  const fixItem = d => String(d || '')
    .replace(/\s*\(user tweak[^)]*\)/g, '')
    .replace(/Bleed, Mark, Shock;/g, 'Bleeding, Mark, Thunder;')
    .replace(/^Throw 2 dice, keep the better side$/, 'Rolls 2 dice and keeps the better side.')
    .replace(/Lifesteal \(heal 1 per damage dealt\)/g, 'Lifesteal (heals what reaches HP)')
    .replace(/A gold aura shows when the next Ult is the double one\./, 'A gold aura shows when the next one is.')
    .replace(/\bfoe\b/g, 'enemy');
  for (const it of Object.values(ITEMS)) if (it && it.desc) it.desc = fixItem(it.desc);
})();
// Passives: shorter, and no rules that are gone.
const PASSIVE187 = {
  herGirls: 'When she is hit, a random SGE girl takes it instead. SGE girls next to her get +2 on their rolled side.',
  fireproof: 'Immune to Fire damage.',
  hexEcho: 'Statuses from his Ranged and Targeted attacks land twice.',
  ironHide: 'Starts every turn with Shield 2.',
  holyReflex: 'After a Heavy attack he gets a free Aegis to use at once.',
  undeadBoost: 'His sides get +1 for every undead on the field, both sides (max +14).',
  tideRising: 'His Ult deals +1 for every Dampen stack on the field, both sides.',
  foresight: 'Every Boost point used (his or an ally\'s) throws a card at a random enemy: 1 damage each.',
  alchemy: 'An enemy that is burning and poisoned at once also gets Doom 2.',
  bloodScent: 'Every enemy that dies this fight adds +4 to his next Ult.',
};
if (typeof passivesOf === 'function') {
  const _pOf187 = passivesOf;
  passivesOf = function () { // eslint-disable-line no-global-assign
    return (_pOf187.apply(this, arguments) || []).map(p => {
      if (!p || !PASSIVE187[p.id]) return p;
      const extra = String(p.text || '').match(/ From L[23]:[\s\S]*$/);
      return { ...p, text: PASSIVE187[p.id] + (extra ? extra[0].replace(' Cards ignore Weaken.', '') : '') };
    });
  };
}
if (typeof FOE_PASSIVE_TEXT !== 'undefined') {
  if (FOE_PASSIVE_TEXT.orcHeal) FOE_PASSIVE_TEXT.orcHeal[1] = 'Heals 1 at the start of every turn.';
  if (FOE_PASSIVE_TEXT.thornGrow) FOE_PASSIVE_TEXT.thornGrow[1] = '+1 Thorns every turn (melee attackers take that much back).';
}
// Euler's first-time combo lines: short.
if (typeof COMBO182 !== 'undefined') {
  COMBO182.shock.teach = `Shock! Thunder met water: ${SHOCK_DMG} damage and a stun. No more Thunder on it this fight.`;
  COMBO182.overload.teach = 'Overload! 10 Thunder: stunned, and the stacks are spent.';
  COMBO182.boom.teach = `Boom! Fire met Poison: ${EXPLODE_DMG} damage to everyone next to it.`;
}

// =====================================================================================================
// 3. The Rules animations
// =====================================================================================================
// A real die face of a real side: hero key, level, side index (or a std| face key for enemies).
const face187 = (k, lv, i) => {
  if (String(k).startsWith('std|')) return `<span class="r7-die"><img src="${art(k)}" alt=""></span>`;
  const sd = HEROES[k] && HEROES[k].levels[lv] && HEROES[k].levels[lv].sides[i];
  return sd ? `<span class="r7-die"><img src="${art(faceArt(sd, dieStyleOf(k)))}" alt="${escA(sideName(sd))}"></span>` : '';
};
const chip187 = ([k, n]) => `<i class="st-chip gem163 c-${k}"><b>${(typeof SX163 !== 'undefined' && SX163[k] || {}).ic || '•'}</b>${n !== undefined && n !== '' ? `<em>${n}</em>` : ''}</i>`;
const pic187 = w => (HEROES[w] ? (Array.isArray(HEROES[w].portrait) ? HEROES[w].portrait[0] : HEROES[w].portrait) : `art/monsters/${w}.jpg`);
// A stone: { who, hp, keep: chips that stay, before, after, dmg, beat (1 = the die lands here, 2 = the knock-on) }
function stone187(s, x) {
  const beat = s.beat === 2 ? ' is-b2' : s.beat === 1 ? ' is-b1' : '';
  return `<div class="r7-st${beat}" style="left:${x}px">
    <div class="r7-gems">${(s.keep || []).map(chip187).join('')}${(s.before || []).map(c => `<span class="r7-out">${chip187(c)}</span>`).join('')}${(s.after || []).map(c => `<span class="r7-in">${chip187(c)}</span>`).join('')}</div>
    <img class="r7-pic" src="${art(pic187(s.who))}" alt="">
    <b class="r7-hp">♥${s.hp}</b>${s.beat ? '<i class="r7-fl"></i>' : ''}${s.dmg ? `<b class="r7-dmg${/^\+/.test(s.dmg) ? ' is-heal' : /^[A-Z]/.test(s.dmg) ? ' is-word' : ''}">${s.dmg}</b>` : ''}
  </div>`;
}
// A scene: 1 stone (the die lands on it) or 3 stones (neighbours left and right get the knock-on).
function scene187(sc, i) {
  const three = sc.stones.length === 3, xs = three ? [4, 58, 112] : [58], main = three ? 1 : 0;
  const sparks = three && sc.spark ? [-54, 54].map(dx => `<i class="r7-spark r7-${sc.spark}" style="--dx:${dx}px"></i>`).join('') : '';
  const st = sc.stamp ? `<b class="r7-stamp" style="--c1:${sc.stamp[2]};--c2:${sc.stamp[3]}">${sc.stamp[0]}<span>${sc.stamp[1]}</span></b>` : '';
  return `<div class="r7-card" style="--r7d:${-(i % 3) * 0.35}s">
    <div class="r7-stage">${sc.stones.map((s, j) => stone187(s, xs[j])).join('')}
      <div class="r7-drop" style="left:${xs[main] + 25}px">${sc.die || ''}</div>${sparks}${st}${sc.tick ? `<b class="r7-tick">${sc.tick}</b>` : ''}</div>
    <div class="r7-txt"><b>${sc.name}</b><span>${glossHtml(sc.text)}</span></div></div>`;
}
const MIX187 = () => [
  { name: 'Water puts out Burn', text: 'Dampen landing on a burning unit removes all its Burn.',
    die: face187('kichiro', 1, 1), stones: [{ who: 'criminal_knight', hp: 6, beat: 1, before: [['burn', 3]], after: [['dampen', 1]], dmg: '-1' }] },
  { name: 'Fire dries Dampen', text: 'Fire on a dampened unit removes the Dampen. The Burn stays.',
    die: face187('akuma', 1, 1), stones: [{ who: 'criminal_knight', hp: 6, beat: 1, before: [['dampen', 2]], after: [['burn', 1]], dmg: '-2' }] },
  { name: 'Shock', text: `Thunder + Dampen, in either order: ${SHOCK_DMG} damage and Stun. Then it is Shocked: no more Thunder this fight.`,
    die: face187('kichiro', 1, 1), stamp: ['SHOCK!', `-${SHOCK_DMG}`, '#7fd8ff', '#1a5fc0'],
    stones: [{ who: 'criminal_knight', hp: 6, beat: 1, before: [['shock', 4]], after: [['dampen', 1], ['stun', ''], ['charged', '']], dmg: `-${SHOCK_DMG + 1}` }] },
  { name: 'Overload', text: 'Electric adds its number in Thunder to the target and 1 to each neighbour. At 10 the target is stunned and 10 stacks are spent.',
    die: face187('kichiro', 2, 4), stamp: ['OVERLOAD!', '✦', '#fff36a', '#c09000'], spark: 'bolt',
    stones: [{ who: 'criminal_ranger', hp: 4, beat: 2, after: [['shock', 1]] }, { who: 'criminal_knight', hp: 6, beat: 1, before: [['shock', 7]], after: [['stun', '']], dmg: '-3' }, { who: 'thief', hp: 5, beat: 2, after: [['shock', 1]] }] },
  { name: 'Explosion', text: `Burn + Poison, in either order (a cloud counts): ${EXPLODE_DMG} damage to each of its 4 neighbours. Its Burn and Poison are spent. With Kalius on your team it also gets Doom 2.`,
    die: face187('mercuriusaurelius', 1, 2), stamp: ['BOOM!', `-${EXPLODE_DMG}`, '#ffb040', '#3f9a1f'], spark: 'ember',
    stones: [{ who: 'criminal_ranger', hp: 4, beat: 2, dmg: `-${EXPLODE_DMG}` }, { who: 'criminal_knight', hp: 6, beat: 1, before: [['burn', 1]], dmg: '-1' }, { who: 'thief', hp: 5, beat: 2, dmg: `-${EXPLODE_DMG}` }] },
  { name: 'Cursed Thunder', text: 'Curse + Thunder on one unit: the Weaken also lands on its 4 neighbours, once.',
    die: face187('gideon', 1, 2), spark: 'curse',
    stones: [{ who: 'criminal_ranger', hp: 4, beat: 2, after: [['weaken', 2]] }, { who: 'criminal_knight', hp: 6, beat: 1, keep: [['shock', 2]], after: [['weaken', 2]], dmg: '-2' }, { who: 'thief', hp: 5, beat: 2, after: [['weaken', 2]] }] },
  { name: 'Curse eats Strengthen', text: 'Curse 2 on Strengthen 3: Strengthen drops to 1 and no Weaken lands.',
    die: face187('gideon', 1, 2), stones: [{ who: 'criminal_knight', hp: 6, beat: 1, before: [['strength', 3]], after: [['strength', 1]], dmg: '-2' }] },
  { name: 'Every 10 Weaken = Doom', text: 'Weaken stays all fight. Each time it passes 10, 20, 30... the unit gets a Doom: 10 damage through shields 5 turns later.',
    die: face187('gideon', 1, 2), stamp: ['DOOM', '⧗5', '#e070ff', '#3a0a5a'],
    stones: [{ who: 'criminal_knight', hp: 6, beat: 1, before: [['weaken', 8]], after: [['weaken', 10], ['doom', 5]], dmg: '-2' }] },
  { name: 'Fire shatters Freeze', text: 'A Fire hit on a Frozen unit deals +3, and the ice is gone.',
    die: face187('akuma', 1, 1), stones: [{ who: 'criminal_knight', hp: 8, beat: 1, before: [['freeze', '']], after: [['burn', 1]], dmg: '-5' }] },
  { name: 'Dampen shrinks heals', text: 'Heals, shields and Regen on a dampened unit are cut by its stacks: Heal 2 on Dampen 1 heals 1.',
    die: face187('balasar', 1, 4), stones: [{ who: 'akuma', hp: 4, beat: 1, keep: [['dampen', 1]], dmg: '+1' }] },
  { name: 'Shields soak ticks', text: 'At the end of the turn, Burn and Poison hit the shield first. Bleeding, Doom and Direct go through.',
    tick: 'END OF TURN', stones: [{ who: 'stinger', hp: 6, beat: 1, keep: [['burn', 2]], before: [['shield', 3]], after: [['shield', 1]] }] },
  { name: 'Aegis blocks damage, not statuses', text: 'Aegis stops the whole hit, but the Burn on it still lands.',
    die: 'std|foe|fire||5|', stones: [{ who: 'laedina', hp: 5, beat: 1, before: [['aegis', 1]], after: [['burn', 1]], dmg: 'BLOCK' }] },
  { name: 'Cleanse', text: 'Every bad status comes off, and so does the cloud under it.',
    die: face187('lalalangie', 1, 2), stones: [{ who: 'gideon', hp: 3, beat: 1, before: [['poison', 2], ['weaken', 4], ['burn', 1]], dmg: '+4' }] },
];
function ru187Mixes() {
  return `<p>What happens when statuses meet. Each card plays it out on a stone: the die lands, then the chips change.</p>
    <div class="r7-grid">${MIX187().map(scene187).join('')}</div>`;
}
// The statuses chapter, with the chips exactly as the stones show them.
const STATUS187_GROUPS = [
  ['Lose or gain HP every turn', [['regen', 'Regen', 'From Regen sides.'], ['burn', 'Burn', 'From Fire.'], ['poison', 'Poison', 'From Poison hits and clouds.'], ['bleed', 'Bleeding', 'From Slice.'], ['doom', 'Doom', 'From Doom sides, Gideon\'s Ult and every 10 Weaken.']]],
  ['Bad for whoever has it', [['dampen', 'Dampen', 'From Water.'], ['weaken', 'Weaken', 'From Curse.'], ['shock', 'Thunder', 'From Electric.'], ['stun', 'Stun', ''], ['freeze', 'Freeze', ''], ['mark', 'Mark', '']]],
  ['Good for whoever has it', [['strength', 'Strengthen', 'From Bless.'], ['charged', 'Shocked', ''], ['hide', 'Untargetable', 'From Dodge sides.'], ['aegis', 'Aegis', ''], ['shield', 'Shield', ''], ['thorns', 'Thorns', '']]],
];
ru170Status = function () { // eslint-disable-line no-global-assign
  return `<p>Statuses hang as gems on top of the stone: icon and stacks. Tap one in a fight to read it.</p>
    ${STATUS187_GROUPS.map(([g, rows]) => `<h4 class="ru-h4">${g}</h4><ul class="ru-status r7-sts">${rows.map(([k, n, from]) => `<li>${chip187([k, ['stun', 'freeze', 'charged', 'hide', 'bleed'].includes(k) ? '' : 2])}<b>${n}</b><span>${glossHtml(`${from ? from + ' ' : ''}${WORDS187[n] || ''}`, n)}</span></li>`).join('')}</ul>`).join('')}`;
};
// Damage types with a real face for each.
function ru187Damage() {
  const rows = [
    ['F', 'Fire', face187('akuma', 1, 1)], ['W', 'Water', face187('rodrik', 1, 2)], ['C', 'Curse', face187('gideon', 1, 2)], ['E', 'Electric', face187('kichiro', 1, 4)],
    ['P', 'Poison', face187('mercuriusaurelius', 1, 2)], ['B', 'Slice', face187('mercuriusaurelius', 1, 1)], ['G', 'Wind', face187('lalalangie', 1, 1)],
    ['V', 'Lifesteal', face187('dundee', 2, 0)], ['D', 'Direct', ''],
  ];
  return glossHtml(`<p>Some attacks carry a damage type: a second symbol and colour on the face, and a chip in its text.</p>
    <ul class="ru-status ru-dmg r7-dmgl">${rows.map(([k, n, f]) => `<li>${f || '<span class="r7-die is-empty"></span>'}<b><b class="kw kw-${k}">${k}</b> ${n}</b><span>${WORDS187[n]}</span></li>`).join('')}</ul>`);
}
// Attack boards: who an attack can hit, played out. cells: { 'row:col': { who, hp, cls, mark, die, beat } }
function board187(rows, cells, cap, foe) {
  const cell = (r, c) => {
    const x = cells[`${r}:${c}`] || {};
    const pic = x.who ? `<img src="${art(pic187(x.who))}" alt="">` : '';
    const beat = x.beat === 2 ? ' is-b2' : x.beat === 1 ? ' is-b1' : x.beat === 'up' ? ' is-up' : '';
    return `<span class="rb-cell ${x.cls || ''}${beat}">${pic}${x.hp ? `<b class="rb-hp">${x.hp}♥</b>` : ''}${x.mark ? `<em class="rb-mark">${x.mark}</em>` : ''}${x.beat && x.beat !== 'up' ? '<i class="r7-fl"></i>' : ''}${x.die ? `<span class="r7-drop${x.beat === 2 ? ' is-b2' : ''}${x.beat === 'up' ? ' is-up' : ''}">${x.die}</span>` : ''}</span>`;
  };
  return `<figure class="rb rb7${foe ? ' is-foe' : ''}"><div class="rb-grid">${rows.map(r => `<div class="rb-row"><i class="rb-lab">${r}</i>${[0, 1, 2].map(c => cell(r, c)).join('')}</div>`).join('')}</div>${cap ? `<figcaption>${glossHtml(cap)}</figcaption>` : ''}</figure>`;
}
function ru187Attacks() {
  const F = ['back', 'mid', 'front'], P = ['front', 'mid', 'back'];
  const sec = (k, title, body) => `<section class="ru-sec ru-sub" id="rules-${k}"><h3>${kwChips(k.split(''))}${title}</h3>${body}</section>`;
  return `<p>Every attack side has one <b>attack type</b> (who it can reach) and, for single hits, a <b>weight</b> (how it picks). The chips on a side say which. Enemy boards below: their front row is at the bottom, facing you.</p>
    ${sec('M', 'Melee', glossHtml(`<p>${WORDS187.Melee} If someone steps in front of the target before the hit lands, they take it.</p>`) + board187(F, {
      'back:1': { who: 'criminal_ranger', cls: 'is-safe', mark: '✗' }, 'mid:1': { who: 'criminal_caster', cls: 'is-safe', mark: '✗' }, 'front:1': { who: 'criminal_knight', cls: 'is-hit', die: face187('dundee', 1, 2), beat: 1 },
      'back:2': { who: 'thief', cls: 'is-hit', die: face187('dundee', 1, 2), beat: 2 },
    }, 'A Sword reaches the first unit in each column: the Knight, and the Thief (nobody stands in front of him). The Caster and the Ranger are covered.', true))}
    ${sec('R', 'Ranged', glossHtml(`<p>${WORDS187.Ranged}</p>`) + board187(P, {
      'front:1': { who: 'akuma', cls: 'is-safe', mark: '✗' }, 'mid:1': { who: 'gideon', cls: 'is-hit', mark: '✓' }, 'back:1': { who: 'laedina', cls: 'is-hit', die: face187('laedina', 1, 1), beat: 'up' },
    }, 'Your board. Laedina and Gideon can shoot: someone stands in front of them. Akuma can\'t: nobody covers him.'))}
    ${sec('T', 'Targeted', glossHtml(`<p>${WORDS187.Targeted} Knives, axes and orbs are Targeted.</p>`) + board187(F, {
      'back:1': { who: 'criminal_ranger', cls: 'is-hit', die: face187('baltus', 2, 1), beat: 1 }, 'mid:1': { who: 'criminal_caster' }, 'front:1': { who: 'criminal_knight' },
    }, 'Baltus\'s Backstab reaches the Ranger at the back, cover or not.', true))}
    ${sec('LH', 'Light and Heavy', glossHtml(`<p><b class="kw-t-L">Light</b>: ${WORDS187.Light} <b class="kw-t-H">Heavy</b>: ${WORDS187.Heavy}</p>`) + board187(['back', 'front'], {
      'back:1': { who: 'criminal_ranger', hp: 9, cls: 'is-safe' }, 'front:0': { who: 'thief', hp: 5, cls: 'is-light', die: face187('dundee', 1, 2), beat: 2 }, 'front:1': { who: 'corrupted_guard', hp: 8, cls: 'is-heavy', die: face187('balasar', 1, 2), beat: 1 },
    }, 'The Heavy hammer must take the Guard (8, the most HP it can reach). The Light sword picks the Thief. The Ranger (9) is covered, so it doesn\'t count.', true))}
    ${sec('A', 'Area', glossHtml(`<p>${WORDS187.Area} Close-range areas (fists, sweeps, spears) must start on a square nobody covers; thrown ones (vials, volleys, storms) go anywhere.</p>`) + board187(F, {
      'mid:1': { who: 'criminal_caster', cls: 'is-area', beat: 1 }, 'mid:2': { who: 'criminal_ranger', cls: 'is-area', beat: 1 }, 'front:1': { who: 'criminal_knight', cls: 'is-area', die: face187('akuma', 2, 5), beat: 1 },
      'front:2': { who: 'thief', cls: 'is-area is-dodge', mark: 'Dodge' }, 'back:0': { who: 'corrupted_guard' },
    }, 'Akuma\'s Fire Burst covers a 2x2: everyone in it is hit. The Thief used Dodge (Untargetable), so the block skips him.', true))}
    <section class="ru-sec ru-sub" id="rules-U"><h3>Untargetable and Dodge</h3><p>${glossHtml(WORDS187.Untargetable)} ${glossHtml('A Dodge side makes its user Untargetable. Enemy Hide sides are the same.')}</p></section>`;
}
function ru187Poison() {
  return `<section class="ru-sec ru-sub" id="rules-P"><h3>${kwChips(['P'])}Poison clouds</h3>${glossHtml(`<p>A vial is a 1x1 Area. It leaves a cloud on the square for the fight (vials stack). Nobody is poisoned when it lands: whoever <b>ends the turn</b> in the cloud gains its Poison. A single-target Poison hit (a dart) poisons at once. Poison deals its stacks at the end of each turn, then drops by 1.</p>`)}
    ${board187(['back', 'front'], { 'front:1': { who: 'criminal_knight', cls: 'is-tox', die: face187('kalius', 1, 0), beat: 1, mark: '☁4' }, 'front:2': { who: 'thief' } },
      'A Poison 4 vial leaves a cloud on the Knight\'s square. If he is still in it when the turn ends, he gains Poison 4. The Thief next to him is untouched.', true)}</section>`;
}
// Swap the chapters in the v170 page.
const _rulesHtml187 = rulesHtml;
rulesHtml = function () { // eslint-disable-line no-global-assign
  const out = _rulesHtml187.apply(this, arguments);
  if (!out) return out;
  const swap = (html, id, nextId, body) => {
    const a = html.indexOf(`<section class="ru-sec ru-ch" id="ru170-${id}"`), b = html.indexOf(`<section class="ru-sec ru-ch" id="ru170-${nextId}"`);
    if (a < 0 || b < 0) return html;
    const head = html.slice(a, html.indexOf('</h3>', a) + 5);
    return html.slice(0, a) + head + body + '</section>' + html.slice(b);
  };
  let h = out;
  try {
    h = swap(h, 'attacks', 'support', ru187Attacks());
    h = swap(h, 'damage', 'status', ru187Damage() + ru187Poison());
    h = swap(h, 'mix', 'passive', ru187Mixes());
  } catch (e) { console.warn('rules v187', e); }
  return h.replace('<h2 class="ru-title">', '<h2 class="ru-title r7-title">');
};
// Play only the cards on screen (keeps the page light), restart each when it scrolls in.
(function () {
  if (typeof IntersectionObserver === 'undefined') return;
  const io = new IntersectionObserver(es => { for (const e of es) e.target.classList.toggle('is-on', e.isIntersecting); }, { threshold: 0.15 });
  const scan = () => document.querySelectorAll('.r7-card:not([data-io]), .rb7:not([data-io])').forEach(el => { el.dataset.io = '1'; io.observe(el); });
  new MutationObserver(() => { if (state.rules) scan(); }).observe(document.body, { childList: true, subtree: true });
})();
// Support dice, short (replaces the v133 + v168 texts).
ruSupportHtml = function () { // eslint-disable-line no-global-assign
  const row = (side, name, text, style = 'base') => `<div class="ru-sup">${faceHtml(parseSide(side), 'mini', '', style)}<div><b>${name}</b><span>${glossHtml(text)}</span></div></div>`;
  return `<p>Support sides don't hit: they help someone. Unless it says otherwise, it lasts until your next turn.</p>
    ${row('Boost 2', 'Boost +N', WORDS187.Boost + ' Wider than Empower.')}
    ${row('Empower 1', 'Empower +N', WORDS187.Empower)}
    ${row('Assist 4', 'Assist +N', 'Empower for another ally, never yourself.')}
    ${row('Heal 2', 'Heal N', 'Gives back N HP. Never past max, never on the dead.')}
    ${row('Shield 2', 'Shield N', WORDS187.Shield)}
    ${row('Aegis 1', 'Aegis N', WORDS187.Aegis)}
    ${row('Fire Shield 2', 'Fire Shield N', 'Shield N. Immune to Fire this turn; attackers start burning.')}
    ${row('Water Shield 2', 'Water Shield N', 'Shield N. Immune to Water this turn; attackers deal 1 less next attack.')}
    <div class="ru-sup"><div class="die mini face ru-x2"><img src="${art(faceArt(parseSide('Damage 2 +Fire'), 'akuma'))}" alt=""><i class="x2-tag">x2</i></div><div><b>x2 on a die</b><span>The die is used twice in a row: two hits, two heals, two shields. Akuma's Rage puts it on his next die.</span></div></div>`;
};
// The reach sentence every attack side ends with: one short line per attack type.
typeLine = function (sd) { // eslint-disable-line no-global-assign
  const t = heroSideType(sd);
  if (t === 'A') return 'Area: every enemy on the block, from any row.';
  if (t === 'T') return 'Targeted: any enemy, no cover needed.';
  if (t === 'R') return 'Ranged: any enemy; needs an ally in front of you.';
  return 'Melee: the first enemy in a column; nobody of yours in front of you.';
};
