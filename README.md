# LadianDice

A mobile dice roguelike for the DnT crew. Plain HTML/CSS/JS, no build step, no installs. Open `index.html` in any browser (phone or desktop) and play.

## Prototype 0.1: dice combat

What works now:

- Two random monsters, **A** and **B**, picked from a pool. Each shows its intent (who it will hit and for how much) before you act.
- Five heroes. Each rolls a die: d6, some with a bonus, and **Hero 5 rolls a d10**.
- Tap dice to keep them, reroll the rest (2 rerolls per turn).
- Tap **Attack**, then tap a die and a monster to deal that much damage. HP bars drop.
- Dice physically tumble in 3D and land one after another. A brass badge on the die shows the total when bonuses or extra rolls add to it.
- **Items** button opens the bag: 3 Health Potions per run (heal one hero for 5, no die spent), plus a list of equipped items.
- **End turn**: monsters hit back. Win a fight → next fight with tougher monsters. Lose everyone → new run.

## The four spins, and where they live in the code

| Spin | Status in 0.1 | Where |
|---|---|---|
| **1. Dice types, extra rolls, bonuses** | Working. Dice are data (`DICE`). Rolls go through one modifier pipeline: `bonus`, `extraRoll`, `explode`. The die shows the math (e.g. `6+3+1`). Hero 4's d6 explodes on a 6, Hero 1 and 3 have +1. | `js/data.js`, `js/dice.js → rollWithMods()` |
| **1b. Items are game changers** | One item working: **Twin Fang** on Hero 2 rolls the die twice. Items carry the same modifiers as heroes, so a big item is just a big modifier. | `js/data.js → ITEMS` |
| **2. Dead heroes stay dead** | Working. A dead hero becomes a tombstone and stays dead for the rest of the run. Living heroes heal between fights. Revive events are not built yet. | `js/game.js → startFight(), endTurn()` |
| **3. Frontline / backline** | Working. Monsters target the frontline first. Backline only gets hit once the frontline is gone. | `js/game.js → pickTarget()` |
| **4. Party up to 12 (6 + 6)** | Layout ready: both rows show 6 slots, empty ones dashed. Adding heroes is just adding entries to the party. No recruit event yet. | `js/data.js → ROW_SIZE`, `js/game.js → rowHtml()` |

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
js/data.js      dice, heroes, items, monsters (edit this to tune the game)
js/dice.js      roll math
js/game.js      turn flow + rendering
```
