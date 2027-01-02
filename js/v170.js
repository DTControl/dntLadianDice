// v170 (user, Dec 15): "Rewrite the rules and organize them in a way that makes sense towards what the game is now.
// Go by order: what is the point of saying something loses HP if you have not explained what HP is? Make keyword
// phrasing clear. Make the new status interactions clear, animate them if you have to. An update, not an overhaul."
// And: "The test screen should be more one-to-one with our runs, organized like a simple menu (not the weird 3x3
// boards first). Special builds we craft get a ready preset: attack a preset boss and see the damage."
// Loaded last. Everything here wraps what is already there; the old look and classes stay.

// =====================================================================================================
// 1. Clearer keyword texts (one source: the chips, the glossary pop-ups and the Rules all read these)
// =====================================================================================================
const V170_WORDS = {
  Melee: 'Hits the first unit in a column (the one with nobody in front of it). You can only use it with nobody of yours standing in front of you.',
  Ranged: 'Hits anyone, front or back. You can only use it with an ally standing in front of you in your column.',
  Targeted: 'Picks any unit, front or back, with no cover rules at all. Only Untargetable stops it. The knife symbol = Targeted + Light.',
  Light: 'You choose the target freely, whatever its HP.',
  Heavy: 'Must hit the target with the most HP among the ones it can reach.',
  Area: 'Its own attack type (never also Melee, Ranged, Light or Heavy): hits every unit on a block of squares (size printed top left: 2x2, 3x1, 3x3). Usable from any row. The block locks in place once shown: step out of it to dodge.',
  Ultimate: 'The back side of the die, with a gold ring. A hero\'s signature move; for pawns and enemies, their best side. It is rolled like any other side.',
  Burn: 'Stacks and stays all fight. At the end of every turn it deals 1 damage per stack. Water (Dampen) puts it out.',
  Dampen: 'For one turn: heals, shields and Regen on this unit are N smaller (N = its stacks). Puts out all Burn when it lands. Fire dries it.',
  Weaken: 'Stays all fight (only Cleanse removes it). It adds no damage by itself: every 10 stacks is one Doom level, and Doom xN deals 10 x N straight through shields 5 turns later. A Curse removes Strengthen first, 1 for 1, before any Weaken lands.',
  Strengthen: '+1 on every attack per stack, for the whole fight. A Curse removes it before it can Weaken.',
  Poison: 'Stacks. At the end of every turn it deals its stacks, then drops by 1. Vials leave a cloud: end the turn in it and you gain its Poison.',
  Regen: 'Heals its stacks at the start of your turn, then drops by 1.',
  Freeze: 'Can\'t move, and its next attack deals half. Thaws once it acts. Fire on a frozen unit shatters the ice for +3.',
  Untargetable: 'Can\'t be picked by a single attack this turn. Areas and clouds aimed at its square skip it too.',
  Stun: 'Loses its next die (a hero doesn\'t roll next turn) or its next action (an enemy).',
  Thunder: 'From Electric hits. Jumps once to the 4 units next to the target. Stays all fight, does not stack. Thunder + Dampen, in either order = Stunned, then Shocked.',
  Shocked: 'Immune to Thunder for the rest of the fight. It already took a Thunder + Dampen stun.',
  Shield: 'Blocks that much damage until the start of your next turn. Burn and Poison ticks hit it first; Direct, Bleeding and Doom go straight through.',
  Empower: '+N damage on an ally\'s unused attack die this turn. Attacks only: Boost also works on shields and heals.',
  Cleanse: 'Wipes the unit clean of Burn, Poison, Dampen and Weaken, and removes the poison cloud under it.',
  Bleeding: 'Loses 1 HP every time it uses a die or acts (not when it moves), straight through shields. Does not stack. Lasts the fight.',
  Doom: 'Counts down at the end of every turn. At 0 it takes 10 damage, straight through shields.',
};
(function () {
  if (typeof GLOSSARY_ROWS !== 'undefined') for (const [title, text] of Object.entries(V170_WORDS)) {
    const row = GLOSSARY_ROWS.find(r => r[0][0] === title); if (!row) continue;
    row[2] = text; for (const w of row[0]) if (GLOSSARY[w.toLowerCase()]) GLOSSARY[w.toLowerCase()].text = text;
  }
  const kwText = { M: 'Melee', R: 'Ranged', T: 'Targeted', L: 'Light', H: 'Heavy', A: 'Area' };
  for (const [k, t] of Object.entries(kwText)) if (KW[k]) KW[k].tip = V170_WORDS[t];
  if (KW.P) KW.P.tip = 'A vial leaves a poison cloud on its square. Whoever ends the turn in it gains that much Poison. Poison deals its stacks at the end of every turn, then drops by 1.';
  if (KW.W) KW.W.tip = 'Water damage adds 1 Dampen: for a turn, heals and shields on that unit are cut by its stacks. It puts out Burn.';
  if (KW.C) KW.C.tip = 'Curse damage adds Weaken equal to the damage. Weaken stays all fight; every 10 stacks = one Doom level (10 x N damage after 5 turns). It removes Strengthen first.';
  if (KW.S) KW.S.tip = 'Only works on the user. A symbol inside a circle always means Self.';
})();

