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
