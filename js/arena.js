// v134 (user): the Arena, a fighting-game experience. A character select screen (the big portrait changes as you
// browse), 1v1 or 2v2, then a VS fight with no board (see arenaVs() in game.js for the rules).
// Used by the Arena encounters on the route, Luke's Arena favour, and Test Mode (pick both sides).
const ARENA_REGULARS = ['Ogre 1', 'Ogre 2', 'Vampire Man 1', 'Vod Blod', 'Kaho Byuabu', 'Stentor Dog', 'Regicide', 'Luke Simitar'];
let AS = null; // the select screen: { test, n, side, you: [], them: [], cur: { you, them }, roster, foes, done }

// A unit as the select screen shows it.
function asHero(k) {
  const d = HEROES[k], lv = d.levels[1], pic = d.card || (Array.isArray(d.portrait) ? d.portrait[0] : d.portrait);
  return { id: k, name: d.name, sub: d.category === 'Hero' ? d.role : d.category, pic, face: portraitHtml(previewMember(k)), hp: `${lv.hp} HP`,
    dice: lv.sides.map(sd => faceHtml(sd, 'mini', '', d.dieStyle)).join(''), color: d.color };
}
function asMember(h) {
  const d = HEROES[h.hero] || {}, pic = h.card || d.card || h.portrait;
  return { id: String(h.id), name: h.nick || h.name, sub: d.role || '', pic, face: portraitHtml(h), hp: `${h.hp}/${h.maxHp} HP`,
    dice: liveSides(h).map(sd => faceHtml(sd, 'mini', '', dieStyleOf(h))).join(''), color: d.color };
}
function asFoe(name) {
  const m = MONSTERS.find(x => x.name === name) || (HEROES[name] ? heroAsFoe(name) : null); if (!m) return null;
  const low = m.name.toLowerCase(), small = MONSTER_ART[low] || null;
  const pic = m.fromHero ? (HEROES[m.fromHero].card || small) : MONSTER_CARDS[low] || DISTRICT_CARDS[m.name] || small;
  return { id: HEROES[name] ? name : m.name, name: m.name, sub: m.fromHero ? 'Rival' : `${m.type} · ${m.role || ''}`, pic,
    face: portraitHtml({ name: m.name, color: MONSTER_COLORS[m.type] || MONSTER_COLORS.Grunt, kind: 'is-monster', portrait: small }),
    hp: `${m.hpMax} HP`, dice: (foeSides(m.name, 1) || []).map(sd => `<span class="die face mini"><img src="${art(foeFaceArt(sd))}" alt=""></span>`).join('') || `<span class="as-plain">${m.die}</span>`, color: '#a8342a' };
}

