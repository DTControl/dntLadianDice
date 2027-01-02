# Game tests (headless, Playwright)

Engine-level checks for every hero die side, passive and item. They drive the real game code in a Test Lab fight
(INSTANT mode, plus a few animated checks in `real.cjs`), and never touch the saved run.

Run a static server from the repo root first: `python3 -m http.server 4322 --bind 127.0.0.1`

- `node sides.cjs [heroKey,...]` every side of every unit at every level, used for real; writes sides.json to the temp dir.
- `node passives.cjs [testName]` one scenario per passive (Foresight, Hex Echo, Iron Hide, Thorns, ...).
- `node items_run.cjs [itemKey,...]` every item: start-of-fight stats, changed faces, and the changed side used vs. without the item.
- `node itemtests.cjs [testName]` targeted scenarios for items with triggers (Encore Medal, Echo Deck, Doom items, ...).
- `node special.cjs` Suit, Bloodsuck, Encore, Operate, Move, Undertow, Rewrite x2.
- `node real.cjs` Kichiro Boost cards and Gideon curse/ult with animations on, tapping the real buttons.
- `node doom.cjs` Weaken -> Doom level -> 10 damage after 5 turns, and Cursed Thunder.
- `node fightmath.cjs [port] [openings]` per fight: enemy HP, our expected damage, turns to win, and what the opening roll could kill. Arithmetic only.
- `node opening.cjs [port]` v197: boss numbers unchanged, spies' gas, enemy turn and crew variety, and three animated fights through turn 1.
- `node runs.cjs [port] [runs] [seed] [out.jsonl]` v204: whole Act 1 runs by the Auto AI with a loot brain, then `node runs_report.cjs out.jsonl` for the numbers.
- `node gearhp.cjs` v205: HP items never heal when taken off, put back on or passed around.
- `SNAP=s.jsonl node runs.cjs ...` also saves every fight as it starts; `K=boss,typhon node fights.cjs s.jsonl 2` plays those same fights again with the bot you have now (v206). Far less noise than whole runs when you change js/bot.js.
- `node bot.cjs [port] [fights] [kinds]` v203: the Auto AI leaves the real fight untouched while it thinks, wins the Act 1 fights and never gets stuck.
- `node puzzles.cjs [port]` v198: the rules of the three puzzle fights (first battle's big swing, the Thief's run, Luke's big shot), and that nothing else is capped.
