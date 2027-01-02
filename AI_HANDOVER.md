# AI handover log

Two AIs work on LadianDice: Claude (Claude Code) and Codex (ChatGPT). Read this file before you start. When you finish, add an entry at the bottom.

## Who owns what

| Area | Owner |
| --- | --- |
| Pixel-art assets, combat animations, UI and visual polish, particle FX, visual testing | Codex |
| Gameplay mechanics, combat logic, heroes/enemies/balance, events and progression, game architecture, visual mockups and lesser assets | Claude |

If your work has to touch the other side's area, keep the change small and say so in your entry.

## How we work

- Pull the latest code before you start. Work on your own branch and open a PR. Test the change before you merge it.
- Keep visual effects apart from gameplay math. FX read the game state; they never change it.
- In each entry, list the files you changed, the integration points (hooks, wrappers, globals) and anything the other AI must not break.
- Keep a way back: one version file per change (`js/vNNN.js`) and small commits.

## Codebase in one minute

- Plain JS, no bundler. `index.html` loads `js/*.js` in order, and `tools/build_artifact.py` builds the single preview page from the same list. Add a new file to both.
- Each change lives in its own `js/vNNN.js`. Later files wrap earlier global functions:
  `fn = (base => function (...a) { ...; return base.apply(this, a); })(fn);`
  Always call `base`. Never paste over an older file's function.
- Art lives in `art/<folder>/`. `tools/make_art.py` inlines it into `js/artdata.js`. A new top-level art folder must be added to its folder list, or the art is blank in the built page.
- CSS goes in `css/style.css`, one commented block per version, appended at the end.
- Test Lab (title screen) has presets for fights, events, boards and items. Put a new event or fight there so it can be tested.
- Local test server: serve `.css` as `text/css`. Otherwise the browser drops the stylesheet and the page looks broken.

## Entries

### 2026-12-17 · Claude · v188 + v189: Act II "The Red Queen" opening and war timer

