// LadianDice — game data.
//
// THIS FILE MIRRORS THE SHEET, row for row:
//   https://claude.ai/artifact/QFf1pdmX3oUbGV1ShckwDJ
// Tabs: Heroes, Monsters, Items, Rules, Key. Change the sheet, then copy the rows here
// (or ask Claude to "sync the sheet"). The code under "Build" turns these rows into
// what the game uses, so nothing else needs editing for a data change.

// ===== Heroes tab =====
// One row per hero per level. Heroes level up (1/2/3), reroll, keep dice, and have a face card.
// [Hero, Level, HP, Die, [Side 1 .. Side N], Role, In starting party, Item / modifier, Notes]
// A side is "Action Value +Tag", e.g. "Shield 2 +Untargetable", or natural phrases the Key tab lists:
// "Ranged 2 damage", "Untargetable", "Recruit SGE member", "Blank".
// A level with no HP/Die/sides is "not designed yet".
const HERO_ROWS = [
  ['Laedina', 1, 8, 'd6', ['Recruit SGE member', 'Ranged 3 Damage', 'Dodge', 'Blank', 'Ranged 2 damage', 'Dodge'], 'Ranger / Commander', 'Yes', null, 'Full name Laedina Lolar. Ultimate: Recruit SGE member.'],
  ['Laedina', 2, 8, 'd6', ['Recruit SGE member', 'Ranged 3 Damage', 'Dodge', 'Mark 2', 'Ranged 3 Damage', 'Dodge'], 'Ranger / Commander', null, null, 'L2 (user, Dec 9): Blank becomes Mark 2, Ranged 2 becomes Ranged 3, and her Recruit pulls better girls (+30% odds for the rarer SGE).'],
  ['Laedina', 3, 8, 'd6', ["Lolar's Call", 'Ranged 3 Damage', 'Volley 2', 'Mark 2', 'Ranged 3 Damage', 'Dodge'], 'Ranger / Commander', null, null, "L3 (user, Dec 9): Ult Lolar's Call recruits 2 SGE girls who arrive with Shield 1. One Dodge becomes Volley 2 (a ranged 3x3: 2 to every enemy)."],
  ['Akuma', 1, 12, 'd6', ['Rage', 'Damage 2 +Fire', 'Damage 2 +Fire', 'Fire Shield 2', 'Damage 2 +Fire', 'Fire Shield 2'], 'Fighter', 'No', null, 'Passive: immune to Fire (ranged, melee and area). Fire punches leave 1 Burn per hit (stacks). Fire Shield: shield + immune to Fire this turn, and whoever hits the holder starts burning. Ultimate: Rage (his next die is used twice, x2).'],
  ['Akuma', 2, 15, 'd6', ['Rage', 'Damage 3 +Fire', 'Damage 3 +Fire', 'Flame Taunt 1', 'Damage 3 +Fire', 'Fire Burst 2'], 'Fighter', null, null, 'L2 (user, Dec 9): fire punches 3, +3 max HP. One Fire Shield becomes Fire Burst 2 (a 2x2 fire area), the other Flame Taunt 1 (Taunt + Fire Shield 1).'],
  ['Akuma', 3, 18, 'd6', ['Inferno', 'Damage 3 +Fire', 'Damage 3 +Fire', 'Flame Taunt 1', 'Damage 3 +Fire', 'Fire Burst 2'], 'Fighter', null, null, 'L3 (user, Dec 9): Ult Inferno = Rage x4 (his next die is used four times). +3 max HP. Passive: his punches deal +1 per Burn on the target (max +4).'],
  ['Gideon', 1, 7, 'd6', ['Confuse', 'Empower 1', 'Ranged 2 damage +Curse', 'Blank', 'Ranged 2 damage +Curse', 'Empower 1'], 'Caster', 'No', null, 'Full name Gideon Starlight. Ultimate: Confuse. Evil orb = ranged magic attack. Empower = +1 to an ally\'s attack die. HP 7 is a placeholder.'],
  ['Gideon', 2, 7, 'd6', ['Confuse 2x1', 'Empower 3', 'Ranged 3 damage +Curse', 'Doom 6', 'Heavy Curse 4', 'Empower 1'], 'Caster', null, null, 'L2 (user, Dec 9): Curse 3, one Empower 3, Confuse hits a 2x1 area, one side is Heavy Curse 4, the Blank is Doom 6.'],
  ['Gideon', 3, 7, 'd6', ['Mass Confusion', 'Empower 3', 'Ranged 3 damage +Curse', 'Doom 3', 'Heavy Curse 4', 'Empower 1'], 'Caster', null, null, 'L3 (user, Dec 9): Ult Mass Confusion confuses every enemy. Doom 3 (10 damage in 3 turns). His ranged statuses land three times.'],
  ['Stinger', 1, 12, 'd6', ['Retribution', 'Shield 3', 'Shield 3', 'Taunt', 'Damage 3', 'Damage 3'], 'Barbarian / Knight', 'No', null, 'Ultimate: Retribution (for 2 turns, the attacker takes double the damage Stinger takes; not from area attacks). Taunt: a monster must attack him. Sides placed to match the user\'s die layout.'],
  ['Stinger', 2, 12, 'd6', ['Retribution', 'Shield 3', 'Shield 3', 'Taunt 3', 'Shield Bash 3', 'Damage 3'], 'Barbarian / Knight', null, null, 'L2 (user, Dec 9): one Damage 3 becomes Shield Bash 3 (hit 3 and shield himself 3). Taunt also gives him Shield 3.'],
  ['Stinger', 3, 12, 'd6', ['Retribution Forever', 'Guard 3', 'Shield 3', 'Taunt 3', 'Shield Bash 3', 'Damage 3'], 'Barbarian / Knight', null, null, 'L3 (user, Dec 9): Retribution lasts the whole fight. Passive Thorns 1. One Shield 3 becomes Guard 3 (he takes the hits meant for the ally behind him, with Shield 3).'],
  ['Balasar', 1, 10, 'd6', ['Divine Heal 4', 'Aegis 1', 'Heavy 3', 'Blank', 'Heal 2', 'Heal 2'], 'Healer / Knight', 'No', null, 'Ultimate: Divine Heal (heal 4 + Regen 4: heals 4, 3, 2, 1 at the start of the next turns). Heavy 3 = hammer attack that can only hit the enemy with the most HP. Aegis 1: the next attack on that ally is blocked completely this turn. HP 10 is a placeholder. Sides placed to match the user\'s die layout.'],
  ['Balasar', 2, 10, 'd6', ['Divine Heal 4', 'Aegis 1', 'Smite 3', 'Prayer 1', 'Heal 2', 'Heal 2'], 'Healer / Knight', null, null, 'L2 (user, Dec 9): the Blank becomes Prayer 1 (heal 1 to the whole party). Heavy 3 becomes Smite 3 (it also heals the most hurt ally for the damage dealt).'],
  ['Balasar', 3, 10, 'd6', ['Last Rites 4', 'Aegis 2', 'Smite 3', 'Prayer 1', 'Heal 2', 'Heal 2'], 'Healer / Knight', null, null, "L3 (user, Dec 9): Ult Last Rites: this turn no ally can drop below 1 HP (it keeps Divine Heal 4: Claude's call). Aegis 2."],
  ['Baltus', 1, 10, 'd6', ['Assist 4', 'Damage 2', 'Dodge', 'Blank', 'Damage 2', 'Dodge'], 'Knight / Rogue', 'No', null, 'Full name Baltus Silvermoon. Ultimate: Assist (+4 to another ally\'s unused attack die). Hood = Dodge (he can\'t be attacked this turn). HP 10 is a placeholder. Sides placed to match the user\'s die layout.'],
  ['Baltus', 2, 10, 'd6', ['Assist 4', 'Backstab 4', 'Dodge', 'Mark 2', 'Shield Bash 2', 'Aegis 1'], 'Knight / Rogue', null, null, 'L2 (user, Dec 9): one Damage 2 becomes Backstab 4 (the knife: targeted), the Blank Mark 2, one side Aegis 1, one side Shield Bash 2.'],
  ['Baltus', 3, 10, 'd6', ['Shadow Partner 4', 'Backstab 4', 'Riposte 2', 'Mark 2', 'Shield Bash 2', 'Aegis 1'], 'Knight / Rogue', null, null, 'L3 (user, Dec 9): Ult Shadow Partner: Assist 4 and that ally gets Haste (the die fires twice). Dodge becomes Riposte 2 (dodge, and every enemy attacking him takes 2 the moment he uses it).'],
  ['Edgar', 1, 7, 'd6', ['Necromancy', 'Heal 2', 'Heal 2', 'Blank', 'Heavy 2', 'Heal 2'], 'Cleric / Commander', 'No', null, 'Full name Edgar Poe. Ultimate: Necromancy (summons an undead from pool Undead). HP 7 is a placeholder.'],
  ['Edgar', 2, 7, 'd6', ['Necromancy 2', 'Heal 2', 'Heal 2', 'Blank', 'Drain 2', 'Heal 2'], 'Cleric / Commander', null, null, 'L2 (user, Dec 9): Necromancy raises 2 undead. Heavy 2 becomes Drain 2 (targeted, lifesteal).'],
  ['Edgar', 3, 7, 'd6', ['Necromancy 2', 'Heal 2', 'Heal 2', 'Blank', 'Drain 2', 'Heal 2'], 'Cleric / Commander', null, null, 'L3 (user, Dec 9): passive The Raven (every death on either side = 1 charge; at 3 he raises the fallen on your side). Heals on undead count double.'],
  ['Rodrik', 1, 11, 'd6', ['Tentacle Slam 3', 'Spear 2', 'Water Sword 2', 'Blank', 'Spear 2', 'Water Sword 2'], 'Fighter', 'No', null, 'Full name Rodrik Redwall. Ultimate: Tentacle Slam (3 to a whole column, Dampens all it hits). Spear 2 = a 1x3 area down a column, from any row. Water Sword 2 = melee Water (1 Dampen). HP 11 is a placeholder.'],
  ['Rodrik', 2, 11, 'd6', ['Tentacle Slam 3', 'Spear 3', 'Water Sword 2', 'Undertow 1', 'Spear 3', 'Water Sword 2'], 'Fighter', null, null, 'L2 (user, Dec 9): the Blank becomes Undertow 1 (pull a back-row foe to the front + Dampen 1). Spear 3.'],
  ['Rodrik', 3, 11, 'd6', ['Kraken 3', 'Spear 3', 'Water Sword 2', 'Undertow 1', 'Spear 3', 'Water Sword 2'], 'Fighter', null, null, 'L3 (user, Dec 9): Ult Kraken: the slam hits 2 columns and Freezes. Passive: Dampened foes take +1 from him.'],
  ['Kichiro', 1, 6, 'd6', ['Rewrite Fate', 'Water 1 +targeted', 'Boost 2', 'Blank', 'Spark 1', 'Boost 2'], 'Caster', 'No', null, 'Full name Ezume Kichiro. Ultimate: Rewrite Fate (pick an ally\'s unused die, spin it to any of its sides; Kichiro also can\'t be targeted this turn). v166 (user, Dec 15, the 1000 cuts build): Targeted Water 1, Ranged Electric 1 (Spark), Boost 2 x2, a blank. Passive Foresight: every Boost (not Empower) used on your side throws a card at a random enemy (1 damage).'],
  ['Kichiro', 2, 8, 'd6', ['Rewrite Fate', 'Water 3', 'Boost Line 2', 'Boost Line 2', 'Spark 3', 'Boost Line 2'], 'Caster', null, null, 'L2 (user, Dec 15): HP 8. Ranged Water 3, Ranged Electric 3 (Spark), and his Boosts hit a 1x3 column of allies.'],
  ['Kichiro', 3, 11, 'd6', ['Rewrite Fate 2', 'Water Burst 3', 'Boost Line 3', 'Boost Line 3', 'Storm 3', 'Boost Line 3'], 'Caster', null, null, 'L3 (user, Dec 15): HP 11. Rewrite Fate fires twice. Ranged 2x2 Water 3 and Electric 3 (Storm), Boost 3 on a 1x3 column. Foresight cards deal Direct damage.'],
  ['Kalius', 1, 6, 'd6', ['Poison Vial 4', 'Empower 1', 'Firebolt 2', 'Blank', 'Firebolt 2', 'Heal 1'], 'Caster', 'No', null, 'Full name Kalius Rainiac. Ultimate: Poison Vial (that square deals 4 poison every turn for the rest of the fight; stacks). Firebolt 2 = ranged Fire. Empower = +1 to an ally\'s attack. HP 6 is a placeholder.'],
  ['Kalius', 2, 6, 'd6', ['Poison Vial 4', 'Empower 1', 'Firebolt 2', 'Vial 2', 'Firebolt 2', 'Antidote'], 'Caster', null, null, 'L2 (user, Dec 9): Heal 1 becomes Antidote (cleanse an ally and their square). The Blank becomes Vial 2 (a 1x1 cloud).'],
  ['Kalius', 3, 6, 'd6', ['Great Vial 4', 'Empower 1', 'Firebolt 2', 'Vial 2', 'Firebolt 2', 'Antidote'], 'Caster', null, null, 'L3 (user, Dec 9): Ult Great Vial = a 2x2 cloud. Passive Volatile: poison on a burning foe explodes for 2 on the 3x3 around it.'],
  ['Dundee', 1, 12, 'd6', ['Chomp 6', 'Thick Skin 2', 'Damage 2', 'Blank', 'Damage 2', 'Thick Skin 2'], 'Fighter', 'No', null, 'Ultimate: Dundee Chomp (Heavy 6: a bite on the enemy with the most HP). Thick Skin = shield 2 on himself. HP 12 is a placeholder. Sides placed to match the user\'s die layout.'],
  ['Dundee', 2, 12, 'd6', ['Chomp 6 +Lifesteal', 'Thick Skin 4', 'Bite 2', 'Blank', 'Damage 2', 'Thick Skin 4'], 'Fighter', null, null, 'L2 (user, Dec 9): Chomp has Lifesteal. One Damage 2 becomes Bite 2 (+ Bleed 1). Thick Skin 4.'],
  ['Dundee', 3, 12, 'd6', ['Death Roll 6', 'Thick Skin 4', 'Bite 2', 'Blank', 'Damage 2', 'Thick Skin 4'], 'Fighter', null, null, "L3 (user, Dec 9): Ult Death Roll: Chomp 6 with Lifesteal + Stun. Passive Thorns 1, +1 for every 4 HP he's missing."],
];