// =====================================================================================================
// 2. The Rules screen, in reading order
// =====================================================================================================
// Statuses in 3 groups. [chip class, chip, name, text]. Keywords that are not statuses (Lifesteal, Direct,
// Targeted, Cleanse) live in their own chapters now.
const RU170_STATUS = [
  ['Over time: gain or lose HP every turn', [
    ['regen', '✚', 'Regen', V170_WORDS.Regen + ' From Regen sides (the plant; in a circle = self only).'],
    ['burn', '🔥', 'Burn', 'From Fire damage, +1 per hit. ' + V170_WORDS.Burn],
    ['poison', '☠', 'Poison', 'From Toxic hits and poison clouds. ' + V170_WORDS.Poison.replace(' Vials leave a cloud: end the turn in it and you gain its Poison.', '')],
    ['bleed', '🩸', 'Bleeding', 'From Slice (and Dundee\'s Bite). ' + V170_WORDS.Bleeding],
    ['doom', '⏳', 'Doom', V170_WORDS.Doom + ' Gideon, Kalius\'s Alchemy.'],
  ]],
  ['Bad for whoever has it', [
    ['dampen', '💧', 'Dampen', 'From Water damage, +1 per hit. ' + V170_WORDS.Dampen],
    ['weaken', '⬇', 'Weaken', 'From Curse damage: stacks equal to the damage dealt. ' + V170_WORDS.Weaken],
    ['mark', '◎+', 'Mark', 'The next hit on it deals +N, then the Mark is gone. Laedina, Baltus.'],
    ['shock', '⚡', 'Thunder', V170_WORDS.Thunder],
    ['stun', '✦✦', 'Stun', V170_WORDS.Stun],
    ['freeze', '❄', 'Freeze', V170_WORDS.Freeze + ' Rodrik\'s Kraken.'],
    ['silence', 'Mute', 'Silence', 'No die next turn.'],
    ['wind', '🌀', 'Shoved (Wind)', 'Pushed one square in a random direction, swapping with whoever is there. Rooted and frozen units hold. Lala Langie.'],
  ]],
  ['Good for whoever has it', [
    ['strength', '💪', 'Strengthen', 'From Bless. ' + V170_WORDS.Strengthen],
    ['charged', 'ϟ', 'Shocked', V170_WORDS.Shocked],
    ['hide', '⊘', 'Untargetable', V170_WORDS.Untargetable + ' Dodge sides give it.'],
    ['thorns', '🌵', 'Thorns', 'Melee attackers take N back. Stinger L3, Dundee L3, Spiked Pauldron, Thorn Mail.'],
    ['guard', 'Guard', 'Guard', 'Takes the hits meant for the ally standing right behind it this turn. Stinger L3.'],
    ['haste', 'x2', 'x2', 'The next die fires twice (Rage x2, Inferno x4, Shadow Partner, Echo Deck on a Boost).'],
    ['fury', 'Fury', 'Fury', '+1 damage for every missing heart (max +3).'],
    ['echo', '♪', 'Echo', 'A side that becomes the last die your team used this turn.'],
  ]],
];
function ru170Status() {
  return `<p>Statuses sit on the stones as small chips. Tap a chip in a fight to read it. They come from damage types (chapter 7) and from support sides.</p>
    ${RU170_STATUS.map(([g, rows]) => `<h4 class="ru-h4">${g}</h4><ul class="ru-status">${rows.map(([c, ic, n, t]) => `<li><i class="st-chip c-${c}">${ic}</i><b>${n}</b><span>${t}</span></li>`).join('')}</ul>`).join('')}`;
}
// Status vs status: each card plays a tiny loop: A sits there, B flies in, a flash, the result pops up.
const RU170_MIX = [
  [['burn', '🔥3'], ['dampen', '💧1'], [['dampen', '💧1']], 'Water puts out Burn', 'Dampen landing on a burning unit removes <b>all</b> its Burn. The Dampen stays.'],
  [['dampen', '💧2'], ['burn', '🔥1'], [['burn', '🔥1']], 'Fire dries Dampen', 'Fire on a dampened unit burns the water away: Dampen is gone, the Burn stays.'],
  [['shock', '⚡'], ['dampen', '💧'], [['stun', '✦✦'], ['charged', 'ϟ']], 'Thunder + Dampen = Stun', 'In <b>either order</b>. The unit is Stunned (an enemy loses its action, a hero doesn\'t roll next turn), then Shocked: no more Thunder on it this fight.'],
  [['strength', '💪3'], ['weaken', 'Curse 2'], [['strength', '💪1']], 'Curse eats Strengthen first', 'Curse 2 on a unit with Strengthen 3: Strengthen drops to 1 and no Weaken lands. Only what is left over becomes Weaken.'],
  [['freeze', '❄'], ['burn', 'Fire'], [['hit', '+3']], 'Fire shatters Freeze', 'A Fire hit on a frozen unit deals <b>+3</b>, and the ice is gone.'],
  [['dampen', '💧2'], ['regen', 'Heal 3'], [['regen', 'Heal 1']], 'Dampen shrinks heals and shields', 'Heals, shields and Regen on a dampened unit are cut by its stacks: Heal 3 on Dampen 2 heals 1.'],
  [['shield', '✧3'], ['burn', '🔥2 tick'], [['shield', '✧1']], 'Shields soak Burn and Poison', 'End-of-turn Burn and Poison hit the shield first. Bleeding, Doom and Direct hits skip shields.'],
  [['aegis', '◎1'], ['burn', 'Fire 5'], [['burn', '🔥1']], 'Aegis stops damage, not statuses', 'Aegis blocks the whole hit, but the Burn, Poison or Stun riding on it still lands.'],
  [['poison', '☠2'], ['cleanse', 'Cleanse'], [['clean', 'clean']], 'Cleanse wipes the slate', 'Burn, Poison, Dampen and Weaken are gone, and so is the poison cloud under the unit.'],
  [['burn', '🔥'], ['poison', '☠'], [['doom', '⏳2']], 'Burn + Poison (Kalius)', 'With Kalius on your team (his Alchemy passive), an enemy burning and poisoned at once gets Doom 2.'],
];
function ru170Mixes() {
  const chip = ([c, t], cls) => `<i class="st-chip c-${c} ${cls}">${t}</i>`;
  return `<p>Some statuses cancel or combine. Each card below plays it out: the first chip is on the unit, the second arrives, and the result is what's left.</p>
    <div class="ru-status ru-mixes">${RU170_MIX.map(([a, b, res, name, text], i) => `<div class="ru-mix" style="--d:${(i % 4) * -0.9}s">
      <div class="mx-stage">${chip(a, 'mx-a')}${chip(b, 'mx-b')}<i class="mx-fl"></i><span class="mx-res">${res.map(r => chip(r, '')).join('')}</span></div>
      <div class="mx-txt"><b>${name}</b><span>${glossHtml(text)}</span></div></div>`).join('')}</div>`;
}
// How a fight goes (new), HP and shields (new), the Ult and passives (new), items (new).
function ru170Flow() {
  return glossHtml(`<ol class="ru-steps">
    <li><b>The enemies roll first.</b> Their dice land in the middle and each one shows what it will do: arrows for single hits, yellow boxes for Area attacks, numbers for damage.</li>
    <li><b>You roll every die at once.</b> Tap dice to keep them, then reroll the rest (2 rerolls a turn).</li>
    <li><b>Use your dice</b> in any order: tap a die, then its target. Or move that unit one square instead: <b>moving costs its roll</b> (chapter 4).</li>
    <li><b>Done:</b> the enemies act. Then end-of-turn effects tick (Burn, Poison, Doom).</li>
  </ol>
  <p>You win when every enemy is down. Enemies (not bosses) surrender when your team's HP is more than 10 times theirs.</p>`);
}
function ru170Hp() {
  const h = (hp, max, o, cap) => `<div class="ru-hp"><div class="ru-hprow">${hearts(hp, max, { board: true, ...o })}</div><span>${cap}</span></div>`;
  return glossHtml(`<p><b>1 heart = 1 HP.</b> Every unit has a max HP (written on its card). At 0 HP it falls and goes to the graveyard. Heals give back lost hearts, never past the max, and never bring back the dead.</p>
    ${h(5, 7, {}, '5 of 7 HP: full hearts, then empty ones.')}
    ${h(5, 7, { shield: 2 }, '<b>Shield</b> 2: extra grey hearts on the end. Hits eat the shield first. Whatever is left falls off when your next turn starts.')}
    ${h(5, 7, { threat: 2 }, 'Hearts about to be lost to an enemy hit light up red, so you can see it coming.')}
    ${h(5, 7, { burn: 1, poison: 1 }, 'Orange = what Burn will take at the end of the turn, green = what Poison will take.')}
    <p>Big pools (more than 10) show as one heart, a bar and the number.</p>`);
}
function ru170Ult() {
  const ult = `<div class="die mini face"><img src="${art('std|dundee|chomp||7|u')}" alt=""></div>`;
  return glossHtml(`<div class="ru-sup">${ult}<div><b>The Ult (Ultimate)</b><span>The <b>back</b> side of the die, framed by a <b>gold ring</b>. For a hero it is their signature move; for pawns and enemies it is simply their best side. It is rolled like any other side: no charging, no cooldown. Items can copy it or make it stronger (Encore Medal).</span></div></div>
    <p><b>Levels.</b> Heroes come as L1, L2 and L3. Each level is a new die and more HP: same hero, stronger sides.</p>`);
}
function ru170Passive() {
  const demo = (lit, name, text, color) => `<span class="ru-gemdemo">${gemHtml({ id: 'demo', name, text, color, lv: 1 }, { lit })}</span>`;
  return glossHtml(`<p>A <b>passive</b> is a rule a unit always has, with no die needed: it works on its own, every turn. Heroes, pawns and enemies can all have one.</p>
    <div class="ru-sup">${demo(false, 'Foresight', 'Kichiro throws a card per Boost point.', '#4ad0ff')}<div><b>The gem</b><span>Each passive is a small gem carved into the <b>bottom-left corner</b> of the stone, in the owner's colour. Tap or hover it to read the rule.</span></div></div>
    <div class="ru-sup">${demo(true, 'Foresight', 'Kichiro throws a card per Boost point.', '#4ad0ff')}<div><b>Lit up</b><span><b>Dim</b> = waiting. <b>Lit and twinkling</b> = it is on right now, or it fired this turn. Examples: Kichiro's Foresight (a card per Boost point), the orcs healing 1 each turn, Kalius's Alchemy.</span></div></div>`);
}
function ru170Items() {
  const rar = ['Common', 'Uncommon', 'Rare', 'Super Rare'].map(r => `<b class="ru-rar" style="--rc:${(RARITY[r] || {}).color || '#aaa'}">${r}</b>`).join(' ');
  return glossHtml(`<p>Every unit has <b>3 gear slots</b>. Items come in four tiers: ${rar}.</p>
    <p>Some items change a die side by its <b>position</b> (chapter 3): <i>+1 to your Middle</i>, <i>copy your Top onto your Middle</i>, <i>your Right becomes Shield 2</i>. Others add a rule, like the Boost items (Echo Deck, Grand Boost, Booster, Grudge Spring) or Rally Banner. Changed sides keep the owner's colours.</p>`);
}
// The old sections, reused as they are.
function ru170Board() {
  const P = ['front', 'mid', 'back'];
  return `<p>Your party stands on 3 rows (front, mid, back) and 3 <b>columns</b>. The enemy stands on its own board the same way. What matters is <b>who stands in front of whom</b> in each column: the first unit in a column covers everyone behind it.</p>
      ${miniBoard(P, { 'front:1': { who: 'akuma', cls: 'is-front', mark: '1st' }, 'mid:1': { who: 'gideon' }, 'back:1': { who: 'laedina' } }, 'Akuma is first in the middle column. Gideon and Laedina stand behind him. The left and right columns are empty all the way back.')}
      <p id="rules-X"><b>Moving.</b> Anyone can move unless they're <b class="kw-t-X">Rooted</b>. In a fight a unit moves <b>one square</b> (up, down, left or right, swapping with whoever is there), once a turn. <b>Moving costs its roll</b>: after the dice land, a unit uses its die or moves, never both. Before a fight, place your team freely on the Team screen.</p>`;
}
const _rulesHtml170 = rulesHtml;
rulesHtml = function () { // eslint-disable-line no-global-assign
  if (!state.rules) return '';
  const old = _rulesHtml170.apply(this, arguments);
  // lift the existing attack sections (Melee, Ranged, Targeted, Light/Heavy, Area, Poison) out of the old page as they are
  const grab = id => { const m = old.match(new RegExp(`<section class="ru-sec" id="rules-${id}">[\\s\\S]*?</section>`)); return m ? m[0] : ''; };
  const fix = s => s.replace('(an area still hits an Untargetable unit)', '(areas skip an Untargetable unit too)');
  const P = ['front', 'mid', 'back'];
  const chapters = [
    ['flow', 'How a fight goes', ru170Flow()],
    ['hp', 'HP, hearts and shields', ru170Hp()],
    ['dice', 'Your die', ruDiceHtml() + ru170Ult()],
    ['board', 'The board and moving <small class="ru-na">(not applicable in arena)</small>', ru170Board()],
    ['attacks', 'Who an attack can hit', `<p>Every attack side has an <b>attack type</b> (who it can reach) and, for single hits, a <b>weight</b> (how it picks). The chips on a side tell you which.</p>
      ${[grab('M'), grab('R'), fix(grab('T')), grab('L'), grab('A')].map(s => s.replace('<section class="ru-sec"', '<section class="ru-sec ru-sub"')).join('')}
      <section class="ru-sec ru-sub" id="rules-U"><h3>Untargetable and Dodge</h3><p>${glossHtml(V170_WORDS.Untargetable)} ${glossHtml('A Dodge side makes its user Untargetable for the turn. Grey\'s Dodge and the enemies\' Hide sides work exactly this way.')}</p></section>`],
    ['support', 'Support dice', ruSupportHtml()],
    ['damage', 'Damage types', glossHtml(`<p>Some attacks carry a damage type. It sits on the die as a second symbol or colour, and as a chip in the side's text.</p>
      <ul class="ru-status ru-dmg">
        <li><b class="kw kw-F">F</b><b>Fire</b><span>Adds 1 Burn per hit.</span></li>
        <li><b class="kw kw-W">W</b><b>Water</b><span>Adds 1 Dampen per hit.</span></li>
        <li><b class="kw kw-C">C</b><b>Curse</b><span>Adds Weaken equal to the damage dealt (Strengthen goes first).</span></li>
        <li><b class="kw kw-E">E</b><b>Electric</b><span>Adds Thunder, which jumps once to the 4 units next to the target.</span></li>
        <li><b class="kw kw-P">P</b><b>Toxic</b><span>A single-target poison hit poisons the one it hits at once. A vial or any poison area leaves a cloud instead (below).</span></li>
        <li><b class="kw kw-B">B</b><b>Slice</b><span>Leaves Bleeding.</span></li>
        <li><b class="kw kw-G">G</b><b>Wind</b><span>Shoves the target one square in a random direction.</span></li>
        <li><b class="kw kw-V">V</b><b>Lifesteal</b><span>Heals the attacker 1 for every 1 of damage that reaches HP. Shielded damage, Burn and Poison ticks give nothing.</span></li>
        <li><b class="kw kw-D">D</b><b>Direct</b><span>Goes straight through shields.</span></li>
      </ul>`) + grab('P').replace('<section class="ru-sec"', '<section class="ru-sec ru-sub"')],
    ['status', 'Statuses', glossHtml(ru170Status())],
    ['mix', 'When statuses meet', ru170Mixes()],
    ['passive', 'Passives (the gems)', ru170Passive()],
    ['overlays', 'What the stones show', ruOverlayHtml()],
    ['items', 'Items and gear', ru170Items()],
  ];
  void P;
  const legend = Object.keys(KW).map(k => `<li>${kwName(k)}<span>${KW[k].tip}</span></li>`).join('');
  const toc = chapters.map(([id, t], i) => `<button class="ru-tocb" data-ru-go="ru170-${id}"><b>${i + 1}</b>${t.replace(/<small[\s\S]*?<\/small>/, '')}</button>`).join('');
  return `<div class="overlay ru-ov" data-action="closeRules"><div class="ru" data-stop>
    <button class="hc-close" data-action="closeRules" aria-label="Close">✕</button>
    <h2 class="ru-title">Rules of the Board</h2>
    <p class="ru-lead">Read top to bottom: each chapter only uses words the ones before it explained. Coloured words open their meaning when tapped. The keyword chips are listed at the end.</p>
    <nav class="ru-toc">${toc}<button class="ru-tocb" data-ru-go="ru170-kw"><b>★</b>Keyword chips</button></nav>
    ${chapters.map(([id, t, body], i) => `<section class="ru-sec ru-ch" id="ru170-${id}"${id === 'status' ? ' data-alias="rules-status"' : ''}><h3><b class="ru-num">${i + 1}</b>${t}</h3>${body}</section>`).join('')}
    <section class="ru-sec ru-ch" id="ru170-kw"><h3><b class="ru-num">★</b>Keyword chips</h3><p>The chips printed on every die side, in one list. Tap a chip anywhere in the game to jump to its chapter.</p><ul class="ru-legend">${legend}</ul></section>
    <button class="btn primary ru-done" data-action="closeRules">Got it</button>
  </div></div>`;
};
// Chips jump to the chapter that explains them (the old ids moved inside chapters; a few have a new home).
const RU170_JUMP = { H: 'attacks', M: 'attacks', R: 'attacks', T: 'attacks', L: 'attacks', A: 'attacks', P: 'damage', F: 'damage', W: 'damage', C: 'damage', V: 'damage', D: 'damage', B: 'damage', G: 'damage', S: 'support', X: 'board', status: 'status', support: 'support', dice: 'dice', overlays: 'overlays' };
document.addEventListener('click', e => {
  const b = e.target instanceof Element && e.target.closest('[data-ru-go]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const t = document.getElementById(b.dataset.ruGo); if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' });
}, true);
(function () { // after the Rules open on a chip, find where that chip is explained now
  const go = id => {
    const el = (id && (document.getElementById(`rules-${id}`) || (RU170_JUMP[id] && document.getElementById(`ru170-${RU170_JUMP[id]}`))));
    if (el) el.scrollIntoView({ block: 'start' });
  };
  document.addEventListener('click', e => {
    const a = e.target instanceof Element && e.target.closest('[data-action="rules"]'); if (!a) return;
    const id = a.dataset.id; if (!id) return;
    setTimeout(() => go(id), 30);
  });
})();

