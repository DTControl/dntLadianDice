// The Auto button's AI (js/bot.js): node bot.cjs [port] [fights per kind] [kinds]
//  1. thinking never touches the real fight (state, saved run); 2. it wins a set of seeded Act 1 fights without getting stuck.
const { chromium } = require('playwright');
const port = process.argv[2] || 4322, N = +(process.argv[3] || 4), KINDS = (process.argv[4] || 'fight,heist,spies,shadow,luke,zaza,mid,typhon,boss').split(',');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const jobs = [...KINDS], out = [];
  await Promise.all([0, 1, 2, 3].map(async () => {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    p.on('pageerror', e => { bad++; console.log('PAGE ERROR', e.message.slice(0, 200)); });
    await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForTimeout(1200);
    while (jobs.length) {
      const kind = jobs.shift();
      const r = await p.evaluate(async ([kind, N]) => {
        INSTANT = true; Bot.CFG.capped = true; const drawn = window.render;
        window.render = () => { if (state.screen === 'battle') { sweepCommanders(); applyPassives(); noteDeaths(); } state.placing = null; };
        const seed = s => { let a = s * 7919 + 17; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
        const o = { kind, win: 0, stuck: 0, turns: 0, pure: true }, frozen = () => JSON.stringify(state, (k, v) => v instanceof Set ? [...v] : v) + JSON.stringify(localStorage);
        for (let i = 0; i < N; i++) {
          seed(100 + i); state.notice = null; labRun('s0'); await 0; state.notice = null; state.heroes = [];
          const add = (k, r, c) => { const h = makeMember(k, 1, r); h.row = r; h.pos = c; state.heroes.push(h); };
          add(drawGuards(2)[0], 'front', 1); add('baltus', 'front', 0); add('stinger', 'mid', 1);
          if (!['fight', 'heist', 'spies'].includes(kind)) { add('laedina', 'front', 2); add(drawGuards(2)[0], 'mid', 0); }
          state.act = 1; state.smallFight = 0; state.shadowStage = 1; state.lukeGoons = 2;
          state.step = { fight: 0, heist: 2, spies: 2, shadow: 3, luke: 5, zaza: 5, mid: 4, typhon: 7, boss: 8 }[kind] ?? 3; state.fightInAct = state.step;
          startBattle(kind); await 0; let g = 0;
          while (state.screen === 'battle' && !['won', 'lost'].includes(state.phase) && g++ < 700 && state.turn < 40) {
            if (state.phase === 'enemy') { await new Promise(r => setTimeout(r, 15)); continue; }
            if (state.phase === 'assign' && o.pure) { // one whole enemy turn on a copy leaves no trace
              const was = frozen(); await Sim.runAsync(async () => { Sim.load(Sim.take()); await endTurn(); }); o.pure = was === frozen();
            }
            await Bot.step();
          }
          o.turns += state.turn; if (state.phase === 'won') o.win++; else if (state.phase !== 'lost') o.stuck++;
        }
        window.render = drawn; return o;
      }, [kind, N]);
      out.push(r);
    }
    await p.close();
  }));
  for (const r of out) { const ok = r.pure && !r.stuck && r.win >= N / 2; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${r.kind.padEnd(7)} won ${r.win}/${N}, ${(r.turns / N).toFixed(1)} turns${r.stuck ? `, STUCK ${r.stuck}` : ''}${r.pure ? '' : ', THINKING CHANGED THE FIGHT'}`); }
  console.log(bad ? `${bad} problem(s)` : 'all good'); await b.close(); process.exit(bad ? 1 : 0);
})();
