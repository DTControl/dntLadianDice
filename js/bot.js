// LadianDice — the Auto player (v203, rewritten: user, Dec 30: "Improve the auto play AI. I feel like it's very dumb").
// The old one was a fixed to-do list. It never moved anybody, so it could not play the marked columns, the landings or the
// Thief at all. This one tries things out: it copies the fight, plays moves and dice on the copy with the game's own rules,
// lets the enemies hit back, and picks the turn that ends best.
//
// One turn:
//   1. Rolling: for each hero, what is this side worth now, against what a reroll brings on average?
//   2. Using dice: a beam search over every die on every target, dice skipped to step, potions. The best few endings are
//      played through the real enemy turn a few times, and the best one on average wins.
// It never peeks: the enemy's shown intents are known, later rolls are fresh random ones.
// The thinking runs in small slices between frames (Bot.slice ms), so nothing on screen waits for it.
//
// The copy: `Sim.run` swaps in cloned state, silences everything that draws, sounds, saves or waits, and puts it all back.
// A new global function that draws or saves during a fight action, and isn't behind `INSTANT`, belongs in Sim.MUTE.

const Sim = (() => {
  const SKIP = new Set(['undo', 'log', 'test', 'route', 'previews', 'notice', 'ui', 'auto', 'team', 'shop', 'event']);
  const MUTE = ['log', 'flash', 'foeSay', 'snapshot', 'mark', 'notice', 'saveRun', 'clearSave', 'canonCheck', 'canonStore', 'metAgain', 'statusToasts', 'finishNode', 'inv15Help',
    'comboPop', 'passivePing', 'ping199', 'v180Call', 'v180Coins', 'v180Hud', 'cam149', 'animateRoll', 'kickCards166', 'vicCoins', 'vicSequence', 'annc', 'feelRoll', 'setTimeout', 'setInterval', 'requestAnimationFrame'];
  function clone(v) {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) { const a = new Array(v.length); for (let i = 0; i < v.length; i++) a[i] = clone(v[i]); return a; }
    if (v instanceof Set) return new Set(v);
    if (v instanceof Map) return new Map(v);
    const p = Object.getPrototypeOf(v);
    if (p !== Object.prototype && p !== null) return v; // a DOM node or the like: only ever read
    const o = {}; for (const k in v) o[k] = clone(v[k]); return o;
  }
  // Only the light part of render(): what the rules need between two actions.
  function lightRender() { if (state.screen === 'battle') { sweepCommanders(); applyPassives(); noteDeaths(); } if (state.placing) state.placing = null; }
  const noop = () => {};
  let live = null, pawns = null;
  const real = {}, sfx = {};
  const open = () => !!live;
  function enter() {
    if (live) throw new Error('Sim: already open');
    live = { ...state }; pawns = { ...pawnCount };
    real.instant = INSTANT; INSTANT = true; // eslint-disable-line no-global-assign
    for (const k of MUTE) if (typeof window[k] === 'function') { real[k] = window[k]; window[k] = noop; }
    window.animateRoll = (phases, after) => { state.hidden.clear(); state.rolling = false; state.spot = null; after(); };
    // `await pause(0)` waits on a timer: let those go straight on (a promise's own resolver is native code), drop every other timer
    let waits = 0; // capped, so a polling loop can't spin for ever (the watchdog in runAsync then ends it)
    window.setTimeout = f => { if (waits++ < 500 && typeof f === 'function' && /\[native code\]/.test(Function.prototype.toString.call(f))) queueMicrotask(f); return 0; };
    real.clear198 = canClear198; window.canClear198 = () => true; // only asked when next turn's column is marked, and it is slow
    real.render = render; window.render = lightRender;
    real.lose = lose; window.lose = () => { state.phase = 'lost'; };
    for (const k in Sfx) if (typeof Sfx[k] === 'function') { sfx[k] = Sfx[k]; Sfx[k] = noop; }
    real.trig = combatFx.trigger; combatFx.trigger = noop;
    real.clear = Tray.clear; Tray.clear = noop;
    state.log = []; state.undo = [];
  }
  function leave() {
    if (!live) return;
    for (const k in state) if (!(k in live)) delete state[k];
    Object.assign(state, live); live = null;
    pawnCount = pawns; // eslint-disable-line no-global-assign
    for (const k of MUTE) if (real[k]) { window[k] = real[k]; real[k] = null; }
    window.canClear198 = real.clear198; window.render = real.render; window.lose = real.lose;
    for (const k in sfx) Sfx[k] = sfx[k];
    combatFx.trigger = real.trig; Tray.clear = real.clear;
    INSTANT = real.instant; // eslint-disable-line no-global-assign
  }
  // A position = a deep copy of the fight. take() reads the current state, load() makes one current (and keeps the original clean).
  function take() { const s = {}; for (const k in state) s[k] = SKIP.has(k) ? state[k] : clone(state[k]); s.$pawns = { ...pawnCount }; return s; }
  function load(s) {
    for (const k in state) if (!(k in s)) delete state[k];
    for (const k in s) if (k !== '$pawns') state[k] = SKIP.has(k) ? s[k] : clone(s[k]);
    state.log = []; state.undo = []; pawnCount = { ...s.$pawns }; // eslint-disable-line no-global-assign
  }
  // The same without the copy, for a position nobody will touch again (load() starts from fresh clones anyway).
  function grab() { const s = {}; for (const k in state) s[k] = state[k]; s.$pawns = { ...pawnCount }; return s; }
  function run(fn) { if (live) return fn(); enter(); try { return fn(); } finally { leave(); } }
  // The enemy turn is an async function. On the copy nothing in it waits, so it is over within this task.
  async function runAsync(fn) {
    const later = window.setTimeout.bind(window); let t = 0;
    enter();
    try { return await Promise.race([fn(), new Promise(r => { t = later(() => r('stuck'), 250); })]); }
    finally { leave(); clearTimeout(t); }
  }
  return { run, runAsync, enter, leave, take, grab, load, open, clone, MUTE };
})();