// =====================================================================================================
// 3. Test Lab: a simple menu, special builds, real fights
// =====================================================================================================
// SPECIAL BUILDS (user rule, Dec 15: every special build we make gets a ready preset here).
// party: [hero key, level, 'row:col', [item keys]]. foes: the opponent list (pick one in the lab).
const LAB_BUILDS = [
  {
    id: 'kichiro1000', name: 'Kichiro: 1000 cuts', color: '#d4ff3a', hero: 'kichiro',
    blurb: 'Kichiro L3 with Echo Deck + Grand Boost, surrounded by Boost and Empower allies. Every Boost throws a card.',
    party: [
      ['kichiro', 3, 'mid:1', ['echodeck', 'grandboost']],
      ['baltus', 2, 'front:1', ['booster', 'grudgespring']],
      ['gideon', 2, 'mid:0', ['booster']],
      ['karibo', 1, 'mid:2', ['rallybanner']],
      ['coconia', 1, 'back:1', ['booster']],
      ['@guard', 1, 'front:0', []],
      ['@guard', 1, 'front:2', ['grudgespring']],
    ],
  },
];
// Opponents for builds: a punching bag that never hits back, and the real bosses.
const LAB_FOES = [
  { id: 'bagMid', name: 'Punching bag: Geopolitical + Stratosphere', sub: 'Mid boss, HP x5, never attacks', list: () => ['Geopolitical', 'Stratosphere'], hpX: 5, passive: true },
  { id: 'mid', name: 'Mid boss (real)', sub: 'Geopolitical + Stratosphere, fights back', list: () => ['Geopolitical', 'Stratosphere'], hpX: 1 },
  { id: 'final', name: 'Final boss (real)', sub: 'Infinite + Catastrophe + Penumbra', list: () => monstersInGroup(ACTS[0].boss).map(m => m.name), hpX: 1 },
  { id: 'bagFull', name: 'Punching bag: full board', sub: '6 District units, HP x3, never attack (for areas)', list: () => ['District Bouncer', 'District Hostess', 'District Bouncer', 'District Teller', 'District Teller', 'Aelita Braum'], hpX: 3, passive: true },
];
// Teams for the real-fight list.
const LAB_TEAMS = [
  { id: 'start', name: 'Run start', sub: '2 heroes + 2 Ladian guards, L1, no gear (like Euler\'s hand-over)', party: () => [['laedina', 1, 'mid:1', []], ['akuma', 1, 'front:1', []], ['@guard', 1, 'front:0', []], ['@guard', 1, 'front:2', []]] },
  { id: 'four', name: 'Four heroes', sub: 'Laedina, Akuma, Gideon, Stinger at the Lab level', party: () => [['laedina', 0, 'mid:1', []], ['akuma', 0, 'front:1', []], ['gideon', 0, 'mid:0', []], ['stinger', 0, 'front:0', []]] },
  ...LAB_BUILDS.map(b => ({ id: 'b:' + b.id, name: b.name, sub: 'The special build', party: () => b.party })),
  { id: 'custom', name: 'My custom board', sub: 'Whoever you placed in Custom fight', party: null },
];
const LAB_MENU = [
  ['builds', '★', 'Special builds', 'Ready-made teams with their items. Attack a boss and watch the damage.'],
  ['real', '⚔', 'Real fights', 'Every lineup the runs can throw at you, with a team you pick.'],
  ['events', '✉', 'Events', 'Start any story step or encounter in a throwaway run.'],
  ['items', '◆', 'Items', 'Browse every item, try it on a die, give it out.'],
  ['boards', '▦', 'Boards', 'Every fight background.'],
  ['custom', '✎', 'Custom fight', 'The drag-and-drop board: build any fight by hand.'],
  ['arena', '♛', 'Arena', '1 vs 1 and 2 vs 2.'],
];
const labGuards = () => Object.keys(HEROES).filter(k => HEROES[k].group === 'Ladian' && HEROES[k].levels[1]);
// Resolve a party spec into board squares + gear + a level per square.
function labSpec(list) {
  const P = {}, gear = {}, lv = {}, guards = labGuards();
  let gi = 0;
  for (const [k0, l, cell, items] of list) {
    const k = k0 === '@guard' ? guards[gi++ % Math.max(1, guards.length)] : k0;
    if (!k || !HEROES[k]) continue;
    P[cell] = { k: 'hero', id: k };
    if (items && items.length) gear[cell] = items.filter(x => ITEMS[x]).slice(0, ITEM_SLOTS);
    if (l) lv[cell] = HEROES[k].levels[l] ? l : 1;
  }
  return { P, gear, lv };
}
// Start a fight from a spec without touching the custom board: swap it in, start, swap back.
function labFight(partyList, foes, o = {}) {
  const t = labT(), keep = { board: t.board, gear: t.gear, hpX: t.hpX };
  if (state.labKeepBoard === undefined) state.labKeepBoard = t.boardKey; // given back when the Lab opens again
  const s = partyList ? labSpec(partyList) : null;
  const F = {}; placeFoes(F, foes.slice(0, 6));
  t.board = { P: s ? s.P : testBoard().P, F };
  if (s) t.gear = s.gear;
  t.hpX = o.hpX || 1;
  t.boardKey = o.board || state.labKeepBoard || 'auto';
  state.labPassive = !!o.passive; state.labLv = s ? s.lv : null; state.labDmg = null; state.labFrom = t.lab;
  const mm = makeMember;
  makeMember = function (k, lv, row, items, col) { // eslint-disable-line no-global-assign
    const l = state.labLv && state.labLv[`${row}:${col}`];
    return mm.call(this, k, l || lv, row, items, col);
  };
  try { startTest(); } finally { makeMember = mm; Object.assign(t, keep); } // eslint-disable-line no-global-assign
}
// Passive foes: blank dice, so you can hit a boss in peace and count.
const _v141FightStart170 = v141FightStart;
v141FightStart = function () { // eslint-disable-line no-global-assign
  const out = _v141FightStart170.apply(this, arguments);
  if (state.testMode && state.labPassive) for (const m of state.monsters || []) if (Array.isArray(m.sides)) m.sides = m.sides.map(sd => ({ ...sd, action: 'Blank', value: 0, ult: false, heavy: false, stun: false, curse: false, bleed: false, face: undefined }));
  return out;
};

