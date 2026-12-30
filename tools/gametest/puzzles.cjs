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
    const heist = async (step, hp = 5) => { await start('heist'); state.step = step; startBattle('heist'); await nap(20); state.heroes.forEach(h => { h.hp = h.maxHp = hp; }); return heistThief(); }; // low HP: more than 10x theirs and they surrender
    for (let i = 0; i < 6; i++) { // left alone he never moves, the Aegis comes every other turn, and he leaves after 5
      let th = await heist(i % 2 ? 4 : 1, 60); const w = [], n = state.monsters.length;
      for (let t = 1; t <= 5; t++) { th = heistThief(); w.push(`${th.col}${th.aegis ? 'A' : '-'}${cover198(th) ? 'c' : 'o'}`); if (t < 5) await T(); }
      ok(`thief left alone, ${n} crooks`, w.join() === '1Ac,1-c,1Ac,1-c,1Ac', w);
      if (!i) { await T(); ok('gone after 5 turns', state.screen !== 'battle' || !livingMonsters().length, state.screen); }
    }
    let th = await heist(1); const g0 = th.loot, crook = r => state.monsters.find(x => x.heistRole === r), wc = crook('water').col, dmg = v => { heistThief().hp -= v; afterUse(); };
    afterUse(); ok('a blocked hit does not move him', heistThief().col === 1); ok('arrow points at the other crook', next198() === Math.sign(wc - 1));
    dmg(1); ok('hurt: behind the other crook', heistThief().col === wc && cover198(heistThief()) === crook('water')); dmg(1); ok('hurt again: back', heistThief().col === 1);
    snapshot(); dmg(1); undo(); ok('undo puts him back', heistThief().col === 1 && heistThief().hp === 3);
    crook('aegis').hp = 0; afterUse(); ok('Aegis crook down: Aegis gone, in the open, he stays', !heistThief().aegis && !cover198(heistThief()) && heistThief().col === 1);
    crook('water').hp = 0; heistThief().hp = 2; heistThief().seen198 = 3; ok('nobody left: cornered', next198() === 0); heistThief().hp = 0; afterUse(); ok('thief down = win, gold back', state.phase === 'won' && state.gold >= g0, [state.phase, g0, state.gold]);
    th = await heist(1); th.stunned = true; dmg(1); ok('stun pins him', heistThief().col === 1); th = await heist(1); th.hp -= 1; await T(); ok('burn does not move him', heistThief().col === 1);
    ok('no Hide on his die', !heistThief().sides.some(x => x.action === 'Hide'));
    await start('zaza'); const zz = k => state.monsters.find(x => x.kind === k); zz('Vod Blod').hp = 0; zz('Vestia').hp = 0; afterUse(); ok('last of Team Zaza: x4 hits, plain Regenerate', zz('Bianca').sides.filter(x => x.action === 'Regenerate').every(x => x.value <= 4) && zz('Bianca').sides.some(x => x.action === 'Fire' && x.value >= 8), zz('Bianca').sides.map(x => x.action + x.value));
    // --- spread attacks (v201): sword hits from 3 enemies land on 3 units, a kill still comes first, Aelita keeps the old aim ---
    await start('spies'); let spreadOk = true, killOk = true; const sword = { action: 'Dart', value: 1, side: 1, thrown: [] };
    for (let i = 0; i < 30; i++) { state.turn = 10 + i; livingHeroes().forEach(h => { h.hp = 12; h.shield = 0; }); const ids = livingMonsters().slice(0, 3).map(x => smartPick(x, sword, livingHeroes()).id); if (new Set(ids).size < 3) spreadOk = false; const w = livingHeroes()[i % 4]; w.hp = 1; if (smartPick(livingMonsters()[0], sword, livingHeroes()) !== w) killOk = false; }
    ok('three enemies, three targets', spreadOk); ok('a kill still comes first', killOk);
    ok('spread off for Aelita, bosses, Snoopo', ['typhon', 'mid', 'boss', 'snoopo', 'inv15'].every(k => { const f = state.fightKind; state.fightKind = k; const r = !spread201(); state.fightKind = f; return r; }));
    await start('zaza'); ok('Zaza HP 8/6/5', state.monsters.map(x => x.maxHp).sort((a, b) => b - a).join() === '8,6,5', state.monsters.map(x => x.maxHp));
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
    for (const [k, want] of [['fight', ['bigSwing']], ['heist', ['bodyguard', 'getaway']], ['luke', ['bigShot']], ['shadow', ['oneHeart']], ['mid', ['home202', 'shut202', 'sky202']], ['boss', ['bend202', 'iam202', 'leash202']], ['snoopo', []], ['typhon', []]]) { await start(k); const got = [...new Set(state.monsters.flatMap(x => unitPassives(x).map(q => q.id)))].filter(q => PAS199[q]).sort(); ok(`${k} passives`, got.join() === want.join(), got); }
    // --- mid boss (v202) ---
    const foe = k => state.monsters.find(x => x.kind === k), usAt = () => livingHeroes().map(h => h.pos);
    let closedOk = true, hitOk = true, noStun = true, shutN = 0;
    for (let i = 0; i < 25; i++) { await start('mid'); const s = foe('Stratosphere'), z = zone202(s); if (!z || !canClear198(s.mark202)) closedOk = false; if (!hitsOf(s).length || !foeHiding(s)) hitOk = false; if (state.shut202) { shutN++; const [r, c] = state.shut202.cells[0].split(':'); const w = livingHeroes().find(h => Math.abs(ROW_IDX[h.row] - ROW_IDX[r]) + Math.abs(h.pos - c) === 1); if (w && stepOk(w, r, Number(c))) closedOk = false; } await T(); if (foe('Geopolitical').intent.roll.action === 'Stun') noStun = false; }
    ok('mid: a red column that can be emptied, closed squares hold', closedOk, shutN); ok('mid: she is out of reach and hits the column', hitOk); ok('mid: no stun right before she jumps', noStun);
    await start('mid'); let s2 = foe('Stratosphere'); await T(); ok('mid: not dodged, no crash, back behind him', !off198(foe('Stratosphere')) && foe('Stratosphere').row === 'back');
    await start('mid'); s2 = foe('Stratosphere'); livingHeroes().filter(h => h.pos === s2.mark202).forEach(h => { for (const r of ROWS) for (const c of [0, 1, 2]) if (c !== s2.mark202 && h.pos === s2.mark202 && !memberAt(r, c)) { h.row = r; h.pos = c; } });
    await T(); s2 = foe('Stratosphere'); ok('mid: empty column, she crashes in front, double damage', off198(s2) && s2.row === 'front' && !hitsOf(s2).length && hit(state.heroes[0], s2, 2) === 4);
    foe('Geopolitical').hp = 0; afterUse(); ok('mid: last one hits the button', !!foe('Stratosphere').suit && state.phase !== 'won'); await T(); await T(); await T(); ok('mid: suit comes off after 2 turns', !foe('Stratosphere').suit); foe('Stratosphere').hp = 0; afterUse(); ok('mid: both down = win', state.phase === 'won');
    // --- final boss (v202) ---
    await start('boss'); let inf = foe('Infinite'); const hp0 = inf.maxHp; ok('boss: turn 1 one column', state.monsters.every(x => x.col === 1)); inf.hp = 0; afterUse(); ok('boss: down is not out', state.phase !== 'won' && inf.down202); await T(); inf = foe('Infinite');
    ok('boss: he gets back up, Thorns start over', inf.hp === 5 && inf.thorns === 1 && !inf.down202, [inf.hp, inf.thorns]); ok('boss: Penumbra steps out on turn 2', foe('Penumbra').row === 'front' && foe('Penumbra').col !== 1); await T(); ok('boss: the dog on turn 3', foe('Catastrophe').row === 'front' && foe('Penumbra').row === 'back');
    foe('Catastrophe').hp = 0; afterUse(); foe('Infinite').hp = 0; foe('Penumbra').hp = 0; afterUse(); inf = foe('Infinite'); ok('boss: crew down = suit, full HP', state.phase !== 'won' && !!inf.suit && inf.hp === hp0 && inf.stunned, [inf.hp, hp0]);
    state.heroes.forEach(h => { h.hp = h.maxHp = 40; h.dead = false; }); await T(); inf = foe('Infinite'); const z2 = zone202(inf); ok('boss: do or die, two columns', z2 && z2.size === 6 && hitsOf(inf).every(x => x.hero.pos !== inf.safe202 && x.dmg === 4)); await T(); inf = foe('Infinite'); ok('boss: always off balance after it, no Thorns', off198(inf) && !inf.thorns && !!inf.suit);
    await T(); ok('boss: swings again', die202(foe('Infinite'))); foe('Infinite').hp = 0; afterUse(); ok('boss: now he stays down = win', state.phase === 'won', state.phase);
    // --- the rest: no cap, no give-up, bosses untouched ---
    for (const k of ['shadow', 'zaza', 'mid']) { await start(k); state.turn = 7; startTurn(); await nap(20); ok(`${k} goes past turn 6`, livingMonsters().length > 0 && state.phase !== 'won' && kind198() === null && !!1); }
    await start('fight'); state.smallFight = 2; startBattle('fight'); ok('fight 2 is a normal fight', !state.monsters.some(x => x.brute198), state.monsters.map(x => x.name));
    return out;
  });
  console.log(r.join('\n')); console.log(errs.length ? 'ERRORS ' + JSON.stringify([...new Set(errs)].slice(0, 6)) : 'no page errors');
  await b.close();
})();