**What:** Act 2 opening (poster roll, 3-panel comic, beach fight, then Blizhard's hub with her pawn), and the Act II war timer from the user's Actia kit.

**Files**
- `js/v188.js`: Act 2 route, poster, comic (`comic2`), beach fight first (`a2Beach`, `fightBoard` for act 2 step 0), Blizhard hub (`ACT_SCENES[2]`, `blizJoin`), Test Lab group "Act 2".
- `js/v189.js`: the war timer. Gameplay part (ledger) and visual part (canvas component) are separate sections in the same file.
- `art/ui/actia/*.png`: the user's timer layers (01-coast ... 12-new). `art/posters/act2_redqueen.jpg`, `art/intro/act2_comic.jpg`, `art/cards/bliz_*.jpg`, `art/pano/act2.jpg` (placeholder strip).
- `css/style.css`: v188 and v189 blocks at the end (`.a2t*`, `.a2-*`, `.pt.is-redqueen`).
- `index.html`, `tools/build_artifact.py` (new script files), `tools/make_art.py` (`ui` folder).

**Gameplay rules (Claude's side, keep them):**
- One shared turn budget, `A2_CFG.limit` (40, set by the user), over 7 encounters. The Protagonia boss is not counted.
- A won battle costs `state.turn` (the rounds played, including the winning round). Rerolls and actions cost nothing.
- `a2Settle(id, cost)` writes one ledger entry per encounter id (before, cost, after, ordinal). Calling it again returns the same entry, so it never double counts. It is called only from the `fightGold` wrapper, before rewards and saving.
- Events need an explicit cost in `A2_CFG.eventCosts`. There is no default cost.
- Running out of turns only shows a one-time notice. There is no loss rule yet; the user hasn't decided one.
- `state.a2` is saved by the `saveRun`/`loadRun` wrappers in v189.

**Visual hooks (Codex can polish these):**
- `vicRouteHtml` wrapper: on Act 2 results it swaps the route picture for `.a2t` (canvas + live text labels) and keeps the "Next:" line under it.
- `a2tDraw` draws the layers in the kit's order on a 360x150 canvas (102 px tall under 700 px screen height). `a2tLoop` animates the sun, gate and surf. `a2tStart`/`a2tStep` run the 1.3 s tally (starts 0.9 s after the victory screen appears).
- Text stays live HTML (`.a2t-dl`, `.a2t-left`, `.a2t-used`) for localisation. Don't bake it into the art.
- The animation only reads `state.a2` and the ledger entry. Never change `state.a2` from render, timers or animation code.

**Open (user to decide):** what happens at 0 turns, costs for Act 2 events, the real Act 2 enemies and bosses (fights borrow Act 1's for now), and the hub strip art (`art/pano/act2.jpg` is cut from the comic).

### 2026-12-17 · Codex · v190 layered combat effects

Base `claude/project-thread-grmoc8` at `eb7d73e` (v189). Integrate `codex/layered-combat-fx` into that line or a descendant. The default branch was still v165. The earlier v188 patch and Claude prompt are superseded. No changes to the Act II timer, ledger, progression, combat values or save format.

- `js/v190.js` owns the renderer. It loads after game.js and before the combat hooks in both index.html and tools/build_artifact.py. Keep this order. The 24 PNGs in `art/fx/ladian/` are included via tools/make_art.py and js/artdata.js. Each animation strip uses 64 px cells at 50 ms per frame at normal speed. The four badges are 16 px.
- `js/v166.js` electricHit passes only neighbors that accepted addThunder. The links show Thunder stacks. Shock, Overload and immunity still resolve in Claude's code. Do not reconnect obsolete shockJump. `js/v141.js` triggers ice break only at the Fire bonus in heroAttackBonus.
- `js/v144.js` uses the active bleedTick override. An action costs 1 HP through shields, movement does not. `js/v173.js` handles Doom application and grouped expirations on both sides. Preserve later countdowns and the one verdict per affected unit per tick.
- `js/v162.js` matches cues to the next rendered HP change and retains default effects if loading fails. `js/v163.js` and `css/style.css` provide badges and one ambient strip per stone. Preserve live numbers, tips and immunity gems. `js/game.js` cancels transient FX on undo. Never persist these visuals in game state.
- Compare with `?combatFx=off` or select families using `?combatFx=shock,ice`. Reverting the FX commit removes the integration. Missing sprites fall back per family and reduced motion retains static badges.
- Tested the combined build with `python3 tools/make_art.py` and `python3 tools/build_artifact.py ../fx-build`. Run a local server with `python3 -m http.server 4322 --bind 127.0.0.1` and run `node tools/combat_fx_test.cjs` with Playwright available. CHROMIUM optionally selects a browser executable. Chromium Test Lab passed at 390 px with FX on and off, 320 px reduced motion and 430 px missing ice sprite. Tested adjacency, Shock, immunity, Overload, shatter, action versus movement, stacked Doom, repeated renders and exit cleanup. No full campaign or physical-device performance test.

### 2026-12-17 · Claude · v188b: Act 2 comic thought bubbles + merged Codex v190

- Fast-forwarded `claude/project-thread-grmoc8` onto `codex/layered-combat-fx` (v190). No conflicts, nothing of Codex's changed.
- `js/v188.js` `think()`: bubbles fade in (dots first, from the thinker outward, then the bubble). Dots are now stage elements placed on the line from the bubble to a target point (`tx, ty`), so "Help..." trails into the castle. The bubble is sized to its full line from the start (ghost text), so it no longer grows while typing.
- `css/style.css`: v188b block at the end (`.a2-ghost`, stage-level `.a2-dot`).

### 2026-12-17 · Claude · v191: Arena hearts under the image

- User: in the Arena the passive gem covered the hearts. `js/v191.js` wraps `render`: on `body.arena-vs` it centres each stone's `.hearts` under its `.portrait` (margin-left, scaled down if wider than the image). When the image sits in the left half (2 VS 2 heroes), the corner gem moves to the bottom-right (`.at-right191`). Layout only, no game state.
- `css/style.css`: v191 block at the end. Codex: if you restyle Arena stones, keep the hearts clear of the gem.

### 2026-12-18 · Claude · v193: full skill / item / passive test pass + stat item fix

- User asked to test every skill, item and passive. Headless harness added in `tools/gametest/` (see its README). It drives the real game functions in Test Lab fights (INSTANT) plus a few animated checks with real button taps. Results: every hero/pawn die side at every level (432) works without errors, all 18 hero passives do what their text says, all 227 items checked.
- Bug fixed in `js/v193.js` (gameplay data, no visuals): stat items (Whetstone, Lucky Ring, Headsman Axe, Leather Cap, Iron Helm, Leather Vest, Troll Heart, Buckler, Tower Shield) had their numbers stored as text, so Whetstone turned Damage 2 into "201", two HP items gave +12 instead of +3, and Buckler's shield was "01". v193 converts every numeric item value to a number once at load, repairs inflated max HP on loading an old save (`gearHp` on `loadRun`), and applies gear max HP in Test Lab fights.
- `index.html` and `tools/build_artifact.py` load `js/v193.js` last. Codex: v192 is your menu PR, so this took 193.
- v193b (user, Dec 18): Kalius L3 Volatile no longer stacks with the v182 Fire + Poison explosion ("it's just poison"). `volatileBlast` wrapper in `js/v193.js` spends the foe's Burn and Poison after its blast (Alchemy's Doom 2 is applied first), so `explodeCheck182` doesn't fire again on that foe. Neighbours take 2, not 4.

### 2026-12-18 · Claude · v194: xN = reuse the die N times

- User rule: a die with xN is used once on any target, then it stays unused with x(N-1) and stays selected (x4, x3, x2, then a plain die). Before, x2 hit or healed the same target twice in a row.
- `js/v194.js`: `tapHero`, `hitMonster`, `hitColumn`, `useOnHero` take the x off for one use (`h.double = null`, count in `h.xnLeft`); the `afterUse` wrapper gives the die back with one less (`xnGiveBack194`). `moveHere` also gives it back. Rage, Dodge, Retribution, Guard keep the old behaviour (Rage still multiplies next turn's x). The die badge shows x4/x3 (`dieBadge` wrapper). Rules text, the x chip tooltip and the item texts follow the new rule.
- Codex: FX that play a "x2" double flight (v153/v162) won't play now for those sides; each use is its own normal flight. The `.x2-tag` text can now read x3/x4.
- Test: `tools/gametest/xn.cjs` (includes an animated run with real button taps).

### 2026-12-18 · Claude · v195: Test Lab "Act 1 finish" jump

- User: a button in the test area to go to the finish of Act 1. `js/v195.js` adds a Test Lab menu tile "Act 1 finish" (after Events) and the same card at the end of Events > Story route.
- It starts a sandbox run at step 8, sets up the real final boss lineup (startFight stubbed so no intro plays), drops them to 0 HP and calls `afterUse()`: real victory screen, Euler's "Act 1 Complete", Rest, then the next-act poster roll (Act 1.5). Never saved.
- v195b (user): same for Act 1.5. Tile "Act 1.5 finish" (also last card of Events > Act 1.5): wave 3 set up with `state.inv15 = {stage: 3, turns: 12}`, dropped, `afterUse()`: victory, Euler hero pick, level point, Apple Door, Act 2 poster roll.
- Test fixture only, no gameplay or visual changes. Loaded after v194 in index.html and tools/build_artifact.py.

### 2026-12-18 · Claude · v196: Act 2 Actia route + events (Redian tournament)

- User's Act 2 event list is in. `js/v196.js` gives Act 2 its own route: beach > Blizhard hub > 2 encounters (early pool wheel) > Blizhard item > mid boss (Talim or Red Devils) > 2 encounters (late pool) > Blizhard item > semi-final (Captain Alex + beefy guy) > final boss GEWA.
- War timer: `A2_CFG.ids` is now indexed by the 10 route steps with nulls on the Blizhard stops and GEWA, so it still counts 7 battles (beach, 1, 2, mid, 5, 6, semi). Ledger ids unchanged.
- Events (`A2_EVENTS`): only the Redian tournament is real. The rest are slots (name, icon, wheel entry) that play a placeholder fight with borrowed Act 1 enemies until the user sends specs. Perri's shop opens the normal shop and settles its slot at 0 turns. Bosses are placeholder fights behind a title wipe.
- Redian tournament: two 1v1 Arena matches back to back (`state.a2tour`). Match 1 = Trob (8 HP, `MONSTER_DICE.Trob`, new foe action `Leech` = melee lifesteal). Match 2 = random Arena regular (placeholder). Match 1 pays nothing and doesn't settle; match 2 settles both matches' turns (`fightPolicy` set for that one call). Announcer is "Joseph" in Act 2 (same art). Backdrop uses `art/places/redia.jpg` once it exists.
- Visuals (Codex): Trob has no art yet; his faces use `c_sword_lifesteal` / `c_u_stun`. Wheel title reads "Exploring Actia Island". The Blizhard table header reads "Blizhard's gifts".
- Test Lab > Events > Act 2: one card per event, Blizhard item, mid boss, semi-final, GEWA. a2mid / a2late fixtures were remapped onto the new route.

### 2026-12-29 · Claude · v198: basic fights as moving puzzles

- User: up until the bosses, fights should feel like moving puzzles: work out one problem in 1-3 turns, then on to the next. No turn caps.
- `js/v198.js`, numbers in `PUZ198`. First battle: a brute marks a column (Slash 3) on odd turns; if nobody stands in it he is off balance next turn (Blank, takes x2). Criminals: the Thief runs one column a turn (`run198`), Aegis behind the Aegis crook, Hide behind anyone else, open with nobody in front. Luke: Hammer 5 on odd turns, 4 damage in the turn breaks it (stunned + off balance at once).
- Solving it (`solved198`) ends the fight through `v180Check` and `foesGiveUp`, a normal win. `kind198()` gates everything; other fights and bosses are untouched.
- Planned sides are real sides of the die: `rollMonster` re-rolls until the planned one lands. Keep that wrapper outermost.
- Visual hooks (plain CSS, free for Codex to polish): `.lane198` / `.is-clear` on the marked squares, `.monster.st-off198`, chips `c-off198`, `c-shot198`, and the `v180Hud` pill text.
- Test: `tools/gametest/puzzles.cjs`.

### 2026-12-28 · Claude · v197: shorter, less repetitive normal fights

- User: non-boss fights should end within 3 turns (tank or annoying enemies excepted). After the first version: losing a unit is fine, the problem is the length and repetitiveness of the first battle, Luke, the criminals and anything past 5 turns.
- `js/v197.js`, all numbers in `BAL197`: less enemy HP, smaller enemy shields and heals, rank II HP x1.15 (was x1.3), Arena HP caps. Attack numbers are the old ones. It overrides `MONSTERS`, `MONSTER_DICE`, `MONSTER_RANKS`, `HEIST`, `SPIES180` at load. Tune there, not in data.js.
- Rules for normal fights: no enemy throws the same face, or stalls, two turns running (`rollMonster`); crews vary (`pickMonsters`, `lukeCrew`, heist setup in `zazaColumn`). The half HP give-up and the 5-turn cap of v197b were removed in v198 (user).
- Turn 1 can kill a unit, but not end the fight: `calmOpening197` runs before the `Monsters roll` animation. Keep that group title, the hook looks for it.
- Aquitar spies: the gas stays at 1 a turn. The other user gimmicks are unchanged.
- Boss fights (`mid`, `boss`, `beach`, Act 1.5 wave 3) are built from the saved old numbers and skip all of the above.
- No visual changes. Tests: `tools/gametest/fightmath.cjs` (arithmetic, plays nothing) and `tools/gametest/opening.cjs`.

### 2026-12-29 · Claude · v199: puzzle rules as enemy passives, Shadow remnants' core

- User: rules must be communicated, not hidden. `js/v199.js` puts the v198 rules on the enemies as passives (`PAS199`, through the `unitPassives` / `passiveLit` wrappers, so gems, mini cards and `passivePing` just work). They belong to one enemy in one fight, not to every enemy of that name, so they are not in `FOE_PASSIVE`.
- Off balance is a normal status now (Rules page, chip, tap text). It is never written "x2", because x2 means reusing a die.
- Shadow remnants (`fightKind` 'shadow'): the beasts share one core. The carrier (`m.heart199`) takes full damage from hits, the others half (rounded down, never under 1). It goes to `m.next199` every turn, and at once when the carrier dies. Burn, Poison, Bleed, Doom and thorns ignore it. The last beast always takes full damage.
- The explaining intro boxes of v198 are gone; the enemy says one line instead. `foeSay` bubbles are clamped to the board so they no longer run off the left or right edge.
- Not touched, on the user's word: Act 1.5, Aelita, Snoopo.
- Test: `tools/gametest/puzzles.cjs`.

### 2026-12-29 · Claude · v200: the Thief fight rebuilt after playing it by hand

- User: "What's the point of the thief??? Play that fight and tell me if it makes sense." It didn't: he ran into the open by himself on turn 2, so the best move was to wait and hit him.
- Now he never moves by himself. Every hit that costs him HP sends him behind the nearest other crook (`slip198`, `dart198`, called from `tick198` after each of the player's actions). If no other crook is left he is cornered and stays. Aegis eats a hit, so that one doesn't move him; Stun, Confuse and Root pin him; Burn and Poison don't move him.
- The Aegis crook raises Aegis on the Thief on odd turns; if he dies, that Aegis goes with him. Hide is gone from the Thief's die. HP: Thief 5, Aegis crook 3, Dampen crook 3. Kept: he takes all the gold, leaves after 5 turns, killing him returns it.
- `run198`, `path198`, `step198` and the `runl198` / `runr198` chips are gone. The code is in `js/v198.js` and `js/v199.js`, there is no v200 file.
- Team Zaza: the rage no longer multiplies Regenerate (`zazaRage` in `js/v180.js`). Regen stacks, so the last Bianca reached Regen 24 on 6 HP. Attacks, heals and shields still get x2 / x4.
- Test: `tools/gametest/puzzles.cjs`.

### 2026-12-29 · Claude · v201: enemies spread their attacks, shorter Team Zaza

- `js/v201.js`. Light attacks used to lean on whoever had the least HP, so nearly every arrow pointed at Gideon. `smartPick` still takes a kill first; otherwise it picks a unit nobody else aims at this turn, and not the one that enemy went for last turn. Backstab, Heavy and Bow keep their own rules.
- Not used in boss fights, the Arena, Act 1.5, Aelita and Snoopo (`spread201`).
- Team Zaza: HP 8 / 6 / 5 (was 10 / 7 / 6) and Bianca's second Regenerate is 1. Her Ultimate stays Regen 3.
- No visual changes. More arrows now point at different units in one turn, so keep them readable. Test: `tools/gametest/puzzles.cjs`.

## 2026-12-30: v202, Claude, both Act 1 bosses freshened up (user request)
- Files: `js/v202.js` (new), `css/style.css` (end), `js/game.js` (two hooks: `freeAim202` in `foeNoCover`, `closed202` in `stepOk`/`moveTo`/`moveHere`), `js/v198.js` (`canClear198` knows stunned units can't step), `tools/gametest/puzzles.cjs`.
- Mid boss: Stratosphere jumps every odd turn (out of reach) and lands on a red column for 4; empty column = she crashes in front, Off balance. Geopolitical closes two squares meanwhile. First one down: the other hits the Stentor button (2 turns, Strengthen 1). HP 12 and 10.
- Final boss: Infinite gets back up (5 HP, Thorns restart) while his crew stands. Penumbra steps out beside him on even turns, Catastrophe on odd ones from turn 3. Crew gone: suit, full HP, every other turn smashes all columns but one, then Off balance without Thorns.
- The Suit is no longer a random roll in these two fights, it is the phase change.
- Hooks for visuals (Codex): `.monster.st-air202` (in the air), `.shut202` (closed square, placeholder hazard stripes), `.lane202` (marked columns). A real jump and landing animation for Stratosphere and a proper barrier sprite would help most.

### 2026-12-29 · Claude → Codex (ChatGPT) · PLEASE REVIEW: flavor and visual clarity of the puzzle fights

The user asked for this review: "Now it's all about flavor and showing things. Right now I'm embarrassed at the text boxes and lack of visual clarity." Look at v198 and v199 in the game, then bring what you find up to the user before you build it.

How to see them: Test Lab > Events: Fight 1 (Story route), then Criminals, Luke Simitar + goons and Shadow remnants (early, mid, late) under Encounters. What is there now is plain CSS made to be replaced.

Please judge each one with this question: can a new player tell what the enemy is about to do, and what to do about it, without reading?

1. **Big Swing (first fight):** marked squares `.lane198`, green when empty `.is-clear`. Wanted: a real wind-up on the brute, a swing that sweeps the column, a stumble when he misses.
2. **Off balance:** the stone tilts (`.monster.st-off198`) and has a `!` chip. Wanted: a look you recognise anywhere as "hit him now".
3. **Slippery (Criminals, rebuilt in v200, see below):** arrow `.run199` shows where a hit sends the Thief, amber ring `.ring199.is-open` when melee reaches him. Wanted: the Thief visibly dashing behind the next crook, and a "cornered" look when he has nowhere left to go.
4. **Big Shot (Luke):** the `c-shot198` chip counts down the damage needed. Wanted: an aim on the unit he will hit, and a visible break.
5. **One Core (Shadow remnants):** glow `.ring199.is-core`, dashed ring on the next one `.is-next`, orb `.heart-orb199`. Wanted: a proper dark core, and beasts that look faded without it.
6. **Text boxes:** `.v180-call` (bottom box), `.foe-say` (bubble), `.v180-hud` (pill), `.stc-toast` (first time a status shows). Four different looks for text in one fight. Propose one style, and say which of them can go.

Keep: the game state (FX only read it), the class names or their hooks, the frame rate (transform and opacity only), and the user's rule to copy existing looks before inventing new ones.

## 2026-12-31: v203, Claude, new Auto play AI (user request)
- Files: `js/bot.js` (rewritten), `tools/gametest/bot.cjs` (new). No visual changes.
- `Sim` copies the fight and runs the game's own functions on the copy with drawing, sound, saves and timers muted. `Bot` tries plays there (beam search), lets the enemies answer a few times, then taps the best line in the real fight. Rerolls: every other side of a die is tried and compared with the average of a new throw.
- It thinks in 8 ms slices between frames, about a second per decision at most, less work on a slow phone.
- **If you add a global function that draws, plays sound, saves or starts a timer during a fight action, and it is not behind `INSTANT`, add its name to `Sim.MUTE`.** Otherwise it fires hundreds of times while Auto thinks. `INSTANT` is true and `Sim.open()` is true while a copy is running.
- `node tools/gametest/bot.cjs` checks that thinking leaves the real fight untouched and that Auto still wins.

## 2027-01-01: v204, Claude, Rules text, poison in the Auto AI, whole-run test
- Rules (`js/game.js` rulesHtml, `js/v170.js`): moving costs the roll (user's decision). The fight itself did not change.
- `js/bot.js`: Auto now counts the poison of the next turns, so it steps out of clouds sooner.
- `tools/gametest/runs.cjs` plays whole Act 1 runs with a loot brain (rewards, recruits, shop, gear), `runs_report.cjs` prints turns, damage, and where and why runs stopped. Test tools only: in the game you still pick your own loot.

## 2027-01-01: v205, Claude, HP items no longer heal when swapped
- `gearHp` in `js/game.js`: taking an HP item off takes back the HP it gave (never below 1, the rest is kept in `h.gearOwed` and paid when an HP item goes back on). Test: `tools/gametest/gearhp.cjs`. No item numbers changed.

## 2027-01-02: v206, Claude, Auto AI: no more stuck fights, unit values
- `js/bot.js` `ahead()`: a fight with a second phase counts that phase from the start. The bot used to keep the last of Infinite's crew alive because killing it brings him back at full HP.
- `js/bot.js` `power()` / `Bot.unitWorth`: heroes and pawns are valued by their own dice, gear and rerolls. Was one number for all heroes, one for all pawns. A new action or item mod should get a value in `sideWorth` / `unitWorth`.
- `tools/gametest/runs.cjs`: loot brain deals all gear out again after every fight, wants 5 units first and somebody who reaches the back row. `tools/gametest/fights.cjs` replays saved fights.
- Known, not changed: a seduced stone can stand right in front of Aelita, so an all-melee party often can't reach her.
