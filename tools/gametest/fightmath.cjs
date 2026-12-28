// Fight arithmetic, no fights are played: for every normal fight it reads the lineup's HP and dice, the party's dice, and
// what the opening roll would do to the party if you did nothing. Usage: node fightmath.cjs [port] [openings per fight]
const { chromium } = require('playwright');
(async () => {
  const port = process.argv[2] || 4322, N = Number(process.argv[3] || 200);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForTimeout(1200);
  const rows = await p.evaluate(N => {
    INSTANT = true; render = () => {}; // numbers only
    const P1 = { 'front:1': 'akuma', 'front:0': 'kubanowak', 'mid:1': 'martaruda' };
    const P2 = { ...P1, 'mid:0': 'laedina' };
    const P3 = { ...P2, 'front:2': 'stinger', 'mid:2': 'kalius' };
    const P4 = { ...P3, 'back:1': 'gideon', 'back:0': 'zofiamieczyk' };
    const fights = [ // [name, kind, party, level, setup]
      ['Fight 1', 'fight', P1, 1, { small: 0 }],
      ['Criminals (enc 1)', 'heist', P2, 1, { step: 2 }], ['Criminals (enc 2)', 'heist', P2, 1, { step: 3 }],
      ['Snoopo escort', 'snoopo', { ...P2, 'mid:2': 'headoflabor' }, 1, { met: 1 }], ['Aquitar spies', 'spies', P2, 1, {}], ['Shadow remnants 1', 'shadow', P2, 1, { shadow: 1 }],
      ['Shadow remnants 2', 'shadow', P2, 1, { shadow: 2 }], ['Luke + 2 goons', 'luke', P2, 1, {}],
      ['Aquitar spies (hard)', 'spiesHard', P3, 1, {}], ['Shadow remnants 3', 'shadow', P3, 1, { shadow: 3 }], ['Team Zaza', 'zaza', P3, 1, {}],
      ['Aelita (Secs)', 'typhon', P3, 1, {}],
      ['Act 1.5 wave 1', 'inv15', P4, 2, { stage: 1 }], ['Act 1.5 wave 2', 'inv15', P4, 2, { stage: 2 }],
      ['Act 2 fight, rank III', 'fight', P4, 2, { small: 5, met: 2 }],
      ['Arena 1v1', 'arena', { 'front:1': 'akuma' }, 1, { solo: true }],
      ['BOSS mid', 'mid', P3, 1, {}], ['BOSS final', 'boss', P3, 1, {}], ['BOSS Act 1.5 wave 3', 'inv15', P4, 2, { stage: 3 }],
    ];
    const outOf = h => { // expected damage a turn: heroes keep the first attack they throw (2 rerolls), pawns take what comes
      const hit = s => ['Damage', 'Colossus', 'Stun'].includes(s.action) ? s.value + ((s.tags || []).includes('fire') ? .5 : 0) : 0;
      const a = h.sides.map(hit).filter(x => x > 0); if (!a.length) return 0;
      const avg = a.reduce((x, y) => x + y, 0) / a.length, miss = 1 - a.length / 6;
      return avg * (1 - (h.pawn ? miss : miss ** 3));
    };
    const dmgOf = () => { const o = {}; for (const m of livingMonsters()) { const r = m.intent && m.intent.roll; if (!r) continue; const fa = foeAct(r); for (const x of hitsOf(m)) o[x.hero.id] = (o[x.hero.id] || 0) + x.dmg * (r.twice || fa.twice ? 2 : 1) + (fa.tox ? r.value : 0) + (x.el === 'Fire' ? 1 : 0) + (fa.bleed ? 1 : 0); } return o; };
    const res = [];
    for (const [name, kind, party, level, s] of fights) {
      labRun('s0'); let wipes = 0, mop = 0, hp = 0, guard = 0, dmg = 0, kills = 0, worst = 0, out = 0, err = null;
      for (let i = 0; i < N; i++) {
        Tray.clear();
        pawnCount = {}; state.heroes = Object.entries(party).map(([c, k]) => { const [r, q] = c.split(':'); const h = labMember(k, level, r, Number(q), []); h.row = r; h.pos = Number(q); if (k === 'headoflabor') h.escort = true; return h; });
        out = state.heroes.reduce((a, h) => a + outOf(h), 0);
        state.act = 1; state.step = s.step || 2; state.smallFight = s.small || 0; state.shadowStage = s.shadow || 1; state.inv15 = s.stage ? { stage: s.stage, turns: 0, offered: [] } : null;
        state.met = {}; if (s.met) for (const m of MONSTERS) state.met[m.name] = s.met;
        state.arena = s.solo ? (f => ({ foe: f, foes: [f], n: 1 }))(MONSTERS.find(m => m.name === ARENA_SOLO[i % ARENA_SOLO.length])) : null;
        try { startBattle(kind); } catch (e) { err = e.message; break; }
        hp += state.monsters.reduce((a, m) => a + m.maxHp, 0);
        guard += state.monsters.reduce((a, m) => a + (m.sides || []).reduce((x, d) => x + (['Shield', 'Heal', 'Mend', 'Purify'].includes(d.action) ? d.value : 0), 0) / 6, 0);
        const d = dmgOf(), sum = Object.values(d).reduce((x, y) => x + y, 0); dmg += sum; worst = Math.max(worst, sum);
        if (state.heroes.some(h => (d[h.id] || 0) >= h.hp)) kills++; if (state.heroes.filter(h => !h.escort).every(h => (d[h.id] || 0) >= h.hp) || state.heroes.some(h => h.escort && (d[h.id] || 0) >= h.hp)) wipes++;
        const g = state.monsters.filter(m => m.type === 'Grunt'); if (typeof STALL197 !== 'undefined' && !bossFight197() && !['arena', 'inv15'].includes(kind) && state.monsters.length > 1 && g.length) mop += g.reduce((a, m) => a + m.maxHp, 0) / g.length / 2; // the last one gives up at half
      }
      const H = hp / N, G = guard / N, net = Math.max(.1, out - G * .7); // some of the shielding lands on someone you weren't hitting
      res.push({ fight: name, foeHP: +H.toFixed(1), 'block/turn': +G.toFixed(1), 'our dmg/turn': +out.toFixed(1), turns: +((H - mop / N) / net).toFixed(1), 'T1 dmg avg': +(dmg / N).toFixed(1), 'T1 max': worst, 'T1 unit lost %': Math.round(100 * kills / N), 'T1 fight lost %': Math.round(100 * wipes / N), 'dmg taken/fight': +(dmg / N * (H - mop / N) / net).toFixed(0), ...(err ? { err } : {}) });
    }
    return res;
  }, N);
  console.table(rows); if (errs.length) console.log('page errors', [...new Set(errs)].slice(0, 5));
  await b.close();
})();
