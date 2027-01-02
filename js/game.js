// LadianDice — game state, turn flow and rendering.
// Fight: formation -> turns until someone wins.
// Turn: monsters throw and declare who they'll hit -> you roll -> keep/reroll (2 rerolls, heroes only)
//       -> use each side in any order -> end turn -> monsters hit.
// Run: title -> act intro -> the act's route (3 fights + event + shop, mid boss, 2 fights, final boss) -> next act.
// Act 1 = LadTown. Gold buys items in the shop; events are cards with choices (Events tab).
// Start = Laedina + 2 starter pawns. After each won fight: pick 1 of 3 rewards.
// The party ("heroes" in the code) holds heroes, special pawns and pawns.

const state = {
  screen: 'title',    // title | map | battle | heroes | collection | settings
  route: [],          // this act's nodes in order: Fight | Event | Shop | Mid boss | Boss
  step: 0,            // index of the next node on the route
  gold: 0,
  shop: null,         // [{ key, sold }] while in a shop
  event: null,        // { id, stage: card | pick | sell, items } while on an event card
  intro: null,        // act number whose intro card is showing
  skipMid: false,     // the Snoopo Brothers' ride: skip this act's mid boss
  reward: [],         // consumable keys offered after a fight
  notice: null,       // { title, text, icon, then } a message on the map
  boss: false,        // this fight is the act's boss
  chosen: {},         // "act:fight" -> hero choice already made
  fight: 1,           // fights in the whole run (drives monster scaling)
  act: 1,
  fightInAct: 1,
  turn: 1,
  phase: 'map',       // map | formation | intent | rolling | assign | won | choose | reward | lost | victory
  choice: [],         // hero keys offered in a "choose a hero" event
  fallen: [],         // dead from earlier fights (they leave the board, and stay dead)
  hidden: new Set(),  // unit ids whose die is still in the tray / in the air
  heroes: [],
  monsters: [],
  rerolls: REROLLS_PER_TURN,
  rolling: false,     // dice are in the air
  selected: null,     // hero id whose side is picked for use
  moving: null,       // hero id that skips their die to move (swap places) instead
  hits: {},           // unit id -> damage taken (for the flash)
  heals: {},          // unit id -> HP healed (for the flash)
  bag: {},            // consumable id -> count
  ui: null,           // null | 'bag' | { card: heroId }
  using: null,        // consumable id waiting for a target
  spot: null,         // Set of unit ids whose dice are being thrown right now (they flash)
  undo: [],           // snapshots taken before each action this turn (Undo)
  anim: false,        // an attack is flying: ignore taps until it lands
  log: [],
};

const $app = document.getElementById('app');
// Static skeleton: the dice tray must never be re-rendered, or its 3D canvas would reset.
$app.innerHTML = `
  <section class="pano" id="pano"><div class="pano-img" id="panoImg"></div><div class="pano-walker" id="panoWalker"></div><header class="top hud" id="top"></header></section>
  <section class="board">
    <div class="field">
      <section class="monsters" id="monsters"></section>
      <section class="tray-box" id="trayBox"><section class="tray" id="tray" aria-label="Dice tray"></section><div class="side-hero" id="sideHero" aria-hidden="true"></div><div class="tray-acts" id="trayActs"></div></section>
      <div class="party" id="party"></div>
    </div>
    <footer class="controls" id="controls"></footer>
  </section>
  <p class="hint-bar" id="hint"></p>
  <svg class="aims" id="aims" aria-hidden="true"></svg>
  <div id="screen"></div>
  <div id="evs" class="evs"></div><div id="jacha" class="jacha"></div><div id="snoopo" class="snoopo"></div><div id="luke" class="luke"></div>
  <div id="teamScr" class="team-scr"></div>
  <div id="overlays"></div>`;
Tray.init(document.getElementById('tray'));
document.getElementById('tray').insertAdjacentHTML('beforeend', '<div class="tray-lineup" id="lineup"></div>');
Tray.preload(Object.keys(ART_DATA).filter(k => k.startsWith('art/dice/')).map(art));
let INSTANT = false; // tests: skip all animation

const $ = id => document.getElementById(id);
// Real portraits for monsters that have art (the rest keep their pixel stand-ins).
Object.assign(MONSTER_ART, {
  'thief': 'art/monsters/thief.jpg', 'criminal (knight)': 'art/monsters/criminal_knight.jpg', 'criminal (ranger)': 'art/monsters/criminal_ranger.jpg',
  'criminal (caster)': 'art/monsters/criminal_caster.jpg', 'corrupted guard': 'art/monsters/corrupted_guard.jpg', 'luke simitar': 'art/monsters/luke_simitar.jpg',
  'vod blod': 'art/zaza/vod_blod.jpg', 'vestia': 'art/zaza/vestia.jpg', 'bianca': 'art/zaza/bianca.jpg',
  'rogart': 'art/arena/rogart.jpg', 'riegar': 'art/arena/riegar.jpg', 'ricardo eduardo': 'art/arena/ricardo_eduardo.jpg', 'transmogar': 'art/arena/transmogar.jpg', 'criminal (assassin)': 'art/monsters/criminal_assassin.jpg',
  'geopolitical': 'art/monsters/geopolitical.jpg', 'stratosphere': 'art/monsters/stratosphere.jpg', 'stentor l2': 'art/monsters/stentor_l2.jpg',
  'infinite': 'art/monsters/infinite.jpg', 'catastrophe': 'art/monsters/catastrophe.jpg', 'penumbra': 'art/monsters/penumbra.jpg', // v144 (user)
});
// Full-body portraits (like a hero's card art): the monster's card and its panel in the tray when it rolls (user, v98).
const MONSTER_CARDS = { 'vod blod': 'art/zaza/vod_blod_full.jpg', 'vestia': 'art/zaza/vestia_full.jpg', 'bianca': 'art/zaza/bianca_full.jpg', 'geopolitical': 'art/monsters/full/geopolitical.jpg', 'stratosphere': 'art/monsters/full/stratosphere.jpg', 'stentor l2': 'art/monsters/full/stentor_l2.jpg', 'luke simitar': 'art/luke/full.jpg', 'rogart': 'art/arena/rogart_full.jpg', 'riegar': 'art/arena/riegar_full.jpg', 'ricardo eduardo': 'art/arena/ricardo_eduardo_full.jpg', 'transmogar': 'art/arena/transmogar_full.jpg',
  'infinite': 'art/monsters/full/infinite.jpg', 'catastrophe': 'art/monsters/full/catastrophe.jpg', 'penumbra': 'art/monsters/full/penumbra.jpg' }; // v144
// Where the face is in each full-body card, as [x, y] fractions (Claude's eye, v126). The roll area crops these
// to whatever shape the panels have; object-position at the face keeps the face inside the crop for any count.
const FACE_FOCUS = {
  'art/heroes/akuma/pre_art.jpg': [.45, .10], 'art/heroes/balasar/pre_art.jpg': [.44, .3], 'art/heroes/baltus/pre_art.jpg': [.52, .4], blizhard: [.5, .28], coconia: [.45, .22], 'art/heroes/dundee/pre_art.jpg': [.4, .19],
  'art/heroes/edgar/pre_art.jpg': [.42, .5], 'art/heroes/gideon/pre_art.jpg': [.45, .22], grey: [.45, .28], 'art/heroes/kalius/pre_art.jpg': [.55, .21], 'art/heroes/kichiro/pre_art.jpg': [.4, .15], 'art/heroes/laedina/pre_art.jpg': [.45, .29],
  lukesimitar: [.45, .22], noir: [.55, .22], paleturquoise: [.42, .38], 'art/heroes/rodrik/pre_art.jpg': [.45, .22], 'art/heroes/stinger/pre_art.jpg': [.48, .27],
  'art/heroes/stinger/pre_art_l2.jpg': [.64, .38], 'art/heroes/stinger/pre_art_l3.jpg': [.42, .21], 'art/heroes/balasar/pre_art_l2.jpg': [.39, .2], 'art/heroes/balasar/pre_art_l3.jpg': [.4, .22],
  'art/heroes/akuma/pre_art_l2.jpg': [.35, .18], 'art/heroes/akuma/pre_art_l3.jpg': [.47, .36], 'art/heroes/laedina/pre_art_l2.jpg': [.45, .28], 'art/heroes/laedina/pre_art_l3.jpg': [.5, .2],
  'art/heroes/gideon/pre_art_l2.jpg': [.5, .37], 'art/heroes/gideon/pre_art_l3.jpg': [.53, .26],
  // v135 L2/L3 cards (user); Kalius's old L1 card is his L2 now
  'art/heroes/baltus/pre_art_l2.jpg': [.45, .42], 'art/heroes/baltus/pre_art_l3.jpg': [.62, .22], 'art/heroes/edgar/pre_art_l2.jpg': [.5, .2], 'art/heroes/edgar/pre_art_l3.jpg': [.55, .3],
  'art/heroes/kichiro/pre_art_l2.jpg': [.55, .18], 'art/heroes/kichiro/pre_art_l3.jpg': [.55, .13], 'art/heroes/rodrik/pre_art_l2.jpg': [.4, .38], 'art/heroes/rodrik/pre_art_l3.jpg': [.42, .33],
  'art/heroes/kalius/pre_art_l2.jpg': [.4, .22], 'art/heroes/dundee/pre_art_l2.jpg': [.62, .33], 'art/heroes/dundee/pre_art_l3.jpg': [.65, .27], 'art/heroes/kalius/pre_art_l3.jpg': [.5, .22],
  'art/luke/full.jpg': [.45, .22], 'art/snoopo/horse.jpg': [.5, .22],
  'art/zaza/vod_blod_full.jpg': [.45, .17], 'art/zaza/vestia_full.jpg': [.4, .2], 'art/zaza/bianca_full.jpg': [.45, .22],
  'art/monsters/full/geopolitical.jpg': [.35, .39], 'art/monsters/full/stratosphere.jpg': [.51, .31], // v144: new Ladian16 cards
  'art/monsters/full/infinite.jpg': [.5, .36], 'art/monsters/full/catastrophe.jpg': [.24, .44], 'art/monsters/full/penumbra.jpg': [.53, .2], 'art/monsters/full/tops.jpg': [.46, .18],
  regicide: [.51, .18], lancerionjackhaid: [.74, .35], mercuriusaurelius: [.36, .27], rikathatcher: [.57, .2], thermodynamics: [.52, .15], acepikestorm: [.5, .3], 'art/monsters/full/stentor_l2.jpg': [.5, .25], 'art/arena/rogart_full.jpg': [.45, .36], 'art/arena/riegar_full.jpg': [.49, .36], 'art/arena/ricardo_eduardo_full.jpg': [.53, .31], 'art/arena/transmogar_full.jpg': [.48, .37],
  // Ladian 16 Codex cards (user, Dec 9): L1 by key, L2/L3 by path. The pre-Ladian 16 cards keep their old focus under pre_*.
  akuma: [0.55, 0.09], 'art/heroes/akuma/art_l2.jpg': [0.45, 0.12], 'art/heroes/akuma/art_l3.jpg': [0.5, 0.33],
  balasar: [0.45, 0.2], 'art/heroes/balasar/art_l2.jpg': [0.5, 0.15], 'art/heroes/balasar/art_l3.jpg': [0.55, 0.25],
  baltus: [0.42, 0.43], 'art/heroes/baltus/art_l2.jpg': [0.55, 0.45], 'art/heroes/baltus/art_l3.jpg': [0.45, 0.33],
  dundee: [0.55, 0.3], 'art/heroes/dundee/art_l2.jpg': [0.55, 0.2], 'art/heroes/dundee/art_l3.jpg': [0.5, 0.25],
  edgar: [0.45, 0.48], 'art/heroes/edgar/art_l2.jpg': [0.4, 0.25], 'art/heroes/edgar/art_l3.jpg': [0.5, 0.25],
  gideon: [0.55, 0.22], 'art/heroes/gideon/art_l2.jpg': [0.55, 0.25], 'art/heroes/gideon/art_l3.jpg': [0.5, 0.25],
  kalius: [0.5, 0.27], 'art/heroes/kalius/art_l2.jpg': [0.4, 0.27], 'art/heroes/kalius/art_l3.jpg': [0.45, 0.18],
  kichiro: [0.4, 0.24], 'art/heroes/kichiro/art_l2.jpg': [0.45, 0.2], 'art/heroes/kichiro/art_l3.jpg': [0.6, 0.2],
  laedina: [0.58, 0.28], 'art/heroes/laedina/art_l2.jpg': [0.45, 0.3], 'art/heroes/laedina/art_l3.jpg': [0.45, 0.3],
  rodrik: [0.52, 0.3], 'art/heroes/rodrik/art_l2.jpg': [0.5, 0.32], 'art/heroes/rodrik/art_l3.jpg': [0.45, 0.37],
  stinger: [0.55, 0.21], 'art/heroes/stinger/art_l2.jpg': [0.55, 0.4], 'art/heroes/stinger/art_l3.jpg': [0.5, 0.12],
};
function faceFocus(path) {
  path = artSwap(path);
  const m = path && path.match(/^art\/heroes\/([^/]+)\/art\./);
  const f = FACE_FOCUS[path] || (m && FACE_FOCUS[m[1]]);
  if (!f) return '';
  // a wide roll panel shows about 30% of a card's height: aim so the face sits 40% down that band (below the top fade)
  const y = Math.max(0, Math.min(1, (f[1] - 0.4 * 0.3) / 0.7));
  return ` style="object-position:${Math.round(f[0] * 100)}% ${Math.round(y * 100)}%;--fy:${f[1]}"`;
}
const foeCardArt = m => MONSTER_CARDS[(m.suit ? STENTOR_SUIT.name : m.name).toLowerCase()] || null;
const short = h => h.tag;
let pawnCount = {};

// A party member: a hero at one level, or a pawn, with their own HP and row.
// Pawns can appear many times, so they get a number ("SGE Recruit 2") or, for SGE skirts, a name.
function makeMember(heroKey, level, row, items = [], pos = null) {
  const def = HEROES[heroKey];
  const lv = def.levels[level];
  const pawn = def.category !== 'Hero';
  const n = pawn ? (pawnCount[heroKey] = (pawnCount[heroKey] || 0) + 1) : 0;
  const look = def.pics ? sgeLook(def) : null;
  return {
    id: n ? `${heroKey}${n}` : heroKey, hero: heroKey, level, category: def.category, pawn,
    name: look && look.name ? look.name : n && !((def.category === 'Special pawn' || def.group === 'Ladian') && n === 1) ? `${def.name} ${n}` : def.name, nick: look && look.nick || null, tag: n ? `${def.tag}${n}` : def.tag, role: def.role,
    die: lv.die, sides: lv.sides, mods: lv.mods, maxHp: lv.hp, hp: lv.hp, row, items,
    card: def.cards && def.cards[level] || def.card || null,
    pos: pos ?? freePos(row) ?? 0,
    portrait: look ? look.img : !pawn && level > 1 && ART_DATA[`art/heroes/${heroKey}/face_l${level}.png`] ? `art/heroes/${heroKey}/face_l${level}.png` : Array.isArray(def.portrait) ? def.portrait[(Math.max(n, 1) - 1) % def.portrait.length] : def.portrait,
    dead: false, roll: null, locked: false, used: false, shield: 0, untargetable: false, wards: [], rage: false, reflect: 0, regen: 0,
    undead: def.pool === 'Undead' || undefined, // anything from Edgar's grave counts as undead (skull + aura)
  };
}

// SGE summons: a random portrait nobody in the party has yet. Each portrait carries its own name.
function sgeLook(def) {
  const taken = new Set((state.heroes || []).map(h => h.portrait));
  const free = def.pics.filter(p => !taken.has(p.img));
  const p = pick(free.length ? free : def.pics);
  return { img: p.img, name: `${p.title} ${p.name}`, nick: p.name };
}

function log(msg) {
  state.log.unshift(msg);
  state.log.length = Math.min(state.log.length, 2);
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function livingHeroes() { return state.heroes.filter(h => !h.dead); }
function livingMonsters() { return state.monsters.filter(m => m.hp > 0); }
function hero(id) { return state.heroes.find(h => h.id === id); }

// ---------- board positions: 3x3 grid (Frontline, Midline, Backline x 3 cells) ----------
const ROWS = ['front', 'mid', 'back'];
const ROW_NAMES = { front: 'Frontline', mid: 'Midline', back: 'Backline' };

// Death (user, v108, every fight): a unit that dies dazzles and phases out, then its square is simply empty.
// noteDeaths stamps the order of death (for the graveyard) and when the phase-out started (for the effect).
const PHASE_MS = 1300;
function noteDeaths() {
  const now = performance.now(); let fresh = false;
  for (const u of [...state.heroes.filter(h => h.dead), ...state.monsters.filter(m => m.hp <= 0)]) {
    if (u.diedAt) continue;
    state.deathSeq = (state.deathSeq || 0) + 1;
    u.diedAt = state.deathSeq; u.diedFight = state.fight; u.diedAct = state.act; u.diedStep = state.step; u.diedKind = state.fightKind; u.diedT = INSTANT ? -1e9 : now; fresh = true;
  }
  if (fresh && !INSTANT) setTimeout(() => state.screen === 'battle' && render(), PHASE_MS + 60); // clear the square once it's gone
}
const phasing = u => !!(u && u.diedT && performance.now() - u.diedT < PHASE_MS);
// The dead of this fight join the graveyard in the order they fell, exactly as they were (a cut or stitched die stays that way).
function buryDead() {
  noteDeaths();
  const dead = state.heroes.filter(h => h.dead).sort((a, b) => (a.diedAt || 0) - (b.diedAt || 0));
  for (const h of dead) { h.roll = null; h.diedT = null; }
  state.fallen.push(...dead);
  state.heroes = state.heroes.filter(h => !h.dead);
}
// The living own a cell; the dead only show while they phase out.
function memberAt(row, pos) { return state.heroes.find(h => !h.dead && h.row === row && h.pos === pos); }
function freePos(row) {
  for (let p = 0; p < ROW_SIZE; p++) if (!memberAt(row, p)) return p;
  return null;
}
// Put a new member in their preferred row, or the other one if it's full. False = no room.
function seat(m, row) {
  for (const r of [row, ...ROWS.filter(x => x !== row)]) {
    const p = freePos(r);
    if (p != null) { m.row = r; m.pos = p; return true; }
  }
  return false;
}
// Where a newcomer goes: back if that keeps back <= front, else front.
function newcomerRow(preferBack) {
  const c = rowCounts();
  if (preferBack) for (const r of ['back', 'mid']) if (c[r] + 1 <= c.front && freePos(r) != null) return r;
  return freePos('front') != null ? 'front' : preferBack ? 'back' : 'mid';
}

// ---------- setup ----------

// New run: pick your first hero (1 of 3) over the void, the book bursts, then Act 1's comic plays.
function newRun() {
  state.testMode = false;
  state.act = 1;
  pawnCount = {};
  state.heroes = [];
  state.fallen = [];
  state.log = [];
  state.bag = { ...STARTING_BAG };
  state.ui = null;
  state.using = null;
  state.fight = 0; state.fightInAct = 0;
  state.detour = false; if (typeof closeJacha === 'function') closeJacha();
  state.snoopoJob = null; state.zazaAt = null; state.zazaRevenge = false; if (typeof closeSnoopo === 'function') closeSnoopo();
  state.chosen = {}; state.sold = []; state.stash = []; state.dock = []; state.actStart = null; state.team = null; state.seenEvents = []; state.met = {}; state.luke = null; state.aelita = null;
  state.enc = null; state.actEndShown = null; state.typhoonAsk = false; state.tyChoice = null; state.reward = []; state.rewardTaken = null; state.rewardFrom = null; state.lukeGoons = null; state.arena = null;
  state.gold = GOLD.start;
  state.monsters = [];
  const pool = Object.keys(HEROES).filter(k => HEROES[k].category === 'Hero' && HEROES[k].levels[1] && !/^Hero \d/.test(HEROES[k].name)); // placeholder "Hero N" rows are not offered
  state.startChoice = shuffle(pool).slice(0, 3);
  state.screen = 'start'; state.phase = 'start'; state.picked = null;
  Tray.clear();
  render();
}
// The chosen hero starts alone: the act's opening scene (ACT_SCENES) hands over 2 Ladian guards.
function pickStarter(key) {
  if (state.picked || !HEROES[key]) return;
  state.picked = key;
  const melee = HEROES[key].levels[1].sides.some(sd => (sd.action === 'Damage' || sd.action === 'Colossus') && !sd.tags.includes('ranged'));
  // user (v116): a melee starter stands front-center, a ranged one mid-center so the first guard covers them
  const h = makeMember(key, 1, 'front', [...HEROES[key].items]);
  h.row = melee ? 'front' : 'mid'; h.pos = 1;
  state.heroes.push(h);
  log(`${h.name} starts the run.`);
  Sfx.reveal(true);
  if (INSTANT) return startAct();
  render();
  setTimeout(() => Cine.book(() => typeof actRoll1 === 'function' ? actRoll1(() => startAct()) : startAct()), 1900); // let the pick animation play. v159: book, then the Act 1 poster roll, then the act (its comic)
}

// ---------- the act route ----------
// Every act walks the same route (ACT_ROUTE in the Run tab): 3 fights, 1 event and 1 shop in a random order
// (always opening with a fight), then the mid boss, 2 more fights and the act's final boss.
// Small fights are random (ENCOUNTERS). Mid boss and final boss are fixed groups, never random.

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// The stops before the mid boss are open (null) until you pick them: you choose the order yourself.
function buildRoute() {
  if (storyOn()) { state.pool = []; return [...STORY_ROUTE]; } // Act 1 is the user's story route (js/ladtown.js)
  const rest = [...ACT_ROUTE.before];
  rest.splice(rest.indexOf('Fight'), 1);
  state.pool = rest; // what is left to choose from before the mid boss
  return ['Fight', ...rest.map(() => null), ...ACT_ROUTE.after];
}
// The choices for the next stop: the different kinds still in the pool, or the fixed stop.
function nextOptions() {
  const t = state.route[state.step];
  return t ? [t] : [...new Set(state.pool || [])];
}
function chooseStop(type) {
  if (!nextOptions().includes(type)) return;
  if (!state.route[state.step]) { state.route[state.step] = type; state.pool.splice(state.pool.indexOf(type), 1); }
  state.choosing = false;
  enterNode(state.step);
}
// What a fight stop will throw at you: rolled when the stop is shown, so the card can show the real enemies.
function previewFor(type) {
  const key = `${state.act}:${state.step}:${type}`;
  state.previews = state.previews && state.previews.key === key.split(':').slice(0, 2).join(':') ? state.previews : { key: key.split(':').slice(0, 2).join(':') };
  if (state.previews[type]) return state.previews[type];
  const kind = { 'Fight': 'fight', 'Mid boss': 'mid', 'Boss': 'boss' }[type];
  if (!kind) return null;
  const save = [state.fightKind, state.smallFight];
  state.fightKind = kind; if (kind === 'fight') state.smallFight++;
  const list = pickMonsters().slice(0, 6);
  [state.fightKind, state.smallFight] = save;
  return (state.previews[type] = list);
}
const NODE_LOOK = {
  'Fight':    { icon: 'swords',   name: 'Fight',    cls: 'fight' },
  'Event':    { icon: 'question', name: 'Event',    cls: 'event' },
  'Shop':     { icon: 'coin',     name: 'Shop',     cls: 'shop' },
  'Mid boss': { icon: 'skull',    name: 'Mid boss', cls: 'mid' },
  'Boss':     { icon: 'crown',    name: 'Final boss', cls: 'boss' },
};
const actNow = () => ACTS[state.act - 1] || ACTS[0];

function startAct() {
  state.route = buildRoute();
  state.step = 0;
  state.skipMid = false;
  state.fightInAct = 0; state.smallFight = 0;
  // Luke Simitar shows up at most once per run, and only when Act 1 is The Battle for Tops: decided now, for small fights 2-5.
  // Aelita Braum too: rarer, and only ever the last small fight before the mid boss. Luke never takes her slot.
  if (!state.aelita && !storyOn() && (actNow() || {}).subtitle === AELITA.arc) state.aelita = { act: state.act, fight: Math.random() < AELITA.showChance ? AELITA.fight : null };
  const taken = state.aelita && state.aelita.act === state.act ? state.aelita.fight : null;
  if (!state.luke && (actNow() || {}).subtitle === LUKE.arc) state.luke = { act: state.act, fight: Math.random() < LUKE.showChance ? pick(LUKE.fights.filter(f => f !== taken)) : null, beaten: false };
  state.choosing = false;
  state.cine = !INSTANT && typeof Cine !== 'undefined'; // no walking on while the act's intro plays
  state.actStart = null;
  toMap();
  // the act's intro: its comic when it has one, else the plain title card. The act-start event (Euler in Act 1) is
  // built underneath it right away, so the intro fades straight into her and the board never shows in between.
  openActStart();
  if (!state.cine) return;
  const done = () => { state.cine = false; if (state.actStart) evsStart(); else { render(); assembleBoard(); } };
  if (Cine.has(state.act)) Cine.act(state.act, done); else Cine.title(state.act, done);
}
// After an act's intro the board doesn't just appear: it builds itself layer by layer, each with a little pop.
function assembleBoard() {
  if (INSTANT || reduced()) return;
  const party = $('party');
  const layers = [
    [$('pano'), 'drop'], [$('top'), 'drop'], [$('monsters'), 'rise'], [$('trayBox'), 'rise'], [party, 'rise'],
    ...[...party.querySelectorAll('.slot.hero')].map(el => [el, 'hop']),
    [$('controls'), 'slide'], [$('hint'), 'rise'],
  ].filter(([el]) => el && el.offsetParent !== null);
  const FROM = {
    drop: 'translateY(-40px) scale(1.04)', rise: 'translateY(34px) scale(0.92)', hop: 'translateY(22px) scale(0.4)', slide: 'translateX(40px) scale(0.9)',
  };
  const gap = 150, t0 = 120;
  layers.forEach(([el, kind], i) => {
    const delay = t0 + i * gap;
    el.animate([
      { opacity: 0, transform: FROM[kind] },
      { opacity: 1, transform: 'translateY(-4px) scale(1.03)', offset: 0.7 },
      { opacity: 1, transform: 'none' },
    ], { duration: 420, delay, easing: 'cubic-bezier(.2,.9,.3,1.25)', fill: 'backwards' });
    setTimeout(() => Sfx.pop(i), delay + 120);
  });
  state.walkUntil = performance.now() + t0 + layers.length * gap + 450; // the party starts walking once it's all in place
  walkOn();
}
function closeIntro() { state.intro = null; render(); }

function toMap() {
  state.screen = 'map';
  state.phase = 'map';
  state.monsters = []; state.zones = {}; state.pzones = {};
  state.event = null; state.shop = null;
  Tray.clear();
  saveRun();
  render();
}

// Tap the next node on the route.
function enterNode(i) {
  i = Number(i);
  if (i !== state.step) return;
  if (storyOn()) return storyEnter(i);
  const type = state.route[i];
  if (type === 'Fight' && state.zazaAt === i) return openZazaScene(); // the Snoopo Brothers send Team Zaza after you
  if (type === 'Fight') return startBattle('fight');
  if (type === 'Mid boss') return startBattle('mid');
  if (type === 'Boss') return startBattle('boss');
  if (type === 'Event') return openEvent();
  if (type === 'Shop') return openShop();
}

// The party is full and someone wants in: pick a member to let go (they leave the run), or turn the newcomer away.
function askRoom(who, then) { state.makeRoom = { who, then }; render(); }
function letGo(id) {
  const r = state.makeRoom, h = hero(id);
  if (!r || !h) return;
  state.makeRoom = null;
  state.heroes = state.heroes.filter(x => x !== h);
  (state.sold = state.sold || []).push(h);
  state.undo = [];
  log(`${h.name} leaves the party to make room.`);
  if (state.screen === 'battle') { fixFormationAfterDeaths(); if (state.monsters.length) retarget(); }
  r.then(true);
}
function keepTeam() { const r = state.makeRoom; state.makeRoom = null; if (r) r.then(false); }
// v131 (user): true fullscreen on the phone, to judge the real proportions.
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
function toggleFullscreen() {
  const d = document.documentElement;
  if (fsEl()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
  const go = d.requestFullscreen || d.webkitRequestFullscreen;
  const fail = () => notice('No fullscreen here', 'This browser (or the page it sits in) blocks fullscreen. On iPhone, Safari can only do it from the Home Screen: Share, then Add to Home Screen, and open it from there.', 'question');
  if (!go) return fail();
  try { const r = go.call(d, { navigationUI: 'hide' }); if (r && r.catch) r.catch(fail); } catch (e) { fail(); }
}
['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { $('app') && render(); setTimeout(() => window.dispatchEvent(new Event('resize')), 120); }));
const fsBtn = () => `<button class="btn fs-btn" data-action="fullscreen" aria-label="${fsEl() ? 'Leave fullscreen' : 'Fullscreen'}">${fsEl() ? '<svg viewBox="0 0 16 16"><path d="M6 1v5H1M10 1v5h5M6 15v-5H1M10 15v-5h5"/></svg>' : '<svg viewBox="0 0 16 16"><path d="M1 6V1h5M15 6V1h-5M1 10v5h5M15 10v5h-5"/></svg>'}</button>`;
function notice(title, text, icon, then) { state.notice = { title, text, icon, then }; render(); }
function closeNotice() { const n = state.notice; state.notice = null; n && n.then ? n.then() : render(); }

// kind: fight | mid | boss | zaza (Blue Skirt Sena's event fight)
// v134 (user): Arena fights have no board. Portraits face off with a VS; melee / ranged / area rules are off (every attack
// can land, an area hits both foes unless it's 1x1), poison sticks to the target, summons don't work, nobody moves.
function arenaVs() { return state.screen === 'battle' && state.fightKind === 'arena'; }
function startBattle(kind) {
  state.fightKind = kind;
  state.boss = kind === 'mid' || kind === 'boss';
  state.fight++;
  if (!state.detour) { state.fightInAct++; if (kind === 'fight') state.smallFight++; } // a detour (bounty) fight is as strong as the last one
  state.screen = 'battle';
  setupFight();
}

// ---------- gold ----------
// Gear that adds max HP (v110): call after any change to a member's items. The bonus is tracked so it can come off again.
function gearHp(h) {
  if (!h || h.dead) return;
  const want = modFlags({ items: h.items || [] }).hp, had = h.gearHp || 0;
  if (want === had) return;
  h.maxHp += want - had; h.gearHp = want;
  // v205: an item takes back the HP it gave, so swapping gear never heals. It can't kill: what it couldn't take is owed when one goes back on.
  if (want > had) {
    const owed = h.hp >= h.maxHp - (want - had) ? 0 : Math.min(h.gearOwed || 0, want - had); // healed to full since: nothing owed
    h.gearOwed = h.hp >= h.maxHp - (want - had) ? 0 : (h.gearOwed || 0) - owed;
    h.hp += want - had - owed;
  } else {
    const take = Math.max(0, Math.min(had - want, h.hp - 1));
    h.gearOwed = (h.gearOwed || 0) + (had - want) - take; h.hp = Math.min(h.hp - take, h.maxHp);
  }
}
function addGold(n, why) { state.gold = (state.gold || 0) + n; if (why) log(`+${n} gold (${why}).`); }
function fightGold() { // v134: the Snoopo Brothers add 30 on top if their horse made it
  return fightGoldBase() + (state.snoopoJob && snoopoHorseAlive() ? SNOOPO.pay : 0);
}
function fightGoldBase() {
  const k = state.fightKind;
  if (k === 'mid') return GOLD.midBoss;
  if (k === 'zaza' && state.zazaRevenge) return SNOOPO.zazaGold;
  if (k === 'boss') return GOLD.boss;
  if (k === 'bounty') return state.bountyGold || 10;
  if (k === 'ambush') return AMBUSH.gold;
  if (k === 'arena') return state.arena && state.arena.purse != null ? state.arena.purse : ARENA.purse;
  if (k === 'luke') return LUKE_TALK.gold;
  if (state.fightInAct === 1 && !state.detour && sceneDef('afterFight1')) return GOLD.firstFight; // the first act fight's criminals drop a little purse
  const [lo, hi] = GOLD.fight;
  return lo + Math.floor(Math.random() * (hi - lo + 1)) + GOLD.elite * state.monsters.filter(m => m.type === 'Elite').length;
}

// v131: does this win go straight to a pick-1-of-3? If not (Euler, a scene, a payout comes next), the victory screen shows Continue.
function winHasPick() {
  if (state.testMode || state.arena || state.fightKind === 'luke') return false;
  if (storyOn() && state.fightKind === 'boss') return false;
  if (state.zazaRevenge) return true;
  const key = `${state.act}:${state.fightInAct}`;
  if (!state.detour && state.fightInAct === 1 && state.fightKind === 'fight' && !state.chosen[key] && sceneDef('afterFight1')) return false;
  const ev = EVENTS.find(e => e.act === state.act && e.afterFight === state.fightInAct);
  if (ev && !state.detour && /choose a hero/i.test(ev.event) && !state.chosen[key]) return false;
  return true;
}
// After a won fight: gold, then the hero choice (if this is the spot for it), then a reward, then the map.
function afterWin() {
  if (state.testMode) return openTest(); // test fights go back to the setup
  if (state.snoopoJob) return snoopoOutcome(); // the Snoopo Brothers pay up (or sulk), then the reward
  if (state.arena) return arenaWon();
  if (storyOn() && state.fightKind === 'boss') return finishNode(); // Euler's act-end scene next
  if (state.fightKind === 'luke') return lukeBeaten();
  if (state.zazaRevenge) { // Team Zaza beaten: their purse (fightGold) and a rare item, 1 of 3 Legendaries
    state.zazaRevenge = false; state.zazaAt = null;
    log('Team Zaza is beaten. They drop their purse and something rare.');
    state.reward = shuffle(drawGear(3, i => i.rarity === 'Super Rare')); state.rewardTaken = null; state.phase = 'reward'; return render();
  }
  if (state.luke && state.monsters.some(m => m.name === 'Luke Simitar')) { state.luke.beaten = true; log('Luke Simitar is beaten. He might turn up in a shop later, looking for work.'); }
  const key = `${state.act}:${state.fightInAct}`;
  if (!state.detour && state.fightInAct === 1 && state.fightKind === 'fight' && !state.chosen[key] && sceneDef('afterFight1')) { // back to Euler: she picks a teammate with you
    state.chosen[key] = true;
    if (storyOn()) return finishNode(); // the story route opens her scene itself
    finishNode();
    return openScene('afterFight1');
  }
  const ev = EVENTS.find(e => e.act === state.act && e.afterFight === state.fightInAct);
  if (ev && !state.detour && /choose a hero/i.test(ev.event) && !state.chosen[key]) {
    state.chosen[key] = true;
    const have = new Set([...state.heroes, ...state.fallen, ...(state.sold || [])].map(h => h.hero));
    const offer = HERO_POOL.filter(k => !have.has(k));
    state.choice = [];
    while (state.choice.length < 3 && offer.length) state.choice.push(offer.splice(Math.floor(Math.random() * offer.length), 1)[0]);
    if (state.choice.length) { state.phase = 'choose'; return render(); }
  }
  offerReward();
}

// Draw n consumables, weighted by tier (v142: Common/Uncommon/Rare/Super Rare at 50/35/10/5).
const RARITY_WEIGHT = { Common: 50, Uncommon: 35, Rare: 10, 'Super Rare': 5 }; // v142: split per tier in v142.js
function drawItems(n, filter = () => true, weight = RARITY_WEIGHT) {
  const keys = Object.keys(CONSUMABLES).filter(k => filter(CONSUMABLES[k]));
  const out = [];
  while (out.length < n && keys.length) {
    let r = Math.random() * keys.reduce((a, k) => a + (weight[CONSUMABLES[k].rarity] || 1), 0);
    let i = keys.findIndex(k => (r -= (weight[CONSUMABLES[k].rarity] || 1)) < 0);
    if (i < 0) i = keys.length - 1;
    out.push(keys.splice(i, 1)[0]);
  }
  return out;
}

// Gear, weighted by rarity like the bag items.
function drawGear(n, filter = () => true, weight = RARITY_WEIGHT) {
  // v141: Twin Fang and the other retired items never drop; weight can be a function of the item (tier weights).
  const w = k => typeof weight === 'function' ? weight(ITEMS[k]) : (weight[ITEMS[k].rarity] || 1);
  const keys = Object.keys(ITEMS).filter(k => !NO_DROP.has(k) && filter(ITEMS[k]) && w(k) > 0), out = [];
  while (out.length < n && keys.length) {
    let r = Math.random() * keys.reduce((a, k) => a + w(k), 0);
    let i = keys.findIndex(k => (r -= w(k)) < 0); if (i < 0) i = keys.length - 1;
    const got = keys.splice(i, 1)[0]; out.push(got);
    const fam = ITEMS[got].family; if (fam) for (let j = keys.length - 1; j >= 0; j--) if (ITEMS[keys[j]].family === fam) keys.splice(j, 1); // v142: one version per family
  }
  return out;
}
function offerReward() {
  const rare = state.fightKind === 'mid' ? (i => i.rarity === 'Rare' || i.rarity === 'Super Rare') : undefined; // route v2: the mid boss drops 3 rare items
  // v141 (user): gear drops by tier: L1 from the start, L2 rare early, L3 only after the mid boss.
  const gearW = itemDropWeight; // v142: 50/35/10/5 in Arc 1, families count once
  state.reward = shuffle(drawGear(3, rare, gearW)); // v143 (user): gear only, no one-time items
  state.rewardTaken = null;
  state.phase = 'reward';
  render();
}
// v129 (user): pick 1 of 3, then the Team Setup pop-up opens with it in hand; Continue moves on.
function takeReward(key) {
  if (state.rewardTaken) return;
  if (ITEMS[key]) (state.stash = state.stash || []).push(key); // gear: equip it on the Team screen
  else state.bag[key] = (state.bag[key] || 0) + 1;
  state.rewardTaken = key;
  Sfx.pop && Sfx.pop(3);
  if (INSTANT) return rewardDone();
  state.team = { tab: ITEMS[key] ? 'team' : 'items', after: 'reward' };
  state.teamPick = null;
  state.teamSel = ITEMS[key] ? { id: 'stash', i: state.stash.length - 1 } : null;
  render();
}
function rewardDone() {
  state.reward = []; state.rewardTaken = null; state.team = null; state.snoopoWin = null;
  const from = state.rewardFrom; state.rewardFrom = null;
  if (from === 'gift') { state.phase = 'map'; }
  finishNode();
}

// Leaving a node: the route moves one step. The mid boss is skipped if the Snoopo Brothers gave you a ride.
// Beating the final boss ends the act (and the run, while there is only Act 1).
// v136 (user: fast taps skipped whole steps): a second "leave this node" right after the first (a double tap on Continue,
// Go out, a closing screen) is ignored, so the route can only move one step per leave.
let leftNodeAt = -1e9, leftNodeStep = -1;
function finishNode() {
  if (!INSTANT && state.step === leftNodeStep + 1 && performance.now() - leftNodeAt < 900) { console.warn('finishNode: double leave ignored'); return; }
  leftNodeAt = performance.now(); leftNodeStep = state.step;
  noteFallenFoes();
  // the dead leave the board; the living heal between fights
  buryDead();
  if (RULES.healBetweenFights) for (const h of state.heroes) h.hp = h.maxHp;
  const wasBoss = state.fightKind === 'boss' && state.route[state.step] === 'Boss';
  state.fightKind = null;
  if (state.fromEvent) state.fromEvent = false; // the event fight belonged to the event node
  if (state.detour) { // a detour: the route stays put
    state.detour = false;
    if (state.townTrip) { state.townTrip = false; toMap(); openScene('afterTown'); return; } // back to Euler
    return toMap();
  }
  state.step++;
  if (storyOn() && !wasBoss) { saveRun(); return storyEnter(state.step); } // the story decides what comes next
  state.walkUntil = performance.now() + 2300; // the street slides to the next stop
  if (state.skipMid && state.route[state.step] === 'Mid boss') { state.step++; log('The Snoopo Brothers drive you past the mid boss.'); }
  if (wasBoss) {
    if (sceneDef('actEnd') && state.actEndShown !== state.act) { state.actEndShown = state.act; toMap(); return openScene('actEnd'); } // Euler congratulates you (route v2)
    return actOver();
  }
  toMap();
}
function actOver() {
  state.act++;
  if (state.act > ACTS.length) { state.screen = 'map'; state.phase = 'victory'; canonCheck(); clearSave(); return render(); }
  return startAct();
}

// ---------- shop ----------
// 4 random items (any rarity). Price = the rarity's price (Items tab).
function openShop() {
  state.shop = drawItems(4, () => true, { Common: 1.5, Uncommon: 4, Rare: 3, 'Super Rare': 1 }).map(key => ({ key, sold: false }));
  // Once you've beaten Luke Simitar, a shop may have him drinking in the back: hire him.
  const luke = state.luke && state.luke.beaten && !state.heroes.some(h => h.hero === 'lukesimitar') && Math.random() < HIRE.chance;
  state.hire = luke ? { key: 'lukesimitar', price: HIRE.price, sold: false } : null;
  state.screen = 'map'; state.phase = 'shop';
  render();
}
const priceOf = key => RARITY[CONSUMABLES[key].rarity].price;
function buy(i) {
  const s = state.shop && state.shop[Number(i)];
  if (!s || s.sold || state.gold < priceOf(s.key)) return;
  state.gold -= priceOf(s.key);
  state.bag[s.key] = (state.bag[s.key] || 0) + 1;
  s.sold = true;
  Sfx.block && Sfx.block();
  render();
}
const HIRE = { chance: 0.5, price: 45 }; // placeholder: how often a shop offers Luke once you've beaten him, and his price
const LUKE = { arc: 'The Battle for Tops', showChance: 0.5, fights: [2, 3, 4, 5] }; // placeholder: odds Luke's fight is in this run, and which small fight it can be
function hire() {
  const w = state.hire;
  if (!w || w.sold || state.gold < w.price) return;
  const h = makeMember(w.key, 1, 'front');
  state.gold -= w.price; w.sold = true;
  welcome(h); // onto the platform: the Team screen opens to place them
  Sfx.reveal && Sfx.reveal(true);
  render();
}
function leaveShop() { state.shop = null; state.hire = null; finishNode(); }

// ---------- events ----------
// One event card per Event node: drawn from the act's events, never the same one twice in a run.
function openEvent() {
  const seen = state.seenEvents || (state.seenEvents = []);
  let pool = EVENT_DEFS.filter(e => e.act === state.act && !e.pool && !seen.includes(e.id));
  if (!pool.length) pool = EVENT_DEFS.filter(e => e.act === state.act && !e.pool);
  const ev = pick(pool);
  seen.push(ev.id);
  state.event = { id: ev.id, stage: 'card' };
  state.phase = 'event';
  render();
}
const eventDef = () => state.event && EVENT_DEFS.find(e => e.id === state.event.id);
// A pool event (e.g. after the act's first fight): a detour, so the route stays where it is.
function openPoolEvent(pool) {
  const list = EVENT_DEFS.filter(e => e.act === state.act && e.pool === pool);
  if (!list.length) { const o = nextOptions(); return chooseStop(pick(o)); }
  if (!storyOn()) state.detour = true; // on the story route it is the step itself
  state.screen = 'map';
  state.event = { id: pick(list).id, stage: 'card' };
  state.phase = 'event';
  render();
}
// "Explore LadTown": one of the act's exploration events (only N. Jacha's emporium so far).
function openExplore() {
  const id = pick(EXPLORE_POOL[state.act] || ['jacha']);
  state.event = null;
  if (id === 'jacha') return openJacha();
  if (id === 'snoopo') return openSnoopo();
  eventDone();
}
function eventDone(title, text, icon) {
  state.event = null;
  if (title) return notice(title, text, icon || 'question', () => finishNode());
  finishNode();
}
// Choice 0 = the first button (A), 1 = the second (B, usually "leave").
function eventChoice(c) {
  const ev = eventDef();
  if (!ev) return;
  c = Number(c);
  if (ev.id === 'crossroads') {
    if (!storyOn()) state.townTrip = true; // whatever you pick, Euler wants you back after (user, v109)
    if (c === 0) { state.event = null; log('You go looking for bounties.'); return startBattle('bounty'); } // 3+ criminals, harder, about 10 gold
    if (c === 1) return openExplore();
    for (const h of livingHeroes()) h.hp = h.maxHp;
    return eventDone('Rested', 'Everyone rests up and heals to full.', 'heart');
  }
  if (ev.id === 'evening') { // after the mid boss: rest, or go out
    if (c === 1) return openStoryEvent();
    for (const h of livingHeroes()) h.hp = h.maxHp;
    return eventDone('Rested', 'A quiet night at the TV House. Everyone heals to full.', 'heart');
  }
  if (c === 1) return eventDone(); // walk away
  switch (ev.id) {
    case 'sena':
      state.event = null; state.fromEvent = true;
      return startBattle('zaza');
    case 'snoopo':
      state.skipMid = true;
      return eventDone('Hop in', 'The Snoopo Brothers will drive you past the mid boss.', 'boot');
    case 'euler':
      state.event = { ...state.event, stage: 'pick', items: drawItems(3, i => i.rarity === 'Uncommon' || i.rarity === 'Rare', { Uncommon: 1, Rare: 1 }) };
      return render();
    case 'lucia':
      state.event = { ...state.event, stage: 'pick', items: drawItems(3, i => i.rarity === 'Common', { Common: 1 }) };
      return render();
    case 'wuscas':
      if (livingHeroes().length < 2) return eventDone('No deal', 'You can\'t sell your last party member.', 'people');
      state.event = { ...state.event, stage: 'sell' };
      return render();
    case 'horse':
      state.bag.rollpicker = (state.bag.rollpicker || 0) + 1;
      return eventDone('A prophecy', 'You got a Roll Picker. Use it in a fight to choose where one hero\'s die lands.', 'eye');
  }
  eventDone();
}
function eventPick(key) {
  state.bag[key] = (state.bag[key] || 0) + 1;
  eventDone('Got it', `${CONSUMABLES[key].name} goes in the bag.`, CONSUMABLES[key].icon);
}
function sellHero(id) {
  const h = hero(id);
  if (!h || livingHeroes().length < 2) return;
  state.heroes = state.heroes.filter(x => x !== h);
  (state.sold = state.sold || []).push(h);
  addGold(50, `sold ${h.name}`);
  fixFormationAfterDeaths();
  eventDone('Sold', `Wuscas Muscas walks off with ${h.name}. +50 gold.`, 'coin');
}

// ---------- save / continue ----------

const SAVE_KEY = 'ladiandice-run';
// ---------- test mode: build any fight from the main menu ----------
// Pick heroes/pawns (level 1) and monsters, then fight. Nothing here touches the saved campaign.
function testDefaults() {
  return { party: ['laedina', 'akuma', 'gideon', 'stinger'].filter(k => HEROES[k]), monsters: ['Criminal (Knight)', 'Criminal (Ranger)'], hpX: 1, level: 1, rank: 1, open: 'random' };
}
function openTest() {
  state.test = state.test || testDefaults();
  if (state.testMode || ['lost', 'won', 'victory'].includes(state.phase)) { state.heroes = []; state.monsters = []; state.phase = 'map'; state.arena = null; state.fightKind = null; Tray.clear(); }
  state.screen = 'test'; state.ui = null;
  render();
}
function leaveTest() { // back to the title without leaving the test party behind as a "run"
  state.testMode = false; state.heroes = []; state.monsters = []; state.phase = 'map'; Tray.clear();
  state.screen = 'title'; state.ui = null; render();
}
// The test board: your 3x3 (P) and their 2x3 (F). Each square holds { k: 'hero' | 'mon', id }.
// Anyone can stand anywhere: heroes on the enemy side fight as monsters, monsters on yours fight as allies.
const T_PARTY_ROWS = ['front', 'mid', 'back'], T_FOE_ROWS = ['back', 'front'];
function boardFrom(t) {
  const P = {}, F = {};
  for (const k of t.party || []) { const row = T_PARTY_ROWS.find(r => [0, 1, 2].some(c => !P[`${r}:${c}`])); if (!row) break; const c = [0, 1, 2].find(c => !P[`${row}:${c}`]); P[`${row}:${c}`] = { k: 'hero', id: k }; }
  placeFoes(F, t.monsters || []);
  return { P, F };
}
function placeFoes(F, names) { // natural row first, the other row if it's full
  for (const name of names) {
    const m = MONSTERS.find(x => x.name === name); if (!m) continue;
    const pref = m.row === 'back' ? ['back', 'front'] : ['front', 'back'];
    for (const row of pref) { const c = [1, 0, 2].find(c => !F[`${row}:${c}`]); if (c != null) { F[`${row}:${c}`] = { k: 'mon', id: name }; break; } }
  }
}
function testBoard() { const t = state.test; if (!t.board) t.board = boardFrom(t); return t.board; }
function testCount(side) { return Object.keys(testBoard()[side]).length; }
// Put the held/dragged thing on a square. src: "new:hero:akuma" | "new:mon:Thief" | "slot:P:front:0".
function testDrop(src, cell) {
  const B = testBoard();
  const [side, row, col] = cell.split(':'), key = `${row}:${col}`;
  if (!B[side]) return;
  if (src.startsWith('new:')) {
    const [, k, ...rest] = src.split(':');
    B[side][key] = { k, id: rest.join(':') };
  } else if (src.startsWith('slot:')) {
    const [, s2, r2, c2] = src.split(':'), from = `${r2}:${c2}`;
    const a = B[s2][from], here = B[side][key];
    if (!a || (s2 === side && from === key)) return;
    B[side][key] = a; if (here) B[s2][from] = here; else delete B[s2][from];
  }
}
function testRemove(cell) { const [side, row, col] = cell.split(':'); delete testBoard()[side][`${row}:${col}`]; }
function testEdit(what, id) {
  const t = state.test, B = testBoard();
  if (what === 'hold') t.held = t.held === id ? null : id;
  if (what === 'cell') {
    const [side, row, col] = id.split(':'), here = B[side][`${row}:${col}`];
    if (t.held) { testDrop(t.held, id); t.held = t.held.startsWith('slot:') ? null : t.held; } // keep the roster pick in hand: tap more squares to place copies
    else if (here) t.held = `slot:${id}`; // pick it up to move it
  }
  if (what === 'del') { testRemove(id); if (t.held === `slot:${id}`) t.held = null; }
  if (what === 'drop') t.held = null;
  if (what === 'tab') t.tab = id;
  if (what === 'hp') { const opts = [0.5, 1, 1.5, 2, 3]; t.hpX = opts[(opts.indexOf(t.hpX) + 1) % opts.length]; }
  if (what === 'level') t.level = t.level % 3 + 1;
  if (what === 'reset') { const tab = t.tab; state.test = testDefaults(); state.test.tab = tab; }
  if (what === 'rank') t.rank = (t.rank || 1) % 3 + 1;
  if (what === 'open') { const o = TEST_OPENERS; t.open = o[(o.indexOf(t.open || 'random') + 1) % o.length]; }
  if (what === 'preset') { const f = testPresets().find(x => x.name === id); if (f) { B.F = {}; placeFoes(B.F, f.list().slice(0, 6)); } }
  if (what === 'clearMon') B.F = {};
  if (what === 'clearUnit') B.P = {};
  if (what === 'fill') { const pawns = Object.keys(HEROES).filter(k => HEROES[k].category !== 'Hero' && HEROES[k].levels[1] && testListed(HEROES[k])); for (const r of T_PARTY_ROWS) for (const c of [0, 1, 2]) if (!B.P[`${r}:${c}`]) B.P[`${r}:${c}`] = { k: 'hero', id: pick(pawns) }; }
  render();
}
const testListed = d => !['Ally', 'Undead', 'View', 'Foe'].includes(d.group);
// A hero standing on the enemy side: a monster with the closest enemy faces to their own.
function heroAsFoe(key) {
  const d = HEROES[key], lv = d.levels[1];
  let name = d.fullName || d.name; if (MONSTERS.some(m => m.name === name && !m.fromHero)) name += ' (rival)';
  if (!MONSTERS.some(m => m.name === name)) {
    const toFoe = sd => { const v = Math.max(1, Math.min(6, sd.value || 1)), el = elementOf(sd), tg = sd.tags || [];
      if (sd.action === 'Damage') return el === 'Fire' ? `Fire ${v}` : tg.includes('ranged') ? `Bow ${v}` : `Sword ${v}`;
      if (sd.action === 'Colossus') return `Hammer ${v}`;
      if (sd.action === 'Stun') return `Stun ${v}`;
      if (['Shield', 'ThickSkin'].includes(sd.action)) return `Shield ${v}`;
      if (['Heal', 'DivineHeal', 'Remedy'].includes(sd.action)) return `Heal ${Math.max(1, Math.min(5, sd.value || 2))}`;
      if (['Empower', 'Boost'].includes(sd.action)) return `Rally ${v}`;
      if (sd.action === 'Poison') return `Bow ${v}`;
      return 'Blank'; };
    const melee = lv.sides.some(sd => (sd.action === 'Damage' || sd.action === 'Colossus') && !(sd.tags || []).includes('ranged'));
    MONSTERS.push({ name, type: d.category === 'Hero' ? 'Elite' : 'Grunt', row: melee ? 'front' : 'back', hpMin: lv.hp, hpMax: lv.hp, die: lv.die, act: '-', role: d.role, group: null, notes: `${d.name}, on the other side.`, mods: [], fromHero: key });
    MONSTER_DICE[name] = lv.sides.map(toFoe);
    HERO_FOE_FACES[name] = lv.sides.map(sd => faceArt(sd, d.dieStyle)); // their own dice, not generic red ones
    MONSTER_ART[name.toLowerCase()] = Array.isArray(d.portrait) ? d.portrait[0] : d.portrait;
  }
  return MONSTERS.find(m => m.name === name);
}
// A monster standing on your side: an ally with the same numbers (no undead penalty).
function foeAsAlly(kind) {
  const key = 'ally_' + keyOf(kind);
  if (HEROES[key]) return key;
  const row = MONSTERS.find(m => m.name === kind) || { hpMin: 4, hpMax: 4, type: 'Grunt' };
  const fs = foeSides(kind, 1);
  const sides = fs ? fs.map(sd => { const t = FOE_TO_SIDE[sd.action]; if (!t || !sd.value) return parseSide('Blank'); const [a, ...tags] = t.split(' '); return parseSide([a, sd.value, ...tags].join(' ')); })
    : ['Blank', 'Damage 1', 'Damage 2', 'Damage 2', 'Shield 1', 'Damage 3'].map(parseSide);
  HEROES[key] = { name: kind, role: row.role || 'Ally', category: row.type === 'Grunt' ? 'Pawn' : 'Special pawn', pool: null, tag: tagOf(kind), color: '#6a3a1a', portrait: (DISTRICT.find(d => d.kind === kind) || {}).img || MONSTER_ART[kind.toLowerCase()] || null, group: 'Ally', start: false, items: [], dieStyle: null, pics: null,
    levels: { 1: { hp: Math.round((row.hpMin + row.hpMax) / 2), die: 'd6', mods: [], sides }, 2: null, 3: null }, notes: { 1: 'An enemy, fighting on your side for this test.' } };
  return key;
}
function testScreenHtml() {
  const t = state.test, B = testBoard(), tab = t.tab || 'heroes';
  const monPic = name => (DISTRICT.find(d => d.kind === name) || {}).img || MONSTER_ART[name.toLowerCase()] || null;
  const picOf = e => e.k === 'hero' ? portraitHtml(previewMember(e.id)) : portraitHtml({ name: e.id, color: MONSTER_COLORS[(MONSTERS.find(m => m.name === e.id) || {}).type] || MONSTER_COLORS.Grunt, kind: 'is-monster', portrait: monPic(e.id) });
  const nameOf = e => e.k === 'hero' ? (HEROES[e.id] || {}).name || e.id : e.id;
  const cell = (side, row, col) => {
    const id = `${side}:${row}:${col}`, e = B[side][`${row}:${col}`], held = t.held === `slot:${id}`;
    const cross = e && ((side === 'F') === (e.k === 'hero')) ? `<i class="tb-swap" title="${side === 'F' ? 'Fights as an enemy' : 'Fights on your side'}">⇄</i>` : '';
    return `<div class="tb-cell${e ? ' has-unit' : ''}${held ? ' is-held' : ''}${t.held && !held ? ' is-drop' : ''}" data-cell="${id}" data-action="testEdit" data-id="cell:${id}">
      ${e ? `<div class="tb-unit" data-drag="slot:${id}">${picOf(e)}<b>${nameOf(e)}</b>${cross}</div><button class="tb-del" data-action="testEdit" data-id="del:${id}" aria-label="Remove">✕</button>` : '<span class="tb-plus">+</span>'}</div>`;
  };
  const foeBoard = T_FOE_ROWS.map(r => `<div class="tb-row"><span class="tb-lab">${r}</span>${[0, 1, 2].map(c => cell('F', r, c)).join('')}</div>`).join('');
  const partyBoard = T_PARTY_ROWS.map(r => `<div class="tb-row"><span class="tb-lab">${r}</span>${[0, 1, 2].map(c => cell('P', r, c)).join('')}</div>`).join('');
  const item = (src, pic, name, sub) => `<button class="tr-item${t.held === src ? ' is-held' : ''}" data-drag="${src}" data-action="testEdit" data-id="hold:${src}">${pic}<b>${name}</b><span>${sub}</span></button>`;
  const units = Object.entries(HEROES).filter(([, d]) => d.levels[1] && testListed(d));
  const heroItems = f => units.filter(([, d]) => f(d)).map(([k, d]) => item(`new:hero:${k}`, portraitHtml(previewMember(k)), d.name, d.category === 'Hero' ? d.role : d.category)).join('');
  const monItem = m => item(`new:mon:${m.name}`, portraitHtml({ name: m.name, color: MONSTER_COLORS[m.type] || MONSTER_COLORS.Grunt, kind: 'is-monster', portrait: monPic(m.name) }), m.name, `${m.type} · ${m.row}`);
  const act1 = ACTS[0];
  const groups = [
    ['Street criminals', m => MONSTER_DICE[m.name] && !PINK_DICE.has(m.name) && m.name !== 'Luke Simitar' && !m.fromHero],
    ['Luke Simitar', m => m.name === 'Luke Simitar'],
    ["Aelita Braum's District", m => m.group === 'Aelita'],
    ['Elites', m => m.type === 'Elite' && !m.group && m.name !== 'Luke Simitar' && m.act !== '-'],
    ['Bosses', m => m.group === act1.midBoss || m.group === act1.boss],
    ['Event: Team Zaza', m => m.group === 'Team Zaza'],
    ['Old test monsters', m => m.act === '-' && !m.fromHero],
  ];
  const roster = tab === 'heroes' ? heroItems(d => d.category === 'Hero')
    : tab === 'pawns' ? heroItems(d => d.category !== 'Hero')
    : groups.map(([g, f]) => `<p class="tr-group">${g}</p>${MONSTERS.filter(f).map(monItem).join('')}`).join('');
  const heldName = t.held ? (t.held.startsWith('slot:') ? 'that unit' : t.held.split(':').slice(2).join(':').replace(/^./, c => c.toUpperCase())) : '';
  const presets = testPresets().map(f => `<button class="test-chip is-preset" data-action="testEdit" data-id="preset:${f.name}">${f.name}</button>`).join('');
  return `<div class="sub-screen test-screen">
    <h2 class="sub-title">Test Mode</h2>
    <p class="muted" style="text-align:center;margin:0">Drag anyone from the list onto a square, on either side. Or tap them, then tap squares. Nothing here touches your saved run.</p>
    <section class="test-box frame-sm"><h3>Enemies <span class="muted">${testCount('F')}/6</span> <button class="btn small" data-action="testEdit" data-id="clearMon">Clear</button></h3>
      <div class="tb-board is-foe">${foeBoard}</div>
      <p class="muted test-sub">Real fights (one tap replaces the enemy side)</p><div class="test-chips">${presets}</div></section>
    <section class="test-box frame-sm"><h3>Your side <span class="muted">${testCount('P')}/9</span> <button class="btn small" data-action="testEdit" data-id="fill">Fill with pawns</button> <button class="btn small" data-action="testEdit" data-id="clearUnit">Clear</button></h3>
      <div class="tb-board is-party">${partyBoard}</div></section>
    ${t.held ? `<div class="tb-held">Holding <b>${heldName}</b>: tap a square to place${t.held.startsWith('new:') ? ' (tap more to place copies)' : ''}. <button class="btn small" data-action="testEdit" data-id="drop">Done</button></div>` : ''}
    <section class="test-box frame-sm tr-box">
      <div class="tr-tabs">${[['heroes', 'Heroes'], ['pawns', 'Pawns'], ['mons', 'Enemies']].map(([k, l]) => `<button class="test-chip${tab === k ? ' is-on' : ''}" data-action="testEdit" data-id="tab:${k}">${l}</button>`).join('')}</div>
      <div class="tr-list">${roster}</div></section>
    <section class="test-box frame-sm test-opts">
      <button class="btn" data-action="testEdit" data-id="level">Hero level: L${t.level}</button>
      <button class="btn" data-action="testEdit" data-id="hp">Monster HP ×${t.hpX}</button>
      <button class="btn" data-action="testEdit" data-id="rank">Criminal rank: ${'I'.repeat(t.rank || 1)}</button>
      <button class="btn" data-action="testEdit" data-id="open">Turn 1 enemies: ${(t.open || 'random') === 'random' ? 'random rolls' : 'everyone who can ' + t.open + 's'}</button>
      <button class="btn" data-action="testEdit" data-id="reset">Reset</button>
    </section>
    <button class="btn primary" data-action="startTest" ${testCount('P') && testCount('F') ? '' : 'disabled'}>${icon('swords')}Start test fight</button>
    <button class="btn primary" data-action="arenaTest">${icon('swords')}Arena fight (1v1 / 2v2)</button>
    <button class="btn" data-action="leaveTest">Back</button>
  </div>`;
}
// Ready-made enemy lineups: every real fight the act can throw at you.
const TEST_OPENERS = ['random', 'Seduce', 'Summon', 'Stun', 'Steal', 'Shield'];
function testPresets() {
  const thugs = () => Object.keys(MONSTER_DICE).filter(n => n !== 'Luke Simitar' && !PINK_DICE.has(n));
  const guards = () => MONSTERS.filter(m => m.group === 'Aelita' && m.type === 'Grunt' && m.row === 'front').map(m => m.name);
  const act = ACTS[0];
  return [
    { name: "Aelita's District", list: () => [pick(guards()), pick(guards()), 'Aelita Braum'] },
    { name: "Aelita + all specials", list: () => ['Kaho Byuabu', 'Owa Betsy', 'Mano Shishi', 'Aelita Braum'] },
    { name: "Luke's gang", list: () => ['Luke Simitar', pick(thugs()), pick(thugs())] },
    ...SQUADS.filter(q => !q.members.includes('Luke Simitar')).map(q => ({ name: q.name, list: () => [...q.members] })),
    { name: 'Act 1 · Fight for Tops mid boss', list: () => ['Geopolitical', 'Stratosphere'] }, // the user's layout: Geopolitical front centre, Stratosphere back centre
    { name: 'Final boss', list: () => monstersInGroup(act.boss).map(m => m.name) },
    { name: 'Team Zaza', list: () => monstersInGroup('Team Zaza').map(m => m.name) },
    { name: 'Full board (6)', list: () => ['District Bouncer', 'District Hostess', 'District Bouncer', 'District Teller', 'District Teller', 'Aelita Braum'] },
  ];
}
function startTest() {
  const t = state.test, B = testBoard();
  if (!testCount('P') || !testCount('F')) return;
  state.testMode = true; t.held = null;
  pawnCount = {}; state.heroes = []; state.fallen = []; state.fallenFoes = []; state.log = [];
  state.bag = { ...STARTING_BAG }; state.ui = null; state.using = null;
  state.act = 1; state.fight = 0; state.fightInAct = 0; state.chosen = {};
  for (const [cell, e] of Object.entries(B.P)) {
    const [row, col] = cell.split(':');
    const k = e.k === 'mon' ? foeAsAlly(e.id) : e.id;
    if (!HEROES[k]) continue;
    const lv = HEROES[k].levels[t.level] ? t.level : 1; // undesigned levels fall back to L1
    state.heroes.push(makeMember(k, lv, row, [...(HEROES[k].items || [])], Number(col)));
  }
  startBattle('test');
  state.zones = {};
  state.monsters = []; state.met = {}; state.charmSpots = {}; state.awayFoes = []; state.testOpen = t.open || 'random';
  const R = MONSTER_RANKS[t.rank || 1] || MONSTER_RANKS[1];
  Object.entries(B.F).forEach(([cell, e], i) => { // one by one, so District faces don't repeat
    const [row, col] = cell.split(':');
    const m = e.k === 'hero' ? heroAsFoe(e.id) : MONSTERS.find(x => x.name === e.id);
    if (!m) return;
    const x = makeMonster(m, state.monsters.length, Math.max(1, Math.round((m.hpMin + m.hpMax) / 2 * t.hpX * (MONSTER_DICE[m.name] && !PINK_DICE.has(m.name) && !m.fromHero ? R.hp : 1))), m.fromHero ? 1 : t.rank || 1);
    x.row = row; x.col = Number(col); x.sub = 0;
    if (m.fromHero) { const d = HEROES[m.fromHero]; x.portrait = Array.isArray(d.portrait) ? d.portrait[0] : d.portrait; }
    state.monsters.push(x);
  });
  zazaColumn();
  v141FightStart(); // v141: the new statuses start clean every fight
  state.log = [`Test fight: ${state.monsters.map(m => m.label + ' ' + m.name).join(', ')}.`];
  render();
}

function saveRun() {
  if (state.testMode) return;
  try {
    const heroes = state.heroes.map(({ roll, ...h }) => h);
    localStorage.setItem(SAVE_KEY, JSON.stringify({ heroes, fallen: state.fallen.map(({ roll, ...h }) => h), bag: state.bag, act: state.act, route: state.route, pool: state.pool, step: state.step, gold: state.gold, skipMid: state.skipMid, seenEvents: state.seenEvents, sold: (state.sold || []).map(h => h.hero), fight: state.fight, fightInAct: state.fightInAct, chosen: state.chosen, pawnCount, met: state.met || {}, stash: state.stash || [], dock: (state.dock || []).map(({ roll, ...h }) => h), actStart: state.actStart ? (({ act, scene, guards, heroes, gold, who, given, picked, placed, items, itemPick, itemGiven, gotGear }) => ({ act, scene, guards, heroes, gold, who, given, picked, placed, items, itemPick, itemGiven, gotGear }))(state.actStart) : null, luke: state.luke || null, aelita: state.aelita || null, fallenFoes: state.fallenFoes || [], zazaAt: state.zazaAt ?? null }));
  } catch (e) { /* private mode: no save */ }
}
function loadRun() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!d || !d.heroes || !d.heroes.length) return false;
    // sides and mods come from the current data, so a sheet change applies to old saves too
    for (const h of [...d.heroes, ...(d.fallen || [])]) if (h.undeadKind) ensureUndeadDef(h.undeadKind); // raised enemies need their party version back
    const fresh = h => { const lv = HEROES[h.hero] && HEROES[h.hero].levels[h.level]; return lv ? { ...h, sides: lv.sides, mods: lv.mods, roll: null } : null; };
    const asWas = h => { const f = fresh(h); return f && h.operated && h.sides ? { ...f, sides: h.sides, mods: h.mods || f.mods } : f; }; // a cut or stitched die stays that way
    state.heroes = d.heroes.map(asWas).filter(h => h && !h.escort); // an escort only lives for its one fight
    state.fallen = (d.fallen || []).map(asWas).filter(Boolean);
    if (!d.route) return false; // a save from before LadTown
    Object.assign(state, { bag: d.bag || {}, act: d.act, route: d.route, pool: d.pool || [], step: d.step || 0, gold: d.gold || 0, skipMid: !!d.skipMid, seenEvents: d.seenEvents || [], sold: (d.sold || []).map(k => ({ hero: k })), fight: d.fight || 0, fightInAct: d.fightInAct || 0, chosen: d.chosen || {}, met: d.met || {}, stash: d.stash || [], dock: (d.dock || []).map(fresh).filter(Boolean), actStart: d.actStart || null, luke: d.luke || null, aelita: d.aelita || null, fallenFoes: d.fallenFoes || [], zazaAt: d.zazaAt ?? null });
    pawnCount = d.pawnCount || {};
    if (state.dock.length) state.team = { tab: 'team', place: true }; // someone was still waiting on the platform
    return true;
  } catch (e) { return false; }
}
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }

function continueRun() {
  if (state.heroes.length && state.phase !== 'lost' && state.phase !== 'victory') {
    state.screen = state.monsters.length ? 'battle' : 'map';
    return render();
  }
  if (loadRun()) return toMap();
  newRun();
}

// One monster on the board. HP is random between the sheet's min and max (no scaling: the sheet is the truth).
function makeMonster(m, i, hp, rank = 1, look = null) {
  const label = 'ABCDEFGHIJKL'[i];
  if (PINK_DICE.has(m.name)) { rank = 1; look = look || districtLook(m.name); }
  const R = MONSTER_RANKS[rank] || MONSTER_RANKS[1];
  const maxHp = hp || Math.round((m.hpMin + Math.floor(Math.random() * (m.hpMax - m.hpMin + 1))) * R.hp);
  return { id: 'm' + label, label, name: look ? look.name : m.name, kind: m.name, portrait: look ? look.img : null, type: m.type, role: m.role, row: m.row, die: m.die, mods: m.mods, items: [], maxHp, hp: maxHp, intent: null, burn: 0, shield: 0, rank, sides: foeSides(m.name, rank, look) };
}
// A District Worker's face (and name): one nobody on the board has yet.
function districtLook(kind) {
  const taken = new Set((state.monsters || []).map(x => x.portrait));
  const all = DISTRICT.filter(d => d.kind === kind), free = all.filter(d => !taken.has(d.img));
  return pick(free.length ? free : all);
}
// Aelita Braum: a rarer fight, always the last small fight before the mid boss. Decided when the act starts.
const AELITA = { arc: 'The Battle for Tops', showChance: 0.3, fight: 3, guards: 2, specialChance: 0.5 }; // placeholders
// How many times this run has already met this kind of monster (each fight counts once).
const metCount = name => (state.met || {})[name] || 0;
// v182: Luke's goons stay rank 1 (Luke is the star; ranked-up crooks made it ~40 HP vs ~10 damage a turn, no heals between fights).
const rankFor = name => state.fightKind === 'luke' && /^Criminal/.test(name) ? 1 : Math.min(3, metCount(name) + 1);
// Who you fight. Boss fights are fixed groups; small fights are random from the act's monsters (ENCOUNTERS).
function pickMonsters() {
  const act = actNow();
  if (state.fightKind === 'mid') return monstersInGroup(act.midBoss);
  if (state.fightKind === 'boss') return act.act === 1 ? ['Infinite', 'Catastrophe', 'Penumbra'].map(n => MONSTERS.find(m => m.name === n)).filter(Boolean) : monstersInGroup(act.boss); // route v2 (user)
  if (state.fightKind === 'zaza') return monstersInGroup('Team Zaza');
  if (state.fightKind === 'bounty') return bountyCrew();
  if (state.fightKind === 'ambush') return ambushCrew();
  if (state.fightKind === 'wayback') return waybackCrew();
  if (state.fightKind === 'typhon') return [...Array.from({ length: AELITA.guards }, () => pick(MONSTERS.filter(m => m.group === 'Aelita' && m.type === 'Grunt' && m.row === 'front'))), MONSTERS.find(m => m.name === 'Aelita Braum')];
  if (state.fightKind === 'luke') return lukeCrew();
  if (state.fightKind === 'arena') return state.arena.foes || [state.arena.foe];
  if (state.fightKind === 'snoopo') return ['Criminal (Knight)', pick(['Thief', 'Criminal (Knight)']), 'Criminal (Assassin)'].map(n => MONSTERS.find(m => m.name === n)).filter(Boolean); // v139 (user): two up front, the poison assassin behind them, going for the horse
  const enc = ENCOUNTERS.filter(e => e.act === act.act).find(e => e.fight === state.smallFight) || ENCOUNTERS.filter(e => e.act === act.act).slice(-1)[0];
  const mine = MONSTERS.filter(m => m.act === act.act);
  // A crew that fits this fight, made only of kinds you haven't already beaten 3 times.
  const fresh = n => true; // v139 (user): beating someone no longer removes them from future encounters
  // Luke Simitar: one fight per run, fixed when the act was built (state.luke). Otherwise his gang never rolls.
  if (state.aelita && state.aelita.act === act.act && state.aelita.fight === state.smallFight) { // her District
    const front = MONSTERS.filter(m => m.group === 'Aelita' && m.type === 'Grunt' && m.row === 'front');
    return [...Array.from({ length: AELITA.guards }, () => pick(front)), MONSTERS.find(m => m.name === 'Aelita Braum')];
  }
  const lukeHere = false && state.luke && !state.luke.beaten && state.luke.act === act.act && state.luke.fight === state.smallFight && !state.heroes.some(h => h.hero === 'lukesimitar');
  const crews = lukeHere ? SQUADS.filter(q => q.members.includes('Luke Simitar'))
    : SQUADS.filter(q => q.act === act.act && !q.members.includes('Luke Simitar') && state.smallFight >= q.from && state.smallFight <= q.to && q.members.every(fresh));
  if (crews.length && (lukeHere || !(Math.random() < enc.group && mine.some(m => m.group && m.group !== act.midBoss && m.group !== act.boss && m.group !== 'Team Zaza' && m.group !== 'Aelita')))) {
    const lukeHired = state.heroes.some(h => h.hero === 'lukesimitar');
    const ok = crews.filter(q => !(lukeHired && q.members.includes('Luke Simitar')));
    const crew = pick(ok.length ? ok : crews);
    const THUGS = Object.keys(MONSTER_DICE).filter(n => n !== 'Luke Simitar' && n !== 'Criminal (Assassin)' && !PINK_DICE.has(n) && fresh(n));
    const out = crew.members.map(n => n === 'Thug' ? pick(THUGS.length ? THUGS : ['Thief']) : n).map(n => MONSTERS.find(m => m.name === n));
    const elites = mine.filter(m => !m.group && m.type === 'Elite' && fresh(m.name) && m.name !== 'Luke Simitar');
    if (elites.length && (out.length <= 2 || state.smallFight >= 4) && out.length < 6 && Math.random() < enc.elite) out.push(pick(elites)); // sometimes a named elite tags along
    return out;
  }
  // a whole non-boss group (e.g. Aelita Braum and her grunts)
  const groups = [...new Set(mine.map(m => m.group).filter(g => g && g !== act.midBoss && g !== act.boss && g !== 'Team Zaza' && g !== 'Aelita'))];
  if (groups.length && Math.random() < enc.group) return monstersInGroup(pick(groups));
  const grunts = mine.filter(m => !m.group && m.type === 'Grunt'), elites = mine.filter(m => !m.group && m.type === 'Elite');
  const count = enc.min + Math.floor(Math.random() * (enc.max - enc.min + 1));
  const out = [];
  if (elites.length && Math.random() < enc.elite) out.push(pick(elites)); // at most one elite
  while (out.length < count) out.push(pick(grunts));
  return out;
}

// Team Zaza stands in one column (user): Vod Blod in front, Vestia behind him, Bianca at the back. The enemy board
// grows an extra back row for it, so Vestia has cover for her crossbow. Test fights too, whatever the test grid says.
function zazaColumn() {
  if (['Infinite', 'Catastrophe', 'Penumbra'].every(n => state.monsters.some(m => m.kind === n))) { // v144 (user): the final boss stands in one column
    const at = { Infinite: ['front', 0], Catastrophe: ['back', 0], Penumbra: ['back', 1] };
    for (const m of state.monsters) { const p = at[m.kind]; if (p) { m.row = p[0]; m.sub = p[1]; m.col = 1; } }
    return;
  }
  if (!['Vod Blod', 'Vestia', 'Bianca'].every(n => state.monsters.some(m => m.kind === n))) return;
  const at = { 'Vod Blod': ['front', 0], 'Vestia': ['back', 0], 'Bianca': ['back', 1] };
  for (const m of state.monsters) { const p = at[m.kind]; if (p) { m.row = p[0]; m.sub = p[1]; m.col = 1; } }
}
function setupFight() {
  noteFallenFoes();
  state.moveFoe = null; state.moveBy = null; state.operate = null;
  // Dead stay dead and leave the board. The living heal to full between fights.
  buryDead();
  state.hidden = new Set();
  for (const h of state.heroes) { h.roll = null; h.shield = 0; h.used = false; h.locked = false; h.untargetable = false; h.wards = []; h.counters = []; h.aegis = 0; h.double = null; h.rage = false; h.reflect = 0; h.regen = 0; h.seduce = 0; h.charmed = false; h.stun = 0; h.stunned = false; h.silence = 0;
    h.burn = 0; h.weaken = 0; h.dampen = 0; h.strength = 0; // v139: statuses last a fight
    if (h.stolen) { for (const x of h.stolen.reverse()) h.sides[x.i] = x.sd; h.stolen = null; } } // sides the Thief took come back after the fight

  const type = { fight: 'Fight', mid: 'Mid boss', boss: 'Boss' }[state.fightKind];
  const shown = type && state.previews && state.previews[type] && state.previews.key === `${state.act}:${state.step}` ? state.previews[type] : null;
  const list = (shown || pickMonsters()).slice(0, 6);
  state.monsters = [];
  list.forEach((m, i) => state.monsters.push(makeMonster(m, i, null, state.fightKind === 'ambush' ? AMBUSH.rank : rankFor(m.name)))); // one by one, so District faces don't repeat
  zazaColumn();
  state.met = state.met || {};
  for (const n of new Set(list.map(m => m.name))) state.met[n] = (state.met[n] || 0) + 1;
  state.previews = null;
  state.turn = 1;
  state.phase = 'formation';
  state.hits = {}; state.heals = {}; state.zones = {}; state.pzones = {}; state.charmSpots = {}; state.awayFoes = [];
  state.heroes.forEach(h => { h.tox = 0; }); // poison stays for the fight, not the run
  Tray.clear();
  const title = { mid: 'Mid boss! ', boss: 'Final boss! ', zaza: 'Team Zaza! ', snoopo: 'Escort job! ', bounty: 'Bounty hunt! ', arena: 'The Arena! ', luke: 'Luke Simitar! ', typhon: 'The Typhon! ', ambush: 'Ambush! ' }[state.fightKind] || '';
  log(`${title}Act ${state.act}, fight ${state.fightInAct}: ${state.monsters.map(m => m.label + ' ' + m.name).join(' and ')} ${state.monsters.length > 1 ? 'appear' : 'appears'}.`);
  render();
  // No formation step: the party stands where the Team screen put them. (Test fights keep it; a broken formation too.)
  if (!state.testMode && !formationProblem()) startFight();
}

// ---------- formation ----------

function rowCounts() {
  const alive = livingHeroes();
  return Object.fromEntries(ROWS.map(r => [r, alive.filter(h => h.row === r).length]));
}

// Stand wherever you like (user, v103): the only limit is 3 to a row. Who stands in front of whom is what matters now.
function formationProblem() {
  const c = rowCounts();
  if (ROWS.some(r => c[r] > ROW_SIZE)) return `A row holds at most ${ROW_SIZE}.`;
  return null;
}

function swapRow(id) {
  const h = hero(id);
  if (!h || h.dead) return;
  const i = ROWS.indexOf(h.row);
  const to = [1, 2].map(k => ROWS[(i + k) % 3]).find(r => freePos(r) != null); // next row down that has room
  if (!to) return;
  const p = freePos(to);
  tryMove(() => { h.row = to; h.pos = p; });
}

// Drag and drop: move to a cell (or to the end of a row with pos "any"), swapping with whoever is there.
function moveTo(id, row, pos) {
  const h = hero(id);
  if (!h) return render();
  if (state.screen === 'battle' && state.phase !== 'formation' && !placingOn()) { // mid-fight drag: one step, once a turn
    if (pos === 'any') return render();
    const o = memberAt(row, pos);
    if (h.rooted || (o && o.rooted)) { state.warn = `${h.rooted ? h.name : o.name} is Rooted and can't move.`; Sfx.cancel(); return render(); }
    if (h.moved) { state.warn = `${h.name} already moved this turn.`; Sfx.cancel(); return render(); }
    if (typeof closed202 === 'function' && closed202(row, pos)) { state.warn = 'Closed border: nobody can step there this turn.'; Sfx.cancel(); return render(); }
    if (!stepOk(h, row, pos)) { state.warn = `${h.name} can only step ${stepRange(h) > 1 ? 'two squares' : 'one square'}: up, down, left or right.`; Sfx.cancel(); return render(); }
    h.moved = true;
  }
  if (pos === 'any') { if (h.row === row) return render(); pos = freePos(row); if (pos == null) return render(); }
  if (h.row === row && h.pos === pos) return render();
  const other = memberAt(row, pos);
  tryMove(() => {
    if (other) { other.row = h.row; other.pos = h.pos; }
    h.row = row; h.pos = pos;
  });
}

// Before a fight you can leave a bad formation (Fight stays locked). Mid-fight a bad move is undone.
function tryMove(change) {
  const saved = state.heroes.map(h => [h, h.row, h.pos]);
  change();
  state.warn = null;
  if (state.screen === 'battle' && state.phase !== 'formation' && formationProblem()) {
    state.warn = formationProblem();
    for (const [h, row, pos] of saved) { h.row = row; h.pos = pos; }
  }
  render();
}

// Lost: nobody left but an escort (the Snoopo horse can't win a fight alone). A TPK is a defeat.
const wiped = () => !livingHeroes().some(h => !h.escort);

function startFight() {
  if (formationProblem()) return;
  startTurn();
  for (const h of livingHeroes()) { const g = modFlags({ items: h.items || [] }); if (g.shield) h.shield = g.shield; } // gear: start the fight shielded
  render();
  if (!state.testMode && !INSTANT) metAgain();
}
// v139 (user): a beaten foe comes back in later fights; its slab greets you with a quick line. One line per kind.
const MET_AGAIN = ['We meet again.', 'You again?!', 'Round two.', 'Not this time.', 'I remember you.'];
function metAgain() {
  const seen = new Set();
  state.monsters.filter(m => metCount(m.kind || m.name) > 1 && !seen.has(m.kind || m.name) && seen.add(m.kind || m.name))
    .forEach((m, i) => setTimeout(() => foeSay(m.id, pick(MET_AGAIN)), 700 + i * 500));
}
// A speech bubble over a monster's slab, for a moment.
function foeSay(id, text, ms = 2200) {
  const el = document.querySelector(`.monster[data-id="${id}"]`);
  if (!el) return;
  const r = el.getBoundingClientRect(), b = document.createElement('div');
  b.className = 'foe-say'; b.textContent = text;
  Object.assign(b.style, { left: (r.left + r.width / 2) + 'px', top: Math.max(4, r.top - 6) + 'px' });
  document.body.appendChild(b);
  setTimeout(() => b.classList.add('is-out'), ms); setTimeout(() => b.remove(), ms + 400);
}
// v139 (user): a hopeless last stand gives up. Our HP more than 10x theirs (not bosses): they surrender and it's a win.
function surrenderCheck() {
  if (state.testMode || ['mid', 'boss'].includes(state.fightKind) || state.phase === 'won') return false;
  const foes = livingMonsters(); if (!foes.length) return false;
  const ours = livingHeroes().filter(h => !h.charmed).reduce((a, h) => a + h.hp, 0), theirs = foes.reduce((a, m) => a + m.hp, 0);
  if (ours <= theirs * 10) return false;
  for (const m of foes) { m.surrendered = true; m.hp = 0; m.noted = true; }
  log(`${foes.map(m => m.label + ' ' + m.name).join(' and ')} ${foes.length > 1 ? 'throw' : 'throws'} down ${foes.length > 1 ? 'their' : 'his'} weapons and surrender${foes.length > 1 ? '' : 's'}!`);
  return true;
}

// ---------- reach (user, v103) ----------
// The party board: front, mid, back; columns 0-2 (pos). The enemy board: front then back (with extra sub-rows), columns 0-2.
// MELEE hits only the first unit in a column (nobody standing in front of it). RANGED hits anyone, but whoever uses it needs
// an ally standing in front of them in the same column. HEAVY must take the most HP it can reach; LIGHT picks freely.
const heroDepth = h => ROW_IDX[h.row];
const foeDepth = m => (m.row === 'back' ? 10 : 0) + (m.sub || 0);
const blockers = () => livingHeroes().filter(h => !h.charmed); // everyone standing on your board blocks, untargetable too
function heroFirstInCol(col) { const c = blockers().filter(h => h.pos === col); return c.length ? c.reduce((a, b) => heroDepth(b) < heroDepth(a) ? b : a) : null; }
const heroIsFront = h => heroFirstInCol(h.pos) === h;
const heroCovered = h => blockers().some(x => x !== h && x.pos === h.pos && heroDepth(x) < heroDepth(h));
function foeFirstInCol(col) { ensureCols(); const c = livingMonsters().filter(m => m.col === col); return c.length ? c.reduce((a, b) => foeDepth(b) < foeDepth(a) ? b : a) : null; }
const foeIsFront = m => foeFirstInCol(m.col) === m;
const foeCovered = m => { ensureCols(); return livingMonsters().some(x => x !== m && x.col === m.col && foeDepth(x) < foeDepth(m)) || (typeof charmCovers185 === 'function' && charmCovers185(m)); }; // v185: a seduced hero in front covers too
// A square of your board a Melee area can start on: nobody stands in front of it in its column.
const openSquare = (row, col) => !blockers().some(h => h.pos === col && heroDepth(h) < ROW_IDX[row]);
// Keyword chips (user, v103): short, colour-coded and gamey. Tap / hover for the meaning. The Rules screen explains them.
const KW = {
  M: { name: 'Melee', tip: 'Only hits the first unit in a column. Can\'t be used with an ally standing in front of you.' },
  R: { name: 'Ranged', tip: 'Hits anyone, front or back. The user needs an ally standing in front of them in the same column, or the die can\'t be used.' },
  L: { name: 'Light', tip: 'Free choice of target, whatever its HP.' },
  H: { name: 'Heavy', tip: 'Must hit the target with the most HP among those it can reach.' },
  A: { name: 'Area', tip: 'Hits a block of squares. Melee areas must start on a square with nobody in front of it. Locked once shown: step out to dodge.' },
  P: { name: 'Poison', tip: 'A vial leaves a cloud: end the turn in it and you are poisoned. Poison stays on you and chips every turn.' },
  X: { name: 'Rooted', tip: 'Can\'t move.' },
  // v139 (user): statuses and keywords, colour-coded
  F: { name: 'Fire', tip: 'Fire damage: adds 1 Burn. Burn stays and stacks: 1 damage per stack at the end of every turn.' },
  W: { name: 'Water', tip: 'Water damage: adds 1 Dampen. Dampen puts out Burn and cuts heals and shields on that unit by its stacks next turn, then dries.' },
  C: { name: 'Curse', tip: 'Curse damage: adds Weaken equal to the damage. Weaken = +1 damage taken per stack, gone at the end of the turn. It eats Strengthen first.' },
  V: { name: 'Lifesteal', tip: 'Heals the attacker 1 for every 1 of direct damage dealt (not shielded damage, not burn or poison).' },
  D: { name: 'Direct', tip: 'Goes straight through shields.' },
  T: { name: 'Targeted', tip: 'An attack type like Melee and Ranged: total freedom. Picks any unit, front or back, no cover needed. Only Untargetable stops it. Light targeted = the knife.' },
  S: { name: 'Self', tip: 'Only works on the user. A symbol inside a circle always means self.' },
  E: { name: 'Electric', tip: 'Electric damage adds Thunder to the target, and it jumps once to the 4 units next to it. Thunder + Dampen = Stunned, then Shocked.' }, // user, Dec 15
};
const statusKw = tags => [...new Set((tags || []).map(t => ({ fire: 'F', water: 'W', curse: 'C', lifesteal: 'V', direct: 'D', slice: 'B', toxic: 'P', wind: 'G', electric: 'E' })[t]).filter(Boolean))]; // v144: Slice = B (Bleeding)
const kwChips = (list, small) => (list || []).map(k => `<b class="kw kw-${k}${small ? ' is-sm' : ''}" title="${KW[k].name}: ${escA(KW[k].tip)}"${small ? '' : ` data-action="rules" data-id="${k}" role="button"`}>${k}</b>`).join('');
const kwName = k => `<b class="kw kw-${k}">${k}</b><b class="kw-name kw-t-${k}">${KW[k].name}</b>`;

// ---------- the Rules screen (user, v103): every keyword, with little boards ----------
// A mini board: rows of 3 squares. cells: { 'row:col': { who, cls, mark } }. who = a hero key (its face) or 'm:<name>'.
function miniBoard(rows, cells, cap, foe) {
  const face = w => { if (!w) return ''; if (w.startsWith('m:')) { const n = w.slice(2); return `<img src="${art(MONSTER_ART[n.toLowerCase()] || '')}" alt="${n}">`; } const d = HEROES[w], pic = d && (Array.isArray(d.portrait) ? d.portrait[0] : d.portrait); return pic ? `<img src="${art(pic)}" alt="${d.name}">` : ''; };
  return `<figure class="rb${foe ? ' is-foe' : ''}"><div class="rb-grid">${rows.map(r => `<div class="rb-row"><i class="rb-lab">${r}</i>${[0, 1, 2].map(c => { const x = cells[`${r}:${c}`] || {};
    return `<span class="rb-cell ${x.cls || ''}">${face(x.who)}${x.hp ? `<b class="rb-hp">${x.hp}♥</b>` : ''}${x.mark ? `<em class="rb-mark">${x.mark}</em>` : ''}</span>`; }).join('')}</div>`).join('')}</div>${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
}
// v133 (user): what Boost, Empower, Heal, Shield, Aegis do, the element shields and x2, each with its standard face.
function ruSupportHtml() {
  const row = (side, name, text) => { const sd = parseSide(side); return `<div class="ru-sup">${faceHtml(sd, 'mini', '', 'base')}<div><b>${name}</b><span>${text}</span></div></div>`; };
  return `<p>Support sides don't hit. They make someone else's turn better. All of them last until your next turn, unless it says otherwise.</p>
    ${row('Heal 2', 'Heal N', 'Give back N lost HP to anyone. It can\'t go over their max, and it can\'t bring back the dead.')}
    ${row('Shield 2', 'Shield N', 'Like N extra HP for one turn. Hits eat the shield first (the grey hearts). Whatever is left falls off when your next turn starts.')}
    ${row('Aegis 1', 'Aegis N', 'Blocks the next N <b>whole attacks</b> on that unit this turn, no matter how big. Not a dodge: effects like Burn, poison or stun still land, only the damage is stopped.')}
    ${row('Fire Shield 2', 'Fire Shield N', 'A shield of N, plus: immune to Fire attacks this turn, and <b>whoever attacks them starts burning</b> (+1 Burn per hit). A double attack burns them twice.')}
    ${row('Water Shield 2', 'Water Shield N', 'A shield of N, plus: immune to Water attacks this turn, and whoever attacks them is <b>Soaked</b>: their next attack deals 1 less.')}
    ${row('Empower 1', 'Empower +N', '+N damage on an ally\'s unused <b>attack</b> die.')}
    ${row('Assist 4', 'Assist +N', 'Empower for <b>another</b> ally only (Baltus).')}
    ${row('Boost 2', 'Boost +N', '+N on an ally\'s unused attack, <b>shield or heal</b> die. Wider than Empower.')}
    <div class="ru-sup"><div class="die mini face ru-x2"><img src="${art(faceArt(parseSide('Damage 2 +Fire'), 'akuma'))}" alt=""><i class="x2-tag">x2</i></div><div><b>x2 on a die</b><span>When a red <b>x2</b> sits on top of a die, that die <b>activates twice in a row</b> instead of once: two hits, two heals, two shields. Akuma's Rage puts it on his next die.</span></div></div>`;
}
function ruOverlayHtml() {
  const demo = (fx, chip, name, text) => `<div class="ru-sup"><div class="ru-ovdemo">${portraitHtml({ hero: 'akuma' })}${fx}${chip ? `<i class="st-chip ${chip[0]}">${chip[1]}</i>` : ''}</div><div><b>${name}</b><span>${text}</span></div></div>`;
  return `<p>When an effect is on a unit, its stone shows it. Hold any unit for its full card.</p>
    ${demo('<i class="st-fx fx-aegis"></i>', ['c-aegis', '◎1'], 'Aegis bubble', 'A pale blue bubble around the stone. The number is how many whole attacks it still blocks this turn.')}
    ${demo('<i class="st-fx fx-fshield"><b></b><b></b><b></b><b></b></i>', ['c-fireshield', 'F.Shield'], 'Fire Shield', 'An orange rim with flames licking up the sides. Fire can\'t hurt them, and attackers catch fire.')}
    ${demo('<i class="st-fx fx-wshield"><b></b><b></b></i>', ['c-watershield', 'W.Shield'], 'Water Shield', 'A blue rim with ripples washing outward. Water can\'t hurt them, and attackers get soaked.')}
    ${demo('<i class="st-fx fx-burn"><b></b><b></b><b></b></i>', ['c-burn', '🔥-2'], 'Burning', 'Embers rise off the stone. The chip says how much HP it loses when you end the turn, and those hearts glow orange.')}
    ${demo('<i class="st-fx fx-poison"><b></b><b></b><b></b></i>', ['c-poison', '☠2'], 'Poisoned', 'A green haze and bubbles. It loses that much at the end of the turn, the green hearts.')}
    ${demo('', ['c-x2', 'x2 next'], 'x2 coming', 'Rage was used: next turn this unit\'s die gets the x2 and works twice.')}`;
}
function rulesHtml() {
  if (!state.rules) return '';
  const P = ['front', 'mid', 'back'];
  const legend = Object.keys(KW).map(k => `<li id="rules-${k}">${kwName(k)}<span>${KW[k].tip}</span></li>`).join('');
  const sec = (id, title, chips, body) => `<section class="ru-sec"${id ? ` id="rules-${id}"` : ''}><h3>${chips}${title}</h3>${body}</section>`;
  return `<div class="overlay ru-ov" data-action="closeRules"><div class="ru" data-stop>
    <button class="hc-close" data-action="closeRules" aria-label="Close">✕</button>
    <h2 class="ru-title">Rules of the Board</h2>
    <p class="ru-lead">Every die side carries little keyword chips. They tell you <b>who</b> it can hit and <b>how</b> it picks. Tap a chip anywhere in the game to jump here.</p>
    <ul class="ru-legend">${legend}</ul>
    ${sec('', 'The board <small class="ru-na">(not applicable in arena)</small>', '', `<p>Your party stands on 3 rows (front, mid, back) and 3 <b>columns</b>. The enemy stands on its own board the same way. Stand wherever you like, 3 to a row. What matters is <b>who stands in front of whom</b> in each column: the first unit in a column covers everyone behind it.</p>
      ${miniBoard(P, { 'front:1': { who: 'akuma', cls: 'is-front', mark: '1st' }, 'mid:1': { who: 'gideon' }, 'back:1': { who: 'laedina' } }, 'Akuma is first in the middle column. Gideon and Laedina stand behind him. The left and right columns are empty all the way back.')}`)}
    ${sec('M', 'Melee <small class="ru-na">(not applicable in arena)</small>', kwChips(['M']), `<p>A Melee hit can only land on the <b>first unit in a column</b>, the one with nobody in front of it. And whoever swings it must have <b>nobody of their own in front of them</b> in their column: with an ally in front, the die can't be used (monsters too). It's the mirror of Ranged.</p><p><b>Redirects:</b> a Melee hit is aimed at a column, not a person. If its target moves behind someone, or someone steps in front of it, the one now standing first in that column takes the hit, and the arrow moves to them. Ranged hits, single-target poison and areas don't redirect: an area hits whoever stands on its squares.</p>
      ${miniBoard(P, { 'front:1': { who: 'akuma', cls: 'is-hit', mark: '✓' }, 'mid:1': { who: 'gideon', cls: 'is-safe', mark: '✗' }, 'back:1': { who: 'laedina', cls: 'is-safe', mark: '✗' } }, 'A Sword can only hit Akuma here. Gideon and Laedina are covered.')}
      <p>If someone steps in front of a Melee target before the hit lands, <b>they</b> take it instead.</p>`)}
    ${sec('R', 'Ranged <small class="ru-na">(not applicable in arena)</small>', kwChips(['R']), `<p>A Ranged hit can land on <b>anyone</b>, front or back. But whoever uses it needs an <b>ally standing in front of them</b> in the same column. With nobody in front, the die can't be used (monsters too).</p>
      ${miniBoard(P, { 'front:1': { who: 'akuma', cls: 'is-safe', mark: '✗' }, 'mid:1': { who: 'gideon', cls: 'is-hit', mark: '✓' }, 'back:1': { who: 'laedina', cls: 'is-hit', mark: '✓' } }, 'Gideon and Laedina can shoot: someone stands in front of them. Akuma can\'t: nobody covers him.')}`)}
    ${sec('T', 'Targeted', kwChips(['T']), `<p>Targeted is an attack type, like Melee, Ranged and Area: <b>total freedom</b>. It can pick <b>any unit</b>, front or back, covered or not, and it needs no ally in front. Only <b>Untargetable</b> stops it (an area still hits an Untargetable unit). A light Targeted attack wears the <b>knife</b> (the Thief's Backstab).</p>`)}
    ${sec('L', 'Light and Heavy', kwChips(['L', 'H']), `<p><b class="kw-t-L">Light</b>: pick any target you can reach, whatever its HP. <b class="kw-t-H">Heavy</b>: you <b>must</b> hit the target with the <b>most HP</b> among the ones you can reach.</p>
      ${miniBoard(['back', 'front'], { 'back:1': { who: 'm:Stratosphere', hp: 13, cls: 'is-safe' }, 'front:0': { who: 'm:Rogues', hp: 7, cls: 'is-light' }, 'front:1': { who: 'm:Geopolitical', hp: 16, cls: 'is-heavy' } }, 'A Melee Heavy blow must take Geopolitical (16). A Melee Light one can pick him or the Rogue. Stratosphere is covered either way.', true)}`)}
    ${sec('A', 'Area attacks <small class="ru-na">(not applicable in arena)</small>', kwChips(['A']), `<p><b>Area is its own attack type</b>, like Melee, Ranged and Targeted: an Area side never also says Melee, Ranged, Light or Heavy. It covers a block of squares: <b>1x2</b>, <b>2x2</b>, a whole row or the whole <b>3x3</b>. The block is drawn on your board (yellow) as soon as the enemy rolls, and it <b>never moves</b>. Step out of it before the turn ends to dodge.</p>
      <p>Your own Area sides work from <b>any row</b>. Close-range areas (fists, sweeps, slashes, spears) have to start on a square that nobody stands in front of; from there they spread. Thrown areas (vials, waves, volleys, storms) can go anywhere.</p>
      ${miniBoard(P, { 'front:1': { who: 'akuma' }, 'mid:1': { who: 'gideon' }, 'back:1': { who: 'laedina', cls: 'is-area' }, 'back:2': { cls: 'is-area is-anchor', mark: '★' } }, 'Laedina is covered in her column, but the right column is open all the way back. A 1x2 fist can start on the empty square ★ and reach her.')}`)}
    ${sec('P', 'Poison <small class="ru-na">(squares not applicable in arena)</small>', kwChips(['P']), `<p>A <b>poison vial</b> is a 1x1 <b>area</b> (green box). It leaves a <b>poison cloud</b> on its square, and the cloud stays for the fight (vials on the same square stack). Nobody is poisoned when it lands: whoever is <b>standing in a cloud when the turn ends</b> gains that much poison, <b>every turn they stay</b>. Stand in a 1 cloud: 1 damage, then 2, then 3. Step out and it stops growing.</p>
      <p>Once poisoned, it <b>stays on you</b> (☠N): you lose that much at the end of every turn, then it <b>drops by 1</b> (only while you're out of a cloud; standing in one keeps stacking it). A <b>single-target</b> poison hit (Ranged, Melee or Targeted, like a Toxic Dart or Vestia's Venom Bolt) skips the cloud and poisons the one it hits at once. The green hearts show what poison will take this turn.</p>
      ${miniBoard(P, { 'front:1': { who: 'akuma' }, 'front:2': { who: 'gideon', cls: 'is-tox', mark: '☠3' } }, 'A Poison 3 cloud on Gideon\'s square: each turn he ends there adds 3 to his poison.')}`)}
    ${sec('status', 'Statuses', kwChips(['F', 'W', 'C', 'V', 'D', 'T', 'S']), ruStatusHtml())}
    ${sec('X', 'Moving <small class="ru-na">(not applicable in arena)</small>', kwChips(['X']), `<p>Anyone can move, unless they're <b>Rooted</b>. In a fight a unit moves <b>one square</b>: up, down, left or right (swapping with whoever is there), once a turn. <b>Moving costs its roll</b>: after the dice land, a unit uses its die or moves, never both. Before a fight, place your team freely on the Team screen. Just remember: whoever has nobody in front can get hit by Melee.</p>`)}
    ${sec('dice', 'Dice standard', '', ruDiceHtml())}
    ${sec('support', 'Support dice', '', ruSupportHtml())}
    ${sec('overlays', 'Overlays on the tokens', '', ruOverlayHtml())}
    <button class="btn primary ru-done" data-action="closeRules">Got it</button>
  </div></div>`;
}
// v139 (user): every status, colour-coded, with how they play together.
const RU_STATUS = [
  ['regen', '✚', 'Regen', 'Heals its stacks at the start of the turn, then drops by 1. Stacks. (A plant on the die; in a circle when it is self only.)'],
  ['burn', '🔥', 'Burn', 'From Fire damage: +1 stack per hit. Permanent for the fight, stacks, 1 damage per stack at the end of every turn.'],
  ['dampen', '💧', 'Dampen', 'From Water damage: +1 stack per hit. Puts out all Burn. Heals and shields on that unit are cut by its stacks next turn. Dries after a turn.'],
  ['poison', '☠', 'Poison', 'From Toxic (vials, venom). Stacks. Hits its stacks at the end of the turn, then drops by 1.'],
  ['weaken', '⬇', 'Weaken', 'From Curse damage: stacks equal to the damage dealt. Stays all fight. Every 10 stacks = one Doom level (Doom xN: 10 x N damage after 5 turns).'],
  ['strength', '💪', 'Strengthen', 'From Bless: +1 on every attack per stack, for the whole fight. <b>Weaken eats Strengthen first</b>: a Curse on a blessed unit removes its Strengthen stacks before any Weaken lands.'],
  ['regen', '🩸', 'Lifesteal', 'Heals the attacker 1 for every 1 of damage that reaches HP. Shielded damage, burn and poison ticks give nothing.'],
  ['shield', '✧', 'Cleanse', 'The unit wipes itself and its square clean: burn, poison, clouds, dampen, weaken.'],
  ['shield', '➚', 'Direct', 'Ignores shields: the damage goes straight to HP.'],
  ['hide', '◎', 'Targeted', 'Can pick any unit, front or back. Only Untargetable stops it.'],
  ['hide', '⊘', 'Untargetable', 'Can\'t be picked by a single attack. Areas and poison can be aimed at its square but skip it that turn.'],
  // v141 (user, Dec 9): the new statuses
  ['stun', '✦✦', 'Stun', 'Skips its next die or action.'],
  ['mark', '◎+', 'Mark', 'The next hit on it deals +N, then the Mark is gone. Laedina, Baltus.'],
  ['bleed', '🩸', 'Bleeding', 'From Slice (and Dundee\'s Bite). Loses 1 HP every time it acts, straight through shields. Does not stack. Lasts the fight.'],
  ['freeze', '❄', 'Freeze', 'Can\'t move, and its next hit is halved. <b>Fire shatters it</b> for +3. Rodrik\'s Kraken. Thaws after its turn.'],
  ['shock', '⚡', 'Shock', 'When it\'s hit, 1 damage jumps to N neighbours.'],
  ['thorns', '🌵', 'Thorns', 'Melee attackers take N back. Stinger L3, Dundee L3, Spiked Pauldron, Thorn Mail.'],
  ['haste', 'x2', 'x2', 'This die fires twice (Rage x2, Inferno x4, Shadow Partner).'],
  ['echo', '♪', 'Echo', 'A side that becomes the last die your team used this turn.'],
  ['fury', 'Fury', 'Fury', '+1 damage for every missing heart (max +3).'],
  ['doom', '⏳', 'Doom', 'Counts down when your turn ends. At 0: <b>10 damage</b>, straight through shields. Gideon, Kalius\'s Alchemy.'],
  ['silence', 'Mute', 'Silence', 'No die next turn.'],
  ['guard', 'Guard', 'Guard', 'Takes the hits meant for the ally standing right behind him this turn. Stinger L3.'],
  ['stun', '🏳', 'Surrender', 'When your team\'s HP is more than 10 times theirs, the enemies give up and you win (not bosses).'],
];
function ruStatusHtml() {
  return `<p>Statuses show as chips on the stones. <b class="kw-t-F">Fire</b>, <b class="kw-t-W">Water</b> and <b class="kw-t-C">Curse</b> damage add them; a circle around a symbol on a die always means <b class="kw-t-S">Self</b>.</p>
    <ul class="ru-status">${RU_STATUS.map(([c, ic, n, t]) => `<li><i class="st-chip c-${c}">${ic}</i><b>${n}</b><span>${t}</span></li>`).join('')}</ul>`;
}
// The dice standard (user, v112): face positions, frames, and what each symbol means. Drawn from the real faces.
const RU_SYMBOLS = [
  ['sword', 'Light melee', 'Damage 2'], ['hammer', 'Heavy melee', 'Heavy 2'], ['bow', 'Light ranged', 'Bow 2'], ['bolt', 'Heavy ranged', null],
  ['heal', 'Heal', 'Heal 2'], ['shield', 'Shield', 'Shield 2'], ['steal', 'Steal gold', null], ['fire', 'Fire spell', 'Fire 2'],
  ['water', 'Water spell', 'Water 2'], ['empower', 'Empower (+N to an ally)', 'Empower 1'], ['fist', 'Area melee (size on top)', null], ['cleave', 'Area sweep (size on top)', null],
  ['poison', 'Poison area (size on top)', null], ['dodge', 'Dodge', 'Dodge'], ['spear', 'Column melee', 'Spear 2'], ['move', 'Move', 'Move 2'], ['knife', 'Targeted light (knife)', null], ['evilorb', 'Ranged curse', null], ['explosion', 'Fire explosion (size on top)', null],
  // v141 (user, Dec 9): the L2/L3 symbols
  ['volley', 'Arrow volley (area)', 'Volley 2'], ['shieldbash', 'Shield Bash: hit + shield yourself', 'Shield Bash 3'], ['card', 'Card Trick: ranged hit', 'Card Trick 1'], ['bite', 'Bite: melee + Bleed', 'Bite 2'],
  ['smite', 'Smite: hit + heal the ally with least HP', 'Smite 3'], ['mark', 'Mark: next hit on it +N', 'Mark 2'], ['doom', 'Doom: 10 damage in N turns', 'Doom 6'], ['undertow', 'Undertow: pull a backliner forward', 'Undertow 1'],
  ['guard', 'Guard: shield + take hits for the ally behind', 'Guard 3'], ['prayer', 'Prayer: heal everyone', 'Prayer 1'], ['echo', 'Echo: copies your last used die', 'Echo'], ['antidote', 'Antidote: cleanse an ally', 'Antidote'],
  ['riposte', 'Riposte: dodge + hit every attacker at once', 'Riposte 2'], ['lastrites', 'Last Rites: nobody drops below 1', 'Last Rites 4'], ['shadow', 'Shadow Partner: an ally fires twice', 'Shadow Partner 4'],
  ['blank', 'Blank: nothing', 'Blank'],
];
function ruDiceHtml() {
  const dd = HEROES.dundee.levels[1].sides;
  const net = NET6.map(([n, r, c]) => `<div class="ru-pos" style="grid-row:${r};grid-column:${c}">${faceHtml(dd[n - 1], 'net', '', 'dundee')}<b>${FACE_POS_NAME[FACE_POS[n - 1]]}</b></div>`).join('');
  const foe = { 'bolt': 'std|zaza|bolt||3|', 'steal': 'std|foe|steal||3|', 'fist': 'std|neon|fist|2x2|2|', 'cleave': 'std|zaza|cleave|2x2|2|', 'poison': 'std|neon|poison|1x1|3|', 'knife': 'std|foe|knife||2|', 'evilorb': 'std|orc|evilorb||1|', 'explosion': 'std|ricardo|explosion|3x3|2|' };
  const syms = RU_SYMBOLS.map(([k, label, side]) => `<li><img src="${art(foe[k] || faceArt(parseSide(side), 'plain'))}" alt=""><span>${label}</span></li>`).join('');
  const frame = (key, t) => `<figure><img src="${art(key)}" alt=""><figcaption>${t}</figcaption></figure>`;
  return `<p>Every die is a <b>d6</b>, and its six sides always sit in the same places. The <b>Ult</b> side (the back of the die) holds the ultimate, and for pawns and enemies their best side. The <b>worst</b> side always sits on the <b>Right</b>, the second worst on the <b>Bottom</b>.</p>
    <div class="ru-net">${net}</div>
    <p class="ru-cap">Dundee's die laid flat. Ult, Left, Middle and Right go round the die; Top and Bottom sit over and under the Middle. Items can aim at a position: <i>+1 to your Middle</i>, <i>copy your Top onto your Middle</i>, <i>your Right becomes Shield 2</i>.</p>
    <p>A symbol always means the same thing. Only the colours and the rim change with the owner: heroes, special pawns and bosses get a <b>thick coloured rim</b>, pawns and small enemies a <b>thin black rim</b>. The number sits bottom right (it can read +1 or -1). Area sides print their size top left. The X is always the same red X.</p>
    <div class="ru-frames">${frame('std|dundee|sword||2|', 'Hero')}${frame('std|sgexs|sword||2|', 'Special pawn')}${frame('std|ladian|sword||2|', 'Pawn')}${frame('std|foe|sword||2|', 'Small enemy')}${frame('std|neon|sword||4|', 'Boss')}${frame('std|dundee|chomp||7|u', 'Ultimate')}</div>
    <ul class="ru-syms">${syms}</ul>`;
}
// The keywords of a side, for the chips (user, Dec 15): ONE attack type per side, never two.
//   A (Area) | T (Targeted) | R (Ranged) | M (Melee). An area never also shows M/R or L/H; a Targeted side never shows R/M.
//   Then the weight for single hits (L/H; Targeted only shows H), then the effects (statuses, Self).
const AREA_TAGS = ['area', 'column', 'all', 'row'];
function heroSideType(sd) {
  const t = sd.tags || [];
  if (sd.action === 'Poison' || sd.area || sd.kraken || AREA_TAGS.some(x => t.includes(x))) return 'A';
  if (t.includes('targeted')) return 'T';
  return t.includes('ranged') ? 'R' : 'M';
}
function foeSideType(sd, fa = foeAct(sd)) {
  if (fa.area || fa.row || fa.all || fa.col || sd.action === 'Gas' || (sd.action === 'Poison' && !poisonTargeted(sd))) return 'A';
  if (fa.any) return 'T';
  return fa.reach || null;
}
function foeKw(sd) {
  if (!sd) return [];
  const fa = foeAct(sd), out = [], type = foeSideType(sd, fa);
  const hits = fa.attack || sd.action === 'Poison';
  if (type && (hits || fa.aims || ['Seduce', 'Silence'].includes(sd.action))) out.push(type);
  if (hits && type !== 'A') { if (fa.heavy) out.push('H'); else if (type !== 'T') out.push('L'); }
  if (sd.action === 'Poison' || sd.action === 'Gas') out.push('P');
  if (fa.self || sd.selfHeal || sd.action === 'Hide') out.push('S');
  return out.concat(statusKw([fa.element && fa.element.toLowerCase(), fa.curse && 'curse', (fa.lifesteal || sd.lifesteal) && 'lifesteal', fa.direct && 'direct', fa.bleed && 'slice', fa.tox && 'toxic', (fa.wind || sd.wind) && 'wind', fa.electric && 'electric'].filter(Boolean)));
}
function heroKw(sd) {
  if (!sd) return [];
  const t = sd.tags || [], atk = ['Damage', 'Colossus', 'Stun'].includes(sd.action);
  if (!atk && sd.action !== 'Poison' && !t.includes('targeted')) return SELF_HERO.has(sd.action) ? ['S'] : [];
  const type = heroSideType(sd), out = [type];
  if (atk && type !== 'A') { if (sd.heavy || sd.action === 'Colossus') out.push('H'); else if (type !== 'T') out.push('L'); }
  if (sd.action === 'Poison') out.push('P');
  return out.concat(statusKw(t));
}
// Single-target attacks a monster can make right now: Melee only the front of each column.
function foeTargets(m, roll) {
  const fa = foeAct(roll), open = livingHeroes().filter(h => !h.untargetable && !h.charmed);
  let pool = fa.reach === 'M' && !arenaVs() ? open.filter(heroIsFront) : open;
  if (fa.heavy && pool.length) { const top = Math.max(...pool.map(h => h.hp)); pool = pool.filter(h => h.hp === top); }
  return pool;
}
// A Ranged side with no ally in front of the monster can't be used (user rule, both sides).
// Ranged needs an ally in front; Melee can't have one (user, v109). Either way the side is wasted.
const foeNoCover = (m, roll) => !arenaVs() && !(typeof freeAim202 === 'function' && freeAim202(m)) && !!(roll && (foeAct(roll).reach === 'R' ? !foeCovered(m) : foeAct(roll).reach === 'M' && foeCovered(m)));
// Where a Melee area starts: the open square that catches the most heroes (ties: random).
function aimArea(m, roll) {
  const fa = foeAct(roll), open = livingHeroes().filter(h => !h.untargetable && !h.charmed);
  const horse = (m.kind || m.name) === 'Criminal (Assassin)' && open.find(h => h.escort); // v139 (user): the assassin was hired for the horse
  if (horse) return { row: horse.row, pos: horse.pos };
  const cells = ROWS.flatMap(r => Array.from({ length: ROW_SIZE }, (_, c) => ({ row: r, pos: c }))).filter(c => fa.reach !== 'M' || openSquare(c.row, c.pos));
  let best = [], score = -1;
  for (const c of cells) { const n = open.filter(h => areaCells(c, fa.area).has(`${h.row}:${h.pos}`)).length; if (n > score) { score = n; best = [c]; } else if (n === score) best.push(c); }
  return best.length ? pick(best) : null;
}
// The whole intent for a monster's roll: who, which row, which square. Squares and rows never move after this.
function makeIntent(m, roll) {
  const fa = foeAct(roll);
  if (foeNoCover(m, roll)) return { targetId: null, roll, noCover: true };
  if (fa.area) { const c = aimArea(m, roll); const t = c && livingHeroes().find(h => !h.charmed && areaCells(c, fa.area).has(`${h.row}:${h.pos}`)); return { targetId: t ? t.id : null, roll, cell: c ? `${c.row}:${c.pos}` : null }; }
  const t = isFoeAttack(roll) || fa.aims ? aimFor(m, roll) : null;
  if (fa.row) { const rows = ROWS.map(r => [r, livingHeroes().filter(h => !h.charmed && !h.untargetable && h.row === r).length]).sort((a, b) => b[1] - a[1]); return { targetId: t ? t.id : null, roll, row: rows[0][1] ? rows[0][0] : 'front', cell: t ? `${t.row}:${t.pos}` : null }; }
  return { targetId: t ? t.id : null, roll, row: t ? t.row : 'front', cell: t ? `${t.row}:${t.pos}` : null };
}
// The hero a single Melee hit lands on: its target, unless someone now stands in front of it (they take it instead).
function meleeVictim(m, t) {
  if (!t || t.dead || foeAct(m.intent.roll).reach !== 'M' || arenaVs()) return t;
  const f = heroFirstInCol(t.pos);
  return f && f !== t ? f : t;
}

// Who a monster's side goes for. Melee: the front row first. Bow: the back row first. Fire: anyone.
// Backstab: the weakest hero, any row. Wave: the front row (all of it; the line points at one of them).
function aimFor(m, roll) {
  const open = livingHeroes().filter(h => !h.untargetable && !h.charmed);
  if (!open.length) return null;
  const a = roll && roll.action;
  if (a === 'Seduce' || a === 'Silence') { const heroes = open.filter(h => !h.pawn); return pick(heroes.length ? heroes : open); } // goes for a real hero first
  if (a === 'Bow') { for (const r of [...ROWS].reverse()) { const inRow = open.filter(h => h.row === r); if (inRow.length) return smartPick(m, roll, inRow); } }
  if (a === 'Backstab') { const low = Math.min(...open.map(h => h.hp)); return pick(open.filter(h => h.hp === low)); }
  const pool = foeTargets(m, roll); // Melee: the front of a column; Ranged: anyone. Heavy: the most HP.
  return pool.length ? (foeAct(roll).heavy ? pick(pool) : smartPick(m, roll, pool)) : null;
}
// v138 (user: "could have cut down one of my guys but chose another"): a Light attack goes for a kill when it has one
// (a real hero over a pawn), else it leans toward whoever is lowest after shields. Still some chance of a random pick.
function smartPick(m, roll, pool) {
  if (!isFoeAttack(roll) || pool.length < 2) return pick(pool);
  const dmg = (roll.value || 0) + rallyFor(m), eff = h => h.hp + (h.shield || 0);
  const kills = pool.filter(h => eff(h) <= dmg);
  if (kills.length) { const heroes = kills.filter(h => !h.pawn); return pick(heroes.length ? heroes : kills); }
  if (Math.random() < .25) return pick(pool);
  const low = Math.min(...pool.map(eff));
  return pick(pool.filter(h => eff(h) === low));
}
const foeAct = roll => { let fa = FOE_ACTIONS[(roll && roll.action) || 'Hit'] || FOE_ACTIONS.Hit; if (roll && roll.heavy && !fa.heavy) fa = { ...fa, heavy: true }; if (roll && roll.stun && !fa.stun) fa = { ...fa, stun: true }; if (roll && roll.curse && !fa.curse) fa = { ...fa, curse: true }; if (roll && roll.bleed && !fa.bleed) fa = { ...fa, bleed: true }; return fa; }; // a side can be Heavy on its own (Vestia's Venom)
const isFoeAttack = roll => foeAct(roll).attack;
// Rally: other monsters' attacks this turn get +N (from every rallying monster still standing).
// v136 (user): Empower/Rally is spent right after the roll like a heal or shield: its buff is on the others already, even
// if the rallier dies during your turn, and the rallier dims with a check (it has done its part).
function rallyFor(m) {
  return state.monsters.filter(x => x !== m && x.intent && x.intent.roll.action === 'Rally' && (x.intent.done || (x.hp > 0 && !x.confused && !willFlee(x))) && !state.hidden.has(x.id))
    .reduce((a, x) => a + x.intent.roll.value, 0);
}
// What a monster's attack will do: one entry per hero it hits.
function hitsOf(m) {
  const roll = m.intent && m.intent.roll;
  if (!roll || !isFoeAttack(roll) || m.confused || m.stunned || willFlee(m) || m.intent.noCover || foeNoCover(m, roll)) return []; // v136: live, so killing its cover clears the arrow and the preview
  const t = meleeVictim(m, hero(m.intent.targetId)), fa0 = foeAct(roll);
  if (t && t.untargetable && !(fa0.area || fa0.row || fa0.all || fa0.col)) return []; // untargetable dodges a single hit; an area just skips them
  const dmg = Math.max(0, roll.value + rallyFor(m) + (m.strength || 0) - (m.soaked || 0)); // v139: Strengthen adds
  const el = foeAct(roll).element || m.element;
  const fa = foeAct(roll), open = livingHeroes().filter(h => !h.untargetable && !h.charmed);
  const big = fa.area && !(fa.area[0] === 1 && fa.area[1] === 1);
  const who = arenaVs() && (fa.row || fa.all || big) ? open // Arena: an area hits both, unless it's 1x1
    : arenaVs() && fa.area ? (t && !t.dead ? [t] : [])
    : fa.row ? open.filter(h => h.row === (m.intent.row || (t ? t.row : 'front')))
    : fa.col ? (() => { const at = areaAnchor(m); return at ? open.filter(h => h.pos === at.pos) : []; })() // v144 Slash: the whole column
    : fa.all ? open
    : fa.area ? (() => { const at = areaAnchor(m); return at ? open.filter(h => areaCells(at, fa.area).has(`${h.row}:${h.pos}`)) : []; })()
    : t && !t.dead ? [t] : [];
  return who.map(h => ({ hero: h, dmg: dmg, pierce: !!foeAct(roll).pierce || !!fa.direct, el })); // v139: Weaken = +1 taken per stack
}
// A block of your board that holds the target, [rows, cols]: 1x2 = it and the square beside it, 2x2 adds the row behind (or in front, at the back).
// Area attacks are drawn on the board when the intent shows and never follow anyone (user, v102): they're anchored
// on the square the target stood on at that moment.
function areaAnchor(m) {
  if (m.intent && m.intent.cell) { const [row, pos] = m.intent.cell.split(':'); return { row, pos: Number(pos) }; }
  const t = m.intent && hero(m.intent.targetId); return t && !t.dead ? { row: t.row, pos: t.pos } : null;
}
function areaCells(t, area = [2, 2]) {
  const ri = ROWS.indexOf(t.row), r2 = ROWS[ri + 1] || ROWS[ri - 1], p2 = t.pos + 1 < ROW_SIZE ? t.pos + 1 : t.pos - 1;
  const rows = area[0] > 1 ? [t.row, r2] : [t.row], cols = area[1] > 1 ? [t.pos, p2] : [t.pos];
  return new Set(rows.flatMap(r => cols.map(p => `${r}:${p}`)));
}
// v137 poison rule (user): a poison VIAL is a 1x1 area. It leaves a poison cloud on its square (it stays, and stacks).
// Nobody is poisoned when it lands: whoever stands in a cloud when the turn ends is poisoned (at least as strong as
// the cloud), and every poisoned unit loses its poison each turn wherever it goes. A TARGETED poison (Vestia's Venom
// Bolt, and anything in the Arena) poisons the character it hits, no cloud.
const poisonTargeted = roll => !!roll && roll.action === 'Poison' && (!!roll.zaza || arenaVs());
// Gas on your board (the Stentor's poison): square "row:pos" -> damage each turn to whoever stands there. Stacks.
const pzoneAt = (row, pos) => (state.pzones || {})[`${row}:${pos}`] || 0;
function addPzone(key, n) { (state.pzones = state.pzones || {})[key] = (state.pzones[key] || 0) + n; }
async function pzoneTick() {
  for (const h of livingHeroes().filter(x => !x.charmed && pzoneAt(x.row, x.pos) > 0)) { h.tox = (h.tox || 0) + pzoneAt(h.row, h.pos); log(`${h.name} ends the turn in the cloud: poison grows to ${h.tox} a turn.`); } // v138: every turn in a cloud adds it
  for (const h of livingHeroes().filter(x => !x.charmed && x.tox > 0)) {
    const d = h.tox || 0;
    const dd = tickHit(h, d); state.hits = { [h.id]: dd };
    log(`${h.name} chokes on the poison: ${dd} damage${dd < d ? ` (shield took ${d - dd})` : ''}.`);
    if (!pzoneAt(h.row, h.pos)) h.tox = Math.max(0, d - 1); // v139: out of the clouds, poison fades by 1 a turn
    if (h.hp === 0) { h.dead = true; h.killedBy = h.killedBy || { who: 'Poison', how: 'poison cloud' }; log(`${h.name} died. Dead stays dead.`); }
    if (!INSTANT) { flash(h.id, 'is-poisoned'); Sfx.poison && Sfx.poison(); render(); await pause(500); }
  }
  for (const h of livingHeroes().filter(x => !x.charmed && x.burn > 0)) { // v139: Fire damage burns heroes too
    const bd = tickHit(h, h.burn); state.hits = { [h.id]: bd };
    log(`${h.name} burns for ${bd}.`);
    if (h.hp === 0) { h.dead = true; h.killedBy = h.killedBy || { who: 'Burn', how: 'fire' }; log(`${h.name} died. Dead stays dead.`); }
    if (!INSTANT) { flash(h.id, 'is-burning'); render(); await pause(450); }
  }
  sweepCommanders();
}
// Poison rule (user, v101, everywhere): poison that lands on someone stays on them (tox) for the fight,
// and every turn they lose their tox plus the gas on the square they stand on. v140: shields soak it first.
async function poisonLands(list, v) {
  for (const h of list.filter(x => x && !x.dead && x.hp > 0)) {
    h.tox = (h.tox || 0) + v;
    log(`${h.name} is poisoned: ${h.tox} a turn, wherever they stand.`);
    if (!INSTANT) { flash(h.id, 'is-poisoned'); render(); await pause(300); }
  }
}
// The Stentor button: the next 2 turns they roll Stentor L2's die and wear its look. Then the suit comes off.
async function suitUp(m) {
  m.suit = { turns: STENTOR_SUIT.turns, name: m.name, portrait: m.portrait || null, sides: m.sides };
  m.sides = foeSides(STENTOR_SUIT.name); m.portrait = STENTOR_SUIT.portrait;
  log(`${m.label} ${m.name} hits the button: the Stentor suit closes over them for ${STENTOR_SUIT.turns} turns.`);
  if (!INSTANT) { await stentorUlt(m.suit.name, document.querySelector(`[data-die="${m.id}"]`), () => render()); flash(m.id, 'is-suited'); await pause(500); }
}
// The Stentor ultimate (user, v99): the board darkens, their full portrait glides up out of the token and pans,
// neon-blue pixel text says "For my homeland...", smoke rolls over them and clears on the suit, then back to the fight.
// Transform and opacity only. A tap skips to the end. onSwap runs under the smoke (that's where the board re-renders).
function stentorUlt(name, fromEl, onSwap) {
  const before = MONSTER_CARDS[name.toLowerCase()], after = MONSTER_CARDS[STENTOR_SUIT.name.toLowerCase()];
  if (reduced() || !before || !after) { if (onSwap) onSwap(); return Promise.resolve(); }
  return new Promise(resolve => {
    const box = $app.getBoundingClientRect();
    const w = Math.min(box.width * 0.82, 420), h = w * 1.42;
    const ov = document.createElement('div');
    ov.className = 'stu';
    ov.innerHTML = `<i class="stu-dark"></i>
      <div class="stu-card" style="width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px">
        <img class="stu-pic a" src="${art(before)}" alt=""><img class="stu-pic b" src="${art(after)}" alt="">
        ${[1, 2, 3, 4, 5].map(i => `<img class="stu-smoke s${i}" src="${art(i % 2 ? 'art/jacha/smoke1.png' : 'art/jacha/smoke2.png')}" alt="">`).join('')}
        <i class="stu-flash"></i>
      </div>
      <p class="stu-say"></p>`;
    document.body.appendChild(ov);
    const card = ov.querySelector('.stu-card'), A = ov.querySelector('.a'), B = ov.querySelector('.b'), say = ov.querySelector('.stu-say');
    const T = ms => ms; // one place to slow it all down later
    const timers = [], anims = [];
    const at = (ms, f) => timers.push(setTimeout(f, T(ms)));
    const go = (el, k, o) => { const a = el.animate(k, { fill: 'both', ...o }); anims.push(a); return a; };
    // from the token to the middle of the screen
    const r = fromEl ? fromEl.getBoundingClientRect() : { left: innerWidth / 2 - 20, top: innerHeight / 2 - 20, width: 40, height: 40 };
    const dx = r.left + r.width / 2 - innerWidth / 2, dy = r.top + r.height / 2 - innerHeight / 2, s0 = Math.max(0.08, r.width / w);
    go(ov.querySelector('.stu-dark'), [{ opacity: 0 }, { opacity: 1 }], { duration: T(650), easing: 'ease-out' });
    go(card, [{ transform: `translate(${dx}px,${dy}px) scale(${s0})`, opacity: 0.2 }, { transform: 'translate(0,0) scale(1)', opacity: 1 }], { duration: T(800), easing: 'cubic-bezier(.2,.8,.2,1)' });
    go(A, [{ transform: 'scale(1.18) translateY(5%)' }, { transform: 'scale(1.06) translateY(-3%)' }], { duration: T(3600), easing: 'ease-in-out' }); // the slow pan
    Sfx.rumble && Sfx.rumble();
    // "For my homeland..." in neon pixel letters, the dots slower
    const line = 'For my homeland...';
    let i = 0;
    const type = () => { if (!ov.isConnected) return; say.textContent = line.slice(0, ++i); if (i % 2 && Sfx.typeBlip) Sfx.typeBlip(); if (i < line.length) timers.push(setTimeout(type, T(line[i - 1] === '.' || line[i] === '.' ? 260 : 70))); };
    at(900, () => { go(say, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: T(350), easing: 'ease-out' }); type(); });
    // smoke rolls in, the suit is under it when it clears
    at(3000, () => {
      Sfx.whoosh && Sfx.whoosh();
      ov.querySelectorAll('.stu-smoke').forEach((el, k) => go(el, [
        { opacity: 0, transform: `translate(${(k - 2) * 18}%, 30%) scale(.5) rotate(${k * 40}deg)` },
        { opacity: 0.95, transform: `translate(${(k - 2) * 8}%, 0) scale(1.35) rotate(${k * 40 + 25}deg)`, offset: 0.45 },
        { opacity: 0, transform: `translate(${(k - 2) * -10}%, -25%) scale(1.9) rotate(${k * 40 + 50}deg)` }],
        { duration: T(2000), delay: T(k * 70), easing: 'ease-in-out' }));
    });
    at(3750, () => {
      Sfx.whiteout ? Sfx.whiteout() : Sfx.reveal && Sfx.reveal(true);
      go(ov.querySelector('.stu-flash'), [{ opacity: 0 }, { opacity: 0.85 }, { opacity: 0 }], { duration: T(700), easing: 'ease-out' });
      go(A, [{ opacity: 1 }, { opacity: 0 }], { duration: T(600), easing: 'ease-in-out' });
      go(B, [{ opacity: 0, transform: 'scale(1.12) translateY(3%)' }, { opacity: 1, transform: 'scale(1.04) translateY(-1%)' }], { duration: T(1500), easing: 'ease-out' });
      if (onSwap) { onSwap(); onSwap = null; }
    });
    let ended = false;
    const end = () => {
      if (ended) return; ended = true;
      timers.forEach(clearTimeout);
      if (onSwap) { onSwap(); onSwap = null; }
      const r2 = fromEl && fromEl.isConnected ? fromEl.getBoundingClientRect() : r;
      const ex = r2.left + r2.width / 2 - innerWidth / 2, ey = r2.top + r2.height / 2 - innerHeight / 2;
      ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, easing: 'ease-in', fill: 'both' });
      card.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${ex}px,${ey}px) scale(${s0})` }], { duration: 650, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'both' })
        .finished.then(() => { ov.remove(); resolve(); }, () => { ov.remove(); resolve(); });
    };
    at(5300, end);
    ov.addEventListener('pointerdown', () => { anims.forEach(a => { try { a.finish(); } catch (e) {} }); say.textContent = line; end(); });
  });
}
function suitTick() { // at the start of a turn: one more suited turn used up, or the suit comes off
  for (const m of livingMonsters().filter(x => x.suit)) {
    if (m.suit.turns > 0) { m.suit.turns--; continue; }
    m.sides = m.suit.sides; m.portrait = m.suit.portrait; m.suit = null;
    log(`${m.label} ${m.name}'s Stentor suit powers down.`);
  }
}
// Shield: goes to the most hurt monster (by share of HP), itself included.
function foeShieldTarget(m) {
  const alive = livingMonsters();
  return alive.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] || m;
}
// Monsters aiming at someone who died pick someone else. (Untargetable cancels the attack instead.)
function retarget() {
  for (const m of livingMonsters()) {
    const t = hero(m.intent.targetId);
    if (!isFoeAttack(m.intent.roll) && !foeAct(m.intent.roll).aims) continue;
    if (!t || t.dead) {
      const n = aimFor(m, m.intent.roll);
      m.intent.targetId = n ? n.id : null;
      if (n) log(`${m.label} ${m.name} turns to ${n.name}.`);
    }
  }
}

// ---------- turns ----------
// v165 (user): enemies that Curse act before the ones that just hit, so the Weaken is on the target when the hits land.
function foeTurnOrder(list) { const c = m => !!(m.intent && foeAct(m.intent.roll).curse); return [...list.filter(c), ...list.filter(m => !c(m))]; }

// Monsters go first: they throw and declare who they'll hit. Then you roll.
function startTurn() {
  state.phase = 'intent'; state.ourRoll = false;
  state.rerolls = REROLLS_PER_TURN;
  state.pawnsRolled = false;
  state.selected = null; state.moving = null;
  for (const h of state.heroes) { h.locked = false; h.used = false; h.moved = false; h.roll = null; h.shield = 0; h.untargetable = false; h.wards = []; h.counters = []; h.aegis = 0; h.double = h.double === 'armed' ? 'ready' : null; } // x2: armed by Rage this turn, ready next turn, gone after
  for (const h of livingHeroes().filter(x => x.regen > 0)) { // Regen: heal, then it drops by 1
    const healed = Math.min(cutByDampen(h, h.regen), h.maxHp - h.hp);
    h.hp += healed; state.heals[h.id] = healed;
    if (healed) log(`${h.name} regenerates ${healed}.`);
    h.regen--;
  }
  for (const m of state.monsters) { m.shield = 0; m.stunned = false; m.silenced = false; if (m.soakUsed) { m.soaked = 0; m.soakUsed = false; } } // last turn's monster shields fall off, stuns wear off
  for (const h of state.heroes) { h.stunned = !!h.stun || h.silence > 0; h.stun = 0; if (h.silence > 0) h.silence--; } // stunned last turn (or silenced): no roll this turn
  v141TurnStart(); state.usedIds = {};
  returnAway(); state.charmSpots = {};
  for (const h of state.heroes) { h.charmed = !!h.seduce && !h.dead; h.seduce = 0; } // seduced last turn: on their side this turn
  for (const h of livingHeroes().filter(x => x.charmed)) placeCharmed(h); // they walk over to the enemy board
  suitTick();
  for (const m of livingMonsters().filter(x => passiveOf(x) === 'orcHeal' && x.hp < x.maxHp)) { // v139 (user): the orcs heal 1 every turn, red aura
    const got = Math.min(cutByDampen(m, 1), m.maxHp - m.hp); if (!got) continue;
    m.hp += got; state.heals = { ...(state.heals || {}), [m.id]: got }; m.orcAura = performance.now(); { const id = m.id; setTimeout(() => flash(id, 'is-orcheal'), 80); }
    log(`${m.label} ${m.name} grunts and heals ${got} (orc blood).`);
  }
  for (const m of livingMonsters().filter(x => passiveOf(x) === 'thornGrow')) { // v144 (user): Infinite gains 1 Thorns every turn, and flashes red
    m.thorns = (m.thorns || 0) + 1; { const id = m.id; setTimeout(() => flash(id, 'is-thorngrow'), 80); }
    log(`${m.label} ${m.name}'s passive: Thorns ${m.thorns}. Melee attackers take ${m.thorns} back.`);
  }
  for (const m of livingMonsters()) {
    const roll = rollMonster(m);
    m.intent = makeIntent(m, roll);
  }
  if (state.testMode && state.turn === 1 && state.testOpen && state.testOpen !== 'random') { // test: everyone who can, opens with this side
    for (const m of livingMonsters()) {
      const i = (m.sides || []).findIndex(sd => sd.action === state.testOpen);
      if (i < 0) continue;
      const sd = m.sides[i], roll = { thrown: [{ side: i + 1, kept: true }], side: i + 1, action: sd.action, value: sd.value, pink: sd.pink, neon: sd.neon, zaza: sd.zaza, heavy: sd.heavy, stun: sd.stun, curse: sd.curse, bleed: sd.bleed, ult: sd.ult, face: sd.face, fstyle: sd.fstyle };
      m.intent = makeIntent(m, roll);
    }
  }
  const shields = () => { // a rolled Shield goes up at once, so it protects them during your turn
    for (const m of livingMonsters().filter(x => x.intent.roll.action === 'Heal')) { // heals land at once too (user, v118)
      const to = foeShieldTarget(m), healed = Math.min(cutByDampen(to, m.intent.roll.value), to.maxHp - to.hp);
      to.hp += healed; m.intent.allyId = to.id; m.intent.done = true;
      if (!INSTANT) flash(to.id, 'is-confused');
      log(`${m.label} ${m.name} heals ${to === m ? 'itself' : to.label + ' ' + to.name} for ${healed}.`);
    }
    for (const m of livingMonsters().filter(x => x.intent.roll.action === 'Rally' && !x.confused && !x.stunned && !x.silenced)) { m.intent.done = true; log(`${m.label} ${m.name} rallies the others: +${m.intent.roll.value} to their attacks this turn.`); }
    for (const m of livingMonsters().filter(x => x.intent.roll.action === 'Shield')) {
      const to = foeShieldTarget(m), got = cutByDampen(to, m.intent.roll.value); to.shield = (to.shield || 0) + got; m.intent.allyId = to.id; m.intent.done = true; // its die is spent (user, v127)
      log(`${m.label} ${m.name} shields ${to === m ? 'itself' : to.label + ' ' + to.name} for ${got}.`);
    }
    for (const m of livingMonsters().filter(x => ['Mend', 'Bless', 'Regrow', 'Cleanse'].includes(x.intent.roll.action) && !x.stunned && !x.silenced)) { // v139: self sides (a circle on the face)
      const v = m.intent.roll.value, a = m.intent.roll.action; m.intent.allyId = m.id; m.intent.done = true;
      if (a === 'Cleanse') cleanseUnit(m, cellKey(m), state.zones); // v144 Infinite
      if (a === 'Mend') { const healed = Math.min(cutByDampen(m, v), m.maxHp - m.hp); m.hp += healed; log(`${m.label} ${m.name} mends itself for ${healed}.`); cleanseUnit(m, cellKey(m), state.zones); }
      if (a === 'Bless') { m.strength = (m.strength || 0) + v; log(`${m.label} ${m.name} blesses itself: Strengthen ${m.strength} (+${m.strength} on every attack).`); }
      if (a === 'Regrow') { m.regen = (m.regen || 0) + v; log(`${m.label} ${m.name} regrows: Regen ${m.regen}.`); }
      if (!INSTANT) flash(m.id, 'is-confused');
    }
  };
  // Seduced pawns are their pawns now: they roll with the monsters (pawns never reroll). Seduced heroes roll later,
  // just before your heroes: their pawns, your pawns, their heroes, your heroes.
  const theirPawns = livingHeroes().filter(h => h.charmed && h.pawn && !h.stunned);
  for (const h of theirPawns) charmRoll(h);
  if (arenaVs()) { // v134 Arena: everyone's dice roll together in the little box when you press Roll
    for (const h of theirPawns) h.roll = null;
    state.hidden = new Set(livingMonsters().map(m => m.id)); state.arenaShields = shields;
    return render();
  }
  animateRoll([{ title: 'Monsters roll', units: livingMonsters() }, { title: 'Their pawns roll', units: theirPawns }], () => { shields(); render(); });
}

// Your roll comes in two presses: Roll throws the pawns, then Roll heroes throws the heroes
// (heroes can reroll after). No pawns: one press throws the heroes.
function rollParty() {
  if (state.rolling) return;
  state.ourRoll = true; // the field moves up and our dice roll at the bottom
  feelRoll();
  state.undo = [];
  state.warn = null;
  for (const h of livingHeroes().filter(x => x.stunned && !x.roll)) { h.roll = { action: 'Blank', value: 0, thrown: [], tags: [], stunned: true }; h.used = true; }
  const pawns = livingHeroes().filter(h => h.pawn && !h.stunned && !h.charmed), heroes = livingHeroes().filter(h => !h.pawn && !h.stunned && !h.charmed); // the seduced already rolled, on the other side
  const theirs = livingHeroes().filter(h => h.charmed && !h.pawn && !h.stunned && !h.roll); // seduced heroes: their AI rolls (and rerolls)
  const theirPhase = () => { for (const h of theirs) charmRoll(h); return { title: 'Their heroes roll', units: theirs }; };
  if (arenaVs()) { // the Arena: both sides at once, in one box. Their dice stay put while you reroll yours.
    state.phase = 'rolling'; state.pawnsRolled = true;
    const ours = [...heroes, ...pawns], foes = livingMonsters();
    for (const h of [...ours, ...theirs]) h.roll = rollHero(h);
    if (!canReroll()) state.rerolls = 0;
    return animateRoll([{ title: 'Roll!', units: [...foes, ...ours, ...theirs] }], () => {
      const f = state.arenaShields; state.arenaShields = null; if (f) f();
      // v139 (user): after the first throw their dice fly home to their slabs; only ours stay in the box to reroll
      if (INSTANT || !Tray.count) { state.hidden.clear(); return afterRoll(); }
      const targets = {}; for (const u of foes) if (u.intent) for (const t of throwsFor(u)) targets[t.key] = document.querySelector(`[data-die="${u.id}"]`);
      Tray.flyOut(targets, true, true).then(() => { state.hidden.clear(); afterRoll(); });
    }, { stay: true });
  }
  if (pawns.length && !state.pawnsRolled) {
    for (const h of pawns) h.roll = rollHero(h);
    state.pawnsRolled = true;
    if (heroes.length) return animateRoll([{ title: 'Pawns roll', units: pawns }], () => render());
    state.phase = 'rolling';
    if (!canReroll()) state.rerolls = 0;
    return animateRoll([{ title: 'Pawns roll', units: pawns }, theirPhase()], afterRoll);
  }
  state.phase = 'rolling';
  const them = theirPhase();
  for (const h of heroes) h.roll = rollHero(h);
  for (const h of pawns) if (!h.roll) h.roll = rollHero(h); // joined after the pawn roll
  if (!canReroll()) state.rerolls = 0; // pawns can't reroll, so nothing to wait for
  animateRoll([them, { title: 'Heroes roll', units: heroes }], afterRoll, { stay: heroes.length > 0 });
}

function canReroll() { return livingHeroes().some(h => !h.pawn || RULES.pawnsCanReroll); }

function afterRoll() {
  if (state.phase === 'rolling' && state.rerolls === 0) return doneRolling();
  render();
}

// ---------- the tray ----------

function dieStyleOf(h) { const d = h && HEROES[h.hero || h]; return d ? d.dieStyle : null; }
function sideFace(side, style) {
  const a = ACTIONS[side.action];
  const sub = (side.tags || []).map(t => TAGS[t].short).join('');
  const text = side.action === 'Blank' ? '' : NO_NUMBER[side.action] || side.value;
  return { img: art(faceArt(side, style)), text, bg: a.color, fg: a.ink, glyph: side.action, sub: side.pool ? side.pool.slice(0, 3).toUpperCase() : sub };
}

// A die face as HTML: the kit's art when there is a face for it, else the old coloured square.
function faceHtml(sd, cls = '', extra = '', style = null) {
  const pic = faceArt(sd, style);
  if (pic) return `<span class="die face ${cls}${KITE_STYLES.has(pic.split('/')[2]) ? ' is-kite' : ''}" ${extra}><img src="${art(pic)}" alt="${sd.action}${sd.value ? ' ' + sd.value : ''}"></span>`;
  const a = ACTIONS[sd.action] || ACTIONS.Blank;
  return `<span class="die ${cls}" ${extra} style="background:${a.color};color:${a.ink}">${sd.action === 'Blank' ? '–' : NO_NUMBER[sd.action] || sd.value}</span>`;
}
function heroFaces(h) { const st = dieStyleOf(h); return liveSides(h).map(sd => sideFace(sd, st)); }
// Faces for the sides with no number.
const NO_NUMBER = { Untargetable: 'U', Recruit: '+' };

function monsterFaces(m) {
  if (m.sides) return m.sides.map(sd => ({ img: art(foeFaceArt(sd)), text: sd.value || '', bg: sd.zaza ? '#f2fdee' : sd.neon ? '#04121a' : '#8e2a20', fg: sd.zaza ? '#1e602c' : sd.neon ? '#5ff4ff' : '#fae8be' }));
  return Array.from({ length: DICE[m.die].sides }, (_, i) => ({
    img: art(monsterFaceArt(i + 1)), text: i + 1, bg: '#a8342a', fg: '#fbeee6', mark: i + 1 === 6 || i + 1 === 9,
  }));
}

function throwsFor(u) {
  if (u.intent) return [{ key: `${u.id}:0`, monster: true, dieKey: u.die, value: u.intent.roll.side, label: u.label, faces: monsterFaces(u) }];
  return u.roll.thrown.map((t, i) => ({
    key: `${u.id}:${i}`, dieKey: u.die, value: t.side, label: short(u),
    faces: heroFaces(u).map(f => (t.bonus ? { ...f, bg: '#d6a23f', tint: '#d6a23f' } : f)),
  }));
}

// Throw each phase's dice: whoever is rolling flashes (heroes grow into their full card), the dice land
// and sit still so you can read them, then each die flies to its owner. Then `after`.
function animateRoll(phases, after, opts = {}) {
  phases = phases.filter(p => p.units.length);
  state.rolling = true;
  const ids = phases.flatMap(p => p.units.map(u => u.id));
  state.hidden = opts.stay ? new Set([...state.hidden, ...ids]) : new Set(ids);
  if (INSTANT || !phases.length) { state.hidden.clear(); state.rolling = false; state.spot = null; return after(); }
  render();
  (async () => {
    if (opts.final) await finalBanner();
    for (let i = 0; i < phases.length; i++) {
      const { title, units } = phases[i];
      state.spot = new Set(units.map(u => u.id));
      render();
      await Tray.open(title);
      await Tray.roll(units.flatMap(throwsFor), { slow: opts.final, keep: opts.keep });
      if (opts.stay && i === phases.length - 1) { // hero dice stay in the tray: keep some, reroll the rest, then Use dice
        await Tray.close();
        state.spot = null;
        break;
      }
      const targets = {};
      for (const u of units) for (const t of throwsFor(u)) targets[t.key] = document.querySelector(`[data-die="${u.id}"]`);
      await Tray.flyOut(targets, i < phases.length - 1);
      for (const u of units) state.hidden.delete(u.id);
      state.spot = null;
      render();
    }
    state.rolling = false;
    after();
  })();
}

// ---------- feel: shakes, banners, flying attacks ----------

const PACE = 0.75; // every in-fight wait is 25% shorter than it was: runs should fit 15-20 minutes
const pause = ms => new Promise(r => setTimeout(r, ms * PACE / Math.sqrt(Tray.speed || 1)));
const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const centre = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; };

// Pressing Roll should land: a thump, a buzz on phones, the table jolts and the tray flashes.
function feelRoll(big) {
  if (INSTANT) return;
  big ? Sfx.final() : Sfx.roll();
  if (reduced()) return;
  $app.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-3px,2px)' }, { transform: 'translate(3px,-2px)' }, { transform: 'translate(-2px,1px)' }, { transform: 'translate(0,0)' }],
    { duration: big ? 420 : 260, easing: 'ease-out' });
  const tray = $('tray');
  tray.classList.remove('is-flash'); void tray.offsetWidth; tray.classList.add('is-flash');
}

// The last reroll of the turn: big words, then the dice go in slow motion.
async function finalBanner() {
  if (reduced()) return;
  const b = document.createElement('div');
  b.className = 'final-banner';
  b.innerHTML = '<span>Final reroll</span>';
  document.body.appendChild(b);
  document.body.classList.add('is-final');
  await pause(900);
  setTimeout(() => { b.remove(); document.body.classList.remove('is-final'); }, 2600);
}

// Heroes rolling: their portrait grows into their full card over the table while the dice fly.
const Spot = {
  async show(units) {
    if (reduced()) return null;
    const tray = $('tray').getBoundingClientRect();
    const top = Math.min(tray.bottom + 8, innerHeight * 0.55), bottom = innerHeight - 8;
    const h = Math.max(160, bottom - top), n = units.length;
    let ch = h, cw = ch * 0.78; // the top of the card art: the character
    const maxW = Math.min(innerWidth, $app.clientWidth) - 24;
    if (cw * n + 12 * (n - 1) > maxW) { cw = (maxW - 12 * (n - 1)) / n; ch = cw / 0.78; }
    const left0 = innerWidth / 2 - (cw * n + 12 * (n - 1)) / 2;
    const layer = document.createElement('div');
    layer.className = 'spot-layer';
    layer.style.top = top - 8 + 'px';
    document.body.appendChild(layer);
    const cards = units.map((u, i) => {
      const def = HEROES[u.hero];
      const card = u.card || def.card;
      const pic = card || u.portrait || (Array.isArray(def.portrait) ? def.portrait[0] : def.portrait);
      const el = document.createElement('div');
      el.className = 'spot-card' + (card ? ' has-card' : '');
      el.style.setProperty('--pc', def.color);
      el.innerHTML = `${pic ? `<img src="${art(pic)}" alt="">` : `<span>${def.name[0]}</span>`}<b>${u.name}</b>`;
      Object.assign(el.style, { left: left0 + i * (cw + 12) + 'px', top: top + (h - ch) / 2 + 'px', width: cw + 'px', height: ch + 'px' });
      document.body.appendChild(el);
      const from = document.querySelector(`[data-unit="${u.id}"] .portrait`);
      el._from = from ? from.getBoundingClientRect() : null;
      return el;
    });
    const grow = cards.map(el => {
      const to = el.getBoundingClientRect(), f = el._from || to;
      return el.animate([
        { transform: `translate(${f.left - to.left}px, ${f.top - to.top}px) scale(${f.width / to.width}, ${f.height / to.height})`, opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1.15)', fill: 'both' }).finished;
    });
    layer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'both' });
    Promise.all(grow).catch(() => {});
    return { layer, cards };
  },
  async hide(spot) {
    const anims = spot.cards.map(el => {
      const to = el.getBoundingClientRect(), f = el._from || to;
      return el.animate([
        { transform: 'none', opacity: 1 },
        { transform: `translate(${f.left - to.left}px, ${f.top - to.top}px) scale(${f.width / to.width}, ${f.height / to.height})`, opacity: 0.2 },
      ], { duration: 320, easing: 'ease-in', fill: 'forwards' }).finished;
    });
    spot.layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' });
    await Promise.all(anims).catch(() => {});
    spot.cards.forEach(el => el.remove());
    spot.layer.remove();
  },
};

// Something flies from one card to another (a sword, a bow, a claw...).
const CLAW = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' shape-rendering='crispEdges'><g fill='#ff3b2a' stroke='#3a0805' stroke-width='1'><path d='M6 4 L10 4 L14 26 L11 28 Z'/><path d='M14 2 L18 2 L20 28 L16 30 Z'/><path d='M22 4 L26 4 L24 26 L20 28 Z'/></g><g fill='#ffd0c0'><rect x='8' y='6' width='1' height='6'/><rect x='16' y='4' width='1' height='6'/><rect x='24' y='6' width='1' height='6'/></g></svg>`);
function fly(fromEl, toEl, img, { size = 44, spin = 0, aim = false } = {}) {
  if (INSTANT || reduced() || !fromEl || !toEl) return Promise.resolve();
  const a = centre(fromEl), b = centre(toEl);
  const el = document.createElement('img');
  el.className = 'fly-fx'; el.src = img;
  Object.assign(el.style, { width: size + 'px', height: size + 'px', left: -size / 2 + 'px', top: -size / 2 + 'px' });
  document.body.appendChild(el);
  const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 45; // kit swords point up-right
  const rot0 = aim ? ang : 0, rot1 = aim ? ang : spin;
  const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 50;
  Sfx.whoosh();
  return el.animate([
    { transform: `translate(${a.x}px, ${a.y}px) rotate(${rot0}deg) scale(0.6)` },
    { transform: `translate(${mx}px, ${my}px) rotate(${(rot0 + rot1) / 2}deg) scale(1.25)`, offset: 0.5 },
    { transform: `translate(${b.x}px, ${b.y}px) rotate(${rot1}deg) scale(1)` },
  ], { duration: 420 / Math.sqrt(Tray.speed || 1), easing: 'cubic-bezier(.4,0,.6,1)' }).finished.then(() => el.remove(), () => el.remove());
}
// A mark left on a card (claw scratches) that fades out.
function mark(toEl, img) {
  if (INSTANT || reduced() || !toEl) return;
  const r = toEl.getBoundingClientRect();
  const el = document.createElement('img');
  el.className = 'mark-fx'; el.src = img;
  Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  document.body.appendChild(el);
  el.animate([{ opacity: 0, transform: 'scale(1.4)' }, { opacity: 1, transform: 'scale(1)', offset: 0.15 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 1100 }).finished.then(() => el.remove(), () => el.remove());
}
const portraitOf = id => document.querySelector(`[data-unit="${id}"] .portrait`) || document.querySelector(`.monster[data-id="${id}"] .portrait`);
const FOE_FX = { Sword: 'art/dice/foe/sword_3.png', Backstab: 'art/dice/foe/sword_3.png', Hammer: 'art/dice/foe/hammer_3.png', Bow: 'art/icons/bow.png', Fire: 'art/icons/burn.png', Wave: 'art/dice/foe/wave_3.png' };
const ACTION_FX = {
  Damage: r => r.face === 'chomp' ? art('art/dice/dundee/chomp.png') : art(elementOf(r) === 'Fire' ? 'art/icons/burn.png' : elementOf(r) === 'Evil' ? 'art/dice/gideon/bow_2.png' : isRanged(r) ? 'art/icons/bow.png' : 'art/icons/sword.png'),
  Shield: () => art('art/icons/steel_shield.png'),
  Heal: () => art('art/icons/heart.png'),
  Untargetable: () => art('art/dice/untargetable_U.png'),
  Empower: () => art('art/dice/gideon/empower_1.png'),
  Confuse: () => art('art/dice/gideon/confuse.png'),
  Taunt: () => art('art/dice/stinger/taunt.png'),
  DivineHeal: () => art('art/icons/heart.png'),
  Colossus: () => art('art/dice/balasar/colossus.png'),
  Boost: () => art('art/dice/kichiro/boost_1.png'),
  Rewrite: () => art('art/dice/kichiro/rewrite.png'),
  Poison: () => art('art/dice/kalius/poison.png'),
};

// ---------- player actions ----------

function toggleLock(id) {
  const h = hero(id);
  if (!h || h.dead || h.charmed || (h.pawn && !RULES.pawnsCanReroll)) return;
  h.locked = !h.locked;
  render();
}

function reroll() {
  if (state.rerolls <= 0 || state.rolling) return;
  const rerollable = h => !h.pawn || RULES.pawnsCanReroll;
  const toRoll = livingHeroes().filter(h => !h.locked && !h.stunned && !h.charmed && rerollable(h));
  if (!toRoll.length) return;
  for (const h of toRoll) h.roll = rollHero(h);
  state.rerolls--;
  const final = state.rerolls === 0; // the last throw of the turn: make it count
  feelRoll(final);
  const keep = livingHeroes().filter(h => h.locked && h.roll).flatMap(h => throwsFor(h).map(t => t.key)); // v139: Arena foe dice already went home
  animateRoll([{ title: final ? 'Final reroll' : 'Reroll', units: toRoll }], afterRoll, { final, stay: true, keep });
}

function sideTags(r) { return r.tags || []; }
function isRanged(r) { return sideTags(r).includes('ranged'); }

// A Ranged attack needs an ally standing in front of the hero (same column), or the die can't be used (user, v103).
// Melee is the mirror (user, v109): it can't be used with an ally standing in front of you. It reaches the first enemy in a column.
const heroAttack = r => !!r && ['Damage', 'Colossus', 'Stun'].includes(r.action);
function outOfReach(h) {
  if (!h.roll || !heroAttack(h.roll) || arenaVs()) return false;
  if (heroSideType(h.roll) === 'A') return false; // Area is its own attack type (user, Dec 15): usable from any row, like Rodrik's spear
  if (sideTags(h.roll).includes('targeted') || sideTags(h.roll).includes('all')) return false; // v141: Targeted = total freedom
  if (isRanged(h.roll)) return !colAttack(h) && !heroCovered(h);
  return heroCovered(h); // melee: someone stands in front of them
}
// The monsters a hero's single attack may pick: Melee the front of each column, Ranged anyone; Heavy the most HP of those.
// Hide (Luke): a monster showing Hide can't be picked by your heroes this turn.
const foeHiding = m => !!(m && m.hp > 0 && ((m.intent && m.intent.roll && m.intent.roll.action === 'Hide' && !m.stunned && !m.confused) || (typeof foeVeiled === 'function' && foeVeiled(m)))); // v145: Yota Nua's passive
function heroTargets(h) {
  let pool = (isRanged(h.roll) || arenaVs() || sideTags(h.roll).includes('targeted') ? livingMonsters() : livingMonsters().filter(foeIsFront)).filter(m => !foeHiding(m));
  if ((h.roll.heavy || h.roll.action === 'Colossus') && !h.roll.light) { const top = Math.max(...pool.map(m => m.hp)); pool = pool.filter(m => m.hp === top); }
  return pool;
}

function usable(h) { return h && !h.dead && !h.used && h.roll && h.roll.action !== 'Blank' && h.roll.action !== 'Echo' && !outOfReach(h) && !(arenaVs() && ARENA_OFF.has(h.roll.action)); }
const ARENA_OFF = new Set(['Recruit', 'Move']); // no summons in the Arena, and nowhere to move

// Who a hero can hit with the die they hold (see heroTargets): Melee the front of a column, Ranged anyone.
function canReach(h, m) {
  if (!h || !m || m.hp <= 0) return false;
  if (foeHiding(m)) return false; // hidden this turn
  if (['Confuse', 'Silence', 'Move', 'Mark', 'Doom', 'Undertow'].includes(h.roll.action)) return true; // any monster (v141: Mark, Doom, Undertow are Targeted)
  if (h.roll.action === 'Taunt') return !!(m.intent && isFoeAttack(m.intent.roll) && !foeAct(m.intent.roll).row); // only something that's about to attack
  if (colAttack(h)) return true; // a whole column: any of them
  if (!heroAttack(h.roll)) return true;
  return heroTargets(h).includes(m);
}

// Undo: a snapshot of the board before each action this turn.
function snapshot() { state.undo.push(JSON.stringify({ heroes: state.heroes, monsters: state.monsters, bag: state.bag, pawnCount, zones: state.zones || {}, gold: state.gold })); }
function undo() {
  if (state.anim) return;
  if (state.selected || state.moving || state.moveFoe) { state.selected = null; state.moving = null; state.moveBy = null; state.moveFoe = null; state.operate = null; Sfx.cancel(); return render(); }
  const last = state.undo.pop();
  if (!last) return;
  combatFx.stop();
  const snap = JSON.parse(last);
  state.heroes = snap.heroes; state.monsters = snap.monsters; state.bag = snap.bag; pawnCount = snap.pawnCount; state.zones = snap.zones || {}; state.gold = snap.gold;
  state.hits = {}; state.heals = {};
  Sfx.cancel();
  render();
}

function doneRolling() {
  if (!INSTANT && Tray.count && !state.rolling) { // the kept dice leave the tray for their owners
    state.rolling = true; state.phase = 'rolling'; render();
    const targets = {};
    for (const u of livingHeroes()) if (u.roll) for (const t of throwsFor(u)) targets[t.key] = document.querySelector(`[data-die="${u.id}"]`);
    return Tray.flyOut(targets).then(() => { state.rolling = false; state.hidden.clear(); doneRolling(); });
  }
  state.hidden.clear();
  for (const h of state.heroes) h.locked = false;
  state.phase = 'assign';
  // Blank sides and melee out of reach can't be used, but that unit can still skip its die to move.
  state.selected = null; state.moving = null;
  state.undo = [];
  render();
}

function selectedAction() {
  const h = hero(state.selected);
  return h ? ACTIONS[h.roll.action] : null;
}

// In the assign phase a tap on a hero either picks their die, or (with a Shield/Heal die picked) targets them.
// Any unit with an unspent die can skip it and move instead: swap with a unit or step into an empty cell.
// v135: in the Arena nobody moves, but a tap still picks the die (it used to open the card and stall the fight).
function canTapNow(h) { return arenaVs() ? state.phase === 'assign' && !!h && !h.dead && !h.used && !!h.roll : canMoveNow(h); }
function canMoveNow(h) { return !arenaVs() && state.phase === 'assign' && h && !h.dead && !h.used && !h.moved && !h.rooted && !!h.roll; } // Rooted: can't move (keyword, no source yet)
function moveTargetsOn() { return state.phase === 'assign' && !!state.moving && !state.anim; }
const ROW_IDX = { front: 0, mid: 1, back: 2 };
// With a Move die, only squares within its range light up.
// A unit moving itself in a fight: one square up, down, left or right, and that's it (user, v104). Swapping counts.
// v141: Runner's Boots let the wearer step 2 squares.
const stepRange = h => gearHas(h, 'move2') ? 2 : 1;
const stepOk = (h, row, pos) => { if (!h) return false; const d = Math.abs(ROW_IDX[row] - ROW_IDX[h.row]) + Math.abs(pos - h.pos); return d >= 1 && d <= stepRange(h) && !(typeof closed202 === 'function' && closed202(row, pos)); }; // v202: Geopolitical closes squares
function inMoveRange(row, pos) {
  if (!state.moveBy) { const h = hero(state.moving), o = memberAt(row, pos); return stepOk(h, row, pos) && !(o && o.rooted); }
  const by = hero(state.moveBy), h = hero(state.moving);
  return !!(by && h) && Math.abs(ROW_IDX[row] - ROW_IDX[h.row]) + Math.abs(pos - h.pos) <= by.roll.value;
}
function startMove() {
  const h = hero(state.selected);
  if (!canMoveNow(h)) return;
  state.moving = state.moving ? null : h.id;
  state.moving ? Sfx.select() : Sfx.cancel();
  render();
}
function moveHere(cell) {
  const h = hero(state.moving);
  const by = state.moveBy ? hero(state.moveBy) : null; // a Move die moves someone else (or herself) up to N squares
  if (!moveTargetsOn() || !h || h.dead || (!by && !canMoveNow(h))) return;
  const [row, posS] = cell.split(':'); const pos = Number(posS);
  if (h.row === row && h.pos === pos) return;
  if (!by && typeof closed202 === 'function' && closed202(row, pos)) { state.warn = 'Closed border: nobody can step there this turn.'; Sfx.cancel(); return render(); }
  if (!by && !stepOk(h, row, pos)) { state.warn = `${h.name} can only step ${stepRange(h) > 1 ? 'two squares' : 'one square'}: up, down, left or right.`; Sfx.cancel(); return render(); }
  if (by && Math.abs(ROW_IDX[row] - ROW_IDX[h.row]) + Math.abs(pos - h.pos) > by.roll.value) { state.warn = `${by.name} can move ${h.name} up to ${by.roll.value} square${by.roll.value > 1 ? 's' : ''}.`; Sfx.cancel(); return render(); }
  snapshot();
  const other = memberAt(row, pos);
  const was = [h.row, h.pos];
  if (other) { other.row = was[0]; other.pos = was[1]; }
  h.row = row; h.pos = pos;
  const bad = formationProblem();
  if (bad) { // undo the move: the die isn't spent
    h.row = was[0]; h.pos = was[1];
    if (other) { other.row = row; other.pos = pos; }
    state.undo.pop();
    state.warn = bad; Sfx.cancel(); return render();
  }
  state.warn = null;
  if (by) { by.used = true; state.moveBy = null; } else { h.used = true; h.moved = true; }
  log((by && by !== h ? `${by.name} moves ${h.name}: ` : '') + (other ? `${h.name} swaps places with ${other.name}.` : `${h.name} moves to the ${ROW_NAMES[row].toLowerCase()}.`));
  state.moving = null; state.selected = null;
  Sfx.select();
  afterUse();
}

function tapHero(id) {
  const a = selectedAction();
  if (a && a.target === 'hero' && usable(hero(state.selected))) return useOnHero(id);
  const h = hero(id);
  if (!canTapNow(h)) return;
  if (!usable(h)) { // nothing to use (Blank, or melee out of reach): pick them only to move
    state.moving = null;
    state.selected = state.selected === id ? null : id;
    state.selected ? Sfx.select() : Sfx.cancel();
    return render();
  }
  if (h.roll.action === 'Recruit' && state.selected === id) return recruit(h); // second tap fires it
  if (h.roll.action === 'Rage' && state.selected === id) return enrage(h);
  if (h.roll.action === 'Retribution' && state.selected === id) return retribution(h);
  if (h.roll.action === 'Dodge' && state.selected === id) return dodge(h);
  if (h.roll.action === 'ThickSkin' && state.selected === id) return thickSkin(h);
  if (h.roll.action === 'Remedy' && state.selected === id) return remedy(h);
  if (h.roll.action === 'Guard' && state.selected === id) return guardUp(h); // v141
  if (h.roll.action === 'Prayer' && state.selected === id) return prayer(h);
  state.selected = state.selected === id ? null : id;
  state.selected ? Sfx.select() : Sfx.cancel();
  render();
}

// Rage (Akuma's ultimate): his next attack deals triple damage and hits the whole column.
function enrage(h) {
  if (state.anim) return;
  snapshot();
  h.used = true; h.double = 'armed'; h.dblN = h.roll.times || 2; // v133 (user): Rage = his next die is used twice (x2); v141 Inferno: x4
  state.selected = null;
  log(`${h.name} is enraged! Next turn his die works ${h.dblN > 2 ? h.dblN + ' times' : 'twice'} (x${h.dblN}).`);
  if (!INSTANT) { Sfx.reveal && Sfx.reveal(true); }
  afterUse();
  if (!INSTANT) flash(h.id, 'is-raging');
}

// Monsters keep a fixed place on the board: col 0-2 (left to right) and sub (extra rows if a row has more than 3).
// A lone monster stands in the middle, two stand left and middle. Columns are what you see.
function ensureCols() {
  // v131 (user: "the caster should be in the back and they should be in a line"): the back row lines up behind the front
  // row, so a caster or archer stands right behind someone. Front first, then the back takes the covered columns first.
  const fresh = state.monsters.filter(m => m.col == null);
  if (fresh.length && !fresh.some(m => (m.sub || 0) > 0)) {
    const front = state.monsters.filter(m => m.row !== 'back'), back = state.monsters.filter(m => m.row === 'back');
    if (front.length <= 3 && back.length <= 3 && front.concat(back).every(m => m.col == null)) {
      const fc = front.length === 1 ? [1] : front.length === 2 ? [0, 1] : [0, 1, 2];
      front.forEach((m, j) => { m.col = fc[j]; m.sub = 0; });
      const order = [...fc.filter(c => c === 1), ...fc.filter(c => c !== 1), ...[1, 0, 2].filter(c => !fc.includes(c))];
      back.forEach((m, j) => { m.col = order[j]; m.sub = 0; });
    }
  }
  for (const back of [true, false]) {
    const list = state.monsters.filter(m => (m.row === 'back') === back);
    if (list.every(m => m.col != null)) continue;
    for (let i = 0; i < list.length; i += 3) {
      const ch = list.slice(i, i + 3);
      ch.forEach((m, j) => { m.sub = i / 3; m.col = ch.length === 1 ? 1 : j; });
    }
  }
}
// A column = everyone standing in that lane, back row to front.
function columnOf(m) { ensureCols(); return livingMonsters().filter(y => y.col === m.col); }
// Column attacks (Rodrik's Tentacle Slam and Spear, Akuma's Rage) pick a lane, not a monster.
function colAttack(h) { return !!(h && h.roll && h.roll.action === 'Damage' && (sideTags(h.roll).includes('column') || h.rage)); }
function hitColumn(col) {
  ensureCols();
  const inLane = livingMonsters().filter(m => m.col === Number(col)).sort((a, b) => (a.row === 'back') - (b.row === 'back') || (b.sub || 0) - (a.sub || 0));
  if (inLane.length) hitMonster(inLane[0].id, true);
}
// Poison zones: a board square that hurts whoever stands on it, every turn, for the rest of the fight. Stacks.
const cellKey = m => `${m.row === 'back' ? 'back' : 'front'}:${m.sub || 0}:${m.col}`;
function zoneAt(m) { ensureCols(); return (state.zones || {})[cellKey(m)] || 0; }
// A monster on poison steps off it instead of attacking, unless the gas will kill it anyway next turn.
function fleeCell(m) {
  const row = m.row === 'back' ? 'back' : 'front', sub = m.sub || 0;
  const busy = takenCells(m);
  const taken = c => busy.has(`${row}:${sub}:${c}`);
  const free = [0, 1, 2].filter(c => c !== m.col && !taken(c) && !(state.zones || {})[`${row}:${sub}:${c}`]);
  return free.sort((a, b) => Math.abs(a - m.col) - Math.abs(b - m.col))[0];
}
function willFlee(m) {
  const z = zoneAt(m);
  if (!z || m.hp <= 0 || m.confused || m.frozen) return false; // v141: frozen foes can't move
  const after = m.hp - z - (m.burn || 0); // what's left after this turn's gas and fire
  return after > 0 && after > z && fleeCell(m) != null;
}

// Burn: each turn the monster takes its Burn as damage, before it attacks.
// Fire Shield / Water Shield hit back: Fire = 1 Burn, Water = Soaked (their next attack deals 1 less). Claude's Water choice.
function foeCounter(m, el) {
  if (!m || m.hp <= 0) return;
  if (el === 'Fire') { m.burn = (m.burn || 0) + 1; log(`${m.label} ${m.name} touched a Fire Shield and starts burning (${m.burn}).`); if (!INSTANT) flash(m.id, 'is-burning'); }
  if (el === 'Water') { m.soaked = (m.soaked || 0) + 1; log(`${m.label} ${m.name} is soaked by a Water Shield: -${m.soaked} on its next attack.`); }
}
// ---------- v139 statuses (user, Dec 8). One set of rules for both sides. ----------
// Burn (from Fire damage): permanent, stacks, 1 per stack at the end of the turn. Dampen (from Water damage): stacks,
// erases Burn, and cuts incoming heals and shields by its stacks; it falls off after a turn. Poison: stacks, chips
// every turn, and drops by 1 each turn you're not standing in a cloud. Weaken (from Curse damage): +1 incoming damage
// per stack, gone at the end of the turn; it eats Strengthen first. Strengthen (from Bless): +1 on every attack, all
// fight. Regen: heals, then drops by 1. Lifesteal heals the attacker for the direct damage it dealt.
const unitName = u => u.label ? `${u.label} ${u.name}` : u.name;
const passiveOf = u => (typeof FOE_PASSIVE !== 'undefined' && u && !u.hero && FOE_PASSIVE[u.kind || u.name]) || null;
function addWeaken(u, n) {
  if (!u || n <= 0 || u.hp <= 0) return 0;
  if (passiveOf(u) === 'noCurse') { log(`${unitName(u)} shrugs off the curse.`); return 0; }
  const eat = Math.min(u.strength || 0, n);
  u.strength = (u.strength || 0) - eat; u.weaken = (u.weaken || 0) + n - eat;
  log(`${unitName(u)} is cursed: ${eat ? `Strengthen -${eat}` : ''}${eat && n - eat ? ', ' : ''}${n - eat ? `Weaken ${u.weaken}` : ''}.`);
  return n;
}
function addDampen(u, n) {
  if (!u || n <= 0 || u.hp <= 0) return;
  u.dampen = (u.dampen || 0) + n; u.dampenT = state.turn;
  if (u.burn) { log(`${unitName(u)}'s burn is put out.`); u.burn = 0; }
  log(`${unitName(u)} is dampened (${u.dampen}): heals and shields on them are cut by ${u.dampen} next turn.`);
}
const cutByDampen = (u, v) => Math.max(0, v - ((u && u.dampen) || 0));
function lifeSteal(u, n) {
  if (!u || n <= 0 || u.hp <= 0) return;
  const got = Math.min(n, u.maxHp - u.hp); u.hp += got;
  if (got) { log(`${unitName(u)} drinks ${got} back.`); state.heals = { ...(state.heals || {}), [u.id]: got }; }
}
function cleanseUnit(u, zoneKey, zones) {
  // Cleanse (user, Dec 15): EVERY bad status comes off, not only the four elemental ones. Good ones (Regen, Strengthen, shields) stay.
  Object.assign(u, { burn: 0, tox: 0, weaken: 0, hexLvl: 0, doomX: 0, dooms: [], dampen: 0, bleed: 0, mark: 0, doom: 0, frozen: false, thunder: false, stun: 0, stunned: false, silence: 0, silenced: false, soaked: 0, confused: false, kaliusDoomed: false });
  if (zoneKey && zones && zones[zoneKey]) delete zones[zoneKey];
  log(`${unitName(u)} is cleansed: no statuses, and the ground under them is clean.`);
}
function statusTurnEnd(who) { // who: 'foes' at the end of your turn, 'heroes' at the end of theirs
  const list = who === 'foes' ? state.monsters : state.heroes;
  for (const u of list) { if (u.dampen && (u.dampenT ?? -1) < state.turn) u.dampen = 0; }
}
// v139 (user): the Thief's Steal takes the side it hit. The hero's die shows a Blank there for the rest of the fight,
// and the Thief's Steal side becomes that side (as an enemy side). It all comes back after the fight.
function stealSide(m, t) {
  if (!t || !t.roll || t.dead || !m.sides) return;
  const i = rolledIndex(t), sd = t.sides[i]; if (!sd || sd.action === 'Blank') return;
  const v = Math.max(1, sd.value || 0), tags = sd.tags || [];
  const foe = sd.action === 'Damage' || sd.action === 'Colossus' ? (sd.heavy || sd.action === 'Colossus' ? `Hammer ${v}` : tags.includes('ranged') ? `Bow ${v}` : `Sword ${v}`)
    : ['Heal', 'DivineHeal'].includes(sd.action) ? `Heal ${v}` : ['Shield', 'ThickSkin', 'Aegis'].includes(sd.action) ? `Shield ${v}`
    : sd.action === 'Poison' ? `Poison ${v}` : `Sword ${v}`;
  const j = Math.max(0, (m.intent.roll.side || 1) - 1);
  m.sides = m.sides.map((x, k) => k === j ? { ...parseFoeSide(foe), fstyle: x.fstyle, stolenFrom: t.name } : x);
  (t.stolen = t.stolen || []).push({ i, sd });
  t.sides = t.sides.map((x, k) => k === i ? { action: 'Blank', value: 0, tags: [] } : x);
  log(`${m.label} ${m.name} steals ${t.name}'s ${sideName(sd)}: it's on the Thief's die now, for the rest of the fight.`);
}
// v140 (user): burn and poison ticks hit shields first, like any damage
function tickHit(u, d) { const s = Math.min(u.shield || 0, d); u.shield = (u.shield || 0) - s; u.hp = Math.max(0, u.hp - (d - s)); return d - s; }
function burnOne(m) {
  const bd = tickHit(m, m.burn);
  state.hits = { [m.id]: bd };
  log(`${m.label} ${m.name} burns for ${bd}.`);
  if (m.hp === 0) log(`${m.label} ${m.name} burns down.`);
}
async function burnTick() {
  for (const m of livingMonsters().filter(x => x.burn > 0)) { burnOne(m); flash(m.id, 'is-burning'); render(); await pause(650); }
  cloudMonsters();
  for (const m of livingMonsters().filter(x => x.tox > 0)) { poisonOne(m); flash(m.id, 'is-poisoned'); Sfx.poison && Sfx.poison(); render(); await pause(650); }
  state.hits = {};
}
// Poison (user, v101, everywhere): what landed on you stays on you (tox) and chips every turn, plus the gas you stand on.
function cloudMonsters() { for (const m of livingMonsters().filter(x => zoneAt(x) > 0)) { m.tox = (m.tox || 0) + zoneAt(m); log(`${m.label} ${m.name} ends the turn in the cloud: poison grows to ${m.tox} a turn.`); } } // v138
function poisonOne(m, gasOnly) {
  if (gasOnly) return; // v137: walking into a cloud doesn't hurt by itself; ending the turn there poisons
  const z = m.tox || 0, d = tickHit(m, z);
  state.hits = { [m.id]: d };
  log(`${m.label} ${m.name} chokes on the poison for ${d}${d < z ? ` (${z - d} on the shield)` : ''}.`);
  if (m.hp === 0) log(`${m.label} ${m.name} drops from the poison.`);
  if (!zoneAt(m)) m.tox = Math.max(0, z - 1); // v139: out of the clouds, poison fades by 1 a turn
}

async function recruit(h, roomMade) {
  if (state.anim) return;
  if (h.roll.label === 'Necromancy') return necromancy(h, roomMade);
  const pool = h.roll.pool, label = h.roll.label;
  h.used = true;
  if (!roomMade && livingHeroes().length >= PARTY_MAX) { // full: let someone go first, or skip the pull
    return askRoom(`${h.name}'s ${label || 'Recruit'}`, ok => ok ? recruit(h, true) : (log('The party is full. No one joins.'), afterUse()));
  }
  if (livingHeroes().length >= PARTY_MAX) { log('The party is full. No one joins.'); return afterUse(); }
  const r = makeMember(recruitDraw(h, pool), 1, 'front'); // v141: Lolar's Luck
  r.owner = h.id; // a commander's unit: if the commander falls, so do they
  if (h.roll.arriveShield) r.shield = h.roll.arriveShield; // v141 Lolar's Call
  if (!seat(r, newcomerRow(true))) { log('No room on the board. No one joins.'); return afterUse(); }
  state.selected = null;
  if (!INSTANT) { state.anim = true; render(); await summonShow(r, h); state.anim = false; }
  state.heroes.push(r);
  state.undo = []; // a summon is final: no undoing your way to a better pull
  log(`${h.name} ${label === 'Necromancy' ? 'raises' : 'summons'} ${r.name}${r.category === 'Special pawn' ? ' (special!)' : ''}. They roll next turn.`);
  startPlacing(r);
  if ((h.roll.count || 1) > 1 && !h.secondPull) { h.secondPull = true; state.placing = null; await recruit(h, false); h.secondPull = false; return; } // v141: Lolar's Call pulls 2
  afterUse();
}

// After anyone joins mid-fight: the player places them on any free square, keeps them where they landed, or trashes them.
function startPlacing(r) { if (!INSTANT || state.placingInTests) { state.placing = r.id; state.warn = null; } }
function placingOn() { return !!state.placing && !!hero(state.placing) && !state.anim; }
function placeHere(cell) {
  const h = hero(state.placing); if (!h) { state.placing = null; return render(); }
  const [row, pos] = cell.split(':');
  if (pos === 'any' || (row === h.row && Number(pos) === h.pos)) return placeKeep(); // their own (hidden) landing square
  const was = [h.row, h.pos];
  moveTo(h.id, row, Number(pos));
  if (state.warn) return; // that spot breaks the formation: stay in placing mode, the warning says why
  if (h.row !== was[0] || h.pos !== was[1]) { state.placing = null; Sfx.select(); flash(h.id, 'is-placed'); render(); }
}
function placeKeep() { const h = hero(state.placing); state.placing = null; state.warn = null; if (h) flash(h.id, 'is-placed'); render(); }
function placeTrash() {
  const h = hero(state.placing); state.placing = null; state.warn = null;
  if (!h) return render();
  state.heroes = state.heroes.filter(x => x !== h);
  log(`${h.name} ${h.undead ? 'is put back in the grave' : 'is sent home'}.`);
  Sfx.cancel && Sfx.cancel();
  afterUse();
}
// The trash can: a lid that swings open while something is dragged over it (CSS .is-over) or hovered.
const TRASH_SVG = `<svg class="tc-svg" viewBox="0 0 64 72" aria-hidden="true">
  <g class="tc-lid"><rect x="22" y="4" width="20" height="6" rx="2" fill="#3a2a1e" stroke="#0b0705" stroke-width="2"/><rect x="6" y="9" width="52" height="9" rx="2" fill="#8a6a4a" stroke="#0b0705" stroke-width="3"/></g>
  <path d="M10 22 H54 L50 68 H14 Z" fill="#6a4e36" stroke="#0b0705" stroke-width="3" stroke-linejoin="round"/>
  <path d="M22 30 L24 60 M32 30 V60 M42 30 L40 60" stroke="#2a1c12" stroke-width="4" stroke-linecap="round"/></svg>`;
function placeControlsHtml() {
  const h = hero(state.placing);
  return `<p class="hint is-place"><b class="hint-who">${h.nick || h.name}</b> just joined and waits in their seat. Drag them onto a glowing square (or tap one), or drag them into the trash. ${state.warn ? `<span class="warn">${state.warn}</span>` : ''}</p>
    <div class="btns place-btns">
      <button class="btn primary place-auto" data-action="placeKeep" data-tip="Auto place" data-tip-b="Puts ${escA(h.name)} on the square they would have landed on.">✓ Auto</button>
      <button class="trash-can" data-action="placeTrash" data-cell="trash" aria-label="Trash ${escA(h.name)}" data-tip="Trash ${escA(h.name)}" data-tip-b="${h.undead ? 'Back in the grave. Gone for good.' : 'Sent home. Gone for good.'}">${TRASH_SVG}<span>Trash</span></button>
    </div>`;
}

// The gacha pull: gold spotlight, the palace flashes, "Help is coming..", then the portrait drops in.
// Tap anywhere to skip ahead.
function summonShow(r, by, o2 = {}) {
  const foe = !!o2.foe; // Aelita calling a District Worker: her hand-hold card, pink, and the worker's card if it has one
  const special = foe ? DISTRICT_SPECIALS.includes(r.kind) : r.category === 'Special pawn';
  const def = foe ? { color: special ? '#c23a86' : '#8a2a5e' } : HEROES[r.hero];
  const undead = !foe && def.pool === 'Undead'; // Edgar's Necromancy: a grave, not a palace
  const fast = reduced();
  return new Promise(done => {
    const o = document.createElement('div');
    const sgx = special && !foe && !undead && def.card; // an SGE special: Aelita's big zooming portrait, in navy, gliding into the card
    o.className = `summon${special ? ' is-special' : ''}${undead ? ' is-undead' : ''}${foe ? ' is-district' : ''}${sgx ? ' sgx' : ''}`;
    const faces = (foe ? monsterFaces(r) : heroFaces(r)).map(f => `<img src="${f.img}" alt="">`).join('');
    const bg = foe ? 'art/cards/aelita_call.jpg' : undead ? HEROES.edgar.card : 'art/cards/sge_palace.jpg';
    const pic = foe && DISTRICT_CARDS[r.kind] ? DISTRICT_CARDS[r.kind] : sgx ? def.card : r.portrait;
    o.innerHTML = `
      <div class="sm-palace"><img src="${art(bg)}" alt=""><i class="sm-shine"></i></div>
      ${sgx ? `<div class="dc-big"><img src="${art(def.card)}" alt=""><i class="sm-shine"></i></div>` : ''}
      <div class="sm-glare"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="sm-text">${foe ? 'Aelita calls the District..' : undead ? 'The dead answer..' : 'Help is coming..'}</div>
      <div class="sm-card" style="--pc:${def.color}">
        <div class="sm-pic${(foe && DISTRICT_CARDS[r.kind]) || sgx ? ' is-tall' : ''}"><img src="${art(pic)}" alt=""><i class="sm-shine"></i></div>
        <div class="sm-tag">${foe ? (special ? 'SPECIAL DISTRICT WORKER' : 'DISTRICT WORKER') : undead ? 'UNDEAD' : special ? 'SPECIAL PAWN' : 'SGE pawn'}</div>
        <div class="sm-name">${r.name}</div>
        <div class="sm-meta">${hearts(r.maxHp, r.maxHp)}</div>
        <div class="sm-dice">${faces}</div>
      </div>
      <div class="sm-skip">tap to continue</div>`;
    document.body.appendChild(o);
    let step = 0, timer = null, closed = false;
    const steps = [
      () => { o.classList.add('s-spot'); Sfx.summon(); return fast ? 100 : 350; },
      () => { o.classList.add('s-palace'); return fast ? 200 : 1500; },
      () => { o.classList.add('s-text'); return fast ? 300 : (special ? 1400 : 1100); },
      () => { o.classList.add('s-glare'); return fast ? 0 : 600; }, // full white flash; the portrait appears as it fades
      () => { o.classList.add('s-reveal'); Sfx.reveal(special); return fast ? 300 : (sgx ? 2800 : 1300); }, // the portrait alone, centre stage (a special: big, breathing, glowing)
      () => { o.classList.add('s-info'); if (sgx) settle(); return fast ? 400 : (special ? 2800 : 1800); }, // then the card forms around it
      () => close(),
    ];
    // A special's big portrait glides down into the card's picture slot, and the card fades in around it.
    const settle = () => {
      const big = o.querySelector('.dc-big'), slot = o.querySelector('.sm-pic');
      if (!big || !slot) return;
      if (!fast) Sfx.whoosh();
      const a = big.getBoundingClientRect(), b = slot.getBoundingClientRect();
      const k = b.width / a.width, dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
      big.classList.add('is-settling');
      const run = big.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${k})` }], { duration: fast ? 1 : 750, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' });
      run.finished.then(() => { o.classList.add('s-landed'); big.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); }, () => {});
    };
    const close = () => {
      if (closed) return; closed = true; clearTimeout(timer);
      o.classList.add('s-out');
      setTimeout(() => { o.remove(); done(); }, fast ? 0 : 260);
    };
    const next = () => { if (closed) return; const ms = steps[step++](); if (ms != null) timer = setTimeout(next, ms); };
    // a tap jumps straight to the reveal; a tap on the reveal closes it
    o.addEventListener('click', () => {
      if (step >= 6) return close();
      if (step === 5) { clearTimeout(timer); return next(); } // portrait showing: go straight to the card
      if (step === 4) return;
      clearTimeout(timer);
      o.classList.add('s-spot', 's-palace', 's-text');
      step = 3; next();
    });
    next();
  });
}

function lose() {
  if (state.arena && !state.testMode) return arenaLost();
  state.phase = 'lost'; if (!state.testMode) { canonCheck(); clearSave(); } render();
}
function afterUse() {
  sweepCommanders();
  v141Used(); v141After(); // v141: Echo, Bleed on use, Alchemy, Blood Scent, the Raven
  const gaveUp = livingHeroes().length && surrenderCheck();
  if (!livingMonsters().length && returnAway(true)) { state.selected = null; return render(); } // the ones who stepped aside are still in it
  if (!livingMonsters().length && wiped() && state.phase !== 'lost') return lose(); // v140c: a trade that leaves nobody standing is a loss
  if (!livingMonsters().length) {
    state.phase = 'won';
    state.selected = null;
    log(`Fight ${state.fight} won.`); state.surrendered = !!gaveUp;
    state.snoopoWin = state.snoopoJob && !state.testMode ? (snoopoHorseAlive() ? 'thanks' : 'again') : null;
    state.wonGold = state.testMode ? 0 : fightGold();
    if (state.wonGold) addGold(state.wonGold);
    state.goldPending = INSTANT ? 0 : state.wonGold; // the HUD counts up as the coins land
    state.vicPick = winHasPick(); state.vicDone = !!INSTANT;
    render();
    if (!INSTANT) { vicCoins(); vicSequence(); }
    return;
  }
  state.selected = null;
  render();
}

function hitMonster(mid, viaLane) {
  const h = hero(state.selected);
  const m = state.monsters.find(x => x.id === mid);
  if (state.anim || !usable(h) || !canReach(h, m)) return;
  if (colAttack(h) && !viaLane && !arenaVs()) return hitColumn(m.col);
  if (h.roll.action === 'Poison') return poisonCell(h, m);
  if (h.roll.action === 'Confuse') return confuseMonster(h, m);
  if (h.roll.action === 'Taunt') return tauntMonster(h, m);
  if (h.roll.action === 'Silence') return silenceMonster(h, m);
  if (h.roll.action === 'Move') return pickFoeToMove(h, m);
  if (h.roll.action === 'Mark') return markMonster(h, m); // v141
  if (h.roll.action === 'Doom') return doomMonster(h, m);
  if (h.roll.action === 'Undertow') return undertowMonster(h, m);
  if (h.roll.action !== 'Damage' && h.roll.action !== 'Colossus' && h.roll.action !== 'Stun') return;
  snapshot();
  const rage = h.rage, times = firesTimes(h); // v133: x2 = the die activates twice in a row (v141: Inferno x4, Haste, Crown of Echoes)
  if (times > 1) h.double = null;
  const dmg = h.roll.value * (rage ? 3 : 1);
  const el = elementOf(h.roll);
  const column = sideTags(h.roll).includes('column');
  const pull = sideTags(h.roll).includes('pull');
  const targets = areaFoes(m, h.roll) || (rage || column ? (arenaVs() ? livingMonsters() : columnOf(m)) : [m]); // Arena: an area hits them all (v141: 2x2, 3x3, Kraken)
  let dealtTotal = 0, overkill = 0; const roll0 = h.roll;
  if (roll0.ult && h.ultBonus) { log(`${h.name}'s Ult gets +${h.ultBonus} (Blood Scent).`); }
  const ultPlus = roll0.ult && h.ultBonus && !roll0.scent ? h.ultBonus : 0; if (ultPlus || (roll0.ult && roll0.scent)) h.ultBonus = 0; // v143: the Blood Scent bonus is already on the die (roll.scent)
  h.used = true; h.rage = false;
  const hitOnce = k => { // v140 (user): x2 really hits twice, each with its own flight and flash
    state.hits = {};
    for (const t of targets) {
      if (t.hp <= 0) continue;
      const wk0 = 0, mk0 = t.mark || 0; // v177: Weaken no longer adds damage // v165: what the setup adds, for the payoff pop
      const raw = dmg + ultPlus + (h.strength || 0) + heroAttackBonus(h, t, roll0); // v139: Strengthen and Weaken; v141: Mark, passives, items
      const blocked = sideTags(h.roll).includes('direct') ? 0 : Math.min(t.shield || 0, raw);
      t.shield = (t.shield || 0) - blocked;
      const before = t.hp;
      t.hp = Math.max(0, t.hp - (raw - blocked));
      dealtTotal += before - t.hp; if (raw - blocked > before) overkill = Math.max(overkill, raw - blocked - before);
      state.hits[t.id] = raw - blocked;
      if (blocked) log(`${t.label} ${t.name}'s shield blocks ${blocked}.`);
      const pm = procMult(h, roll0); // v141 Gideon's Hex Echo
      if (el === 'Fire' && t.hp > 0) t.burn = (t.burn || 0) + pm * (1 + (gearHas(h, 'alchemist') ? 1 : 0));
      if (el === 'Water' && t.hp > 0) { addDampen(t, pm); state.fightDamp = (state.fightDamp || 0) + pm; }
      if (sideTags(h.roll).includes('curse') && raw - blocked > 0 && t.hp > 0) addWeaken(t, (raw - blocked) * pm * (typeof heroWeakenMult === 'function' ? heroWeakenMult(h) : 1), h); // v173: Twin Hex
      if (sideTags(h.roll).includes('lifesteal') || (gearHas(h, 'meleeLifesteal') && !isRanged(h.roll))) lifeSteal(h, raw - blocked);
      heroHitEffects(h, t, roll0, raw - blocked);
      if ((wk0 || mk0) && raw - blocked > 0 && typeof comboPop === 'function') comboPop(t, wk0, mk0, k); // v165 (user): the setup paid off
      if (h.roll.action === 'Stun' && t.hp > 0) { t.stunned = true; log(`${t.label} ${t.name} is stunned and loses its turn.`); }
      log(`${h.name} ${rage ? 'RAGES into' : 'hits'} ${t.label} ${t.name} for ${raw}${el === 'Fire' && t.hp > 0 ? ` and sets it burning (${t.burn})` : ''}.`);
      if (t.hp === 0) log(`${t.label} ${t.name} is down.`);
    }
  };
  const land = () => {
    if (INSTANT || times < 2) for (let k = 0; k < times; k++) hitOnce(k);
    heroAfterAttack(h, roll0, dealtTotal, overkill); // v141: Shield Bash, Smite, Executioner's Edge, Holy Reflex
    if (pull) pullForward(m);
    if (h.roll.recoil) { // Charge: the horse takes it too
      h.hp = Math.max(0, h.hp - h.roll.recoil); state.hits[h.id] = h.roll.recoil;
      log(`${h.name} takes ${h.roll.recoil} from the charge.`);
      if (h.hp === 0) { h.dead = true; h.killedBy = { who: h.name, how: 'its own Charge' }; log(`${h.name} ${h.undead ? 'falls apart' : 'died'}.`); }
    }
    if (!INSTANT) (h.roll.face === 'chomp' ? Sfx.chomp : Sfx.hit)();
    afterUse();
  };
  if (INSTANT) return land();
  state.anim = true;
  const shot = () => fly(portraitOf(h.id), portraitOf(m.id), (ACTION_FX[h.roll.action] || ACTION_FX.Damage)(h.roll), { size: 52, aim: !isRanged(h.roll), spin: 0 })
    .then(() => { if ((rage || column) && !arenaVs()) colSweep(m.col); });
  (async () => {
    for (let k = 0; k < times; k++) {
      if (k && !targets.some(t => t.hp > 0)) break;
      await shot();
      if (times > 1) { hitOnce(k); (h.roll.face === 'chomp' ? Sfx.chomp : Sfx.hit)(); render(); if (k === 0) { const tg = document.querySelector(`[data-unit="${h.id}"]`); if (tg) flash(h.id, 'is-x2'); await pause(380); } }
    }
    state.anim = false; land();
  })();
}
// A gold slash down the whole lane, so a column hit reads as a column hit.
function colSweep(col) {
  const box = $('monsters'); if (!box) return;
  const r = box.getBoundingClientRect(), w = (r.width - 20) / 3;
  const el = document.createElement('div');
  el.className = 'col-sweep';
  Object.assign(el.style, { left: (r.left + 10 + w * col) + 'px', top: (r.top + 8) + 'px', width: w + 'px', height: (r.height - 16) + 'px' });
  document.body.appendChild(el);
  el.animate([{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1, offset: 0.35 }, { transform: 'scaleY(1)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)' })
    .finished.then(() => el.remove(), () => el.remove());
}
// Kalius's Poison Vial: the vial arcs onto that square and bursts. The square poisons whoever stands there each turn.
function poisonCell(h, m) {
  snapshot();
  h.used = true;
  const key = cellKey(m), v = h.roll.value + (gearHas(h, 'alchemist') ? 1 : 0); // v141 Alchemist's Belt
  const land = () => {
    if (!poisonTargeted(h.roll)) { state.zones = { ...(state.zones || {}), [key]: ((state.zones || {})[key] || 0) + v };
    if (h.roll.area) { ensureCols(); const c0 = Math.min(m.col, 1); for (const row of ['front', 'back']) for (const c of [c0, c0 + 1]) { const k = `${row}:0:${c}`; if (k !== key) state.zones[k] = (state.zones[k] || 0) + v; } } // v141 Great Vial: 2x2
    log(`${h.name} shatters a poison vial under ${m.label} ${m.name}: a ${state.zones[key]} cloud${h.roll.area ? ' over a 2x2 area' : ''}. Whoever ends the turn there is poisoned.`); volatileBlast(h, m); }
    else if (m.hp > 0) { // targeted poison: straight onto them
      volatileBlast(h, m);
      m.tox = (m.tox || 0) + v;
      log(`${m.label} ${m.name} is poisoned: ${m.tox} a turn, wherever it stands.`);
      if (!INSTANT) flash(m.id, 'is-poisoned');
    }
    afterUse();
  };
  if (INSTANT) return land();
  state.anim = true;
  const to = portraitOf(m.id);
  fly(portraitOf(h.id), to, ACTION_FX.Poison(h.roll), { size: 44, spin: 540 }).then(() => {
    state.anim = false;
    Sfx.poison && Sfx.poison();
    const cell = to && to.closest('.eb-cell');
    if (cell) {
      const r = cell.getBoundingClientRect(), b = document.createElement('div');
      b.className = 'gas-burst';
      Object.assign(b.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      document.body.appendChild(b);
      b.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.25)', opacity: .9, offset: .45 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.2,.8,.3,1)' })
        .finished.then(() => b.remove(), () => b.remove());
    }
    land();
  });
}

// Confuse (Gideon's ultimate): the monster's next attack hits itself instead.
function confuseMonster(h, m) {
  snapshot();
  h.used = true;
  const land = () => { for (const x of (areaFoes(m, h.roll) || [m])) { x.confused = true; log(`${h.name} confuses ${x.label} ${x.name}! Its next attack hits itself.`); } afterUse(); };
  if (INSTANT) return land();
  state.anim = true;
  fly(portraitOf(h.id), portraitOf(m.id), ACTION_FX.Confuse(h.roll), { size: 52, spin: 720 }).then(() => { state.anim = false; land(); flash(m.id, 'is-confused'); });
}
// Retribution (Stinger's ultimate): for 2 turns, whatever hits him takes that damage back.
function retribution(h) {
  if (state.anim) return;
  snapshot();
  h.used = true; h.reflect = h.roll.forever ? 999 : 2; // v141: Stinger L3, the whole fight
  state.selected = null;
  log(`${h.name} braces: for 2 turns, damage he takes is reflected back.`);
  afterUse();
  if (!INSTANT) flash(h.id, 'is-raging');
}
// Dodge: he slips away. Attacks on him this turn are cancelled.
function dodge(h) {
  if (state.anim) return;
  snapshot();
  h.used = true; h.untargetable = true; h.riposte = h.roll.riposte || 0; // v141 Riposte
  state.selected = null;
  log(`${h.name} dodges out of reach. Attacks on ${h.name} this turn are cancelled${h.riposte ? `, and whoever tries takes ${h.riposte}` : ''}.`);
  afterUse();
  if (!INSTANT) flash(h.id, 'is-raging');
}
// Thick Skin (Dundee): he shields himself.
function thickSkin(h) {
  if (state.anim) return;
  snapshot();
  h.used = true;
  cleanseUnit(h, `${h.row}:${h.pos}`, state.pzones || {}); // v140 (user): Thick Skin also cleanses, that's what sets it apart from a plain self shield
  h.shield += h.roll.value;
  state.selected = null;
  log(`${h.name}'s thick skin hardens: shield ${h.roll.value}, statuses shed.`);
  if (!INSTANT) Sfx.block && Sfx.block();
  afterUse();
  if (!INSTANT) flash(h.id, 'is-raging');
}
// Pull (Baltus's Backline Access): a back-row monster is dragged into the front row.
// It takes the place lined up in front of it; whoever stood there swaps back.
function pullForward(m) {
  if (m.hp <= 0 || m.row !== 'back') return;
  ensureCols();
  const swap = state.monsters.find(y => y.row !== 'back' && (y.sub || 0) === 0 && y.col === m.col); // whoever stands right in front
  const sub = m.sub || 0;
  m.row = 'front'; m.sub = 0;
  if (swap) {
    swap.row = 'back'; swap.sub = sub;
    log(`${m.label} ${m.name} is dragged to the front. ${swap.label} ${swap.name} is shoved to the back.`);
  } else log(`${m.label} ${m.name} is dragged to the front row.`);
}
// Blizhard's Trash: that enemy is silenced and loses its action this turn.
function silenceMonster(h, m) {
  snapshot();
  h.used = true;
  m.silenced = true; m.stunned = true;
  log(`${h.name} trashes ${m.label} ${m.name}. Silenced: it loses its action this turn.`);
  if (!INSTANT) { Sfx.select(); flash(m.id, 'is-confused'); }
  afterUse();
}
// Coconia's Remedy: the whole party gets Regen.
function remedy(h) {
  if (state.anim) return;
  snapshot();
  h.used = true; state.selected = null;
  for (const x of livingHeroes()) x.regen = (x.regen || 0) + h.roll.value;
  log(`${h.name}'s Remedy: everyone gets Regen ${h.roll.value}.`);
  if (!INSTANT) { for (const x of livingHeroes()) flash(x.id, 'is-raging'); Sfx.reveal && Sfx.reveal(false); }
  afterUse();
}
// Noir's Operate (ultimate): cut the rolled face out of one ally's die and stitch it over the rolled face of another. For good.
// Step 1: tap a rolled, unused die (the donor). Step 2: tap another rolled, unused die (the patient).
// The patient's die keeps that face for the rest of the run and can use it right now. The donor's face becomes a Blank, also for good.
const opDonor = (t, h) => !!(t && !t.dead && t !== h && !t.charmed && t.roll && !t.used && t.roll.action !== 'Blank' && t.roll.action !== 'Operate');
const opPatient = (t, h, from) => !!(t && !t.dead && t !== h && t !== from && !t.charmed && t.roll && !t.used);
function rolledIndex(t) {
  const k = (t.roll.thrown || []).find(x => x.kept);
  if (k && k.side >= 1 && k.side <= t.sides.length) return k.side - 1;
  const i = t.sides.findIndex(sd => sd.action === t.roll.action && (sd.value || 0) === ((t.roll.value || 0) - (t.roll.passive || 0) - (t.roll.lae || 0)));
  return i >= 0 ? i : 0;
}
function opPick(t) {
  const h = hero(state.selected);
  if (!h || !h.roll || h.roll.action !== 'Operate' || h.used || state.phase !== 'assign') return '';
  const op = state.operate && state.operate.by === h.id ? state.operate : null;
  if (op && op.from === t.id) return 'is-op-donor';
  return (op ? opPatient(t, h, hero(op.from)) : opDonor(t, h)) ? 'is-op-target' : '';
}
function operate(h, t) {
  const op = state.operate && state.operate.by === h.id ? state.operate : null;
  if (!op) {
    if (!opDonor(t, h)) { state.warn = 'Operate: first tap an ally whose die is rolled and unused. That face gets cut out.'; return render(); }
    state.warn = null; state.operate = { by: h.id, from: t.id }; Sfx.select();
    return render();
  }
  const from = hero(op.from);
  if (t === from) { state.operate = null; return render(); } // tap the donor again to put it back
  if (!opPatient(t, h, from)) { state.warn = 'Now tap a different ally whose die is rolled and unused. Their face gets replaced.'; return render(); }
  snapshot();
  const gi = rolledIndex(from), ti = rolledIndex(t);
  const gift = { ...from.sides[gi] }, lost = t.sides[ti];
  from.sides = from.sides.map(x => ({ ...x })); t.sides = t.sides.map(x => ({ ...x }));
  t.sides[ti] = gift; from.sides[gi] = parseSide('Blank');
  t.roll = { ...gift, thrown: t.roll.thrown || [] }; // the patient can use it right away
  from.roll = { ...parseSide('Blank'), thrown: from.roll.thrown || [] }; from.used = true;
  from.operated = (from.operated || 0) + 1; t.operated = (t.operated || 0) + 1;
  h.used = true; state.operate = null; state.warn = null;
  log(`${h.name} operates: ${sideName(gift)} is cut from ${from.name}'s die and stitched onto ${t.name}'s (replacing ${sideName(lost)}). For good.`);
  if (INSTANT) return afterUse();
  state.anim = true; render();
  flash(from.id, 'is-cut'); Sfx.hit && Sfx.hit();
  fly(portraitOf(from.id), portraitOf(t.id), art(faceArt(gift, dieStyleOf(from)) || 'art/dice/sgex/operate.png'), { size: 56 })
    .then(() => { state.anim = false; flash(t.id, 'is-stitched'); Sfx.reveal && Sfx.reveal(true); afterUse(); });
}
// A Move die on an enemy: pick it, then a free square up to N steps away on their board.
function pickFoeToMove(h, m) {
  state.moveFoe = { by: h.id, id: m.id }; state.warn = `Tap a free square for ${m.label} ${m.name} (up to ${h.roll.value}). A poison cloud poisons it if it ends the turn there.`;
  Sfx.select(); render();
}
function foeBands() {
  const subs = back => Math.max(back ? 2 : 1, ...state.monsters.filter(m => (m.row === 'back') === back).map(m => (m.sub || 0) + 1));
  const b = [];
  for (let s = subs(true) - 1; s >= 0; s--) b.push(['back', s]);
  for (let s = subs(false) - 1; s >= 0; s--) b.push(['front', s]);
  return b;
}
function foeMoveOk(row, sub, col, bands) {
  const mf = state.moveFoe; if (!mf || state.phase !== 'assign') return false;
  const m = state.monsters.find(x => x.id === mf.id), by = hero(mf.by);
  if (!m || m.hp <= 0 || !by) return false;
  if (takenCells().has(`${row}:${sub}:${col}`)) return false;
  bands = bands || foeBands();
  const li = bands.findIndex(([r, s]) => r === row && s === sub), mi = bands.findIndex(([r, s]) => r === (m.row === 'back' ? 'back' : 'front') && s === (m.sub || 0));
  return li >= 0 && mi >= 0 && Math.abs(li - mi) + Math.abs(col - m.col) <= by.roll.value;
}
function foeMoveHere(cell) {
  const mf = state.moveFoe; if (!mf) return;
  const [row, subS, colS] = cell.split(':'); const sub = Number(subS), col = Number(colS);
  if (!foeMoveOk(row, sub, col)) return;
  const m = state.monsters.find(x => x.id === mf.id), by = hero(mf.by);
  snapshot();
  m.row = row; m.sub = sub; m.col = col;
  by.used = true; state.moveFoe = null; state.warn = null; state.selected = null;
  log(`${by.name} shoves ${m.label} ${m.name} to the ${row} row.`);
  if (zoneAt(m) > 0) { poisonOne(m, true); log('Shoved into a poison cloud.'); if (!INSTANT) { flash(m.id, 'is-poisoned'); Sfx.poison && Sfx.poison(); } } // the gas bites on the way in, and again at turn end
  else if (!INSTANT) Sfx.select();
  afterUse();
}
// Taunt: that monster must attack the taunter this turn.
function tauntMonster(h, m) {
  snapshot();
  h.used = true;
  if (isFoeAttack(m.intent.roll) && !foeAct(m.intent.roll).row) m.intent.targetId = h.id;
  log(`${h.name} taunts ${m.label} ${m.name}. It turns on ${h.name}.`);
  if (h.roll.selfShield) { const v = cutByDampen(h, h.roll.selfShield); h.shield += v; if (elementOf(h.roll) === 'Fire') { h.wards = [...new Set([...(h.wards || []), 'Fire'])]; h.counters = [...new Set([...(h.counters || []), 'Fire'])]; } log(`${h.name} braces: Shield ${v}${elementOf(h.roll) === 'Fire' ? ', a Fire Shield' : ''}.`); } // v141
  if (!INSTANT) { Sfx.select(); flash(m.id, 'is-attacking'); }
  afterUse();
}
// Empower only lands on an ally whose die is an unused attack.
// Boost lands on an ally whose die is an unused attack, shield or heal.
function boostable(t, h) { return t && !t.dead && t !== h && !t.used && t.roll && ['Damage', 'Colossus', 'Shield', 'Heal', 'DivineHeal'].includes(t.roll.action); }
// Rewrite Fate needs an ally with an unused die to rewrite.
function rewritable(t, h) { return t && !t.dead && t !== h && !t.used && !!t.roll; }
function empowerable(t, h) { return t && !t.dead && t !== h && !t.used && t.roll && (t.roll.action === 'Damage' || t.roll.action === 'Colossus'); }

function useOnHero(targetId) {
  const h = hero(state.selected);
  const t = hero(targetId);
  if (state.anim || !usable(h) || !t || t.dead) return;
  if (h.roll.action === 'Untargetable' && t !== h) { state.warn = `${h.name}'s shroud only covers ${h.name}.`; return render(); }
  if (h.roll.action === 'Empower' && h.roll.assist && t === h) { state.warn = 'Assist goes to another ally.'; return render(); }
  if (h.roll.action === 'Empower' && !empowerable(t, h)) { state.warn = `${h.roll.assist ? 'Assist' : 'Empower'} needs an ally with an unused attack die.`; return render(); }
  if (h.roll.action === 'Boost' && !boostable(t, h)) { state.warn = 'Boost needs an ally with an unused attack, shield or heal die.'; return render(); }
  if (h.roll.action === 'Move') {
    if (t.charmed) { state.warn = `${t.name} is on their side this turn.`; return render(); }
    state.warn = null; state.moving = t.id; state.moveBy = h.id; Sfx.select(); // now tap where they go
    return render();
  }
  if (h.roll.action === 'Encore') {
    if (t === h || !t.used || !t.roll || t.roll.action === 'Blank' || t.roll.action === 'Encore' || t.charmed) { state.warn = 'Encore needs an ally who already used their die this turn.'; return render(); }
    snapshot(); state.warn = null;
    h.used = true; t.used = false;
    log(`${h.name} calls an encore: ${t.name} can use ${sideName(t.roll)} again.`);
    if (!INSTANT) { flash(t.id, 'is-raging'); Sfx.reveal && Sfx.reveal(false); }
    return afterUse();
  }
  if (h.roll.action === 'Operate') return operate(h, t);
  if (h.roll.action === 'Rewrite') {
    if (!rewritable(t, h)) { state.warn = 'Rewrite Fate needs an ally with an unused die.'; return render(); }
    state.warn = null; state.picking = t.id; state.rewriteBy = h.id; // the side is chosen on the picker
    return render();
  }
  state.warn = null;
  snapshot();
  if (!INSTANT && ACTION_FX[h.roll.action]) {
    state.anim = true;
    h.used = true; // looks spent while the effect flies
    const go = () => fly(portraitOf(h.id), portraitOf(t.id), ACTION_FX[h.roll.action](h.roll), { size: 46, spin: 360 });
    const twice = h.double === 'ready'; // v140 (user): x2 plays twice, one effect per flight
    return go().then(async () => {
      if (twice) { h.double = null; log(`x2: ${h.name}'s ${sideName(h.roll)} works twice.`); applyOnce(h, t, h.roll.value); render(); await pause(300); await go(); }
      state.anim = false; h.used = false; applyOnHero(h, t);
    });
  }
  applyOnHero(h, t);
}
function applyOnHero(h, t) {
  const v = h.roll.value, times = h.double === 'ready' ? 2 : 1; // v133: x2 = twice in a row
  if (times > 1) { h.double = null; log(`x2: ${h.name}'s ${sideName(h.roll)} works twice.`); }
  for (let k = 0; k < times; k++) applyOnce(h, t, v);
  if (h.roll.action === 'Untargetable' || sideTags(h.roll).includes('untargetable')) {
    t.untargetable = true;
    log(`${t.name} can't be targeted this turn. Attacks on them are cancelled.`);
  }
  h.used = true;
  afterUse();
}
function applyOnce(h, t, v) { // v is let-like: Dampen may cut it
  if (h.roll.action === 'Shield') {
    v = cutByDampen(t, v); // v139: Dampen cuts shields
    t.shield += v;
    const el = elementOf(h.roll);
    if (el && !t.wards.includes(el)) t.wards = [...(t.wards || []), el];
    if (el === 'Fire' || el === 'Water') t.counters = [...new Set([...(t.counters || []), el])];
    log(`${h.name} gives ${t === h ? 'themself' : t.name} ${el ? `a ${el} Shield` : 'a shield'} of ${v}${el ? `: immune to ${el} this turn, and attackers get ${el === 'Fire' ? 'burned' : el === 'Water' ? 'soaked' : 'hit back'}` : ''}.`);
  } else if (h.roll.action === 'Antidote') { // v141 Kalius L2
    cleanseUnit(t, `${t.row}:${t.pos}`, state.pzones || {});
  } else if (h.roll.action === 'DivineHeal') {
    if (h.roll.lastRites) { state.lastRites = true; log('Last Rites: this turn nobody on your side drops below 1 HP.'); }
    v = healBoost(h, t, v);
    const healed = Math.min(cutByDampen(t, v), t.maxHp - t.hp);
    t.hp += healed; t.regen = (t.regen || 0) + (h.roll.regen || 3);
    state.heals = { [t.id]: healed };
    log(`${h.name} calls down a Divine Heal on ${t === h ? 'himself' : t.name}: +${healed} and Regen ${t.regen}.`);
  } else if (h.roll.action === 'Aegis') {
    t.aegis = (t.aegis || 0) + v;
    log(`${h.name} gives ${t === h ? 'themself' : t.name} Aegis ${t.aegis}: the next ${t.aegis > 1 ? t.aegis + ' attacks are' : 'attack is'} blocked completely this turn.`);
  } else if (h.roll.action === 'Empower') {
    t.roll = { ...t.roll, value: t.roll.value + v, text: `${t.roll.text || t.roll.value}+${v}` };
    log(`${h.name} empowers ${t.name}: their attack is now ${t.roll.value}.`);
    if (h.roll.haste) { if (t.double !== 'ready') t.dblN = 2; t.double = 'ready'; log(`Shadow Partner: ${t.name}'s die fires twice.`); } // v141
    // v168 (user): Foresight counts Boosts only, not Empower
  } else if (h.roll.action === 'Boost') {
    t.roll = { ...t.roll, value: t.roll.value + v, text: `${t.roll.text || t.roll.value}+${v}` };
    log(`${h.name} boosts ${t.name}: their ${sideName({ ...t.roll, value: t.roll.value - v }).toLowerCase()} is now ${t.roll.value}.`);
    foresight(v); // v141 Kichiro; v174 (user): one card per Boost POINT
  } else if (h.roll.action === 'Heal') {
    v = healBoost(h, t, v);
    const healed = Math.min(cutByDampen(t, v), t.maxHp - t.hp);
    t.hp += healed;
    state.heals = { [t.id]: healed };
    log(`${h.name} heals ${t === h ? 'themself' : t.name} for ${healed}.`);
    if (sideTags(h.roll).includes('cleanse')) cleanseUnit(t, `${t.row}:${t.pos}`, state.pzones || {}); // v142 Holy Censer
  }
}

function cancelSelect() { state.selected = null; render(); }

function openBag() { state.ui = 'bag'; render(); }
function closeBag() { state.ui = null; render(); }

function itemUsable(cid) {
  const c = CONSUMABLES[cid];
  if (!c || !state.bag[cid] || state.rolling) return false;
  if (c.effect.type === 'reroll') return state.phase === 'rolling';
  if (c.effect.type === 'boost') return (state.phase === 'rolling' || state.phase === 'assign') && livingHeroes().some(h => h.roll && !h.used && ['Damage', 'Shield', 'Heal'].includes(h.roll.action));
  return ['intent', 'rolling', 'assign'].includes(state.phase);
}

function startUsing(cid) {
  if (!itemUsable(cid)) return;
  state.ui = null;
  const c = CONSUMABLES[cid];
  if (c.effect.type === 'reroll') { // no target: just one more reroll this turn
    state.rerolls += c.effect.value;
    state.bag[cid]--;
    log(`${c.name}: +${c.effect.value} reroll.`);
    return render();
  }
  if (c.effect.type === 'nothing') {
    state.bag[cid]--;
    log(`${c.name}: nothing happens. Of course.`);
    return render();
  }
  state.using = cid;
  render();
}

// Roll Picker: choose a hero, then a side. If their die is already out (and unused) it turns to that side now;
// otherwise their next roll lands there. Pawns too.
function pickSide(n) {
  const h = hero(state.picking);
  state.picking = null;
  if (!h || h.dead) return render();
  n = Number(n);
  if (state.operate) { // Noir's Operate, step 2: that side is chosen; now tap who gets it
    state.operate.side = n - 1; state.picking = null;
    state.warn = `Now tap the ally who gets ${sideName(h.sides[n - 1])}.`;
    return render();
  }
  const by = hero(state.rewriteBy);
  if (by) { // Kichiro's Rewrite Fate: the die is set, his own die is spent
    state.rewriteBy = null;
    snapshot();
    h.forced = n; h.roll = rollHero(h);
    by.untargetable = true; // v133 (user): Kichiro also vanishes from sight this turn
    if ((by.roll.times || 1) > 1 && !by.rewroteOnce) { by.rewroteOnce = true; log(`${by.name} can rewrite one more die.`); } else { by.used = true; by.rewroteOnce = false; } // v141 L3: two dice
    log(`${by.name} rewrites fate: ${h.name}'s die is now ${sideName(h.roll)}. ${by.name} can't be targeted this turn.`);
    if (!INSTANT) { flash(h.id, 'is-raging'); Sfx.reveal && Sfx.reveal(true); }
    return afterUse();
  }
  state.bag.rollpicker = Math.max(0, (state.bag.rollpicker || 0) - 1);
  h.forced = n;
  if (h.roll && !h.used && (state.phase === 'rolling' || state.phase === 'assign')) {
    h.roll = rollHero(h);
    h.locked = true;
    log(`Roll Picker: ${h.name}'s die turns to ${sideName(h.roll)}.`);
  } else log(`Roll Picker: ${h.name}'s next die will land on ${sideName(h.sides[n - 1])}.`);
  render();
}

function cancelUsing() { state.using = null; render(); }

function useItemOn(heroId) {
  const c = CONSUMABLES[state.using];
  const h = hero(heroId);
  if (!c || !h || h.dead) return;
  if (state.phase === 'assign') snapshot();
  if (c.effect.type === 'heal') {
    const healed = Math.min(c.effect.value, h.maxHp - h.hp);
    h.hp += healed;
    state.heals = { [h.id]: healed };
    log(`${h.name} drinks a ${c.name}: +${healed} HP.`);
  } else if (c.effect.type === 'pick') {
    if (h.used) return;
    state.using = null; state.picking = h.id; // the side is chosen next; the item is spent then
    return render();
  } else if (c.effect.type === 'boost') {
    if (!h.roll || h.used || !['Damage', 'Shield', 'Heal'].includes(h.roll.action)) return;
    h.roll.value += c.effect.value;
    h.roll.text = h.roll.text ? `${h.roll.text}+${c.effect.value}` : `${h.roll.value - c.effect.value}+${c.effect.value}`;
    log(`${c.name}: ${h.name}'s die is now ${h.roll.value}.`);
  }
  state.bag[state.using]--;
  state.using = null;
  render();
}

// Monsters attack one by one: the card blinks, a claw flies at its target and scratches it.
// A target made untargetable this turn makes that attack fizzle (no switching targets).
async function endTurn() {
  if (state.anim || state.phase === 'enemy') return;
  state.hits = {};
  state.selected = null;
  state.undo = [];
  state.phase = 'enemy';
  if (!INSTANT) { render(); await pause(250); }
  const fleeing = new Set(livingMonsters().filter(willFlee).map(m => m.id)); // decided before the gas ticks, as shown
  statusTurnEnd('foes'); // v139: your turn is over: their Weaken goes, old Dampen dries
  if (INSTANT) { livingMonsters().filter(x => x.burn > 0).forEach(burnOne); cloudMonsters(); livingMonsters().filter(x => x.tox > 0).forEach(m => poisonOne(m)); state.hits = {}; } else await burnTick();
  doomTick(); v141After(); // v141: Doom counts down when your turn ends
  if (!livingMonsters().length) { state.phase = 'assign'; return afterUse(); }
  await charmedAct(); // the seduced use their die for the other side first
  if (wiped()) return lose();
  for (const m of livingMonsters().filter(x => x.regen > 0)) { // Regen: heal, then it drops by 1 (same as heroes)
    const healed = Math.min(cutByDampen(m, m.regen), m.maxHp - m.hp); m.hp += healed; m.regen--;
    if (healed) { log(`${m.label} ${m.name} regenerates ${healed}.`); if (!INSTANT) { flash(m.id, 'is-confused'); render(); await pause(300); } }
  }
  for (const m of foeTurnOrder(livingMonsters())) { // v165 (user): cursers act first, so the hits after them land on Weaken
    if (!m.intent) continue; // joined this turn: rolls next turn
    if (!INSTANT && typeof foeStep === 'function') await foeStep(m); // v164 (user): one enemy at a time, announced
    if (fleeing.has(m.id) && zoneAt(m) && fleeCell(m) != null) {
      const c = fleeCell(m);
      if (!INSTANT) { flash(m.id, 'is-fizzle'); await pause(300); }
      m.col = c;
      log(`${m.label} ${m.name} staggers out of the poison cloud instead of attacking.`);
      if (!INSTANT) { Sfx.select(); render(); await pause(500); }
      continue;
    }
    if (m.confused) {
      m.confused = false;
      if (!isFoeAttack(m.intent.roll)) { log(`${m.label} ${m.name} is confused and fumbles its turn.`); continue; }
      const self = m.intent.roll.value;
      if (!INSTANT) { flash(m.id, 'is-attacking'); await pause(450); }
      m.hp = Math.max(0, m.hp - self);
      state.hits = { [m.id]: self };
      log(`${m.label} ${m.name} is confused and hits itself for ${self}.`);
      if (m.hp === 0) log(`${m.label} ${m.name} is down.`);
      if (!INSTANT) { Sfx.hit(); render(); await pause(600); }
      continue;
    }
    const roll = m.intent.roll, act = foeAct(roll);
    if (m.stunned) { log(`${m.label} ${m.name} is stunned and loses its turn.`); if (!INSTANT) { flash(m.id, 'is-fizzle'); await pause(450); } continue; }
    if (m.intent.noCover || foeNoCover(m, roll)) { log(foeAct(roll).reach === 'M' ? `${m.label} ${m.name} has an ally in front of it: its Melee side can't be used.` : `${m.label} ${m.name} has nobody in front of it: its Ranged side can't be used.`); if (!INSTANT) { flash(m.id, 'is-fizzle'); await pause(450); } continue; }
    if (roll.action === 'Hide') { log(`${m.label} ${m.name} dodges: Untargetable this turn.`); continue; } // it already worked: nobody could pick it this turn
    if (roll.action !== 'Blank' && m.bleed > 0) { bleedTick(m, 'acts'); if (!INSTANT) { flash(m.id, 'is-bleed'); render(); await pause(350); } if (m.hp <= 0) continue; } // v141 Bleed
    if (roll.action === 'Regenerate') {
      for (const x of livingMonsters()) x.regen = (x.regen || 0) + roll.value; // her whole team (user, v107)
      log(`${m.label} ${m.name} casts Regenerate: her whole team gets Regen ${roll.value}.`);
      if (!INSTANT) { livingMonsters().forEach(x => flash(x.id, 'is-confused')); Sfx.reveal && Sfx.reveal(false); render(); await pause(500); }
      continue;
    }
    if (roll.action === 'Heal' && m.intent.done) continue; // already healed right after the roll
    if (roll.action === 'Purify') { // v144 Catastrophe: heal the most hurt ally and cleanse it
      const to = foeShieldTarget(m), healed = Math.min(cutByDampen(to, roll.value), to.maxHp - to.hp); to.hp += healed;
      log(`${m.label} ${m.name} licks ${to === m ? 'itself' : to.label + ' ' + to.name} better: +${healed}.`); cleanseUnit(to, cellKey(to), state.zones);
      if (!INSTANT) { flash(to.id, 'is-confused'); render(); await pause(500); }
      continue;
    }
    if (roll.action === 'Bloodsuck') { // v144 Lancerion (arena): drinks from every bleeding hero
      const bleeders = livingHeroes().filter(x => x.bleed > 0 && !x.charmed); let got = 0;
      for (const t of bleeders) { const d = Math.min(t.hp, roll.value); t.hp -= d; got += d; state.hits = { ...(state.hits || {}), [t.id]: d }; if (t.hp === 0) { t.dead = true; t.killedBy = { who: m.name, how: 'Bloodsuck' }; log(`${t.name} died. Dead stays dead.`); } }
      log(bleeders.length ? `${m.label} ${m.name} drinks from everyone bleeding: ${got} stolen.` : `${m.label} ${m.name} smells no blood.`); if (got) lifeSteal(m, got);
      if (!INSTANT) { flash(m.id, 'is-attacking'); render(); await pause(550); }
      if (wiped()) break;
      continue;
    }
    if (['Mend', 'Bless', 'Regrow', 'Cleanse'].includes(roll.action)) continue; // v139: self sides work right after the roll
    if (roll.action === 'Heal') {
      const to = state.monsters.find(x => x.id === m.intent.allyId && x.hp > 0) || foeShieldTarget(m);
      const healed = Math.min(cutByDampen(to, roll.value), to.maxHp - to.hp); to.hp += healed;
      log(`${m.label} ${m.name} heals ${to === m ? 'itself' : to.label + ' ' + to.name} for ${healed}.`);
      if (!INSTANT) { flash(to.id, 'is-confused'); render(); await pause(500); }
      continue;
    }
    if (!act.attack) { // the monster's tool sides
      if (roll.action === 'Steal' && !state.testMode) {
        const took = Math.min(state.gold || 0, roll.value);
        state.gold -= took;
        log(took ? `${m.label} ${m.name} steals ${took} gold.` : `${m.label} ${m.name} finds your purse empty.`);
        if (!INSTANT && took) { flash(m.id, 'is-attacking'); Sfx.claw(); render(); await pause(550); }
      } else if (roll.action === 'Rally') { if (!m.intent.done) log(`${m.label} ${m.name} rallies the others: +${roll.value} to their attacks.`); }
      else if (roll.action === 'Summon') { if (arenaVs()) log(`${m.label} ${m.name} calls for help. Nobody comes: no summons in the Arena.`); else await foeSummon(m); }
      else if (roll.action === 'Suit') { if (!m.suit) await suitUp(m); }
      else if (roll.action === 'Gas') {
        if (!arenaVs()) ROWS.forEach(r => { for (let p = 0; p < ROW_SIZE; p++) addPzone(`${r}:${p}`, roll.value); });
        log(`${m.label} ${m.name} poisons your whole board: a ${roll.value} cloud on every square. Whoever ends the turn in one is poisoned.`);
        if (!INSTANT) { flash(m.id, 'is-attacking'); Sfx.poison && Sfx.poison(); render(); await pause(600); }
        // an area poison only leaves clouds (user, Dec 15): nobody is poisoned when it lands, only at the end of the turn
      } else if (roll.action === 'Poison') { // it aims at a SQUARE: step out and it lands on empty grass (user, v101)
        let cell = m.intent.cell;
        if (!cell || arenaVs()) { const t0 = arenaVs() ? hero(m.intent.targetId) || aimFor(m, roll) : aimFor(m, roll); if (!t0) continue; cell = `${t0.row}:${t0.pos}`; }
        const [cr, cp] = cell.split(':'), t = memberAt(cr, Number(cp));
        const at = t && !t.dead && !t.charmed ? t : null;
        if (!INSTANT) { flash(m.id, 'is-attacking'); await pause(300); const to = at ? portraitOf(at.id) : partyCellEl(cell); if (to) await fly(portraitOf(m.id), to, art(foeFaceArt(roll)), { size: 44, spin: 540 }); Sfx.poison && Sfx.poison(); }
        if (!poisonTargeted(roll)) { addPzone(cell, roll.value); log(`${m.label} ${m.name} drops a poison cloud: ${pzoneAt(cr, Number(cp))}. Whoever ends the turn there is poisoned.`); }
        else if (at && at.untargetable) log(`${at.name} slips the bolt.`);
        else if (at) await poisonLands([at], roll.value);
        else log('Nobody was standing there.');
        if (!INSTANT) { render(); await pause(300); }
      }
      else if (roll.action === 'Silence') { // Luke's ultimate: that hero's die is dead for the next turns
        let t = hero(m.intent.targetId);
        if (t && t.untargetable) { log(`${m.label} ${m.name} can't find ${t.name}.`); continue; }
        if (!t || t.dead) t = aimFor(m, roll);
        if (!t) continue;
        if (!INSTANT) { flash(m.id, 'is-attacking'); await pause(350); await fly(portraitOf(m.id), portraitOf(t.id), art(foeFaceArt(roll)), { size: 52 }); flash(t.id, 'is-fizzle'); Sfx.block && Sfx.block(); }
        t.silence = Math.max(t.silence || 0, roll.value || 2);
        log(`${m.label} ${m.name} silences ${t.name}: no die for ${t.silence} turns.`);
        if (!INSTANT) { render(); await pause(500); }
      }
      else if (roll.action === 'Seduce') {
        let t = hero(m.intent.targetId);
        if (t && t.untargetable) { log(`${m.label} ${m.name}'s wink at ${t.name} misses.`); if (!INSTANT) { flash(m.id, 'is-fizzle'); Sfx.block(); await pause(500); } continue; }
        if (!t || t.dead) t = aimFor(m, roll);
        if (!t) { log(`${m.label} ${m.name} finds no one to charm.`); continue; }
        if (!INSTANT) { flash(m.id, 'is-attacking'); await pause(350); await fly(portraitOf(m.id), portraitOf(t.id), art(foeFaceArt(roll)), { size: 52 }); flash(t.id, 'is-charm-hit'); Sfx.reveal && Sfx.reveal(false); }
        t.seduce = 1;
        log(`${m.label} ${m.name} seduces ${t.name}: next turn ${t.name} fights for them, then comes back.`);
        if (!INSTANT) { render(); await pause(600); }
      }
      continue;
    }
    let target = m.intent.targetId && hero(m.intent.targetId);
    const zone = aoeCells(m); // an area hits its squares, whoever stands there now
    if (zone) {
      const hz = hitsOf(m);
      if (!hz.length) { log(`${m.label} ${m.name} ${foeAct(roll).verb.toLowerCase()} empty grass: everyone got out.`); if (!INSTANT) { flash(m.id, 'is-attacking'); Sfx.block(); await pause(500); } continue; }
      target = hz[0].hero;
    } else if (target && !target.dead && act.reach === 'M' && meleeVictim(m, target) !== target) { // someone stepped in front: they take it
      const v = meleeVictim(m, target);
      log(`${v.name} stands in front of ${target.name} and takes the hit.`);
      m.intent.targetId = v.id; target = v;
    }
    if (!zone && target && !target.untargetable && guardFor(target)) { const g = guardFor(target); log(`${g.name} guards ${target.name} and takes the hit.`); m.intent.targetId = g.id; target = g; } // v141 Guard
    if (!zone && target && target.untargetable) {
      if (target.riposte > 0 && m.hp > 0) { m.hp = Math.max(0, m.hp - target.riposte); state.hits = { ...(state.hits || {}), [m.id]: target.riposte }; log(`${target.name} ripostes: ${target.riposte} back at ${m.label} ${m.name}.`); } // v141
      if (!INSTANT) { flash(m.id, 'is-fizzle'); Sfx.block(); await pause(600); }
      continue;
    }
    if (!target || target.dead) { target = aimFor(m, roll); m.intent.targetId = target ? target.id : null; } // whoever it aimed at is gone
    if (!target) { log(`${m.label} ${m.name} finds no one to hit.`); continue; }
    const hits = hitsOf(m);
    if (!INSTANT) {
      flash(m.id, 'is-attacking');
      await pause(450);
      const fx = FOE_FX[roll.action] ? art(FOE_FX[roll.action]) : CLAW;
      await Promise.all(hits.map(x => fly(portraitOf(m.id), portraitOf(x.hero.id), fx, { size: 48, spin: roll.action === 'Hammer' ? 540 : 0 })));
      (roll.action === 'Hammer' ? Sfx.hit : Sfx.claw)();
      for (const x of hits) mark(portraitOf(x.hero.id), CLAW);
    }
    if (m.soaked) m.soakUsed = true; // the soak spends on this attack
    state.hits = {};
    for (let { hero: t, dmg: raw, pierce, el } of hits) {
      const cover = coverFor(t);
      if (cover) { // Laedina's passive: one of her girls takes it
        log(`${cover.name} throws herself in front of ${t.name}!`);
        if (!INSTANT) { flash(t.id, 'is-covered'); flash(cover.id, 'is-cover'); fly(portraitOf(t.id), portraitOf(cover.id), art('art/dice/laedina/untargetable.png'), { size: 40 }); Sfx.block(); await pause(420); }
        t = cover;
      }
      const counter = (t.counters || []).filter(c => c !== el); // v133: Fire/Water Shield: whoever hits the holder gets that element back
      for (const c of counter) foeCounter(m, c);
      if (wardedVs(t, el)) { // an element shield (or Fireproof) blocks it all
        log(`${t.name} is immune to ${el}: ${m.label} ${m.name}'s attack does nothing.`);
        if (!INSTANT) Sfx.block();
        continue;
      }
      if ((t.aegis || 0) > 0 && raw > 0) { // v133 Aegis: the whole hit is blocked, effects still land
        t.aegis--;
        log(`${t.name}'s Aegis blocks ${m.label} ${m.name}'s attack completely.`);
        if (!INSTANT) { Sfx.block(); flash(t.id, 'is-aegis-hit'); }
        if (act.stun) { t.stun = 1; log(`${t.name} is stunned anyway: no roll next turn.`); }
        continue;
      }
      raw = foeHitAdjust(m, t, raw); // v141: Frozen halves it
      const blocked = pierce ? 0 : Math.min(t.shield, raw);
      t.shield -= blocked;
      const dmg = raw - blocked;
      t.hp = Math.max(0, t.hp - dmg);
      lastRitesSave(t); foeAfterHit(m, t, act, raw); // v141: Last Rites, Thorns
      state.hits[t.id] = dmg;
      log(`${m.label} ${m.name} ${act.steal ? 'hits' : act.verb.toLowerCase()} ${t.name} for ${dmg}${blocked ? ` (${blocked} blocked)` : pierce && t.shield ? ' (straight through the shield)' : ''}.`);
      if (t.hp > 0 && el === 'Fire') { t.burn = (t.burn || 0) + 1; log(`${t.name} catches fire (Burn ${t.burn}).`); } // v139 statuses
      if (t.hp > 0 && el === 'Water') addDampen(t, 1);
      if (act.curse && dmg > 0) addWeaken(t, dmg);
      if (act.tox && t.hp > 0) { t.tox = (t.tox || 0) + roll.value; log(`${t.name} is poisoned: ${t.tox} a turn.`); } // v144 Penumbra's Venom
      if (act.lifesteal && dmg > 0) lifeSteal(m, dmg);
      if (act.steal && t.hp > 0) stealSide(m, t);
      if (act.bleed && t.hp > 0) addBleed(t, 1); // v144 Slice
      if (t.reflect > 0 && raw > 0 && !zone) { // Retribution (v133): the attacker takes DOUBLE the hit back. v150 (user): never from area (AoE) attacks
        m.hp = Math.max(0, m.hp - raw * 2);
        state.hits[m.id] = raw * 2;
        log(`${t.name} reflects double, ${raw * 2}, back at ${m.label} ${m.name}.`);
        if (m.hp === 0) log(`${m.label} ${m.name} is down.`);
      }
      if (t.hp === 0) {
        t.dead = true; t.killedBy = { who: m.name, how: `${m.intent.roll.action}${m.intent.roll.value ? ' ' + m.intent.roll.value : ''}` };
        log(`${t.name} died. Dead stays dead.`);
      } else if (act.stun) { t.stun = 1; log(`${t.name} is stunned: no roll next turn.`); }
    }
    sweepCommanders();
    if (!INSTANT) { render(); await pause(550); }
    if (wiped()) break;
  }
  if (typeof foeStepDone === 'function') foeStepDone(); // v164
  if (livingHeroes().some(h => h.tox > 0 || h.burn > 0) || (livingHeroes().length && state.pzones && Object.keys(state.pzones).length)) await pzoneTick();
  state.hits = {};
  if (wiped()) return lose(); // v140c: everyone down on both sides is a loss, never a win with an empty party
  if (!livingMonsters().length) { state.phase = 'assign'; return afterUse(); } // they beat themselves
  for (const h of state.heroes) if (h.reflect > 0) h.reflect--;
  for (const m of state.monsters) if (m.frozen) { m.frozen = false; log(`${unitName(m)} thaws.`); } // v141: Freeze lasts one enemy turn
  statusTurnEnd('heroes'); // v139: their turn is over: your Weaken goes, old Dampen dries
  state.turn++;
  startTurn();
}
// A seduced hero stands on the enemy board for the turn: a free square (front row first). If the board is full,
// enemies step aside (off the board, out of the fight) for as many squares as are needed, and come back next turn.
const cellOf = x => `${x.row === 'back' ? 'back' : 'front'}:${x.sub || 0}:${x.col}`;
function takenCells(except) {
  ensureCols();
  const t = new Set(livingMonsters().filter(x => x !== except).map(cellOf));
  for (const c of Object.values(state.charmSpots || {})) t.add(`${c.row}:${c.sub}:${c.col}`);
  return t;
}
function placeCharmed(h) {
  const taken = takenCells();
  for (const row of ['front', 'back']) for (const col of [1, 0, 2]) {
    if (!taken.has(`${row}:0:${col}`)) { state.charmSpots[h.id] = { row, sub: 0, col }; return; }
  }
  // full: the weakest front-liner (never a boss or the one who did the seducing) steps aside
  const pool = livingMonsters().filter(m => m.row !== 'back' && (m.sub || 0) === 0 && !/boss/i.test(m.type || ''));
  const out = pool.sort((a, b) => (a.type === 'Grunt' ? 0 : 1) - (b.type === 'Grunt' ? 0 : 1) || a.hp - b.hp)[0] || livingMonsters().filter(m => (m.sub || 0) === 0)[0];
  if (!out) return;
  state.monsters = state.monsters.filter(m => m !== out);
  (state.awayFoes = state.awayFoes || []).push(out);
  state.charmSpots[h.id] = { row: out.row === 'back' ? 'back' : 'front', sub: 0, col: out.col };
  log(`${out.label} ${out.name} steps aside to make room for ${h.name}.`);
}
// Whoever stepped aside comes back (start of turn, or at once if they're all that's left).
function returnAway(midTurn) {
  const back = state.awayFoes || [];
  if (!back.length) return false;
  state.awayFoes = [];
  for (const m of back) {
    state.monsters.push(m);
    if (midTurn) { const roll = rollMonster(m); m.intent = makeIntent(m, roll); }
  }
  state.monsters.sort((a, b) => a.id.localeCompare(b.id));
  if (midTurn) log(`${back.map(m => m.label + ' ' + m.name).join(' and ')} ${back.length > 1 ? 'step' : 'steps'} back in.`);
  return true;
}
// Seduced units roll for the other side. Their AI wants a summon (it joins THEM) or a hit on you, and a seduced hero
// rerolls up to CHARM_REROLLS times chasing one (pawns never reroll). A heal or shield goes to a hurt monster.
const CHARM_REROLLS = 3;
function charmScore(h, r) {
  const a = ACTIONS[r.action] || ACTIONS.Blank;
  if (r.action === 'Recruit') return livingMonsters().length + Object.keys(state.charmSpots || {}).length < 6 ? 10 : 0;
  if (a.target === 'monster' && r.value > 0) return 4 + r.value;
  if ((r.action === 'Heal' || r.action === 'Shield' || r.action === 'DivineHeal') && r.value > 0) return 2;
  return 0;
}
function charmRoll(h) {
  h.roll = rollHero(h); h.used = true; h.locked = true;
  let n = 0;
  while (!h.pawn && n < CHARM_REROLLS && charmScore(h, h.roll) < 5) { h.roll = rollHero(h); n++; }
  if (n) log(`${h.name}, seduced, rerolls ${n === 1 ? 'once' : n + ' times'} for them.`);
  h.charmTarget = null;
  const a = ACTIONS[h.roll.action] || ACTIONS.Blank;
  if (a.target === 'monster' && h.roll.value > 0) { // who they'll hit: melee goes for your front row, ranged anyone
    const open = livingHeroes().filter(x => x !== h && !x.untargetable && !x.charmed);
    const front = ROWS.map(r => open.filter(x => x.row === r)).find(x => x.length) || [];
    const t = pick(isRanged(h.roll) ? open : front);
    h.charmTarget = t ? t.id : null;
  }
}
function charmIntent(h) {
  const r = h.roll; if (!r || state.hidden.has(h.id)) return 'Rolling…';
  const t = hero(h.charmTarget);
  if (r.action === 'Recruit') return `Summons from <b>${r.pool}</b>: it joins <b>them</b>`;
  if (t) return `Hits <b>${t.name}</b> for <b>${r.value}</b>`;
  if ((r.action === 'Heal' || r.action === 'Shield' || r.action === 'DivineHeal') && r.value > 0) return `${r.action === 'Shield' ? 'Shields' : 'Heals'} a monster for <b>${r.value}</b>`;
  return 'Just smiles';
}
async function charmedAct() {
  for (const h of livingHeroes().filter(x => x.charmed && x.roll && !x.stunned)) {
    const r = h.roll, a = ACTIONS[r.action] || ACTIONS.Blank, v = r.value || 0;
    if (r.action === 'Recruit') { await charmSummon(h); continue; }
    if (a.target === 'monster' && v > 0) {
      let t = hero(h.charmTarget);
      if (!t || t.dead || t.untargetable) { const open = livingHeroes().filter(x => x !== h && !x.untargetable && !x.charmed); t = open.find(x => x.row === 'front') || open[0]; }
      if (!t) { log(`${h.name} is seduced, but there's no one to hit.`); continue; }
      if (!INSTANT) { flash(h.id, 'is-attacking'); await pause(400); await fly(portraitOf(h.id), portraitOf(t.id), CLAW, { size: 44 }); Sfx.claw(); }
      const blocked = Math.min(t.shield || 0, v); t.shield -= blocked;
      const dmg = v - blocked; t.hp = Math.max(0, t.hp - dmg);
      state.hits = { [t.id]: dmg };
      log(`${h.name}, seduced, hits ${t.name} for ${dmg}${blocked ? ` (${blocked} blocked)` : ''}.`);
      if (t.hp === 0) { t.dead = true; t.killedBy = { who: h.name, how: `${r.action} ${v} (seduced)` }; log(`${t.name} died. Dead stays dead.`); }
    } else if ((r.action === 'Heal' || r.action === 'Shield' || r.action === 'DivineHeal') && v > 0 && livingMonsters().length) {
      const to = foeShieldTarget(livingMonsters()[0]);
      if (r.action === 'Shield') { to.shield = (to.shield || 0) + v; log(`${h.name}, seduced, shields ${to.label} ${to.name} for ${v}.`); }
      else { const healed = Math.min(v, to.maxHp - to.hp); to.hp += healed; log(`${h.name}, seduced, heals ${to.label} ${to.name} for ${healed}.`); }
      if (!INSTANT) flash(to.id, 'is-confused');
    } else { log(`${h.name} is seduced and just stands there, smiling.`); continue; }
    if (!INSTANT) { render(); await pause(600); }
    state.hits = {};
  }
}
// A seduced summoner (Laedina's SGE call) pulls a pawn for THEM: same gacha, then it stands on the enemy board.
// Its dice become monster dice: Damage = Sword (Bow if ranged), Shield, Heal; anything else is a blank.
async function charmSummon(h) {
  const busy = takenCells();
  const cell = ['front', 'back'].flatMap(row => [1, 0, 2].map(col => ({ row, col }))).find(c => !busy.has(`${c.row}:0:${c.col}`));
  if (!cell) { log(`${h.name} calls for help for them, but there's no room.`); return; }
  const r = makeMember(drawFromPool(h.roll.pool), 1, 'front');
  if (!INSTANT) { state.anim = true; render(); await summonShow(r, h); state.anim = false; }
  const conv = sd => sd.action === 'Damage' ? { action: isRanged(sd) ? 'Bow' : 'Sword', value: sd.value } : (sd.action === 'Shield' || sd.action === 'Heal') ? { action: sd.action, value: sd.value } : { action: 'Blank', value: 0 };
  const i = state.monsters.length + (state.awayFoes || []).length;
  const m = { id: 'm' + 'ABCDEFGHIJKL'[i], label: 'ABCDEFGHIJKL'[i], name: r.name, kind: r.hero, portrait: r.portrait, type: r.category === 'Special pawn' ? 'Elite' : 'Grunt', role: r.role,
    row: cell.row, sub: 0, col: cell.col, die: r.die, mods: [], items: [], maxHp: r.maxHp, hp: r.maxHp, intent: null, burn: 0, shield: 0, rank: 1, sides: r.sides.map(conv), turncoat: true };
  state.monsters.push(m);
  log(`${h.name}, seduced, summons ${m.name} for them. They roll next turn.`);
  if (!INSTANT) { render(); await pause(300); }
}
// Aelita's Summon: a District Worker joins the fight. 50/50 a special one (each special at most once), else a normal one.
async function foeSummon(m) {
  const alive = livingMonsters();
  if (alive.length + Object.keys(state.charmSpots || {}).length >= 6) { log(`${m.label} ${m.name} calls for help, but there's no room.`); return; }
  const here = new Set(state.monsters.map(x => x.kind));
  const specials = DISTRICT_SPECIALS.filter(n => !here.has(n));
  const special = specials.length && Math.random() < AELITA.specialChance;
  state.met = state.met || {};
  const kind = special ? pick(specials) : pick(['District Bouncer', 'District Hostess', 'District Teller']);
  const row = MONSTERS.find(x => x.name === kind);
  const w = makeMonster(row, state.monsters.length, null, 1);
  ensureCols();
  // v181 (user): the board stays 3 wide x 3 deep (1 front row, 2 back rows). Never open a 2nd front row:
  // a charmed stone takes a front square, so a summon used to spill into front sub 1 and make a 4x3 board.
  const busy = takenCells(), wantBack = w.row === 'back';
  const order = wantBack ? [['back', 0], ['back', 1], ['front', 0]] : [['front', 0], ['back', 0], ['back', 1]];
  w.col = null;
  for (const [rw, sub] of order) { const c = [1, 0, 2].find(c => !busy.has(`${rw}:${sub}:${c}`)); if (c != null) { w.row = rw; w.sub = sub; w.col = c; break; } }
  if (w.col == null) { log(`${m.label} ${m.name} calls for help, but there's no room.`); return; }
  if (!INSTANT) { state.anim = true; render(); await districtCall(w); state.anim = false; }
  state.monsters.push(w);
  state.met[kind] = (state.met[kind] || 0) + 1;
  log(`${m.label} ${m.name} calls ${w.name}${special ? ' (special!)' : ''}. They roll next turn.`);
  if (!INSTANT) { render(); await pause(300); }
}
// Aelita's call: the SGE summon's exact frame, size and beats, in pink. The District bar slides in and slowly zooms,
// "Come here!" drops in as the confetti bursts, then Aelita's hand-hold picture takes the frame and zooms, a full white
// flash, and the worker's card. A normal worker is quick; a special one shows her full portrait. Tap skips ahead.
// ---------- commanders and their units ----------
// A commander's units fall with the commander: Laedina's SGE, Edgar's undead, Aelita's District, and every commander after them.
function commanderOf(u, list) { return u.owner ? list.find(x => x.id === u.owner) : null; }
function sweepCommanders() {
  if (!state.heroes) return;
  for (let guard = 0; guard < 5; guard++) {
    let changed = false;
    const ours = [...state.heroes, ...(state.fallen || [])];
    for (const u of state.heroes) {
      if (u.dead || !u.owner) continue;
      const c = commanderOf(u, ours);
      if (c && c.dead) { u.dead = true; u.hp = 0; u.killedBy = { who: c.name, how: 'fell with its master' }; u.charmed = false; changed = true; log(`${u.name} ${u.undead ? 'crumbles back into the dirt' : 'falls'} with ${c.name}.`); }
    }
    const foes = [...(state.monsters || []), ...(state.awayFoes || [])];
    const aelita = foes.find(x => x.kind === 'Aelita Braum');
    for (const m of foes) {
      if (m.hp <= 0) continue;
      const c = commanderOf(m, foes) || (aelita && m !== aelita && PINK_DICE.has(m.kind) ? aelita : null); // her District works for her
      if (c && c.hp <= 0) { m.hp = 0; m.intent = null; changed = true; log(`${m.label} ${m.name} falls with ${c.name}.`); }
    }
    if (!changed) break;
  }
}

// ---------- Edgar's Necromancy ----------
// What climbs out (user's odds): a skeleton 33%, one of our fallen pawns 33%, a fallen enemy pawn 28%,
// and 5% a fallen hero, special pawn or special enemy. An empty pick falls back to a skeleton.
const NECRO = { ours: 0.33, foe: 0.28, rare: 0.05 };
const SKULL_SVG = (() => {
  const rows = ['..XXXXXX..', '.XXXXXXXX.', 'XXXXXXXXXX', 'XX..XX..XX', 'XX..XX..XX', 'XXXXXXXXXX', '.XXXX.XXX.', '..XXXXXX..', '..X.XX.X..'];
  const r = rows.flatMap((row, y) => [...row].map((c, x) => c === 'X' ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : '')).join('');
  return `<svg viewBox="-1 -1 12 11" shape-rendering="crispEdges"><g fill="#0b0705" transform="translate(.5 .5)">${r}</g><g fill="#efe4ff">${r}</g></svg>`;
})();
function undeadMark(h) { const c = commanderOf(h, [...state.heroes, ...(state.fallen || [])]); return `<i class="tk-skull" title="Undead${c ? `, raised by ${c.name}. Falls if ${c.name} falls` : ''}.">${SKULL_SVG}</i>`; }
// Each enemy kind's party version: its die turned into hero sides, about half its HP.
const FOE_TO_SIDE = { Sword: 'Damage', Hammer: 'Damage', Backstab: 'Damage', Hit: 'Damage', Bow: 'Damage +Ranged', Fire: 'Damage +Ranged +Fire', Wave: 'Damage +Ranged', Stun: 'Stun', Heal: 'Heal', Shield: 'Shield' };
function ensureUndeadDef(kind) {
  const key = 'undead_' + keyOf(kind);
  if (HEROES[key]) return key;
  const row = MONSTERS.find(m => m.name === kind) || { hpMin: 4, hpMax: 4, type: 'Grunt' };
  const fs = foeSides(kind, 1);
  const sides = fs ? fs.map(sd => { const t = FOE_TO_SIDE[sd.action]; if (!t || !sd.value) return parseSide('Blank'); const [a, ...tags] = t.split(' '); return parseSide([a, Math.max(1, sd.value - 1), ...tags].join(' ')); })
    : ['Blank', 'Damage 1', 'Damage 1', 'Damage 2', 'Damage 2', 'Shield 1'].map(parseSide);
  HEROES[key] = { name: kind, role: 'Undead', category: row.type === 'Grunt' ? 'Pawn' : 'Special pawn', pool: null, tag: tagOf(kind), color: '#4e2a72', portrait: MONSTER_ART[kind.toLowerCase()] || null, group: 'Undead', start: false, items: [], dieStyle: null, pics: null,
    levels: { 1: { hp: Math.max(2, Math.round((row.hpMin + row.hpMax) / 4)), die: 'd6', mods: [], sides }, 2: null, 3: null }, notes: { 1: 'An enemy, raised by Edgar. Weaker than in life.' } };
  return key;
}
function noteFallenFoes() {
  state.fallenFoes = state.fallenFoes || [];
  for (const m of [...(state.monsters || []), ...(state.awayFoes || [])]) {
    if (m.hp > 0 || m.noted || m.raised || /boss/i.test(m.type || '')) continue;
    m.noted = true;
    state.fallenFoes.push({ kind: m.kind || m.name, name: m.name, type: m.type, portrait: m.portrait || null });
  }
}
function necroDraw(by) {
  const ours = [...(state.fallen || []), ...state.heroes.filter(h => h.dead)].filter(h => !h.raised && !h.undead && h.id !== by.id);
  const fightDead = (state.monsters || []).filter(m => m.hp <= 0 && !m.raised && !m.noted && !/boss/i.test(m.type || '')).map(m => ({ kind: m.kind || m.name, name: m.name, type: m.type, portrait: m.portrait || null, live: m }));
  const foes = [...(state.fallenFoes || []).filter(f => !f.raised), ...fightDead];
  const pools = {
    ours: ours.filter(h => h.category === 'Pawn'),
    foe: foes.filter(f => (f.type || 'Grunt') === 'Grunt'),
    rare: [...ours.filter(h => h.category !== 'Pawn'), ...foes.filter(f => f.type && f.type !== 'Grunt')],
  };
  let r = Math.random(), tier = 'skeleton';
  for (const t of ['rare', 'foe', 'ours']) { if (r < NECRO[t]) { tier = t; break; } r -= NECRO[t]; }
  if (tier !== 'skeleton' && !pools[tier].length) tier = 'skeleton';
  return { tier, src: tier === 'skeleton' ? null : pick(pools[tier]) };
}
// Build the risen one. src: a fallen party member, or a fallen enemy ({kind, name, type, portrait}).
function raiseFrom(tier, src, by) {
  let r;
  if (!src) r = makeMember(drawFromPool('Undead'), 1, 'front');
  else if (src.hero) { r = makeMember(src.hero, src.level || 1, 'front'); r.name = src.name; r.nick = src.nick || null; r.portrait = src.portrait; if (src.sides) { r.sides = src.sides.map(x => ({ ...x })); r.mods = src.mods || r.mods; r.operated = src.operated; } } // back exactly as they fell
  else { r = makeMember(ensureUndeadDef(src.kind), 1, 'front'); r.name = src.name; r.portrait = src.portrait || MONSTER_ART[src.kind.toLowerCase()] || null; r.undeadKind = src.kind; }
  pawnCount.__undead = (pawnCount.__undead || 0) + 1;
  r.id = `u${pawnCount.__undead}_${r.id}`;
  r.cardArt = src && src.hero ? src.card || HEROES[src.hero].card || null : src && src.kind ? DISTRICT_CARDS[src.kind] || null : null;
  r.undead = true; r.owner = by.id;
  r.rare = tier === 'rare';
  return r;
}
async function necromancy(h, roomMade) {
  h.used = true;
  if (!roomMade && livingHeroes().length >= PARTY_MAX) return askRoom(`${h.name}'s Necromancy`, ok => ok ? necromancy(h, true) : (log('The party is full. The dead stay put.'), afterUse()));
  if (livingHeroes().length >= PARTY_MAX) { log('The party is full. The dead stay put.'); return afterUse(); }
  const { tier, src } = necroDraw(h);
  const r = raiseFrom(tier, src, h);
  if (!seat(r, newcomerRow(true))) { log('No room on the board. The dead stay put.'); return afterUse(); }
  if (src) { src.raised = true; if (src.live) src.live.raised = true; }
  state.selected = null;
  if (!INSTANT) { state.anim = true; render(); await graveCall(r, tier); state.anim = false; }
  state.heroes.push(r);
  state.undo = [];
  startPlacing(r);
  log(`${h.name} digs up ${r.name}${tier === 'skeleton' ? '' : tier === 'ours' ? ', back from the dead' : tier === 'foe' ? ', an enemy no more' : ' (rare!)'}. Undead: falls if ${h.name} falls. They roll next turn.`);
  if ((h.roll.count || 1) > 1 && !h.secondPull) { h.secondPull = true; state.placing = null; await necromancy(h, false); h.secondPull = false; return; } // v141 L2: raises 2
  afterUse();
}
// The cemetery call: same frame and beats as Aelita's, in purple.
// Cemetery zooms in, "Peek peek. Sorry to disturb...", Edgar digging (top to bottom, thuds), a purple flash, then what climbed out.
function graveCall(r, tier) {
  const special = tier === 'rare';
  const fast = reduced();
  return new Promise(done => {
    const o = document.createElement('div');
    o.className = `summon dc2 gv${special ? ' is-special' : ''}`;
    const faces = heroFaces(r).map(f => `<img src="${f.img}" alt="">`).join('');
    const pic = r.cardArt ? art(r.cardArt) : r.portrait ? art(r.portrait) : null; // the big art when there is some (heroes, Aelita's specials)
    const tag = { skeleton: 'RISEN', ours: 'BACK FROM THE DEAD', foe: 'RISEN ENEMY', rare: 'RARE RISEN' }[tier];
    o.innerHTML = `
      <div class="sm-palace"><img src="${art('art/cards/cemetery.jpg')}" alt=""><div class="gv-fog"></div><i class="sm-shine"></i></div>
      <div class="sm-palace dc-hand2 gv-dig"><img src="${art('art/cards/edgar_digs.jpg')}" alt=""><i class="gv-dirt"></i><i class="sm-shine"></i></div>
      ${special && pic ? `<div class="dc-big"><img src="${pic}" alt=""><i class="sm-shine"></i></div>` : ''}
      <div class="sm-glare"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="sm-text gv-text"><span>Peek peek.</span> <span>Sorry to disturb...</span></div>
      <div class="sm-card" style="--pc:#6a3a9a">
        <div class="sm-pic${special ? ' is-tall' : ''}">${pic ? `<img src="${pic}" alt="">` : `<span class="gv-nopic">${SKULL_SVG}</span>`}<i class="tk-skull">${SKULL_SVG}</i><i class="sm-shine"></i></div>
        <div class="sm-tag">${tag}</div>
        <div class="sm-name">${r.name}</div>
        <div class="sm-meta">${hearts(r.maxHp, r.maxHp)}</div>
        <div class="sm-dice">${faces}</div>
      </div>
      <div class="sm-skip">tap to continue</div>`;
    document.body.appendChild(o);
    let step = 0, timer = null, closed = false;
    const t = ms => fast ? Math.min(ms, 250) : ms;
    const later = (ms, fn) => setTimeout(() => !closed && fn(), fast ? 0 : ms);
    const thud = () => { // a scoop of dirt: the picture jolts (its own translate, so the cut-in animation keeps running) and dirt flies
      Sfx.hit(); o.classList.remove('gv-thud'); void o.offsetWidth; o.classList.add('gv-thud');
      const dig = o.querySelector('.gv-dig'); if (dig) dig.animate([{ translate: '0 0' }, { translate: '-4px 6px' }, { translate: '3px -2px' }, { translate: '0 0' }], { duration: 300, easing: 'ease-out' });
    };
    const steps = [
      () => { o.classList.add('s-spot'); Sfx.summon(); return t(350); },
      () => { o.classList.add('s-palace'); Sfx.whoosh(); return t(2200); },                                       // the cemetery gate, zooming in
      () => { o.classList.add('s-text'); Sfx.select(); later(700, () => Sfx.select()); return t(2000); },        // "Peek peek. Sorry to disturb..."
      () => { o.classList.add('s-hand'); Sfx.panel(); later(1300, thud); later(2100, thud); later(2900, thud); return t(3400); }, // Edgar digs: pan down to the shovel, three thuds
      () => { o.classList.add('s-push'); Sfx.summon(); return t(480); },                                         // ...something grabs: push in
      () => { o.classList.add('s-glare'); Sfx.whiteout(); return t(600); },
      () => { o.classList.add('s-reveal'); Sfx.reveal(special); return t(special ? 2800 : 900); },
      () => { o.classList.add('s-info'); if (special) settle(); return t(special ? 2800 : 1500); },
      () => close(),
    ];
    const settle = () => {
      const big = o.querySelector('.dc-big'), slot = o.querySelector('.sm-pic');
      if (!big || !slot) return;
      if (!fast) Sfx.whoosh();
      const a = big.getBoundingClientRect(), b = slot.getBoundingClientRect();
      const k = b.width / a.width, dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
      big.classList.add('is-settling');
      big.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${k})` }], { duration: fast ? 1 : 750, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' })
        .finished.then(() => { o.classList.add('s-landed'); big.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); }, () => {});
    };
    const close = () => {
      if (closed) return; closed = true; clearTimeout(timer);
      o.classList.add('s-out');
      setTimeout(() => { o.remove(); done(); }, fast ? 0 : 260);
    };
    const next = () => { if (closed) return; const ms = steps[step++](); if (ms != null) timer = setTimeout(next, ms); };
    o.addEventListener('click', () => {
      if (step >= 8) return close();
      if (step === 7) { clearTimeout(timer); return next(); }
      if (step === 6) return;
      clearTimeout(timer);
      o.classList.add('s-spot', 's-palace', 's-text', 's-hand', 's-push');
      step = 5; next();
    });
    next();
  });
}
function districtCall(w) {
  const special = DISTRICT_SPECIALS.includes(w.kind);
  const fast = reduced();
  return new Promise(done => {
    const o = document.createElement('div');
    o.className = `summon is-district dc2${special ? ' is-special' : ''}`;
    const faces = monsterFaces(w).map(f => `<img src="${f.img}" alt="">`).join('');
    const pic = special ? DISTRICT_CARDS[w.kind] : w.portrait;
    o.innerHTML = `
      <div class="sm-palace"><img src="${art('art/cards/district_bar.jpg')}" alt=""><div class="dc-conf"><img class="l" src="${art('art/cards/confetti.png')}" alt=""><img class="r" src="${art('art/cards/confetti.png')}" alt=""></div><i class="sm-shine"></i></div>
      <div class="sm-palace dc-hand2"><img src="${art('art/cards/aelita_call.jpg')}" alt=""><i class="sm-shine"></i></div>
      ${special ? `<div class="dc-big"><img src="${art(pic)}" alt=""><i class="sm-shine"></i></div>` : ''}
      <div class="sm-glare"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="sm-text">Come here!</div>
      <div class="sm-card" style="--pc:#c23a86">
        <div class="sm-pic${special ? ' is-tall' : ''}"><img src="${art(pic)}" alt=""><i class="sm-shine"></i></div>
        <div class="sm-tag">${special ? 'SPECIAL DISTRICT WORKER' : 'DISTRICT WORKER'}</div>
        <div class="sm-name">${w.name}</div>
        <div class="sm-meta">${hearts(w.maxHp, w.maxHp)}</div>
        <div class="sm-dice">${faces}</div>
      </div>
      <div class="sm-skip">tap to continue</div>`;
    document.body.appendChild(o);
    let step = 0, timer = null, closed = false;
    const t = ms => fast ? Math.min(ms, 250) : ms;
    const steps = [
      () => { o.classList.add('s-spot'); Sfx.summon(); return t(350); },
      () => { o.classList.add('s-palace'); Sfx.whoosh(); return t(2200); },                                     // the bar, zooming in, lingers
      () => { o.classList.add('s-text'); Sfx.select(); setTimeout(() => { o.classList.add('s-conf'); Sfx.pop(3); setTimeout(() => Sfx.pop(6), 140); setTimeout(() => Sfx.ribbon(), 260); }, fast ? 0 : 280); return t(1700); }, // "Come here!" + confetti
      () => { o.classList.add('s-hand'); Sfx.panel(); setTimeout(() => !closed && Sfx.whoosh(), fast ? 0 : 1500); return t(3400); }, // her hand-hold picture fills the screen and pans from her hand up to her face
      () => { o.classList.add('s-push'); Sfx.summon(); return t(480); },                                       // ...then pushes in, into the flash
      () => { o.classList.add('s-glare'); Sfx.whiteout(); return t(600); },                                     // full white flash
      () => { o.classList.add('s-reveal'); Sfx.reveal(special); return t(special ? 2800 : 900); },              // the portrait alone (a special: big, breathing in and out, pink glow)
      () => { o.classList.add('s-info'); if (special) settle(); return t(special ? 2800 : 1400); },             // then the card forms around it
      () => close(),
    ];
    // A special's big portrait glides down into the card's picture slot, and the card fades in around it.
    const settle = () => {
      const big = o.querySelector('.dc-big'), slot = o.querySelector('.sm-pic');
      if (!big || !slot) return;
      if (!fast) Sfx.whoosh();
      const a = big.getBoundingClientRect(), b = slot.getBoundingClientRect();
      const k = b.width / a.width, dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
      big.classList.add('is-settling');
      const run = big.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${k})` }], { duration: fast ? 1 : 750, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' });
      run.finished.then(() => { o.classList.add('s-landed'); big.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); }, () => {});
    };
    const close = () => {
      if (closed) return; closed = true; clearTimeout(timer);
      o.classList.add('s-out');
      setTimeout(() => { o.remove(); done(); }, fast ? 0 : 260);
    };
    const next = () => { if (closed) return; const ms = steps[step++](); if (ms != null) timer = setTimeout(next, ms); };
    o.addEventListener('click', () => {
      if (step >= 8) return close();
      if (step === 7) { clearTimeout(timer); return next(); } // portrait showing: go straight to the card
      if (step === 6) return;
      clearTimeout(timer);
      o.classList.add('s-spot', 's-palace', 's-text', 's-conf', 's-hand', 's-push');
      step = 5; next();
    });
    next();
  });
}
// Briefly add a class to a monster or hero card (blink before an attack, fizzle when cancelled).
function flash(id, cls) {
  const el = document.querySelector(`.monster[data-id="${id}"]`) || document.querySelector(`[data-unit="${id}"]`);
  if (!el) return;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 900);
}

function fixFormationAfterDeaths() {
  for (let guard = 0; guard < 9; guard++) {
    const c = rowCounts();
    const r = ['mid', 'back'].find(x => c[x] > c.front);
    const p = freePos('front');
    if (!r || p == null) break;
    const h = livingHeroes().filter(x => x.row === r).sort((a, b) => a.pos - b.pos)[0];
    h.row = 'front'; h.pos = p;
    log(`${h.name} steps up to the frontline.`);
  }
}

function chooseHero(key, roomMade) {
  const h = makeMember(key, 1, 'front', [...HEROES[key].items]);
  welcome(h); // onto the platform: the Team screen opens to place them (or bin them)
  state.choice = [];
  offerReward();
}

// ---------- render ----------

// HP as pixel hearts: each heart is 2 HP, so a half heart is 1. No number: the hearts are the number.
// threat: HP about to be lost to visible enemy intents (those halves glow orange).
// shield / shieldThreat: shield points, drawn as pixel shields in the same row (2 per pip).
function hearts(hp, max, o = {}) {
  const n = Math.max(0, hp);
  const aBurn = Math.max(0, n - (o.burn || 0)), aPois = Math.max(0, aBurn - (o.poison || 0));
  const after = Math.max(0, aPois - (o.threat || 0));
  const half = p => p > n ? 'e' : p > aBurn ? 'b' : p > aPois ? 'p' : p > after ? 't' : 'f'; // HP point p: empty, burning, poisoned, threatened, full
  // Shields: small shield icons after the hearts (user, v139; grey hearts on the left before). Hits take them first.
  let out = '';
  const sh = Math.max(0, o.shield || 0), used = Math.min(sh, o.shieldThreat || 0), sTox = Math.min(sh - used, o.shieldTox || 0);
  const sHalf = p => p <= used ? 't' : p <= used + sTox ? 'p' : 'f'; // v143 (user): poison that a shield will soak shows as green shields
  // big pools on the board (more than 10 with shields): one heart icon, a segmented bar (1 segment per HP,
  // a tick every 5, the same colours as the hearts) and the number (user, v123)
  // big pools on the board (user, v125): "(+N)" on the left in heart red, then the top of the HP, then the
  // shields on the right end. Damage eats from the right. A new shield pushes the row left and N grows.
  if (o.board && Math.max(max, n + sh) > 10) {
    const C = 8, pts = [];
    for (let p = 1; p <= n; p++) pts.push(`<i class="ht l-${half(p)} r-${half(p)}"></i>`);
    for (let p = sh; p >= 1; p--) pts.push(`<i class="ht sh l-${sHalf(p)} r-${sHalf(p)}${o.warded ? ' is-warded' : ''}"></i>`);
    const hidden = Math.max(0, pts.length - C);
    const hidThreat = [...Array(hidden)].some((_, q) => half(q + 1) !== 'f');
    const tip2 = `${n}/${max} HP${sh ? `, ${sh} shield` : ''}${o.threat ? `, about to take ${o.threat}` : ''}`;
    return `<div class="hearts is-capped${n > 0 && n <= Math.max(2, Math.ceil(max / 4)) ? ' is-low' : ''}" style="--hn:${C + 2}" title="${tip2}" aria-label="${tip2}">${overKill(o.over)}${hidden ? `<b class="hp-more${hidThreat ? ' is-threat' : ''}">(+${hidden})</b>` : ''}${pts.slice(hidden).join('')}</div>`;
  }
  // one heart = one HP (user, v120; it was 2 HP per heart with halves)
  if (o.board) { // v127 (user): shields sit on top of the row right after the current HP, covering the empty hearts first; past the max they keep adding hearts
    for (let p = 1; p <= n; p++) out += `<i class="ht l-${half(p)} r-${half(p)}"></i>`;
    for (let p = sh; p >= 1; p--) out += `<i class="ht sh l-${sHalf(p)} r-${sHalf(p)}${o.warded ? ' is-warded' : ''}"></i>`;
    for (let p = n + sh + 1; p <= max; p++) out += `<i class="ht l-e r-e"></i>`;
  } else {
    for (let p = 1; p <= max; p++) out += `<i class="ht l-${half(p)} r-${half(p)}"></i>`;
    for (let p = sh; p >= 1; p--) out += `<i class="ht sh l-${sHalf(p)} r-${sHalf(p)}${o.warded ? ' is-warded' : ''}"></i>`; // v139 (user): shields on the right
  }
  const low = n > 0 && n <= Math.max(2, Math.ceil(max / 4));
  const tip = `${n}/${max} HP${sh ? `, ${sh} shield` : ''}${o.burn ? `, ${o.burn} will burn away` : ''}${o.poison ? `, ${o.poison} to poison` : ''}${o.threat ? `, about to take ${o.threat}` : ''}`;
  const all = o.board ? Math.max(max, n + sh) : max + sh, width = all <= 10 ? all + (sh ? 0.3 : 0) : Math.ceil(all / Math.ceil(all / 10)); // rows of 10 at most, evenly split // in hearts, so the row can size its hearts to fit the token
  return `<div class="hearts${low ? ' is-low' : ''}${n === 0 ? ' is-zero' : ''}${o.threat ? ' is-threat' : ''}" style="--hn:${Math.max(3, width).toFixed(1)}" title="${tip}${o.over ? `, dies with ${o.over} to spare` : ''}" aria-label="${tip}">${overKill(o.over)}${out}</div>`;
}
// v135 (user): a hit that kills shows the damage past the last heart, as a red "-N" on the left of the row.
function overKill(n) { return n > 0 ? `<b class="hp-over" title="${n} more damage than HP left">-${n}</b>` : ''; }

// What the visible enemy intents will do to this hero: HP lost after shields, and shield used up.
// The poison this hero will lose at the end of this turn: what's on them, the gas under them, and the visible
// Poison / Gas intents that will land first (each adds to both). Green in the hearts (user, v101).
function toxNext(h) {
  if (h.dead || h.charmed || state.phase === 'enemy' || state.phase === 'formation') return 0;
  const key = `${h.row}:${h.pos}`;
  let tox = h.tox || 0, gas = pzoneAt(h.row, h.pos);
  for (const m of state.monsters) {
    if (!aimVisible(m) || m.confused || m.stunned || willFlee(m)) continue;
    const r = m.intent.roll;
    if (r.action === 'Gas') gas += r.value; // clouds only: they poison at the end of the turn
    else if (r.action === 'Poison' && !h.untargetable) { if (poisonTargeted(r)) { if (m.intent.targetId === h.id) tox += r.value; } else if (m.intent.cell === key) gas += r.value; }
  }
  return tox + gas; // v138 (user): each turn you end in a cloud adds the cloud to your poison, then you lose it all
}
// v133: element immunity = an element shield this turn (Fire Shield, Water Shield) or Akuma's Fireproof passive.
function wardedVs(h, el) { return !!el && (((h.wards || []).includes(el)) || (el === 'Fire' && ((HEROES[h.hero] || {}).passive || {}).id === 'fireproof')); }
function incoming(h) {
  if (h.untargetable || h.dead || state.phase === 'enemy') return { hp: 0, shield: 0 }; // once you end the turn, the real hits play out
  let sh = h.shield || 0, hp = 0, ae = h.aegis || 0, wk = 0; // wk: Weaken the cursers ahead of the others will add (v165: they act first)
  for (const m of foeTurnOrder(state.monsters)) {
    if (!aimVisible(m)) continue;
    for (const x of hitsOf(m)) {
      if (x.hero !== h || wardedVs(h, x.el)) continue;
      if (ae > 0 && x.dmg > 0) { ae--; continue; } // Aegis eats the whole hit
      const d = x.dmg + (x.dmg > 0 ? wk : 0), b = x.pierce ? 0 : Math.min(sh, d);
      sh -= b; hp += d - b;
      if (foeAct(m.intent.roll).curse && d - b > 0) wk += d - b;
    }
  }
  for (const c of livingHeroes().filter(x => x.charmed && !x.stunned && x.charmTarget === h.id && x.roll && !state.hidden.has(x.id))) { // a seduced ally about to hit
    const b = Math.min(sh, c.roll.value || 0); sh -= b; hp += (c.roll.value || 0) - b;
  }
  return { hp: Math.min(hp, h.hp), shield: (h.shield || 0) - sh, raw: hp };
}

function hpBar(hp, max) {
  const pct = Math.max(0, Math.round((hp / max) * 100));
  return `<div class="hp"><div class="hp-fill" style="width:${pct}%"></div><span class="hp-num">${hp}/${max}</span></div>`;
}

// v143 (user): an area keeps its box when the hero it aimed at dodges: the area still hits the squares, it only skips the dodger
const foeArea = m => { const fa = m.intent && m.intent.roll ? foeAct(m.intent.roll) : {}; return !!(fa.area || fa.row || fa.all || fa.col || (m.intent && m.intent.roll && (m.intent.roll.action === 'Gas' || (m.intent.roll.action === 'Poison' && m.intent.cell)))); };
function aimVisible(m) { const t = m.intent && hero(m.intent.targetId); return m.hp > 0 && m.intent && !state.hidden.has(m.id) && !(m.intent.roll && isFoeAttack(m.intent.roll) && foeNoCover(m, m.intent.roll)) && state.phase !== 'formation' && !(t && t.untargetable && !foeArea(m)); }
function cancelled(m) { const t = m.intent && hero(m.intent.targetId); return !!(m.hp > 0 && t && t.untargetable && !state.hidden.has(m.id) && !foeArea(m)); }

function foeIntentText(m, target) {
  if (m.intent.noCover || foeNoCover(m, m.intent.roll)) return foeAct(m.intent.roll).reach === 'M' ? 'An ally in front: its <b>Melee</b> side is wasted' : 'No ally in front: its <b>Ranged</b> side is wasted';
  return kwChips(foeKw(m.intent.roll), true) + foeIntentText0(m, target);
}
function foeIntentText0(m, target) {
  const r = m.intent.roll, v = r.value + (isFoeAttack(r) ? rallyFor(m) : 0);
  const a = r.action || 'Hit';
  if (a === 'Shield') { const to = state.monsters.find(x => x.id === m.intent.allyId); return `Shields <b>${to && to !== m ? to.label + ' ' + to.name : 'itself'}</b> for <b>${r.value}</b>`; }
  if (a === 'Rally') return `Rallies: the others hit <b>+${r.value}</b>`;
  if (a === 'Hide') return 'Dodges: <b>Untargetable</b> this turn';
  if (a === 'Silence') return target ? `Silences <b>${target.name}</b>: no die for <b>${r.value}</b> turns` : 'No one to silence';
  if (a === 'Regenerate') return `Regenerate: her whole team gets Regen <b>${r.value}</b>`;
  if (a === 'Heal') { const to = state.monsters.find(x => x.id === m.intent.allyId); return `Heals <b>${to && to !== m ? to.label + ' ' + to.name : 'itself'}</b> for <b>${r.value}</b>`; }
  if (a === 'Stun' && target) return `Stuns <b>${target.name}</b> for <b>${v}</b>: no roll next turn`;
  if (a === 'Cleanse') return '<b>Cleanses</b> itself: every status off'; // v144
  if (a === 'Purify') return `Heals the most hurt ally for <b>${r.value}</b> and <b>cleanses</b> it`;
  if (a === 'Bloodsuck') return `Drinks <b>${r.value}</b> from every <b>bleeding</b> hero`;
  if (a === 'Mend') return `Mends itself for <b>${r.value}</b> and <b>cleanses</b> every status`;
  if (a === 'Bless') return `Blesses itself: <b>+${r.value}</b> on every attack, for the fight`;
  if (a === 'Regrow') return `Regrows: Regen <b>${r.value}</b> on itself`;
  if (a === 'Curse' && target) return `Curses <b>${target.name}</b> for <b>${v}</b> + Weaken ${v}`;
  if (a === 'Jinx' && target) return `Curses <b>${target.name}</b> (targeted) for <b>${v}</b> + Weaken ${v}`;
  if (a === 'Hex' && target) return `Hexes <b>${target.name}</b> for <b>${v}</b> + Weaken ${v}`;
  if (a === 'Drain' && target) return `Drains <b>${target.name}</b> for <b>${v}</b> and heals that much`;
  if (a === 'Steal') return `Hits <b>${target ? target.name : 'a hero'}</b> for <b>${r.value}</b> and <b>steals the side</b> they rolled, for the fight`;
  if (a === 'Summon') return livingMonsters().length >= 6 ? 'Calls for help (no room)' : 'Calls a <b>District Worker</b> (50% a special one)';
  if (a === 'Seduce') return target ? `Seduces <b>${target.name}</b>: fights for them next turn` : 'No one to charm';
  if (a === 'Blank') return 'Does nothing';
  if (a === 'Suit') return m.suit ? 'Already suited up' : `<b>Activates the Stentor Suit</b> for ${STENTOR_SUIT.turns} turns`;
  if (a === 'Gas') return `Poison clouds on your <b>whole board</b>: <b>+${r.value}</b> on every square`;
  if (a === 'Quake') return `Shakes your <b>whole board</b> for <b>${v}</b>`;
  if (!target) return 'No one to hit';
  if (a === 'Poison') return poisonTargeted(r) ? `Poisons <b>${target ? target.name : 'a hero'}</b>: <b>${r.value}</b> a turn` : `A poison cloud on <b>${target ? target.name + '\'s square' : 'a square'}</b>: +<b>${r.value}</b> poison each turn someone ends there`;
  if (foeAct(r).col && target) return `Slashes the <b>whole column</b> at <b>${target.name}</b> for <b>${v}</b>${r.stun ? ' + <b>Stun</b>' : ''}${r.curse ? ` + Weaken ${v}` : ''}`; // v144
  if (a === 'Daze') return `Stuns <b>${target.name}</b>: no roll next turn`;
  if (a === 'Venom') return `Hits <b>${target.name}</b> for <b>${v}</b> + Poison <b>${r.value}</b>`;
  if (foeAct(r).area && target) return `${foeAct(r).verb} a <b>${foeAct(r).area.join('x')} block</b> at <b>${target.name}</b> for <b>${v}</b>`;
  if (a === 'Wave') return `Floods your <b>whole ${ROW_NAMES[target.row].toLowerCase()}</b> for <b>${v}</b>`;
  if (a === 'Hammer') return `Smashes <b>${target.name}</b> for <b>${v}</b>, through shields`;
  return `${foeAct(r).verb} <b>${target.name}</b> for <b>${v}</b>`;
}
const MONSTER_COLORS = { Grunt: '#7a4a32', Elite: '#9a6a1c', 'Mid boss': '#6a2a7a', Boss: '#8a1f1f' };

function monsterHtml(m) {
  const dead = m.hp <= 0;
  if (dead) return phaseOutHtml(m, 'monster', portraitHtml({ name: m.name, color: MONSTER_COLORS[m.type] || MONSTER_COLORS.Grunt, kind: 'is-monster', portrait: m.portrait || MONSTER_ART[m.name.toLowerCase()] || null }));
  const target = m.intent && hero(m.intent.targetId);
  const a = selectedAction();
  const sel = hero(state.selected);
  const canHit = state.phase === 'assign' && !state.rolling && !state.moveFoe && !state.moving && a && (a.target === 'monster' || (sel && sel.roll.action === 'Move')) && canReach(sel, m) && (!colAttack(sel) || arenaVs());
  const hit = state.hits[m.id];
  const shown = aimVisible(m);
  let intent = '';
  if (dead) intent = 'Defeated';
  else if (state.phase === 'formation') intent = m.sides ? `Rank ${'I'.repeat(m.rank || 1)} ${m.role || ''}` : `Hits with ${diceLabel(m)}`;
  else if (m.confused && m.intent) intent = isFoeAttack(m.intent.roll) ? `<b class="m-confused">Confused!</b> Hits itself for <b>${m.intent.roll.value}</b>` : '<b class="m-confused">Confused!</b> Fumbles its turn';
  else if (m.silenced) intent = '<b class="m-confused">Silenced!</b> Loses its turn';
  else if (m.stunned) intent = '<b class="m-confused">Stunned!</b> Loses its turn';
  else if (willFlee(m)) intent = `<b>Flees the poison cloud</b> instead of attacking`;
  else if (cancelled(m)) intent = `<s>Hits ${hero(m.intent.targetId).name}</s> <b>Cancelled</b>`;
  else if (!shown) intent = 'Rolling…';
  else intent = foeIntentText(m, target);
  const fa = m.intent && (m.sides ? foeFaceArt(m.intent.roll) : monsterFaceArt(m.intent.roll.value));
  const rally = m.intent && isFoeAttack(m.intent.roll) && rallyFor(m);
  const die = shown || cancelled(m)
    ? (fa
      ? `<div class="die badge m-die face${rally ? ' is-rallied' : ''}${m.intent.done ? ' is-spent' : ''}" data-die="${m.id}"><img src="${art(fa)}" alt="${m.intent.roll.value}">${rally ? `<i class="m-rally">+${rally}</i>` : ''}</div>`
      : `<div class="die badge m-die" data-die="${m.id}">${m.intent.roll.value}</div>`)
    : `<div class="die badge ${dead ? 'is-empty' : 'is-pending'}" data-die="${m.id}">${state.phase === 'formation' || dead ? '' : '·'}</div>`;
  return `
    <button style="--nc:${MONSTER_COLORS[m.type] || '#ffb0a0'};${stoneOff(m.id)}" class="monster ${dead ? '' : slabCls(m, true)} ${dead ? 'is-dead' : ''} ${!dead && m.intent && m.intent.done && state.phase !== 'enemy' ? 'is-used' : ''} ${canHit ? 'is-target ' + (arenaVs() && colAttack(sel) ? 'is-aura-all' : 'is-aura-one') : !dead && state.phase === 'assign' && !state.rolling && sel && colAttack(sel) && !arenaVs() && !state.moving ? 'is-in-lane' : ''} ${hit ? 'is-hit' : ''} ${state.spot && state.spot.has(m.id) ? 'is-rolling-now' : ''} ${cancelled(m) ? 'is-cancelled' : ''}"
            data-action="${canHit ? 'hit' : 'foeCard'}" data-id="${m.id}" ${canHit || (!state.rolling && foeViewDef(m.name)) ? '' : 'disabled'} aria-label="${m.label} ${m.name}: ${intent.replace(/<[^>]+>/g, '')}" title="${m.label} ${m.name} · ${m.type || 'Grunt'} · ${m.row === 'back' ? 'back' : 'front'} row. ${intent.replace(/<[^>]+>/g, '')}">
      <div class="tk-name">${m.name}</div>
      ${(() => { const t = tokenShift(m.id, !(shown || cancelled(m))); return `<div class="pf-wrap tk is-${(m.type || 'Grunt').toLowerCase()}${t.cls}"${t.style}>`; })()}${portraitHtml({ name: m.name, color: MONSTER_COLORS[m.type] || MONSTER_COLORS.Grunt, kind: 'is-monster', portrait: m.portrait || MONSTER_ART[m.name.toLowerCase()] || null })}${die}<span class="tk-label">${m.label}</span>${passiveOf(m) === 'thornGrow' ? `<i class="tk-passive" title="Passive: +1 Thorns every turn (now ${m.thorns || 0})">P</i>` : passiveOf(m) === 'tideVeil' ? `<i class="tk-passive is-tide" title="Passive: untargetable on turns 1, 4, 7...">P</i>` : ''}${m.regen > 0 && m.hp > 0 ? `<i class="tk-regen" title="Regen: heals ${m.regen} at the start of their turn, then drops by 1">✚${m.regen}</i>` : ''}${m.tox && m.hp > 0 ? `<i class="tk-tox" title="Poisoned: loses ${m.tox} every turn, plus the poison cloud on its square">☠${m.tox}</i>` : ''}${(m.rank || 1) > 1 ? `<span class="tk-rank" title="Rank ${m.rank}: you've met this kind before">${'▲'.repeat(m.rank - 1)}</span>` : ''}</div>
      ${(() => { const msh = dead ? 0 : m.shield || 0, bSh = Math.min(msh, m.burn || 0), pSh = Math.min(msh - bSh, zoneAt(m) + (m.tox || 0)); return hearts(m.hp, m.maxHp, { board: true, shield: msh, shieldThreat: bSh, shieldTox: pSh, burn: dead ? 0 : Math.min(m.hp, (m.burn || 0) - bSh), poison: dead ? 0 : Math.min(Math.max(0, m.hp - (m.burn || 0) + bSh), zoneAt(m) + (m.tox || 0) - pSh), threat: m.confused && m.intent && !dead ? Math.min(Math.max(0, m.hp - (m.burn || 0) - zoneAt(m) - (m.tox || 0)), m.intent.roll.value || 0) : 0 }); })()}
      ${m.burn > 0 && !dead ? `<div class="m-burn" title="Burning: takes ${m.burn} damage every turn"><img src="${art('art/icons/burn.png')}" alt="Burn">${m.burn}</div>` : ''}
      ${foeHiding(m) && !dead && state.phase !== 'formation' ? '<div class="tk-tag is-hide">Dodge</div>' : m.stunned && !dead ? '<div class="tk-tag is-confused">Stunned</div>' : m.confused && m.intent && !dead ? '<div class="tk-tag is-confused">Confused</div>' : willFlee(m) && state.phase !== 'formation' ? '<div class="tk-tag is-flee">Flees cloud</div>' : cancelled(m) ? '<div class="tk-tag">Cancelled</div>' : ''}
      ${dead ? '' : slabChips(m, true)}
      ${hit ? `<div class="float">-${hit}</div>` : ''}
    </button>`;
}

// Can the selected hero's attack reach our own seduced hero over there? Same rules as a monster on that square.
function canHitCharmed(c) {
  const h = hero(state.selected), a = selectedAction();
  if (state.phase !== 'assign' || state.rolling || !a || a.target !== 'monster' || !usable(h) || !c || c.dead || !c.charmed || c === h) return false;
  if (!['Damage', 'Stun'].includes(h.roll.action) || colAttack(h)) return false;
  const spot = (state.charmSpots || {})[c.id] || { row: 'front' };
  return spot.row !== 'back' || isRanged(h.roll) || h.rage || !livingMonsters().some(x => x.row !== 'back');
}
// Hitting your own seduced hero: it hurts them, but it can stop what they're about to do to you (Stun, or a knockout).
function hitCharmed(id) {
  const h = hero(state.selected), t = hero(id);
  if (state.anim || !canHitCharmed(t)) return;
  snapshot();
  const dmg = h.roll.value * (h.rage ? 3 : 1), stun = h.roll.action === 'Stun';
  h.used = true; h.rage = false;
  const land = () => {
    const blocked = Math.min(t.shield || 0, dmg); t.shield = (t.shield || 0) - blocked;
    t.hp = Math.max(0, t.hp - (dmg - blocked));
    state.hits = { [t.id]: dmg - blocked };
    log(`${h.name} hits ${t.name}, seduced, for ${dmg - blocked}${blocked ? ` (${blocked} blocked)` : ''}.`);
    if (t.hp === 0) { t.dead = true; t.killedBy = { who: h.name, how: `${h.roll.action} ${h.roll.value}` }; log(`${t.name} died. Dead stays dead.`); }
    else if (stun) { t.stunned = true; log(`${t.name} is knocked dizzy and won't act for them this turn.`); }
    if (!INSTANT) Sfx.hit();
    afterUse();
  };
  if (INSTANT) return land();
  state.anim = true;
  fly(portraitOf(h.id), portraitOf(t.id), (ACTION_FX[h.roll.action] || ACTION_FX.Damage)(h.roll), { size: 52, aim: !isRanged(h.roll) })
    .then(() => { state.anim = false; land(); });
}
// A seduced hero on the enemy board: their face (turned to face your party), their die, their hearts.
// Tap it with an attack to hit your own hero (they're working for the enemy this turn).
function charmedHtml(h) {
  const can = canHitCharmed(h);
  return `<button class="monster is-charmed-hero ${can ? 'is-target' : ''}" data-action="hitCharm" data-id="${h.id}" ${can ? '' : 'disabled'} data-unit="${h.id}" title="${h.name} is seduced: fights for them this turn, comes back next turn. ${h.roll ? charmIntent(h).replace(/<[^>]+>/g, '') + '.' : ''}${can ? ' Tap to hit them anyway.' : ''}">
    <div class="tk-name">${h.nick || h.name}</div>
    <div class="pf-wrap tk">${portraitHtml(h)}${dieBadge(h)}</div>
    ${hearts(h.hp, h.maxHp, { shield: h.shield })}
    <div class="tk-tag is-charm">♥ Seduced</div>
    ${state.hits[h.id] != null ? `<div class="float">-${state.hits[h.id]}</div>` : ''}
  </button>`;
}
// Face token. Uses art if there is any, otherwise an initial on the character's color.
// Accepts a party member ({hero}) or a plain look ({name, color, portrait, kind}).
function portraitHtml(u, big) {
  const def = u.hero ? HEROES[u.hero] : u;
  let pic = u.portrait || (Array.isArray(def.portrait) ? def.portrait[0] : def.portrait);
  if (u.hero && (u.level || 1) > 1 && !u.portrait && ART_DATA[`art/heroes/${u.hero}/face_l${u.level}.png`]) pic = `art/heroes/${u.hero}/face_l${u.level}.png`; // Ladian 16: a face per level
  const inner = pic
    ? `<img src="${art(pic)}" alt="">`
    : `<span>${def.name.startsWith('Hero ') ? def.name.slice(5) : def.name[0]}</span>`;
  const kind = u.kind || (def.category === 'Special pawn' ? 'is-special' : def.category === 'Pawn' ? 'is-pawn' : 'is-hero');
  return `<div class="portrait ${big ? 'big' : ''} ${kind}" style="--pc:${def.color}">${inner}</div>`;
}

function kindClass(h) { return h.category === 'Hero' ? 'is-hero' : h.category === 'Special pawn' ? 'is-special' : 'is-pawn'; }
function roleLine(h) { return h.pawn ? h.category : `${h.role} · L${h.level}`; }

function dieBadge(h) {
  const r = h.roll;
  if (state.phase === 'formation') return `<div class="die badge is-empty" data-die="${h.id}">${h.die}</div>`;
  if (!r || state.hidden.has(h.id)) return `<div class="die badge ${state.hidden.has(h.id) ? 'is-pending' : 'is-empty'}" data-die="${h.id}">${state.hidden.has(h.id) ? '·' : ''}</div>`;
  const act = ACTIONS[r.action];
  const reach = outOfReach(h) && state.phase === 'assign' ? ' is-noreach' : '';
  const tip = r.action === 'Recruit' ? `Recruit ${r.pool}` : `${r.action}${r.value ? ' ' + r.value : ''}${r.text ? ' (' + r.text + ')' : ''}${isRanged(r) ? ', ranged' : ''}${reach ? ': can\'t reach from the back' : ''}`;
  const bonus = r.thrown.some(t => t.bonus) ? ' is-bonus' : '';
  const pic = faceArt(r, dieStyleOf(h));
  const shown = pic && pic.match(/_(\d+)\.png$/), real = shown && Number(shown[1]) !== r.value ? `<b class="db-val">${r.value}</b>` : ''; // the face art tops out: the real number on top
  const buff = r.lae ? ' is-lae' : r.passive ? ' is-passive' : '';
  const x2 = h.double === 'ready' && !h.used ? '<i class="x2-tag">x2</i>' : ''; // v133 standard: x2 = this die activates twice
  if (pic) return `<div class="die badge face${reach}${bonus}${buff}${x2 ? ' is-x2' : ''}" title="${tip}" data-die="${h.id}"><img src="${art(pic)}" alt="">${real}${x2}</div>`;
  return `<div class="die badge${reach}${bonus}" title="${tip}" data-die="${h.id}" style="background:${bonus ? '#d6a23f' : act.color};color:${act.ink}">${r.action === 'Blank' ? '–' : NO_NUMBER[r.action] || r.value}</div>`;
}

// Tokens: the face fills the whole token until a die lands, then shrinks to its corner as the die pops in.
// render() rebuilds the DOM, so remember when each token changed and resume the animation where it was.
const SHIFT = new Map(), SHIFT_MS = 560;
function tokenShift(id, bare) {
  const now = performance.now();
  let s = SHIFT.get(id);
  if (!s) SHIFT.set(id, s = { bare, t: -1e9 });
  else if (s.bare !== bare) { s.bare = bare; s.t = now; }
  const el = now - s.t;
  const cls = bare ? ' is-bare' : '';
  if (el >= SHIFT_MS || INSTANT) return { cls, style: '' };
  return { cls: cls + (bare ? ' just-cleared' : ' just-rolled'), style: ` style="--shift-t:-${Math.round(el)}ms"` };
}

// The phase-out: a white dazzle, sparkles spinning out, and the unit shrinks away. Transform/opacity only; the negative
// delay keeps it smooth across re-renders.
function phaseOutHtml(u, cls, pic) {
  const t = Math.max(0, performance.now() - (u.diedT || 0));
  return `<div class="${cls} is-phasing" data-id="${u.id}" data-unit="${u.id}" style="--ph-t:-${Math.round(t)}ms" aria-label="${escA(u.name)} falls"><div class="h-name">${u.nick || u.name}</div><div class="pf-wrap is-bare">${pic}</div><i class="ph-flash"></i><i class="ph-spark"></i><i class="ph-spark s2"></i></div>`;
}
function heroHtml(h) {
  const formation = state.phase === 'formation';
  const canMove = formation || (state.screen === 'map' && !state.choosing); // in a fight, moving costs the unit's die (Move button)
  const info = `<button class="info-btn" data-action="card" data-id="${h.id}" aria-label="Open ${h.name}'s card">i</button>`;
  const drag = canMove ? `data-drag="${h.id}" data-cell="${h.row}:${h.pos}"` : '';
  if (h.dead) return phaseOutHtml(h, `slot hero ${kindClass(h)}`, portraitHtml(h));
  const r = h.roll;
  const usingItem = !!state.using;
  const busy = state.rolling;
  const rolling = state.phase === 'rolling' && !usingItem && !busy;
  const assign = state.phase === 'assign' && !usingItem && !busy;
  const a = selectedAction();
  const targeting = assign && a && a.target === 'hero' && !(a === ACTIONS.Untargetable && state.selected !== h.id); // the shroud is self-only
  const showRoll = r && !state.hidden.has(h.id) && !formation;
  const aimers = state.monsters.filter(m => aimVisible(m) && (aoeCells(m) ? hitsOf(m).some(x => x.hero === h) : m.intent.targetId === h.id) && m.intent.roll.action !== 'Poison'); // areas tag whoever stands in them now
  const cls = [
    'slot', 'hero', kindClass(h),
    h.locked && state.phase === 'rolling' ? 'is-locked' : '',
    h.used && state.phase !== 'enemy' ? 'is-used' : '', // everyone stands back up when the monsters strike
    state.selected === h.id ? 'is-selected' : '',
    state.moving === h.id ? 'is-moving' : '',
    moveTargetsOn() && h.id !== state.moving && inMoveRange(h.row, h.pos) ? 'is-move-target' : '',
    state.hits[h.id] ? 'is-hit' : '',
    usingItem || targeting ? 'is-healable' : '',
    canMove ? 'is-movable' : '',
    h.untargetable ? 'is-untargetable' : '',
    h.charmed ? 'is-charmed' : '',
    h.undead ? 'is-undead' : '',
    state.placing === h.id ? 'is-placing' : '',
    laeBuffed(h) ? 'is-lae-buff' : '',
    h.hero === 'laedina' && state.screen === 'battle' && !h.dead && livingHeroes().some(x => isSGE(x) && !x.charmed && nextTo(x, h)) ? 'is-lae-aura' : '', // only while one of her girls stands next to her (user, v100)
    h.roll && h.roll.heavy && h.roll.passive > 0 && !h.dead ? 'is-edgar-aura' : '',
    typeof v143Aura === 'function' ? v143Aura(h) : '', // v143: Rodrik's blue tide, Dundee's blood scent, Akuma's burn feast
    opPick(h),
    aimers.length ? 'is-aimed' : '',
    state.spot && state.spot.has(h.id) ? 'is-rolling-now' : '',
    assign && !state.selected && usable(h) ? 'is-ready' : '',
    assign && state.selected && state.selected !== h.id && !targeting && !moveTargetsOn() ? 'is-faded' : '',
    slabCls(h, false),
  ].join(' ');
  let action = '', enabled = false;
  if (moveTargetsOn() && h.id !== state.moving && inMoveRange(h.row, h.pos)) { action = 'moveHere'; enabled = true; }
  else if (canMove) { action = 'swap'; enabled = true; }
  else if (usingItem) { action = 'use'; enabled = true; }
  else if (rolling) { action = 'lock'; enabled = !!r && (!h.pawn || RULES.pawnsCanReroll); }
  else if (assign) { action = 'tap'; enabled = targeting || canTapNow(h); }
  if (!enabled && !busy) { action = 'card'; enabled = true; } // nothing to do with this one: a tap opens their card
  return `
    <div class="${cls}" ${drag} data-unit="${h.id}" style="--nc:${(HEROES[h.hero] || {}).color || '#f3e7c8'};${stoneOff(h.id)}">
      <button class="h-body" data-action="${action}" data-id="${action === 'moveHere' ? `${h.row}:${h.pos}` : h.id}" ${enabled ? '' : 'disabled'}
              aria-label="${h.name}${showRoll ? `, ${r.action} ${r.value}` : ''}">
        <div class="h-name">${h.nick || h.name}</div>
        ${(() => { const t = tokenShift(h.id, !showRoll); return `<div class="pf-wrap${t.cls}"${t.style}>${portraitHtml(h)}${dieBadge(h)}${h.undead ? undeadMark(h) : ''}${laeBuffed(h) ? '<i class="tk-lae" title="Next to Laedina: +2 to her skills">+2</i>' : ''}${h.tox ? `<i class="tk-tox" title="Poisoned: loses ${h.tox} every turn, plus the poison cloud on their square">☠${h.tox}</i>` : ''}</div>`; })()}
        ${(() => { const inc = incoming(h), px = toxNext(h); const sTox = Math.min(Math.max(0, (h.shield || 0) - inc.shield), px); return hearts(h.hp, h.maxHp, { board: true, threat: inc.hp, poison: Math.min(Math.max(0, h.hp - inc.hp), px - sTox), shield: h.shield, shieldThreat: inc.shield, shieldTox: sTox, warded: (h.wards || []).length > 0, over: Math.max(0, inc.raw + px - sTox - h.hp) }); })()}
        ${slabChips(h, false)}
        ${h.charmed ? '<div class="h-charm" title="Seduced: this turn the die works for the enemy. Back next turn.">♥ Seduced</div>' : ''}
        ${h.untargetable || h.stunned || h.rage || h.reflect || h.regen || (h.wards || []).length ? `<div class="h-foot">
          ${h.rage ? '<span class="h-rage" title="Rage: next attack x3, hits the whole column">RAGE</span>' : ''}
          ${h.regen ? `<span class="h-regen" title="Regen: heals ${h.regen} at the start of next turn, then drops by 1">✚${h.regen}</span>` : ''}
          ${h.reflect ? `<span class="h-reflect" title="Retribution: reflects double damage for ${h.reflect} more turn(s). Not area (AoE) attacks">⟲${h.reflect}</span>` : ''}
          ${(h.wards || []).length ? `<span class="h-shield is-warded" title="Blocks all ${h.wards.join(' and ')} damage">${h.wards.join(' ')}</span>` : ''}
          ${h.untargetable ? '<span class="h-untarget" title="Can\'t be attacked this turn">⊘</span>' : ''}
          ${h.stunned ? '<span class="h-untarget is-stun" title="Stunned: no roll this turn">💫</span>' : ''}
        </div>` : ''}
      </button>
      ${info}
      ${'' /* v172: gear sits in round sockets on the stone (itemSocketsHtml) */}
      ${aimers.length ? `<div class="aim-tag">${aimers.map(m => `<b>${m.label}</b>`).join('')}</div>` : ''}
      ${state.hits[h.id] != null ? `<div class="float">-${state.hits[h.id]}</div>` : ''}
      ${state.heals[h.id] != null ? `<div class="float heal">+${state.heals[h.id]}</div>` : ''}
      ${h.locked && state.phase === 'rolling' ? '<div class="lock-tag">kept</div>' : ''}
    </div>`;
}

const SIDE_HELP = {
  Untargetable: 'Self only: they can\'t be attacked this turn.',
  Recruit: 'A pawn from this pool joins (sometimes a special one).',
  Rage: 'Tap twice: his NEXT die (next turn) gets x2 and is used twice in a row: two hits, two heals, two shields.',
  Damage: '',
};

// A look at a hero or pawn outside a run (Heroes screen).
function previewMember(key, level = 1) {
  const def = HEROES[key]; if (!def) return null;
  if (!def.levels[level]) level = 1;
  const lv = def.levels[level];
  if (!lv) return null;
  return { hero: key, name: def.name, level, card: def.cards && def.cards[level] || def.card || null, category: def.category, pawn: def.category !== 'Hero', role: def.role, die: lv.die, sides: lv.sides, mods: lv.mods,
    maxHp: lv.hp, hp: lv.hp, items: [...def.items], row: null, portrait: Array.isArray(def.portrait) ? def.portrait[0] : def.portrait };
}

// The hero's full card, laid out like the Laedina mockup: big art, name banner, level tabs,
// a spinning die and the die unfolded as a cross. Tap a face to read what it does.
function sideName(sd) {
  if (sd.foe) return foeSideName(sd);
  if (sd.label) return /\d+$/.test(sd.label) && !/\dx\d+$/.test(sd.label) ? sd.label.replace(/\d+$/, sd.value) : sd.label; // v141: '2x1' is a size, not a number
  if (sd.action === 'Recruit') return `Recruit ${sd.pool} member`;
  if (sd.action === 'Dodge') return 'Dodge';
  if (sd.action === 'ThickSkin') return `Thick Skin ${sd.value}`;
  if (sd.action === 'Stun') return `Stun ${sd.value}`;
  if (sd.action === 'Poison') return `Poison Vial ${sd.value}`;
  if (sd.action === 'Boost') return `Boost +${sd.value}`;
  if (sd.action === 'Blank') return 'Blank';
  if (sd.action === 'Untargetable') return 'Untargetable';
  if (sd.action === 'Rage') return 'Rage';
  if (sd.action === 'Confuse') return 'Confuse';
  if (sd.action === 'Retribution') return 'Retribution';
  if (sd.action === 'DivineHeal') return `Divine Heal ${sd.value}`;
  if (sd.action === 'Colossus') return `Colossus ${sd.value}`;
  if (sd.action === 'Taunt') return 'Taunt';
  if (sd.action === 'Empower') return `Empower +${sd.value}`;
  if (sd.action === 'Aegis') return `Aegis ${sd.value}`;
  const el = elementOf(sd);
  return `${(sd.tags || []).includes('ranged') ? 'Ranged ' : ''}${el ? el + ' ' : ''}${sd.action === 'Damage' && el === 'Fire' ? 'Punch' : sd.action} ${sd.value}`;
}
// The one sentence that says who a side can reach (user, Dec 15): it follows the side's single attack type.
function typeLine(sd) {
  const t = heroSideType(sd);
  if (t === 'A') return 'Area: every enemy on the block, usable from any row.';
  if (t === 'T') return 'Targeted: any enemy, any row, no cover needed.';
  if (t === 'R') return 'Ranged: any enemy, but you need an ally standing in front of you.';
  return 'Melee: only the first enemy in a column, and only with nobody of yours in front of you.';
}
function sideHelp(sd) {
  if (sd.foe) return foeSideHelp(sd);
  if (sd.action === 'Blank') return 'Does nothing.';
  const v141 = sideHelp141(sd); if (v141) return v141;
  const tg = sd.tags || [];
  if (tg.includes('pull')) return `Hit any monster, even in the back row, for ${sd.value}. Then drag it into the front row: whoever stood there is shoved back.`;
  if (sd.recoil) return `Charge down a column: ${sd.value} damage to every enemy in it, and ${sd.recoil} to itself.`;
  if (sd.face === 'chomp') return `Crocodile bite for ${sd.value}. ${typeLine(sd)} Heavy: it must take the enemy with the most HP it can reach.`;
  if (sd.heavy && sd.action === 'Damage') return `A heavy blow for ${sd.value}. ${typeLine(sd)} Heavy: it must take the enemy with the most HP it can reach.`;
  if (sd.face === 'tentacle') return `Pick a column: a tentacle slams down the whole lane, ${sd.value} damage to every monster in it.`;
  if (sd.action === 'Damage' && tg.includes('column')) return `Pick a column: a spear thrust through the whole lane, ${sd.value} damage to every monster in it.`;

  if (sd.action === 'Poison') return `A 1x1 area: throw a poison vial at any monster's square. It leaves a ${sd.value} poison cloud there for the fight (vials stack). Every turn a monster ends in the cloud adds ${sd.value} to its poison. Monsters may step out of the cloud instead of attacking.`;
  if (sd.action === 'ThickSkin') return `Tap twice: he hardens up, shield ${sd.value} on himself, and cleanses himself and his square.`;
  if (sd.action === 'Stun') return `${sd.value ? `Hit for ${sd.value} and stun` : 'Stun'} an enemy: it loses its next action. ${typeLine(sd)}`;
  if (sd.action === 'Damage' && heroSideType(sd) === 'R' && elementOf(sd) === 'Fire') return `Throw a firebolt for ${sd.value} and +1 Burn. ${typeLine(sd)}`;
  if (sd.label === 'Necromancy') return 'Tap twice: something rises from the grave and joins the party: an Undead Rogue, Knight, Caster or the rare Horse, or one of the fallen. It falls when the one who raised it falls.';
  if (sd.face && sd.face.startsWith('stab_')) return `Stab for ${sd.value}. ${typeLine(sd)}`;
  if (sd.action === 'Silence') return 'Trash: tap any monster. It is silenced and loses its action this turn.';
  if (sd.action === 'Move') return `Tap any unit, yours or theirs, then a square up to ${sd.value} away. Use it to pull an ally out of a row that is about to get hit, or shove an enemy into a poison cloud (it is poisoned if it ends the turn there).`;
  if (sd.action === 'Encore') return 'Tap an ally who already used their die this turn: they use it again.';
  if (sd.action === 'Remedy') return `Tap twice: the whole party gets Regen ${sd.value} (heals ${sd.value} next turn, then ${sd.value - 1}...).`;
  if (sd.action === 'Operate') return 'Surgery, for good. Tap an ally whose die is rolled: that face is cut out of their die (it becomes a Blank). Then tap another ally with a rolled die: their rolled face is replaced by the cut one, for the rest of the run, and they can use it right now.';
  if (sd.action === 'Dodge') return 'Self. Tap twice: Dodge. Untargetable this turn: single attacks can\'t pick this unit, and areas skip it.';
  if (sd.action === 'Boost') return `Tap an ally with an unused attack, shield or heal die: +${sd.value} to it.`;
  if (sd.action === 'Rewrite') return 'Tap an ally with an unused die, then pick any side of their die. Their die becomes that side. Kichiro is also Untargetable this turn.';
  if (sd.action === 'Untargetable') return SIDE_HELP.Untargetable;
  if (sd.action === 'Recruit') return SIDE_HELP.Recruit;
  if (sd.action === 'Damage') return `Hit for ${sd.value}. ${typeLine(sd)}`;
  if (sd.action === 'Rage') return SIDE_HELP.Rage;
  if (sd.action === 'DivineHeal') return `Heal someone for ${sd.value} and give them Regen ${sd.regen || 3}: they heal ${sd.regen || 3}, then ${(sd.regen || 3) - 1}, then ... at the start of the next turns.`;
  if (sd.action === 'Colossus') return `A hammer blow for ${sd.value}. ${typeLine(sd)} Heavy: it must take the enemy with the most HP it can reach.`;
  if (sd.action === 'Retribution') return 'Tap twice: for 2 turns, any attacker takes DOUBLE the damage it deals him. Does NOT work on area (AoE) attacks.';
  if (sd.action === 'Taunt') return 'Tap an enemy in any row: it must attack this unit this turn.';
  if (sd.action === 'Confuse') return 'Tap a monster in any row: its next attack hits itself instead.';
  if (sd.action === 'Empower' && sd.assist) return `Assist: tap ANOTHER ally with an unused attack die: +${sd.value} damage to it.`;
  if (sd.action === 'Aegis') return `Give someone Aegis ${sd.value}: the next ${sd.value > 1 ? sd.value + ' attacks' : 'attack'} on them this turn ${sd.value > 1 ? 'are' : 'is'} blocked completely, however big. Effects like Burn, poison or stun still land.`;
  if (sd.action === 'Empower') return `Tap an ally with an unused attack die: +${sd.value} damage to it.`;
  if (sd.action === 'Damage' && elementOf(sd) && (sd.tags || []).includes('ranged')) return `A ${elementOf(sd)} magic attack: hit a monster for ${sd.value}. Ranged: works from any row and reaches the back row.`;
  if (sd.action === 'Damage' && elementOf(sd) === 'Fire') return `Hit for ${sd.value} and +1 Burn. ${typeLine(sd)}`;
  if (sd.action === 'Shield' && (elementOf(sd) === 'Fire' || elementOf(sd) === 'Water')) return `${elementOf(sd)} Shield: give someone (or yourself) ${sd.value} shield. This turn they are immune to ${elementOf(sd)} attacks, and whoever attacks them gets ${elementOf(sd) === 'Fire' ? '1 Burn' : 'Soaked (-1 on its next attack)'}. A double attack triggers it twice.`;
  if (sd.action === 'Shield' && elementOf(sd)) return `Give someone ${sd.value} shield until your next turn. It also blocks all ${elementOf(sd)} damage.`;
  if (sd.action === 'Shield') return `Give someone ${sd.value} shield until your next turn.`;
  if (sd.action === 'Heal') return `Heal someone for ${sd.value}.`;
  return '';
}
// Cross net for a d6, the standard positions (v112): Top over the Middle, then Ult | Left | Middle | Right, Bottom under the Middle.
// Side n = index n-1 of the sides array, written [Ult, Left, Middle, Right, Top, Bottom] (faces.js FACE_POS).
const NET6 = [[5, 1, 3], [1, 2, 1], [2, 2, 2], [3, 2, 3], [4, 2, 4], [6, 3, 3]]; // [side, row, col]
function netHtml(sides, pick, style, extra = '') {
  const cell = (sd, i, r, c) => `<button class="net-face ${i === pick ? 'is-on' : ''}${sides.length === 6 && i === 0 ? ' is-ultpos' : ''}" data-action="side" data-id="${i}" style="grid-row:${r};grid-column:${c}" aria-label="${sides.length === 6 ? FACE_POS_NAME[FACE_POS[i]] : 'Side ' + (i + 1)}: ${sideName(sd)}">${faceHtml(sd, 'net', '', style)}</button>`;
  if (sides.length === 6) return `<div class="net is-cross">${NET6.map(([n, r, c]) => cell(sides[n - 1], n - 1, r, c)).join('')}${extra}</div>`;
  if (sides.length === 10) { // d10: kites like the net, 1-5 point up, 6-10 point down slotted between them
    const kite = (sd, i) => `<button class="net-face${i >= 5 ? ' is-down' : ''} ${i === pick ? 'is-on' : ''}" data-action="side" data-id="${i}" style="--k:${i % 5}" aria-label="Side ${i + 1}: ${sideName(sd)}">${faceHtml(sd, 'net', '', style)}</button>`;
    return `<div class="net is-kites">${sides.map(kite).join('')}</div>`;
  }
  return `<div class="net is-grid">${sides.map((sd, i) => cell(sd, i, 1 + Math.floor(i / 5), 1 + (i % 5))).join('')}</div>`;
}
// Swipe the card's 3D die to spin it; it keeps spinning a little after you let go.
const CubeSpin = { x: -26, y: -30, vx: 0, vy: 0, touched: false, drag: null, raf: 0 };
function cubeApply() { if (polyDraw()) return; const c = document.querySelector('.hcard .cube'); if (c) { c.style.animation = 'none'; c.style.transform = `rotateX(${CubeSpin.x}deg) rotateY(${CubeSpin.y}deg)`; } }
document.addEventListener('pointerdown', e => {
  const w = e.target.closest('.cube-wrap'); if (!w) return;
  const c = w.querySelector('.cube');
  if (!c) CubeSpin.touched = true; // 3D canvas die: the idle spin already lives in CubeSpin
  if (!CubeSpin.touched) { // pick up from wherever the idle spin is
    const m = new DOMMatrix(getComputedStyle(c).transform);
    CubeSpin.y = Math.atan2(-m.m31, m.m11) * 180 / Math.PI; CubeSpin.x = -26; CubeSpin.touched = true;
  }
  cancelAnimationFrame(CubeSpin.raf);
  CubeSpin.drag = { x: e.clientX, y: e.clientY, t: performance.now() }; CubeSpin.vx = CubeSpin.vy = 0;
  w.setPointerCapture(e.pointerId); e.preventDefault(); cubeApply();
});
document.addEventListener('pointermove', e => {
  const d = CubeSpin.drag; if (!d) return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y, dt = Math.max(1, performance.now() - d.t);
  CubeSpin.y += dx * 0.7; CubeSpin.x -= dy * 0.7;
  CubeSpin.vy = dx * 0.7 / dt * 16; CubeSpin.vx = -dy * 0.7 / dt * 16;
  CubeSpin.drag = { x: e.clientX, y: e.clientY, t: performance.now() }; cubeApply();
});
const cubeRelease = () => {
  if (!CubeSpin.drag) return; CubeSpin.drag = null;
  const coast = () => {
    CubeSpin.vx *= 0.94; CubeSpin.vy *= 0.94; CubeSpin.x += CubeSpin.vx; CubeSpin.y += CubeSpin.vy; cubeApply();
    if (Math.abs(CubeSpin.vx) + Math.abs(CubeSpin.vy) > 0.15) CubeSpin.raf = requestAnimationFrame(coast);
  };
  coast();
};
document.addEventListener('pointerup', cubeRelease); document.addEventListener('pointercancel', cubeRelease);

// d8/d10 heroes: a real 3D die on the card (drawn by the tray's renderer), same swipe-to-spin.
function polyDraw() {
  const c = document.querySelector('.hcard canvas.poly-die');
  if (!c) return false;
  const h = uiMember();
  if (!h) return false;
  Tray.drawDie(c, h.die, liveSides(h).map(sd => sideFace(sd, dieStyleOf(h))), CubeSpin.x, CubeSpin.y);
  return true;
}
let polyIdle = 0;
function polyLoop() {
  cancelAnimationFrame(polyIdle);
  const step = () => { if (!CubeSpin.touched) CubeSpin.y += 0.6, CubeSpin.x = -22; if (polyDraw() && !CubeSpin.touched) polyIdle = requestAnimationFrame(step); };
  step();
}
function cubeHtml(sides, style) {
  if (sides.length !== 6) return `<div class="cube-wrap is-poly" aria-hidden="true"><canvas class="poly-die" width="240" height="240"></canvas></div>`;
  const six = sides.length === 6 ? sides : sides.slice(0, 6);
  const turned = CubeSpin.touched ? ` style="animation:none;transform:rotateX(${CubeSpin.x}deg) rotateY(${CubeSpin.y}deg)"` : '';
  return `<div class="cube-wrap" aria-hidden="true"><div class="cube"${turned}>${six.map((sd, i) => `<div class="cube-f f${[3, 4, 1, 2, 5, 6][i]}">${faceHtml(sd, '', '', style)}</div>`).join('')}</div></div>`;
}
function cardHtml() {
  if (!state.ui || !(state.ui.card || state.ui.def || state.ui.foe)) return '';
  const h = uiMember();
  if (!h) return '';
  const def0 = HEROES[h.hero];
  if (state.ui.pic) { h.portrait = state.ui.pic; h.name = state.ui.name || h.name; } // a face picked from a group page
  const def = def0;
  const pick = state.ui.side;
  const live = liveSides(h);
  const sd = pick != null ? live[Math.min(pick, live.length - 1)] : null;
  const levels = h.pawn
    ? `<span class="lvl-tab is-on">${h.category}</span>`
    : [1, 2, 3].map(l => state.ui.def && def.levels[l] ? `<button class="lvl-tab ${l === h.level ? 'is-on' : ''}" data-action="cardLevel" data-id="${l}">L${l}</button>` : `<span class="lvl-tab ${l === h.level ? 'is-on' : ''} ${def.levels[l] ? '' : 'is-todo'}">L${l}</span>`).join('');
  const letter = def.name.startsWith('Hero ') ? def.name.slice(5) : def.name[0];
  const where = h.row ? ` · ${ROW_NAMES[h.row] || h.row}` : '';
  // The ultimate (signature side) sits in the emblem next to the name; tap it to read it.
  const ultIdx = def.ultIdx != null ? def.ultIdx : !def.ultimate ? -1 : h.pawn ? ((PAWN_ROWS.find(r => r[0] === def.name) || [, , , , , , []])[6]).indexOf(def.ultimate)
    : h.sides.findIndex((x, i) => (HERO_ROWS.find(r => r[0] === def.name && r[1] === h.level) || [, , , , []])[4][i] === def.ultimate);
  const ult = ultIdx >= 0 ? { i: ultIdx, sd: h.sides[ultIdx] } : null;
  const cardName = h.pawn ? h.name : def.fullName || h.name;
  const roleHelp = h.pawn ? '' : String(h.role || '').split('/').map(r => r.trim()).filter(r => ROLES[r]).map(r => `<b>${r}:</b> ${ROLES[r]}`).join(' ');
  const role = h.pawn ? `${h.category} · ${def.pool}` : h.role;
  const next = def.levels[h.level + 1];
  const extra = [
    h.pawn && !def.foe ? 'Pawns can\'t reroll.' : '',
    h.items.length ? 'Holds ' + h.items.map(i => `<b>${ITEMS[i].name}</b> (${ITEMS[i].desc})`).join(', ') + '.' : '',
    modFlags(h).explode ? 'Explodes: the Ult side throws again and adds.' : '',
    h.level < 3 && !h.pawn ? `Level ${h.level + 1}: ${next ? `ready (${next.hp} HP, ${next.die})` : 'not designed yet'}.` : '',
    def.notes[h.level] || '',
  ].filter(Boolean).join(' ');
  const tags = sd ? (sd.tags || []).filter(t => t !== 'ranged').map(t => `${TAGS[t].label}: ${TAGS[t].desc}`).join(' ') : '';
  const caption = sd
    ? `${faceHtml(sd, 'mini', '', def.dieStyle)}<div>${ult && pick === ult.i ? '<b class="ult-tag">Ultimate</b> ' : ''}<b>${sideName(sd)}</b> ${kwChips(sd.foe ? foeKw(sd) : heroKw(sd))} ${sideHelp(sd)} ${tags}</div>`
    : `<div>${roleHelp ? roleHelp + '<br>' : ''}Tap a face to see what it does, or the picture to look closer.${extra ? ` <span class="muted">${extra}</span>` : ''}</div>`;
  const cardArt = h.card || def.card;
  const bg = cardArt
    ? `<div class="hc-bg" data-action="artOnly" style="background-image:url('${art(cardArt)}')"></div>`
    : `<div class="hc-bg is-plain" data-action="artOnly" style="--pc:${def.color}">${portraitHtml(h, true)}</div>`;
  return `<div class="overlay hc-overlay" data-action="closeCard"><div class="hc-stack" data-stop>
    <div class="hcard${state.ui.artOnly ? ' is-art-only' : ''}" style="--pc:${def.color}">
      ${bg}
      <button class="hc-close" data-action="closeCard" aria-label="Close">✕</button>
      <div class="hc-ui">
        <div class="hc-title">
          <div class="hc-hex${ult ? ' has-ult' : ''}" ${ult ? `data-action="side" data-id="${ult.i}" title="Ultimate: ${sideName(ult.sd)}"` : ''}>${ult ? faceHtml(ult.sd, 'ult', '', def.dieStyle) : `<span>${letter}</span>`}</div>
          <div class="hc-ribbon"><h2 style="font-size:${Math.min(9.5, 70 / Math.max(1, cardName.length) * 1.4).toFixed(2)}cqw">${cardName}</h2></div>
        </div>
        <div class="hc-meta">${role}${where} <span class="sep">·</span> ${icon('heart', 'tiny')} ${h.hp}/${h.maxHp} HP</div>
        <div class="hc-levels">${levels}</div>
        <div class="hc-rule"><i></i></div>
        <div class="hc-dice">
          <div class="hc-left"><div class="hc-count">${icon('die', 'tiny')} Dice</div>${cubeHtml(live, def.dieStyle)}</div>
          ${netHtml(live, pick, def.dieStyle, gearSlotsHtml(h))}
        </div>
      </div>
    </div>
    ${(typeof cardPassives172 === 'function' ? cardPassives172(h, def) : h.hero && !h.pawn ? passivesOf(h.hero, h.level) : def.passive ? [def.passive] : []).map(p => `<div class="hc-passive"><b>${p.lv > 1 ? `<span class="hc-lv">L${p.lv}</span>` : ''}Passive · ${p.name}</b> ${p.text}${state.ui.card && p.id === 'undeadBoost' ? ` <i>Now: +${Math.min(14, undeadOnField())}</i>` : ''}</div>`).join('')}
    <div class="hc-caption">${caption}</div>
    ${gearStripHtml(h)}
  </div></div>`;
}
// v131 (user): a party member's card has their 2 item slots in the net's free corners (slot 1 top right, slot 2 bottom
// right). Outside fights, drag gear in and out and the die above changes on the spot. Slot 1 applies before slot 2.
const gearEditable = h => !!h && !h.foe && state.ui && state.ui.card && !(typeof AS !== 'undefined' && AS) && (state.team || state.screen !== 'battle') && state.heroes.includes(h) && !h.dead;
function gearSlotsHtml(h) {
  if (!gearEditable(h)) return '';
  return Array.from({ length: ITEM_SLOTS }, (_, i) => i).map(i => { const key = h.items[i], [r, col] = SLOT_CELLS[i];
    return `<div class="hc-slot" data-cell="slot:${h.id}:${i}" style="grid-row:${r};grid-column:${col}"><small>${i + 1}</small>${key ? teamItemGem(key, `${h.id}:${i}`, false) : ''}</div>`; }).join('');
}
function gearStripHtml(h) {
  if (!gearEditable(h)) return '';
  const spare = (state.stash || []).map((k, i) => teamItemGem(k, `stash:${i}`, false)).join('');
  const names = h.items.map((k, i) => k ? `<span><b>${i + 1}</b> ${ITEMS[k].name}: ${ITEMS[k].desc}</span>` : '').join('');
  return `<div class="hc-gear" data-cell="stash"><div class="rv-label">Spare gear <small>drag into a slot, drag out to take off</small></div>
    <div class="hc-gear-row">${spare || '<i class="muted">Nothing spare.</i>'}</div>${names ? `<div class="hc-gear-on">${names}</div>` : ''}</div>`;
}

// The party stands on a 3x3 grid: Frontline, Midline, Backline, 3 cells each. Every cell is always shown,
// so you can see where a unit could move. Portrait size follows the party's width (cqw).
// v134 Arena: no grid. Each side is a column of big slabs facing the other, with a VS between them.
// v135: the slide-in plays once per fight. A re-render (every tap) used to restart it, so the fighters left and came back;
// now later renders carry on from where the animation is (negative delay) and stop animating once it's done.
let vsIn = { of: null, t0: 0 };
// v137 (user): the fighters keep their places all fight. Whoever falls stays as a grey "K.O." panel (it fades over,
// nothing grows or jumps). The enemies stand hidden (black, "?") until the announcer calls their names.
function arenaSideHtml(foe) {
  if (state.arena && vsIn.of !== state.arena) { vsIn = { of: state.arena, t0: performance.now(), roster: null, said: {}, shown: false }; arenaIntro(); }
  if (!vsIn.roster) vsIn.roster = { us: state.heroes.filter(h => !h.charmed).map(h => ({ id: h.id, name: h.nick || h.name, pic: arenaPicOf(h, false), portrait: h.portrait, color: (HEROES[h.hero] || {}).color })),
    them: state.monsters.map(m => ({ id: m.id, name: m.name, pic: arenaPicOf(m, true), portrait: m.portrait || MONSTER_ART[m.name.toLowerCase()] || null })) };
  const list = vsIn.roster[foe ? 'them' : 'us'];
  const live = id => foe ? state.monsters.find(m => m.id === id && m.hp > 0) : state.heroes.find(h => h.id === id && !h.dead && !h.charmed);
  const gone = (performance.now() - vsIn.t0) / 1000;
  const anim = i => { const d = i * .12 - gone; return d < -.75 ? ' is-still' : `" style="--i:${i};animation-delay:${d.toFixed(3)}s`; };
  const hide = foe && !vsIn.shown ? ' is-hidden' : '';
  return `<div class="vs-side ${foe ? 'is-them' : 'is-us'}${hide}" data-n="${list.length}">${list.map((r, i) => { const u = live(r.id);
    return `<div class="vs-slot${anim(i)}${u ? '' : ' is-ko'}">${u ? arenaCard(foe ? monsterHtml(u) : heroHtml(u), u, foe) : arenaKoHtml(r, foe)}${foe ? '<b class="vs-q">?</b>' : ''}</div>`; }).join('')}</div>`;
}
function arenaKoHtml(r, foe) {
  const pic = r.pic || r.portrait;
  return `<div class="${foe ? 'monster' : 'slot hero'} vs-ko"><div class="${foe ? 'tk-name' : 'h-name'}">${r.name}</div><div class="pf-wrap is-bare"><div class="portrait is-card${r.pic ? '' : ' is-pixel'}">${pic ? `<img src="${art(pic)}" alt="">` : ''}</div></div><b class="ko-stamp">K.O.</b></div>`;
}
// The announcer (user, v137): quick lines that pop in and out for flavour. Who fights whom (the enemies are unmasked as
// he names them), "X is down!", "It's a real 1v1 now!", "X WINS!!".
const ANNC = { name: 'Announcer East', pic: 'art/arena/announcer.jpg' };
function annc(text, ms = 1700) {
  if (INSTANT) return;
  let el = document.getElementById('annc');
  if (!el) { el = document.createElement('div'); el.id = 'annc'; el.innerHTML = `<img src="${art(ANNC.pic)}" alt=""><p><b>${ANNC.name}</b><span></span></p>`; document.body.appendChild(el); }
  clearTimeout(el._t);
  el.querySelector('span').textContent = text;
  el.classList.remove('is-on'); void el.offsetWidth; el.classList.add('is-on');
  Sfx.typeBlip && Sfx.typeBlip();
  el._t = setTimeout(() => el.classList.remove('is-on'), ms);
}
const nameList = a => a.length < 2 ? (a[0] || '') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
function arenaIntro() {
  const v = vsIn, us = state.heroes.filter(h => !h.charmed).map(h => h.nick || h.name), them = state.monsters.map(m => m.name);
  if (INSTANT) { v.shown = true; return; }
  state.arenaIntro = true;
  setTimeout(() => annc(`Ladies and gents! In this corner: ${nameList(us)}!`, 1900), 700);
  setTimeout(() => { annc(`And their opponents... ${nameList(them).toUpperCase()}!`, 2000); if (vsIn !== v) return; v.shown = true; Sfx.reveal && Sfx.reveal(true); render(); }, 2700);
  setTimeout(() => { if (vsIn !== v) return; state.arenaIntro = false; render(); }, 3500);
}
// Called every render in the Arena: who fell since the last look, and the result.
function arenaWatch() {
  const v = vsIn; if (!v.roster || !arenaVs()) return;
  const downUs = v.roster.us.filter(r => !state.heroes.find(h => h.id === r.id && !h.dead)), downThem = v.roster.them.filter(r => !state.monsters.find(m => m.id === r.id && m.hp > 0));
  const fresh = [...downUs, ...downThem].filter(r => !v.said[r.id]);
  if (!fresh.length && !['won', 'lost'].includes(state.phase)) return;
  fresh.forEach(r => v.said[r.id] = true);
  const leftUs = v.roster.us.length - downUs.length, leftThem = v.roster.them.length - downThem.length;
  let line = fresh.length ? `${nameList(fresh.map(r => r.name))} ${fresh.length > 1 ? 'are' : 'is'} down!` : '';
  if (fresh.length && leftUs === 1 && leftThem === 1 && v.roster.us.length + v.roster.them.length > 2 && !v.said.oneVone) { v.said.oneVone = true; setTimeout(() => annc("It's a real 1v1 now!", 1600), 1500); }
  if ((state.phase === 'won' || state.phase === 'lost' || !leftUs || !leftThem) && !v.said.end) {
    v.said.end = true;
    const winners = leftUs ? v.roster.us.filter(r => !downUs.includes(r)) : v.roster.them.filter(r => !downThem.includes(r));
    setTimeout(() => annc(`${nameList(winners.map(r => r.name)).toUpperCase()} ${winners.length > 1 ? 'WIN' : 'WINS'}!!`, 2200), line ? 1300 : 200);
  }
  if (line) annc(line, 1400);
}
// v135 (user: "enjoy the portraits more, like a fighter game"): in the Arena the slab shows the full-body card art in a
// tall panel (face kept in frame), not the little square portrait. Monsters without a card keep their pixel portrait.
function arenaPicOf(u, foe) {
  if (!foe) return u.card || (HEROES[u.hero] || {}).card || null;
  const def = MONSTERS.find(x => x.name === u.kind || x.name === u.name);
  if (def && def.fromHero) { const d = HEROES[def.fromHero]; return (d.cards && d.cards[1]) || d.card || null; }
  return foeCardArt(u);
}
// v140 (user): passives read big in the Arena, a plaque on the fighter's art (1v1 and 2v2 alike).
function arenaPassiveHtml(u, foe) {
  const p = foe && passiveOf(u);
  if (p === 'orcHeal') return `<div class="vs-passive is-regen" title="Orc blood: Regen 1 that never runs out"><img src="${art('std|orc|regenerate||1||s')}" alt=""><span><b>Regen 1 ∞</b><small>Orc blood · passive</small></span></div>`;
  if (p === 'noCurse') return `<div class="vs-passive is-vamp" title="Vampire: immune to Curse"><i>⊘</i><span><b>Curse immune</b><small>Vampire · passive</small></span></div>`;
  return '';
}
function arenaCard(html, u, foe) {
  html = html.replace(/(<div class="pf-wrap[^>]*>)/, `$1${arenaPassiveHtml(u, foe)}`);
  let pic = arenaPicOf(u, foe);
  if (!pic) return foe ? html.replace('class="portrait ', 'class="portrait is-pixel ') : html.replace('class="portrait ', 'class="portrait is-card ').replace(/<img src="([^"]*)" alt="">/, '<img src="$1" alt="" style="object-position:50% 20%">');
  pic = artSwap(pic); const m = pic.match(/^art\/heroes\/([^/]+)\/art\./), f = FACE_FOCUS[pic] || (m && FACE_FOCUS[m[1]]) || [.5, .25];
  const y = Math.max(0, Math.min(1, (f[1] - .2) / .4)); // the panel shows ~60% of the card: the face sits a fifth of the way down
  return html.replace(/<div class="portrait ([^"]*)"([^>]*)><img src="[^"]*" alt="">/, `<div class="portrait is-card $1"$2><img src="${art(pic)}" alt="" style="object-position:${Math.round(f[0] * 100)}% ${Math.round(y * 100)}%">`);
}
function partyHtml() {
  if (arenaVs()) return arenaSideHtml(false);
  const c = rowCounts();
  const moving = moveTargetsOn();
  const row = (name, ri) => {
    const cells = Array.from({ length: ROW_SIZE }, (_, p) => {
      const h = memberAt(name, p) || state.heroes.find(x => x.dead && x.row === name && x.pos === p && phasing(x));
      if (h && placingOn() && h.id === state.placing) return `<button class="slot empty cell is-move-target is-place-target" data-action="placeHere" data-id="${name}:${p}" data-cell="${name}:${p}" aria-label="Place here"></button>`;
      if (h && h.charmed && !h.dead) return `<div class="slot empty cell is-charm-gone" title="${h.name} is on their side this turn"><span>♥</span><b>${h.nick || h.name}</b></div>`;
      if (h) return heroHtml(h);
      if (placingOn()) return `<button class="slot empty cell is-move-target is-place-target" data-action="placeHere" data-id="${name}:${p}" data-cell="${name}:${p}" aria-label="Place here"></button>`;
      return moving && inMoveRange(name, p) ? `<button class="slot empty cell is-move-target" data-action="moveHere" data-id="${name}:${p}" aria-label="Move here"></button>` : `<div class="slot empty cell" data-cell="${name}:${p}"></div>`;
    }).map((html, p) => { const g = pzoneAt(name, p); return g ? html.replace('class="slot', `data-pgas="${g}" class="slot has-pgas`) : html; }).join('');
    return `
    <div class="row-wrap">
      <div class="row-label">${ROW_NAMES[name]} <span class="muted">${c[name]}</span></div>
      <div class="row" data-cell="${name}:any" data-g="${ri}" style="grid-template-columns: repeat(${ROW_SIZE}, minmax(0, 1fr)); --pf:min(var(--pfmax), 20cqw)">${cells}</div>
    </div>`;
  };
  return ROWS.map(row).join('');
}

// Before the roll the heroes already stand in the tray, waiting, with the big Roll button.
// (Pawns stay on the board: they're the small fry.) Tap a hero to open their card.
function lineupHtml() {
  if (placingOn()) { const h = hero(state.placing); // the newcomer's seat: the next step, so it sits on top, in the tray
    return `<div class="place-seat" data-drag="seat" title="Drag ${escA(h.name)} to a square or the trash"><i>New</i><div class="pf-wrap">${portraitHtml(h)}${h.undead ? undeadMark(h) : ''}</div><div class="ps-text"><b>${h.nick || h.name}</b><span>Drag me to a glowing square, or into the trash</span></div></div>`; }
  if (state.phase !== 'intent' || state.rolling || state.using || state.ui) return '';
  const stars = livingHeroes().filter(h => !h.pawn && !h.charmed);
  const cards = stars.map((h, i) => {
    const def = HEROES[h.hero];
    const pic = h.card || def.card || h.portrait;
    return `<button class="lineup-card${pic !== h.portrait ? ' has-card' : ''}" style="--pc:${def.color};--i:${i}" data-action="card" data-id="${h.id}" aria-label="${h.name}'s card">
      ${pic ? `<img src="${art(pic)}" alt=""${faceFocus(pic)}>` : `<span class="lineup-letter">${def.name.startsWith('Hero ') ? def.name.slice(5) : def.name[0]}</span>`}<b>${h.name}</b></button>`;
  }).join('');
  const hasPawns = livingHeroes().some(h => h.pawn);
  const label = !stars.length || !hasPawns ? 'ROLL' : state.pawnsRolled ? 'ROLL HEROES' : 'ROLL PAWNS';
  return `<button class="roll-big" data-action="roll">${icon('die')}${label}</button>`;
}

function itemsBtn(disabled) {
  const n = Object.values(state.bag).reduce((a, b) => a + b, 0);
  return `<button class="btn cb-items" data-action="bag" ${disabled ? 'disabled' : ''} aria-label="Items">${icon('bag')}<span class="cb-t">Items</span> <span class="pill">${n}</span></button>`;
}

const settingsBtn = () => `<button class="btn cb-settings" data-action="title" aria-label="Settings">${icon('gear')}<span class="cb-t">Settings</span></button>`;
const autoBtn = () => state.screen === 'battle' && !['won', 'lost', 'victory'].includes(state.phase)
  ? `<button class="btn cb-auto ${state.auto ? 'is-on' : ''}" data-action="auto" aria-pressed="${!!state.auto}" title="Let the AI play this fight">${state.auto ? '■ Auto' : '▶ Auto'}</button>` : '';
// Dev skull (user, v111, "just for me, so I can explore"): every enemy dies at once and the fight is won.
const devKillOk = () => state.screen === 'battle' && ['intent', 'rolling', 'assign'].includes(state.phase) && !state.anim && !state.rolling && livingMonsters().length > 0;
function devKill() {
  if (!devKillOk()) return;
  for (const m of state.monsters) { m.hp = 0; m.dead = true; }
  state.awayFoes = []; Tray.clear && Tray.clear();
  log('Dev skull: every enemy drops dead.');
  Sfx.hit && Sfx.hit();
  afterUse();
}
// v139 (user): a dev peek at the balance, next to the skull. Team HP per side, and the best possible turn 1:
// everyone's top damage face on one target, top heal on one unit, top shield on one unit.
function devBalance() {
  const best = (sides, ok, extra = 0) => { const v = (sides || []).filter(ok).map(sd => (sd.value || 0)); return v.length ? Math.max(...v) + extra : 0; };
  const heroSide = { dmg: sd => heroAttack(sd), heal: sd => ['Heal', 'DivineHeal', 'Regen'].includes(sd.action), shield: sd => sd.action === 'Shield' };
  const foeSide = { dmg: sd => isFoeAttack(sd), heal: sd => ['Heal', 'Mend', 'Regrow', 'Regenerate'].includes(sd.action), shield: sd => sd.action === 'Shield' };
  const side = (units, k, foe) => {
    const f = foe ? foeSide : heroSide, row = { hp: 0, dmg: 0, heal: 0, shield: 0 };
    for (const u of units) { row.hp += u.hp; row.dmg += best(u.sides, f.dmg, u.strength || 0); row.heal += best(u.sides, f.heal); row.shield += best(u.sides, f.shield); }
    return row;
  };
  const us = side(livingHeroes().filter(h => !h.charmed), 'us', false), them = side(livingMonsters(), 'them', true);
  const line = (lab, k) => `<tr><th>${lab}</th><td>${us[k]}</td><td>${them[k]}</td></tr>`;
  const el = document.createElement('div'); el.className = 'dev-bal';
  el.innerHTML = `<div class="dev-bal-in"><h3>Perfect turn 1 <small>dev</small></h3><table><tr><th></th><th>Us</th><th>Them</th></tr>
    ${line('Team HP', 'hp')}${line('Max damage on 1', 'dmg')}${line('Max heal on 1', 'heal')}${line('Max shield on 1', 'shield')}</table>
    <p>Every unit's best face, all on one target. Area hits count once.</p><button class="btn primary">Close</button></div>`;
  el.addEventListener('click', e => { if (e.target === el || e.target.closest('button')) el.remove(); });
  document.body.appendChild(el); Sfx.select && Sfx.select();
}
const devBalBtn = () => devKillOk() ? `<button class="btn dev-kill dev-bal-btn" data-action="devBalance" title="Dev: balance peek" aria-label="Balance peek">BAL</button>` : '';
function controlsHtml() {
  if (placingOn() && state.screen === 'battle') return placeControlsHtml();
  if (fieldBarOn()) return fieldBarHtml();
  const out = controlsFor().replace('<div class="btns">', '<div class="btns">' + autoBtn());
  const skull = devKillOk() ? `<button class="btn dev-kill" data-action="devKill" title="Dev: kill every enemy" aria-label="Kill every enemy">${icon('skull')}</button>` : ''; // the user's explore button (v111)
  return out.includes('<div class="btns">') ? out.replace(/<\/div>\s*$/, skull + devBalBtn() + settingsBtn() + '</div>') : out + `<div class="btns">${state.screen === 'map' ? itemsBtn() : ''}${skull}${devBalBtn()}${settingsBtn()}</div>`;
}
function controlsFor() {
  if (state.phase === 'formation') {
    const problem = formationProblem();
    const c = rowCounts();
    return `
      <p class="hint ${problem ? 'warn' : ''}">${problem || `Drag anyone to a cell, or tap to send them a row back. Melee only hits from the frontline. Formation ${c.front}-${c.mid}-${c.back}.`}</p>
      <div class="btns"><button class="btn primary cb-fight" data-action="fight" ${problem ? 'disabled' : ''} aria-label="Fight">${icon('swords')}<span class="cb-t">Fight</span></button>${itemsBtn()}</div>`;
  }
  if (state.phase === 'intent' && !state.rolling) {
    return `
      <p class="hint ${state.warn ? 'warn' : ''}">${state.warn || (state.pawnsRolled ? 'Pawns are set. Now roll your heroes.' : 'Hit Roll in the tray. To move someone, skip their die later.')}</p>
      <div class="btns">${itemsBtn()}</div>`;
  }
  if (state.using) {
    return `
      <p class="hint">Tap a hero to use the ${CONSUMABLES[state.using].name}.</p>
      <div class="btns"><button class="btn" data-action="cancel">Cancel</button></div>`;
  }
  if (state.rolling) {
    return `
      <p class="hint">${state.phase === 'intent' ? 'Monsters are rolling…' : 'Rolling…'}</p>
      <div class="btns">${itemsBtn(true)}<button class="btn" disabled>${icon('die')}Reroll</button><button class="btn primary" disabled>${icon('swords')}Use dice</button></div>`;
  }
  if (state.phase === 'rolling') {
    return `
      <p class="hint">Tap a die or a hero to keep it. Reroll the rest, or Done Rolling.</p>
      <div class="btns">
        ${itemsBtn()}
      </div>`;
  }
  if (state.phase === 'enemy') {
    return `
      <p class="hint warn">Monsters attack!</p>
      <div class="btns">${itemsBtn(true)}<button class="btn" disabled>${icon('boot')}Move</button><button class="btn" disabled>↶ Undo</button><button class="btn primary" disabled>${icon('swords')}End turn</button></div>`;
  }
  if (state.phase === 'assign') {
    const h = hero(state.selected);
    const left = livingHeroes().filter(usable).length;
    let hint = 'Tap a hero\'s die to use it.';
    if (h) {
      const verb = {
        Damage: colAttack(h) ? `Pick a column: ${h.roll.value * (h.rage ? 3 : 1)} damage to every monster in it.` : `${kwChips(heroKw(h.roll))} Tap a monster to hit it for ${h.roll.value}${isRanged(h.roll) ? ': anyone.' : ': only the first in a column.'}`,
        Stun: `${kwChips(heroKw(h.roll))} Tap the first monster in a column: ${h.roll.value} damage and it loses its turn.`,
        Poison: `Tap a monster: its square gets a ${h.roll.value} poison cloud. If it ends the turn there, it's poisoned for ${h.roll.value} a turn.`,
        ThickSkin: `Tap ${h.name} again: shield ${h.roll.value} on himself, and cleanse.`,
        Dodge: `Tap ${h.name} again to dodge this turn.`,
        Shield: `Tap someone to shield them for ${h.roll.value}.`,
        Heal: `Tap someone to heal them for ${h.roll.value}.`,
        Untargetable: `Tap ${h.name} again: monsters can't attack ${h.name} this turn.`,
        Recruit: `Tap ${h.name} again to recruit from ${h.roll.pool}.`,
        Rage: `Tap ${h.name} again to Rage: his next die is used twice (x2).`,
        Aegis: `Tap someone: Aegis ${h.roll.value}, their next attack taken this turn is blocked completely.`,
        Empower: `Tap ${h.roll.assist ? 'another' : 'an'} ally with an attack die to give it +${h.roll.value}.`,
        Confuse: 'Tap a monster: its next attack hits itself.',
        DivineHeal: `Tap someone: heal ${h.roll.value} and Regen ${h.roll.regen || 3}.`,
        Colossus: `${kwChips(heroKw(h.roll))} Tap the monster with the most HP among the first in each column: ${h.roll.value} damage.`,
        Retribution: `Tap ${h.name} again: for 2 turns attackers take double back (not from area attacks).`,
        Taunt: `Tap a monster: it must attack ${h.name}.`,
        Blank: 'Blank die: nothing to use, but they can Move.',
      };
      hint = `<b class="hint-who">${h.name}</b> ${usable(h) ? verb[h.roll.action] || '' : outOfReach(h) ? (isRanged(h.roll) ? `${kwChips(['R'])} needs an ally standing in front of them to shoot. Move someone in front, or Move ${h.name}.` : `${kwChips(['M'])} can't swing with an ally standing in front of them. Step out of the column, or Move ${h.name}.`) : verb.Blank}${usable(h) ? ' <span class="muted">Or Move instead.</span>' : ''}`;
    }
    if (h && h.roll && h.roll.action === 'Operate' && !h.used) hint = state.operate && state.operate.by === h.id
      ? `<b class="hint-who">Operate</b> Cutting <b>${sideName(hero(state.operate.from).roll)}</b> out of ${hero(state.operate.from).name}'s die. Now tap the ally whose rolled face it replaces, for good. <span class="muted">Tap ${hero(state.operate.from).name} again to undo.</span>`
      : `<b class="hint-who">Operate</b> Tap an ally whose die is rolled: that face gets cut out of their die. <span class="muted">Then you pick who gets it.</span>`;
    if (state.moving) hint = `<b class="hint-who">${hero(state.moving).name}</b> Tap a cell or a unit to move there (swap). This uses their die.`;
    if (state.warn && !state.moving) hint = `<span class="warn">${state.warn}</span>`;
    if (!h) hint = left ? 'Pick anyone with a die to use it, in any order.' : '<b class="hint-who">Nothing left to use.</b> Every die is spent or can\'t be used where it stands. End the turn.';
    return `
      <p class="hint">${hint}${h ? '' : ` <span class="muted">${left} left.</span>`}</p>
      <div class="btns">
        ${itemsBtn()}
        <button class="btn ${state.moving ? 'is-on' : ''}" data-action="move" ${h && canMoveNow(h) ? '' : 'disabled'}>${icon('boot')}Move</button>
        <button class="btn" data-action="undo" ${h || state.undo.length ? '' : 'disabled'}>↶ Undo</button>
        <button class="btn primary ${left ? '' : 'is-pulse'}" data-action="end">${icon('swords')}End turn</button>
      </div>`;
  }
  return '';
}

function bagHtml() {
  if (state.ui !== 'bag') return '';
  const consumables = Object.entries(CONSUMABLES).map(([id, c]) => {
    const n = state.bag[id] || 0;
    if (!n) return '';
    return `<li class="bag-item rar" style="--rar:${RARITY[c.rarity].color}">
      <div class="bag-icon">${icon(c.icon)}</div>
      <div class="bag-text"><b>${c.name}</b> <span class="muted">×${n}</span><br><span class="muted">${c.desc}</span></div>
      <button class="btn small primary" data-action="useItem" data-id="${id}" ${n && itemUsable(id) ? '' : 'disabled'}>Use</button>
    </li>`;
  }).join('');
  const equipped = state.heroes.filter(h => h.items.length).map(h => h.items.map(i => `
    <li class="bag-item rar" style="--rar:${RARITY[ITEMS[i].rarity].color}">
      <div class="bag-icon equip">${icon(ITEMS[i].icon)}</div>
      <div class="bag-text"><b>${ITEMS[i].name}</b> <span class="muted">on ${h.name}${h.dead ? ' (dead)' : ''}</span><br><span class="muted">${ITEMS[i].desc}</span></div>
    </li>`).join('')).join('');
  return `<div class="overlay" data-action="closeBag"><div class="panel sheet" data-stop>
    <h2>Items</h2>
    <div class="bag-label">Bag</div>
    <ul class="bag">${consumables || '<li class="muted">Empty.</li>'}</ul>
    ${equipped ? `<div class="bag-label">Equipped</div><ul class="bag">${equipped}</ul>` : ''}
    <button class="btn" data-action="closeBag">Close</button>
  </div></div>`;
}

// One item as a card with a rarity border (reward, shop, event picks).
function itemCard(key, action, id, disabled = false, foot = '') {
  const c = CONSUMABLES[key] || ITEMS[key];
  return `<button class="reward rar" style="--rar:${RARITY[c.rarity].color}" data-action="${action}" data-id="${id}" ${disabled ? 'disabled' : ''}>
    ${icon(c.icon, 'big')}
    <b>${c.name}</b>
    <i class="rar-tag">${c.rarity}</i>
    <span>${c.desc}</span>
    ${foot ? `<em class="price">${foot}</em>` : ''}
  </button>`;
}
// The standard event card: image window, who, title, text, choices.
const EVENT_PICS = { euler: 'art/cards/euler_smile.jpg', crossroads: 'art/jacha/alley.jpg', evening: 'art/places/tvhouse.jpg' }; // speakers who have a portrait elsewhere
function eventPic(id) {
  const file = EVENT_PICS[id] || `art/events/${id}.png`;
  return typeof ART_DATA !== 'undefined' && ART_DATA[file] ? `<img src="${art(file)}" alt="">` : `<img class="px" src="${NPC_ART[id] || SPRITES.question}" alt="">`;
}
function eventHtml() {
  const ev = eventDef(), st = state.event.stage;
  let body;
  if (st === 'pick') body = `<p class="muted">Pick one:</p><div class="rewards">${state.event.items.map(k => itemCard(k, 'eventPick', k)).join('')}</div>`;
  else if (st === 'sell') body = `<p class="muted">Who goes? (+50 gold)</p><div class="sell-list">${livingHeroes().map(h => `<button class="sell-pick" data-action="sell" data-id="${h.id}">${portraitHtml(h)}<b>${h.name}</b></button>`).join('')}</div>
      <button class="btn" data-action="eventChoice" data-id="1">Never mind</button>`;
  else body = `<p class="event-text">${ev.text}</p>
      <div class="event-choices">${ev.choices.map((c, i) => `<button class="btn ${i ? '' : 'primary'}" data-action="eventChoice" data-id="${i}">${c}</button>`).join('')}</div>`;
  return `<div class="overlay"><div class="panel ornate event-card">
    <div class="event-pic">${eventPic(ev.id)}</div>
    <div class="event-who">${ev.who}</div>
    <h2>${ev.title}</h2>
    ${body}
  </div></div>`;
}

// Victory (v129, user: "retro, consistent with the reroll buttons"): one screen for the whole win. Banner, gold, the team
// (alive with hearts, the fallen of this run greyed with a skull), the pick of 3 items, then Cemetery / Team Setup / Continue.
// Phase 'won' shows the team and Continue; Continue lands the reward (phase 'reward') in the same frame, without replaying the intro.
const VIC_TITLES = { mid: 'Mid boss defeated', boss: 'Final boss defeated', zaza: 'Team Zaza beaten', bounty: 'Bounty collected', arena: 'Arena champions', luke: 'Luke Simitar beaten', typhon: 'The Typhoon is yours', ambush: 'Ambush survived', snoopo: 'Escort done' };
function victoryHtml() {
  const rewarding = state.phase === 'reward', gift = state.rewardFrom === 'gift';
  const title = gift ? 'A super rare item' : rewarding && state.vicTitle ? state.vicTitle : state.surrendered ? 'They surrender!' : VIC_TITLES[state.fightKind] || 'Victory';
  if (!rewarding) state.vicTitle = title;
  const alive = state.heroes.filter(h => !h.dead && !h.escort);
  const fallen = [...state.heroes.filter(h => h.dead && !h.escort), ...(state.fallen || []).filter(h => h.diedFight === state.fight)]; // this fight only (user, v131); the rest live in the Cemetery
  const unit = (h, i, dead) => `<div class="rv-unit${dead ? ' is-dead' : ''}" style="--i:${i}">${portraitHtml(h)}${dead ? '<i class="rv-skull">' + icon('skull') + '</i>' : ''}<b>${h.nick || h.name}</b>${dead ? '<small>fallen</small>' : `<small class="rv-hp">${h.hp}/${h.maxHp}</small>`}</div>`;
  const team = alive.map((h, i) => unit(h, i, false)).join('');
  const dead = fallen.map((h, i) => unit(h, alive.length + i, true)).join('');
  const taken = state.rewardTaken;
  const items = rewarding ? `<div class="rv-box rv-items${taken ? '' : ' is-spawn'}"><div class="rv-label rv-pick-l">${taken ? 'Taken' : gift ? 'Euler offers' : 'Pick one'}</div>
      <div class="rewards">${state.reward.map(k => itemCard(k, 'reward', k, !!taken && k !== taken).replace('class="reward rar"', `class="reward rar${k === taken ? ' is-taken' : ''}"`)).join('')}</div></div>` : '';
  const graves = (state.fallen || []).length;
  const btns = state.testMode ? `<button class="btn primary" data-action="next">Back to test setup</button>`
    : `<button class="btn" data-action="rewardGraves">${icon('skull')}<span class="sh-l">Cemetery<small>${graves}</small></span></button>
       <button class="btn" data-action="rewardTeam" ${rewarding && taken || !rewarding ? '' : 'disabled'}>${icon('swords')}<span class="sh-l">Team Setup</span></button>
       ${!rewarding && state.vicPick ? '' : `<button class="btn primary" data-action="${rewarding ? 'rewardDone' : 'next'}" ${rewarding && !taken ? 'disabled' : ''}>${icon('die')}<span class="sh-l">Continue</span></button>`}`;
  return `<div class="overlay vic-ov rv-ov${rewarding ? ' is-settled' : ''}"><div class="rv"${!rewarding && state.vicDone && !state.testMode ? ' data-action="next"' : ''}>
    <h2 class="rv-title"><small>${gift ? 'Euler Hub' : 'Stage clear'}</small>${title}</h2>
    ${!gift && state.wonGold ? `<div class="vic-gold rv-gold">${icon('coin')}<b>+${state.wonGold}</b> gold</div>` : ''}
    ${gift ? '' : `<div class="rv-box"><div class="rv-label">Team</div><div class="rv-team">${team}</div>${dead ? `<div class="rv-label rv-fallen-l">Fallen</div><div class="rv-team is-fallen">${dead}</div>` : ''}</div>`}
    ${gift || state.testMode ? '' : vicRouteHtml(rewarding)}
    ${items}
    <p class="rv-note">${state.testMode ? 'Test fight won.' : rewarding ? (taken ? 'Equip it in Team Setup, then Continue.' : 'Wounds stay. Choose well.') : state.vicDone ? 'Tap anywhere to continue.' : 'Wounds stay until you rest.'}</p>
    <div class="rv-bar">${btns}</div>
    ${state.snoopoWin && typeof snoopoPopHtml === 'function' ? snoopoPopHtml() : ''}
  </div></div>`;
}
// v131 (user): the route banner lives in the victory screen and scrolls forward to show the progress.
function vicProgress(next) {
  const n = (state.route || []).length; if (n < 2) return 0;
  return Math.min((state.step || 0) + (next ? 1 : 0), n - 1) / (n - 1);
}
function vicRouteHtml(settled) {
  const route = state.route || []; if (!route.length) return '';
  const nx = Math.min((state.step || 0) + 1, route.length - 1);
  const pips = route.map((t, i) => `<i class="pip ${t === 'Boss' ? 'is-boss' : t === 'Mid boss' ? 'is-mid' : ''} ${i <= state.step ? 'is-done' : ''} ${i === nx ? 'is-next' : ''}"></i>`).join('');
  const src = PANOS[state.act], lead = livingHeroes().find(h => !h.pawn) || livingHeroes()[0];
  return `<div class="rv-route${settled ? ' is-there' : ''}"><div class="rv-route-img" style="${src ? `background-image:url(${art(src)});` : ''}--p:${vicProgress(settled)}"></div>
    ${lead ? `<div class="rv-walker">${portraitHtml(lead)}</div>` : ''}<div class="rv-route-bar"><div class="pips">${pips}</div><span>${route[nx] === 'Boss' ? 'Next: the boss' : `Next: ${route[nx]}`}</span></div></div>`;
}
let vicTimer = 0;
function vicSequence() {
  // v139 (user): the gold counts up and the route scrolls at the same time, then the rewards open by themselves.
  // v140 (user): every animation plays; with no items to show it waits for a tap anywhere.
  clearTimeout(vicTimer);
  const coins = state.wonGold ? 900 + Math.min(16, 3 + state.wonGold) * 90 + 1000 : 0, walk = 900 + 1900;
  vicTimer = setTimeout(() => {
    if (state.phase !== 'won') return;
    const r = document.querySelector('.rv-route'), img = r && r.querySelector('.rv-route-img');
    if (img) { img.style.setProperty('--p', vicProgress(true)); r.classList.add('is-walking'); Sfx.whoosh ? Sfx.whoosh() : Sfx.select && Sfx.select(); }
    vicTimer = setTimeout(() => {
      if (r) r.classList.remove('is-walking');
      if (state.phase !== 'won') return;
      state.vicDone = true; state.goldPending = 0;
      if (state.vicPick && !state.team && !state.testMode) afterWin(); else render(); // v140 (user): items show by themselves; otherwise wait for a tap anywhere
    }, Math.max(walk, coins) - 900 + 250);
  }, 900);
}
function vicCoins() {
  const n = state.goldPending; if (!n) return;
  const from = document.querySelector('.vic-gold'), chip = document.querySelector('.hud-gold');
  if (!from || !chip || reduced()) { state.goldPending = 0; return render(); }
  const fr = from.getBoundingClientRect(), gr = chip.getBoundingClientRect();
  const count = Math.min(16, 3 + n), per = n / count; let got = 0;
  const sx = fr.left + fr.width / 2, sy = fr.top + fr.height / 2, tx = gr.left + 12, ty = gr.top + gr.height / 2;
  for (let k = 0; k < count; k++) {
    const c = document.createElement('i'); c.className = 'vic-coin'; c.innerHTML = icon('coin'); document.body.appendChild(c);
    const mx = sx + (Math.random() - .5) * 140, my = sy - 30 - Math.random() * 60;
    c.animate([
      { transform: `translate3d(${sx}px,${sy}px,0) scale(.3)`, opacity: 0 },
      { transform: `translate3d(${mx}px,${my}px,0) scale(1.1)`, opacity: 1, offset: .35 },
      { transform: `translate3d(${tx}px,${ty}px,0) scale(.55)`, opacity: 1 },
    ], { duration: 1000, delay: 900 + k * 90, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' }).finished.then(() => {
      c.remove(); if (state.phase !== 'won') return;
      got = k === count - 1 ? n : Math.round(per * (k + 1));
      state.goldPending = n - got;
      const ch = document.querySelector('.hud-gold'), b = ch && ch.querySelector('b');
      if (b) { b.textContent = state.gold - state.goldPending; ch.classList.remove('is-pop'); void ch.offsetWidth; ch.classList.add('is-pop'); }
      Sfx.pop && Sfx.pop(k % 5);
    });
  }
}

function overlayHtml() {
  if (state.phase === 'won') return victoryHtml();
  if (state.phase === 'choose') {
    const opts = state.choice.map(k => {
      const d = HEROES[k], lv = d.levels[1];
      const sides = lv.sides.map(sd => faceHtml(sd, 'mini', '', d.dieStyle)).join('');
      return `<button class="pick" data-action="choose" data-id="${k}">
        ${portraitHtml({ hero: k })}
        <div class="pick-text"><b>${d.name}</b> <span class="muted">${d.role} · ${lv.hp} HP · ${lv.die}${d.items.length ? ' · ' + d.items.map(i => ITEMS[i].name).join(', ') : ''}</span>
        <div class="pick-sides">${sides}</div></div>
      </button>`;
    }).join('');
    return `<div class="overlay"><div class="panel sheet">
      <h2>Choose a hero</h2>
      <p class="muted">One of them joins the party for the rest of the run.</p>
      <div class="picks">${opts}</div>
    </div></div>`;
  }
  if (state.phase === 'reward') return victoryHtml();
  if (state.intro) {
    const act = ACTS[state.intro - 1];
    return `<div class="overlay act-intro" data-action="intro"><div class="intro-card">
      <div class="intro-act">Act ${ROMAN[act.act] || act.act}</div>
      <div class="intro-area">${act.area}</div>
      <div class="intro-sub">${act.subtitle}</div>
      <div class="intro-tap">Tap to begin</div>
    </div></div>`;
  }
  if (state.phase === 'shop' && state.shop) {
    const wares = state.shop.map((w, i) => {
      const c = CONSUMABLES[w.key], price = priceOf(w.key), broke = state.gold < price;
      return itemCard(w.key, 'buy', i, w.sold || broke, w.sold ? 'Sold' : `${icon('coin')}${price}`);
    }).join('');
    return `<div class="overlay"><div class="panel ornate shop-panel">
      <h2>Shop</h2>
      <p class="gold-line">${icon('coin')} <b>${state.gold}</b> gold</p>
      <div class="rewards four">${wares}</div>
      ${state.hire ? (() => { const w = state.hire, d = HEROES[w.key], full = livingHeroes().length >= PARTY_MAX;
        return `<div class="hire-card${w.sold ? ' is-sold' : ''}">${portraitHtml({ hero: w.key })}<div class="hire-text"><b>${d.name}</b> <span class="muted">Special pawn · ${d.levels[1].hp} HP</span><br><span class="muted">Drinking in the back. He'll fight for you, for a price.</span>
          <div class="foe-dice">${d.levels[1].sides.map(sd => faceHtml(sd, 'mini', '', d.dieStyle)).join('')}</div></div>
          <button class="btn small primary" data-action="hire" ${w.sold || state.gold < w.price ? 'disabled' : ''}>${w.sold ? 'Hired' : `${icon('coin')}${w.price}${full ? ' (swap)' : ''}`}</button></div>`; })() : ''}
      <button class="btn" data-action="team">Team</button>
      <button class="btn primary" data-action="leaveShop">Leave</button>
    </div></div>`;
  }
  if (state.phase === 'event' && state.typhoonAsk) return typhoonAskHtml();
  if (state.phase === 'event' && state.event) return state.event.id === 'crossroads' && state.event.stage === 'card' ? townHtml() : eventHtml();
  if (state.picking) {
    const h = hero(state.picking);
    const faces = liveSides(h).map((sd, i) => `<button class="pick-side" data-action="pickSide" data-id="${i + 1}">${faceHtml(sd, 'big', '', dieStyleOf(h))}<span>${sideName(sd)}</span></button>`).join('');
    return `<div class="overlay"><div class="panel ornate">
      ${state.operate ? `<img class="pick-ult" src="${art('art/dice/sgex/operate.png')}" alt="">` : state.rewriteBy ? `<img class="pick-ult" src="${art('art/dice/kichiro/rewrite.png')}" alt="">` : icon('eye', 'big')}<h2>${state.operate ? 'Operate' : state.rewriteBy ? 'Rewrite Fate' : 'Roll Picker'}</h2>
      <p>${state.operate ? `${hero(state.operate.by).name} takes one side off ${h.name}'s die. Which one? (It comes back after this fight.)` : state.rewriteBy ? `Kichiro turns ${h.name}'s die to any side. Which one?` : `Where does ${h.name}'s die land?`}</p>
      <div class="pick-sides-grid">${faces}</div>
      <button class="btn" data-action="cancelPick">Cancel</button>
    </div></div>`;
  }
  if (state.makeRoom) {
    const list = livingHeroes().map(h => `<button class="room-pick" data-action="letGo" data-id="${h.id}">${portraitHtml(h)}<b>${h.nick || h.name}</b><span>${h.pawn ? h.category : h.role}</span></button>`).join('');
    return `<div class="overlay"><div class="panel ornate">
      <h2>The party is full</h2>
      <p>${state.makeRoom.who} wants in. Pick someone to let go: they leave the run for good.</p>
      <div class="room-grid">${list}</div>
      <button class="btn" data-action="keepTeam">Keep the team as it is</button>
    </div></div>`;
  }
  if (state.notice) {
    return `<div class="overlay"><div class="panel ornate">
      ${icon(state.notice.icon, 'big')}
      <h2>${state.notice.title}</h2>
      <p>${state.notice.text}</p>
      <button class="btn primary" data-action="notice">Continue</button>
    </div></div>`;
  }
  if (!['battle', 'map'].includes(state.screen)) return ''; // v136/v140: the run-end box never follows you to the title, test setup or menus
  if (state.phase === 'victory') {
    return `<div class="overlay"><div class="panel">
      <h2>Run complete</h2>
      ${canonNewsHtml()}
      <p>${ACTS.length === 1 ? `${ACTS[0].area} is yours: the Green Tops are safe` : `All ${ACTS.length} acts cleared`}, with ${livingHeroes().length} still standing and ${state.gold} gold.</p>
      <button class="btn primary" data-action="restart">New run</button>
      <button class="btn" data-action="title">Title</button>
    </div></div>`;
  }
  if (state.phase === 'lost') {
    return `<div class="overlay"><div class="panel">
      <h2>Party wiped</h2>
      <p>${state.testMode ? 'Test fight lost.' : `You made it to act ${state.act}, fight ${state.fightInAct}.`}</p>
      ${state.testMode ? '' : canonNewsHtml()}
      ${state.testMode ? '<button class="btn primary" data-action="test">Back to test setup</button>' : '<button class="btn primary" data-action="restart">New run</button>'}
      <button class="btn" data-action="title">Title</button>
    </div></div>`;
  }
  return '';
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
const D20 = `<svg class="d20" viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M16 2 29 9.5v13L16 30 3 22.5v-13z"/><path d="M16 2 9 12h14zM9 12l-6 10.5M23 12l6 10.5M9 12l7 11 7-11M16 23v7M3 22.5 16 23l13-.5"/></g></svg>`;

// The heroes about to roll (and rolling) stand big beside the tray, outside the rolling area. Never pawns.
// The heroes stand side by side across the whole tray, behind the dice: one slanted panel each.
// A kept hero's panel lights up. Reroll / Stay sit on the tray's bottom edge, right under them.
function sideHeroUpdate() {
  const el = $('sideHero'); if (!el) return;
  const pawnsLeft = livingHeroes().some(h => h.pawn) && !state.pawnsRolled;
  const on = state.screen === 'battle' && !state.using && ((state.phase === 'intent' && !state.rolling && !pawnsLeft) || state.phase === 'rolling');
  // monsters with full art stand in the tray too while their dice roll (user, v98)
  const foes = state.screen === 'battle' && state.rolling && state.spot ? livingMonsters().filter(m => state.spot.has(m.id) && foeCardArt(m)) : [];
  const stars = foes.length ? foes : on ? livingHeroes().filter(h => !h.pawn && !h.charmed) : []; // the seduced roll for the other side
  const key = stars.map(h => h.id + (h.suit ? 's' : '')).join(',');
  if (el._key !== key) {
    el._key = key;
    el.innerHTML = foes.length ? foes.map((m, i) => `<div class="sh-fig is-foe" data-id="${m.id}" style="--i:${i};--n:${foes.length};--pc:${MONSTER_COLORS[m.type] || MONSTER_COLORS.Grunt}"><img src="${art(foeCardArt(m))}" alt=""${faceFocus(foeCardArt(m))}><b>${m.name}</b></div>`).join('') : stars.map((h, i) => {
      const def = HEROES[h.hero], card = h.card || def.card, pic = card || h.portrait || (Array.isArray(def.portrait) ? def.portrait[0] : def.portrait);
      return `<div class="sh-fig${card ? '' : ' is-px'}" data-id="${h.id}" style="--i:${i};--n:${stars.length};--pc:${def.color}">${pic ? `<img src="${art(pic)}" alt=""${faceFocus(pic)}>` : ''}<b>${h.nick || h.name}</b><span class="sh-kept">Kept</span></div>`;
    }).join('');
  }
  const showKept = state.phase === 'rolling';
  for (const f of el.children) { const h = hero(f.dataset.id); f.classList.toggle('is-kept', !!(showKept && h && h.locked)); }
  el.classList.toggle('is-on', stars.length > 0);
  el.classList.toggle('is-rolling', state.phase === 'rolling');
  el.dataset.n = stars.length;
  const acts = $('trayActs');
  const html = state.screen === 'battle' && state.phase === 'rolling' && !state.rolling && !state.using
    ? `<button class="btn sh-reroll" data-action="reroll" ${state.rerolls ? '' : 'disabled'}>${icon('die')}<span class="sh-l">Reroll<small>${state.rerolls}/${Math.max(REROLLS_PER_TURN, state.rerolls)}</small></span></button><button class="btn primary sh-stay" data-action="done">${icon('swords')}<span class="sh-l">Done Rolling</span></button>` : '';
  if (acts && acts._html !== html) { acts.innerHTML = html; acts._html = html; }
}
// The hero panel under a screen x (the panels sit behind the dice canvas).
function panelAt(x) {
  const el = $('sideHero'); if (!el || !el.classList.contains('is-on')) return null;
  for (const f of el.children) { const r = f.getBoundingClientRect(); if (x >= r.left && x <= r.right) return f.dataset.id; }
  return null;
}
Tray.onPick = key => {
  if (performance.now() - longPressAt < 500) return; // that was a long press: the die's description, not a keep
  if (state.screen !== 'battle' || state.phase !== 'rolling' || state.rolling || state.using) return;
  toggleLock(key.split(':')[0]);
};
Tray.onTapEmpty = (x, y) => {
  if (state.screen !== 'battle' || state.rolling || state.using) return;
  const id = panelAt(x); if (!id) return;
  if (state.phase === 'rolling') toggleLock(id);
  else if (state.phase === 'intent') { state.ui = { card: id }; render(); }
};

// Edgar's passive (Lord of the Dead): +1 to his rolled side per undead on the field, both sides, up to +14.
// Kept as a delta on the roll so Empower / Boost bonuses on top survive.
function undeadOnField() {
  return (state.heroes || []).filter(h => !h.dead && h.undead).length + (state.monsters || []).filter(m => m.hp > 0 && (m.undead || /undead|skeleton/i.test(m.kind || m.name || ''))).length;
}
const isSGE = h => !!(h && HEROES[h.hero] && HEROES[h.hero].group === 'SGE' && !HEROES[h.hero].notMember); // v159i: Coconia's lieutenants (notMember) aren't SGE girls
const laedinaOf = () => (state.heroes || []).find(x => x.hero === 'laedina' && !x.dead && !x.charmed);
const nextTo = (a, b) => (a.row === b.row && Math.abs(a.pos - b.pos) === 1) || (a.pos === b.pos && Math.abs(ROW_IDX[a.row] - ROW_IDX[b.row]) === 1);
function laeBuffed(h) { const L = state.screen === 'battle' && laedinaOf(); return !!(L && isSGE(h) && !h.dead && !h.charmed && nextTo(h, L)); }
// Laedina's passive: a hit on her lands on one of her girls instead (random living SGE member).
function coverFor(t) {
  if (!t || t.hero !== 'laedina' || t.dead || t.charmed) return null;
  const girls = livingHeroes().filter(x => x !== t && isSGE(x) && !x.charmed);
  return girls.length ? pick(girls) : null;
}
function applyPassives() {
  for (const h of state.heroes || []) { // Laedina's girls standing next to her: +2 to their rolled side
    if (!h.roll || h.used || !h.roll.value || !isSGE(h)) continue;
    const want = laeBuffed(h) ? 2 : 0, had = h.roll.lae || 0;
    if (want !== had) { h.roll.value += want - had; h.roll.lae = want; }
  }
  for (const h of state.heroes || []) {
    const def = HEROES[h.hero];
    if (!def || !def.passive || def.passive.id !== 'undeadBoost' || h.dead || !h.roll || h.used || !h.roll.value) continue;
    const want = Math.min(14, undeadOnField()), had = h.roll.passive || 0;
    if (want !== had) { h.roll.value += want - had; h.roll.passive = want; }
  }
}
function render() {
  if (state.screen === 'battle') { sweepCommanders(); applyPassives(); noteDeaths(); } // backup: whoever's commander fell goes with them
  if (!(drag && drag.ghost)) dropGhosts(); // a dragged card can never outlive its drag
  document.body.dataset.screen = state.screen;
  document.body.dataset.bg = (actNow() || {}).bg || '';
  document.body.classList.toggle('spot-on', !!state.spot);
  // In a fight the street panorama slides up to a thin HUD strip (room for both 3x3 boards); it comes back when the fight ends (user, v109).
  document.body.classList.toggle('fight-on', state.screen === 'battle' && !['won', 'lost', 'reward', 'choose', 'formation'].includes(state.phase));
  applyFightLook();
  document.body.classList.toggle('arena-vs', arenaVs());
  if (arenaVs()) setTimeout(arenaWatch, 0); else { const an = document.getElementById('annc'); if (an && !an.classList.contains('is-on')) an.remove(); }
  document.body.classList.toggle('has-pick', state.phase === 'assign' && !!state.selected);
  if (state.screen === 'battle' || state.screen === 'map') {
    $('top').innerHTML = hudHtml();
    panoUpdate();
    $('monsters').innerHTML = enemyBoardHtml();
    $('party').innerHTML = partyHtml();
    const ch = controlsHtml(), hm = ch.match(/<p class="hint[^"]*">[\s\S]*?<\/p>/);
    $('hint').innerHTML = hm ? hm[0] : '';
    $('controls').innerHTML = hm ? ch.replace(hm[0], '') : ch;
    if (state.screen === 'battle' && fightLook() === 'field') { const ks = new Set(); for (const u of [...livingHeroes(), ...livingMonsters()]) for (const x of slabStatus(u, !state.heroes.includes(u))) ks.add(x[0]); statusToasts([...ks]); } // v141: first-time status toasts
  }
  sideHeroUpdate();
  if (state.screen === 'battle' && state.phase === 'rolling' && !state.rolling) Tray.setLocked(new Set(livingHeroes().filter(h => h.locked && h.roll).flatMap(h => throwsFor(h).map(t => t.key))));
  const lu = state.screen === 'battle' ? lineupHtml() : '';
  if ($('lineup')._html !== lu) { $('lineup').innerHTML = lu; $('lineup')._html = lu; } // don't replay the pop-in on every tap
  $('screen').innerHTML = screenHtml();
  const ov = overlayHtml() + bagHtml() + cardHtml() + rulesHtml();
  if ($('overlays')._html !== ov) { $('overlays').innerHTML = ov; $('overlays')._html = ov; }
  if (state.screen === 'battle') drawAims(); else $('aims').innerHTML = '';
  if (typeof evsUpdate === 'function') { evsUpdate(); teamUpdate(); }
  if (state.screen === 'map') walkOn();
  if (typeof townFit === 'function') townFit();
  if (document.querySelector('.hcard canvas.poly-die')) polyLoop();
  if (state.auto && state.placing) state.placing = null; // Auto keeps newcomers where they land
  if (state.auto && typeof Bot !== 'undefined') Bot.tick();
}

// ---------- screens: title, map, heroes, collection, settings ----------

// All SGE pawns sit behind one card (the palace is their placeholder art).
// ---------- group pages (District Workers, SGE pawns): one layout ----------
// Big cards for the named ones (tall art + dice), rows for the normal ones (dice + face strip).
// Every die shows its ultimate first, in a gold frame. Hover (or tap) a face, tag or name for a tip; tap art to blow it up.
const escA = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const tipA = (title, body) => ` data-tip="${escA(title)}"${body ? ` data-tip-b="${escA(body)}"` : ''}`;
function foeSideHelp(sd) {
  const v = sd.value;
  return ({
    Sword: `Slashes the first hero in a column for ${v}.`,
    Hammer: `A heavy blow for ${v}: the hero with the most HP among those first in their column.`,
    Bow: `Shoots any hero for ${v}, back row first. Needs an ally in front of the archer.`,
    Fire: `Fire magic: ${v} damage to any hero. Needs an ally in front of the caster.`,
    Wave: `Floods a whole row of your party: ${v} damage to every hero in it. The row is locked when the intent shows, so Move someone out to dodge it.`,
    Backstab: `Targeted (the knife): stabs any hero, any row, for ${v}. It goes for the weakest.`,
    Stun: `Hits the first hero in a column for ${v}. They don't roll next turn.`,
    Heal: `Heals a hurt ally for ${v}.`,
    Shield: `Shields an ally: blocks ${v} damage this turn.`,
    Rally: `Rally: +${v} to every other enemy's attack this turn (the enemies' Empower).`,
    Steal: `Melee: hits for ${v} and steals the side the hero rolled. The hero gets a Blank there and the Thief gets that side, for the rest of the fight.`,
    Curse: `Ranged Curse: ${v} damage, and the hero gets Weaken equal to the damage (+1 taken per stack this turn).`,
    Hex: `Melee Curse: ${v} damage and that much Weaken.`,
    Jinx: `Targeted Curse: ${v} damage on anyone, and that much Weaken.`,
    Blast: `Fire explosion, 3x3: ${v} damage to everyone in it, and each gets 1 Burn.`,
    Drain: `Targeted Lifesteal: ${v} damage to any hero, and it heals what it dealt.`,
    Mend: `Self: heals ${v} and cleanses itself and its square.`,
    Bless: `Self: Strengthen ${v} (+${v} on every attack for the fight).`,
    Regrow: `Self: Regen ${v}.`,
    Seduce: 'Charms one of your heroes: they fight on her side next turn, then come back. You can hit your own charmed hero.',
    Summon: `Calls one more District Worker: ${Math.round(AELITA.specialChance * 100)}% a special one (Owa, Kaho or Mano), else a normal worker.`,
    Katana: `Targeted: slices any hero, any row, for ${v}. No cover needed.`,
    Bash: `A fist on a 1x2 strip of your board: ${v} to every hero in it. It has to start on a square nobody stands in front of.`,
    Crush: `A cracking fist on a 2x2 block of your board: ${v} to every hero in it. It has to start on a square nobody stands in front of.`,
    Smash: `The Stentor fist on a 2x2 block of your board: ${v} to every hero in it. It has to start on a square nobody stands in front of.`,
    Quake: `Ultimate: ${v} damage to every hero on your board.`,
    Poison: `${sd.heavy ? 'Ultimate. Heavy: aims at the hero with the most HP. ' : ''}${sd.zaza ? `Ranged: Poison ${v} straight onto the hero it hits, no cloud. Needs an ally in front.` : `A 1x1 vial: leaves a ${v} poison cloud on that square. Every turn a hero ends in the cloud adds ${v} to their poison. Move out to stop it.`}`,
    Gas: `Poison ${v} over your whole 3x3: a ${v} poison cloud on every square. Whoever ends the turn in a cloud gains its Poison.`,
    Suit: `Ultimate. The blue button: for the next ${STENTOR_SUIT.turns} turns they roll the Stentor L2 die (${Object.entries(MONSTER_DICE[STENTOR_SUIT.name].reduce((o, f) => (o[f] = (o[f] || 0) + 1, o), {})).map(([f, n]) => [f.replace(/^Gas (\d+)/, 'Poison cloud $1 (3x3)'), n]).map(([f, n]) => n > 1 ? `${f} ×${n}` : f).join(', ')}), then the suit comes off.`,
    Bolt: `A Heavy crossbow bolt for ${v}: the hero with the most HP, any row. Needs an ally in front of the shooter.`,
    Cleave: `Ultimate. A sweeping blade over a 2x2 block of your board: ${v} to every hero in it. It has to start on a square nobody stands in front of.`,
    Hide: 'Self. Dodge: Untargetable this turn. Your heroes can\'t pick it with a single attack, and areas skip it.',
    Silence: `Ultimate. Silences a hero: their die is dead for ${v} turns.`,
    Regenerate: `Ultimate. Her whole team gets Regen ${v}: each heals ${v}, then ${Math.max(0, v - 1)}, then ... at the start of their turns. Stacks.`,
    // v144 (user): the final boss and the arena recruits
    Slash: `A 1x3 slash down a whole column of your board: ${v} to every hero in it${sd.stun ? ', and each is stunned (no roll next turn)' : ''}${sd.curse ? ', and each gets Weaken equal to the damage' : ''}. It starts on the first hero in a column.`,
    Cleanse: 'Self: every status comes off it, and its square is cleaned.',
    Purify: `Heals the most hurt ally for ${v} and cleanses it.`,
    Venom: `Ranged: ${v} damage and Poison ${v} on the hero it hits. Needs an ally in front.`,
    Daze: 'Ranged stun: no damage, but that hero doesn\'t roll next turn. Needs an ally in front.',
    Sweep: `A melee 3x1 sweep across a whole row of your board: ${v} to every hero in it${sd.bleed ? ', and each starts Bleeding' : ''}.`,
    Flame: `Melee fire: ${v} damage and 1 Burn on the first hero in a column.`,
    Bloodsuck: `Ultimate. Steals ${v} HP from every hero who is Bleeding.`,
    Blank: 'Does nothing.',
  }[sd.action] || '') + (sd.bleed && sd.action !== 'Sweep' ? ' Slice: the hit leaves Bleeding (1 HP lost every time they act).' : '');
}
const foeSideName = sd => sd.action === 'Suit' ? 'Activate Stentor Suit' : sd.zaza && sd.action === 'Poison' ? `Venom Bolt ${sd.value}` : `${sd.action}${sd.value ? ' ' + sd.value : ''}${sd.stun ? ' + Stun' : ''}${sd.curse ? ' + Curse' : ''}${sd.bleed ? ' (Slice)' : ''}`;
// A die laid out flat, ultimate first. look = { face(sd), name(sd), help(sd) }.
function diceRowHtml(sides, ult, look) {
  const order = ult >= 0 ? [ult, ...sides.map((_, i) => i).filter(i => i !== ult)] : sides.map((_, i) => i);
  return `<div class="pg-dice">${order.map(i => { const sd = sides[i], u = i === ult;
    return `<span class="pg-face${u ? ' is-ult' : ''}" tabindex="0"${tipA((u ? 'Ultimate · ' : '') + look.name(sd), look.help(sd))}><img src="${art(look.face(sd))}" alt="${escA(look.name(sd))}">${u ? '<i>ULT</i>' : ''}</span>`; }).join('')}</div>`;
}
const FOE_LOOK = { face: foeFaceArt, name: foeSideName, help: foeSideHelp };
const heroLook = style => ({ face: sd => faceArt(sd, style), name: sideName, help: sideHelp });
function heroUlt(def) {
  if (!def.ultimate) return -1;
  const row = HERO_ROWS.find(r => r[0] === def.name && r[1] === 1) || PAWN_ROWS.find(r => r[0] === def.name);
  return row ? (row[0] === def.name && HERO_ROWS.includes(row) ? row[4] : row[6]).indexOf(def.ultimate) : -1;
}
const zoomA = (src, cap) => ` data-action="zoom" data-id="${escA(src)}" data-cap="${escA(cap || '')}"`;
const tagHtml = (txt, tip) => `<span class="pg-tag" tabindex="0"${tipA(txt, tip)}>${txt}</span>`;
const ROW_TIP = { front: 'Front row: in reach of swords. Takes the hits first.', back: 'Back row: only ranged attacks reach it while the front row stands.' };
// One big card: tall art left, name / tags / note / dice right.
function bigCardHtml(o) {
  return `<li class="pg-big ${o.cls || ''}"><button class="pg-art"${o.open ? ` data-action="viewHero" data-id="${o.open}"` : zoomA(o.art, o.name)} aria-label="Open ${escA(o.name)}"${tipA(o.name, 'Tap to open the card: 3D die and every face.')}><img src="${art(o.art)}" alt=""></button>
    <div class="pg-body"><b class="pg-name"${o.open ? ` data-action="viewHero" data-id="${o.open}" role="button"` : ''} tabindex="0"${tipA(o.name, o.nameTip)}>${o.name}</b>
    <div class="pg-tags">${o.tags.join('')}</div><p class="muted">${o.note}</p>${o.dice}</div></li>`;
}
function faceStripHtml(pics, cls, open) {
  return `<div class="pg-strip">${pics.map(p => `<button class="pg-pic ${cls || ''}"${open ? ` data-action="viewPic" data-id="${open}" data-pic="${escA(p.img)}" data-name="${escA(p.name)}"` : zoomA(p.img, p.name)}${tipA(p.name, p.tip || '')}><img src="${art(p.img)}" alt="${escA(p.name)}"></button>`).join('')}</div>`;
}
function rowCardHtml(o) {
  return `<li class="pg-row ${o.cls || ''}"><div class="pg-body"><b class="pg-name" tabindex="0"${tipA(o.name, o.nameTip)}>${o.name}</b>
    <div class="pg-tags">${o.tags.join('')}</div><p class="muted">${o.note}</p>${o.dice}${o.strip}</div></li>`;
}

// Aelita Braum's District: who she calls, how often, every face and name.
function districtHtml() {
  const row = n => MONSTERS.find(m => m.name === n);
  const hp = m => (m.hpMin === m.hpMax ? m.hpMin : `${m.hpMin}-${m.hpMax}`) + ' HP';
  const foeDice = n => { const s = foeSides(n, 1); return diceRowHtml(s, s.findIndex(sd => sd.ult || sd.action === (n === 'Aelita Braum' ? 'Summon' : 'Seduce')), FOE_LOOK); };
  const tags = (m, first, firstTip) => [tagHtml(first, firstTip), tagHtml(m.role, (ROLES[m.role] || '')), tagHtml(m.row.toLowerCase() + ' row', ROW_TIP[m.row.toLowerCase()]), tagHtml(hp(m), 'Health. Rolled between these numbers each fight.')];
  const big = n => { const m = row(n), boss = n === 'Aelita Braum';
    return bigCardHtml({ cls: 'is-pink', art: DISTRICT_CARDS[n], name: n, open: foeViewDef(n), nameTip: boss ? 'The District\'s owner. Kill her and the fight is won: every worker goes down with her.' : 'Special worker. Comes from her Summon side, ' + Math.round(AELITA.specialChance * 100 / 3) + '% each.',
      tags: tags(m, boss ? 'Boss of the District' : 'Special worker', boss ? 'Commander: when she dies, all her workers die with her.' : 'One of her three named workers.'), note: m.notes, dice: foeDice(n) }); };
  const normal = ['District Bouncer', 'District Hostess', 'District Teller'].map(k => { const m = row(k), faces = DISTRICT.filter(d => d.kind === k);
    return rowCardHtml({ cls: 'is-pink', name: k.replace('District ', ''), nameTip: `Normal worker. Each one comes with a random face and name from the four below.`,
      tags: tags(m, 'Worker', 'A normal District Worker.').concat(m.row === 'Front' ? [tagHtml('can guard', `Can be one of the ${AELITA.guards} guards she starts the fight behind.`)] : []),
      note: m.notes, dice: foeDice(k), strip: faceStripHtml(faces.map(p => ({ img: p.img, name: p.name, tip: k.replace('District ', '') + ' · tap for the card' })), 'is-pink', foeViewDef(k)) }); }).join('');
  return `<div class="sub-screen pg"><h2 class="sub-title">District Workers</h2>
    <button class="pg-banner is-pink"${zoomA('art/cards/district_bar.jpg', "Aelita Braum's District")}><img src="${art('art/cards/district_bar.jpg')}" alt=""></button>
    <p class="sge-intro">Aelita Braum's people. She opens the fight behind ${AELITA.guards} workers and her Summon side calls one more: ${Math.round(AELITA.specialChance * 100)}% a special worker, else a normal one with a random face and name. Every worker has a Seduce side with their own face: the hero they charm fights for them next turn, then comes back.</p>
    <ul class="pg-list">${big('Aelita Braum')}${DISTRICT_SPECIALS.map(big).join('')}</ul>
    <p class="pg-head">Normal workers <span class="muted">(equal odds)</span></p><ul class="pg-list">${normal}</ul>
    <button class="btn" data-action="collection">Back</button></div>`;
}
// Laedina's SGE pawns, same layout as the District.
function sgePageHtml() {
  const pool = POOLS.SGE || [], total = pool.reduce((a, p) => a + p.chance, 0);
  const pct = k => { const p = pool.find(x => x.key === k); return total && p ? Math.round(p.chance / total * 100) : 0; };
  const diceOf = (d, lv) => diceRowHtml(lv.sides, heroUlt(d), heroLook(d.dieStyle));
  const lae = HEROES.laedina, llv = lae.levels[1];
  const laeCard = bigCardHtml({ cls: 'is-navy', art: lae.card || lae.portrait, name: lae.fullName || lae.name, open: 'laedina', nameTip: 'Tap for her full card. Her Recruit side calls one SGE pawn.',
    tags: [tagHtml('Commander', 'When she dies, every SGE pawn she called dies with her.'), tagHtml(lae.role, (ROLES[String(lae.role).split(' / ')[0]] || '')), tagHtml(llv.hp + ' HP', 'Health at level 1.')],
    note: 'She calls them. Each Recruit roll: 90% a normal pawn, 10% a special one.', dice: diceOf(lae, llv) });
  const specials = Object.entries(HEROES).filter(([, d]) => d.group === 'SGE' && d.category === 'Special pawn' && !d.notMember).map(([k, d]) => { const lv = d.levels[1], row = PAWN_ROWS.find(r => r[0] === d.name);
    return bigCardHtml({ cls: 'is-navy', art: d.card || d.portrait, name: d.fullName || d.name, open: k, nameTip: 'Tap for the full card: 3D die and every face.',
      tags: [tagHtml('Special pawn', `Rare: ${pct(k)}% of her Recruit rolls.`), tagHtml(d.role, ROLES[d.role] || ''), tagHtml(lv.hp + ' HP', 'Health.'), tagHtml(pct(k) + '%', 'Chance per Recruit roll.')],
      note: row ? row[7] : '', dice: diceOf(d, lv) }); }).join('');
  const SETS = [['SGE Recruit', 'recruit', 'Recruit'], ['Blue Skirt', 'blue', 'Blue Skirts'], ['Red Skirt', 'red', 'Red Skirts']];
  const normal = SETS.map(([base, set, title]) => {
    const kinds = Object.entries(HEROES).filter(([, d]) => d.group === 'SGE' && (d.name === base || d.name.startsWith(base + ' ')));
    const odds = kinds.reduce((a, [k]) => a + pct(k), 0), lv0 = kinds[0][1].levels[1];
    const dice = kinds.map(([k, d]) => `${kinds.length > 1 ? `<span class="pg-var">${d.name.slice(-1) === '1' ? 'Die A' : 'Die B'} · ${d.levels[1].hp} HP</span>` : ''}${diceOf(d, d.levels[1])}`).join('');
    return rowCardHtml({ cls: 'is-navy', name: title, nameTip: `Normal pawn. Comes with a random face and name from the ones below.`,
      tags: [tagHtml('Pawn', 'A normal SGE pawn.'), tagHtml(odds + '%', 'Chance per Recruit roll' + (kinds.length > 1 ? ', split evenly between the two dice.' : '.')), ...(kinds.length > 1 ? [] : [tagHtml(lv0.hp + ' HP', 'Health.')])],
      note: '', dice, strip: faceStripHtml(sgePics(set).map(p => ({ img: p.img, name: p.name, tip: p.title + ' · tap for the card' })), '', kinds[0][0]) });
  }).join('');
  return `<div class="sub-screen pg"><h2 class="sub-title">SGE pawns</h2>
    <button class="pg-banner is-navy"${zoomA('art/cards/sge_palace.jpg', 'The SGE palace')}><img src="${art('art/cards/sge_palace.jpg')}" alt=""></button>
    <p class="sge-intro">Laedina's summons. 90% a pawn, each with a random face and name. 10% a special pawn: Grey, Blizhard, Paleturquoise, Coconia or Noir, 2% each. If Laedina falls, they fall with her.</p>
    <ul class="pg-list">${laeCard}${specials}</ul>
    <p class="pg-head">Normal pawns</p><ul class="pg-list">${normal}</ul>
    <button class="btn" data-action="${state.sgeBack || 'heroes'}">Back</button></div>`;
}

// A District unit seen through the hero card (3D die, net, tap a face). Registered on demand, never in a pool.
const foeCardSides = fs => fs.map(sd => ({ ...sd, foe: true, face: foeFaceArt(sd).replace(/^art\/dice\//, '').replace(/\.png$/, '') }));
// A monster in the fight, as a card: its live HP and the die it rolls right now (a suited Stentor shows the L2 die).
function foeCardMember(m) {
  const key = m && foeViewDef(m.name); if (!key) return null;
  const b = previewMember(key); if (!b) return null;
  return { ...b, name: m.name, hp: m.hp, maxHp: m.maxHp, sides: m.sides ? foeCardSides(m.sides) : b.sides,
    portrait: m.portrait || b.portrait, card: foeCardArt(m), row: m.row === 'back' ? 'back' : 'front' };
}
// The card on screen: a hero of yours, a monster in the fight, or a preview from a group page.
const uiMember = () => state.ui && (state.ui.foe ? foeCardMember(state.monsters.find(x => x.id === state.ui.foe)) : state.ui.card ? hero(state.ui.card) : previewMember(state.ui.def, state.ui.lvl || 1));
function foeViewDef(n) {
  const key = 'view_' + keyOf(n);
  if (HEROES[key]) return key;
  const m = MONSTERS.find(x => x.name === n), fs = foeSides(n, 1);
  if (!m || !fs) return null;
  const sides = foeCardSides(fs);
  if (!PINK_DICE.has(n)) { // any other monster: its own card (portrait, dice, what each face does)
    const ultI = fs.findIndex(sd => sd.ult || ['Suit', 'Quake', 'Summon'].includes(sd.action));
    HEROES[key] = { name: n, role: m.role, category: ZAZA.has(n) ? 'Special pawn' : m.type || 'Grunt', pool: m.group || `Act ${m.act}`, tag: tagOf(n), color: MONSTER_COLORS[m.type] || MONSTER_COLORS.Grunt,
      fullName: n, ultimate: ultI >= 0 ? foeSideName(sides[ultI]) : null, ultIdx: ultI, foe: true, card: MONSTER_CARDS[n.toLowerCase()] || null, portrait: MONSTER_ART[n.toLowerCase()] || null,
      group: 'View', start: false, items: [], dieStyle: null, pics: null,
      levels: { 1: { hp: m.hpMax, die: 'd6', mods: [], sides }, 2: null, 3: null }, notes: { 1: m.notes } };
    return key;
  }
  const ult = fs.findIndex(sd => sd.ult || sd.action === (n === 'Aelita Braum' ? 'Summon' : 'Seduce'));
  HEROES[key] = { name: n, role: m.role, category: n === 'Aelita Braum' ? 'Boss' : DISTRICT_SPECIALS.includes(n) ? 'Special worker' : 'Worker', pool: "Aelita's District", tag: tagOf(n), color: '#c23a86',
    fullName: n, ultimate: sides[ult] ? foeSideName(sides[ult]) : null, ultIdx: ult, foe: true, card: DISTRICT_CARDS[n] || null, portrait: (DISTRICT.find(d => d.kind === n) || {}).img || null,
    group: 'View', start: false, items: [], dieStyle: null, pics: null,
    levels: { 1: { hp: m.hpMax, die: 'd6', mods: [], sides }, 2: null, 3: null }, notes: { 1: m.notes } };
  return key;
}

// ---------- tips + image zoom ----------
const Tip = (() => {
  let el = null, on = null;
  const box = () => el || (el = Object.assign(document.createElement('div'), { className: 'tip', role: 'tooltip' }), document.body.appendChild(el), el);
  function show(t) {
    const b = box(); on = t;
    b.innerHTML = ''; const h = document.createElement('b'); h.textContent = t.dataset.tip; b.appendChild(h);
    if (t.dataset.tipB) { const p = document.createElement('span'); p.textContent = t.dataset.tipB; b.appendChild(p); }
    b.classList.add('is-on');
    const r = t.getBoundingClientRect(), w = b.offsetWidth, hgt = b.offsetHeight, vw = innerWidth;
    let x = r.left + r.width / 2 - w / 2; x = Math.max(8, Math.min(vw - w - 8, x));
    let y = r.top - hgt - 8; if (y < 8) y = r.bottom + 8;
    b.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  }
  function hide() { on = null; if (el) el.classList.remove('is-on'); }
  addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const t = e.target.closest && e.target.closest('[data-tip]'); if (t && t !== on) show(t); else if (!t && on) hide(); });
  addEventListener('focusin', e => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t) show(t); });
  // touch: tapping a tip-only thing (no action) toggles its tip; anything else closes it
  addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-tip]');
    if (t && !t.closest('[data-action]') && t !== on) show(t); else hide(); }, true);
  addEventListener('scroll', hide, true);
  return { hide };
})();
// v137 (user): the art viewer. Any picture in the Collection (and a card's art) opens here big: pinch, scroll or
// double-tap to zoom, drag to look around, X or a tap outside the picture to close. layers = extra HTML stacked on
// the picture (a team photo's masks).
function openZoom(src, cap, layers) {
  Tip.hide();
  if (document.querySelector('.av')) return;
  const o = document.createElement('div'); o.className = 'zoom av';
  o.innerHTML = `<div class="av-stage"><div class="av-pan"><div class="av-pic"><img class="av-img" src="${art(src)}" alt="" draggable="false">${layers || ''}</div></div></div>
    <div class="av-bar"><b class="av-cap">${escA(cap || '')}</b><div class="av-btns"><button class="av-b" data-z="-" aria-label="Zoom out">−</button><button class="av-b" data-z="0" aria-label="Fit">FIT</button><button class="av-b" data-z="+" aria-label="Zoom in">+</button><button class="av-b av-x" data-z="x" aria-label="Close">✕</button></div></div>
    <div class="av-hint">Pinch, scroll or double-tap to zoom · drag to look around</div>`;
  document.body.appendChild(o);
  requestAnimationFrame(() => o.classList.add('is-on'));
  const stage = o.querySelector('.av-stage'), pan = o.querySelector('.av-pan'), pic = o.querySelector('.av-pic');
  let s = 1, x = 0, y = 0;
  const MAX = 6;
  const clamp = () => {
    const W = stage.clientWidth, H = stage.clientHeight, w = pic.offsetWidth * s, h = pic.offsetHeight * s;
    const mx = Math.max(0, (w - W) / 2), my = Math.max(0, (h - H) / 2);
    x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
  };
  const apply = ease => {
    clamp();
    pan.classList.toggle('is-ease', !!ease);
    pan.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    o.classList.toggle('is-zoomed', s > 1.01);
  };
  // zoom to s2 keeping the point (px, py) of the stage (from its centre) still
  const zoomAt = (s2, px, py, ease) => {
    s2 = Math.max(1, Math.min(MAX, s2));
    x = px - (px - x) * (s2 / s); y = py - (py - y) * (s2 / s); s = s2;
    apply(ease);
  };
  const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; };
  const pts = new Map();
  let start = null, moved = false, lastTap = 0;
  stage.addEventListener('pointerdown', e => {
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    moved = false;
    if (pts.size === 1) start = { cx: e.clientX, cy: e.clientY, x, y };
    if (pts.size === 2) { const [a, b] = [...pts.values()]; start = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s, mid: local({ clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 }), x, y }; }
  });
  stage.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size >= 2 && start.d) {
      const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      x = start.x; y = start.y; const s0 = s; s = start.s;
      zoomAt(start.s * d / start.d, start.mid[0], start.mid[1]);
      if (Math.abs(s - s0) > .01) moved = true;
    } else if (pts.size === 1 && start.cx != null) {
      const dx = e.clientX - start.cx, dy = e.clientY - start.cy;
      if (Math.hypot(dx, dy) > 6) moved = true;
      if (moved) { x = start.x + dx; y = start.y + dy; apply(); }
    }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size === 1) { const [a] = [...pts.values()]; start = { cx: a[0], cy: a[1], x, y }; moved = true; return; }
    if (pts.size) return;
    start = null;
    if (moved || e.type === 'pointercancel') return;
    const now = performance.now(), onPic = e.target.closest('.av-pic');
    if (now - lastTap < 320) { // double tap: zoom in there, or back out
      lastTap = 0; clearTimeout(up.t);
      const [px, py] = local(e);
      if (s > 1.01) { s = 1; x = 0; y = 0; apply(true); } else zoomAt(2.6, px, py, true);
      return;
    }
    lastTap = now;
    if (!onPic && s <= 1.01) up.t = setTimeout(close, 330); // a tap beside the picture closes it
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', e => { e.preventDefault(); const [px, py] = local(e); zoomAt(s * Math.exp(-e.deltaY * .0016), px, py); }, { passive: false });
  o.querySelector('.av-btns').addEventListener('click', e => {
    const b = e.target.closest('[data-z]'); if (!b) return; e.stopPropagation();
    const z = b.dataset.z;
    if (z === 'x') return close();
    if (z === '0') { s = 1; x = 0; y = 0; return apply(true); }
    zoomAt(z === '+' ? s * 1.6 : s / 1.6, 0, 0, true);
  });
  o.addEventListener('click', e => e.stopPropagation());
  const close = () => {
    if (o.classList.contains('is-closing')) return;
    o.classList.add('is-closing'); o.classList.remove('is-on');
    setTimeout(() => o.remove(), 300); removeEventListener('keydown', esc);
  };
  const esc = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', esc);
}
// v137 (user): Collection tiles. Tall card art, a pixel name plate, one tap opens the card.
function colTile(k, d, i, o = {}) {
  const pic = o.pic || d.card || (Array.isArray(d.portrait) ? d.portrait[0] : d.portrait);
  const act = o.action || `data-action="viewHero" data-id="${k}"`;
  return `<button class="ct" ${act} style="--pc:${d.color || '#3b4560'};--i:${i || 0}">
    <span class="ct-art${o.contain || !d.card ? ' is-square' : ''}">${pic ? `<img src="${art(pic)}" alt="">` : `<span class="ct-letter">${(d.name || '?')[0]}</span>`}</span>
    <span class="ct-plate"><b>${o.name || d.name}</b><small>${o.sub || d.category || ''}</small></span></button>`;
}
function sgeGalleryCard() {
  return colTile('sge', { name: 'SGE pawns', color: '#2a4a8a', card: 'art/cards/sge_palace.jpg' }, 0, { action: 'data-action="sge"', sub: "Laedina's summons" });
}

// ---------- the journey (act map) ----------
// A LadTown street with the act's stops along the road. Your party stands at the current stop.
// Below: the next stop as a big card (or 2-3 cards to choose from, before the mid boss).
function stopCard(type) {
  const L = NODE_LOOK[type], mons = previewFor(type);
  let body = '';
  if (mons) body = `<div class="sc-mons">${mons.map(m => `<span class="sc-mon">${portraitHtml({ name: m.name, color: MONSTER_COLORS[m.type] || MONSTER_COLORS.Grunt, kind: 'is-monster', portrait: MONSTER_ART[m.name.toLowerCase()] || null })}<i>${m.name}</i></span>`).join('')}</div>`;
  else if (type === 'Shop') body = `<p>Spend your gold on items.</p>`;
  else if (type === 'Event') body = `<p>Someone in town wants something from you.</p>`;
  const note = { 'Mid boss': 'Mid boss', 'Boss': 'Final boss' }[type] || (mons ? `${mons.length} ${mons.length > 1 ? 'enemies' : 'enemy'}` : '');
  return `<button class="stop-card is-${L.cls}" data-action="chooseStop" data-id="${type}">
    <div class="sc-head">${icon(L.icon)}<b>${L.name}</b>${note && note !== L.name ? `<small>${note}</small>` : ''}</div>${body}</button>`;
}
// ---------- the panorama: the act's street slides along as you go forward ----------
// Every act has its own wide painting (PANOS). Its scroll position = how far along the act's route you are.
// Decisions (which stop next) are popups over the board; a fixed next stop is walked into on its own.
const PANOS = { 1: 'art/pano/act1.jpg' };
let panoAct = null;
function routeProgress() {
  const n = (state.route || []).length;
  return n > 1 ? Math.min(state.step || 0, n - 1) / (n - 1) : 0;
}
function panoUpdate() {
  const img = $('panoImg'), pano = $('pano');
  if (!img) return;
  if (panoAct !== state.act) { // a new act: jump, don't slide across from the last act's street
    panoAct = state.act;
    const src = PANOS[state.act];
    img.style.backgroundImage = src ? `url(${art(src)})` : '';
    pano.classList.toggle('is-scene', !src);
    pano.dataset.bg = actNow().bg || '';
    img.style.transition = 'none';
    img.style.setProperty('--p', routeProgress());
    void img.offsetWidth; img.style.transition = '';
  } else img.style.setProperty('--p', routeProgress());
  const lead = livingHeroes().find(h => !h.pawn) || livingHeroes()[0];
  const w = $('panoWalker'), key = lead ? lead.id : '';
  if (w._key !== key) { w._key = key; w.innerHTML = lead ? portraitHtml(lead) : ''; }
  pano.classList.toggle('is-walking', performance.now() < (state.walkUntil || 0));
}
// The minimalist counter: one pip per stop, the crown is the act's final boss.
function hudHtml() {
  const route = state.route || [], n = route.length, act = actNow();
  const pips = route.map((t, i) => {
    const k = t === 'Boss' ? 'is-boss' : t === 'Mid boss' ? 'is-mid' : '';
    const skipped = t === 'Mid boss' && state.skipMid && i >= state.step;
    return `<i class="pip ${k} ${i < state.step ? 'is-done' : ''} ${i === state.step ? 'is-now' : ''} ${skipped ? 'is-skipped' : ''}"></i>`;
  }).join('');
  const left = n - 1 - (state.step || 0);
  const what = state.testMode ? 'Test fight' : left > 0 ? `Boss in ${left}` : 'Final boss';
  const turn = state.screen === 'battle' && state.phase !== 'formation' ? `<span class="hud-chip">T<b>${state.turn}</b></span>` : '';
  return `
    <div class="hud-act"><b>Act ${ROMAN[state.act] || state.act}</b> ${act.area}</div>
    <div class="hud-right">${turn}${state.testMode ? '' : `<span class="hud-chip hud-gold">${icon('coin')}<b>${state.gold - (state.goldPending || 0)}</b></span>`}</div>
    ${state.testMode ? '' : `<div class="hud-route"><div class="pips">${pips}</div><span>${what}</span></div>`}`;
}
// Monsters stand on their own grass board: back row on top, front row nearest your party. 3 per row.
const GRASS = i => `g${[1, 4, 2, 6, 3, 5, 2, 1, 4][i % 9]}`;
function enemyBoardHtml() {
  if (arenaVs()) { // v139 (user): the badge lands once, then keeps its idle pulse through every re-render
    const g = vsIn.of === state.arena ? (performance.now() - vsIn.t0) / 1000 : 0;
    const st = g > 1.2 ? ` style="animation:vs-pulse 2.4s ease-in-out ${(-(g % 2.4)).toFixed(2)}s infinite"` : g > 0 ? ` style="animation-delay:${(.35 - g).toFixed(2)}s,${(1.2 - g).toFixed(2)}s"` : '';
    return `<i class="vs-badge"${st}>VS</i>${arenaSideHtml(true)}`;
  }
  ensureCols();
  const subs = back => Math.max(back ? 2 : 1, ...state.monsters.filter(m => (m.row === 'back') === back).map(m => (m.sub || 0) + 1));
  const bands = [];
  for (let s = subs(true) - 1; s >= 0; s--) bands.push(['back', s]); // the far rows on top
  for (let s = subs(false) - 1; s >= 0; s--) bands.push(['front', s]);
  let k = 0;
  const z = state.zones || {};
  const rows = bands.map(([row, sub]) => `<div class="eb-row">${[0, 1, 2].map(c => {
    // the living stand on top of the fallen if they share a square
    const here = state.monsters.filter(m => (m.row === 'back' ? 'back' : 'front') === row && (m.sub || 0) === sub && m.col === c);
    const at = here.find(m => m.hp > 0) || here.find(phasing);
    const gas = z[`${row}:${sub}:${c}`];
    const charm = Object.entries(state.charmSpots || {}).find(([id, p]) => p.row === row && p.sub === sub && p.col === c && hero(id) && hero(id).charmed && !hero(id).dead);
    const info = !charm && at && at.hp > 0 && foeViewDef(at.name) ? `<button class="info-btn foe-info" data-action="foeCard" data-id="${at.id}" aria-label="Open ${escA(at.name)}'s card: dice and what each face does">i</button>` : '';
    const body = (charm ? charmedHtml(hero(charm[0])) : at && at.hp > 0 ? monsterHtml(at) : at ? monsterHtml(at) : '') + info;
    const mv = foeMoveOk(row, sub, c, bands);
    return `<div class="eb-cell ${GRASS(k++)}${gas ? ' has-gas' : ''}">${mv ? `<button class="eb-move" data-action="foeMoveHere" data-id="${row}:${sub}:${c}" aria-label="Move here"><span>${gas ? '☠' : '▼'}</span></button>` : ''}${gas ? `<i class="gas"></i><i class="gas g2"></i><span class="gas-n" title="Poison: ${gas} damage each turn to whoever stands here">☠${gas}</span>` : ''}${body}</div>`;
  }).join('')}</div>`);
  // A column attack picks a lane: three tall glowing strips over the board.
  const h = hero(state.selected);
  let lanes = '';
  if (state.phase === 'assign' && !state.rolling && !state.anim && usable(h) && colAttack(h)) {
    lanes = `<div class="eb-lanes">${[0, 1, 2].map(c => {
      const ok = livingMonsters().some(m => m.col === c);
      return `<button class="eb-lane${ok ? '' : ' is-off'}" data-action="hitcol" data-id="${c}" ${ok ? '' : 'disabled'} aria-label="Hit column ${c + 1}"><span>▼</span></button>`;
    }).join('')}</div>`;
  }
  return rows.join('') + lanes;
}
// Between stops: walk on. A choice gets a popup once the street has slid to the new stop.
let walkTimer = 0;
function walkOn() {
  clearTimeout(walkTimer);
  if (INSTANT || state.choosing || state.actStart || state.screen !== 'map' || state.phase !== 'map' || state.intro || state.cine) return; // choosing: the popup is up, don't re-open it every 250 ms
  // v136: the Team screen (e.g. placing the Head of Labor) counts too. It didn't, so the map walked on by itself and
  // re-entered the step: a second wheel, a second encounter, and the route skipped ahead.
  const busy = () => state.lukeTalk || state.arenaPick || state.snoopo || state.tycine || state.jacha || state.notice || state.team || state.typhoonAsk || (storyOn() && storyEntered === state.step) || document.querySelector('.place-card, .rt-wipe, .ex-wheel, .as-sel, .evs-white'); // a scene of its own is up
  const opts = nextOptions(), step = state.step;
  const wait = Math.max(0, (state.walkUntil || 0) - performance.now());
  walkTimer = setTimeout(() => {
    if (state.screen !== 'map' || state.phase !== 'map' || state.step !== step || state.actStart || busy()) return;
    $('pano').classList.remove('is-walking');
    if (opts.length === 1) return chooseStop(opts[0]);
    state.choosing = true; render();
  }, wait + 250);
}
function stopPopupHtml() {
  if (state.screen !== 'map' || state.phase !== 'map' || !state.choosing) return '';
  const opts = nextOptions();
  return `<div class="stop-pop"><div class="panel ornate">
    <h3>Where to next?</h3>
    <div class="stop-cards n${opts.length}">${opts.map(stopCard).join('')}</div>
    ${state.skipMid ? '<p class="hint">The Snoopo Brothers will drive you past the mid boss.</p>' : ''}
  </div></div>`;
}

// New run: the screen splits three ways, one hero per slanted panel. Picking one sweeps the other two away
// and the chosen one fills the screen with a flash, then the book opens.
function startHtml() {
  const cards = (state.startChoice || []).map((k, i) => {
    const d = HEROES[k], lv = d.levels[1], pic = d.card || (Array.isArray(d.portrait) ? d.portrait[0] : d.portrait);
    const cls = state.picked ? (state.picked === k ? 'is-chosen' : 'is-gone') : '';
    return `<button class="start-pick ${cls}" style="--hc:${d.color};--i:${i}" data-action="pickStarter" data-id="${k}" ${state.picked ? 'disabled' : ''}>
      <span class="sp-in">${pic ? `<img class="art" src="${art(pic)}" alt="">` : ''}</span>
      <div class="info"><b>${d.fullName || d.name}</b><span>${d.role}</span><em>♥${lv.hp} · ${lv.die}</em></div>
    </button>`;
  }).join('');
  return `<div class="start-screen ${state.picked ? 'has-pick' : ''}"><div class="sp-phone">
    <h2>Choose your hero</h2><p>Two Ladian guards will join whoever you pick.</p>
    <div class="start-picks">${cards}</div>
    <button class="sp-back" data-action="title">◂ Back</button>
    </div>${state.picked ? '<div class="sp-flash"></div>' : ''}</div>`;
}

// ---------- title screen (v108, user: D&D, dice and spells, spinning dice, a hero in front, better organized) ----------
// A hero steps out of a turning magic circle, their own dice spin around them, sparks rise. A new hero each visit.
// Menu: Continue / New Run up top; then four tiles that each go somewhere different: Collection, Rules, Test Mode, Settings.
// (Heroes used to be its own item, but it opened the Collection's Heroes drawer: it lives there now.)
function titleHero() {
  const list = Object.keys(HEROES).filter(k => HEROES[k].category === 'Hero' && HEROES[k].card && HEROES[k].levels[1]);
  if (!state.titleHero || !list.includes(state.titleHero)) state.titleHero = pick(list.length ? list : ['laedina']);
  return state.titleHero;
}
function titleCube(sides, style, i) {
  const faces = sides.slice(0, 6).map((sd, k) => `<i class="tc-f f${[1, 3, 0, 2, 4, 5][k]}"><img src="${art(faceArt(sd, style) || 'art/dice/blank.png')}" alt=""></i>`).join('');
  return `<div class="tc-wrap c${i}"><div class="tc">${faces}</div></div>`;
}
function titleHtml() {
  const canContinue = (state.heroes.length && !['lost', 'victory'].includes(state.phase)) || hasSave();
  const k = titleHero(), d = HEROES[k], lv = d.levels[1];
  // three dice: the hero's own, and two more heroes' dice tumbling further back
  // only six-sided dice spin as cubes (a d10 hero's faces on a cube looked wrong, user v109)
  const d6 = x => HEROES[x].levels[1] && HEROES[x].levels[1].die === 'd6';
  const others = shuffle(Object.keys(HEROES).filter(x => x !== k && HEROES[x].category === 'Hero' && d6(x))).slice(0, d6(k) ? 2 : 3);
  const cubes = [...(d6(k) ? [k] : []), ...others].map((x, i) => titleCube(HEROES[x].levels[1].sides, HEROES[x].dieStyle, i)).join('');
  const sparks = Array.from({ length: 16 }, (_, i) => `<i class="ts-spark" style="--x:${(i * 37) % 100}%;--d:${4 + (i * 7) % 5}s;--w:-${(i * 1.3) % 6}s;--s:${0.6 + (i % 3) * 0.3}"></i>`).join('');
  const tile = (action, sprite, label, sub) => `<button class="tt-tile" data-action="${action}">${icon(sprite)}<b>${label}</b><span>${sub}</span></button>`;
  return `<div class="title-screen ts2" style="--hc:${d.color || '#d9a646'}">
    <div class="ts-sky"><img src="${art('art/intro/void.jpg')}" alt=""></div>
    <svg class="ts-circle" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="currentColor">
      <circle cx="100" cy="100" r="96" stroke-width="1.2"/><circle cx="100" cy="100" r="88" stroke-width=".6" stroke-dasharray="2 4"/>
      <circle cx="100" cy="100" r="62" stroke-width="1"/><polygon points="100,12 176,144 24,144" stroke-width=".9"/><polygon points="100,188 24,56 176,56" stroke-width=".9"/>
      ${Array.from({ length: 24 }, (_, i) => { const a = i * 15 * Math.PI / 180; return `<line x1="${100 + 88 * Math.cos(a)}" y1="${100 + 88 * Math.sin(a)}" x2="${100 + 96 * Math.cos(a)}" y2="${100 + 96 * Math.sin(a)}" stroke-width="1"/>`; }).join('')}
    </g></svg>
    <div class="ts-hero"><img src="${art(d.card)}" alt="${escA(d.fullName || d.name)}"></div>
    <div class="ts-dice">${cubes}</div>
    <div class="ts-sparks">${sparks}</div>
    ${fsBtn()}
    <div class="ts-top">
      <div class="title-banner">${D20}</div>
      <h1 class="logo ts-logo">LadianDice</h1>
      <p class="ts-who">${escA(d.fullName || d.name)}</p>
    </div>
    <nav class="ts-menu">
      ${canContinue ? `<button class="tt-big is-main" data-action="continue">${icon('play')}<span>Continue Run</span></button>` : ''}
      <button class="tt-big${canContinue ? '' : ' is-main'}" data-action="restart">${icon('swords')}<span>New Run</span></button>
      <div class="tt-grid">
        ${tile('collection', 'book', 'Collection', 'Heroes, pawns, enemies, items')}
        ${tile('rules', 'question', 'Rules', 'The board and keywords')}
        ${tile('test', 'die', 'Test Lab', 'Fights, events, boards, items')}
        ${tile('settings', 'gear', 'Settings', 'Dice speed, sound, save')}
      </div>
    </nav>
  </div>`;
}
function screenHtml() {
  if (state.screen === 'start') return startHtml();
  if (state.screen === 'title') return titleHtml();
  if (state.screen === 'map') return stopPopupHtml();
  if (state.screen === 'test') return testScreenHtml();
  if (state.screen === 'heroes') {
    const cards = Object.entries(HEROES).filter(([, d]) => d.levels[1] && !d.group).map(([k, d]) => `
      <button class="gallery-card frame-sm" data-action="viewHero" data-id="${k}">${portraitHtml(previewMember(k))}<b>${d.name}</b><span>${d.category === 'Hero' ? d.role : d.category}</span></button>`).join('');
    return `<div class="sub-screen"><h2 class="sub-title">Heroes</h2><div class="gallery">${cards}${sgeGalleryCard()}</div><button class="btn" data-action="back">Back</button></div>`;
  }
  if (state.screen === 'sge') return sgePageHtml();
  if (state.screen === 'district') return districtHtml();
  if (state.screen === 'collection') return collectionHtml();
  if (state.screen === 'settings') {
    return `<div class="sub-screen"><h2 class="sub-title">Settings</h2>
      <div class="setting frame-sm"><span>Dice speed</span><button class="btn small" data-action="speed">${Tray.speedLabel()}</button></div>
      <div class="setting frame-sm"><span>Sound</span><button class="btn small" data-action="sound">${Sfx.on ? 'On' : 'Off'}</button></div>
      <div class="setting frame-sm"><span>Fullscreen</span><button class="btn small" data-action="fullscreen">${fsEl() ? 'On' : 'Off'}</button></div>
      <div class="setting frame-sm"><span>Fight look</span><button class="btn small" data-action="fightLook">${fightLook() === 'field' ? 'Open field' : 'Old table'}</button></div>
      <div class="setting frame-sm"><span>Hero art</span><button class="btn small" data-action="heroArtSet">${preL16() ? 'Pre-Ladian 16' : 'Ladian 16'}</button></div>
      <div class="setting frame-sm"><span>Saved run</span><button class="btn small" data-action="erase" ${hasSave() ? '' : 'disabled'}>Erase</button></div>
      <button class="btn" data-action="back">Back</button></div>`;
  }
  return '';
}

// The encyclopedia, as a cabinet with four drawers: Heroes | Pawns | Enemies | Items (events tucked under Enemies).
const COL_TABS = [['heroes', 'Heroes', 'people'], ['pawns', 'Pawns', 'die'], ['enemies', 'Enemies', 'swords'], ['items', 'Items', 'potion'], ['teams', 'Teams', 'book'], ['anims', 'Anims', 'star']];
// The animation archive: every big animation, one tap from playing, with a made-up scenario so you never have to roll for it.
const ANIMS = [
  { id: 'stentor', group: 'Ultimates', name: 'Stentor suit-up', note: 'One of the duo hits the blue button: full portrait, "For my homeland...", smoke, the suit.', pic: 'art/monsters/stentor_l2.jpg' },
  { id: 'snoopo_zaza', group: 'Events', name: 'The Snoopo Brothers send Team Zaza', note: 'After a failed escort: they call in Vod Blod, Vestia and Bianca. Preview: no fight.', pic: 'art/zaza/bianca.jpg' },
  { id: 'snoopo', group: 'Events', name: "The Snoopo Brothers' contract", note: 'Brogo and Droggo roll in, tip you 5 gold and offer a job. Preview: no gold, no fight.', pic: 'art/snoopo/brothers.jpg' },
  { id: 'jacha', group: 'Events', name: "N. Jacha's Secret Emporium", note: 'He walks up out of the rain, then opens his briefcase. Preview: buying costs nothing.', pic: 'art/jacha/face.jpg' },
  { id: 'aelita_special', group: "Aelita Braum's District", name: 'Aelita calls a special worker', note: 'Her Summon side lands on the 50%: Owa, Kaho or Mano (random).', pic: 'art/cards/aelita_call.jpg' },
  { id: 'aelita_normal', group: "Aelita Braum's District", name: 'Aelita calls a normal worker', note: 'A Bouncer, Hostess or Teller. Less fluff.', pic: 'art/cards/district_bar.jpg' },
  { id: 'sge_normal', group: 'Laedina Lolar', name: 'Recruit SGE member', note: 'A normal SGE pull from the palace.', pic: 'art/cards/sge_palace.jpg' },
  { id: 'sge_special', group: 'Laedina Lolar', name: 'Recruit SGE member: special', note: 'The rare pull, forced.', pic: 'art/cards/sge_palace.jpg' },
  { id: 'necro', group: 'Edgar', name: 'Necromancy: a skeleton', note: 'The common pull. Cemetery, the dig, then what crawls out.', pic: 'art/cards/edgar_digs.jpg' },
  { id: 'necro_foe', group: 'Edgar', name: 'Necromancy: a fallen enemy', note: 'A random enemy pawn, turned.', pic: 'art/cards/cemetery.jpg' },
  { id: 'necro_rare', group: 'Edgar', name: 'Necromancy: the rare pull', note: 'A hero, special pawn or special enemy: the big portrait.', pic: 'art/cards/edgar_digs.jpg' },
  { id: 'book', group: 'Run intro', name: 'The DnT book', note: 'Plays after you pick your first hero.', pic: 'art/intro/book.png' },
  ...ACTS.map(a => ({ id: 'act' + a.act, group: 'Run intro', name: `Act ${ROMAN[a.act]} intro`, note: `${a.area}: ${a.subtitle}. Comic, then the title card.`, pic: 'art/intro/act1_comic.jpg' })),
  ...ACTS.map(a => ({ id: 'title' + a.act, group: 'Run intro', name: `Act ${ROMAN[a.act]} title card`, note: 'The title card alone.', pic: 'art/intro/void.jpg' })),
];
function animsHtml() {
  const groups = [...new Set(ANIMS.map(a => a.group))];
  return `<p class="muted col-note">Tap one to play it. Each sets up its own scene, so nothing needs to be rolled.</p>` + groups.map(g => `<div class="bag-label">${g}</div><div class="anim-list">${ANIMS.filter(a => a.group === g).map(a => {
    const pic = typeof a.pic === 'function' ? a.pic() : a.pic;
    return `<button class="anim-card frame-sm" data-action="playAnim" data-id="${a.id}">${pic ? `<span class="anim-pic"><img src="${art(pic)}" alt=""></span>` : ''}<span class="anim-play">▶</span><b>${a.name}</b><span class="muted">${a.note}</span></button>`;
  }).join('')}</div>`).join('');
}
async function playAnim(id) {
  if (state.anim) return;
  state.anim = true;
  try {
    if (id === 'aelita_special' || id === 'aelita_normal') {
      const kind = id === 'aelita_special' ? pick(DISTRICT_SPECIALS) : pick(['District Bouncer', 'District Hostess', 'District Teller']);
      const saved = state.monsters; state.monsters = [];
      const w = makeMonster(MONSTERS.find(x => x.name === kind), 0, null, 1);
      state.monsters = saved;
      await districtCall(w);
    } else if (id.startsWith('necro')) {
      const tier = { necro: 'skeleton', necro_foe: 'foe', necro_rare: 'rare' }[id];
      const fake = { foe: [pick(MONSTERS.filter(m => m.type === 'Grunt' && MONSTER_DICE[m.name]))], rare: [pick([...MONSTERS.filter(m => m.type === 'Elite' && MONSTER_DICE[m.name]), ...HERO_POOL.map(k => ({ hero: k }))])] }[tier];
      const src = !fake ? null : fake[0].hero ? makeMember(fake[0].hero, 1, 'front') : { kind: fake[0].name, name: fake[0].name, type: fake[0].type, portrait: (DISTRICT.find(d => d.kind === fake[0].name) || {}).img || null };
      const r = raiseFrom(tier, src, { id: 'edgar', name: 'Edgar' });
      await graveCall(r, tier);
    } else if (id === 'sge_normal' || id === 'sge_special') {
      const pool = 'SGE';
      const list = (POOLS[pool] || []).map(p => p.key);
      const want = id === 'sge_special' ? list.filter(k => HEROES[k].category === 'Special pawn') : list.filter(k => HEROES[k].category !== 'Special pawn');
      const key = pick(want.length ? want : list);
      if (key) await summonShow(makeMember(key, 1, 'front'), null);
    } else if (id === 'book') await new Promise(done => Cine.book(done));
    else if (/^act\d/.test(id)) { const n = +id.slice(3); await new Promise(done => Cine.has(n) ? Cine.act(n, done) : Cine.title(n, done)); }
    else if (/^title\d/.test(id)) { const n = +id.slice(5); await new Promise(done => Cine.title(n, done)); }
    else if (id === 'stentor') await stentorUlt(pick(['Geopolitical', 'Stratosphere']), null, null);
    else if (id === 'jacha') { state.anim = false; await new Promise(done => openJacha({ preview: true, done })); }
    else if (id === 'snoopo_zaza') { state.anim = false; await new Promise(done => openZazaScene({ preview: true, done })); }
    else if (id === 'snoopo') { state.anim = false; await new Promise(done => openSnoopo({ preview: true, done })); }
  } finally { state.anim = false; render(); }
}
function heroShowcase() {
  const list = Object.entries(HEROES).filter(([, d]) => d.category === 'Hero' && d.levels[1]);
  return `<div class="hero-show">${list.map(([k, d], i) => {
    const lv = d.levels[1], pic = d.card || (Array.isArray(d.portrait) ? d.portrait[0] : d.portrait);
    const faces = lv.sides.map(sd => { const f = faceArt(sd, d.dieStyle); return f ? `<img src="${art(f)}" alt="">` : ''; }).join('');
    return `<button class="hs-card" data-action="viewHero" data-id="${k}" style="--pc:${d.color};--i:${i}">
      <span class="hs-art">${pic ? `<img src="${art(pic)}" alt="">` : ''}</span>
      <span class="hs-shine"></span>
      <span class="hs-top"><i class="hs-die">${lv.die}</i><i class="hs-hp">${hearts(lv.hp, lv.hp)}</i></span>
      <span class="hs-foot">
        <b class="hs-name">${d.fullName || d.name}</b>
        <span class="hs-role">${d.role || ''}</span>
        ${d.ultimate ? `<span class="hs-ult">Ultimate · ${d.ultimate}</span>` : ''}
        <span class="hs-faces">${faces}</span>
      </span>
    </button>`;
  }).join('')}</div>`;
}
function collectionHtml() {
  let tab = state.colTab || 'heroes';
  if (!COL_TABS.some(t => t[0] === tab)) tab = 'heroes';
  const tabs = COL_TABS.map(([t, label, ic]) => `<button class="col-tab ${t === tab ? 'is-on' : ''}" data-action="colTab" data-id="${t}">${icon(ic)}<span>${label}</span></button>`).join('');
  let body = '';
  if (tab === 'heroes') body = heroShowcase();
  if (tab === 'pawns') {
    const pawns = Object.entries(HEROES).filter(([, d]) => d.category !== 'Hero' && d.levels[1] && !d.group);
    const sp = pawns.filter(([, d]) => d.category === 'Special pawn'), pl = pawns.filter(([, d]) => d.category !== 'Special pawn');
    body = `<div class="col-sec">Special pawns</div><p class="muted col-note">Rare recruits with a face and a story. Tap one for its card, then the picture to look closer.</p>
      <div class="ct-grid">${sp.map(([k, d], i) => colTile(k, d, i)).join('')}</div>
      <div class="col-sec">Pawns</div><p class="muted col-note">The rank and file. Groups open their own page.</p>
      <div class="ct-grid">${sgeGalleryCard()}${pl.map(([k, d], i) => colTile(k, d, i + sp.length + 1)).join('')}</div>`;
  }
  if (tab === 'enemies') {
    const sections = [];
    for (const act of ACTS) {
      const mine = MONSTERS.filter(m => m.act === act.act);
      const crewNames = new Set(Object.keys(MONSTER_DICE).filter(n => n !== 'Luke Simitar' && !PINK_DICE.has(n)));
      const elites = mine.filter(m => !m.group && m.type === 'Elite' && m.name !== 'Luke Simitar');
      const groupNames = [...new Set(mine.map(m => m.group).filter(g => g && g !== act.midBoss && g !== act.boss && g !== 'Team Zaza' && g !== 'Aelita'))];
      const pct = v => `${Math.round(v * 100)}%`;
      const encs = ENCOUNTERS.filter(e => e.act === act.act);
      const blocks = [
        ['Street crews', 'The random small fights. Each fight rolls one crew that fits it.', mine.filter(m => crewNames.has(m.name))],
        ['Luke Simitar', 'A one-off. He belongs to this act only.', mine.filter(m => m.name === 'Luke Simitar')],
        ['Elites', 'Named loners who sometimes tag along with a crew.', elites],
        ["Aelita Braum's District", 'A rare fight that replaces the last small fight before the mid boss. Tap the District card for all her workers.', mine.filter(m => m.name === 'Aelita Braum')],
        ...groupNames.map(g => [`Group: ${g}`, 'A whole gang that can replace a small fight.', monstersInGroup(g)]),
        ['Mid boss fight', 'Always there, right after the first five stops.', monstersInGroup(act.midBoss)],
        ['Final boss fight', 'Always the last fight of the act.', monstersInGroup(act.boss)],
        ['Event fight: Team Zaza', 'Blue Skirt Sena\'s event, or the Snoopo Brothers\' revenge after the mid boss (if their horse died on your escort).', monstersInGroup('Team Zaza')],
        // v140 (user: "new characters don't have cards"): the arena fighters and the Snoopo escort's assassin
        ...(act.act === 1 ? [['The Arena', 'LadTown\'s arena: 1v1 and 2v2 matches.', MONSTERS.filter(m => m.act === '-' && typeof ARENA_SOLO !== 'undefined' && ARENA_SOLO.includes(m.name))],
          ['Event fight: the Snoopo escort', 'The company that hunts the Snoopo Brothers\' horse.', MONSTERS.filter(m => m.name === 'Criminal (Assassin)')]] : []),
      ].filter(b => b[2].length);
      // When each kind turns up, in words.
      const when = m => {
        if (m.name === 'Aelita Braum') return `Once per run at most. When the act starts, the run rolls a ${pct(AELITA.showChance)} chance that she's in it. If she is, she's always small fight ${AELITA.fight}: the last fight before the mid boss (Luke never takes that slot). She starts in the back row behind ${AELITA.guards} District Workers (Bouncers or Hostesses). Her Summon calls one more each time: ${pct(AELITA.specialChance)} a special worker (Owa Betsy, Kaho Byuabu or Mano Shishi, each once per fight), else a normal one. The test: kill her from range before her District grows.`;
        if (m.name === 'Luke Simitar') return `Once per run at most. When the act starts, the run rolls a ${pct(LUKE.showChance)} chance that he's in it, and in which small fight (${LUKE.fights.join(', ')}). He brings 2 random thugs from the street crews. Beat him and he's tracked: from then on each shop has a ${pct(HIRE.chance)} chance to hire him out (${HIRE.price} gold) as a Special pawn.`;
        if (crewNames.has(m.name)) {
          const crews = SQUADS.filter(q => q.act === act.act && q.members.includes(m.name) && !q.members.includes('Luke Simitar'));
          return `In ${crews.map(q => `<i>${q.name}</i> (fight ${q.from === q.to ? q.from : q.from + '-' + q.to}${q.members.filter(x => x === m.name).length > 1 ? ', ×2' : ''})`).join(', ')}. Also one of the thugs in Luke's gang. Met at most 3 times per run.`;
        }
        if (elites.includes(m)) return `Tags along with a crew of 2, or any crew in fights 4-5. Chance per fight: ${encs.map(e => `fight ${e.fight} ${pct(e.elite)}`).join(', ')}.`;
        if (m.group === act.midBoss) return 'Always, as the mid boss fight. The Snoopo Brothers\' ride can skip it.';
        if (m.group === act.boss) return 'Always, as the final boss fight.';
        if (m.group === 'Team Zaza') return 'Through Blue Skirt Sena\'s event, or after the mid boss if the Snoopo Brothers\' horse died on your watch.';
        if (typeof ARENA_SOLO !== 'undefined' && ARENA_SOLO.includes(m.name)) return `In the Arena: one of the 1v1 opponents${ARENA_PAIRS().some(p => p.includes(m.name)) ? ', and part of a 2v2 pair' : ''}.`;
        if (m.name === 'Criminal (Assassin)') return 'Only in the Snoopo escort, behind two criminals. He throws his vials at the horse.';
        if (m.group) return `With the whole ${m.group} group. Instead of a crew: ${encs.filter(e => e.group).map(e => `fight ${e.fight} ${pct(e.group)}`).join(', ')}.`;
        return '';
      };
      const dice = sides => `<div class="foe-dice">${sides.map(sd => `<img src="${art(foeFaceArt(sd))}" alt="${sd.action} ${sd.value || ''}" title="${sd.action}${sd.value ? ' ' + sd.value : ''}">`).join('')}</div>`;
      const ranks = m => {
        if (!MONSTER_DICE[m.name]) return `<div class="foe-var"><span class="muted">Die: ${m.die}${m.mods[0] ? (m.mods[0].value > 0 ? '+' : '') + m.mods[0].value : ''}, the number is the damage. No ranks yet.</span></div>`;
        if (m.name === 'Luke Simitar') return `<div class="foe-var"><b>Only rank</b>${dice(foeSides(m.name, 1))}</div>`;
        if (PINK_DICE.has(m.name)) return `<div class="foe-var"><b>Only rank</b> <span class="muted">Aelita's charm (passive): one of your stones fights for her each turn. Summon: a District Worker joins.</span>${dice(foeSides(m.name, 1))}</div>
          <div class="ct-grid is-one">${colTile('district', { name: 'District Workers', color: '#c23a86', card: 'art/cards/district_logo.jpg' }, 0, { action: 'data-action="district"', sub: 'Her 3 specials and 12 workers' })}</div>`;
        return [1, 2, 3].map(r => { const R = MONSTER_RANKS[r]; const lo = Math.round(m.hpMin * R.hp), hi = Math.round(m.hpMax * R.hp);
          return `<div class="foe-var"><b>${'▲'.repeat(r - 1) || '•'} Rank ${'I'.repeat(r)}</b> <span class="muted">${lo}-${hi} HP${r === 1 ? ', first meeting' : r === 2 ? ', 2nd meeting' : ', 3rd meeting'}</span>${dice(foeSides(m.name, r))}</div>`; }).join('');
      };
      const card = m => {
        const key = foeViewDef(m.name), small = (DISTRICT.find(d => d.kind === m.name && d.name === m.name) || {}).img || MONSTER_ART[m.name.toLowerCase()] || null;
        const big = MONSTER_CARDS[m.name.toLowerCase()] || DISTRICT_CARDS[m.name] || null, pic = big || small;
        const open = key ? `data-action="viewHero" data-id="${key}"` : pic ? zoomA(pic, m.name) : '';
        return `<li class="foe-card" style="--pc:${MONSTER_COLORS[m.type] || MONSTER_COLORS.Grunt}">
        <button class="foe-pic${big ? '' : ' is-square'}" ${open} aria-label="Open ${escA(m.name)}">${pic ? `<img src="${art(pic)}" alt="">` : `<span class="ct-letter">${m.name[0]}</span>`}</button>
        <div class="foe-body"><div class="foe-top"><b>${m.name}</b> <span class="type-tag t-${keyOf(m.type)}">${m.type}</span></div>
          <div class="foe-stats">${m.role ? m.role + ' · ' : ''}${m.row} row · ${m.hpMin === m.hpMax ? m.hpMin : m.hpMin + '-' + m.hpMax} HP</div>
          ${m.notes ? `<div class="muted foe-notes">${m.notes}</div>` : ''}
          ${MONSTER_DICE[m.name] ? dice(foeSides(m.name, 1)) : ''}
          <details class="foe-more"><summary>When and ranks</summary><div class="foe-when"><b>Encounter:</b> ${when(m)}</div>${ranks(m)}</details></div></li>`;
      };
      sections.push(`<h3 class="col-h">Act ${ROMAN[act.act]} · ${act.area}: <i>${act.subtitle}</i></h3><p class="muted col-note">Everything below belongs to ${act.subtitle}. Another version of Act ${ROMAN[act.act]} would bring its own enemies.</p>`
        + blocks.map(([t, sub, list]) => `<div class="col-sec">${t}</div><p class="muted col-note">${sub}</p><ul class="foe-list">${list.map(card).join('')}</ul>`).join(''));
    }
    const old = MONSTERS.filter(m => m.act === '-');
    if (old.length) sections.push(`<details><summary class="bag-label">Old test monsters</summary><ul class="bag">${old.map(enemyRow).join('')}</ul></details>`);
    const events = ACTS.map(act => `<ul class="bag">${EVENT_DEFS.filter(e => e.act === act.act).map(e => `<li class="bag-item event-row"><div class="event-thumb">${eventPic(e.id)}</div><div class="bag-text"><b>${e.who}</b> <span class="muted">${e.title}</span><br><span class="muted">${e.text}</span><br><span class="choice-list">${e.choices.map(c => `▸ ${c}`).join('<br>')}</span></div></li>`).join('')}</ul>`).join('');
    sections.push(`<details><summary class="bag-label">Events</summary>${events}</details>`);
    body = sections.join('');
  }
  if (tab === 'teams') body = teamsHtml();
  if (tab === 'anims') body = animsHtml();
  if (tab === 'items') {
    // v142: an item that comes in several versions (one per side) shows once, as its family
    const fams = typeof FAMILY_OF !== 'undefined' ? Object.values(FAMILY_OF).filter(f => f.keys.some(k => !NO_DROP.has(k))).map(f => f.keys.length > 1 ? { name: f.name, rarity: f.rarity, icon: f.icon, desc: f.text, kind: 'Equip' } : { ...ITEMS[f.keys[0]], kind: 'Equip' }) : Object.values(ITEMS).map(i => ({ ...i, kind: 'Equip' }));
    const all = [...fams, ...Object.values(CONSUMABLES).map(c => ({ ...c, kind: 'Consumable' }))];
    body = Object.keys(RARITY).map(r => `<div class="bag-label" style="color:${RARITY[r].color}">${r} · ${RARITY[r].price} gold</div><ul class="bag">${all.filter(i => i.rarity === r).map(i => `<li class="bag-item rar" style="--rar:${RARITY[r].color}"><div class="bag-icon">${icon(i.icon)}</div><div class="bag-text"><b>${i.name}</b> <span class="muted">${i.kind}</span><br><span class="muted">${i.desc}</span></div></li>`).join('')}</ul>`).join('');
  }
  return `<div class="sub-screen col-screen"><h2 class="sub-title">Collection</h2><nav class="col-tabs drawers">${tabs}</nav><div class="drawer" data-tab="${tab}">${body}</div><button class="btn" data-action="back">Back</button></div>`;
}
function enemyRow(m) {
  const pic = portraitHtml({ name: m.name, color: MONSTER_COLORS[m.type] || MONSTER_COLORS.Grunt, kind: 'is-monster', portrait: MONSTER_ART[m.name.toLowerCase()] || null });
  const bonus = m.mods.length ? (m.mods[0].value > 0 ? '+' : '') + m.mods[0].value : '';
  return `<li class="bag-item enemy-row">${pic}<div class="bag-text"><b>${m.name}</b> <span class="type-tag t-${keyOf(m.type)}">${m.type}</span><br>
    <span class="muted">${m.role ? m.role + ' · ' : ''}${m.row} row · ${m.hpMin}-${m.hpMax} HP · ${m.die}${MONSTER_DICE[m.name] ? '' : bonus}</span><br><span class="muted">${m.notes || ''}</span>
    ${MONSTER_DICE[m.name] ? `<div class="foe-dice">${foeSides(m.name).map(sd => `<img src="${art(foeFaceArt(sd))}" alt="${sd.action} ${sd.value || ''}" title="${sd.action}${sd.value ? ' ' + sd.value : ''}">`).join('')}</div>` : ''}</div></li>`;
}

const partyCellEl = k => { const [r, p] = k.split(':'); const row = document.querySelector(`.party .row[data-g="${ROWS.indexOf(r)}"]`); return row && row.children[Number(p)]; };
// The squares of your board an area intent covers (null for a single-target one). Poison aims at a square, so it's here too.
function aoeCells(m) {
  const r = m.intent && m.intent.roll, fa = foeAct(r);
  if (!r || m.confused || m.stunned || willFlee(m)) return null;
  const all = () => new Set(ROWS.flatMap(row => Array.from({ length: ROW_SIZE }, (_, p) => `${row}:${p}`)));
  if (r.action === 'Gas' || (fa.attack && fa.all)) return all();
  if (r.action === 'Poison') return m.intent.cell && !poisonTargeted(r) ? new Set([m.intent.cell]) : null;
  if (!fa.attack) return null;
  const t = hero(m.intent.targetId);
  if (fa.row) { const row = m.intent.row || (t ? t.row : 'front'); return new Set(Array.from({ length: ROW_SIZE }, (_, p) => `${row}:${p}`)); }
  if (fa.col) { const at = areaAnchor(m); return at ? new Set(ROWS.map(r => `${r}:${at.pos}`)) : null; } // v144 Slash 1x3
  if (fa.area) { const at = areaAnchor(m); return at ? areaCells(at, fa.area) : null; }
  return null;
}
// Dotted line from each monster to whoever it's going to hit.
// v134e (user: "more pixely and retro"): arrows run in square steps on a 4px grid: down, across, down.
function aimStep(x1, y1, x2, y2) {
  const g = v => Math.round(v / 4) * 4;
  x1 = g(x1); y1 = g(y1); x2 = g(x2); y2 = g(y2);
  if (Math.abs(x2 - x1) < 6) return `M${x1},${y1} V${y2}`;
  const ym = g(y2 > y1 ? y1 + Math.min(24, (y2 - y1) / 2) : Math.min(y1, y2) - 16);
  return `M${x1},${y1} V${ym} H${x2} V${y2}`;
}
function drawAims() {
  if (placingOn()) { $('aims').innerHTML = ''; return; } // placing the newcomer: nothing else on top of the seat
  const svg = $('aims');
  const box = $app.getBoundingClientRect();
  svg.setAttribute('width', box.width);
  svg.setAttribute('height', $app.scrollHeight);
  if (state.phase === 'formation' || state.phase === 'won' || state.phase === 'lost') { svg.innerHTML = ''; return; }
  const paths = [], zones = [];
  // v135 Arena: the sides face each other, so arrows leave the die sideways, step through the gap and come in at the face.
  let lane = 0;
  const sideStep = (a, b, foe) => {
    const g = v => Math.round(v / 4) * 4;
    const x1 = g((foe ? a.left : a.right) - box.left), y1 = g(a.top + a.height / 2 - box.top);
    const x2 = g((foe ? b.right + 6 : b.left - 6) - box.left), y2 = g(b.top + Math.min(b.height * .14, 28) - box.top);
    const xm = g((x1 + x2) / 2 + (lane++ % 3 - 1) * 6); // two arrows never share the same lane
    return `M${x1},${y1} H${xm} V${y2} H${x2}`;
  };
  if (arenaVs()) {
    for (const m of state.monsters) {
      if (!aimVisible(m) || !(isFoeAttack(m.intent.roll) || foeAct(m.intent.roll).aims)) continue;
      const from = document.querySelector(`[data-die="${m.id}"]`), area = !!aoeCells(m), tox = ['Poison', 'Gas'].includes(m.intent.roll.action);
      const ids = hitsOf(m).length ? [...new Set(hitsOf(m).map(x => x.hero.id))] : [m.intent.targetId];
      for (const id of ids) {
        const to = document.querySelector(`[data-unit="${id}"] .portrait`); if (!from || !to) continue;
        const cls = tox ? 'is-tox' : area ? 'is-aoe' : m.intent.roll.action === 'Seduce' ? 'is-seduce' : '';
        paths.push(`<path data-foe="${m.id}"${cls ? ` class="${cls}"` : ''} d="${sideStep(from.getBoundingClientRect(), to.getBoundingClientRect(), true)}" />`);
      }
    }
  }
  for (const m of arenaVs() ? [] : state.monsters) {
    if (!aimVisible(m)) continue;
    // Area attacks (user, v98): a yellow arrow and a yellow box over every square they hit
    const cells = aoeCells(m);
    if (cells) {
      const from = document.querySelector(`[data-die="${m.id}"]`), rs = [...cells].map(partyCellEl).filter(Boolean).map(e => e.getBoundingClientRect());
      if (!from || !rs.length) continue;
      const L = Math.min(...rs.map(r => r.left)) - box.left, T = Math.min(...rs.map(r => r.top)) - box.top, R = Math.max(...rs.map(r => r.right)) - box.left, B = Math.max(...rs.map(r => r.bottom)) - box.top;
      const tox = ['Poison', 'Gas'].includes(m.intent.roll.action); // poison is green, other areas yellow
      zones.push(`<rect data-foe="${m.id}"${tox ? ' class="is-tox"' : ''} x="${L + 2}" y="${T + 2}" width="${R - L - 4}" height="${B - T - 4}" rx="6" />`);
      const a = from.getBoundingClientRect(), x1 = a.left + a.width / 2 - box.left, y1 = a.bottom - box.top, x2 = (L + R) / 2, y2 = T;
      const bend = (x2 - x1) * 0.25;
      paths.push(`<path data-foe="${m.id}" class="${tox ? 'is-tox' : 'is-aoe'}" d="${aimStep(x1, y1, x2, y2 - 8)}" />`);
      continue;
    }
    if (!(isFoeAttack(m.intent.roll) || foeAct(m.intent.roll).aims)) continue;
    const from = document.querySelector(`[data-die="${m.id}"]`);
    const ids = hitsOf(m).length ? [...new Set(hitsOf(m).map(x => x.hero.id))] : [m.intent.targetId]; // v137: whoever really takes it (step in front of a Melee hit and it's yours)
    for (const id of ids) {
    const to = document.querySelector(`[data-unit="${id}"] .portrait`);
    if (!from || !to) continue;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), slab = (to.closest('[data-unit]') || to).getBoundingClientRect();
    const x1 = a.left + a.width / 2 - box.left, y1 = a.bottom - box.top;
    const x2 = b.left + b.width / 2 - box.left, y2 = slab.top + 8 - box.top; // v161: the head stops on the slab's top edge, clear of the name
    const bend = (x2 - x1) * 0.25;
    paths.push(`<path data-foe="${m.id}"${m.intent.roll.action === 'Seduce' ? ' class="is-seduce"' : m.intent.roll.action === 'Poison' ? ' class="is-tox"' : ''} d="${aimStep(x1, y1, x2, y2 - 6)}" />`);
    }
  }
  for (const h of livingHeroes().filter(x => x.charmed && !x.stunned && x.charmTarget && x.roll && !state.hidden.has(x.id))) {
    const from = document.querySelector(`[data-die="${h.id}"]`), to = document.querySelector(`[data-unit="${h.charmTarget}"] .portrait`);
    if (!from || !to) continue;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const x1 = a.left + a.width / 2 - box.left, y1 = a.bottom - box.top, x2 = b.left + b.width / 2 - box.left, y2 = b.top - box.top, bend = (x2 - x1) * 0.25;
    paths.push(`<path class="is-seduce" d="${aimStep(x1, y1, x2, y2 - 6)}" />`);
  }
  const px = 'M0,0 H1 V1 H2 V2 H3 V3 H4 V4 H3 V5 H2 V6 H1 V7 H0 Z'; // a pixel arrowhead (v134e)
  const head = (id, c) => `<marker id="${id}" viewBox="-0.5 -0.5 5 8" refX="3" refY="3.5" markerWidth="1.9" markerHeight="3" orient="auto-start-reverse"><path d="${px}" fill="${c}" stroke="#000" stroke-width=".45" shape-rendering="crispEdges"/></marker>`;
  svg.innerHTML = `<defs>${head('aim-head', '#e0483a')}${head('aim-head-aoe', '#ffd23a')}${head('aim-head-tox', '#7dff4a')}</defs>` +
    `<g class="aim-zones">${zones.join('')}</g><g class="aim-lines">${paths.join('')}</g>`;
}
window.addEventListener('resize', () => drawAims());

// ---------- drag and drop (formation) ----------
var drag = null, dragEndAt = 0; // var: render() reads it and can run before this line
$app.addEventListener('pointerdown', e => {
  const canMove = !!state.team || state.screen === 'test' || placingOn() || state.phase === 'formation' || state.screen === 'map' || (state.phase === 'intent' && !state.rolling && !state.using);
  if (!canMove || e.target.closest('.info-btn, .item-gem, .isock')) return;
  const el = e.target.closest('[data-drag]');
  if (el) { dropGhosts(); drag = { id: el.dataset.drag, el: el.dataset.drag === 'seat' ? el.querySelector('.pf-wrap') || el : el, x: e.clientX, y: e.clientY, ghost: null }; } // the seat: carry just the portrait
});
// the browser's own image drag (desktop) or long-press menu (phone) would steal the drag and cancel it
$app.addEventListener('dragstart', e => e.preventDefault());
$app.addEventListener('contextmenu', e => { if (e.target.closest('[data-drag]')) e.preventDefault(); });
// a drag the browser cancelled (touch scroll, finger left the page, tab switch) must never leave its card floating
function dropGhosts() { document.body.classList.remove('drag-item'); document.querySelectorAll('.drag-host').forEach(g => g.remove()); document.querySelectorAll('.drag-ghost').forEach(g => g.remove()); document.querySelectorAll('.is-over').forEach(c => c.classList.remove('is-over')); }
function cancelDrag() { if (!drag) return; const had = !!drag.ghost; drag = null; dropGhosts(); if (had) render(); }
window.addEventListener('pointercancel', cancelDrag);
window.addEventListener('blur', cancelDrag);
document.addEventListener('visibilitychange', () => { if (document.hidden) cancelDrag(); });
window.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    const r = drag.el.getBoundingClientRect();
    drag.ghost = drag.el.cloneNode(true);
    drag.ghost.classList.add('drag-ghost');
    Object.assign(drag.ghost.style, { width: r.width + 'px', height: r.height + 'px' });
    drag.dx = drag.x - r.left; drag.dy = drag.y - r.top;
    // v137 (user: the slab deformed while dragged): its styles depend on where it sits (".tb .tb-cell", ".board .party
    // .slot"), so the ghost rides inside invisible copies of its real parents and keeps exactly its look.
    let host = drag.ghost;
    for (let a = drag.el.parentElement; a && a !== document.body; a = a.parentElement) {
      if (!a.className || typeof a.className !== 'string') continue;
      const w = document.createElement('div'); w.className = a.className; w.style.setProperty('display', 'contents', 'important'); w.appendChild(host); host = w;
    }
    host.classList.add('drag-host');
    document.body.appendChild(host);
    drag.lx = e.clientX; drag.tilt = 0;
    if (drag.el.matches('.tb-cell, .slot, .monster, .pf-wrap')) { drag.ghost.classList.add('is-slab'); Sfx.knock && Sfx.knock(.5); }
    drag.el.classList.add('is-dragging');
    if (drag.id.startsWith('it:')) document.body.classList.add('drag-item'); // v138: empty sockets light up
  }
  e.preventDefault();
  // a heavy stone: lifted, and it leans a little the way you swing it (and settles back)
  drag.tilt = drag.tilt * .8 + Math.max(-7, Math.min(7, (e.clientX - drag.lx) * .6)) * .2; drag.lx = e.clientX;
  drag.ghost.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy - 6}px) rotate(${(drag.tilt - 1.5).toFixed(2)}deg) scale(1.06)`;
  document.querySelectorAll('.is-over').forEach(c => c.classList.remove('is-over'));
  const under = document.elementFromPoint(e.clientX, e.clientY);
  const cell = under && under.closest('[data-cell]');
  if (cell) cell.classList.add('is-over');
  drag.cell = cell ? cell.dataset.cell : null;
}, { passive: false });
window.addEventListener('pointerup', () => {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (!d.ghost) return; // just a tap: the click handler does it
  dropGhosts();
  if (d.ghost.classList.contains('is-slab') && d.cell) { Sfx.knock && Sfx.knock(1); setTimeout(() => { const el = document.querySelector(`[data-unit="${CSS.escape(String(d.id).replace(/^(tm|slot):/, ''))}"], .tb-cell[data-id="${CSS.escape(String(d.id).replace(/^tm:/, ''))}"]`); if (el) { el.classList.remove('is-thud'); void el.offsetWidth; el.classList.add('is-thud'); } }, 0); } // it lands with a thud
  dragEndAt = performance.now();
  if (d.id.startsWith('it:')) return itemDrop(d.id.slice(3), d.cell); // an item onto a hero or the spare grid
  if (d.id.startsWith('tm:')) { // the Team screen: a square, the platform, or the trash
    if (d.cell && d.cell.startsWith('tm:')) return teamDrop(d.id.slice(3), d.cell.slice(3));
    $('teamScr')._html = null; return render();
  }
  if (state.screen === 'test') { // the test board: drop on a square, or drag a placed unit off the board to remove it
    if (d.cell) testDrop(d.id, d.cell); else if (d.id.startsWith('slot:')) testRemove(d.id.slice(5));
    state.test.held = null; return render();
  }
  if (d.id === 'seat') { // the newcomer's seat: onto a square, or into the trash
    if (d.cell === 'trash') return placeTrash();
    if (d.cell && placingOn()) return placeHere(d.cell);
    return render();
  }
  if (placingOn()) return render(); // nobody else moves until the newcomer is placed
  if (d.cell) { const [row, pos] = d.cell.split(':'); moveTo(d.id, row, pos === 'any' ? 'any' : Number(pos)); }
  else render();
});

$app.addEventListener('click', e => {
  if (performance.now() - longPressAt < 500) { e.stopPropagation(); return; } // the long press already opened the card
  if (performance.now() - dragEndAt < 400 && e.target.closest('[data-cell]')) return; // the end of a drag isn't a tap
  const el = e.target.closest('[data-action], [data-stop]');
  if (!el || el.disabled || el.hasAttribute('data-stop')) return; // taps inside the bag panel don't close it
  const id = el.dataset.id;
  if (placingOn() && !['placeHere', 'placeKeep', 'placeTrash', 'card', 'closeCard', 'side', 'artOnly', 'settings', 'closeSettings'].includes(el.dataset.action)) return; // place the newcomer first
  if (state.anim || state.phase === 'enemy') { if (!['card', 'foeCard', 'closeCard', 'side', 'title'].includes(el.dataset.action)) return; }
  state.hits = {}; state.heals = {}; // old damage numbers shouldn't replay on every tap
  switch (el.dataset.action) {
    case 'swap': return swapRow(id);
    case 'fight': return startFight();
    case 'roll': if (state.arenaIntro) return; return rollParty();
    case 'card': state.ui = { card: id }; return render();
    case 'foeCard': state.ui = { foe: id }; return render();
    case 'closeCard': state.ui = null; return render();
    case 'artOnly': { // v137: tap the art to look closer
      const h = uiMember(); if (!h) return;
      const d = HEROES[h.hero] || {}, pic = h.card || d.card || h.portrait || (Array.isArray(d.portrait) ? d.portrait[0] : d.portrait);
      return pic ? openZoom(pic, h.pawn ? h.name : d.fullName || h.name) : undefined;
    }
    case 'side': state.ui = { ...state.ui, side: Number(id) }; return render();
    case 'bag': return openBag();
    case 'closeBag': return closeBag();
    case 'useItem': return startUsing(id);
    case 'use': return useItemOn(id);
    case 'cancel': return cancelUsing();
    case 'lock': return toggleLock(id);
    case 'reroll': return reroll();
    case 'done': return doneRolling();
    case 'tap': return tapHero(id);
    case 'move': return startMove();
    case 'moveHere': return moveHere(id);
    case 'placeHere': return placeHere(id);
    case 'placeKeep': return placeKeep();
    case 'placeTrash': return placeTrash();
    case 'deselect': return cancelSelect();
    case 'undo': return undo();
    case 'auto': return Bot.toggle();
    case 'hire': return hire();
    case 'sound': Sfx.toggle(); return render();
    case 'fullscreen': return toggleFullscreen();
    case 'heroArtSet': try { localStorage.setItem('ld-prel16', preL16() ? '0' : '1'); } catch (e) {} PRE_L16 = null; return render();
    case 'fightLook': try { localStorage.setItem('ld-fightlook', fightLook() === 'field' ? 'table' : 'field'); } catch (e) {} return render();
    case 'hit': return hitMonster(id);
    case 'hitCharm': return hitCharmed(id);
    case 'hitcol': return hitColumn(id);
    case 'end': return endTurn();
    case 'devKill': return devKill();
    case 'devBalance': return devBalance();
    case 'next': clearTimeout(vicTimer); state.goldPending = 0; return afterWin();
    case 'continue': return continueRun();
    case 'title': if (state.testMode) return leaveTest(); state.screen = 'title'; state.ui = null; state.titleHero = null; return render();
    case 'test': return openTest();
    case 'leaveTest': return leaveTest();
    case 'startTest': return startTest();
    case 'arenaTest': return openArenaSelect({ test: true });
    case 'testEdit': { const [w, ...rest] = id.split(':'); return testEdit(w, rest.join(':')); }
    case 'heroes': state.screen = 'collection'; state.colTab = 'heroes'; return render();
    case 'collection': state.screen = 'collection'; state.colTab = state.colTab || 'heroes'; return render();
    case 'settings': state.screen = el.dataset.action; return render();
    case 'sge': state.sgeBack = state.screen; state.screen = 'sge'; return render();
    case 'district': state.screen = 'district'; return render();
    case 'back': state.screen = 'title'; state.ui = null; state.titleHero = null; return render();
    case 'rules': state.rules = { at: id || null }; render(); { const t = id && document.querySelector(`#rules-${id}`); if (t) t.scrollIntoView({ block: 'start' }); } return;
    case 'closeRules': state.rules = null; return render();
    case 'zoom': return openZoom(id, el.dataset.cap);
    case 'teamZoom': { // v137: the team photo big, still masked where nobody's found yet
      const t = TEAMS.find(x => x.id === id); if (!t) return;
      const found = new Set(canonLoad().found[t.id] || []);
      const masks = t.members.filter(m => !found.has(m.hero)).map(m => `<img class="canon-mask" src="${art(m.mask)}" alt="">`).join('');
      return openZoom(t.pic, t.name, masks);
    }
    case 'viewPic': state.ui = { def: id, pic: el.dataset.pic, name: el.dataset.name }; return render();
    case 'viewHero': state.ui = { def: id }; return render();
    case 'cardLevel': if (state.ui && state.ui.def) { state.ui = { def: state.ui.def, lvl: +id }; } return render();
    case 'node': return enterNode(id);
    case 'intro': return closeIntro();
    case 'pickStarter': return pickStarter(id);
    case 'chooseStop': return chooseStop(id);
    case 'buy': return buy(id);
    case 'leaveShop': return leaveShop();
    case 'evsNext': return evsNext();
    case 'evsYes': return evsYes();
    case 'jcSel': return jcSel(id);
    case 'jcRevive': return jcRevive(id); // v145 Apple Door
    case 'colGroup': state.colGroup = id || null; return render(); // v145: the fused Units drawer
    case 'jcDeal': return jcDeal();
    case 'jcBack': return jcBack();
    case 'jcSkip': return jcSkip();
    case 'tyTap': return tyTap();
    case 'tySkip': return tySkip();
    case 'snTap': return snTap();
    case 'snSkip': return snSkip();
    case 'evsPick': return evsPick(id);
    case 'evsItem': return evsItem(id);
    case 'lkTap': return lkTap();
    case 'lkSkip': return lkSkip();
    case 'lkPick': return lkPick(id);
    case 'arPick': return arPick(id);
    case 'arGo': return arenaGo();
    case 'team': return openTeam();
    case 'closeTeam': return closeTeam();
    case 'teamTab': return teamTab(id);
    case 'teamItem': return teamItem(id);
    case 'teamSlot': return teamSlot(id);
    case 'teamTrash': return teamTrash();
    case 'teamPos': return teamPos(id);
    case 'teamOpen': { const h = state.heroes.find(x => x.id === id); if (state.teamPick && h) return teamPos(`${h.row}:${h.pos}`); state.ui = { card: id }; Sfx.select(); return render(); }
    case 'stashItem': return stashItem(id);
    case 'eventChoice': return eventChoice(id);
    case 'typhoonPick': return typhoonPick(id);
    case 'rewardTeam': state.team = { tab: 'team', after: 'reward' }; state.teamSel = null; state.teamPick = null; Sfx.select(); return render();
    case 'rewardGraves': state.team = { tab: 'graves', after: 'reward' }; state.teamSel = null; state.teamPick = null; Sfx.select(); return render();
    case 'rewardDone': return rewardDone();
    case 'eventPick': return eventPick(id);
    case 'sell': return sellHero(id);
    case 'pickSide': return pickSide(id);
    case 'cancelPick': state.picking = null; state.rewriteBy = null; state.operate = null; return render();
    case 'foeMoveHere': return foeMoveHere(id);
    case 'colTab': state.colTab = id; return render();
    case 'playAnim': return playAnim(id);
    case 'notice': return closeNotice();
    case 'letGo': return letGo(id);
    case 'keepTeam': return keepTeam();
    case 'reward': return takeReward(id);
    case 'speed': Tray.cycleSpeed(); return render();
    case 'erase': clearSave(); return render();
    case 'choose': return chooseHero(id);
    case 'restart': clearSave(); return newRun();
  }
});

try { document.documentElement.style.setProperty('--void', `url(${art('art/intro/void.jpg')})`); document.documentElement.style.setProperty('--select-bg', `url(${art('art/intro/select_bg.jpg')})`); } catch (e) {}
// the battle board art (user's battle layer pack)
try {
  const R = document.documentElement.style, B = f => `url(${art('art/battle/' + f)})`;
  [['--wood-bg', 'wood_background.jpg'], ['--board-frame', 'board_frame.png'], ['--tray-art', 'dice_tray.png'], ['--palisade', 'palisade.png'],
   ['--hills', 'backline_hills.png'], ['--btn-blank', 'button_blank.png'], ['--btn-fight', 'fight.png'], ['--btn-items', 'items.png'],
   ['--btn-settings', 'settings.png'], ['--col-frame', 'column_frame.png'], ['--cell-px', 'cell_px.png'], ['--stone', 'stone.png'], ['--tok-frame', 'token_frame.png'], ['--die-slot', 'dice_slot_empty.png'], ['--street-c', 'street_c.jpg']]
    .forEach(([k, f]) => R.setProperty(k, B(f)));
  for (let i = 1; i <= 6; i++) R.setProperty('--g' + i, B(`grass_tile_${i}.png`));
} catch (e) {}
render(); // start on the title screen

// ---------- canon teams (user, v116) ----------
// The Collection's Teams drawer shows each canon party with everyone blacked out. When a run ends
// (won or wiped) with 2+ heroes of the same party in it, the end screen says they were together in
// canon and their silhouettes lift. Progress lives across runs in its own localStorage key.
const CANON_KEY = 'ld-canon';
function canonLoad() { try { return JSON.parse(localStorage.getItem(CANON_KEY) || 'null') || { found: {}, seen: {} }; } catch (e) { return { found: {}, seen: {} }; } }
function canonStore(c) { try { localStorage.setItem(CANON_KEY, JSON.stringify(c)); } catch (e) { /* private mode */ } }
// Every hero the run had: still standing, fallen, sold or waiting on the dock.
function runHeroKeys() {
  return new Set([...state.heroes, ...(state.fallen || []), ...(state.sold || []), ...(state.dock || [])].filter(h => h && h.hero && HEROES[h.hero] && HEROES[h.hero].category === 'Hero').map(h => h.hero));
}
function canonCheck() {
  state.canonNews = [];
  const had = runHeroKeys(), c = canonLoad();
  for (const t of TEAMS) {
    if (!t.members) continue;
    const met = t.members.filter(m => had.has(m.hero));
    if (met.length < 2) continue;
    const found = new Set(c.found[t.id] || []);
    const fresh = met.filter(m => !found.has(m.hero));
    met.forEach(m => found.add(m.hero));
    c.found[t.id] = [...found];
    state.canonNews.push({ team: t.id, met: met.map(m => m.hero), fresh: fresh.map(m => m.hero) });
  }
  canonStore(c);
}
const heroNick = k => (HEROES[k] && HEROES[k].name) || k;
const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
function canonNewsHtml() {
  const news = state.canonNews || [];
  if (!news.length) return '';
  return news.map(n => {
    const t = TEAMS.find(x => x.id === n.team);
    const pic = `<div class="canon-pic is-small">${teamPicHtml(t, new Set(canonLoad().found[t.id] || []), new Set(n.fresh))}</div>`;
    return `<div class="canon-news"><div class="canon-stamp">Canon!</div>
      <p><b>${andList(n.met.map(heroNick))}</b> really were members of the same team: <b>${t.name}</b>.</p>
      ${pic}
      <p class="muted">${n.fresh.length ? `${n.fresh.length} uncovered in the Collection's Teams drawer.` : 'You had already found them.'}</p></div>`;
  }).join('');
}
// The picture with a silhouette over everyone not found yet. Freshly found ones fade out once.
function teamPicHtml(t, found, fading = new Set()) {
  const masks = t.members.filter(m => !found.has(m.hero) || fading.has(m.hero))
    .map(m => `<img class="canon-mask ${fading.has(m.hero) ? 'is-lifting' : ''}" src="${art(m.mask)}" alt="">`).join('');
  return `<img class="canon-art" src="${art(t.pic)}" alt="${t.name}">${masks}`;
}
function teamsHtml() {
  const c = canonLoad();
  const cards = TEAMS.map(t => {
    if (!t.members) return `<div class="canon-card is-locked"><div class="canon-pic canon-blank"><span>?</span></div><b>${t.name}</b><span class="muted">${t.note}</span></div>`;
    const found = new Set(c.found[t.id] || []), seen = new Set(c.seen[t.id] || []);
    const lifting = new Set([...found].filter(k => !seen.has(k)));
    const names = t.members.map(m => found.has(m.hero) ? `<b>${heroNick(m.hero)}</b>` : '<span class="muted">???</span>').join(' · ');
    return `<div class="canon-card"><button class="canon-pic" data-action="teamZoom" data-id="${t.id}" aria-label="Look at ${escA(t.name)}">${teamPicHtml(t, found, lifting)}<i class="canon-look">TAP TO LOOK</i></button>
      <b>${t.name}</b> <span class="muted">${found.size} / ${t.members.length} found</span><div class="canon-names">${names}</div></div>`;
  }).join('');
  canonSeen(); // the lift plays once
  return `<p class="muted col-note">Two parties fought together in canon. End a run with 2 or more heroes from the same party and they are uncovered here.</p><div class="canon-list">${cards}</div>`;
}
function canonSeen() {
  const c = canonLoad();
  for (const t of TEAMS) if (c.found[t.id]) c.seen[t.id] = [...c.found[t.id]];
  canonStore(c);
}

// ---------- fight look (user, v117) ----------
// "Open field": no wooden table, no framed grids or tray. One continuous picture for the fight or the act
// sits behind everything and the dice roll straight on it. The old table stays one tap away in Settings.
// Hero art (user, Dec 9): the Ladian 16 Codex cards and portraits by default; Settings can bring back the pre-Ladian 16 ones.
var PRE_L16 = null; // var: art() runs before this line is reached
function preL16() { if (PRE_L16 == null) { try { PRE_L16 = localStorage.getItem('ld-prel16') === '1'; } catch (e) { PRE_L16 = false; } } return PRE_L16; }
function artSwap(path) {
  if (!path || typeof path !== 'string' || !preL16()) return path;
  let m = path.match(/^art\/heroes\/([a-z]+)\/(art(?:_l[23])?)\.jpg$/), alt = null;
  if (m) alt = `art/heroes/${m[1]}/pre_${m[2]}.jpg`;
  else if ((m = path.match(/^art\/([a-z]+)\.png$/))) alt = `art/heroes/${m[1]}/pre_face.png`;
  else if ((m = path.match(/^art\/heroes\/([a-z]+)\/face_l[23]\.png$/))) alt = `art/heroes/${m[1]}/pre_face.png`;
  return alt && ART_DATA[alt] ? alt : path;
}
function fightLook() { try { return localStorage.getItem('ld-fightlook') || 'field'; } catch (e) { return 'field'; } }
// v134 (user): most fights happen on a LadTown street. A board is 3 layers: houses left, the street, houses right.
// The houses hug the screen edges and repeat down; the street fills the middle, so it works at any resolution.
// BOARDS lives in data.js (render() can run before this line)
function fightBoard() {
  if (state.arena || state.fightKind === 'arena') return null;
  return 'street';
}
function fightBgPath() {
  if (state.arena || state.fightKind === 'arena') return 'art/places/arena.jpg';
  const b = BOARDS[fightBoard()]; if (b) return b.c;
  const own = `art/battle/field_act${state.act || 1}.jpg`;
  return ART_DATA[own] ? own : 'art/battle/field_act1.jpg';
}
var fightBgNow = ''; // var: render() runs before this line
function applyFightLook() {
  const on = fightLook() === 'field';
  document.body.classList.toggle('look-field', on);
  if (!on) return;
  fieldLayout();
  const p = fightBgPath();
  if (p !== fightBgNow) {
    fightBgNow = p; const st = document.documentElement.style, b = BOARDS[fightBoard()];
    st.setProperty('--fight-bg', `url(${art(p)})`);
    if (b) { st.setProperty('--board-l', `url(${art(b.l)})`); st.setProperty('--board-c', `url(${art(b.c)})`); st.setProperty('--board-r', `url(${art(b.r)})`); }
  }
  document.body.classList.toggle('bg-board', !!fightBoard());
}

// v118 (user): the street strip goes away in a fight. While the monsters roll, their dice tumble in the middle
// (enemy grid / tray / party). For our roll the party moves up under the enemies and the dice roll at the
// bottom, in the space that opens. The grids glide between the two (FLIP), never jump.
// v130 (user: "the phone version has them very very tiny"): rows with someone in them get the height, empty rows shrink
// to a slim strip (still a drop target). Sized from the real screen height, so short phones get the biggest slabs that fit.
function fieldRows() {
  const root = document.documentElement;
  if (state.screen !== 'battle' || !document.body.classList.contains('look-field')) return;
  const rows = [...document.querySelectorAll('#monsters .eb-row, #party .row-wrap')]; if (!rows.length) return;
  // v132 (user): two steady 3x3 grids. Every row gets the same height, empty or not, so nothing shifts.
  const H = window.innerHeight;
  const avail = H - 60 - 150 - 24 - rows.length * 2; // bottom bar, the dice area, gaps
  const h = Math.round(Math.max(52, Math.min(150, avail / rows.length))), emptyH = h;
  const v = h + '|' + emptyH;
  if (root._rows === v) return; root._rows = v;
  root.style.setProperty('--cell-h', h + 'px'); root.style.setProperty('--cell-e', emptyH + 'px');
}
function fieldLayout() {
  fieldRows();
  const fight = state.screen === 'battle' && document.body.classList.contains('fight-on');
  const mid = fight && state.phase === 'intent' && state.rolling && !state.ourRoll;
  const low = fight && !mid;
  const b = document.body;
  if (b.classList.contains('tray-low') === low && b.classList.contains('tray-mid') === mid) return;
  const els = [...document.querySelectorAll('#monsters, #party, #trayBox, .board > .controls')];
  const before = els.map(e => e.getBoundingClientRect());
  b.classList.toggle('tray-low', low); b.classList.toggle('tray-mid', mid);
  if (reduced() || !fight) return;
  els.forEach((e, i) => {
    const a = before[i], z = e.getBoundingClientRect();
    const dx = a.left - z.left, dy = a.top - z.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    e.animate([{ transform: `translate3d(${dx}px,${dy}px,0)` }, { transform: 'translate3d(0,0,0)' }], { duration: 520, easing: 'cubic-bezier(.25,.9,.3,1)' });
  });
  // the arrows and AoE boxes are drawn from where the squares are: hide them while the grids glide, redraw after
  const aims = $('aims'); if (aims) { aims.style.opacity = '0'; setTimeout(() => { drawAims(); aims.style.transition = 'opacity .2s'; aims.style.opacity = ''; }, 540); }
}

// v119 (user): in the open-field look the fight has no side menu and no tip line. One bar of big buttons sits at
// the very bottom from the start of the turn: Roll / Reroll on the left, Done Rolling on the right, then Move,
// Undo and End turn once the dice are out. Auto, the dev skull and Settings shrink to icons in the top corner.
function fieldBarOn() {
  return fightLook() === 'field' && state.screen === 'battle' && !['formation', 'won', 'lost', 'reward', 'choose', 'victory'].includes(state.phase);
}
function fieldBarHtml() {
  const skull = devKillOk() ? `<button class="btn dev-kill" data-action="devKill" title="Dev: kill every enemy" aria-label="Kill every enemy">${icon('skull')}</button>` : '';
  const corner = `<div class="fc-corner">${autoBtn()}${skull}${devBalBtn()}${fsBtn()}${settingsBtn()}</div>`;
  const rr = `<span class="sh-l">Reroll<small>${state.rerolls}/${Math.max(REROLLS_PER_TURN, state.rerolls)}</small></span>`;
  const done = on => `<button class="btn primary" data-action="done" ${on ? '' : 'disabled'}>${icon('swords')}<span class="sh-l">Done Rolling</span></button>`;
  let main = '';
  if (state.using) main = `<button class="btn" data-action="cancel">Cancel</button>`;
  else if (state.phase === 'intent' && !state.rolling) {
    const stars = livingHeroes().filter(h => !h.pawn && !h.charmed), hasPawns = livingHeroes().some(h => h.pawn);
    const label = !stars.length || !hasPawns || arenaVs() ? 'Roll' : state.pawnsRolled ? 'Roll heroes' : 'Roll pawns';
    main = `<button class="btn fb-roll" data-action="roll"${state.arenaIntro ? " disabled" : ""}>${icon('die')}<span class="sh-l">${label}</span></button>${done(false)}`;
  } else if (state.rolling || state.phase === 'intent') main = `<button class="btn" disabled>${icon('die')}${rr}</button>${done(false)}`;
  else if (state.phase === 'rolling') main = `<button class="btn" data-action="reroll" ${state.rerolls ? '' : 'disabled'}>${icon('die')}${rr}</button>${done(true)}`;
  else if (state.phase === 'assign') {
    const h = hero(state.selected), left = livingHeroes().filter(usable).length;
    main = `${arenaVs() ? '' : `<button class="btn ${state.moving ? 'is-on' : ''}" data-action="move" ${h && canMoveNow(h) ? '' : 'disabled'}>${icon('boot')}Move</button>`}
      <button class="btn" data-action="undo" ${h || state.undo.length ? '' : 'disabled'}>↶ Undo</button>
      <button class="btn primary ${left ? '' : 'is-pulse'}" data-action="end">${icon('swords')}End turn</button>`;
  } else main = `${arenaVs() ? '' : `<button class="btn" disabled>${icon('boot')}Move</button>`}<button class="btn" disabled>↶ Undo</button><button class="btn primary" disabled>${icon('swords')}End turn</button>`;
  return `${corner}<div class="btns fbar">${main}</div>`;
}

// Long press on anyone on the board opens their card (dice + what each face does), whatever a tap would do (user, v120).
var longPressAt = -1e9;
(() => {
  let t = null, x0 = 0, y0 = 0;
  const cancel = () => { if (t) clearTimeout(t); t = null; };
  $app.addEventListener('pointerdown', e => {
    if (state.screen !== 'battle' || state.phase === 'formation') return;
    if (e.target.closest('.die.badge[data-die], #trayBox')) return; // a die has its own long press: its description (v130)
    const u = e.target.closest('.monster[data-id], .slot.hero[data-unit]'); if (!u) return;
    x0 = e.clientX; y0 = e.clientY; cancel();
    t = setTimeout(() => {
      t = null; longPressAt = performance.now();
      if (u.classList.contains('monster')) { const m = state.monsters.find(x => x.id === u.dataset.id); if (m && foeViewDef(m.name)) state.ui = { foe: m.id }; }
      else state.ui = { card: u.dataset.unit };
      if (navigator.vibrate) try { navigator.vibrate(12); } catch (er) {}
      render();
    }, 480);
  });
  $app.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - x0, e.clientY - y0) > 9) cancel(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => $app.addEventListener(k, cancel));
})();

// each stone slab shows a different patch of the stone texture
function stoneOff(id) { let k = 0; for (const c of String(id)) k = (k * 31 + c.charCodeAt(0)) % 9973; return `--sx:-${k % 96}px;--sy:-${(k * 7) % 96}px`; }

// v122 (user): statuses read on the stone slab itself. Burning = embers and an orange glow, poison = green haze
// with bubbles, stunned = grey stone with dizzy stars, regen = a soft green pulse. Pixel chips on the slab's
// left edge give the numbers.
function slabStatus(u, foe) {
  const st = [];
  if (u.burn > 0) st.push(['burn', `🔥-${u.burn}`, `Burning: loses ${u.burn} HP when you end the turn, every turn (the orange hearts)`]);
  const tox = (u.tox || 0) + (foe ? zoneAt(u) : pzoneAt(u.row, u.pos)); // v138
  if (tox > 0) st.push(['poison', `☠${tox}`, `Poisoned: loses ${tox} at the end of the turn${(u.tox || 0) < tox ? ' (the cloud under them adds to it)' : ''}`]);
  if (u.weaken > 0) st.push(['weaken', `⬇${u.weaken}`, `Weaken ${u.weaken}: stays all fight; every ${typeof doomAt === 'function' ? doomAt(u) : 10} stacks = one more Doom level`]);
  if (u.dampen > 0) st.push(['dampen', `💧${u.dampen}`, `Dampened: heals and shields on it are ${u.dampen} lower, burn is put out`]);
  if (u.strength > 0) st.push(['strength', `💪${u.strength}`, `Strengthened: +${u.strength} on every attack this fight`]);
  if (foe && !arenaVs() && passiveOf(u) === 'orcHeal' && u.hp > 0) st.push(['regen', '✚1 ∞', 'Orc blood (passive): Regen 1 that never runs out. Heals 1 at the start of every turn']); // v140 (user)
  if (foe && !arenaVs() && passiveOf(u) === 'noCurse' && u.hp > 0) st.push(['hide', '⊘C', 'Vampire (passive): immune to Curse']);
  if (u.regen > 0) st.push(['regen', `✚${u.regen}`, `Regen: heals ${u.regen} next turn, then drops by 1`]);
  if (u.stunned) st.push(['stun', '✦✦', 'Stunned: loses its turn']);
  if (u.silenced || (!foe && u.silence > 0)) st.push(['stun', 'Mute', 'Silenced']);
  if (foe && u.confused && u.intent) st.push(['confuse', '?!', 'Confused: its attack hits itself']);
  if (foe && foeHiding(u) && state.phase !== 'formation') st.push(['hide', 'Dodge', 'Dodge: Untargetable this turn. Single attacks can\'t pick it and areas skip it.']);
  if (foe && willFlee(u) && state.phase !== 'formation') st.push(['poison', 'Flee', 'Steps out of the poison cloud instead of attacking']);
  if (foe && cancelled(u)) st.push(['hide', 'X', 'Its attack is cancelled']);
  if (!foe && u.double === 'armed') st.push(['x2', `x${u.dblN || 2} next`, `Rage: next turn his die is used ${u.dblN > 2 ? u.dblN + ' times' : 'twice'}`]);
  if (!foe && u.double === 'ready') st.push(['x2', `x${u.dblN || 2}`, `x${u.dblN || 2}: this die is used ${u.dblN > 2 ? u.dblN + ' times' : 'twice'} in a row`]);
  if (!foe && u.aegis > 0) st.push(['aegis', `◎${u.aegis}`, `Aegis: the next ${u.aegis > 1 ? u.aegis + ' attacks are' : 'attack is'} blocked completely this turn`]);
  if (!foe && (u.counters || []).includes('Fire')) st.push(['fireshield', 'F.Shield', 'Fire Shield: immune to Fire this turn, and attackers start burning']);
  if (!foe && (u.counters || []).includes('Water')) st.push(['watershield', 'W.Shield', 'Water Shield: immune to Water this turn, and attackers get soaked (-1 on their next attack)']);
  if (foe && u.soaked > 0) st.push(['watershield', `💧-${u.soaked}`, `Soaked: its next attack deals ${u.soaked} less`]);
  if (!foe && u.reflect) st.push(['shield', `⟲${u.reflect}`, `Retribution: reflects double damage for ${u.reflect} more turn(s). Not area (AoE) attacks`]);
  const plainWards = (u.wards || []).filter(w => !(u.counters || []).includes(w));
  if (!foe && plainWards.length) st.push(['shield', plainWards.join(' '), `Blocks all ${plainWards.join(' and ')} damage`]);
  if (!foe && u.untargetable) st.push(['hide', '⊘', "Can't be attacked this turn"]);
  // v141 (user, Dec 9): the new statuses, each with its own colour
  if (u.mark > 0) st.push(['mark', `◎+${u.mark}`, `Marked: the next hit on it deals +${u.mark}, then the mark is gone`]);
  if (u.bleed > 0) st.push(['bleed', '🩸', 'Bleeding: loses 1 HP every time it acts. Does not stack. Lasts the fight']);
  if (u.frozen) st.push(['freeze', '❄', "Frozen: can't move, its next hit is halved. Fire shatters the ice for +3"]);
  if (u.doom > 0) st.push(['doom', `⏳${u.doom}${u.doomX > 1 ? '×' + u.doomX : ''}${(u.dooms || []).length > 1 ? '+' : ''}`, (u.dooms && u.dooms.length ? [...u.dooms].sort((p, q) => p.t - q.t) : [{ t: u.doom, x: u.doomX || 1 }]).map(d => `Doom${d.x > 1 ? ' x' + d.x : ''}: in ${d.t} turn${d.t > 1 ? 's' : ''} it takes ${10 * Math.max(1, d.x || 1)}`).join('; ') + ', straight through shields']);
  if (u.shock > 0) st.push(['shock', `⚡${u.shock}`, `Shocked: when it's hit, 1 damage jumps to ${u.shock} neighbour${u.shock > 1 ? 's' : ''}`]);
  if (u.fury) st.push(['fury', `Fury+${furyBonus(u)}`, 'Fury: +1 damage for every missing heart (max +3)']);
  if (!foe && u.guard) st.push(['guard', 'Guard', 'Guard: takes the hits meant for the ally standing right behind him this turn']);
  if (!foe && u.riposte > 0) st.push(['guard', `↺${u.riposte}`, `Riposte: dodging, its counter is spent`]);
  const th = foe ? u.thorns || 0 : thornsOf(u); if (th > 0) st.push(['thorns', `🌵${th}`, `Thorns: melee attackers take ${th} back`]);
  if (!foe && u.ultBonus > 0) st.push(['x2', `Ult+${u.ultBonus}`, `Blood Scent: his next Ult deals +${u.ultBonus}`]);
  if (!foe && state.lastRites && !u.dead) st.push(['aegis', 'Rites', 'Last Rites: nobody on your side can drop below 1 HP this turn']);
  return st;
}
function slabCls(u, foe) {
  if (fightLook() !== 'field' || state.screen !== 'battle') return '';
  const k = new Set(slabStatus(u, foe).map(x => x[0]));
  return ['burn', 'poison', 'stun', 'regen', 'aegis', 'fireshield', 'watershield', 'mark', 'bleed', 'freeze', 'doom', 'guard'].filter(x => k.has(x)).map(x => 'st-' + x).join(' ');
}
function slabChips(u, foe) {
  if (fightLook() !== 'field' || state.screen !== 'battle') return '';
  const st = slabStatus(u, foe);
  const fx = (st.some(x => x[0] === 'burn') ? '<i class="st-fx fx-burn"><b></b><b></b><b></b></i>' : '') + (st.some(x => x[0] === 'poison') ? '<i class="st-fx fx-poison"><b></b><b></b><b></b></i>' : '') + (st.some(x => x[0] === 'stun') ? '<i class="st-fx fx-stun"><b>✦</b><b>✦</b></i>' : '');
  const ov = (st.some(x => x[0] === 'aegis') ? '<i class="st-fx fx-aegis"></i>' : '') + (st.some(x => x[0] === 'fireshield') ? '<i class="st-fx fx-fshield"><b></b><b></b><b></b><b></b></i>' : '') + (st.some(x => x[0] === 'watershield') && !foe ? '<i class="st-fx fx-wshield"><b></b><b></b></i>' : '');
  return fx + ov + (st.length ? `<div class="st-chips">${st.map(([k, t, tip]) => `<i class="st-chip c-${k}" title="${escA(tip)}" data-st="${k}">${t}</i>`).join('')}</div>` : '');
}
window.addEventListener('resize', () => { document.documentElement._rows = null; if (typeof fieldRows === 'function') fieldRows(); });

// v130 (user): hover a die (mouse) or hold it (touch) and its description pops up. Works on the dice in the tray and
// on the die slot of every slab, heroes and monsters.
function dieTipHtml(id) {
  const m = state.monsters.find(x => x.id === id);
  if (m) {
    const r = m.intent && m.intent.roll; if (!r) return '';
    const sd = (m.sides && m.sides[(r.side || 1) - 1]) || { action: r.action, value: r.value, foe: true };
    const fsd = { ...sd, foe: true };
    return `<b>${m.name}</b><span class="dt-name">${foeSideName(fsd)} ${kwChips(foeKw(fsd))}</span><p>${foeSideHelp(fsd)}</p>${m.intent.done ? '<small>Already used.</small>' : ''}`;
  }
  const h = hero(id); if (!h || !h.roll) return '';
  const r = h.roll;
  return `<b>${h.nick || h.name}</b><span class="dt-name">${sideName(r)} ${kwChips(heroKw(r))}</span><p>${sideHelp(r)}</p>${outOfReach(h) && state.phase === 'assign' ? '<small>Can\'t reach from where they stand.</small>' : ''}`;
}
(() => {
  let t = null, shownFor = null, x0 = 0, y0 = 0;
  const box = document.createElement('div'); box.id = 'dieTip'; box.className = 'die-tip'; document.body.appendChild(box);
  const hide = () => { shownFor = null; box.classList.remove('is-on'); };
  const show = (id, x, y) => {
    const html = dieTipHtml(id); if (!html) return hide();
    if (shownFor !== id) { box.innerHTML = html; shownFor = id; }
    const w = Math.min(260, window.innerWidth - 16);
    box.style.width = w + 'px';
    const left = Math.max(8, Math.min(window.innerWidth - w - 8, x - w / 2));
    const h = box.offsetHeight || 80, top = y - h - 18 < 8 ? y + 24 : y - h - 18;
    box.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    box.classList.add('is-on');
  };
  const dieAt = e => {
    if (state.screen !== 'battle') return null;
    const b = e.target.closest && e.target.closest('.die.badge[data-die]');
    if (b && !b.classList.contains('is-empty') && !b.classList.contains('is-pending')) return b.dataset.die;
    if (e.target.closest && e.target.closest('#trayBox') && Tray.pickAt) { const k = Tray.pickAt(e.clientX, e.clientY); if (k) return k.split(':')[0]; }
    return null;
  };
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    const id = dieAt(e); if (!id) return;
    x0 = e.clientX; y0 = e.clientY; clearTimeout(t);
    t = setTimeout(() => { t = null; longPressAt = performance.now(); show(id, x0, y0); if (navigator.vibrate) try { navigator.vibrate(10); } catch (er) {} }, 420);
  }, true);
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { const id = dieAt(e); return id ? show(id, e.clientX, e.clientY) : shownFor && hide(); }
    if (t && Math.hypot(e.clientX - x0, e.clientY - y0) > 9) { clearTimeout(t); t = null; }
  }, true);
  ['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, e => { clearTimeout(t); t = null; if (e.pointerType !== 'mouse' && shownFor) setTimeout(hide, 1400); }, true));
  document.addEventListener('click', e => { if (performance.now() - longPressAt < 500 && e.target.closest && e.target.closest('.die.badge[data-die]')) { e.stopPropagation(); e.preventDefault(); } }, true);
})();

// ---------- v136 tap guard (user: "if a character is talking and the player taps, just skip the line. Do not activate
// any buttons, do not make anything else happen. Valid for all animations.") ----------
// 1. While a full-screen transition plays (wipe, white flash, the event wheel, a scene fading out, Fight!), a tap only
//    reaches that overlay (which skips it). Nothing underneath can be pressed.
// 2. For a moment after the screen changes (a new screen, a scene's button lighting up), taps don't press the new
//    buttons: the tap that skipped the last line can't land on what replaced it. Tapping the story text still skips.
const TAP_GUARD_MS = 420;
const TAP_SKIPS = new Set(['snTap', 'snSkip', 'evsNext', 'lkTap', 'lkSkip', 'jcSkip']);
const TAP_OVERLAYS = '.rt-wipe:not(.is-out), .evs-white, .ex-wheel:not(.is-out), .snoopo.is-black, .snoopo.is-leaving, .as-sel.is-go, #evs.is-leaving';
let tapSig = '', tapFreshAt = -1e9;
function tapSignature() {
  const a = state.actStart, s = state.snoopo, inFight = state.screen === 'battle' && !['won', 'lost', 'reward'].includes(state.phase);
  return [state.screen, inFight ? 'fight' : state.phase, !!state.team, a ? a.scene + ':' + (a.button || '') + ':' + (a.waiting || '') : '', s ? s.stage : '', !!state.jacha, !!state.lukeTalk,
    !!state.arenaPick, !!document.querySelector('.as-sel'), !!state.typhoonAsk, state.reward && state.reward.length, state.rewardTaken || '', !!state.notice].join('|');
}
(function tapWatch() {
  const sig = tapSignature();
  if (sig !== tapSig) { tapSig = sig; tapFreshAt = performance.now(); }
  requestAnimationFrame(tapWatch);
})();
window.addEventListener('click', e => {
  if (INSTANT || !e.isTrusted) return;
  const t = e.target, ov = document.querySelector(TAP_OVERLAYS);
  if (ov) { if (!ov.contains(t)) { e.stopPropagation(); e.preventDefault(); } return; }
  if (performance.now() - tapFreshAt > TAP_GUARD_MS) return;
  const b = t.closest && t.closest('button, [data-action], [data-as], a');
  if (!b) return;
  if (b.dataset && TAP_SKIPS.has(b.dataset.action)) return;
  e.stopPropagation(); e.preventDefault();
}, true);