// opts: { test } or { members, foes: [names], n, purse, luke, done(selIds) }
function openArenaSelect(opts) {
  closeArenaSelect();
  const test = !!opts.test;
  const youList = test ? Object.keys(HEROES).filter(k => HEROES[k].levels[1] && ['Hero', 'Special pawn'].includes(HEROES[k].category) && !HEROES[k].escort && testListed(HEROES[k])).map(asHero)
    : opts.members.map(asMember);
  const themList = test ? [...ARENA_REGULARS, ...Object.keys(HEROES).filter(k => HEROES[k].category === 'Hero' && HEROES[k].levels[1] && testListed(HEROES[k]))].map(asFoe).filter(Boolean)
    : opts.foes.map(asFoe).filter(Boolean);
  const n = test ? (AS && AS.n) || 1 : opts.n;
  AS = { test, n, side: 'you', you: [], them: test ? [] : themList.map(u => u.id), cur: { you: youList[0], them: themList[0] }, youList, themList, opts };
  const el = document.createElement('div');
  el.className = 'as-sel'; el.id = 'asSel';
  el.innerHTML = `<div class="as-bg"><img src="${art('art/places/arena.jpg')}" alt=""></div>
    <div class="as-in">
      <h2 class="as-title"><small>${test ? 'Test Mode · The Arena' : 'LadTown · The Arena'}</small>Choose your fighter${n > 1 ? 's' : ''}</h2>
      ${test ? `<div class="as-mode">${[1, 2].map(k => `<button data-as="mode:${k}" class="${n === k ? 'is-on' : ''}">${k} VS ${k}</button>`).join('')}</div>` : ''}
      <div class="as-stage"><div class="as-big is-p1"></div><i class="as-vs">VS</i><div class="as-big is-cpu"></div></div>
      <div class="as-teams"><div class="as-team is-p1"></div><div class="as-team is-cpu"></div></div>
      ${test ? `<div class="as-tabs"><button data-as="side:you">Your side</button><button data-as="side:them">Opponents</button></div>` : `<p class="as-note">${opts.luke ? 'Luke\'s favour: win and the crowd pays.' : `${n} vs ${themList.length}. Win: ${opts.purse ?? ARENA.encounterPurse} gold. Lose: your champion${n > 1 ? 's' : ''} die${n > 1 ? '' : 's'} and your gold is gone.`}</p>`}
      <div class="as-grid"></div>
      <div class="as-bar">${test ? '<button class="btn" data-as="back">Back</button>' : ''}<button class="btn primary as-go" data-as="go">Fight!</button></div>
    </div>`;
  document.body.appendChild(el);
  el.addEventListener('click', asClick);
  asDraw(true);
  Sfx.reveal && Sfx.reveal(true);
}
function closeArenaSelect() { const el = document.getElementById('asSel'); if (el) el.remove(); }
function asBig(u, tag) {
  if (!u) return `<div class="as-empty">?</div>`;
  return `<div class="as-pic"><img src="${art(u.pic)}" alt=""${faceFocus(u.pic)}></div>
    <div class="as-cap"><small>${tag}</small><b>${u.name}</b><span>${u.sub} · ${u.hp}</span><div class="as-dice">${u.dice}</div></div>`;
}
function asDraw(first, swapped) {
  const el = document.getElementById('asSel'); if (!el || !AS) return;
  const find = (side, id) => (side === 'you' ? AS.youList : AS.themList).find(u => u.id === id);
  const p1 = el.querySelector('.as-big.is-p1'), cpu = el.querySelector('.as-big.is-cpu');
  if (first || swapped === 'you') { p1.innerHTML = asBig(AS.cur.you, 'P1'); if (!first) asSwap(p1); }
  if (first || swapped === 'them') { cpu.innerHTML = asBig(AS.cur.them, 'CPU'); if (!first) asSwap(cpu); }
  const slots = (side, list) => Array.from({ length: side === 'you' ? AS.n : Math.max(AS.n, list.length) }, (_, i) => {
    const u = list[i] && find(side, list[i]);
    return `<button class="as-slot${u ? ' is-full' : ''}" data-as="slot:${side}:${i}">${u ? u.face : '<span>?</span>'}</button>`;
  }).join('');
  el.querySelector('.as-team.is-p1').innerHTML = slots('you', AS.you);
  el.querySelector('.as-team.is-cpu').innerHTML = slots('them', AS.them);
  el.querySelectorAll('.as-tabs button').forEach(b => b.classList.toggle('is-on', b.dataset.as === 'side:' + AS.side));
  const list = AS.side === 'you' ? AS.youList : AS.themList, picked = AS.side === 'you' ? AS.you : AS.them;
  const cur = AS.cur[AS.side];
  el.querySelector('.as-grid').innerHTML = (AS.side === 'them' && !AS.test) ? '' : list.map((u, i) => `<button class="as-tile${picked.includes(u.id) ? ' is-picked' : ''}${cur && cur.id === u.id ? ' is-cur' : ''}" data-as="pick:${i}" style="--i:${i}">${u.face}<b>${u.name}</b>${picked.includes(u.id) ? `<i>${AS.side === 'you' ? 'P1' : 'CPU'}</i>` : ''}</button>`).join('');
  el.querySelector('.as-go').disabled = AS.you.length !== AS.n || AS.them.length < 1 || (AS.test && AS.them.length !== AS.n);
}
function asSwap(box) { const p = box.querySelector('.as-pic'), c = box.querySelector('.as-cap'); [p, c].forEach(x => { if (!x) return; x.classList.remove('is-swap'); void x.offsetWidth; x.classList.add('is-swap'); }); }
function asClick(e) {
  const b = e.target.closest('[data-as]'); if (!b || !AS) return;
  const [cmd, a, c] = b.dataset.as.split(':');
  if (cmd === 'mode') { AS.n = Number(a); AS.you = AS.you.slice(0, AS.n); AS.them = AS.them.slice(0, AS.n); Sfx.select && Sfx.select(); return asDraw(); }
  if (cmd === 'side') { AS.side = a; Sfx.select && Sfx.select(); return asDraw(); }
  if (cmd === 'slot') { // tap a filled slot: show that unit in the big panel (and, in Test Mode, open that side)
    const list = a === 'you' ? AS.you : AS.them, id = list[Number(c)];
    if (AS.test) AS.side = a;
    if (id) { AS.cur[a] = (a === 'you' ? AS.youList : AS.themList).find(u => u.id === id); Sfx.select && Sfx.select(); return asDraw(false, a); }
    return asDraw();
  }
  if (cmd === 'pick') {
    const side = AS.side, list = side === 'you' ? AS.youList : AS.themList, u = list[Number(a)]; if (!u) return;
    const picked = side === 'you' ? AS.you : AS.them;
    const changed = AS.cur[side] !== u; AS.cur[side] = u;
    if (picked.includes(u.id)) picked.splice(picked.indexOf(u.id), 1);
    else { picked.push(u.id); if (picked.length > AS.n) picked.shift(); }
    Sfx.pop ? Sfx.pop(2) : Sfx.select && Sfx.select();
    if (AS.test && side === 'you' && picked.length === AS.n && AS.them.length < AS.n) { asDraw(false, changed ? side : null); AS.side = 'them'; setTimeout(() => asDraw(), 380); return; }
    return asDraw(false, changed ? side : null);
  }
  if (cmd === 'back') { closeArenaSelect(); AS = null; return; }
  if (cmd === 'go') {
    const go = AS; if (b.disabled) return;
    Sfx.shock ? Sfx.shock() : Sfx.select && Sfx.select();
    const el = document.getElementById('asSel'); el.classList.add('is-go');
    setTimeout(() => {
      closeArenaSelect(); AS = null;
      if (go.test) return startArenaTest(go.you, go.them);
      go.opts.done(go.you);
    }, INSTANT ? 0 : 900);
  }
}