// ===== Pawns tab =====
// Pawns and special pawns: no levels, no rerolls. They come from pools (Ladian, SGE, ...).
// Chance = weight inside the pool, as a percent: the five SGE pawns are 18 each (90%), the five SGE specials 2 each (10%).
// [Name, Category (Pawn / Special pawn), Pool, Chance, HP, Die, [Side 1 .. Side 6], Notes]
const PAWN_ROWS = [
  // Ladian guards (user, 2026-12-04): they replace the old generic Recruits. Each act opens with 2 of them, given by the
  // act-start event (Euler Lolar in Act 1). Names, HP and sides are Claude's placeholders, kept at recruit power.
  // Green Ladian dice. No spells (user, v109) and no ranged attacks (user, v115): swords and shields only. The notes below still mention their old throws.
  ['Bartosz Krol',  'Pawn', 'Ladian', 1, 5, 'd6', ['Sword 2', 'Empower 1', 'Sword 1', 'Blank', 'Shield 1', 'Blank'], 'Guard captain. A real sword arm, and he pushes an ally\'s hit up by 1.'],
  ['Rui Salgado',   'Pawn', 'Ladian', 1, 4, 'd6', ['Sword 1', 'Shield 1', 'Sword 1', 'Blank', 'Sword 1', 'Blank'], 'Harbor marine. Harpoon throws (Bow faces, ranged) and a Grab that drags a back-row enemy forward.'],
  ['Wojtek Lanca',  'Pawn', 'Ladian', 1, 5, 'd6', ['Shield 2', 'Sword 1', 'Sword 1', 'Blank', 'Sword 1', 'Blank'], 'Veteran lancer. Holds the line with a big shield.'],
  ['Ines Mare',     'Pawn', 'Ladian', 1, 4, 'd6', ['Sword 2', 'Shield 1', 'Sword 1', 'Blank', 'Sword 1', 'Blank'], 'Harbor watch. Saber up close, a throwing spear from range.'],
  ['Duarte Velho',  'Pawn', 'Ladian', 1, 5, 'd6', ['Sword 2', 'Empower 1', 'Shield 2', 'Blank', 'Empower 1', 'Blank'], 'Old marine. Mostly shouts orders (Empower) and shields people.'],
  ['Kuba Nowak',    'Pawn', 'Ladian', 1, 4, 'd6', ['Sword 2', 'Shield 1', 'Sword 1', 'Blank', 'Sword 1', 'Blank'], 'Spear guard. The plain one: three small hits.'],
  ['Marta Ruda',    'Pawn', 'Ladian', 1, 3, 'd6', ['Sword 2', 'Shield 1', 'Sword 1', 'Blank', 'Sword 1', 'Blank'], 'Young lancer. Throws javelins (Bow faces, ranged). Fragile.'],
  ['Tomas Ferro',   'Pawn', 'Ladian', 1, 4, 'd6', ['Heavy 2', 'Shield 1', 'Sword 1', 'Blank', 'Sword 1', 'Blank'], 'Courtyard swordsman. One Heavy swing at the biggest enemy (front or mid row only).'],
  ['Zofia Mieczyk', 'Pawn', 'Ladian', 1, 4, 'd6', ['Sword 2', 'Shield 1', 'Sword 1', 'Blank', 'Sword 1', 'Blank'], 'Swordswoman. A real blade, and a Grab to drag someone into reach.'],
  ['SGE Recruit',  'Pawn',         'SGE',     18, 3, 'd6', ['Damage 1', 'Blank', 'Shield 1', 'Blank', 'Shield 1', 'Blank'], 'You listed 5 sides; the 6th is a 3rd Blank. Change it here.'],
  ['Blue Skirt 1', 'Pawn',         'SGE',     18, 4, 'd6', ['Heal 2', 'Shield 1', 'Damage 1', 'Shield 1', 'Damage 1', 'Shield 1'], 'Name comes with the portrait (SGE_PORTRAITS).'],
  ['Blue Skirt 2', 'Pawn',         'SGE',     18, 4, 'd6', ['Heal 2', 'Shield 1', 'Heal 2', 'Shield 1', 'Heal 2', 'Shield 1'], 'Name comes with the portrait.'],
  ['Red Skirt 1',  'Pawn',         'SGE',     18, 5, 'd6', ['Heal 5', 'Shield 2', 'Shield 2', 'Damage 1', 'Shield 2', 'Damage 1'], 'Name comes with the portrait (SGE_PORTRAITS).'],
  ['Red Skirt 2',  'Pawn',         'SGE',     18, 5, 'd6', ['Heal 3', 'Shield 2', 'Damage 2', 'Shield 2', 'Damage 2', 'Shield 2'], 'Name comes with the portrait.'],
  // Edgar's undead (user, 2026-12-03). Chances are Claude's placeholders.
  ['Undead Rogue',  'Pawn',        'Undead',  30, 2, 'd6', ['Ranged 1 damage', 'Blank', 'Ranged 1 damage', 'Blank', 'Ranged 1 damage', 'Blank'], 'A ranged pick at anyone, back row included.'],
  ['Undead Knight', 'Pawn',        'Undead',  30, 3, 'd6', ['Shield 2', 'Blank', 'Shield 2', 'Blank', 'Damage 1', 'Blank'], 'Holds the line: two shields, one small hit.'],
  ['Undead Horse',  'Pawn',        'Undead',  15, 2, 'd6', ['Charge 2', 'Blank', 'Charge 2', 'Blank', 'Blank', 'Blank'], 'Charge: 2 to a whole column, and 2 to itself. Usually its last ride.'],
  ['Undead Caster', 'Pawn',        'Undead',  25, 2, 'd6', ['Evil 1', 'Empower 1', 'Empower 1', 'Blank', 'Empower 1', 'Blank'], 'Evil bolt and three Empowers. You listed 3 blanks + 1 + 3 = 7 sides, so it has 2 blanks.'],
  // The Snoopo Brothers' Head of Labor (user, 2026-12-04): a horse you escort for one fight. 2 HP is the user's; the sides are Claude's placeholders.
  ['Head of Labor', 'Special pawn', 'Snoopo', 1, 2, 'd6', ['Shield 1', 'Blank', 'Shield 1', 'Blank', 'Heal 1', 'Blank'], 'The Snoopo Brothers\' horse. Escort him through one fight: alive at the end, they pay 25 gold. Can\'t be sent home.'],
  ['Luke Simitar', 'Special pawn', 'LadTown', 1, 10, 'd6', ['Damage 3', 'Stun 2', 'Damage 3', 'Blank', 'Heal 3', 'Blank'], 'Fighter of LadTown. Met as an enemy with two thugs; some shops hire him out. Stun: hit, and that monster loses its turn.'],
  // SGE special pawns (user, 2026-12-03): 10% of SGE pulls, 2% each. HP and the odd filler side are Claude's placeholders.
  ['Grey',          'Special pawn', 'SGE', 2, 4, 'd6', ['Stab 4', 'Crossbow 2', 'Stealth', 'Crossbow 1', 'Stealth', 'Crossbow 1'], 'Rogue. Low HP, a weak crossbow that reaches the back row, two Stealth sides, and Stab: 4 damage to anyone, back row included.'],
  ['Blizhard',      'Special pawn', 'SGE', 2, 4, 'd6', ['Trash', 'Damage 1', 'Empower 2', 'Blank', 'Damage 1', 'Empower 1'], 'Cleric. Little frontline sword hits, Empower, and Trash: silences an enemy (it loses its action this turn).'],
  ['Paleturquoise', 'Special pawn', 'SGE', 2, 4, 'd6', ['Encore', 'Move 2', 'Heal 2', 'Blank', 'Move 2', 'Heal 2'], 'Cleric. Heals, Move 2 (shift any unit, ally or enemy, up to 2 squares), and Encore: an ally uses their die again.'],
  ['Coconia',       'Special pawn', 'SGE', 2, 4, 'd6', ['Remedy', 'Empower 1', 'Damage 1', 'Blank', 'Empower 1', 'Empower 1'], 'Cleric. One small frontline hit, three Empower 1, and Remedy: the whole party gets Regen 2.'],
  ['Noir',          'Special pawn', 'SGE', 2, 5, 'd6', ['Operate', 'Move 1', 'Empower 2', 'Heal 1', 'Empower 2', 'Move 1'], 'Cleric. Move 1, Heal 1, Empower 2, and Operate: take a side off one ally\'s die and give it to another ally for the rest of the fight.'],
];

// ===== SGE names =====
// Every portrait has its own fixed name. Grids are cut into art/sge/ (recruit_01..15, blue_01..30, red_01..15)
// and read left to right, top to bottom, one line per grid row. Boys have boys' names. Rename freely.
// In game: "Blue Skirt Elodie" / "Red Skirt Corvin" / "Recruit Adela" on cards, just "Elodie" on the board.
const SGE_PORTRAITS = {
  recruit: [
    'Elodie', 'Matthias', 'Linnea', 'Liesel', 'Rosalind',
    'Mirela', 'Leopold', 'Jadwiga', 'Fiora', 'Piotr',
    'Seraphine', 'Helena', 'Katarina', 'Vesna', 'Casimir',
  ],
  blue: [
    'Adela', 'Soren', 'Dorota', 'Margot', 'Rosamund', 'Petra',
    'Theodora', 'Greta', 'Darian', 'Clementine', 'Zofia', 'Odette',
    'Jarek', 'Ingrid', 'Giselle', 'Gideon', 'Tobias', 'Beatrix',
    'Rafael', 'Ottilie', 'Lucienne', 'Aldric', 'Lorenz', 'Brigitte',
    'Bastian', 'Amalia', 'Viktor', 'Juliette', 'Henrik', 'Noemi',
  ],
  red: [
    'Estelle', 'Anselm', 'Marisol', 'Ysolde', 'Freya',
    'Dagny', 'Oren', 'Florian', 'Celestine', 'Annika',
    'Corvin', 'Ilse', 'Emeric', 'Wendel', 'Sabine',
  ],
};
const SGE_TITLES = { recruit: 'Recruit', blue: 'Blue Skirt', red: 'Red Skirt' };
const sgePics = set => SGE_PORTRAITS[set].map((name, i) =>
  ({ img: `art/sge/${set}_${String(i + 1).padStart(2, '0')}.png`, name, title: SGE_TITLES[set] }));

// ===== Monsters tab =====
// [Monster, Type, Row, HP min, HP max, Die, Damage bonus, Act, Role, Group, Notes]
//   Type: Grunt / Elite / Mid boss / Boss.   Act: the act whose pool it belongs to ('-' = in no act, test mode only).
//   Role: same words as hero roles (flavour for now; monster abilities come later).
//   Group: monsters that always show up together (a group fight). Bosses are always group fights.
// HP is rolled between min and max each time. A monster hits for its die roll + Damage bonus (never below 0).
// Row: Back-row monsters can only be hit by Ranged sides (unless the front row is empty).
const MONSTER_ROWS = [
  // --- Act 1, LadTown: small enemies (random fights) ---
  ['Criminal (Ranger)',   'Grunt', 'Back',   4,  5, 'd6', -1, 1, 'Ranger',    null, 'Street criminal with a crossbow.'],
  ['Criminal (Knight)',   'Grunt', 'Front',  6,  8, 'd6', -2, 1, 'Knight',    null, 'Street criminal in stolen armour.'],
  ['Criminal (Caster)',   'Grunt', 'Back',   3,  5, 'd6', -1, 1, 'Caster',    null, 'Street criminal with cheap spells.'],
  ['Corrupted Guard',     'Grunt', 'Front',  7,  9, 'd6', -1, 1, 'Knight',    null, 'A town guard on the take.'],
  ['Thief',               'Grunt', 'Front',  4,  6, 'd6',  0, 1, 'Rogue',     null, 'Quick hands, quick knife.'],
  ['Luke Simitar',        'Elite', 'Front', 12, 12, 'd6',  0, 1, 'Fighter',   null, 'Unique to Act 1. Fight him and he brings 4 LadTown criminals. Some shops will hire him out once he is beaten.'],
  ['Jet Set',             'Elite', 'Back',   9, 11, 'd8', -1, 1, 'Ranger',    null, 'Unique to Act 1.'],
  ['Penumbra',            'Elite', 'Back',   5,  5, 'd6',  0, 1, 'Rogue',     'Act 1 boss', 'The contortionist. Stands behind Catastrophe: poison, stun and curse from range (user, v144).'],
  // Aelita Braum's District: her fight is fixed (AELITA in game.js). The workers below only come with her.
  ['Aelita Braum',        'Elite', 'Back',   7,  8, 'd6',  0, 1, 'Commander', 'Aelita', 'Glass cannon. Starts behind two District Workers and calls more. Hit the backline early.'],
  ['Owa Betsy',           'Elite', 'Front',  6,  6, 'd6',  0, 1, 'Cleric',    'Aelita', 'Special District Worker. The furry barmaid: keeps the others standing.'],
  ['Kaho Byuabu',         'Elite', 'Front',  7,  7, 'd6',  0, 1, 'Fighter',   'Aelita', 'Special District Worker. The introducer at the tavern door.'],
  ['Mano Shishi',         'Elite', 'Back',   6,  6, 'd6',  0, 1, 'Rogue',     'Aelita', 'Special District Worker. Works the bar, and your purse.'],
  ['District Bouncer',    'Grunt', 'Front',  4,  5, 'd6',  0, 1, 'Fighter',   'Aelita', 'District Worker. Keeps the door.'],
  ['District Hostess',    'Grunt', 'Front',  3,  4, 'd6',  0, 1, 'Cleric',    'Aelita', 'District Worker. Pours drinks, patches wounds.'],
  ['District Teller',     'Grunt', 'Back',   3,  3, 'd6',  0, 1, 'Caster',    'Aelita', 'District Worker. Reads fortunes, throws small spells.'],
  // --- Act 1 mid boss fight ---
  ['Geopolitical',        'Mid boss', 'Front', 14, 16, 'd6',  0, 1, 'Fighter', 'Act 1 mid boss', 'Stentor. Mid boss duo with Stratosphere. His button suits him up as Stentor L2 for 2 turns.'],
  ['Stratosphere',        'Mid boss', 'Back',  11, 13, 'd6', -1, 1, 'Rogue', 'Act 1 mid boss', 'Stentor. Mid boss duo with Geopolitical. Her katana reaches the backline; her button suits her up as Stentor L2 for 2 turns.'],
  ['Rogues',              'Grunt',    'Front',  7,  9, 'd6', -2, '-', 'Rogue', null, 'Was the duo\'s crew. Out of the mid boss fight since v96: the user\'s layout is the duo alone.'],
  // --- Act 1 final boss fight ---
  ['Infinite',            'Boss',  'Front',  9,  9, 'd6',  0, 1, 'Commander', 'Act 1 boss', 'Will I AM. Final boss of Act 1, front and center. Passive: +1 Thorns every turn (user, v144).'],
  // Route v2 (user, Dec 6): the final boss is Infinite, Stratosphere and Catastrophe (the dog). Regicide and the Stentor Dog left the boss group (Arena only).
  ['Catastrophe',         'Elite', 'Back',   3,  3, 'd6',  0, 1, 'Cleric',    'Act 1 boss', 'The dog. Stands behind Infinite: heals, empowers, spits fire (user, v144).'],
  ['Regicide',            'Elite', 'Front', 12, 14, 'd6',  0, '-', 'Blade',   null, 'Arena challenger (was in the Act 1 boss fight).'],
  ['Stentor Dog',         'Elite', 'Front', 10, 12, 'd6', -1, '-', 'Fighter', null, 'Arena challenger (was in the Act 1 boss fight).'],
  // Arena special pawns (user, Dec 6): art and dice to come, everything here is a placeholder.
  // Arena special pawns (user, Dec 8): the orcs heal 1 at the start of every turn (red aura). Transmogar is immune to Curse.
  ['Rogart',              'Elite', 'Front', 11, 11, 'd6',  0, '-', 'Fighter', null, 'The big orc with the log. Passive: heals 1 at the start of every turn.'],
  ['Riegar',              'Elite', 'Back',   8,  8, 'd6',  0, '-', 'Ranger',  null, 'The orc archer. Passive: heals 1 at the start of every turn.'],
  ['Transmogar',          'Elite', 'Front',  8,  8, 'd6',  0, '-', 'Rogue',   null, 'Vampire. Passive: immune to Curse. Drinks what he hits.'],
  ['Ricardo Eduardo',     'Elite', 'Front',  9,  9, 'd6',  0, '-', 'Rogue',   null, 'Elf duelist with a cursed arm. Explodes in fire, curses anyone. HP is Claude\'s placeholder.'],
  ['Criminal (Assassin)', 'Grunt', 'Back',   5,  6, 'd6',  0, '-', 'Assassin', null, 'Poison specialist. Hired for the Snoopo escort: he goes for the horse.'],
  // --- Event fight (Blue Skirt Sena) ---
  // Team Zaza (user, 2026-12-04): the Snoopo Brothers' special pawns. They stand in one column: Vod Blod in front, Vestia behind
  // him, Bianca at the back healing and buffing (she loves casting Regenerate: Regen 3 on her whole team, user v107). HP is Claude's placeholder.
  ['Vod Blod',            'Elite', 'Front', 13, 14, 'd6',  0, 1, 'Fighter',   'Team Zaza', 'Special pawn of Team Zaza. Dragonborn swordsman up front. Ultimate: Cleave, a 2x2 sword sweep.'],
  ['Vestia',              'Elite', 'Back',   9, 10, 'd6',  0, 1, 'Ranger',    'Team Zaza', 'Special pawn of Team Zaza. Crossbow: Heavy Ranged bolts. Ultimate: Venom Bolt, Heavy Ranged Poison 5.'],
  ['Bianca',              'Elite', 'Back',   8,  9, 'd6',  0, 1, 'Cleric',    'Team Zaza', 'Special pawn of Team Zaza. Elf spellcaster at the back. Ultimate: Regenerate, Regen 3 on her whole team.'],
  // --- Old test monsters (in no act) ---
  ['Goblin',   'Grunt', 'Front', 12, 16, 'd6', 0, '-', null, null, 'Old prototype monster. Test mode only.'],
  ['Skeleton', 'Grunt', 'Front', 14, 18, 'd6', 1, '-', null, null, 'Old prototype monster. Test mode only.'],
  ['Wolf',     'Grunt', 'Front', 11, 15, 'd6', 1, '-', null, null, 'Old prototype monster. Test mode only.'],
  ['Cultist',  'Grunt', 'Back',  10, 14, 'd8', 0, '-', null, null, 'Old prototype monster. Test mode only.'],
  ['Slime',    'Grunt', 'Front', 17, 23, 'd6', 0, '-', null, null, 'Old prototype monster. Test mode only.'],
  ['Ogre',     'Elite', 'Front', 22, 28, 'd8', 1, '-', null, null, 'Old prototype monster. Test mode only.'],
];

