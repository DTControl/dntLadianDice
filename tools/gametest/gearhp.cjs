// HP items must not heal when they are taken off, put back on or passed around. node gearhp.cjs (serve the repo on 4322 first)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${process.argv[2] || 4322}/index.html`); await p.waitForTimeout(1500);
  const out = await p.evaluate(() => {
    labRun('s0');
    const [h, g] = state.heroes, bad = [], log = [], n = modFlags({ items: ['trollheart'] }).hp;
    const on = (u, v) => { u.items = v ? ['trollheart'] : []; gearHp(u); };
    for (const u of [h, g]) { u.items = []; gearHp(u); }
    const base = h.maxHp;
    for (let hp = 1; hp <= base + n; hp++) { // start with the item on, at every HP
      on(h, 1); h.gearOwed = 0; h.hp = hp;
      const seen = [`${h.hp}/${h.maxHp}`];
      for (let i = 0; i < 3; i++) { on(h, 0); if (h.hp < 1 || h.hp > h.maxHp) bad.push(`off ${h.hp}/${h.maxHp}`); seen.push(`${h.hp}/${h.maxHp}`); on(h, 1); if (h.hp !== hp) bad.push(`from ${hp} back on ${h.hp}`); seen.push(`${h.hp}/${h.maxHp}`); }
      if (hp % 3 === 1) log.push(seen.join(' > '));
    }
    on(h, 0); h.gearOwed = 0; h.hp = 3; g.hp = 2; g.gearOwed = 0;
    for (let i = 0; i < 4; i++) { on(h, 1); if (!i && h.hp !== 3 + n) bad.push(`a new item gives its HP: ${h.hp}`); on(h, 0); on(g, 1); on(g, 0); } // passed around the party
    if (h.hp !== 3 || g.hp !== 2) bad.push(`passing around: ${h.hp} ${g.hp}`);
    h.hp = base; h.gearOwed = 2; on(h, 1); if (h.hp !== base + n) bad.push(`after a full heal: ${h.hp}`);
    return { bad, log };
  });
  console.log(out.log.join('\n')); console.log(out.bad.length || errs.length ? `BAD ${[...out.bad, ...errs].join('; ')}` : 'ok   HP items never heal by swapping');
  await b.close(); process.exit(out.bad.length || errs.length ? 1 : 0);
})();