// ---- the damage meter (test fights only): enemy HP lost this turn, best turn, fight total ----
const labFoeHp = () => (state.monsters || []).reduce((a, m) => a + Math.max(0, m.hp) + Math.max(0, m.shield || 0), 0);
const _startTurn170 = startTurn;
startTurn = function () { // eslint-disable-line no-global-assign
  if (state.testMode) {
    if (!state.labDmg) for (const m of state.monsters || []) if (m.hp > m.maxHp) m.maxHp = m.hp; // HP x5 bags keep a full bar
    const d = state.labDmg || (state.labDmg = { start: labFoeHp(), turn0: labFoeHp(), best: 0, turns: 0 });
    const last = d.turn0 - labFoeHp(); if (d.turns) d.best = Math.max(d.best, last);
    d.last = d.turns ? last : 0; d.turns++;
  }
  const out = _startTurn170.apply(this, arguments);
  if (state.testMode && state.labDmg) state.labDmg.turn0 = labFoeHp();
  return out;
};
function labMeter() {
  let el = document.getElementById('lab-meter');
  const on = state.testMode && state.screen === 'battle' && state.labDmg && !['won', 'lost', 'victory'].includes(state.phase);
  if (!on) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'lab-meter'; document.body.appendChild(el); }
  const d = state.labDmg, now = Math.max(0, d.turn0 - labFoeHp()), total = Math.max(0, d.start - labFoeHp());
  const html = `<b>Damage</b><span>this turn <em>${now}</em></span><span>last <em>${d.last || 0}</em></span><span>best <em>${Math.max(d.best, now)}</em></span><span>total <em>${total}</em></span>`;
  if (el._h !== html) { el._h = html; el.innerHTML = html; }
}
const _render170 = render;
render = function () { // eslint-disable-line no-global-assign
  const out = _render170.apply(this, arguments);
  try { labMeter(); } catch (e) { /* the meter is optional */ }
  return out;
};
// the log and HP change between renders too (animations): keep the meter fresh while a test fight is up
setInterval(() => { if (state.testMode && state.screen === 'battle') try { labMeter(); } catch (e) { /* optional */ } }, 400);