// ===== Monster dice =====
// Monsters with a row here roll a real die of named sides (like heroes). Others still roll a plain number.
// Sword N: melee, hits the front row first.            Hammer N: melee, smashes straight through shields.
// Bow N: ranged, aims at the back row first.             Fire N: ranged Fire bolt at anyone (a Fire shield blocks it).
// Wave N: a wave of water hits EVERY hero in the front row.  Backstab N: goes for the weakest hero, any row.
// Shield N: shields the most hurt ally (or itself) right away, for your whole turn.
// Stun N: hits like a Sword and that hero doesn't roll next turn.   Heal N: heals the most hurt monster on its turn.
// Rally N: every other monster's attack this turn gets +N.   Steal N: takes N gold (kill him first to stop it).
const MONSTER_DICE = {
  // Hand-tuned 2026-12-03: criminals hit harder and die faster (glass, not tanks). Placeholders.
  'Thief':             ['Steal 3', 'Sword 2', 'Backstab 3', 'Blank', 'Steal 3', 'Sword 2'],
  'Criminal (Knight)': ['Sword 3', 'Shield 2', 'Sword 3', 'Blank', 'Sword 2', 'Shield 1'],
  'Criminal (Ranger)': ['Bow 4', 'Bow 2', 'Bow 3', 'Blank', 'Bow 3', 'Bow 2'],
  'Criminal (Caster)': ['Fire 3', 'Wave 2', 'Wave 2', 'Blank', 'Fire 2', 'Rally 1'],
  'Corrupted Guard':   ['Hammer 3', 'Steal 2', 'Sword 3', 'Blank', 'Sword 2', 'Shield 2'],
  'Luke Simitar':      ['Silence 2', 'Hide', 'Hammer 4', 'Sword 2', 'Hammer 4', 'Hide'], // user v109: 2 Heavy 4s, 2 Hides, a normal 2, ult Silence (2 turns)
  // Aelita Braum and her District (pink dice). Seduce shows the unit's own portrait. They have no ranks: you meet them once.
  'Aelita Braum':      ['Summon', 'Wave 3', 'Fire 4', 'Wave 2', 'Fire 3', 'Seduce'],
  'Owa Betsy':         ['Seduce', 'Shield 2', 'Heal 3', 'Sword 1', 'Heal 2', 'Heal 2'],
  'Kaho Byuabu':       ['Seduce', 'Hammer 2', 'Sword 3', 'Sword 1', 'Sword 2', 'Shield 2'],
  'Mano Shishi':       ['Seduce', 'Bow 2', 'Steal 3', 'Rally 1', 'Bow 2', 'Bow 1'],
  'District Bouncer':  ['Seduce', 'Hammer 1', 'Sword 2', 'Shield 1', 'Sword 1', 'Sword 1'],
  'District Hostess':  ['Seduce', 'Heal 1', 'Sword 1', 'Rally 1', 'Sword 1', 'Shield 1'],
  'District Teller':   ['Seduce', 'Wave 1', 'Fire 2', 'Rally 1', 'Fire 1', 'Fire 1'],
  // The Stentor (blue/black neon dice): Act 1's mid boss duo. Sides are the user's (2026-12-04); Crush's 2 is Claude's placeholder.
  // Suit = the button: next 2 turns they roll Stentor L2's die (and look like it), then the suit comes off.
  'Geopolitical':      ['Suit', 'Bash 2', 'Sword 4', 'Stun 1', 'Sword 4', 'Crush 2'],
  'Stratosphere':      ['Suit', 'Poison 3', 'Katana 4', 'Poison 1', 'Katana 4', 'Poison 2'],
  'Stentor L2':        ['Quake 1', 'Gas 1', 'Gas 1', 'Gas 1', 'Smash 1', 'Smash 1'],
  // Team Zaza (light green and white dice, art/dice/zaza, drawn by tools/zaza/make_faces.py). Ultimates per the user;
  // the other sides and every number except Venom 5 and Cleave 2 are Claude's placeholders. "Heavy" after a side makes it Heavy.
  // Route v2 placeholders (Claude's, until the user designs them)
  // v139 (user): [Ult, Left, Middle, Right, Top, Bottom]
  'Rogart':            ['Crush 3', 'Sword 2', 'Sword 2', 'Blank', 'Regrow 2', 'Blank'],
  'Riegar':            ['Poison 2', 'Bow 2', 'Curse 1', 'Heal 1', 'Curse 1', 'Heal 1'],
  'Transmogar':        ['Drain 3', 'Mend 2', 'Drain 1', 'Blank', 'Bless 2', 'Hex 1'],
  'Ricardo Eduardo':   ['Blast 2', 'Jinx 2', 'Sword 1', 'Blank', 'Jinx 2', 'Sword 1'], // v140 (user): U 3x3 fire 2, L/T targeted curse 2, M/B melee 1, R empty
  'Criminal (Assassin)': ['Poison 2', 'Shield 2', 'Poison 2', 'Blank', 'Heal 2', 'Shield 2'],
  // v144 (user): the final boss. [Ult, Left, Middle, Right, Top, Bottom]
  'Infinite':          ['Suit', 'Slash 2 Stun', 'Cleanse', 'Sword 2', 'Slash 2 Curse', 'Sword 2'],
  'Catastrophe':       ['Suit', 'Purify 2', 'Rally 2', 'Fire 1', 'Rally 2', 'Fire 1'],
  'Penumbra':          ['Suit', 'Venom 1', 'Daze', 'Blank', 'Venom 1', 'Curse 1'],
  'Vod Blod':          ['Cleave 2', 'Sword 3', 'Sword 4', 'Blank', 'Sword 3', 'Shield 2'],
  'Vestia':            ['Poison 5 Heavy', 'Bolt 2', 'Bolt 3', 'Blank', 'Bolt 3', 'Bolt 2'],
  'Bianca':            ['Regenerate 3', 'Fire 2', 'Regenerate 3', 'Rally 1', 'Heal 3', 'Shield 2'],
};
const ZAZA = new Set(['Vod Blod', 'Vestia', 'Bianca']);
const FOE_ULT_FIRST = new Set(['Rogart', 'Riegar', 'Transmogar', 'Ricardo Eduardo', 'Infinite', 'Catastrophe', 'Penumbra']);
// v139 (user) passives: the orcs heal 1 at the start of every turn; Transmogar shrugs off curses.
const FOE_PASSIVE = { Rogart: 'orcHeal', Riegar: 'orcHeal', Transmogar: 'noCurse', Infinite: 'thornGrow' }; // v144: Infinite gains Thorns 1 every turn
const ZAZA_ULT = { 'Vod Blod': 'Cleave', 'Vestia': 'Poison', 'Bianca': 'Regenerate' };
const ZAZA_FACE = { Sword: 'sword', Bolt: 'bolt', Cleave: 'cleave', Poison: 'venom', Regenerate: 'regenerate', Heal: 'heal', Shield: 'shield', Rally: 'rally', Fire: 'fire' };
const STENTOR = new Set(['Geopolitical', 'Stratosphere', 'Stentor L2', 'Infinite', 'Catastrophe', 'Penumbra']);
const STENTOR_SUIT = { name: 'Stentor L2', turns: 2, portrait: 'art/monsters/stentor_l2.jpg' };
// Aelita's District Workers. The three kinds of normal worker each have 4 faces, and each face has its own name.
// [Kind, portrait key (art/monsters/district_<key>.jpg and art/dice/pink/seduce_<key>.png), Name]
const DISTRICT_ROWS = [
  ['District Bouncer', 'worker_01', 'Saura Kume'],  ['District Bouncer', 'worker_02', 'Kira Hopsu'],
  ['District Bouncer', 'worker_04', 'Beni Tsuno'],  ['District Bouncer', 'worker_10', 'Rin Nekoma'],
  ['District Hostess', 'worker_03', 'Shina Mai'],   ['District Hostess', 'worker_06', 'Hana Shiro'],
  ['District Hostess', 'worker_08', 'Momo Pinku'],  ['District Hostess', 'worker_12', 'Yuki Kuro'],
  ['District Teller',  'worker_05', 'Reiko Lenz'],  ['District Teller',  'worker_07', 'Yuri Vela'],
  ['District Teller',  'worker_09', 'Tsubaki Hatto'], ['District Teller', 'worker_11', 'Midori Elva'],
  ['Aelita Braum', 'aelita', 'Aelita Braum'], ['Owa Betsy', 'owa', 'Owa Betsy'], ['Kaho Byuabu', 'kaho', 'Kaho Byuabu'], ['Mano Shishi', 'mano', 'Mano Shishi'],
];
const DISTRICT = DISTRICT_ROWS.map(([kind, key, name]) => ({ kind, key, name, img: `art/monsters/district_${key}.jpg`, seduce: `art/dice/pink/seduce_${key}.png` }));
const DISTRICT_SPECIALS = ['Owa Betsy', 'Kaho Byuabu', 'Mano Shishi'];
const DISTRICT_CARDS = { 'Aelita Braum': 'art/cards/aelita.jpg', 'Owa Betsy': 'art/cards/owa.jpg', 'Kaho Byuabu': 'art/cards/kaho.jpg', 'Mano Shishi': 'art/cards/mano.jpg' };
const PINK_DICE = new Set(Object.keys(MONSTER_DICE).filter(n => DISTRICT.some(d => d.kind === n)));
// Meeting the same kind again: they've heard about you. Each kind can be met at most 3 times per run.
//   Rank I: as above.  Rank II: HP x1.3, every number +1, Blank becomes Sword 1.
//   Rank III (veteran): HP x1.6, every number +1, Blank becomes Sword 2.
const MONSTER_RANKS = { 1: { hp: 1, plus: 0, blank: null }, 2: { hp: 1.3, plus: 1, blank: 'Sword 1' }, 3: { hp: 1.6, plus: 1, blank: 'Sword 2' } };
// Keywords (user, v103): reach M = Melee (only the first unit in a column) or R = Ranged (anyone, but the user needs an
// ally standing in front of them, same column). H = Heavy (must hit the most HP it can reach), else L = Light (free pick).
// area = a block of squares: a Melee area must start on a square nobody stands in front of; a Ranged one goes anywhere.
const FOE_ACTIONS = {
  Sword:    { attack: true,  verb: 'Slashes', reach: 'M' },
  Hammer:   { attack: true,  verb: 'Smashes', reach: 'M', heavy: true },  // the hammer means Heavy, everywhere
  Bow:      { attack: true,  verb: 'Shoots',  reach: 'R', ranged: true },
  Fire:     { attack: true,  verb: 'Burns',   reach: 'R', ranged: true, element: 'Fire' },
  Wave:     { attack: true,  verb: 'Floods',  reach: 'R', row: true, element: 'Water' }, // v139: water applies Dampen
  Backstab: { attack: true,  verb: 'Backstabs', reach: 'R', any: true }, // Targeted light: goes for the weakest hero (v140: the knife)
  Stun:     { attack: true,  verb: 'Stuns', reach: 'M', stun: true },     // that hero doesn't roll next turn
  Hit:      { attack: true,  verb: 'Hits', reach: 'M' },                  // old plain-number monsters
  Heal:     { attack: false, verb: 'Heals' },
  Shield:   { attack: false, verb: 'Shields' },
  Rally:    { attack: false, verb: 'Rallies' },
  Steal:    { attack: true,  verb: 'Steals', reach: 'M', steal: true },   // v139 (user): takes the side it hit for the rest of the fight
  Seduce:   { attack: false, verb: 'Seduces', aims: true, reach: 'R' },
  Hide:     { attack: false, verb: 'Hides' },                             // Luke: can't be targeted while it shows
  Silence:  { attack: false, verb: 'Silences', aims: true },              // Luke's ult: a hero's die is dead for N turns   // that hero fights for them next turn, then comes back
  Summon:   { attack: false, verb: 'Calls' },                             // a District Worker joins: 50% a special one
  Katana:   { attack: true,  verb: 'Slices', reach: 'R', any: true },     // reaches anyone, backline included
  Bash:     { attack: true,  verb: 'Bashes',  reach: 'M', area: [1, 2] }, // the fist on a 1x2 strip
  Crush:    { attack: true,  verb: 'Crushes', reach: 'M', area: [2, 2] }, // a 2x2 block of your board
  Smash:    { attack: true,  verb: 'Smashes', reach: 'M', area: [2, 2] }, // same 2x2 fist (Stentor L2)
  Quake:    { attack: true,  verb: 'Shakes', all: true },                 // your whole 3x3 board
  Poison:   { attack: false, verb: 'Poisons', aims: true, reach: 'R' },   // a square turns to gas, whoever is there is poisoned
  Gas:      { attack: false, verb: 'Gasses' },                            // every square and every hero
  Suit:     { attack: false, verb: 'Suits up' },                          // the Stentor button
  Bolt:     { attack: true,  verb: 'Bolts',   reach: 'R', ranged: true, heavy: true }, // Vestia's crossbow: Heavy Ranged
  Cleave:   { attack: true,  verb: 'Cleaves', reach: 'M', area: [2, 2] }, // Vod Blod's sweep: a 2x2 block
  Regenerate: { attack: false, verb: 'Regenerates' },                     // Bianca: Regen N on her whole team
  // v139 (user): curses, lifesteal and the self sides (a circle on the face = self only)
  Jinx:     { attack: true,  verb: 'Curses',  reach: 'R', any: true, curse: true },     // v140 targeted curse (Ricardo Eduardo)
  Blast:    { attack: true,  verb: 'Blasts',  reach: 'R', ranged: true, area: [3, 3], element: 'Fire' }, // v140 Ricardo's ult: a 3x3 fire explosion
  Curse:    { attack: true,  verb: 'Curses',  reach: 'R', ranged: true, curse: true },   // damage + Weaken equal to it
  Hex:      { attack: true,  verb: 'Hexes',   reach: 'M', curse: true },                 // melee curse
  Drain:    { attack: true,  verb: 'Drains',  reach: 'R', any: true, lifesteal: true },  // targeted: anyone, heals the user
  Mend:     { attack: false, verb: 'Mends', self: true },                                // self heal + cleanse
  Bless:    { attack: false, verb: 'Blesses', self: true },                              // self Strengthen
  Regrow:   { attack: false, verb: 'Regrows', self: true },                              // self Regen
  // v144 (user): the final boss
  Slash:    { attack: true,  verb: 'Slashes', reach: 'M', col: true },                  // a 1x3 slash down a whole column of your board
  Cleanse:  { attack: false, verb: 'Cleanses', self: true },                           // self: every status off, and its square
  Purify:   { attack: false, verb: 'Purifies' },                                      // heal an ally N and cleanse them
  Venom:    { attack: true,  verb: 'Poisons', reach: 'R', ranged: true, tox: true },     // ranged: N damage and Poison N on the target
  Daze:     { attack: true,  verb: 'Dazes',   reach: 'R', ranged: true, stun: true },    // ranged stun, no damage
  Sweep:    { attack: true,  verb: 'Sweeps',  reach: 'M', row: true },                  // v144 arena Lancerion: a melee 3x1 row
  Flame:    { attack: true,  verb: 'Burns',   reach: 'M', element: 'Fire' },             // melee fire (Mercurius)
  Bloodsuck:{ attack: false, verb: 'Drinks' },                                          // steals N from every bleeding hero
  Blank:    { attack: false, verb: 'Does nothing' },
};
function parseFoeSide(str) {
  const m = String(str).trim().match(/^(\w+)(?:\s+(\d+))?((?:\s+(?:Heavy|Stun|Curse|Bleed))*)$/);
  const action = m && FOE_ACTIONS[m[1]] ? m[1] : 'Blank';
  const sd = { action, value: m && m[2] ? Number(m[2]) : 0 };
  if (m && /Heavy/.test(m[3])) sd.heavy = true; // e.g. Vestia's 'Poison 5 Heavy'
  if (m && /Stun/.test(m[3])) sd.stun = true;   // v144: Infinite's 'Slash 2 Stun'
  if (m && /Curse/.test(m[3])) sd.curse = true;
  if (m && /Bleed/.test(m[3])) sd.bleed = true;  // v144 Slice: the hit leaves Bleeding
  return sd;
}
const HERO_FOE_FACES = {}; // Test Mode: a hero on the enemy side keeps their own face art, side by side
function foeSides(name, rank = 1, look = null) {
  const base = MONSTER_DICE[name]; if (!base) return null;
  const own = HERO_FOE_FACES[name];
  if (own) return base.map((str, i) => ({ ...parseFoeSide(str), face: own[i] }));
  const pink = PINK_DICE.has(name);
  const r = pink ? MONSTER_RANKS[1] : MONSTER_RANKS[rank] || MONSTER_RANKS[1];
  look = look || (pink ? DISTRICT.find(d => d.kind === name) : null);
  return base.map(str => {
    const sd = parseFoeSide(str === 'Blank' && r.blank ? r.blank : str);
    if (sd.value) sd.value += r.plus;
    if (pink) sd.pink = true;
    if (STENTOR.has(name)) sd.neon = true;
    if (ZAZA.has(name)) { sd.zaza = true; if (ZAZA_ULT[name] === sd.action && (sd.action !== 'Poison' || sd.heavy)) sd.ult = true; }
    if (FOE_ULT_FIRST.has(name) && base.indexOf(str) === 0) sd.ult = true; // v139: the user's units put the ult first
    if (sd.action === 'Seduce' && look) sd.face = look.seduce; // Seduce shows that unit's own face
    sd.fstyle = foeStyle(name);
    return sd;
  });
}
// Standard face colours per enemy (faces.js FACE_STYLES): small enemies get the thin black rim, strong ones the thick coloured rim.
function foeStyle(name) {
  if (STENTOR.has(name)) return 'neon';
  if (ZAZA.has(name)) return 'zaza';
  if (name === 'Luke Simitar') return 'luke';
  if (name === 'Rogart' || name === 'Riegar') return 'orc';           // v139 (user): green and grey, special pawn rim
  if (name === 'Transmogar') return 'vamp';                           // black and grey
  if (name === 'Ricardo Eduardo') return 'ricardo';                  // v140 (user): blue and gold
  if (PINK_DICE.has(name)) return name === 'Aelita Braum' || DISTRICT_SPECIALS.includes(name) ? 'pinkboss' : 'pink';
  const row = typeof MONSTER_ROWS !== 'undefined' && MONSTER_ROWS.find(r => r[0] === name);
  return row && row[1] !== 'Grunt' ? 'luke' : 'foe';
}
const NEON_FACE = { Sword: 'sword', Katana: 'bow', Stun: 'stun', Wave: 'wave', Bash: 'bash', Crush: 'crush', Smash: 'smash', Quake: 'quake', Poison: 'poison', Gas: 'gas' };
function foeFaceArt(sd) {
  if (sd && sd.face) return sd.face; // Seduce (the unit's own portrait) and Test Mode heroes keep their own face
  if (typeof stdFaceKey === 'function') return stdFaceKey(sd || { action: 'Blank', value: 0 }, sd && sd.fstyle || (sd && sd.zaza ? 'zaza' : sd && sd.neon ? 'neon' : sd && sd.pink ? 'pink' : 'foe'), true);
  if (sd && sd.zaza) { const f = ZAZA_FACE[sd.action]; return f ? `art/dice/zaza/${f}_${Math.max(1, Math.min(6, sd.value))}.png` : 'art/dice/zaza/blank.png'; }
  if (sd && sd.neon) {
    if (sd.action === 'Suit') return 'art/dice/stentor/suit.png';
    const f = NEON_FACE[sd.action];
    return f ? `art/dice/stentor/${f}_${Math.max(1, Math.min(5, sd.value))}.png` : 'art/dice/stentor/blank.png';
  }
  if (sd && sd.pink && sd.action !== 'Blank') {
    if (sd.action === 'Steal') return 'art/dice/pink/steal.png';
    if (sd.action === 'Summon') return 'art/dice/pink/summon.png';
    return `art/dice/pink/${sd.action.toLowerCase()}_${Math.max(1, Math.min(5, sd.value))}.png`;
  }
  if (!sd || sd.action === 'Blank') return 'art/dice/foe/blank.png';
  if (sd.action === 'Steal') return 'art/dice/foe/steal.png';
  if (sd.action === 'Hide') return 'art/dice/foe/hide.png';
  if (sd.action === 'Silence') return 'art/dice/foe/silence.png';
  if (sd.action === 'Hit') return monsterFaceArt(sd.value);
  const face = sd.action === 'Backstab' ? 'sword' : sd.action.toLowerCase();
  return `art/dice/foe/${face}_${Math.max(1, Math.min(5, sd.value))}.png`;
}
// Small fights in an act: the crews that can show up at each fight (picked at random among those that fit).
// [Act, Fights (first-last), Crew name, Members]
const SQUAD_ROWS = [
  [1, [1, 1], 'Muggers',        ['Criminal (Knight)', 'Thief']],          // user v115: the first fight is 2 criminals
  [1, [1, 1], 'Street thugs',   ['Criminal (Knight)', 'Criminal (Ranger)']],
  [1, [2, 2], 'Ambush',         ['Criminal (Knight)', 'Criminal (Ranger)']],
  [1, [2, 2], 'Pickpockets',    ['Thief', 'Thief']],
  [1, [2, 2], 'Shakedown',      ['Corrupted Guard', 'Thief']],
  [1, [2, 3], 'Hedge mage',     ['Criminal (Knight)', 'Criminal (Caster)']],
  [1, [3, 3], 'Back alley',     ['Thief', 'Criminal (Knight)', 'Criminal (Ranger)']],
  [1, [3, 4], 'Crooked patrol', ['Corrupted Guard', 'Criminal (Knight)', 'Criminal (Caster)']],
  [1, [3, 4], 'Snipers',        ['Thief', 'Criminal (Ranger)', 'Criminal (Ranger)']],
  [1, [4, 5], 'The crew',       ['Corrupted Guard', 'Criminal (Knight)', 'Criminal (Ranger)', 'Criminal (Caster)']],
  [1, [4, 5], 'Gang',           ['Thief', 'Thief', 'Criminal (Ranger)', 'Criminal (Caster)']],
  [1, [2, 5], 'Luke\'s gang',    ['Luke Simitar', 'Thug', 'Thug']], // only in the run's one Luke fight (state.luke). Thug = any LadTown criminal grunt
  [1, [5, 5], 'Iron wall',      ['Corrupted Guard', 'Corrupted Guard', 'Criminal (Caster)', 'Criminal (Ranger)']],
];
const SQUADS = SQUAD_ROWS.map(([act, [from, to], name, members]) => ({ act, from, to, name, members }));

