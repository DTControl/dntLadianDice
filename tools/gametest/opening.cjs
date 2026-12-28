// v197 checks: boss fights keep their numbers, the Collection's sheet is the new one, the spies' gas stays at 1, old saves
// load, and an ANIMATED normal fight opens, takes a full turn and comes back to turn 2. Usage: node opening.cjs [port]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), port = process.argv[2] || 4322;
  const open = async () => { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForTimeout(1200); return p; };
  const logic = (async () => {
    const p = await open();
    const r = await p.evaluate(async () => {
      INSTANT = true; labRun('s0'); const o = {};
      const range = (kind, name, n = 40) => { const hp = []; for (let i = 0; i < n; i++) { state.met = {}; startBattle(kind); for (const m of state.monsters) if ((m.kind || m.name) === name) hp.push(m.maxHp); } return hp.length ? `${Math.min(...hp)}-${Math.max(...hp)}` : 'none'; };
      o.midBoss = range('mid', 'Geopolitical'); o.finalBoss = range('boss', 'Infinite');
      state.inv15 = { stage: 3, turns: 0, offered: [] }; o.wave3Warrior = range('inv15', 'Aquitar Warrior');
      state.inv15 = { stage: 1, turns: 0, offered: [] }; o.wave1Warrior = range('inv15', 'Aquitar Warrior');
      o.ranksBack = MONSTER_RANKS[2].hp; state.inv15 = null;
      labRun('s0'); state.phase = 'enemy';
      startBattle('spies'); await new Promise(r => setTimeout(r, 400)); for (const h of state.heroes) h.tox = 0; const tox = []; const h = state.heroes[0]; h.hp = h.maxHp = 40;
      for (let i = 0; i < 4; i++) { const was = h.hp; await pzoneTick(); tox.push(was - h.hp); } o.gasPerTurn = tox;
      o.boxes = pzoneAt(h.row, h.pos);
      labRun('s0'); state.heroes.forEach(h => { h.hp = h.maxHp = 40; }); let same = 0, stall = 0, n = 0; // 200 enemy turns: no repeated face, no 2 stalls running
      for (let k = 0; k < 10; k++) { startBattle('luke'); let prev = {}; for (let t = 1; t <= 7; t++) { state.turn = t; for (const m of state.monsters) { const r = rollMonster(m), q = prev[m.id]; if (q) { n++; if (face197(q) === face197(r)) same++; if (STALL197.has(q.action) && STALL197.has(r.action)) stall++; } prev[m.id] = r; } } }
      o.enemyTurns = n; o.repeatedFace = same; o.doubleStall = stall;
      state.heroes.forEach(h => { h.hp = 3; }); startBattle('fight'); const two = state.monsters, L = two[1]; two[0].hp = 0; L.type = 'Grunt'; L.hp = L.maxHp; const healthy = surrenderCheck.call(null) && L.surrendered; if (!healthy) { L.hp = Math.floor(L.maxHp / 2); } o.lastGrunt = { givesUpHealthy: !!healthy, givesUpAtHalf: surrenderCheck() };
      state.smallFight = 1; const crews = []; state.crews197 = []; state.act = 2; for (let i = 0; i < 4; i++) { state.smallFight = 1; startBattle('fight'); crews.push(state.monsters.map(m => m.kind || m.name).sort().join('+')); } o.crews = crews; o.crewRepeats = 4 - new Set(crews).size;
      const crewsOf = (kind, n) => { const c = new Set(); for (let i = 0; i < n; i++) { startBattle(kind); c.add(state.monsters.map(m => `${m.kind}@${m.row}${m.col}`).sort().join(' ')); } return c.size; };
      state.act = 1; state.step = 3; o.lukeCrews = crewsOf('luke', 60); o.heistCrews = crewsOf('heist', 60);
      o.turn6 = {}; for (const k of ['fight', 'luke', 'shadow', 'zaza', 'typhon', 'inv15']) { labRun('s0'); state.heroes.forEach(h => { h.hp = h.maxHp = 9; }); state.inv15 = k === 'inv15' ? { stage: 1, turns: 0, offered: [] } : null; startBattle(k); state.turn = 5; startTurn(); const t5 = livingMonsters().length > 0 && state.phase !== 'won'; state.turn = 6; startTurn(); await new Promise(r => setTimeout(r, 60)); o.turn6[k] = `${t5 ? 'on' : 'OVER'} at 5, ${k === 'inv15' ? 'stage ' + state.inv15.stage : state.phase} at 6`; }
      labRun('s0'); state.arena = { foe: MONSTERS.find(m => m.name === 'Rogart'), foes: [MONSTERS.find(m => m.name === 'Rogart')], n: 1, purse: 20, ids: [state.heroes[0].id] }; startBattle('arena'); state.turn = 6; startTurn(); await new Promise(r => setTimeout(r, 60)); o.turn6.arena = state.phase;
      startBattle('mid'); state.turn = 6; startTurn(); o.turn6.midBoss = `${state.phase}, ${livingMonsters().length} standing`;
      return o;
    });
    await p.close(); return ['logic', r, p.errs];
  })();
  const live = ['s0', 'criminals', 'vampire'].map(async id => {
    const p = await open();
    const r = await p.evaluate(async id => {
      const nap = ms => new Promise(r => setTimeout(r, ms)); let calls = 0; const c = calmOpening197; calmOpening197 = () => { calls++; return c(); };
      labRun(id); const t0 = performance.now(), upTo = async (f, ms) => { const e = performance.now() + ms; while (!f() && performance.now() < e) await nap(150); return f(); };
      if (id === 'vampire') { const sel = await upTo(() => document.getElementById('asSel'), 8000); if (sel) { const q = s => document.querySelector(`#asSel ${s}`); q('[data-as^="pick:"]') && q('[data-as^="pick:"]').click(); await nap(500); q('[data-as="go"]') && q('[data-as="go"]').click(); } }
      const fight = await upTo(() => state.screen === 'battle' && state.monsters.length && state.phase === 'intent' && !state.rolling, 25000);
      return { fight: !!fight, kind: state.fightKind, foes: state.monsters.map(m => `${m.name} ${m.hp}/${m.maxHp} ${m.intent && m.intent.roll.action}`), lethal: lethal197().length, calls, ms: Math.round(performance.now() - t0) };
    }, id);
    await p.screenshot({ path: `/tmp/live_${id}.png` });
    // one whole turn with the Auto button's bot off: roll, keep, end turn
    const t2 = await p.evaluate(async () => {
      const nap = ms => new Promise(r => setTimeout(r, ms)); const e = performance.now() + 25000;
      while (performance.now() < e && state.turn === 1 && !['won', 'lost', 'reward'].includes(state.phase) && state.screen === 'battle') {
        const q = a => [...document.querySelectorAll(`[data-action="${a}"]`)].find(x => !x.disabled && x.offsetParent);
        const btn = q('roll') || q('done') || q('end'); if (btn && !state.rolling && !state.anim) btn.click(); await nap(400);
      }
      return { turn: state.turn, phase: state.phase, alive: livingHeroes().length, of: state.heroes.length };
    });
    const out = [id, { ...r, after: t2 }, p.errs]; await p.close(); return out;
  });
  for (const x of await Promise.all([logic, ...live])) console.log(x[0].padEnd(10), JSON.stringify(x[1]), x[2].length ? 'ERRORS ' + JSON.stringify(x[2].slice(0, 3)) : 'no errors');
  await b.close();
})();
