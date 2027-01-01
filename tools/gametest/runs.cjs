// Whole Act 1 runs, played by the Auto AI (js/bot.js), with data on every fight.
//   node runs.cjs [port] [runs] [first seed] [out.jsonl]     then: node runs_report.cjs out.jsonl
//   LOOT=first takes the first reward, never shops (the old test). Default: LOOT=smart, see "the loot brain".
//   CFG='{"foe":7}' tries other Bot.CFG weights. BOT=path tries another bot.js. W=4 pages at once.
const { chromium } = require('playwright'), fs = require('fs');
const port = process.argv[2] || 4322, n = +(process.argv[3] || 20), seed0 = +(process.argv[4] || 1), out = process.argv[5] || 'runs.jsonl';
const LOOT = process.env.LOOT || 'smart', CFG = JSON.parse(process.env.CFG || '{}'), W = +(process.env.W || 4);
(async () => {
  const b = await chromium.launch(), seeds = Array.from({ length: n }, (_, i) => seed0 + i), rows = [];
  fs.writeFileSync(out, '');
  await Promise.all(Array.from({ length: W }, async () => {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = new Set();
    p.on('pageerror', e => errs.add(e.message.slice(0, 200)));
    if (process.env.BOT) await p.route('**/js/bot.js*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(process.env.BOT, 'utf8') }));
    await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForTimeout(1500);
    await p.evaluate(setup, [LOOT, CFG]);
    while (seeds.length) {
      const seed = seeds.shift(), t = Date.now();
      const r = await p.evaluate(s => Promise.race([playRun(s), new Promise(r => setTimeout(() => r({ seed: s, err: `hung: ${state.fightKind} turn ${state.turn} ${state.phase} ${state.screen}`, log: [] }), 150000))]), seed).catch(e => ({ seed, err: e.message.slice(0, 300), log: [] }));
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
  const smart = LOOT === 'smart';

  // ----- the loot brain -----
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
  const withItem = (h, k) => unitWorth({ ...h, items: [...(h.items || []), k] }) - unitWorth(h);
  const room = () => livingHeroes().filter(h => !h.escort && (h.items || []).length < ITEM_SLOTS);
  const bestHolder = k => room().map(h => [withItem(h, k), h]).sort((a, b) => b[0] - a[0])[0] || [0, null];
  const joinWorth = k => { const d = HEROES[k], h = makeMember(k, 1, 'front'); return unitWorth(h) + .25 * d.levels[1].hp; };
  const hurt = () => livingHeroes().filter(h => !h.escort).map(h => h.maxHp - h.hp);
  function lootWorth(k) { // a reward: "hero:x", "heal:full" or an item
    if (k === 'heal:full') return .28 * Math.max(0, ...hurt());
    if (String(k).startsWith('hero:')) return livingHeroes().length < PARTY_MAX ? joinWorth(k.slice(5)) : 0;
    return ITEMS[k] ? bestHolder(k)[0] : 0;
  }
  const argmax = (a, f) => a.reduce((b, x, i) => { const v = f(x); return v > b.v ? { v, x, i } : b; }, { v: -1e9 }).x;
  let took = [], spentGold = 0;
  function wear() {
    if (!smart) { for (const k of [...(state.stash || [])]) { const h = room().sort((x, y) => (x.pawn ? 1 : 0) - (y.pawn ? 1 : 0) || (x.items || []).length - (y.items || []).length)[0]; if (!h || !ITEMS[k]) break; put(k, h); } return; }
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
      const val = it => it.sold || jcPrice(it) > state.gold ? 0 : it.kind === 'gear' ? bestHolder(it.key)[0] : it.kind === 'hero' ? lootWorth('hero:' + it.key) : it.kind === 'bag' ? ({ heal: .22 * Math.min(CONSUMABLES[it.key].effect.value, Math.max(0, ...hurt())), boost: .15 * CONSUMABLES[it.key].effect.value }[CONSUMABLES[it.key].effect.type] || 0) : 0;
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
        const val = it => it.kind === 'gear' ? bestHolder(it.key)[0] : it.key === 'heal' ? .28 * hurt().reduce((x, y) => x + y, 0) : it.key === 'item' ? 2.2 : livingHeroes().length < PARTY_MAX ? 3.2 : 0;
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
          rec = { k: state.fightKind, step: state.step, foes: state.monsters.map(m => m.name).join(', '), foeHp: state.monsters.reduce((s, m) => s + m.hp, 0), in: team().length, hpIn: hpOf(team()), maxIn: team().reduce((s, h) => s + h.maxHp, 0), start: list(team()), power: +team().reduce((s, h) => s + unitWorth(h), 0).toFixed(1), items: team().reduce((s, h) => s + (h.items || []).length, 0), gold: state.gold, turns: 0, dealt: 0, taken: 0, threat: 0, dead: [] };
        }
        watch(); rec.turns = state.turn;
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