// ===== Run tab =====
// Acts: [Act, Area, Subtitle, Background, Music, Mid boss group, Final boss group]
// Every act follows ACT_ROUTE. Small fights are random (ENCOUNTERS); boss fights are fixed groups.
const ACT_ROWS = [
  [1, 'LadTown', 'The Battle for Tops', 'town', null, 'Act 1 mid boss', 'Act 1 boss'],
];
// The route of every act, left to right. The first five steps (3 fights, 1 event, 1 shop) are shuffled each run,
// except that it always opens with a fight. Then the mid boss, 2 fights, and the act's final boss.
// (Optional extra fight vs another area's mid boss: comes when there is a second area.)
const ACT_ROUTE = { before: ['Fight', 'Fight', 'Fight', 'Event', 'Shop'], after: ['Mid boss', 'Fight', 'Fight', 'Boss'] };
// Random small fights per act: [Act, Fight (1 = first of the act), Enemies min, Enemies max, Elite chance, Group chance]
// Elites = the act's Elite monsters with no group. Group chance = a whole non-boss group fight (none right now: Aelita Braum has her own fixed slot, AELITA in game.js).
const ENCOUNTER_ROWS = [
  [1, 1, 1, 1, 0,    0],
  [1, 2, 2, 2, 0.25, 0],
  [1, 3, 2, 2, 0.35, 0.15],
  [1, 4, 2, 3, 0.4,  0.3],   // after the mid boss
  [1, 5, 2, 3, 0.5,  0.35],
];
// Gold: what fights pay. Prices in the shop come from ITEM rarity.
const GOLD = { start: 0, firstFight: 5, fight: [8, 14], elite: 5, midBoss: 40, boss: 60 };
// After which fight of the act you choose a new hero (1 of 3).
const EVENT_ROWS = [
  [1, 1, 'Choose a hero (1 of 3)'],
];