const Bot = (() => {
  const CFG = { width: 14, quickWidth: 3, leaves: 8, rollouts: 4, slice: 8, budget: 420, wait: 1300, capped: false, tries: 1400, deep: 0, quickTries: 160,
    hp: 1.1, foe: 4, foeHp: 1.1, bite: 1.3, focus: 1, cloud: .8, chief: 3.5, crew: .4, phase: 34 };

  // ---------- how good is a unit: the loot test (tools/gametest/runs.cjs) asks this too ----------
  // A side is worth the damage it deals or the damage it denies (shields, heals, dodges, stuns), a unit is worth the best it can expect
  // from a throw and two rerolls, and an item is worth what it adds to whoever gains the most from it.
  const FIX = { Dodge: 2.2, Untargetable: 2.2, Aegis: 2.5, Recruit: 3.2, Confuse: 3, Stun: 3, Silence: 2.5, Taunt: 1.2, Retribution: 2.2, Rage: 4, Rewrite: 3, Encore: 2.8, Operate: 1.5, Suit: 3.5, Bloodpact: 2, Antidote: 1, Move: .8, Doom: 4, Guard: 2, ThickSkin: 2, Undertow: 2, Prayer: 2, Echo: 2 };
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const has = (ms, t) => ms.filter(m => m.type === t);
  function sideWorth(sd, h, f, ms) {
    const T = sd.tags || [], a = sd.action, v = sd.value || 0; if (a === 'Blank') return 0;
    const any = (...l) => l.some(t => T.includes(t)); let w;
    if (['Damage', 'Colossus', 'Poison', 'Bloodsuck'].includes(a)) {
      const allKw = has(ms, 'allKw').map(m => m.kw), area = has(ms, 'allArea').length;
      let n = v + f.atk + f.bonus; if (a === 'Poison') n = v * 1.3; if (a === 'Bloodsuck') n *= 1.5;
      w = n * (any('all') ? 2.6 : any('area', 'slash', 'spear', 'row', 'column') || area ? 1.45 : 1);
      if (any('ranged') || f.ranged) w *= 1.02;
      if (any('targeted', 'light') || allKw.includes('targeted')) w *= 1.18;
      if (f.heavy || any('heavy')) w *= .88;
      const fire = any('fire') || (has(ms, 'meleeFire').length && !any('ranged'));
      w += (fire ? 1.3 : 0) + (any('toxic') ? 1.2 : 0) + (any('curse') ? .8 : 0) + (any('water') ? .7 : 0) + (any('electric') ? .5 : 0) + (any('slice', 'bleed') ? .8 : 0) + (any('wind') ? .4 : 0) + (any('direct') ? .3 : 0);
      if (any('lifesteal') || (has(ms, 'meleeLifesteal').length && !any('ranged'))) w += n * .5;
      if (any('growth') || allKw.includes('growth')) w += 1;
      if (has(ms, 'execute').length) w += .8; if (has(ms, 'overkill').length) w += .6;
    } else if (a === 'Shield') w = (v + f.bonus) * .85 + (any('fire', 'water') ? .5 : 0);
    else if (['Heal', 'DivineHeal', 'Remedy'].includes(a)) w = (v + f.bonus) * .7 * (a === 'Heal' ? 1 : 1.5) + (any('cleanse') ? .4 : 0);
    else if (a === 'Empower' || a === 'Boost') w = (v + f.bonus) * .9;
    else w = FIX[a] != null ? FIX[a] : 1.5;
    const x = any('x4') ? 3 : any('x3') ? 2.4 : any('x2') ? 1.8 : 1;
    return w * Math.max(x, has(ms, 'crown').length ? 1.8 : 1);
  }
  function unitWorth(h) {
    const ms = allMods(h), f = modFlags(h), v = liveSides(h).map(sd => sideWorth(sd, h, f, ms));
    let e = mean(v); for (let i = 0; i < state_rerolls(h); i++) e = mean(v.map(x => Math.max(x, e)));
    if (has(ms, 'chaos').length) e += .8; if (f.explode) e += v[0] / 6; if (has(ms, 'wildUlt').length) e += .4; if (has(ms, 'ultEcho').length) e += v[0] * .3;
    if (has(ms, 'firstStrike').length) e += e / 5;
    e += .2 * f.hp + .28 * f.shield + .35 * has(ms, 'thorns').reduce((a, m) => a + (m.value || 1), 0) + .9 * has(ms, 'stoneskin').length + .1 * has(ms, 'move2').length;
    e += has(ms, 'banner').length * .7 * livingHeroes().length + has(ms, 'shieldPlus2').length * 1.2 + has(ms, 'empowerRow').length * 1 + has(ms, 'keepShield').length * .5;
    return e;
  }
  const state_rerolls = h => h.pawn && !RULES.pawnsCanReroll ? 0 : 2;
  const known = new Map(); // a unit's worth only changes with its gear and level
  function power(h) {
    const k = `${h.id}|${h.hero}|${h.level}|${(h.items || []).join()}`; let v = known.get(k);
    if (v == null) { if (known.size > 400) known.clear(); try { v = unitWorth(h); } catch (e) { v = h.pawn ? 1 : 3; } known.set(k, v); }
    return v;
  }

  // ---------- how good is a position ----------
  const dmgFace = sd => ((FOE_ACTIONS[sd.action] || {}).attack ? (sd.value || 0) * (FOE_ACTIONS[sd.action].all ? 3 : FOE_ACTIONS[sd.action].row || FOE_ACTIONS[sd.action].col || FOE_ACTIONS[sd.action].area ? 1.6 : 1) : sd.action === 'Blank' ? 0 : 1);
  const bite = m => m.sides && m.sides.length ? m.sides.reduce((a, sd) => a + dmgFace(sd), 0) / m.sides.length : 3;
  // Fights that end when one of them falls: that one is the job, the others are in the way.
  function weight(m) {
    const k = m.kind || m.name;
    // her District, his undead: a commander's people fall with them, so the commander is the job (she calls new ones faster than you clear them)
    if (state.fightKind === 'typhon' || state.monsters.some(x => x.owner && x.hp > 0)) {
      const boss = state.monsters.find(x => x.hp > 0 && x.kind === 'Aelita Braum') || state.monsters.find(x => x.hp > 0 && state.monsters.some(y => y.owner === x.id && y.hp > 0));
      if (boss) return m === boss ? CFG.chief : m.owner === boss.id || boss.kind === 'Aelita Braum' ? CFG.crew : 1;
    }
    if (state.fightKind === 'heist') return m.heistRole === 'thief' || k === 'Thief' ? 1.9 : .55;
    if (m.brute198 || k === 'Luke Simitar' || k === 'Karibo') return 1.7;
    if (state.monsters.some(x => x.hp > 0 && (x.brute198 || x.kind === 'Luke Simitar' || (x.kind || x.name) === 'Karibo'))) return .6;
    if (state.fightKind === 'boss' && k === 'Infinite' && state.monsters.some(x => x.hp > 0 && (x.kind === 'Penumbra' || x.kind === 'Catastrophe'))) return .45; // he gets up again while they stand
    return 1;
  }
  // Poison grows every turn you stand in the cloud and only fades outside it: count the next turns, not just this one.
  const gasAhead = h => { const z = pzoneAt(h.row, h.pos), t = h.tox || 0; return z ? 2 * t + 3 * z : t * (t - 1) / 2; };
  const body = h => 4 + 3.4 * power(h); // what you lose when this one falls: its dice, its gear and its rerolls (it used to be the same number for every hero)
  function heroWorth(h, hp) {
    if (h.dead || hp <= 0) return 0;
    let v = (h.escort ? 40 : body(h)) + CFG.hp * hp + 3 * Math.min(1, hp / 5);
    v -= 2.5 * (h.burn || 0) + 1.2 * (h.tox || 0) + CFG.cloud * Math.min(hp, gasAhead(h)) + 1.5 * (h.bleed || 0) + .6 * (h.dampen || 0) + .2 * (h.weaken || 0);
    v += 2 * (h.strength || 0) + .7 * Math.min(h.regen || 0, Math.max(0, h.maxHp - hp)) + .4 * (h.ultBonus || 0) + (h.reflect > 0 ? 2 : 0) + (h.double === 'armed' ? 4 : 0);
    if (!h.pawn) v += 3 * state.heroes.filter(x => x.owner === h.id && !x.dead).length; // they fall with their master
    if (h.stun || h.stunned) v -= 3.5; if (h.silence > 0) v -= 3 * h.silence; if (h.seduce) v -= 3;
    return Math.max(1, v);
  }
  // Focus: the last hearts of a stone are worth more than the first, so finishing one beats scratching two.
  const left = (hp, max) => hp <= 0 ? 0 : max * Math.pow(Math.min(1, hp / max), CFG.focus);
  function foeWorth(m) {
    if (m.hp <= 0) return 0;
    const ticks = Math.min(m.hp, 1.8 * (m.burn || 0) + 1.3 * ((m.tox || 0) + zoneAt(m)) + .8 * (m.bleed || 0) + ((m.doom > 0 || (m.dooms || []).length) ? 6 : 0) + .45 * (m.weaken || 0) + .3 * (m.thunder || 0) + .7 * (m.mark || 0));
    let v = CFG.foe + CFG.bite * bite(m) + CFG.foeHp * left(m.hp - .8 * ticks, m.maxHp || m.hp) + .5 * (m.shield || 0) + 1.5 * (m.strength || 0) + (m.regen || 0) + (m.thorns || 0) - .4 * (m.dampen || 0);
    return Math.max(1, v) * weight(m) * (1 + .08 * Math.max(0, state.turn - 10)); // a fight that drags: press on
  }
  // A fight with a second phase: what still has to come counts from the start. Without this the bot saw "kill the last of the crew" as
  // "Infinite is back at full HP", and kept the dog alive at 1 HP for forty turns rather than begin the last phase.
  function ahead() {
    if (state.act !== 1) return 0;
    const up = k => state.monsters.some(m => m.hp > 0 && m.kind === k);
    if (state.fightKind === 'boss') { const i = state.monsters.find(m => m.kind === 'Infinite'); return i && i.fin202 == null && (up('Penumbra') || up('Catastrophe')) ? CFG.phase : 0; }
    return 0;
  }
  const over = () => state.phase === 'won' ? 1 : state.phase === 'lost' || wiped() ? -1 : state.screen !== 'battle' ? -.3 : 0;
  // After the enemy turn (or a win): count what is left.
  function worthNow() {
    const o = over(); let v = o === 1 ? 300 : o === -1 ? -300 : o ? -60 : 0;
    for (const h of state.heroes) v += heroWorth(h, h.hp);
    if (o === 1) return v;
    v -= ahead();
    for (const m of state.monsters) { v -= foeWorth(m); if (m.hp > 0 && (m.stunned || off198(m))) v += off198(m) ? 7 : 4; }
    return v;
  }
  // During your turn: the same, with the hits you can see coming already taken off.
  function worthSoon() {
    const o = over(); if (o) return worthNow();
    let v = -ahead();
    for (const h of state.heroes) {
      if (h.dead) continue;
      const inc = incoming(h).hp, tick = Math.max(0, toxNext(h) + (h.burn || 0) - Math.max(0, (h.shield || 0) - incoming(h).shield));
      v += heroWorth(h, state.lastRites ? Math.max(1, h.hp - inc) : h.hp - inc - tick);
    }
    for (const m of state.monsters) {
      if (m.hp <= 0) continue;
      v -= foeWorth(m);
      const dud = m.stunned || m.confused || (m.intent && isFoeAttack(m.intent.roll) && !hitsOf(m).length);
      if (dud && m.confused && isFoeAttack(m.intent.roll)) v += Math.min(m.hp, m.intent.roll.value);
      if (dud && ((m.brute198 && m.intent.roll.action === 'Slash') || (typeof zone202 === 'function' && zone202(m)))) v += 7; // he swings at air and falls over
    }
    return v;
  }

  // ---------- everything you can do right now ----------
  const cells = () => ROWS.flatMap(r => [0, 1, 2].map(c => [r, c]));
  function actions() {
    const out = [], ours = livingHeroes(), foes = livingMonsters();
    for (const h of ours) {
      if (h.charmed) continue;
      if (usable(h)) {
        const a = h.roll.action, target = (ACTIONS[a] || {}).target;
        if (target === 'monster') {
          const cols = new Set();
          for (const m of foes) {
            if (!canReach(h, m)) continue;
            if (colAttack(h) && !arenaVs()) { if (cols.has(m.col)) continue; cols.add(m.col); }
            if (a === 'Move') { // shove: every free square it can go to
              state.moveFoe = { by: h.id, id: m.id }; const bands = foeBands();
              for (const [r, s] of bands) for (let c = 0; c < 3; c++) if (foeMoveOk(r, s, c, bands)) out.push({ k: 'shove', h: h.id, t: m.id, c: `${r}:${s}:${c}` });
              state.moveFoe = null; continue;
            }
            out.push({ k: 'hit', h: h.id, t: m.id });
          }
          state.selected = h.id; // our own seduced ally over there: in the way, and about to hit us
          for (const t of ours) if (t.charmed && canHitCharmed(t)) out.push({ k: 'charm', h: h.id, t: t.id });
          state.selected = null;
        }
        if (target === 'hero' || a === 'Move') {
          for (const t of ours) {
            if (t.charmed) continue;
            if (a === 'Move') { for (const [r, c] of cells()) if (!(t.row === r && t.pos === c) && Math.abs(ROW_IDX[r] - ROW_IDX[t.row]) + Math.abs(c - t.pos) <= h.roll.value) out.push({ k: 'carry', h: h.id, t: t.id, c: `${r}:${c}` }); continue; }
            if (a === 'Rewrite') { if (rewritable(t, h)) { const seen = new Set(); liveSides(t).forEach((sd, i) => { const s = `${sd.action}${sd.value}${(sd.tags || []).join()}`; if (sd.action !== 'Blank' && !seen.has(s)) { seen.add(s); out.push({ k: 'rewrite', h: h.id, t: t.id, n: i + 1 }); } }); } continue; }
            if (a === 'Operate') { if (opDonor(t, h)) for (const p of ours) if (!p.charmed && opPatient(p, h, t)) out.push({ k: 'operate', h: h.id, t: t.id, p: p.id }); continue; }
            if (a === 'Untargetable' && t !== h) continue;
            if (a === 'Empower' && !empowerable(t, h) && !(t === h && !h.roll.assist)) continue;
            if (a === 'Boost' && !boostable(t, h)) continue;
            if (a === 'Encore' && (t === h || !t.used)) continue;
            if ((a === 'Heal') && t.hp >= t.maxHp && !(t.burn || t.tox || t.bleed)) continue;
            out.push({ k: 'help', h: h.id, t: t.id });
          }
        }
        if (!target && !(a === 'Recruit' && ours.length >= PARTY_MAX)) out.push({ k: 'self', h: h.id });
      }
      if (canMoveNow(h) && !h.stunned) for (const [r, c] of cells()) { // skip the die to step or swap
        if (!stepOk(h, r, c)) continue;
        const o = memberAt(r, c); if (o && (o.rooted || o.charmed)) continue;
        out.push({ k: 'step', h: h.id, c: `${r}:${c}` });
      }
    }
    for (const id of Object.keys(state.bag || {})) {
      if (!(state.bag[id] > 0) || !CONSUMABLES[id]) continue;
      const e = CONSUMABLES[id].effect;
      if (e.type === 'heal') for (const t of ours) { if (!t.charmed && t.maxHp - t.hp >= 2) out.push({ k: 'item', id, t: t.id }); }
      else if (e.type === 'boost') for (const t of ours) { if (t.roll && !t.used && !t.charmed && ['Damage', 'Shield', 'Heal'].includes(t.roll.action)) out.push({ k: 'item', id, t: t.id }); }
    }
    return out;
  }
  // The taps a player would make. The same code runs on the copy and in the real fight.
  function act(x) {
    state.selected = null; state.moving = null; state.moveBy = null; state.moveFoe = null; state.operate = null; state.warn = null;
    const pickDie = () => { if (state.selected !== x.h) tapHero(x.h); };
    switch (x.k) {
      case 'hit': pickDie(); return hitMonster(x.t);
      case 'charm': pickDie(); return hitCharmed(x.t);
      case 'shove': pickDie(); hitMonster(x.t); return foeMoveHere(x.c);
      case 'carry': pickDie(); useOnHero(x.t); return moveHere(x.c);
      case 'rewrite': pickDie(); useOnHero(x.t); return pickSide(x.n);
      case 'operate': pickDie(); useOnHero(x.t); return useOnHero(x.p);
      case 'help': pickDie(); return useOnHero(x.t);
      case 'self': pickDie(); return tapHero(x.h);
      case 'step': state.moving = x.h; return moveHere(x.c);
      case 'item': startUsing(x.id); return state.using ? useItemOn(x.t) : undefined;
    }
  }
  const spent = { heal: 3.5, boost: 3 }; // a potion kept is worth something too
  const cost = x => x.k === 'item' ? spent[CONSUMABLES[x.id].effect.type] || 3 : 0;
  const sigU = u => [u.id, u.hp, u.shield, u.row, u.pos, u.sub, u.col, u.used ? 1 : 0, u.moved ? 1 : 0, u.dead ? 1 : 0, u.roll ? u.roll.action + u.roll.value : '', u.double || '', u.dblN || 0, u.stunned ? 1 : 0, u.confused ? 1 : 0, u.untargetable ? 1 : 0, u.aegis, u.burn, u.tox, u.weaken, u.dampen, u.mark, u.doom, u.reflect, u.guard ? 1 : 0, u.regen, u.strength, u.thunder, u.bleed, u.charmed ? 1 : 0, u.intent ? u.intent.targetId + ':' + u.intent.cell : ''].join();
  const sig = () => `${state.phase}|${state.turn}|${state.heroes.map(sigU).join(';')}|${state.monsters.map(sigU).join(';')}|${Object.values(state.bag || {}).join()}|${JSON.stringify(state.zones || {})}`;

  // ---------- the search ----------
  // Beam search from a position. Every node is also a place to stop. Yields after each step so the caller can take a breath.
  function* search(root, width, keep, tries) {
    const seen = new Set(); let front = [{ s: root, path: [], paid: 0, v: 0 }], stops = [];
    yield Sim.run(() => { Sim.load(root); front[0].v = worthSoon(); seen.add(sig()); });
    stops.push(front[0]);
    for (let depth = 0; depth < 16 && front.length; depth++) {
      const next = [];
      for (const n of front) {
        if (n.end) continue;
        let list, was; yield Sim.run(() => { Sim.load(n.s); list = actions(); was = sig(); });
        for (const x of list) {
          yield Sim.run(() => {
            Sim.load(n.s); act(x);
            const now = sig(); if (now === was || seen.has(now)) return;
            seen.add(now); state.selected = null;
            const paid = n.paid + cost(x), end = !!over() || state.phase !== 'assign';
            next.push({ path: [...n.path, { x, was }], paid, v: (end ? worthNow() : worthSoon()) - paid, end, s: Sim.grab() });
          });
        }
      }
      next.sort((a, b) => b.v - a.v);
      front = next.slice(0, tired() || seen.size > tries ? 1 : width);
      stops = [...stops, ...front].sort((a, b) => b.v - a.v).slice(0, keep);
    }
    return stops;
  }
  const quick = function* (root) { const s = yield* search(root, CFG.quickWidth, 1, CFG.quickTries); return s[0].v; };

  // On the copy: a quick, decent turn of ours with fresh dice, to see where a position leads.
  function nextTurn() {
    rollParty(); if (state.phase === 'intent') rollParty();
    if (state.phase === 'rolling') { for (const h of livingHeroes()) h.locked = usable(h); reroll(); }
    if (state.phase === 'rolling') doneRolling();
    const g = search(Sim.grab(), 1, 1, 0); let r = g.next(); while (!r.done) r = g.next();
    Sim.load(r.value[0].s);
  }

  // Play a stop through the enemy turn, a few times.
  async function afterFoes(n) {
    let sum = 0;
    for (let i = 0; i < CFG.rollouts; i++) {
      if (n.end) return n.v;
      if (i && late()) return sum / i;
      let v = n.v;
      const r = await Sim.runAsync(async () => { Sim.load(n.s); await endTurn();
        for (let d = 0; d < CFG.deep && !over() && state.phase === 'intent'; d++) { nextTurn(); await endTurn(); }
        v = worthNow() - n.paid;
      });
      sum += r === 'stuck' ? n.v : v;
    }
    return sum / CFG.rollouts;
  }

  // ---------- thinking without holding up the screen ----------
  let live = false; // true while the Auto button plays: slice the work. The tests run it flat out.
  const breath = () => new Promise(r => { const c = new MessageChannel(); requestAnimationFrame(() => c.port2.postMessage(0)); c.port1.onmessage = () => { c.port1.close(); r(); }; });
  let spentMs = 0; let since = 0; // when this think started
  const capped = () => live || CFG.capped; // CFG.capped: the tests can play with the live time limits too
  let at = 0; const tired = () => capped() && (spentMs + performance.now() - at > CFG.budget || performance.now() - since > CFG.wait * .6); // a slow phone gets a shorter think, not a longer wait
  const late = () => capped() && performance.now() - since > CFG.wait;
  async function drive(gen) {
    spentMs = 0; since = performance.now();
    Sim.enter(); // one copy for the whole slice: swapping it in and out for every try is what costs
    try {
      at = performance.now(); let r = gen.next();
      while (!r.done) {
        if (live && performance.now() - at > CFG.slice) { spentMs += performance.now() - at; at = Infinity; Sim.leave(); await breath(); if (busy() || !state.auto) return null; Sim.enter(); at = performance.now(); }
        r = gen.next();
      }
      return r.value;
    } finally { Sim.leave(); }
  }
  const busy = () => state.screen !== 'battle' || state.anim || state.rolling || state.picking || state.notice || state.phase === 'enemy' || !!state.ui || !!document.querySelector('.v180-ask');
  const rootNow = () => { let s; Sim.run(() => { Sim.load(Sim.take()); state.selected = null; state.moving = null; s = Sim.take(); }); return s; };

  const faceWorth = r => r.action === 'Blank' ? 0 : ((r.value || 0) + 1) * ((r.tags || []).some(t => t === 'area' || t === 'column' || t === 'row' || t === 'all') ? 1.6 : 1);
  // 1. Keep or reroll. Each hero on its own: this side against the average of a new throw, and of the best of two if two are left.
  const stat = { think: 0, ids: 0, look: 0, ms: 0 };
  function* planKeeps(root) {
    const keep = {}; let ids, now;
    yield Sim.run(() => { Sim.load(root); state.phase = 'assign'; state.heroes.forEach(h => { h.locked = false; }); root = Sim.take(); ids = livingHeroes().filter(h => h.roll && !h.stunned && !h.charmed && !h.used && (!h.pawn || RULES.pawnsCanReroll)).map(h => h.id); });
    now = yield* quick(root);
    // the shakiest throws first: if time runs out, the rest are judged by the look of the side alone
    const look = {}; Sim.run(() => { Sim.load(root); for (const id of ids) { const h = hero(id), all = liveSides(h).map(faceWorth); look[id] = faceWorth(h.roll) - all.reduce((x, y) => x + y, 0) / all.length; } });
    ids.sort((a, b) => look[a] - look[b]);
    for (const id of ids) {
      stat.ids++; if (tired()) { stat.look++; keep[id] = look[id] >= 0; continue; }
      const vals = []; let n, side; const memo = {};
      Sim.run(() => { Sim.load(root); const h = hero(id); n = liveSides(h).length; side = h.roll.side; });
      for (let i = 1; i <= n; i++) {
        let s, key; yield Sim.run(() => { Sim.load(root); const h = hero(id); h.forced = i; h.roll = rollHero(h); render(); key = `${h.roll.action}${h.roll.value}${(h.roll.tags || []).join()}${h.roll.heavy}`; s = Sim.grab(); });
        vals.push(i === side ? now : memo[key] ?? (memo[key] = yield* quick(s)));
      }
      const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
      let e = mean(vals); for (let r = 1; r < state.rerolls; r++) e = mean(vals.map(v => Math.max(v, e)));
      keep[id] = now >= e - .01;
    }
    return keep;
  }

  // 2. The turn: search, then let the enemies answer.
  async function planTurn(root) {
    const stops = await drive(search(root, CFG.width, CFG.leaves, CFG.tries)); if (!stops) return null;
    let best = null;
    for (const n of stops) {
      if (best && late()) break;
      const v = await afterFoes(n);
      if (live) { await breath(); if (busy() || !state.auto) return null; }
      if (!best || v > best.v + .001) best = { v, path: n.path };
    }
    return best.path;
  }

  // ---------- one visible step ----------
  let plan = null, keepKey = '';
  const dice = () => state.heroes.map(h => h.id + (h.roll ? h.roll.side + h.roll.action : '')).join() + state.rerolls + ':' + state.fight + ':' + state.turn;
  // Do the next thing of the plan if the fight still looks the way it did when we planned it.
  function follow() {
    if (!plan || !plan.length) return false;
    const { x, was } = plan[0]; state.selected = null; state.moving = null; state.warn = null;
    if (sig() !== was) { plan = null; return false; }
    plan.shift(); act(x);
    if (state.phase === 'assign' && !state.anim && sig() === was) { plan = null; return false; } // that tap did nothing here
    return true;
  }
  async function step() {
    if (state.screen !== 'battle' || state.anim || state.rolling || state.picking || state.notice || state.phase === 'enemy') return false;
    if (state.using) { cancelUsing(); return true; }
    if (state.placing) { state.placing = null; render(); }
    if (state.phase === 'formation') { if (formationProblem()) fixFormationAfterDeaths(); startFight(); return true; }
    if (state.phase === 'intent') { plan = null; rollParty(); return true; } // a step costs the die in a fight, so there is nothing to do before the roll
    if (state.phase === 'rolling') {
      const key = dice();
      if (keepKey !== key) {
        const t0 = performance.now(), keep = await drive(planKeeps(rootNow())); stat.think++; stat.ms += performance.now() - t0; if (!keep || dice() !== key) return false;
        keepKey = key;
        for (const h of livingHeroes()) if (h.id in keep && keep[h.id] !== !!h.locked) toggleLock(h.id);
        if (state.rerolls > 0 && Object.values(keep).some(k => !k)) { plan = null; if (live) return true; } // show the locks for a moment, then throw
        else { doneRolling(); return true; }
      }
      if (state.rerolls > 0 && livingHeroes().some(h => !h.locked && !h.stunned && !h.charmed && (!h.pawn || RULES.pawnsCanReroll))) reroll(); else doneRolling();
      return true;
    }
    if (state.phase === 'assign') {
      if (follow()) return true;
      if (!plan) {
        const p = await planTurn(rootNow()); if (!p) return false;
        plan = p; if (follow()) return true;
      }
      plan = null; endTurn(); return true;
    }
    return false;
  }

  // ---------- Auto mode: plays a step, waits for the animations, plays the next ----------
  let timer = 0, thinking = false;
  function tick() {
    clearTimeout(timer);
    if (!state.auto || state.screen !== 'battle' || INSTANT || thinking || Sim.open()) return;
    if (['won', 'lost', 'victory'].includes(state.phase)) return; // you take the reward yourself
    timer = setTimeout(async () => {
      if (!state.auto || thinking) return;
      if (!busy()) {
        thinking = true; live = true;
        try { await step(); } catch (e) { console.warn('Auto', e); plan = null; if (state.phase === 'assign' && !state.anim) endTurn(); else if (state.phase === 'rolling' && !state.rolling) doneRolling(); else if (state.phase === 'intent' && !state.rolling) rollParty(); }
        thinking = false; live = false;
      }
      if (state.auto) tick();
    }, state.phase === 'assign' ? 420 : 350);
  }
  function toggle() { state.auto = !state.auto; plan = null; keepKey = ''; Sfx.select(); render(); tick(); }
  return { step, tick, toggle, CFG, worthNow, worthSoon, unitWorth, stat };
})();