// Test Mode: your picks (level from the test options) against theirs, straight into the VS fight.
function startArenaTest(you, them) {
  const t = state.test || (state.test = testDefaults());
  state.testMode = true; t.held = null;
  pawnCount = {}; state.heroes = []; state.fallen = []; state.fallenFoes = []; state.log = []; state.dock = [];
  state.bag = { ...STARTING_BAG }; state.ui = null; state.using = null; state.team = null;
  state.act = 1; state.fight = 0; state.fightInAct = 0; state.chosen = {};
  you.forEach((k, i) => { const lv = HEROES[k].levels[t.level] ? t.level : 1; state.heroes.push(makeMember(k, lv, 'front', [...(HEROES[k].items || [])], you.length === 1 ? 1 : i)); });
  const foes = them.map(n => MONSTERS.find(m => m.name === n) || (HEROES[n] ? heroAsFoe(n) : null)).filter(Boolean);
  state.arena = { test: true, champ: state.heroes[0].id, champs: state.heroes.map(h => h.id), foes, foe: foes[0], bench: [], order: state.heroes.map(h => h.id), was: [] };
  startBattle('arena');
  for (const m of state.monsters) { const def = MONSTERS.find(x => x.name === m.kind); if (def && def.fromHero) { const d = HEROES[def.fromHero]; m.portrait = Array.isArray(d.portrait) ? d.portrait[0] : d.portrait; } }
  state.log = [`Arena test: ${state.heroes.map(h => h.name).join(' & ')} vs ${state.monsters.map(m => m.name).join(' & ')}.`];
  startFight();
}