// ===== Events tab =====
// Event cards: an image window, text, and choices. One is drawn at random at each Event step (no repeats in a run).
// [Act, Id, Who, Title, Text, Choice A, Choice B]
const EVENT_CARDS = [
  [1, 'sena',    'Blue Skirt Sena',   'Illegal business',  'Blue Skirt Sena pulls you aside: the Snoopo Brothers are running something illegal. She can take you there, but Team Zaza guards it.', 'Go fight Team Zaza', 'Stay out of it'],
  [1, 'snoopo',  'The Snoopo Brothers','A ride across town','The Snoopo Brothers pull up in their cart. "Hop in, we know a shortcut." It would take you right past the mid boss.', 'Take the ride (skip the mid boss)', 'Walk'],
  [1, 'euler',   'Euler Lolar',       'A gift',            'Euler Lolar opens a battered chest. "Take one. You\'ll need it more than me."', 'Pick 1 of 3 items', null],
  [1, 'wuscas',  'Wuscas Muscas',     'An offer',          'Wuscas Muscas eyes your party. "That one. I\'ll pay 50 gold, no questions."', 'Sell a hero (+50 gold)', 'No deal'],
  [1, 'horse',   'Divination Horse',  'The future',        'A horse stares into your soul and neighs a prophecy. Somehow you understand. You get a Roll Picker.', 'Take the Roll Picker', null],
  [1, 'lucia',   'Lucia Nancia',      'Useful information','Lucia Nancia tells you a lot of things. None of it is useful. She insists you take something.', 'Pick 1 of 3 junk items', null],
  // Pool events: not drawn at Event stops. 'fight1' = what can happen when Euler sends you out after the act's first fight
  // (a detour: the route doesn't move). Event 1 is the user's (2026-12-04); its text is Claude's placeholder.
  [1, 'evening', 'TV House', 'A quiet evening', 'Euler wants you to rest. LadTown is still out there, though.', 'Rest and heal everyone', 'Go out (event)', null, 'afterMid'],
  [1, 'crossroads', 'LadTown', 'An afternoon in LadTown', 'Euler is buried in her reports. The rain eases off and the streets of LadTown are yours for a while. What now?', 'Hunt criminal bounties (fight)', 'Explore LadTown', 'Rest and heal everyone', 'fight1'],
];
// LadTown exploration: what "Explore LadTown" can lead to: N. Jacha's shop or the Snoopo Brothers' contract (js/snoopo.js).
const EXPLORE_POOL = { 1: ['jacha', 'snoopo'] };
// Bounty hunt (crossroads, user v109): harder than the act's first fight, at least 3 criminals, about 10 gold.
const BOUNTY = { min: 3, max: 4, gold: { 3: 10, 4: 20 } }; // user v115: gold by crew size
// The criminals' ambush after the mid boss (user v110: "the hardest version of them"): 5 veteran (rank III) criminals.
const AMBUSH = { count: 5, rank: 3, gold: 20 };
// The Arena (Luke's favor, user v109): one of yours vs one special enemy. Win: the purse (then Luke takes his 100).
// Lose: that hero stays dead and all your gold is gone.
const ARENA = { purse: 100, fee: 100, encounterPurse: 20 }; // encounterPurse: an Arena encounter on the route (v129, placeholder)
// Act scenes (full-screen, js/actstart.js): the act's quest-giver, and the scenes you come back to her for.
// Every act hands over 2 Ladian guards (RULES.startingPawns) in its 'start' scene. Mood = which portrait shows.
// A beat is one line. [pause] in a line = a short stop while typing. show = what lands on the table with that line
// ('guards' + the gold, or 'heroes' to pick from). wait = what the line waits for: 'button' (leaves the scene),
// 'pick' (pick a hero, then its button), 'place' (the newcomer is put down on the Team screen). No wait = moves on.
// secret = blurred words at the end of the line, unlocked later (see below). then = where the last button goes:
// 'fight' (the act's first stop) or 'explore' (a random next stop). leave = her last line after the button.
// Act 1, Euler Lolar: lines are the user's (2026-12-04).
// The blurred "...my new team for ?????" is a secret for later: at the end of a run the game reveals which characters
// belong in canon; this one unlocks by playing Arc 1 with all Season 3 heroes. Not built yet (after Arc 1 is done).
const ACT_SCENES = {
  1: {
    who: 'Euler Lolar',
    pics: { calm: 'art/cards/euler_calm.jpg', thinking: 'art/cards/euler_thinking.jpg', stern: 'art/cards/euler_stern.jpg', smile: 'art/cards/euler_smile.jpg', sad: 'art/cards/euler_sad.jpg' },
    scenes: {
      start: {
        kicker: 'Event · Act start', title: 'The Green Beacon', gold: 20, then: 'fight',
        beats: [
          { mood: 'calm',  text: 'Welcome! I am Euler Lolar.', hold: 1300 },
          { mood: 'calm',  text: 'Daughter of Laedo Lolar.[pause] You\'ve been chosen for the New Team ', secret: 'Vulcan', hold: 2000 }, // v131: shorter (user)
          { mood: 'stern', text: 'Firstly, destroy these criminals nearby to test the waters.[pause] Take 2 of my men, and here is your first payment.', show: 'guards', wait: 'button', button: 'Take and go' },
        ],
        leave: { mood: 'sad', text: 'Why, father...' },
      },
      afterFight1: {
        kicker: 'Euler Hub', title: 'Choosing Day', then: 'step', // route v2: Go out = the next random encounter
        beats: [
          { mood: 'smile',    text: 'Hello again, hero! I am choosing a new teammate for you! Exciting, isn\'t it?[pause] I narrowed our options down to 3. Take a look.', show: 'heroes', wait: 'pick', button: 'This one looks good' },
          { mood: 'smile',    text: 'I was thinking of that one too! Very well, it shall be done.', wait: 'place' },
          { mood: 'thinking', text: 'I have lots of reports to read, so you go out and explore a bit.', show: 'reports', wait: 'button', button: 'Go out' },
        ],
      },
      // Back from the LadTown afternoon, whatever you did there (user, v109; the lines are the user's, spelling fixed).
      afterTown: {
        kicker: 'Event · Back at the office', title: 'A Small Reward', then: 'luke',
        beats: [
          { mood: 'smile',    text: 'Welcome back!', hold: 1200 },
          { mood: 'calm',     text: 'Your missions will become ever harder, so here, pick one item.', show: 'items', wait: 'pickItem', button: 'I\'ll take this one' },
          { mood: 'smile',    text: 'Of course you were gonna choose that one!', wait: 'equip' },
          { mood: 'thinking', text: 'Ok, so I have a report here from the SGE...', show: 'reports', hold: 1800 },
          { mood: 'stern',    text: 'I heard there is a girl called TOPS with information in the red lights district.[pause] She came out of a comet, they say! Meet Luke Simitar there, he will help you.', wait: 'button', button: 'Go find Luke Simitar' },
        ],
      },
      // ---- v110: the rest of the Act 1 story route (user's order; lines in "quotes" in the comments are the user's) ----
      afterLuke: { // she keeps you calm while an SGE girl takes the case, then a forced event
        kicker: 'Event · TV House', title: 'Keep Calm', then: 'event',
        beats: [
          { mood: 'calm',     text: 'Welcome back. So Luke points to the Typhon...', hold: 1500 },
          { mood: 'thinking', text: 'Keep calm for now. I am putting one of the SGE girls on the case before we move in.', show: 'reports', hold: 2000 },
          { mood: 'smile',    text: 'In the meantime, LadTown never sleeps. Something will come up, I am sure of it.', wait: 'button', button: 'Head out' },
        ],
      },
      // ---- route v2 (user, Dec 6): the Euler Hub sends you to the mid boss, then to the Typhoon ----
      toMid: {
        kicker: 'Euler Hub', title: 'TOPS', then: 'geo',
        beats: [
          { mood: 'stern', text: 'I found her. TOPS![pause] Go get me this girl, she is very important!', wait: 'button', button: 'Go out' }, // v139 (user)
        ],
      },
      toTyphon: { // "Euler tells you Tops is in the Typhoon... a ladies establishment" (user), then heal / super rare item / super rare pawn
        kicker: 'Euler Hub', title: 'The Typhoon', then: 'typhoonDo', offers: 'typhoon', // v131: the 3 choices sit on the table like the heroes/items
        beats: [
          { mood: 'calm',     text: 'Welcome back! My SGE girl reported in.', hold: 1300 },
          { mood: 'thinking', text: 'TOPS is in the Typhoon...[pause] a ladies establishment.', hold: 1700 },
          { mood: 'stern',    text: 'Before you go in, take what you need.', show: 'items', wait: 'pickItem', button: 'This one' },
          { mood: 'smile',    text: 'Good. Now go get her.', wait: 'button', button: 'Go to the Typhoon' },
        ],
      },
      actEnd: { // "Euler congratulates you (Act 1 end)" (user)
        kicker: 'Euler Hub', title: 'Act 1 Complete', then: 'actOver',
        beats: [
          { mood: 'smile', text: 'You did it! Father would be proud of this team.', hold: 1700 },
          { mood: 'smile', text: 'Rest now, hero. LadTown is safe tonight.', wait: 'button', button: 'The end of Act 1' },
        ],
      },
      aelita: { // "Aelita appears and denies us seeing Tops. She summons her girls" (user)
        who: 'Aelita Braum', kicker: 'The Typhon', title: 'No Entry', then: 'typhonFight',
        pics: { calm: 'art/cards/aelita.jpg', call: 'art/cards/aelita_call.jpg' },
        beats: [
          { mood: 'calm', text: 'Well, well. Euler\'s errand boys, in my Typhon.', hold: 1500 },
          { mood: 'calm', text: 'TOPS? No. Nobody sees TOPS. Not tonight, not ever.', hold: 1700 },
          { mood: 'call', text: 'Girls! Show our guests the door.', wait: 'button', button: 'Fight' },
        ],
      },
      geo: { // the mid boss walks in: "You want Tops too huh?" / Stratosphere: "Calm down" / he shouts "GEOPOLITICALLL" (user)
        who: 'Geopolitical', kicker: 'The Typhon', title: 'Stentor', then: 'mid',
        pics: { geo: 'art/monsters/full/geopolitical.jpg', strato: 'art/monsters/full/stratosphere.jpg' },
        beats: [
          { mood: 'geo',    who: 'Geopolitical', text: 'You want Tops too, huh?', hold: 1500 },
          { mood: 'strato', who: 'Stratosphere', text: 'Calm down.', hold: 1200 },
          { mood: 'geo',    who: 'Geopolitical', text: 'GEOPOLITICALLL!', shout: true, wait: 'button', button: 'Fight' },
        ],
      },
      afterMid: { // she tells you to rest, but you can pick an event instead
        kicker: 'Event · TV House', title: 'Breathe', then: 'restOrEvent',
        beats: [
          { mood: 'smile',    text: 'Welcome back! The Stentor... you actually beat them.', hold: 1500 },
          { mood: 'calm',     text: 'You look terrible. Rest tonight, that is an order.[pause] Well... a suggestion.', wait: 'button', button: 'Decide' },
        ],
      },
      final: { // she praises you, then Infinite appears: the final boss
        kicker: 'Euler Hub', title: 'Infinite', then: 'boss',
        beats: [
          { mood: 'sad',      text: 'Wait. Who let you in?', hold: 1300 },
          { mood: 'stern', who: 'Infinite', dark: true, text: 'Nobody lets me in anywhere, little Lolar.', wait: 'button', button: 'Fight Infinite' },
        ],
      },
    },
  },
};

// ===== Items tab =====
// [Item, Kind, Rarity, Effect, Value, Starts with, Notes]
//   Rarity: Garbage / Decent / Good / Legendary (border colour on every item; also sets the shop price).
//   Equip: "Starts with" = the hero who holds it.   Consumable: "Starts with" = how many in the bag.
//   Effects: Heal N, Boost N (+N to one rolled die), Reroll N, Pick (Roll Picker), Nothing.
const ITEM_ROWS = [
  ['Twin Fang',       'Equip',      'Good',      'Advantage', null, null, 'Throw 2 dice, keep the better side'],
  ['Stale Bread',     'Consumable', 'Garbage',   'Heal',      1,    0, 'Heal 1. It was bread once.'],
  ['Weak Tea',        'Consumable', 'Garbage',   'Heal',      2,    0, 'Heal 2. Mostly water.'],
  ['Pocket Lint',     'Consumable', 'Garbage',   'Nothing',   null, 0, 'Does nothing. Truly useless.'],
  ['Healing Salve',   'Consumable', 'Decent',    'Heal',      3,    0, 'Heal 3 to a hero.'],
  ['Steel Die',       'Consumable', 'Decent',    'Boost',     1,    0, '+1 to one rolled die.'],
  ['Tactical Plan',   'Consumable', 'Decent',    'Reroll',    1,    0, 'Reroll 1 extra time this turn.'],
  ['Health Potion',   'Consumable', 'Good',      'Heal',      5,    3, null],
  ['Iron Die',        'Consumable', 'Good',      'Boost',     2,    0, '+2 to one rolled die.'],
  ['Roll Picker',     'Consumable', 'Good',      'Pick',      null, 0, 'Once: choose the side one hero\'s die lands on (their next roll, or their current die).'],
  ['Phoenix Feather', 'Consumable', 'Legendary', 'Heal',      99,   0, 'Heal one hero to full.'],
  // Equipment (user v110: most items are gear: 2 slots per hero, they change dice, HP and attacks). Numbers are placeholders.
  ['Leather Cap',     'Equip',      'Garbage',   'HP',        1,    null, '+1 max HP.'],
  ['Iron Helm',       'Equip',      'Decent',    'HP',        2,    null, '+2 max HP.'],
  ['Buckler',         'Equip',      'Decent',    'Shield',    1,    null, 'Starts every fight with Shield 1.'],
  ['Whetstone',       'Equip',      'Decent',    'Attack',    1,    null, 'Attack sides deal +1.'],
  ['Throwing Knives', 'Equip',      'Good',      'Ranged',    null, null, 'Melee attacks become Ranged (they need an ally in front).'],
  ['Tower Shield',    'Equip',      'Good',      'Shield',    3,    null, 'Starts every fight with Shield 3.'],
  ['Lucky Ring',      'Equip',      'Good',      'Bonus',     1,    null, '+1 to every rolled side that isn\'t Blank.'],
  ['Troll Heart',     'Equip',      'Good',      'HP',        4,    null, '+4 max HP.'],
  ['Headsman Axe',    'Equip',      'Legendary', 'Heavy',     2,    null, 'Attack sides deal +2 but become Heavy (they must hit the most HP).'],
  ['Comet Shard',     'Equip',      'Legendary', 'Explode',   null, null, 'The Ult side throws again and adds its number.'],
  // Gear that aims at a side position (dice standard, v112): Face + = "Position +N", Face copy = "From>To", Face set = "Position=Side".
  // The changed side keeps the hero's own die colours. Names and numbers are Claude's placeholders.
  ['Honed Edge',      'Equip',      'Decent',    'Face +',    'Middle +1', null, 'Your Middle side gets +1.'],
  ['Mirror Charm',    'Equip',      'Good',      'Face copy', 'Top>Middle,Top>Bottom', null, 'Your Middle and Bottom sides become copies of your Top side.'], // v141 (user tweak: Middle and Bottom)
  ['Spare Plate',     'Equip',      'Decent',    'Face set',  'Right=Shield 2', null, 'Your Right side becomes Shield 2.'],
  // v141 (user green-list, Dec 9). L1 = Garbage/Decent, L2 = Good, L3 = Legendary. L3 drops only after the mid boss.
  ['Leather Vest',       'Equip', 'Decent',    'HP',             2,    null, '+2 max HP.'],
  ['Lucky Coin',         'Equip', 'Decent',    'Face set',       'Right=Sword 1', null, 'Your Right (worst) side becomes Damage 1.'],
  ['Field Bandage',      'Equip', 'Decent',    'Blank to',       'Heal 1', null, 'Every Blank side becomes Heal 1.'],
  ['Flint Knuckles',     'Equip', 'Decent',    'Melee fire',     null, null, 'Melee attack sides gain Fire: 1 Burn per hit.'],
  ["Runner's Boots",     'Equip', 'Decent',    'Move 2',         null, null, 'Moves up to 2 squares instead of 1.'],
  ['Spiked Pauldron',    'Equip', 'Decent',    'Thorns',         1,    null, 'Thorns 1: melee attackers take 1 back.'],
  ['Vampire Fang',       'Equip', 'Good',      'Melee lifesteal', null, null, 'Melee attacks have Lifesteal (user tweak: melee only).'],
  ['Sniper Scope',       'Equip', 'Good',      'Targeted',       null, null, 'Melee attack sides become Targeted (the knife): hit anyone, any row.'],
  ["Headsman's Ledger",  'Equip', 'Good',      'Execute',        null, null, 'A hit that leaves a foe at 2 HP or less kills it.'],
  ["Alchemist's Belt",   'Equip', 'Good',      'Alchemist',      null, null, 'Burn and Poison you apply get +1 stack.'],
  ['Stone Skin',         'Equip', 'Good',      'Stone skin',     null, null, 'At the start of every turn, gain Shield 1 (user tweak).'],
  ['First Strike Hourglass', 'Equip', 'Good',  'First strike',   null, null, 'On turn 1 of every fight, this die fires twice.'],
  ['Thorn Mail',         'Equip', 'Good',      'Thorns',         2,    null, 'Thorns 2: melee attackers take 2 back.'],
  ['Crown of Echoes',    'Equip', 'Legendary', 'Crown',          null, null, 'Every die this hero uses fires twice. Always x2.'],
  ['Dragon Heart',       'Equip', 'Legendary', 'Face copy',      'Ult>Left,Ult>Middle,Ult>Top', null, 'Left, Middle and Top all become the Ult side.'],
  ['Lolar Banner',       'Equip', 'Legendary', 'Banner',         null, null, "Aura: every ally's attacks and heals get +1."],
  ['Chaos Die',          'Equip', 'Legendary', 'Chaos',          null, null, 'Blank sides become a random Ult from anyone in your party, rerolled every turn.'],
  ["Executioner's Edge", 'Equip', 'Legendary', 'Overkill',       null, null, 'Overkill carries to the next foe, and keeps carrying until it runs out.'],
];
// v141 (user said No): kept so old saves still load, but they never drop or sell.
const NO_DROP = new Set(['twinfang']);
const RARITY = {
  Garbage:   { color: '#8b8b86', price: 5 },
  Decent:    { color: '#4caf5c', price: 15 },
  Good:      { color: '#3f86e0', price: 30 },
  Legendary: { color: '#f0a020', price: 60 },
};
// Rewards after a won fight: pick 1 of 3 consumables.

