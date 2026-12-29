// v198 checks: the three puzzle fights follow their rules. No win rates, nothing is balanced here. Usage: node puzzles.cjs [port]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), port = process.argv[2] || 4322;
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'warning' && !/GL Driver/.test(m.text()) && errs.push(m.text()));
  await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForTimeout(1200);
  const r = await p.evaluate(async () => {
    INSTANT = true; const out = [], ok = (n, c, x) => out.push(`${c ? 'ok  ' : 'FAIL'} ${n}${x !== undefined ? ' ' + JSON.stringify(x) : ''}`);
    const nap = ms => new Promise(r => setTimeout(r, ms));
    const start = async kind => { labRun('s0'); state.act = 1; state.smallFight = 0; state.heroes.forEach(h => { h.hp = h.maxHp = 12; }); startBattle(kind); await nap(20); };
    const T = async () => { if (state.phase === 'intent') state.phase = 'assign'; await endTurn(); await nap(10); };
    const hit = (h, m, v) => { h.roll = { action: 'Damage', value: v, tags: ['ranged', 'light'], label: 'x', side: 1, thrown: [] }; h.used = false; h.stunned = false; const t = m; const raw = v + heroAttackBonus(h, t, h.roll); t.hp = Math.max(0, t.hp - raw); afterUse(); return raw; };
    // --- first battle ---
    const crews = new Set(); let clearable = 0, N = 40, slash = 0, front = 0;
    for (let i = 0; i < N; i++) { await start('fight'); crews.add(state.monsters.map(m => m.kind || m.name).join('+')); const m = brute198(); if (m.intent.roll.action === 'Slash') slash++; if (canClear198(m.mark198.pos)) clearable++; if (!cover198(m) && hitsOf(m).length) front++; }
    ok('opener crews', crews.size === 4, [...crews]); ok('turn 1 is a slash', slash === N); ok('marked column can be emptied', clearable === N); ok('mark hits someone, brute in front', front === N);
    await start('fight'); let m = brute198(); const c0 = m.mark198.pos;
    livingHeroes().filter(h => h.pos === c0).forEach(h => { for (const r of ROWS) for (const c of [0, 1, 2]) if (c !== c0 && h.pos === c0 && !memberAt(r, c)) { h.row = r; h.pos = c; } });
    ok('cleared column hits nobody', hitsOf(m).length === 0); await T(); m = brute198();
    ok('turn 2: off balance, blank', state.turn === 2 && off198(m) && m.intent.roll.action === 'Blank'); ok('x2 damage', hit(state.heroes[0], m, 2) === 4);
    hit(state.heroes[1], m, 3); ok('brute down = win', state.phase === 'won' && !livingMonsters().length, state.phase);
    await start('fight'); await T(); ok('not dodged: turn 2 is a sword, no stumble', !off198(brute198()) && brute198().intent.roll.action === 'Sword'); const c1 = brute198().mark198.pos; await T();
    if (brute198() && brute198().hp > 0) ok('turn 3 slash on another column if there is one', brute198().intent.roll.action === 'Slash', [c1, brute198().mark198.pos]);
    // --- criminals ---
    for (let i = 0; i < 6; i++) {
      await start('heist'); state.heroes.forEach(h => { h.hp = h.maxHp = 60; }); state.step = i % 2 ? 3 : 0; startBattle('heist'); await nap(20);
      state.heroes.forEach(h => { h.hp = h.maxHp = 60; }); const w = [];
      for (let t = 1; t <= 5; t++) { const th = heistThief(), c = cover198(th); w.push(`${th.col}${c ? c.heistRole === 'aegis' ? 'A' : 'c' : 'o'}:${th.intent.roll.action}${th.aegis ? '+Aegis' : ''}`); if (t < 5) await T(); }
      const good = w.every(x => /A:Backstab\+Aegis|c:Hide$|o:Backstab$/.test(x)); ok(`thief run ${state.monsters.length} crooks`, good, w);
      if (!i) { await T(); ok('gone after 5 turns', state.screen !== 'battle' || !livingMonsters().length, state.screen); }
    }
    await start('heist'); const g0 = heistThief().loot; let th = heistThief(), a = cover198(th); a.hp = 0; afterUse(); ok('cover down: exposed, no Aegis', !cover198(th) && !th.aegis);
    await T(); th = heistThief(); ok('turn 2 position', true, th.col); th.hp = 0; afterUse(); ok('thief down = win, gold back', state.phase === 'won' && state.gold >= g0, [state.phase, g0, state.gold]);
    await start('heist'); while (state.turn < 4) await T(); th = heistThief(); a = cover198(th); const hid = foeHiding(th); if (a) { a.hp = 0; afterUse(); } ok('hidden behind the Dampen crook, exposed when he falls', hid && !foeHiding(th), th.intent.roll.action);
    await start('heist'); th = heistThief(); th.stunned = true; await T(); ok('stun holds him', heistThief().col === 1);
    // --- Luke ---
    await start('luke'); let l = luke198(); const where = state.monsters.map(x => `${x.kind}@${x.row}${x.col}`);
    ok('Luke aims Hammer 5', l.intent.roll.action === 'Hammer' && l.intent.roll.value === 5, where); hit(state.heroes[0], l, 3); ok('3 damage: still up', shotUp198(l)); hit(state.heroes[1], l, 1); ok('4 damage: broken', off198(l) && l.stunned && !hitsOf(l).length);
    ok('x2 after the break', hit(state.heroes[2], l, 1) === 2, l.hp); await T(); l = luke198(); ok('turn 2: no hammer, balance back', !off198(l) && l.intent.roll.action !== 'Hammer', l.intent.roll.action);
    await T(); l = luke198(); if (l.hp > 0) ok('turn 3: aims again', shotUp198(l)); l.hp = 0; afterUse(); ok('Luke down = win', state.phase === 'won' || state.screen !== 'battle', state.phase);
    // --- Shadow remnants (v199) ---
    for (let i = 0; i < 12; i++) { state.shadowStage = 1 + i % 3; await start('shadow'); state.shadowStage = 1 + i % 3; startBattle('shadow'); await nap(20); if (!heart199() || heart199().row === 'back' || livingMonsters().filter(x => x.heart199).length !== 1 || livingMonsters().filter(x => x.next199).length !== 1 || next199() === heart199()) ok('one core, one next', false, i); }
    state.shadowStage = 1; await start('shadow'); state.monsters.forEach(x => { x.hp = x.maxHp = 9; }); let c = heart199(), n = next199(), d = livingMonsters().find(x => x !== c);
    const v = [1, 2, 3, 5].map(q => { d.hp = 9; return hit(state.heroes[0], d, q); }); ok('half on the others (1,2,3,5)', v.join() === '1,1,1,2', v); ok('full on the core', hit(state.heroes[0], c, 3) === 3);
    snapshot(); c.hp = 0; afterUse(); ok('carrier dies: jumps to the one shown', heart199() === n && next199() && next199() !== n); undo(); ok('undo brings it back', heart199().id === c.id && next199().id === n.id);
    n = next199(); await T(); ok('jumps every turn', heart199().id === n.id); livingMonsters().slice(1).forEach(x => { x.hp = 0; }); afterUse(); ok('last beast takes full damage', heart199() === livingMonsters()[0] && hit(state.heroes[0], livingMonsters()[0], 3) === 3);
    // --- passives (v199) ---
    for (const [k, want] of [['fight', ['bigSwing']], ['heist', ['bodyguard', 'getaway']], ['luke', ['bigShot']], ['shadow', ['oneHeart']], ['mid', []], ['snoopo', []], ['typhon', []]]) { await start(k); const got = [...new Set(state.monsters.flatMap(x => unitPassives(x).map(q => q.id)))].filter(q => PAS199[q]).sort(); ok(`${k} passives`, got.join() === want.join(), got); }
    // --- the rest: no cap, no give-up, bosses untouched ---
    for (const k of ['shadow', 'zaza', 'mid']) { await start(k); state.turn = 7; startTurn(); await nap(20); ok(`${k} goes past turn 6`, livingMonsters().length > 0 && state.phase !== 'won' && kind198() === null && !!1); }
    await start('fight'); state.smallFight = 2; startBattle('fight'); ok('fight 2 is a normal fight', !state.monsters.some(x => x.brute198), state.monsters.map(x => x.name));
    return out;
  });
  console.log(r.join('\n')); console.log(errs.length ? 'ERRORS ' + JSON.stringify([...new Set(errs)].slice(0, 6)) : 'no page errors');
  await b.close();
})();
