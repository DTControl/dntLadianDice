// Whole Act 1 runs, played by the Auto AI (js/bot.js), with data on every fight.
//   node runs.cjs [port] [runs] [first seed] [out.jsonl]     then: node runs_report.cjs out.jsonl
//   LOOT=first takes the first reward, never shops (the old test). LOOT=v1 never moves an item once it is on. Default: LOOT=smart, see "the loot brain".
//   SNAP=file.jsonl also saves every fight as it starts, for fights.cjs (the same fights again with another bot).
//   CFG='{"foe":7}' tries other Bot.CFG weights. BOT=path tries another bot.js. W=4 pages at once.
const { chromium } = require('playwright'), fs = require('fs');
const port = process.argv[2] || 4322, n = +(process.argv[3] || 20), seed0 = +(process.argv[4] || 1), out = process.argv[5] || 'runs.jsonl';
const LOOT = process.env.LOOT || 'smart', CFG = JSON.parse(process.env.CFG || '{}'), W = +(process.env.W || 4);
(async () => {
  const b = await chromium.launch(), seeds = Array.from({ length: n }, (_, i) => seed0 + i), rows = [];
  fs.writeFileSync(out, ''); if (process.env.SNAP) fs.writeFileSync(process.env.SNAP, '');
  await Promise.all(Array.from({ length: W }, async () => {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = new Set();
    p.on('pageerror', e => errs.add(e.message.slice(0, 200)));
    if (process.env.BOT) await p.route('**/js/bot.js*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(process.env.BOT, 'utf8') }));
    await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForTimeout(1500);
    await p.evaluate(setup, [LOOT, CFG]);
    while (seeds.length) {
      const seed = seeds.shift(), t = Date.now();
      const r = await p.evaluate(s => Promise.race([playRun(s), new Promise(r => setTimeout(() => r({ seed: s, err: `hung: ${state.fightKind} turn ${state.turn} ${state.phase} ${state.screen}`, log: [] }), 150000))]), seed).catch(e => ({ seed, err: e.message.slice(0, 300), log: [] }));
      if (process.env.SNAP) for (const l of r.log) if (l.snap) fs.appendFileSync(process.env.SNAP, JSON.stringify({ seed, k: l.k, end: l.end, snap: l.snap }) + '\n');
      for (const l of r.log) delete l.snap;
      r.sec = (Date.now() - t) / 1000; rows.push(r); fs.appendFileSync(out, JSON.stringify(r) + '\n');
      if (r.err) { await p.reload(); await p.waitForTimeout(1500); await p.evaluate(setup, [LOOT, CFG]); }
    }
    if (errs.size) console.log('page errors', [...errs].slice(0, 5));
  }));
  console.log(`${LOOT}: ${rows.filter(r => r.ok).length} of ${rows.length} runs cleared Act 1, ${rows.filter(r => r.err).length} broke`);
  await b.close();
})();

// ---------- in the page ----------
function setup([LOOT, CFG]) {
  Object.assign(Bot.CFG, { capped: true }, CFG); INSTANT = true;
  window.render = () => { if (state.screen === 'battle') { sweepCommanders(); applyPassives(); noteDeaths(); } state.placing = null; };
  const smart = LOOT !== 'first'; // v1: smart picks, but an item stays on whoever got it first

  // ----- the loot brain -----
  // (a side's and a unit's worth live in js/bot.js: the fight AI weighs its heroes and pawns with the same numbers)
  const unitWorth = Bot.unitWorth, OLD = LOOT === 'v1';
  const withItem = (h, k) => unitWorth({ ...h, items: [...(h.items || []), k] }) - unitWorth(h);
  const units = () => livingHeroes().filter(h => !h.escort), room = () => units().filter(h => (h.items || []).length < ITEM_SLOTS);
  const bestHolder = k => room().map(h => [withItem(h, k), h]).sort((a, b) => b[0] - a[0])[0] || [0, null];
  // Who wears what, over the whole party and every item it owns: deal them out, then move and trade as long as that helps.
  // Gear on a unit that is about to die counts for less.
  // Somebody has to reach the back row: Aelita stands behind her girls and behind your own seduced stone. Parties of five with
  // enough Ranged, Targeted or column sides beat her in 3 turns, all-melee ones needed 11.
  const CREW = [4, 2], reach = h => { const f = modFlags(h), far = has(allMods(h), 'allKw').some(m => m.kw === 'targeted'); return liveSides(h).filter(s => ['Damage', 'Colossus', 'Poison', 'Stun', 'Doom'].includes(s.action) && (f.ranged || far || (s.tags || []).some(t => ['ranged', 'targeted', 'column', 'all'].includes(t)))).length * (h.pawn ? 1 : 1.7); };
  const has = (ms, t) => ms.filter(m => m.type === t);
  const lack = () => { const r = units().reduce((t, h) => t + reach(h), 0); return r >= 5 ? 0 : .5; };
  const lasts = h => .55 + .45 * Math.min(1, h.hp / 7);
  function deal(pool) {
    const us = units(), on = us.map(() => []), memo = new Map();
    const w = (i, l) => { const k = i + ':' + [...l].sort().join(); let v = memo.get(k); if (v == null) memo.set(k, v = lasts(us[i]) * unitWorth({ ...us[i], items: l })); return v; };
    const left = [...pool], without = (l, k) => { const o = [...l]; o.splice(o.indexOf(k), 1); return o; };
    while (left.length) {
      let top = null; for (const k of new Set(left)) us.forEach((h, i) => { if (on[i].length < ITEM_SLOTS) { const v = w(i, [...on[i], k]) - w(i, on[i]); if (!top || v > top.v) top = { v, i, k }; } });
      if (!top || top.v <= .01) break; on[top.i].push(top.k); left.splice(left.indexOf(top.k), 1);
    }
    for (let go = true, n = 0; go && n < 12; n++) { go = false;
      for (let i = 0; i < us.length; i++) for (let j = 0; j < us.length; j++) if (i !== j) for (const k of [...on[i]]) {
        if (!on[i].includes(k)) continue; const now = w(i, on[i]) + w(j, on[j]), a = without(on[i], k); let best = null;
        if (on[j].length < ITEM_SLOTS) best = { v: w(i, a) + w(j, [...on[j], k]), a, b: [...on[j], k] };
        for (const q of on[j]) { const x = [...a, q], y = [...without(on[j], q), k], v = w(i, x) + w(j, y); if (!best || v > best.v) best = { v, a: x, b: y }; }
        if (best && best.v > now + .02) { on[i] = best.a; on[j] = best.b; go = true; }
      } }
    return { us, on, left, v: us.reduce((t, h, i) => t + w(i, on[i]), 0) + .5 * Math.min(5, us.reduce((t, h, i) => t + reach({ ...h, items: on[i] }), 0)) };
  }
  const owned = () => [...units().flatMap(h => h.items || []), ...(state.stash || [])].filter(k => ITEMS[k]);
  const gearOf = k => OLD ? bestHolder(k)[0] : gearGain(k);
  const gearGain = k => { const o = owned(); return deal([...o, k]).v - deal(o).v; };
  const joinWorth = k => { const d = HEROES[k], h = makeMember(k, 1, 'front'); return unitWorth(h) + .25 * d.levels[1].hp + (OLD ? 0 : (units().length < 5 ? CREW[0] : units().length < 7 ? CREW[1] : 0) + lack() * reach({ ...h, items: [] })); }; // five units or more won every one of 383 replayed final bosses
  const hurt = () => livingHeroes().filter(h => !h.escort).map(h => h.maxHp - h.hp);
  function lootWorth(k) { // a reward: "hero:x", "heal:full" or an item
    if (k === 'heal:full') return .28 * Math.max(0, ...hurt());
    if (String(k).startsWith('hero:')) return livingHeroes().length < PARTY_MAX ? joinWorth(k.slice(5)) : 0;
    return ITEMS[k] ? OLD ? bestHolder(k)[0] : gearGain(k) : 0;
  }
  const argmax = (a, f) => a.reduce((b, x, i) => { const v = f(x); return v > b.v ? { v, x, i } : b; }, { v: -1e9 }).x;
  const snapNow = () => { const o = {}; for (const k in state) if (!['undo', 'log', 'test', 'route', 'previews', 'hidden', 'ui', 'spot'].includes(k) && state[k] !== undefined) o[k] = state[k]; return JSON.parse(JSON.stringify(o)); };
  // rerolls left over when the throwing stops (pawns can't reroll, so only turns with a hero count)
  let rr = null; const done = doneRolling; doneRolling = function () { if (rr && !Sim.open() && state.phase === 'rolling' && canReroll()) rr[Math.min(2, state.rerolls)]++; return done.apply(this, arguments); }; // eslint-disable-line no-global-assign
  let took = [], spentGold = 0;
  function wear() {
    if (!smart) { for (const k of [...(state.stash || [])]) { const h = room().sort((x, y) => (x.pawn ? 1 : 0) - (y.pawn ? 1 : 0) || (x.items || []).length - (y.items || []).length)[0]; if (!h || !ITEMS[k]) break; put(k, h); } return; }
    if (!OLD) {
      const d = deal(owned()); let moved = false;
      d.us.forEach((h, i) => { if ([...(h.items || [])].sort().join() !== [...d.on[i]].sort().join()) { moved = true; h.items = d.on[i]; } });
      if (moved) { state.stash = [...(state.stash || []).filter(k => !ITEMS[k]), ...d.left]; d.us.forEach(gearHp); } return;
    }
    while ((state.stash || []).some(k => ITEMS[k])) { // the strongest pairing first
      let top = null; for (const k of new Set(state.stash)) { const [v, h] = ITEMS[k] ? bestHolder(k) : [0]; if (h && (!top || v > top.v)) top = { v, h, k }; }
      if (!top || top.v <= .01) break; put(top.k, top.h);
    }
  }
  const put = (k, h) => { h.items = [...(h.items || []), k]; gearHp(h); state.stash.splice(state.stash.indexOf(k), 1); };
  function lineUp() { // melee dice in front, the rest right behind someone
    const mel = h => liveSides(h).filter(s => ['Damage', 'Colossus'].includes(s.action) && !(s.tags || []).some(t => t === 'ranged' || t === 'targeted')).length >= 2;
    const c = [['front', 1], ['front', 0], ['front', 2], ['mid', 1], ['mid', 0], ['mid', 2], ['back', 1], ['back', 0], ['back', 2]];
    livingHeroes().sort((x, y) => (mel(y) - mel(x)) || y.hp - x.hp).forEach((h, i) => { [h.row, h.pos] = c[i]; });
  }
  const equip = () => { wear(); lineUp(); };
  function shop() {
    const j = state.jacha; if (!smart) return;
    for (let g = 0; g < 8; g++) {
      const val = it => it.sold || jcPrice(it) > state.gold ? 0 : it.kind === 'gear' ? gearOf(it.key) : it.kind === 'hero' ? lootWorth('hero:' + it.key) : it.kind === 'bag' ? ({ heal: .22 * Math.min(CONSUMABLES[it.key].effect.value, Math.max(0, ...hurt())), boost: .15 * CONSUMABLES[it.key].effect.value }[CONSUMABLES[it.key].effect.type] || 0) : 0;
      const it = argmax(j.items, x => val(x)); if (!it || val(it) < .15) break;
      state.gold -= jcPrice(it); spentGold += jcPrice(it); it.sold = true; took.push('bought ' + jcDef(it).name);
      if (it.kind === 'gear') { (state.stash = state.stash || []).push(it.key); wear(); } else if (it.kind === 'hero') { const h = makeMember(it.key, 1, 'front'); if (seat(h, 'front')) state.heroes.push(h); } else state.bag[it.key] = (state.bag[it.key] || 0) + 1;
    }
  }
  // Euler's scenes: her teammate, her gift, and the choice before the Typhoon.
  const auto = evsAutoplay;
  evsAutoplay = function () {
    const a = state.actStart;
    if (smart) {
      if (a.heroes.length) { const k = argmax(a.heroes, joinWorth); took.push('teammate ' + HEROES[k].name); a.heroes = [k]; }
      if ((a.items || []).length) {
        const val = it => it.kind === 'gear' ? gearOf(it.key) : it.key === 'heal' ? .28 * hurt().reduce((x, y) => x + y, 0) : it.key === 'item' ? 2.2 : livingHeroes().length < PARTY_MAX ? 3.2 : 0;
        const it = argmax(a.items, val); a.items = [it]; took.push((it.kind === 'ty' ? 'Typhoon: ' : 'gift ') + jcDef(it).name);
      }
    } else if ((a.items || []).length) took.push((a.items[0].kind === 'ty' ? 'Typhoon: ' : 'gift ') + jcDef(a.items[0]).name);
    return auto.apply(this, arguments);
  };
  window.welcome = (h, after) => { if (livingHeroes().length < PARTY_MAX && seat(h, 'front')) state.heroes.push(h); if (after === 'snoopo') snoopoFight(); if (after === 'step') finishNode(); };

  window.playRun = async function (seed) {
    let a = seed * 7919 + 17; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const starters = ['laedina', 'akuma', 'gideon', 'stinger', 'balasar', 'baltus', 'edgar', 'rodrik', 'kichiro', 'kalius', 'dundee'];
    Object.assign(state, { notice: null, team: null, makeRoom: null, lukeTalk: null, snoopo: null, arenaPick: null, jacha: null, inv15: null, inv15Done: false, actEndShown: null, tops: false, seenEvents: [] });
    labRun('start'); state.inv15 = null; state.heroes = []; state.gold = 0; took = []; spentGold = 0;
    const st = starters[seed % starters.length], log = []; state.heroes.push(makeMember(st, 1, 'mid')); state.heroes[0].pos = 1; state.picked = st;
    const nap = ms => new Promise(r => setTimeout(r, ms)), team = () => state.heroes.filter(h => !h.dead && !h.escort), hpOf = l => l.reduce((s, h) => s + h.hp, 0);
    const list = l => l.map(h => `${h.name.split(' ')[0]} ${h.hp}/${h.maxHp}`).join(', ');
    startAct();
    let g = 0, fightNo = -1, rec = null, stuck = 0, ghp = {}, mhp = {}, turn = 0, why = '';
    const watch = () => { // who lost HP since the last look
      for (const h of state.heroes) { const was = ghp[h.id]; if (was != null && !h.escort && h.hp < was) rec.taken += was - h.hp; if (was > 0 && (h.dead || h.hp <= 0) && !h.escort) rec.dead.push({ who: h.name.split(' ')[0], pawn: !!h.pawn, turn: state.turn, by: h.killedBy ? `${h.killedBy.who}: ${h.killedBy.how}` : '?' }); ghp[h.id] = h.dead ? 0 : h.hp; }
      for (const m of state.monsters) { const was = mhp[m.id]; if (was != null && m.hp < was) rec.dealt += was - m.hp; mhp[m.id] = m.hp; }
    };
    const close = () => { if (!rec) return; if (state.phase !== 'map') watch(); rec.end = rec.k === 'arena' && state.phase !== 'won' && state.phase !== 'reward' ? 'lost' : state.phase; rec.out = team().length; rec.hpOut = hpOf(team()); rec.foesLeft = state.monsters.filter(m => m.hp > 0).map(m => `${m.name} ${m.hp}`).join(', '); rec.left = list(team()); log.push(rec); rec = null; };
    while (g++ < 5000) {
      if (state.notice) { closeNotice(); continue; } if (state.makeRoom) { keepTeam(); continue; }
      if (state.lukeTalk) { lkSkip(); if (state.lukeTalk && state.lukeTalk.choosing) lkPick('duel'); continue; }
      if (state.snoopo) { snSkip(); continue; }
      if (state.arenaPick) { state.arenaPick.sel = livingHeroes().filter(h => !h.escort).sort((x, y) => smart ? unitWorth(y) * 2 + y.hp - unitWorth(x) * 2 - x.hp : (x.pawn - y.pawn) || y.hp - x.hp).slice(0, state.arenaPick.n).map(h => String(h.id)); arenaGo(); continue; }
      if (state.jacha) { const j = state.jacha; shop(); equip(); closeJacha(); if (j.done) j.done(j); else { state.phase = 'map'; finishNode(); } continue; }
      if (state.phase === 'reward') { close(); const k = smart ? argmax(state.reward, lootWorth) : state.reward[0]; took.push(k === 'heal:full' ? 'Field Dressing' : String(k).startsWith('hero:') ? 'recruit ' + HEROES[k.slice(5)].name : ITEMS[k].name); takeReward(k); equip(); continue; }
      if (state.team) { equip(); if (state.team) closeTeam(); continue; }
      if (state.act > 1 || state.inv15 || state.actEndShown || state.phase === 'victory') break;
      if (state.phase === 'lost') { close(); why = 'wiped'; break; }
      if (state.phase === 'won') { close(); afterWin(); continue; }
      if (state.screen === 'battle') {
        if (state.phase === 'enemy') { await nap(15); if (state.phase === 'enemy') continue; }
        if (state.fight !== fightNo || !rec) {
          close(); fightNo = state.fight; turn = 0; ghp = {}; mhp = {};
          rec = { k: state.fightKind, step: state.step, foes: state.monsters.map(m => m.name).join(', '), foeHp: state.monsters.reduce((s, m) => s + m.hp, 0), in: team().length, hpIn: hpOf(team()), maxIn: team().reduce((s, h) => s + h.maxHp, 0), start: list(team()), power: +team().reduce((s, h) => s + unitWorth(h), 0).toFixed(1), items: team().reduce((s, h) => s + (h.items || []).length, 0), gold: state.gold, turns: 0, dealt: 0, taken: 0, threat: 0, dead: [], rr: [0, 0, 0],
            gear: team().filter(h => (h.items || []).length).map(h => `${h.name.split(' ')[0]}: ${h.items.map(k => ITEMS[k] ? ITEMS[k].name : k).join(' + ')}`).join(', ') };
          rec.snap = snapNow();
        }
        watch(); rec.turns = state.turn; rr = rec.rr;
        if (state.phase === 'intent' && state.turn !== turn) { turn = state.turn; rec.threat += livingHeroes().filter(h => !h.escort && !h.charmed).reduce((s, h) => s + (incoming(h).raw || 0), 0); } // what would land if you did nothing
        if (state.turn > 40) { close(); why = 'stalemate'; break; }
        await Bot.step(); if (rec && state.fight === fightNo && state.screen === 'battle') watch(); continue;
      }
      if (state.actStart) { evsAutoplay(); continue; }
      equip(); if (++stuck > 40) { why = `stuck ${state.phase} ${state.screen}`; break; } await nap(0);
      if (state.screen === 'map' && !state.event) storyEnter(state.step); else if (state.event) { state.event = null; finishNode(); }
    }
    close(); const ok = !!state.actEndShown || state.act > 1;
    return { seed, st, ok, step: state.step, why: ok ? 'cleared' : why || 'loop', log, took, spentGold, gold: state.gold, turns: log.reduce((s, l) => s + l.turns, 0) };
  };
}