// ===== Rules tab =====
const RULES = {
  rerollsPerTurn: 2,
  maxParty: 9,
  maxPerRow: 3,              // 3x3 grid: Frontline, Midline, Backline. No row can have more people than the frontline
  healBetweenFights: false, // user v110: every fight has its cost. Only Rest heals
  deadStayDead: true,
  startingHero: null,        // the player picks 1 of 3 heroes at the start of a run
  startingPawns: 2,          // Ladian guards, handed over by each act's opening scene (ACT_SCENES)
  pawnsCanReroll: false,
};

// ===== Key tab (what the words mean) =====
const ACTIONS = {
  Damage:       { target: 'monster', color: '#efe8d8', ink: '#9e2f1f' }, // front row only, unless +Ranged
  Shield:       { target: 'hero',    color: '#cfe0f2', ink: '#1f4f8a' }, // blocks damage until your next turn
  Heal:         { target: 'hero',    color: '#d3ecd5', ink: '#256b35' },
  Untargetable: { target: 'hero',    color: '#e3d6f2', ink: '#5b3a8c' }, // target can't be attacked this turn
  Recruit:      { target: null,      color: '#f2e2b8', ink: '#7a5512' }, // instant: a pawn from the pool joins
  Empower:      { target: 'hero',    color: '#f2dfa8', ink: '#8a5a12' }, // +N to an ally's unused attack die
  Confuse:      { target: 'monster', color: '#e7c8f2', ink: '#5b2a86' }, // that monster's next attack hits itself
  DivineHeal:   { target: 'hero',    color: '#d3ecd5', ink: '#1d3a6b' }, // heal N and Regen 3
  Colossus:     { target: 'monster', color: '#efe8d8', ink: '#1d3a6b' }, // attack, only the enemy with the most HP
  Retribution:  { target: null,      color: '#d8d4cc', ink: '#5a1a14' }, // instant: reflect the damage he takes for 2 turns
  Taunt:        { target: 'monster', color: '#e8c8c0', ink: '#7a1a14' }, // that monster must attack him
  Rage:         { target: null,      color: '#f4c9a8', ink: '#8a2412' }, // instant: next attack x3 and hits the whole column
  Dodge:        { target: null,      color: '#e3d6f2', ink: '#5b3a8c' }, // instant: he can't be attacked this turn
  Stun:         { target: 'monster', color: '#f2d8c8', ink: '#7a2a1a' }, // hit, and the monster loses its turn
  Boost:        { target: 'hero',    color: '#f2dfa8', ink: '#8a5a12' }, // +N to an ally's unused attack, shield or heal die
  Poison:       { target: 'monster', color: '#cfe8b0', ink: '#3a6a12' }, // that square poisons whoever stands on it, every turn
  ThickSkin:    { target: null,      color: '#cfe0c8', ink: '#2f5a22' }, // instant: shield on himself
  Silence:      { target: 'monster', color: '#d8d4e8', ink: '#2a2a5a' }, // Blizhard's Trash: that enemy loses its action this turn
  Move:         { target: 'hero',    color: '#d6e6f2', ink: '#1f3f6a' }, // shift a unit (yours or theirs) up to N squares
  Encore:       { target: 'hero',    color: '#f2e8c8', ink: '#2a3a7a' }, // an ally who already acted uses their die again
  Remedy:       { target: null,      color: '#d3ecd5', ink: '#1f4a6a' }, // instant: everyone gets Regen N
  Operate:      { target: 'hero',    color: '#e8dcf2', ink: '#4a1a5a' }, // move a side from one ally's die to another's (this fight)
  Aegis:        { target: 'hero',    color: '#e8eef8', ink: '#2a4a8a' }, // v133: blocks N whole attacks this turn (statuses still land)
  Rewrite:      { target: 'hero',    color: '#f2e8c8', ink: '#6a4a10' }, // set an ally's unused die to any of its sides
  // v141 (user, Dec 9)
  Mark:         { target: 'monster', color: '#f8e0a0', ink: '#8a5a00' }, // the next hit on it deals +N
  Doom:         { target: 'monster', color: '#d8c8e8', ink: '#3a1a5a' }, // in N turns it takes 10
  Undertow:     { target: 'monster', color: '#c8e0f2', ink: '#1a4a7a' }, // pull a back-row foe to the front + Dampen N
  Guard:        { target: null,      color: '#d8dce4', ink: '#2a3a5a' }, // instant: shield N and take the hits meant for the ally behind
  Prayer:       { target: null,      color: '#e8f2d8', ink: '#2a5a1a' }, // instant: heal N to the whole party
  Echo:         { target: null,      color: '#f2e8c8', ink: '#6a4a10' }, // becomes the last die used this turn
  Antidote:     { target: 'hero',    color: '#d8f2d0', ink: '#1a5a2a' }, // cleanse an ally and their square
  Blank:        { target: null,      color: '#8f979c', ink: '#5a6166' },
};
// Which face a side shows. Standard face names: blank, untargetable, recruit, sword_N, bow_N, shield_N, heal_N (N 1-6).
// A hero with a dieStyle (HERO_LOOKS) uses art/dice/<style>/<name>.png when it exists; everyone else
// (and any face a style lacks) uses the plain Retro Dice kit faces in art/dice/. No match = the old drawn face.
const KIT_FACE = { blank: 'blank', untargetable: 'untargetable_U', recruit: 'recruit' };
function faceName(sd) {
  if (!sd) return null;
  if (sd.face) return sd.face; // named sides (Spear, Firebolt, Tentacle Slam, Backline Access) carry their own face
  const n = sd.value, num = base => (n >= 1 && n <= 20 ? `${base}_${n}` : null); // up to 20: Edgar's passive pushes his numbers to 16
  switch (sd.action) {
    case 'Blank': return 'blank';
    case 'Untargetable': return 'untargetable';
    case 'Recruit': return 'recruit';
    case 'Rage': return 'rage';
    case 'Confuse': return 'confuse';
    case 'Retribution': return 'retribution';
    case 'DivineHeal': return 'divine_heal';
    case 'Colossus': return sd.heavy ? num('hammer') : 'colossus';
    case 'Taunt': return 'taunt';
    case 'Dodge': return 'dodge';
    case 'Poison': return 'poison';
    case 'ThickSkin': return num('thickskin');
    case 'Stun': return num('stun');
    case 'Rewrite': return 'rewrite';
    case 'Boost': return num('boost');
    case 'Empower': return num('empower');
    case 'Damage': return num((sd.tags || []).includes('ranged') ? 'bow' : 'sword');
    case 'Shield': return num('shield');
    case 'Heal': return num('heal');
  }
  return null;
}
// d10 styles whose faces are kites on a transparent square (drawn on the d10 template).
const KITE_STYLES = new Set(); // v112: every die is a d6 now (Gideon and Kalius were d10 kites)
function faceArt(sd, style) {
  if (sd && sd.foe && String(sd.face || '').startsWith('std|')) return sd.face;
  if (sd && typeof stdFaceKey === 'function') return stdFaceKey(sd, style, false); // Operation Dice standardization (v112)
  const name = faceName(sd);
  if (!name) return null;
  const has = f => typeof ART_DATA === 'undefined' || !!ART_DATA[f];
  const look = nm => { for (const st of String(style || '').split(',').filter(Boolean)) if (typeof ART_DATA !== 'undefined' && ART_DATA[`art/dice/${st}/${nm}.png`]) return `art/dice/${st}/${nm}.png`; return null; };
  const hit = look(name); if (hit) return hit; // "laedina_card,laedina": first style that has the face
  const kit = `art/dice/${KIT_FACE[name] || name}.png`; if (has(kit)) return kit;
  const m = name.match(/^(.+)_(\d+)$/); // a boosted number past the drawn faces: the biggest face of that kind (the badge shows the real number)
  if (m) for (let n = Number(m[2]) - 1; n >= 1; n--) { const f = look(`${m[1]}_${n}`) || (has(`art/dice/${m[1]}_${n}.png`) ? `art/dice/${m[1]}_${n}.png` : null); if (f) return f; }
  return kit;
}
// Monster dice: plain numbered faces (the number is the damage).
function monsterFaceArt(n) { return typeof stdFaceKey === 'function' ? stdFaceKey({ action: 'Hit', value: n }, 'foe', true) : n >= 1 && n <= 6 ? `art/dice/damage_${n}.png` : null; }
const TAGS = {
  untargetable: { label: 'Untargetable', short: 'U', desc: 'Target can\'t be attacked this turn.' },
  column:       { label: 'Column',       short: 'C', desc: 'Hits the whole column: the monster and the one lined up behind it.' },
  pull:         { label: 'Pull',         short: 'P', desc: 'Pulls a back-row monster into the front row.' },
  ranged:       { label: 'Ranged',       short: 'R', desc: 'Works from the backline and can hit monsters in the back row.' },
  curse:        { label: 'Curse',        short: 'C', desc: 'Curse: also puts Weaken on the target, one stack per damage dealt.' },
  lifesteal:    { label: 'Lifesteal',    short: 'L', desc: 'Lifesteal: the user heals 1 for every 1 of direct damage it deals.' },
  direct:       { label: 'Direct',       short: 'D', desc: 'Direct: goes straight through shields.' },
  area:         { label: 'Area',         short: 'A', desc: 'An area: hits every unit in its squares.' },
  targeted:     { label: 'Targeted',     short: 'T', desc: 'Targeted: total freedom. It can pick any unit, from any row; only Untargetable stops it.' },
  all:          { label: 'All',          short: 'A', desc: 'A 3x3 area: hits every enemy.' },
};
// ===== Elements (Key tab) =====
// An attack can carry one element, written as a tag: "Damage 4 +Fire". A Shield with an element
// ("Shield 2 +Fire") also blocks ALL damage of that element until your next turn.
const ELEMENTS = {
  Fire:     'Burns. Each Fire hit adds 1 Burn; a burning target takes its Burn as damage every turn, and it stacks.',
  Air:      'Wind and lightning: fast strikes that push and knock things around.',
  Electric: 'Thunder: an Electric hit puts Thunder on the target and its 4 neighbours (no stacking, it stays all fight). Thunder + Water (Dampen), in either order = Stunned next turn, then immune to Thunder for the rest of the fight.',
  Water:    'Waves and ice: soaks, slows and washes effects away.',
  Poison:   'Lingers and weakens, eating at the target over time.',
  Heavenly: 'Holy light: strong against evil, and it can protect and restore.',
  Evil:     'Dark, cursed power: drains, frightens and corrupts.',
  Special:  'Fits no element. Unique tricks that only follow their own rules.',
};
for (const [el, desc] of Object.entries(ELEMENTS)) TAGS[el.toLowerCase()] = { label: el, short: el[0], desc, element: true };
const elementOf = sd => { const t = (sd && sd.tags || []).find(t => TAGS[t] && TAGS[t].element); return t ? TAGS[t].label : null; };
// Hero modifiers, from the "Item / modifier" column (items carry the same kinds).
const MODIFIERS = {
  Explode: { type: 'explode' },            // last side throws again and adds that side's number
  Advantage: { type: 'advantage' },        // throw 2 dice, keep the better side
};
// Equipment effects (Items tab, Equip rows): Effect + Value -> a mod on whoever holds it.
const EQUIP_MODS = {
  HP: v => ({ type: 'hp', value: v }), Shield: v => ({ type: 'shield', value: v }), Attack: v => ({ type: 'atk', value: v }),
  Bonus: v => ({ type: 'bonus', value: v }), Ranged: () => ({ type: 'ranged' }), Heavy: v => ({ type: 'heavy', value: v }),
  'Face +': v => { const [pos, n] = String(v).split(/\s+/); return { type: 'face', pos: pos.toLowerCase(), add: Number(n) }; },
  'Face copy': v => { const [from, to] = String(v).split('>'); return { type: 'face', pos: to.trim().toLowerCase(), copy: from.trim().toLowerCase() }; },
  'Face set': v => { const [pos, side] = String(v).split('='); return { type: 'face', pos: pos.trim().toLowerCase(), set: side.trim() }; },
  // v141 items
  'Blank to': v => ({ type: 'blank', set: v }), Thorns: v => ({ type: 'thorns', value: Number(v) }),
  'Melee fire': () => ({ type: 'meleeFire' }), 'Move 2': () => ({ type: 'move2' }), 'Melee lifesteal': () => ({ type: 'meleeLifesteal' }),
  Targeted: () => ({ type: 'targeted' }), Execute: () => ({ type: 'execute' }), Alchemist: () => ({ type: 'alchemist' }),
  'Stone skin': () => ({ type: 'stoneskin' }), 'First strike': () => ({ type: 'firstStrike' }), Crown: () => ({ type: 'crown' }),
  Banner: () => ({ type: 'banner' }), Chaos: () => ({ type: 'chaos' }), Overkill: () => ({ type: 'overkill' }),
};

// Item icons (pixel sprites from js/look.js).
const ITEM_LOOKS = { 'Health Potion': 'potion', 'Healing Salve': 'salve', 'Steel Die': 'die', 'Iron Die': 'die', 'Tactical Plan': 'scroll', 'Twin Fang': 'fang', 'Stale Bread': 'bread', 'Weak Tea': 'salve', 'Pocket Lint': 'lint', 'Roll Picker': 'eye', 'Phoenix Feather': 'feather',
  'Leather Cap': 'helm', 'Iron Helm': 'helm', 'Buckler': 'buckler', 'Whetstone': 'die', 'Throwing Knives': 'knives', 'Tower Shield': 'tower', 'Lucky Ring': 'ring', 'Troll Heart': 'heart', 'Headsman Axe': 'axe', 'Comet Shard': 'feather', 'Honed Edge': 'die', 'Mirror Charm': 'ring', 'Spare Plate': 'buckler',
  'Leather Vest': 'helm', 'Lucky Coin': 'ring', 'Field Bandage': 'salve', 'Flint Knuckles': 'axe', "Runner's Boots": 'feather', 'Spiked Pauldron': 'buckler', 'Vampire Fang': 'fang', 'Sniper Scope': 'eye',
  "Headsman's Ledger": 'scroll', "Alchemist's Belt": 'potion', 'Stone Skin': 'tower', 'First Strike Hourglass': 'star', 'Thorn Mail': 'tower', 'Crown of Echoes': 'ring', 'Dragon Heart': 'heart',
  'Lolar Banner': 'scroll', 'Chaos Die': 'die', "Executioner's Edge": 'axe' };

