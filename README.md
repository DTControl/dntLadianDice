# LadianDice

## Where the game data lives

All heroes, levels, HP, dice sides, monsters, items and rules are in one sheet:
**[LadianDice Hero Dice](https://claude.ai/artifact/QFf1pdmX3oUbGV1ShckwDJ)**

| Tab | One row is | Columns |
|---|---|---|
| Heroes | one hero at one level | Hero, Level, HP, Die, Side 1..10, Role, In starting party, Item / modifier, Notes |
| Pawns | one pawn or special pawn | Name, Category (Pawn / Special pawn), Pool (Starter, SGE…), Chance (weight in pool), HP, Die, Side 1..6, Notes |
| Monsters | one monster | Monster, Type (Grunt/Elite/Boss), Row (Front/Back), HP min, HP max (rolled each fight), Die, Damage bonus, First fight, Notes |
| Run | acts and events | Acts: Act, Area, Fights (+ monsters per fight, HP x, damage + in data.js). Events: Act, After fight, Event |
| Items | one item | Item, Kind (Equip/Consumable), Effect, Value, Starts with, Notes |
| Rules | one setting | Setting, Value, Notes |
| Key | — | how to write a side (`Shield 2 +Untargetable`), what every action, tag and modifier does |

`js/data.js` mirrors those tabs row for row (`HERO_ROWS`, `PAWN_ROWS`, `MONSTER_ROWS`, `ITEM_ROWS`, `ACT_ROWS`, `EVENT_ROWS`, `RULES`), so a change in the sheet is a copy of rows, and a diff of `data.js` shows exactly what changed.

A mobile dice roguelike for the DnT crew. Plain HTML/CSS/JS, no build step, no installs. Open `index.html` in any browser (phone or desktop) and play.

## Act start: Euler Lolar and the Ladian guards
- The old generic Recruits are gone. A run starts with your hero alone; each act opens with a full-screen event that hands over 2 random Ladian guards (`PAWN_ROWS`, pool `Ladian`, 9 of them, green dice in `art/dice/ladian`). Act 1's event is Euler Lolar (`ACT_START` in `js/data.js`): her lines, the spaceship sketch, 20 gold, one button ("Yes ma'am!"), then "Why, father..." and a white flash into the first fight. Code: `js/actstart.js`.
- Team screen: a Team button (event screen, shop) opens its own pop-up with Team / Items / Graveyard tabs. 2 items per member: tap an item, then a free slot.
- Art pipeline for this: `tools/ladian/` (cut_sheets.py, make_faces.py, portraits.py).
- The preview build is now split: `tools/build_artifact.py out_dir` writes `ladiandice.html` plus `art-N.js` files that are published next to it, so the art can grow past the 16 MB single-page cap.

## Prototype 0.14: new run intro

- New Game: pick 1 of 3 random heroes over the void (two Starter pawns follow). Laedina is no longer forced as the starter.
- Then the book intro (js/cine.js): the DnT book flies out, shakes, bursts into pages, "What even happened?!".
- Then Act 1's comic strip, panel by panel (LadTown 539 Human Era, shock lines on the woman, "It begins."), white fade, "Act 1 · The Battle for Tops".
- Synth sounds for every beat (js/sfx.js). Under 15 seconds, tap to skip. Smooth motion only: no stepped or low-fps effects, ever.
- Intro art lives in art/intro/. A new act gets its comic by adding an entry to COMICS in js/cine.js.

## Prototype 0.13: Act 1, LadTown

- The Broken March is gone. Act 1 is **LadTown, Fight for Green Tops**: an intro card (Act I, area, subtitle) plays, then a dusk town background with green roofs.
- Route per act: 3 fights + 1 event + 1 shop in random order (always opens with a fight), then the mid boss, 2 fights, and the final boss. Boss fights are fixed groups; small fights are random from the act's monsters (Run tab, ENCOUNTER_ROWS).
- New enemies (Monsters tab: Act, Role, Group columns), mid boss fight (Geopolitical, Stratosphere, Rogues), final boss fight (Infinite, Regicide, Stentor Dog), Team Zaza event fight.
- Gold per run, a shop (4 items, priced by rarity), item rarity with coloured borders (Garbage, Decent, Good, Legendary).
- Standard event card with 6 events (Events tab). Roll Picker consumable.
- Collection is now an encyclopedia: Enemies, Items, Events tabs.
- Permanent rules: the sheet's Bible tab. Enemy and event art are pixel stand-ins; drop real art at `art/events/<id>.png` (event window).

## Prototype 0.12: Balasar

- Balasar (Healer / Knight, d6, HP 10 placeholder): Divine Heal 6 (ultimate: heal 6 + Regen 3; Regen heals at the start of each next turn and drops by 1), Heal 2 x2, Colossus 5 (hammer: can only hit the enemy with the most HP, any row, from the frontline), Blank x2. Faces in `art/dice/balasar/`.

## Prototype 0.11: Stinger, Test Mode

- Stinger (grey Barbarian / Knight, 12 HP, d6): Retribution (ultimate: for 2 turns he reflects the damage he takes back at the attacker), Shield 3 x2, Sword 2 x2, Taunt (a monster must attack him). Faces in `art/dice/stinger/`, laid out like the user's die image.
- Test Mode (title menu): pick any heroes/pawns (L1-3), any monsters (up to 6) and a monster HP multiplier, then fight. Monsters use the sheet's average HP with no act scaling. Win or lose goes back to the setup; the saved campaign is never touched.

## Prototype 0.10: Gideon, 3x3 grid, Move

- Gideon Starlight (purple Caster, d10): Confuse (ultimate: that monster's next attack hits itself), Evil Orb 2 x3 (ranged), Empower +1 x4 (+1 to an ally's unused attack die), Blank x2. Faces cut from the user's kite net into `art/dice/gideon/` (transparent kites, `KITE_STYLES` in data.js); d10 heroes get a real 3D die on their card (`Tray.drawDie`).
- The party stands on a 3x3 grid (Frontline / Midline / Backline). Max 9. No row can outnumber the frontline. Melee only from the frontline; monsters hit front, then mid, then back.
- Buttons sit in a column to the right of the grid; the hint line is under it.
- Move: in a fight, any unit can skip its die to move (empty cell or swap). Free rearranging only in the pre-fight formation.

## Prototype 0.9: Akuma, elements, Burn

- Akuma, second hero (pick after fight 1): Fire Punch 4 x3, Fire Shield 2 x2, ultimate Rage. Art in `art/heroes/akuma/art.jpg`, faces in `art/dice/akuma/` (cut from the user's layout, `art/kit/_akuma_*_src.png`).
- Elements are tags: `Damage 4 +Fire`. Fire, Air, Water, Poison, Heavenly, Evil, Special (`ELEMENTS` in js/data.js, Key tab). A Shield with an element also blocks all damage of that element.
- Burn: each Fire hit adds 1 Burn to the monster (stacks); it takes its Burn as damage when you end your turn, before it attacks. Flame icon `art/icons/burn.png`.
- Rage: tap twice; Akuma's next attack is x3 and hits the column (the target plus the monster in the other row at the same place).

## Making a new hero (card art)

Card standard: full name in the ribbon (in the hero's colour, `fullName` and `color` in `HERO_LOOKS`), roles from `ROLES` in `js/data.js` explained under the card, and the hero's **ultimate** side (`ultimate` in `HERO_LOOKS`) in the emblem next to the name.

1. Add the hero's rows to the Heroes tab and copy them into `HERO_ROWS`.
2. Put the art in `art/heroes/<name in lowercase, letters only>/art.jpg`: 9:16 (720x1280 or bigger), **no text or UI**. Keep face and weapon in the top ~55%; the card draws the name, stats and dice over the bottom.
3. Run `python3 tools/make_art.py`.

(`tools/make_card_kit.py` can slice a UI sheet into blank plates/tabs in `art/ui/`; the card doesn't use them right now.)

## Prototype 0.8: SGE summons and polish

- Laedina's summon face is a gacha pull, retro and stepped: the palace slides in going from see-through to solid with a gold shine sweep, "Help is coming.." appears under it (no box), the screen flashes white, the pulled portrait slides into the centre with its own shine and sits for a second, then the card (name, hearts, dice) forms around it. Special pawns get a pink glare and a shake. Tap to skip. A summon can't be undone.
- SGE pool (Pawns tab): SGE Recruit, Blue Skirt 1/2, Red Skirt 1/2 at 18% each, SGE Special 10% (placeholder). Blue-and-white dice (`art/dice/sge/`, made with `tools/make_die_style.py <kit> sge white navy`).
- Portraits: `art/sge/recruit_01..15`, `blue_01..30`, `red_01..15`, cut from the three grids. Each summon picks one nobody in the party has.
- **Names live in `SGE_PORTRAITS` in `js/data.js`** and in the Pawns tab: every portrait has its own fixed name, listed in grid order (boys have boys' names). Hover a face on the SGE pawns page to see it. Summons show as "Blue Skirt Elodie" on cards and just "Elodie" on the board.
- Laedina's L1 die uses your custom faces (`art/dice/laedina/` bow_2, bow_3, recruit, untargetable, blank).
- Hearts are bigger, outlined, glowing, with the HP number; they beat when low and shake when hit.
- When monsters attack, used heroes stop being greyed out.
- Roll titles are big and pop in. Before the roll the heroes stand in the tray next to a big ROLL button (moved from the bottom bar). Two presses: ROLL PAWNS, then ROLL HEROES.
- Heroes and Collection pages show all SGE pawns behind one "SGE pawns" card (palace art), which opens a page with every type, its odds, dice and all portraits.

## Prototype 0.7: game feel

- Dice are floatier and slower (lower gravity, tossed up), and sit still for about 1.5 s after landing so every result can be read. Speed button still goes 1×/2×/4×.
- Pressing Roll jolts the table, flashes the tray, plays a thump (synthesized in `js/sfx.js`, no audio files) and buzzes phones. Sound can be turned off in Settings.
- Whoever is rolling flashes (monsters red, party gold) and everyone else dims. When heroes roll, their portrait grows into their full card over the table, then shrinks back as the dice fly to them.
- The last reroll of the turn shows FINAL REROLL and runs in slow motion.
- Monsters have pixel portraits (`MONSTER_ROWS` in `js/look.js`).
- After rolling, pick anyone in any order. Ready dice breathe, the chosen hero lifts and glows, the rest fade. **Undo** (was "Pick another") clears the pick, or takes back the last action this turn.
- Attacks fly: a sword (melee) or bow (ranged) from the hero to the monster; shield/heart/U for the support sides. Monsters blink, then a claw flies at their target and scratches it.
- Untargetable cancels the attack on that character (it no longer switches targets).
- Die styles: a hero can have their own die look. `tools/make_die_style.py <kit> <name> <material> <border>` makes every standard face (`blank, untargetable, recruit, sword_N, bow_N, shield_N, heal_N`) into `art/dice/<name>/`; set `dieStyle` in `HERO_LOOKS`. Laedina's is `laedina`: moss green with gold borders.

## Prototype 0.6: Retro Dice kit

- Every die face (in the tray, on the badges, in the hero picker) now uses the Retro Dice Texture Kit in `art/dice`. Sword = melee damage, bow = ranged damage, shield, heart = heal, U = untargetable, person+ = recruit, red X = blank. Monsters roll the numbered faces.
- `faceArt()` in `js/data.js` decides which face a side gets. Values above 6 fall back to the old drawn face.
- New hero card (tap the `i`), laid out like the Laedina mockup: the art fills the whole card inside the gold frame, with the name banner, stats, level tabs, a spinning 3D die and the die unfolded as a cross (gold studs at the joins) laid over it. Tap a face to read what it does. Heroes without card art get the same layout over their portrait.
- Laedina's portrait and card art are cropped from that mockup (`art/laedina.png`, `art/cards/laedina.jpg`).
- To add art: drop files in `art/`, run `python3 tools/make_art.py` (it inlines everything into `js/artdata.js`), and point `HERO_LOOKS` at them. Run it with the unpacked kit folder as an argument to refresh `art/dice` and `art/icons` from the kit.

## Prototype 0.5: mockup replica

Built from the four mockups (battle, title, reward, act map).

- **Title screen**: castle at sunset, red d20 banner, menu (Continue Run, New Run, Heroes, Collection, Settings). Runs autosave, so Continue picks up where you left off.
- **Act map**: each act is a branching path (Fight, Event `?`, Camp, Boss skull). Layout lives in the Map table on the sheet's Run tab (`MAP_ROWS` in `js/data.js`). Act 1 is "The Broken March".
- **Rewards**: after each won fight, pick 1 of 3 consumables (Health Potion, Healing Salve, Steel Die +1, Tactical Plan extra reroll).
- **Look**: gold-framed cards with corner studs, dungeon wall with torches behind the monsters, a painted arena inside the dice tray, pixel icons on buttons and items, Cinzel display font.
- **Art**: `art/` holds portraits. The current three are stand-in crops from the mockup. Scenes and icons are drawn in code in `js/look.js`. Drop a PNG in `art/` and point `HERO_LOOKS` at it.

## Prototype 0.4: retro table

- The app is a varnished tabletop with a dark edge. Frames are square and bevelled, names use the display font, HP is pixel hearts.
- The dice tray is a felt well built into the table: always there, no zoom. Dice roll in real time with heavy gravity, low bounce and a jolt on hard landings. 2×/4× and tap-to-skip still work.
- No log box and no filler text (role, action names). Hover a die badge for what it does. Items are a gem on the card: hover or focus it to read the item.
- You can rearrange every turn before Roll (tap to switch rows, or drag onto someone to swap, or onto a row). A move that leaves the backline bigger than the frontline is undone.

## Prototype 0.3: look and feel

- **Wooden table** background and felt tray, drawn in code at startup (`js/look.js`), no image files.
- **Rolls come in phases**: monsters, then pawns, then heroes (heroes can reroll). For each phase the small tray strip zooms into a big tray, the dice roll, then they fly out to whoever rolled them and the tray shrinks back.
- **Speed**: the 1×/2×/4× button on the tray (remembered), and tapping the open tray skips to the landing. Every throw is simulated ahead of time and replayed, so playback is smooth.
- **Dotted lines** from each monster to the character it will hit.
- **Cards**: the portrait is the main thing, the die is a small badge on it. Monsters get a portrait and a die badge too. Pawns have square steel-rimmed tokens, special pawns brass.
- **Formation**: a full 6×2 board where you drag anyone to any cell (or tap to switch rows). In the fight only the used cells show, packed together. The backline still can't outnumber the frontline.

## Prototype 0.2: Laedina, pawns, acts

- **Characters come in three kinds**: Heroes (levels 1-3, reroll, face card), Special pawns and Pawns (drawn from pools, can't reroll or keep dice).
- **Run** = 3 acts of 4 fights (areas TBD). Start: Laedina + 2 pawns from pool Starter. After fight 1: pick 1 of 3 heroes.
- **Laedina L1**: Blank, Untargetable ×2, Ranged 2 damage, Ranged 3 damage, Recruit SGE member (25% chance it's a special pawn).
- **Ranged**: melee damage only works from the frontline and only hits the monsters' front row (until it's empty). Ranged works from the backline and hits any row. Cultist stands in the back row.
- **Tray zones**: Monsters | Heroes | Pawns, each throws in its own lane.
- Each character slot has a bigger portrait (pfp) next to their die. Pawns are square tokens with dashed borders.

## Prototype 0.1: dice combat

What works now:

- **Formation** before each fight: tap a hero to move them between frontline and backline. The backline can never have more heroes than the frontline (5 heroes: 3-2, 4-1 or 5-0). Rows are only as wide as the biggest row, so there's no empty space. If deaths leave the backline bigger, a backliner steps up.
- Two random monsters, **A** and **B**. Each turn they throw first and declare who they'll hit and how hard (red tag on that hero). Then you press **Roll**. You act first, in any order, then they attack.
- Heroes are defined once with **level 1, 2 and 3 versions** (`HEROES` in `js/data.js`, `null` = not designed yet). **Laedina** is the first real hero: Untargetable shields, ranged hits, and a side-6 that recruits a weakling into the party for the run.
- Every hero has a **face card**: tap the round portrait for their art, level and all their dice sides. Drop an image in `art/` and set `portrait` to use real art.
- Sides can carry extra tags (`TAGS`): `untargetable`, `recruit`, `ranged` (shown only, until monsters get a back row).
- Five heroes. Every side of every hero die is an action: **Damage** (tap a monster), **Shield** (tap a hero, blocks damage until your next turn), **Heal** (tap a hero), or **Blank**. Hero 5 rolls a d10.
- The sides live in the [LadianDice Hero Dice sheet](https://claude.ai/artifact/QFf1pdmX3oUbGV1ShckwDJ), copied into `HEROES` in `js/data.js`.
- **Dice tray**: every die is thrown into a felt tray with real physics (three.js + cannon.js), bounces off the walls and the other dice, and lands in slow motion. d6 cubes, a real d8 and d10. Kept dice stay put on a reroll and the new throw bounces off them.
- Tap a hero to keep their die, reroll the rest (2 rerolls per turn), then **Use dice**.
- **Items** button opens the bag: 3 Health Potions per run (heal one hero for 5, no die spent), plus a list of equipped items.
- **End turn**: monsters hit back. Win a fight → next fight with tougher monsters. Lose everyone → new run.

## The four spins, and where they live in the code

| Spin | Status in 0.1 | Where |
|---|---|---|
| **1. Dice types, extra rolls, bonuses** | Working. Each side is an action from `HERO_DICE`. Modifiers: `bonus`, `advantage` (2 dice, keep better), `explode` (last side throws again and adds). | `js/data.js`, `js/dice.js → rollHero()` |
| **1b. Items are game changers** | One item working: **Twin Fang** on Hero 2 throws 2 dice and keeps the better side. Items carry the same modifiers as heroes, so a big item is just a big modifier. | `js/data.js → ITEMS` |
| **2. Dead heroes stay dead** | Working. A dead hero becomes a tombstone and stays dead for the rest of the run. Living heroes heal between fights. Revive events are not built yet. | `js/game.js → startFight(), endTurn()` |
| **3. Frontline / backline** | Working. Player sets the formation before each fight. Monsters target the frontline first. | `js/game.js → formationProblem(), pickTarget()` |
| **4. Party of 1 to 12** | Layout grows with the party (columns = biggest row, max 6). Adding heroes is just adding entries to the party plus their dice in `HERO_DICE`. No recruit event yet. | `js/data.js → ROW_SIZE`, `js/game.js → partyHtml()` |

## Next steps (not built)

- Events between fights: recruit a hero, revive a dead one, find an item or more potions.
- More modifier types: reroll 1s, multiply, pierce, shield, heal, "on death" triggers.
- Hero dice with custom faces (e.g. `[0, 2, 2, 3, 3, 5]`) instead of plain 1..N.
- Swap heroes between rows.
- Save the run in `localStorage`, then PWA + Capacitor wrap for the app stores.
- Real art (placeholders are text and shapes on purpose).

## Files

```
index.html      page shell
css/style.css   placeholder look
js/look.js      wood + felt textures, drawn at startup
js/data.js      dice, heroes, items, monsters (edit this to tune the game)
js/dice.js      roll math
js/tray.js      physical dice tray (3D + physics)
lib/            three.js r128 and cannon.js 0.6.2, vendored so it works offline
js/game.js      turn flow + rendering
```
