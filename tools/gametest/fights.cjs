// The same fights again with another bot: node fights.cjs snaps.jsonl [times each] [out.jsonl]
//   snaps.jsonl comes from SNAP=snaps.jsonl node runs.cjs. K=boss,mid picks kinds, MAX=40 limits how many, SEEDS=1049,1071 picks runs.
//   BOT=path, CFG='{}' and W=4 as in runs.cjs. TRACE=15 prints fights that reach that turn. PATCH='js' runs in the page first.
const { chromium } = require('playwright'), fs = require('fs');
const [, , file, times = '1', out] = process.argv, env = process.env, K = (env.K || 'boss').split(','), only = env.SEEDS ? env.SEEDS.split(',').map(Number) : null;
const snaps = fs.readFileSync(file, 'utf8').trim().split('\n').map(JSON.parse).filter(s => K.includes(s.k) && (!only || only.includes(s.seed))).slice(0, +(env.MAX || 1e9));
(async () => {
  const b = await chromium.launch(), jobs = snaps.flatMap(s => Array.from({ length: +times }, (_, i) => [s, i])), rows = [], stat = {};
  await Promise.all(Array.from({ length: +(env.W || 4) }, async () => {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => console.log('ERR', e.message.slice(0, 200)));
    if (env.BOT) await p.route('**/js/bot.js*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(env.BOT, 'utf8') }));
    await p.goto(`http://127.0.0.1:${env.PORT || 4322}/index.html`); await p.waitForTimeout(1500);
    await p.evaluate(CFG => { Object.assign(Bot.CFG, { capped: true }, CFG); INSTANT = true; window.render = () => { if (state.screen === 'battle') { sweepCommanders(); applyPassives(); noteDeaths(); } state.placing = null; }; }, JSON.parse(env.CFG || '{}'));
    if (env.PATCH) await p.evaluate(env.PATCH); // try a rule change, without shipping it
    while (jobs.length) { const [s, i] = jobs.shift(); const r = await p.evaluate(play, [s.snap, s.seed * 31 + i, +(env.TRACE || 99)]); rows.push({ seed: s.seed, k: s.k, i, ...r }); if (r.trace) console.log(`--- ${s.seed} ${r.end}@${r.turns}\n${r.trace}`); }
    const st = await p.evaluate(() => Bot.stat); if (st) for (const k in st) stat[k] = (stat[k] || 0) + st[k];
  }));
  if (stat.think) console.log(`keep or reroll: ${stat.think} thinks of ${(stat.ms / stat.think).toFixed(0)} ms, ${stat.look} of ${stat.ids} dice judged at a glance`);
  await b.close(); if (out) fs.writeFileSync(out, rows.map(r => JSON.stringify(r)).join('\n') + '\n');
  for (const k of K) { const l = rows.filter(r => r.k === k), a = f => (l.reduce((s, r) => s + f(r), 0) / l.length).toFixed(2); if (l.length) console.log(`${k}: ${l.length} fights, won ${a(r => r.end === 'won' ? 100 : 0)}%, stalemate ${l.filter(r => r.end === 'stalemate').length}, turns ${a(r => r.turns)}, HP kept ${a(r => r.hp)}, units lost ${a(r => r.lost)}, strength kept ${a(r => (r.pw || 0) * 100)}%, rerolls unused 0/1/2: ${[0, 1, 2].map(i => l.reduce((s, r) => s + r.rr[i], 0)).join('/')}`); }
})();
async function play([snap, seed, show]) {
  let a = seed * 7919 + 17; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  for (const k of ['notice', 'team', 'actStart', 'snoopo', 'lukeTalk', 'jacha', 'arenaPick']) state[k] = null;
  Object.assign(state, JSON.parse(JSON.stringify(snap))); state.hidden = new Set(); state.undo = []; state.log = []; state.ui = null; state.spot = null;
  const rr = [0, 0, 0], was = doneRolling, tr = [], n0 = livingHeroes().length, pw = () => Bot.unitWorth ? livingHeroes().reduce((s, h) => s + Bot.unitWorth(h), 0) : 0, p0 = pw(); let g = 0;
  doneRolling = function () { if (!Sim.open() && state.phase === 'rolling' && canReroll()) rr[Math.min(2, state.rerolls)]++; return was.apply(this, arguments); }; // eslint-disable-line no-global-assign
  const look = () => `${state.turn} ` + state.heroes.filter(h => !h.dead).map(h => `${h.name.slice(0, 7)}${h.pawn ? '' : '#'}${h.hp}@${h.row[0]}${h.pos}${h.charmed ? '*' : ''}:${h.roll ? h.roll.action + h.roll.value + (h.roll.tags || []).map(t => t[0]).join('') : ''}${h.used ? '.' : ''}${h.moved ? '>' : ''}`).join(' ') + ' | ' + state.monsters.filter(m => m.hp > 0).map(m => `${m.name.slice(0, 8)}${m.hp}s${m.shield || 0}t${m.thorns || 0}${m.suit ? 'SUIT' : ''}@${m.row[0]}${m.col}:${m.intent ? m.intent.roll.action + m.intent.roll.value : ''}`).join(' ');
  while (!['won', 'lost', 'reward'].includes(state.phase) && state.screen === 'battle' && g++ < 1500 && state.turn <= 40) {
    if (state.phase === 'enemy') { await new Promise(r => setTimeout(r, 15)); continue; }
    if (state.phase === 'assign') tr.push(look());
    await Bot.step();
  }
  doneRolling = was; // eslint-disable-line no-global-assign
  const end = state.turn > 40 ? 'stalemate' : state.phase === 'reward' ? 'won' : state.phase, l = livingHeroes();
  return { end, turns: state.turn, hp: l.reduce((s, h) => s + h.hp, 0), lost: Math.max(0, n0 - l.length), pw: p0 && end === 'won' ? Math.min(1, pw() / p0) : 0, rr, trace: state.turn >= show ? tr.join('\n') : null };
}