// Dice shapes the tray can throw.
const DICE = { d6: { sides: 6 }, d8: { sides: 8 }, d10: { sides: 10 } };

// Looks only (not in the sheet): portrait color and image per hero. Drop images in art/.
// Stand-in art cut from the mockup: art/laedina.png.
const HERO_LOOKS = {
  // Card art is picked up from art/heroes/<name>/art.jpg (9:16, no text): the card draws name, stats and dice on top.
  // fullName: shown on the card. ultimate: the side shown in the emblem next to the name (her signature move).
  'Laedina': { color: '#1f5a32', fullName: 'Laedina Lolar', portrait: 'art/laedina.png', dieStyle: 'laedina', ultimate: 'Recruit SGE member',
    passive: { id: 'herGirls', name: 'Her Girls', text: 'When she is hit, a random SGE member takes the hit instead. SGE members standing right next to her (left, right, in front or behind) get +2 on their rolled side.' } },
  'Akuma':   { color: '#8a2412', fullName: 'Akuma', portrait: 'art/akuma.png', dieStyle: 'akuma', ultimate: 'Rage', passive: { id: 'fireproof', name: 'Fireproof', text: 'Immune to Fire damage of every kind: ranged, melee and area.' } },
  'Gideon':  { color: '#5b2a86', fullName: 'Gideon Starlight', portrait: 'art/gideon.png', dieStyle: 'gideon', ultimate: 'Confuse' },
  'Stinger': { color: '#5f5c57', fullName: 'Stinger', portrait: 'art/stinger.png', dieStyle: 'stinger', ultimate: 'Retribution' },
  'Baltus':  { color: '#2f6a22', fullName: 'Baltus Silvermoon', portrait: 'art/baltus.png', dieStyle: 'baltus', ultimate: 'Assist 4' },
  'Edgar':   { color: '#4e2a72', fullName: 'Edgar Poe', portrait: 'art/edgar.png', dieStyle: 'edgar', ultimate: 'Necromancy',
    passive: { id: 'undeadBoost', name: 'Lord of the Dead', text: 'His sides get +1 for every undead on the field, his and the enemy\'s (up to +14).' } },
  'Rodrik':  { color: '#1d5f8e', fullName: 'Rodrik Redwall', portrait: 'art/rodrik.png', dieStyle: 'rodrik', ultimate: 'Tentacle Slam 3' },
  'Kichiro': { color: '#8a6414', fullName: 'Ezume Kichiro', portrait: 'art/kichiro.png', dieStyle: 'kichiro', ultimate: 'Rewrite Fate' },
  'Head of Labor': { color: '#5a3a8a', dieStyle: 'snoopo', portrait: 'art/snoopo/horse_face.jpg', card: 'art/snoopo/horse.jpg', role: 'Escort' },
  'Luke Simitar': { color: '#8a4a1e', portrait: 'art/lukesimitar.png', card: 'art/luke/full.jpg', dieStyle: 'luke' },
  'Kalius':  { color: '#b8501a', fullName: 'Kalius Rainiac', portrait: 'art/kalius.png', dieStyle: 'kalius', ultimate: 'Poison Vial 4' },
  'Dundee':  { color: '#3a6a22', fullName: 'Dundee', portrait: 'art/dundee.png', dieStyle: 'dundee', ultimate: 'Chomp 6' },
  'Undead Rogue':  { color: '#2f3a2a', portrait: 'art/heroes/undead_rogue/face.jpg', dieStyle: 'undead', role: 'Rogue' },
  'Undead Knight': { color: '#2a3050', portrait: 'art/heroes/undead_knight/face.jpg', dieStyle: 'undead', role: 'Knight' },
  'Undead Horse':  { color: '#3a3430', portrait: 'art/heroes/undead_horse/face.jpg', dieStyle: 'undead', role: 'Mount' },
  'Undead Caster': { color: '#3a1a4a', portrait: 'art/heroes/undead_caster/face.jpg', dieStyle: 'undead', role: 'Caster' },
  'Balasar': { color: '#23346b', fullName: 'Balasar', portrait: 'art/balasar.png', dieStyle: 'balasar', ultimate: 'Divine Heal 4' },
  // Ladian guards: the user's crown portraits (art/heroes/<key>/face.jpg) and the green Ladian dice.
  'Bartosz Krol': { color: '#1f5a32', portrait: 'art/heroes/bartoszkrol/face.jpg', dieStyle: 'ladian', role: 'Captain', group: 'Ladian' },
  'Rui Salgado': { color: '#1f5a32', portrait: 'art/heroes/ruisalgado/face.jpg', dieStyle: 'ladian', role: 'Marine', group: 'Ladian' },
  'Wojtek Lanca': { color: '#1f5a32', portrait: 'art/heroes/wojteklanca/face.jpg', dieStyle: 'ladian', role: 'Lancer', group: 'Ladian' },
  'Ines Mare': { color: '#1f5a32', portrait: 'art/heroes/inesmare/face.jpg', dieStyle: 'ladian', role: 'Marine', group: 'Ladian' },
  'Duarte Velho': { color: '#1f5a32', portrait: 'art/heroes/duartevelho/face.jpg', dieStyle: 'ladian', role: 'Marine', group: 'Ladian' },
  'Kuba Nowak': { color: '#1f5a32', portrait: 'art/heroes/kubanowak/face.jpg', dieStyle: 'ladian', role: 'Guard', group: 'Ladian' },
  'Marta Ruda': { color: '#1f5a32', portrait: 'art/heroes/martaruda/face.jpg', dieStyle: 'ladian', role: 'Lancer', group: 'Ladian' },
  'Tomas Ferro': { color: '#1f5a32', portrait: 'art/heroes/tomasferro/face.jpg', dieStyle: 'ladian', role: 'Guard', group: 'Ladian' },
  'Zofia Mieczyk': { color: '#1f5a32', portrait: 'art/heroes/zofiamieczyk/face.jpg', dieStyle: 'ladian', role: 'Guard', group: 'Ladian' },
  // SGE: blue-and-white dice. A summon picks one portrait (and a matching name) from its set.
  'SGE Recruit':  { color: '#2c4a8c', portrait: 'art/sge/recruit_01.png', pics: sgePics('recruit'), dieStyle: 'sgex,sge', group: 'SGE' },
  'Blue Skirt 1': { color: '#2c4a8c', portrait: 'art/sge/blue_01.png', pics: sgePics('blue'), dieStyle: 'sgex,sge', group: 'SGE' },
  'Blue Skirt 2': { color: '#2c4a8c', portrait: 'art/sge/blue_08.png', pics: sgePics('blue'), dieStyle: 'sgex,sge', group: 'SGE' },
  'Red Skirt 1':  { color: '#8c2c2c', portrait: 'art/sge/red_01.png', pics: sgePics('red'), dieStyle: 'sge', group: 'SGE' },
  'Red Skirt 2':  { color: '#8c2c2c', portrait: 'art/sge/red_02.png', pics: sgePics('red'), dieStyle: 'sge', group: 'SGE' },
  // SGE special pawns: their own art (art/heroes/<key>/art.jpg + face.jpg) and the navy-on-white SGE dice (art/dice/sgex).
  'Grey':          { color: '#6a6a7a', fullName: 'Grey', role: 'Rogue', portrait: 'art/heroes/grey/face.jpg', dieStyle: 'sgexs', group: 'SGE', ultimate: 'Stab 4' },
  'Blizhard':      { color: '#5a4a8a', fullName: 'Blizhard', role: 'Cleric', portrait: 'art/heroes/blizhard/face.jpg', dieStyle: 'sgexs', group: 'SGE', ultimate: 'Trash' },
  'Paleturquoise': { color: '#2c4a8c', fullName: 'Paleturquoise', role: 'Cleric', portrait: 'art/heroes/paleturquoise/face.jpg', dieStyle: 'sgexs', group: 'SGE', ultimate: 'Encore' },
  'Coconia':       { color: '#2a4ab0', fullName: 'Coconia Natus', role: 'Cleric', portrait: 'art/heroes/coconia/face.jpg', dieStyle: 'sgexs', group: 'SGE', ultimate: 'Remedy' },
  'Noir':          { color: '#5a1a5a', fullName: 'Noir', role: 'Cleric', portrait: 'art/heroes/noir/face.jpg', dieStyle: 'sgexs', group: 'SGE', ultimate: 'Operate' },
};

// ===================================================================
// Build: turns the rows above into the shapes the game uses. No data below this line.
// ===================================================================

const keyOf = name => name.toLowerCase().replace(/[^a-z0-9]/g, '');
const tagOf = name => {
  if (name.startsWith('Hero ')) return 'H' + name.slice(5);
  const words = name.split(' ');
  return words.length > 1 ? words.map(w => w[0]).join('').toUpperCase() : name.slice(0, 3);
};