// ---- the screen ----
const LAB_REAL_GROUPS = [
  ['Act 1 streets', n => !/Aelita|boss|Final|Zaza|Aquitar|Shadow|Full board|spies/i.test(n)],
  ["Aelita's District", n => /Aelita|Full board/.test(n)],
  ['Bosses', n => /boss|Final/i.test(n)],
  ['Events', n => /Zaza/.test(n)],
  ['Aquitar', n => /Aquitar|spies/i.test(n)],
  ['Shadow remnants', n => /Shadow/.test(n)],
];
function labPortrait(k) { try { return portraitHtml(previewMember(k)); } catch (e) { return ''; } }
function labBuildsHtml() {
  const t = labT(), foe = LAB_FOES.find(f => f.id === (t.buildFoe || 'bagMid')) || LAB_FOES[0];
  const foeChips = LAB_FOES.map(f => `<button class="test-chip${f === foe ? ' is-on' : ''}" data-action="testEdit" data-id="buildFoe:${f.id}" title="${labEsc(f.sub)}">${labEsc(f.name)}</button>`).join('');
  const card = b => {
    const s = labSpec(b.party);
    const who = Object.entries(s.P).map(([cell, e]) => `<span class="lb-who">${labPortrait(e.id)}<b>${labEsc(HEROES[e.id].name)}${s.lv[cell] ? ` L${s.lv[cell]}` : ''}</b>${(s.gear[cell] || []).map(x => `<i class="lab-gem" style="--rar:${RARITY[ITEMS[x].rarity].color}">${labEsc(ITEMS[x].name)}</i>`).join('')}</span>`).join('');
    return `<section class="test-box frame-sm lb-card" style="--bc:${b.color}"><h3>${labEsc(b.name)}</h3><p class="muted">${labEsc(b.blurb)}</p>
      <div class="lb-team">${who}</div>
      <button class="btn primary" data-action="testEdit" data-id="buildGo:${b.id}">${icon('swords')}Fight: ${labEsc(foe.name)}</button></section>`;
  };
  return `<p class="muted lab-note">Each build fights with its own levels and items, and a damage meter sits on top of the fight. Nothing here touches your run.</p>
    <section class="test-box frame-sm"><h3>Opponent</h3><div class="test-chips">${foeChips}</div><p class="muted test-sub">${labEsc(foe.sub)}</p></section>
    ${LAB_BUILDS.map(card).join('')}`;
}
function labRealHtml() {
  const t = labT(), team = LAB_TEAMS.find(x => x.id === (t.realTeam || 'start')) || LAB_TEAMS[0];
  const teamChips = LAB_TEAMS.map(x => `<button class="test-chip${x === team ? ' is-on' : ''}" data-action="testEdit" data-id="realTeam:${x.id}" title="${labEsc(x.sub)}">${labEsc(x.name)}</button>`).join('');
  const presets = testPresets();
  const used = new Set();
  const groups = LAB_REAL_GROUPS.map(([g, f]) => {
    const list = presets.filter(p => !used.has(p.name) && f(p.name)); list.forEach(p => used.add(p.name));
    return list.length ? `<section class="test-box frame-sm"><h3>${g}</h3><div class="lab-rows">${list.map(p => `<button class="lab-row" data-action="testEdit" data-id="realGo:${labEsc(p.name)}"><b>${labEsc(p.name)}</b><span>Fight ›</span></button>`).join('')}</div></section>` : '';
  }).join('');
  const rest = presets.filter(p => !used.has(p.name));
  return `<p class="muted lab-note">Real lineups with real HP and ranks (Lab options apply). Pick your team, then a fight.</p>
    <section class="test-box frame-sm"><h3>Your team</h3><div class="test-chips">${teamChips}</div><p class="muted test-sub">${labEsc(team.sub)}</p>
      <div class="test-chips"><button class="test-chip" data-action="testEdit" data-id="level">Hero level: L${t.level}</button><button class="test-chip" data-action="testEdit" data-id="rank">Criminal rank: ${'I'.repeat(t.rank || 1)}</button></div></section>
    ${groups}${rest.length ? `<section class="test-box frame-sm"><h3>Other</h3><div class="lab-rows">${rest.map(p => `<button class="lab-row" data-action="testEdit" data-id="realGo:${labEsc(p.name)}"><b>${labEsc(p.name)}</b><span>Fight ›</span></button>`).join('')}</div></section>` : ''}`;
}
function labMenuHtml() {
  return `<div class="lab-menu">${LAB_MENU.map(([id, ic, name, sub]) => `<button class="lab-mi${id === 'builds' ? ' is-star' : ''}" data-action="testEdit" data-id="${id === 'arena' ? 'arenaGo' : 'lab:' + id}"><i>${ic}</i><b>${name}</b><span>${sub}</span></button>`).join('')}</div>
    <button class="btn" data-action="leaveTest">Back to title</button>`;
}
const LAB_TITLES = { builds: 'Special builds', real: 'Real fights', events: 'Events', items: 'Items', boards: 'Boards', custom: 'Custom fight' };
const _testScreen170 = testScreenHtml;
testScreenHtml = function () { // eslint-disable-line no-global-assign
  const t = labT(); let tab = t.lab || 'menu';
  if (tab === 'fights') tab = t.lab = 'custom';
  if (!LAB_TITLES[tab]) return `<div class="sub-screen test-screen lab-screen"><h2 class="sub-title">Test Lab</h2>${labMenuHtml()}</div>`;
  let page;
  if (tab === 'builds') page = labBuildsHtml();
  else if (tab === 'real') page = labRealHtml();
  else {
    t.lab = tab === 'custom' ? 'fights' : tab;
    try { page = _testScreen170.apply(this, arguments); } finally { t.lab = tab; }
    // drop the old wrapper, title, tabs and the old Back (the menu has its own)
    page = page.replace(/^\s*<div class="sub-screen test-screen lab-screen"><h2 class="sub-title">Test Lab<\/h2><div class="lab-tabs">[\s\S]*?<\/div>/, '')
      .replace(/<button class="btn" data-action="leaveTest">Back<\/button>\s*<\/div>\s*$/, '').replace(/<\/div>\s*$/, '');
  }
  const back = '<button class="btn lab-back" data-action="testEdit" data-id="lab:menu">‹ Test Lab</button>';
  return `<div class="sub-screen test-screen lab-screen"><div class="lab-head">${back}<h2 class="sub-title">${LAB_TITLES[tab]}</h2></div>${page}${back}</div>`;
};
const _testEdit170 = testEdit;
testEdit = function (what, id) { // eslint-disable-line no-global-assign
  const t = labT();
  if (what === 'lab' && id === 'menu') { t.lab = 'menu'; render(); return scrollTo(0, 0); }
  if (what === 'lab' && ['builds', 'real', 'custom'].includes(id)) { t.lab = id; render(); return scrollTo(0, 0); }
  if (what === 'arenaGo') return openArenaSelect({ test: true }); // v174b: was a call to a function that doesn't exist, so the Arena tile did nothing
  if (what === 'buildFoe') { t.buildFoe = id; return render(); }
  if (what === 'realTeam') { t.realTeam = id; return render(); }
  if (what === 'buildGo') {
    const b = LAB_BUILDS.find(x => x.id === id), f = LAB_FOES.find(x => x.id === (t.buildFoe || 'bagMid')) || LAB_FOES[0];
    if (b) labFight(b.party, f.list(), { hpX: f.hpX, passive: f.passive });
    return;
  }
  if (what === 'realGo') {
    const p = testPresets().find(x => x.name === id), team = LAB_TEAMS.find(x => x.id === (t.realTeam || 'start')) || LAB_TEAMS[0];
    if (!p) return;
    const party = team.party ? team.party() : null;
    if (!party && !testCount('P')) { t.lab = 'custom'; return render(); }
    labFight(party, p.list(), { hpX: t.hpX || 1, board: p.board });
    return;
  }
  const out = _testEdit170.apply(this, arguments);
  if (what === 'lab') scrollTo(0, 0);
  return out;
};
// A finished test fight goes back to the page it came from.
const _openTest170 = openTest;
openTest = function () { // eslint-disable-line no-global-assign
  const out = _openTest170.apply(this, arguments);
  const el = document.getElementById('lab-meter'); if (el) el.remove();
  if (state.labKeepBoard !== undefined && state.test) { state.test.boardKey = state.labKeepBoard; state.labKeepBoard = undefined; }
  return out;
};