// Turns a side's text into { action, value, tags, pool }. Accepts:
//   "Shield 2 +Untargetable"  "Damage 3 +Ranged"  "Ranged 2 damage"  "Untargetable"  "Recruit SGE member"  "Blank"
const ACTION_NAMES = Object.fromEntries(Object.keys(ACTIONS).map(a => [a.toLowerCase(), a]));
function parseSide(text) {
  const raw = String(text).trim();
  const words = raw.split(/\s+/);
  const tags = words.filter(p => p.startsWith('+')).map(p => p.slice(1).toLowerCase());
  const body = words.filter(p => !p.startsWith('+')).join(' ');
  let m;
  // ---- v141 (user, Dec 9): the L2/L3 sides. Every new side is a standard action plus a few fields. ----
  if ((m = body.match(/^mark\s+(\d+)$/i))) return { action: 'Mark', value: Number(m[1]), tags: [...new Set(['ranged', 'targeted', ...tags])], label: `Mark ${m[1]}` };
  if ((m = body.match(/^doom\s+(\d+)$/i))) return { action: 'Doom', value: Number(m[1]), tags: [...new Set(['ranged', 'targeted', ...tags])], label: `Doom ${m[1]}` };
  if ((m = body.match(/^undertow\s+(\d+)$/i))) return { action: 'Undertow', value: Number(m[1]), tags: [...new Set(['ranged', 'targeted', 'water', ...tags])], label: `Undertow ${m[1]}` };
  if ((m = body.match(/^volley\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', 'all', ...tags])], face: 'volley', label: `Volley ${m[1]}` };
  if ((m = body.match(/^fire\s+burst\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['fire', 'area', ...tags])], area: [2, 2], face: 'burst', label: `Fire Burst ${m[1]}` };
  if ((m = body.match(/^flame\s+taunt\s+(\d+)$/i))) return { action: 'Taunt', value: Number(m[1]), tags: [...new Set(['fire', ...tags])], selfShield: Number(m[1]), label: `Flame Taunt ${m[1]}` };
  if ((m = body.match(/^taunt\s+(\d+)$/i))) return { action: 'Taunt', value: Number(m[1]), tags, selfShield: Number(m[1]), label: `Taunt ${m[1]}` };
  if (/^inferno$/i.test(body)) return { action: 'Rage', value: 0, tags, times: 4, label: 'Inferno' };
  if (/^confuse\s+2x1$/i.test(body)) return { action: 'Confuse', value: 0, tags, area: [2, 1], label: 'Confuse 2x1' };
  if (/^mass\s+confusion$/i.test(body)) return { action: 'Confuse', value: 0, tags: [...new Set(['all', ...tags])], label: 'Mass Confusion' };
  if ((m = body.match(/^heavy\s+curse\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', 'curse', ...tags])], heavy: true, label: `Heavy Curse ${m[1]}` };
  if ((m = body.match(/^shield\s+bash\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags, selfShield: Number(m[1]), face: 'shieldbash', label: `Shield Bash ${m[1]}` };
  if ((m = body.match(/^guard\s+(\d+)$/i))) return { action: 'Guard', value: Number(m[1]), tags, label: `Guard ${m[1]}` };
  if (/^retribution\s+forever$/i.test(body)) return { action: 'Retribution', value: 0, tags, forever: true, label: 'Retribution ∞' };
  if ((m = body.match(/^prayer\s+(\d+)$/i))) return { action: 'Prayer', value: Number(m[1]), tags, label: `Prayer ${m[1]}` };
  if ((m = body.match(/^smite\s+(\d+)$/i))) return { action: 'Colossus', value: Number(m[1]), tags: [...new Set(['heavenly', ...tags])], heavy: true, smite: true, face: 'smite', label: `Smite ${m[1]}` };
  if ((m = body.match(/^last\s+rites\s+(\d+)$/i))) return { action: 'DivineHeal', value: Number(m[1]), regen: Number(m[1]), tags, lastRites: true, label: `Last Rites ${m[1]}` };
  if ((m = body.match(/^backstab\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', 'targeted', ...tags])], face: 'knife', label: `Backstab ${m[1]}` };
  if ((m = body.match(/^shadow\s+partner\s+(\d+)$/i))) return { action: 'Empower', value: Number(m[1]), tags, assist: true, haste: true, label: `Shadow Partner ${m[1]}` };
  if ((m = body.match(/^riposte\s+(\d+)$/i))) return { action: 'Dodge', value: Number(m[1]), tags, riposte: Number(m[1]), face: 'riposte', label: `Riposte ${m[1]}` };
  if (/^necromancy\s+2$/i.test(body)) return { action: 'Recruit', value: 0, tags, pool: poolName('Undead'), label: 'Necromancy', count: 2 };
  if ((m = body.match(/^drain\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', 'targeted', 'lifesteal', ...tags])], face: 'drain', label: `Drain ${m[1]}` };
  if ((m = body.match(/^kraken\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['column', 'water', ...tags])], face: 'tentacle', kraken: true, label: `Kraken ${m[1]}` };
  if ((m = body.match(/^card\s+trick\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', ...tags])], mark: 1, face: 'card', label: `Card Trick ${m[1]}` };
  // v166 (user, Dec 15): Kichiro's 1000 cuts sides. Electric = Thunder; Boost Line = a Boost on a 1x3 column of allies.
  if ((m = body.match(/^spark\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', 'electric', ...tags])], label: `Spark ${m[1]}` };
  if ((m = body.match(/^storm\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', 'electric', 'area', ...tags])], area: [2, 2], label: `Storm ${m[1]}` };
  if ((m = body.match(/^water\s+burst\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', 'water', 'area', ...tags])], area: [2, 2], label: `Water Burst ${m[1]}` };
  if ((m = body.match(/^boost\s+line\s+(\d+)$/i))) return { action: 'Boost', value: Number(m[1]), tags, area: [1, 3], boostArea: 'col', label: `Boost ${m[1]} 1x3` };
  if (/^echo$/i.test(body)) return { action: 'Echo', value: 0, tags, label: 'Echo' };
  if (/^rewrite\s+fate\s+2$/i.test(body)) return { action: 'Rewrite', value: 0, tags, times: 2, label: 'Rewrite Fate x2' };
  if (/^antidote$/i.test(body)) return { action: 'Antidote', value: 0, tags, label: 'Antidote' };
  if ((m = body.match(/^vial\s+(\d+)$/i))) return { action: 'Poison', value: Number(m[1]), tags: [...new Set(['ranged', ...tags])], label: `Vial ${m[1]}` };
  if ((m = body.match(/^great\s+vial\s+(\d+)$/i))) return { action: 'Poison', value: Number(m[1]), tags: [...new Set(['ranged', ...tags])], area: [2, 2], label: `Great Vial ${m[1]}` };
  if ((m = body.match(/^bite\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags, bleed: 1, face: 'bite', label: `Bite ${m[1]}` };
  if ((m = body.match(/^death\s+roll\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['lifesteal', ...tags])], face: 'chomp', heavy: true, stun: true, label: `Death Roll ${m[1]}` };
  if (/^lolar's\s+call$/i.test(body)) return { action: 'Recruit', value: 0, tags, pool: poolName('SGE'), count: 2, arriveShield: 1, label: "Lolar's Call" };
  if ((m = body.match(/^ranged\s+(\d+)\s*damage$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', ...tags])] };
  if ((m = body.match(/^divine\s+heal\s+(\d+)$/i))) return { action: 'DivineHeal', value: Number(m[1]), regen: Number(m[1]), tags }; // v133: regen = the heal (Balasar: 4 + Regen 4)
  // v133 standards: Aegis N (blocks N whole attacks this turn), Fire/Water Shield N, Assist N (Empower on another ally)
  if ((m = body.match(/^aegis\s+(\d+)$/i))) return { action: 'Aegis', value: Number(m[1]), tags, label: `Aegis ${m[1]}` };
  if ((m = body.match(/^(fire|water)\s+shield\s+(\d+)$/i))) return { action: 'Shield', value: Number(m[2]), tags: [...new Set([m[1].toLowerCase(), ...tags])], label: `${m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()} Shield ${m[2]}` };
  if ((m = body.match(/^assist\s+(\d+)$/i))) return { action: 'Empower', value: Number(m[1]), tags, assist: true, label: `Assist ${m[1]}` };
  if ((m = body.match(/^recruit\s+(.+?)(\s+members?)?$/i))) return { action: 'Recruit', value: 0, tags, pool: poolName(m[1]) };
  // named sides: an action with its own face and name
  if (/^necromancy$/i.test(body)) return { action: 'Recruit', value: 0, tags, pool: poolName('Undead'), label: 'Necromancy' };
  if ((m = body.match(/^poison\s+vial\s+(\d+)$/i))) return { action: 'Poison', value: Number(m[1]), tags: [...new Set(['ranged', ...tags])], label: `Poison Vial ${m[1]}` };
  if ((m = body.match(/^stun\s+(\d+)$/i))) return { action: 'Stun', value: Number(m[1]), tags, label: `Stun ${m[1]}` };
  if ((m = body.match(/^thick\s+skin\s+(\d+)$/i))) return { action: 'ThickSkin', value: Number(m[1]), tags, label: `Thick Skin ${m[1]}` };
  if ((m = body.match(/^chomp\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags, face: 'chomp', heavy: true, label: `Chomp ${m[1]}` }; // v133: Heavy
  // SGE specials
  if (/^stealth$/i.test(body)) return { action: 'Dodge', value: 0, tags, face: 'stealth', label: 'Stealth' };
  if ((m = body.match(/^stab\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', ...tags])], face: `stab_${m[1]}`, label: `Stab ${m[1]}` };
  if ((m = body.match(/^crossbow\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', ...tags])], label: `Crossbow ${m[1]}` };
  if (/^trash$/i.test(body)) return { action: 'Silence', value: 0, tags, face: 'silence', label: 'Trash' };
  if ((m = body.match(/^move\s+(\d+)$/i))) return { action: 'Move', value: Number(m[1]), tags, face: `move_${m[1]}`, label: `Move ${m[1]}` };
  if (/^encore$/i.test(body)) return { action: 'Encore', value: 0, tags, face: 'encore', label: 'Encore' };
  if (/^remedy$/i.test(body)) return { action: 'Remedy', value: 2, tags, face: 'remedy', label: 'Remedy' };
  if (/^operate$/i.test(body)) return { action: 'Operate', value: 0, tags, face: 'operate', label: 'Operate' };
  if (/^rewrite\s+fate$/i.test(body)) return { action: 'Rewrite', value: 0, tags, label: 'Rewrite Fate' };
  if ((m = body.match(/^backline\s+access\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', 'pull', ...tags])], face: 'backline', label: `Backline Access ${m[1]}` };
  if ((m = body.match(/^tentacle\s+slam\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['column', 'water', ...tags])], face: 'tentacle', label: `Tentacle Slam ${m[1]}` }; // v139: dampens all it hits
  if ((m = body.match(/^spear\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['column', 'area', ...tags])], face: `spear_${m[1]}`, label: `Spear ${m[1]}` }; // v139: a 1x3 area, from any row
  // Edgar and his undead
  if ((m = body.match(/^heavy\s+(\d+)$/i))) return { action: 'Colossus', value: Number(m[1]), tags, heavy: true, label: `Heavy ${m[1]}` };
  if ((m = body.match(/^charge\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['column', ...tags])], face: `charge_${m[1]}`, recoil: Number(m[1]), label: `Charge ${m[1]}` };
  if ((m = body.match(/^evil\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', 'evil', ...tags])], face: `evil_${m[1]}`, label: `Evil ${m[1]}` };
  // Ladian guards' green dice
  if ((m = body.match(/^water\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', 'water', ...tags])], face: `water_${m[1]}`, label: `Water ${m[1]}` };
  if ((m = body.match(/^fire\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', 'fire', ...tags])], face: `fire_${m[1]}`, label: `Fire ${m[1]}` };
  if ((m = body.match(/^grab\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', 'pull', ...tags])], face: `grab_${m[1]}`, label: `Grab ${m[1]}` };
  if ((m = body.match(/^water\s+sword\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['water', ...tags])], label: `Water Sword ${m[1]}` }; // v139: melee water
  if ((m = body.match(/^sword\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags };
  if ((m = body.match(/^bow\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', ...tags])] };
  if ((m = body.match(/^firebolt\s+(\d+)$/i))) return { action: 'Damage', value: Number(m[1]), tags: [...new Set(['ranged', 'fire', ...tags])], face: `firebolt_${m[1]}`, label: `Firebolt ${m[1]}` };
  const [first, num] = body.split(' ');
  const action = ACTION_NAMES[(first || '').toLowerCase()];
  if (!action) console.warn(`Unknown action in side "${raw}"`);
  for (const t of tags) if (!TAGS[t]) console.warn(`Unknown tag "+${t}" in side "${raw}"`);
  return { action: action || 'Blank', value: num ? Number(num) : 0, tags };
}
function poolName(s) {
  const want = s.trim().toLowerCase();
  const pools = [...new Set(PAWN_ROWS.map(r => r[2]))];
  return pools.find(p => p.toLowerCase() === want) || (console.warn(`Unknown pool "${s}"`), s.trim());
}

const ITEMS = {};
const CONSUMABLES = {};
const STARTING_BAG = {};
for (const [name, kind, rarity, effect, value, starts, notes] of ITEM_ROWS) {
  const key = keyOf(name);
  if (kind === 'Equip') {
    ITEMS[key] = { name, rarity, icon: ITEM_LOOKS[name] || 'fang', desc: notes || effect, mods: MODIFIERS[effect] ? [MODIFIERS[effect]] : EQUIP_MODS[effect] ? String(value ?? '').split(',').map(v => EQUIP_MODS[effect](value == null ? value : v)) : [], holder: starts };
  } else {
    CONSUMABLES[key] = { name, rarity, desc: notes || `${effect} ${value ?? ''}`.trim(), icon: ITEM_LOOKS[name] || 'potion', target: ['Reroll', 'Nothing'].includes(effect) ? null : 'hero', effect: { type: effect.toLowerCase(), value } };
    if (effect === 'Heal' && !notes) CONSUMABLES[key].desc = `Heal one hero for ${value} HP. Can't bring back the dead.`;
    STARTING_BAG[key] = Number(starts) || 0;
  }
}
const itemKeyByName = Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [v.name, k]));

// Standard per-hero art folder: art/heroes/<key>/{art.jpg, emblem.png, badge.png, die.png}.
function heroArt(key, looks) {
  const has = f => typeof ART_DATA !== 'undefined' && ART_DATA[`art/heroes/${key}/${f}`] ? `art/heroes/${key}/${f}` : null;
  const card = looks.card || has('art.jpg') || has('art.png');
  return { card, cards: { 1: card, 2: has('art_l2.jpg') || card, 3: has('art_l3.jpg') || card }, // per-level card art (user, v128)
    emblem: looks.emblem || has('emblem.png'), badge: looks.badge || has('badge.png'), cardDie: looks.cardDie || has('die.png'), cardStyle: [looks.cardStyle, looks.dieStyle].filter(Boolean).join(',') || null };
}

// Roles: what each one means (shown on the hero card). A hero can have several: "Ranger / Commander".
const ROLES = {
  Ranger:    'Tricky to hit, and can target the backline.',
  Commander: 'Summons and controls units that empower them.',
  Fighter:   'Fights up close from the frontline, trading heavy hits.',
  Rogue:     'Slippery and sneaky: dodges blows and strikes where it hurts.',
  Cleric:    'Serves a higher (or darker) power: heals, blesses and raises.',
  Healer:    'Keeps the party standing: heals and restores allies.',
  Barbarian: 'Raw fury on the frontline: hits back hard and shrugs off pain.',
  Knight:    'A protector: shields the party and draws enemy attacks onto himself.',
  Caster:    'Casts magic from any row: spells, curses and boosts for allies.',
  'Fire Elemental': 'Wields fire: their attacks carry the Fire element and leave enemies burning.',
};

const HEROES = {};
for (const [name, level, hp, die, sides, role, start, mod, notes] of HERO_ROWS) {
  const key = keyOf(name);
  const looks = HERO_LOOKS[name] || { color: '#5d6670', portrait: null };
  HEROES[key] = HEROES[key] || { name, role, category: 'Hero', tag: tagOf(name), color: looks.color, fullName: looks.fullName || name, ultimate: looks.ultimate || null, passive: looks.passive || null, portrait: looks.portrait, ...heroArt(key, looks), dieStyle: looks.dieStyle || null, start: false, items: [], levels: { 1: null, 2: null, 3: null }, notes: {} };
  const h = HEROES[key];
  h.notes[level] = notes;
  if (!hp || !die || !sides.length) continue; // not designed yet
  const mods = [];
  for (const m of String(mod || '').split(',').map(s => s.trim()).filter(Boolean)) {
    if (MODIFIERS[m]) mods.push(MODIFIERS[m]);
    else if (/^Bonus\s*\+?\d+$/i.test(m)) mods.push({ type: 'bonus', value: Number(m.match(/\d+/)[0]) });
    else if (itemKeyByName[m] && level === 1) h.items.push(itemKeyByName[m]);
  }
  h.levels[level] = { hp, die, mods, sides: sides.map(parseSide) };
  if (h.ultimate && h.levels[level].sides[0]) h.levels[level].sides[0].ult = true; // the standard: the ultimate sits in the Ult position
  if (level === 1 && start === 'Yes') h.start = true;
}

// Pawns live in the same HEROES map (one "level", no rerolls), grouped by pool.
const POOLS = {};
for (const [name, category, pool, chance, hp, die, sides, notes] of PAWN_ROWS) {
  const key = keyOf(name);
  const looks = HERO_LOOKS[name] || { color: category === 'Special pawn' ? '#8a6a2e' : '#5d6670', portrait: null };
  HEROES[key] = { name, role: looks.role || category, fullName: looks.fullName || null, ultimate: looks.ultimate || null, category, pool, tag: tagOf(name), color: looks.color, portrait: looks.portrait, ...heroArt(key, looks), dieStyle: looks.dieStyle || null, pics: looks.pics || null, group: looks.group || null, start: false, items: [],
    levels: { 1: { hp, die, mods: [], sides: sides.map(parseSide) }, 2: null, 3: null }, notes: { 1: notes } };
  if (HEROES[key].ultimate) HEROES[key].levels[1].sides[0].ult = true;
  (POOLS[pool] = POOLS[pool] || []).push({ key, chance: Number(chance) || 1 });
}
// Draw one pawn key from a pool, weighted by Chance.
function drawFromPool(pool) {
  const list = POOLS[pool] || [];
  let r = Math.random() * list.reduce((a, p) => a + p.chance, 0);
  for (const p of list) if ((r -= p.chance) < 0) return p.key;
  return list.length ? list[list.length - 1].key : null;
}
const isPawn = key => HEROES[key] && HEROES[key].category !== 'Hero';

// Heroes you can be offered in the "choose a hero" event: designed at level 1, not the starter.
const HERO_POOL = Object.keys(HEROES).filter(k => HEROES[k].category === 'Hero' && HEROES[k].levels[1] && !/^Hero \d/.test(HEROES[k].name));

const ACTS = ACT_ROWS.map(([act, area, subtitle, bg, music, midBoss, boss]) => ({ act, area, subtitle, bg, music, midBoss, boss }));
const EVENTS = EVENT_ROWS.map(([act, afterFight, event]) => ({ act, afterFight, event }));
const ENCOUNTERS = ENCOUNTER_ROWS.map(([act, fight, min, max, elite, group]) => ({ act, fight, min, max, elite, group }));
const EVENT_DEFS = EVENT_CARDS.map(([act, id, who, title, text, a, b, c, pool]) => ({ act, id, who, title, text, choices: [a, b, c].filter(Boolean), pool: pool || null }));

const MONSTERS = MONSTER_ROWS.map(([name, type, row, hpMin, hpMax, die, bonus, act, role, group, notes]) => ({
  name, type, row: String(row || 'Front').toLowerCase(), hpMin, hpMax, die, act, role, group, notes, mods: bonus ? [{ type: 'bonus', value: bonus }] : [],
}));
const monstersInGroup = g => MONSTERS.filter(m => m.group === g);

const REROLLS_PER_TURN = RULES.rerollsPerTurn;
const ROW_SIZE = RULES.maxPerRow;
const PARTY_MAX = RULES.maxParty;

// Canon teams (user, v116): who really fought together. Masks are black silhouettes the size of the picture.
// The second party's art hasn't come in yet, so it shows locked.
const TEAMS = [
  { id: 'maroon', name: 'The Maroon Six', pic: 'art/teams/maroon_six.jpg',
    members: ['stinger', 'balasar', 'gideon', 'akuma', 'laedina'].map(hero => ({ hero, mask: `art/teams/maroon_${hero}.png` })) },
  { id: 'vulcan', name: 'Team Vulcan', pic: 'art/teams/vulcan.jpg', // v136 (user): Euler's new team. Dundee is the statue.
    members: ['baltus', 'kalius', 'rodrik', 'edgar', 'kichiro', 'dundee'].map(hero => ({ hero, mask: `art/teams/vulcan_${hero}.png` })) },
];

// v134 (user): fight boards made of 3 layers (houses left, street, houses right). See fightBoard() in game.js.
const BOARDS = { street: { l: 'art/battle/street_l.jpg', c: 'art/battle/street_c.jpg', r: 'art/battle/street_r.jpg' } };
