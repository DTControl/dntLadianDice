// v134 (user): the Arena, a fighting-game experience. A character select screen (the big portrait changes as you
// browse), 1v1 or 2v2, then a VS fight with no board (see arenaVs() in game.js for the rules).
// Used by the Arena encounters on the route, Luke's Arena favour, and Test Mode (pick both sides).
// v139 (user): the arena pools. 1v1: either orc, the vampires, Ricardo Eduardo, Team Zaza minus Bianca, Kaho Byuabu.
// 2v2: any two of Team Zaza, or the two orcs.
const ARENA_SOLO = ['Rogart', 'Riegar', 'Transmogar', 'Ricardo Eduardo', 'Vod Blod', 'Vestia', 'Kaho Byuabu'];
const ARENA_PAIRS = () => [['Rogart', 'Riegar'], ['Vod Blod', 'Vestia'], ['Vod Blod', 'Bianca'], ['Vestia', 'Bianca']];
const ARENA_REGULARS = ['Rogart', 'Riegar', 'Transmogar', 'Ricardo Eduardo', 'Vod Blod', 'Kaho Byuabu', 'Stentor Dog', 'Regicide', 'Luke Simitar'];
let AS = null; // the select screen: { test, n, side, you: [], them: [], cur: { you, them }, roster, foes, done }

// A unit as the select screen shows it.
function asHero(k) {
  const d = HEROES[k], lv = d.levels[1], pic = d.card || (Array.isArray(d.portrait) ? d.portrait[0] : d.portrait);
  return { id: k, name: d.name, sub: d.category === 'Hero' ? d.role : d.category, pic, face: portraitHtml(previewMember(k)), hp: `${lv.hp} HP`,
    dice: lv.sides.map(sd => faceHtml(sd, 'mini', '', d.dieStyle)).join(''), color: d.color, items: (d.items || []).filter(Boolean) };
}
function asMember(h) {
  const d = HEROES[h.hero] || {}, pic = h.card || d.card || h.portrait;
  return { id: String(h.id), name: h.nick || h.name, sub: d.role || '', pic, face: portraitHtml(h), hp: `${h.hp}/${h.maxHp} HP`,
    dice: liveSides(h).map(sd => faceHtml(sd, 'mini', '', dieStyleOf(h))).join(''), color: d.color, items: (h.items || []).filter(Boolean) };
}
function asFoe(name) {
  const m = MONSTERS.find(x => x.name === name) || (HEROES[name] ? heroAsFoe(name) : null); if (!m) return null;
  const low = m.name.toLowerCase(), small = MONSTER_ART[low] || null;
  const pic = m.fromHero ? (HEROES[m.fromHero].card || small) : MONSTER_CARDS[low] || DISTRICT_CARDS[m.name] || small;
  return { pixel: pic === small, id: HEROES[name] ? name : m.name, name: m.name, sub: m.fromHero ? 'Rival' : `${m.type} · ${m.role || ''}`, pic,
    face: portraitHtml({ name: m.name, color: MONSTER_COLORS[m.type] || MONSTER_COLORS.Grunt, kind: 'is-monster', portrait: small }),
    hp: `${m.hpMax} HP`, dice: (foeSides(m.name, 1) || []).map(sd => `<span class="die face mini"><img src="${art(foeFaceArt(sd))}" alt=""></span>`).join('') || `<span class="as-plain">${m.die}</span>`, color: '#a8342a', items: [] };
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
  AS = { test, n, side: 'you', you: [], them: test ? [] : themList.map(u => u.id), cur: { you: youList[0], them: themList[0] }, youList, themList, opts,
    // v137 (user): 2 item slots under each of your fighters, filled from the items bar
    gear: Object.fromEntries(youList.map(u => [u.id, [...(u.items || [])].filter(k => ITEMS[k]).slice(0, ITEM_SLOTS)])),
    pool: test ? Object.keys(ITEMS).filter(k => { const f = ITEMS[k].family && FAMILY_OF[ITEMS[k].family]; return !f || f.keys.length <= 5 || f.keys.indexOf(k) % 6 === 0; }) : [...(state.stash || [])], held: null };
  const el = document.createElement('div');
  el.className = 'as-sel'; el.id = 'asSel';
  el.innerHTML = `<div class="as-bg"><img src="${art('art/places/arena.jpg')}" alt=""></div>
    <div class="as-in">
      <h2 class="as-title"><small>${test ? 'Test Mode · The Arena' : 'LadTown · The Arena'}</small>Choose your fighter${n > 1 ? 's' : ''}</h2>
      ${test ? `<div class="as-mode">${[1, 2].map(k => `<button data-as="mode:${k}" class="${n === k ? 'is-on' : ''}">${k} VS ${k}</button>`).join('')}</div>` : ''}
      <div class="as-stage"><div class="as-side is-p1"></div><i class="as-vs">VS</i><div class="as-side is-cpu"></div></div>
      ${test ? `<div class="as-tabs"><button data-as="side:you">Your side</button><button data-as="side:them">Opponents</button></div>` : `<p class="as-note">${opts.luke ? 'Luke\'s favour: win and the crowd pays.' : `${n} vs ${themList.length}. Win: ${opts.purse ?? ARENA.encounterPurse} gold. Lose: your champion${n > 1 ? 's' : ''} die${n > 1 ? '' : 's'} and your gold is gone.`}</p>`}
      <div class="as-lab">Characters <small class="as-hint2">Hold one to see its card</small></div>
      <div class="as-grid"></div>
      <div class="as-lab">Items <small class="as-hint"></small></div>
      <div class="as-items"></div>
      <div class="as-bar">${test ? '<button class="btn" data-as="back">Back</button>' : ''}<button class="btn as-undo" data-as="undo">↶ Undo</button><button class="btn primary as-go" data-as="go">Fight!</button></div>
    </div>`;
  document.body.appendChild(el);
  el.addEventListener('click', asClick, true);
  // v138 (user): hold a character (tile or panel) to open its card
  let hold = null;
  el.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-as^="pick:"], .as-big[data-key]'); if (!b || b.classList.contains('is-mystery')) return;
    clearTimeout(hold); hold = setTimeout(() => { AS && (AS.longAt = performance.now()); asCard(b); }, 450);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => el.addEventListener(t, () => clearTimeout(hold)));
  el.addEventListener('pointermove', e => { if (e.movementX * e.movementX + e.movementY * e.movementY > 36) clearTimeout(hold); });
  el.addEventListener('contextmenu', e => e.preventDefault());
  asDraw();
  Sfx.reveal && Sfx.reveal(true);
}
function closeArenaSelect() { const el = document.getElementById('asSel'); if (el) el.remove(); }
// v135 (user): fighter-game select. Every pick stands on the stage, yours on the left, theirs on the right (2v2 = two
// tall panels a side). The next empty panel previews whoever you're browsing; the strip under it shows their dice.
function asPanel(u, tag, side, i, preview) {
  if (!u) return `<button class="as-big is-empty" data-as="slot:${side}:${i}"><span>?</span></button>`;
  if (side === 'them' && !AS.test) return `<button class="as-big is-mystery" data-as="slot:${side}:${i}" data-key="${u.id}"><div class="as-pic"><img src="${art(u.pic)}" alt=""${asFocus(u.pic)}></div><b class="as-qm">?</b><div class="as-cap"><small>CPU · ${i + 1}</small><b>???</b><span>Challenger</span></div></button>`; // v137: who you face stays a secret until the announcer names them
  const f = asFocus(u.pic);
 return `<button class="as-big${preview ? ' is-preview' : ''}${u.pixel ? ' is-pixel' : ''}" data-as="slot:${side}:${i}" data-key="${u.id}" style="--uc:${u.color || '#888'}">
    <div class="as-pic"><img src="${art(u.pic)}" alt=""${f}></div>
    <div class="as-cap"><small>${preview ? 'Choosing…' : tag}</small><b>${u.name}</b><span>${u.hp}</span></div></button>`;
}
function asFocus(pic) {
  const m = pic && pic.match(/^art\/heroes\/([^/]+)\/art\./), f = FACE_FOCUS[pic] || (m && FACE_FOCUS[m[1]]);
  return f ? ` style="object-position:${Math.round(f[0] * 100)}% ${Math.round(Math.max(0, Math.min(1, (f[1] - .12) / .5)) * 100)}%"` : ' style="object-position:50% 20%"';
}
function asDraw() {
  const el = document.getElementById('asSel'); if (!el || !AS) return;
  el.querySelectorAll('.as-mode button').forEach(b => b.classList.toggle('is-on', b.dataset.as === 'mode:' + AS.n));
  el.querySelector('.as-title').lastChild.textContent = AS.n > 1 ? 'Choose your fighters' : 'Choose your fighter';
  const find = (side, id) => (side === 'you' ? AS.youList : AS.themList).find(u => u.id === id);
  const stage = side => {
    const list = side === 'you' ? AS.you : AS.them, count = side === 'you' || AS.test ? AS.n : Math.max(1, list.length);
    const cur = AS.cur[side], browsing = (side === 'you' || AS.test) && cur && !list.includes(cur.id);
    let shown = false;
    return Array.from({ length: count }, (_, i) => {
      const u = list[i] && find(side, list[i]);
      let html;
      if (u) html = asPanel(u, side === 'you' ? `P${i + 1} · Locked in` : `CPU · ${i + 1}`, side, i, false).replace('class="as-big', 'class="as-big is-locked');
      else if (browsing && !shown && (AS.test ? AS.side === side : true)) { shown = true; html = asPanel(cur, '', side, i, true); }
      else html = asPanel(null, '', side, i, false);
      return `<div class="as-colm">${html}${side === 'you' || AS.test ? asGearRow(side === 'you' ? u : null) : asGearRow(null)}</div>`; // v138: both sides keep the slot row, so the panels match
    }).join('');
  };
  const pIn = el.querySelector('.as-side.is-p1'), cIn = el.querySelector('.as-side.is-cpu');
  pIn.innerHTML = stage('you'); cIn.innerHTML = stage('them');
  pIn.dataset.n = AS.test ? AS.n : AS.n; cIn.dataset.n = AS.test ? AS.n : Math.max(1, AS.them.length);
  const info = AS.cur[AS.side] || AS.cur.you;
  el.querySelectorAll('.as-tabs button').forEach(b => b.classList.toggle('is-on', b.dataset.as === 'side:' + AS.side));
  const list = AS.side === 'you' ? AS.youList : AS.themList, picked = AS.side === 'you' ? AS.you : AS.them;
  const cur = AS.cur[AS.side];
  el.querySelector('.as-grid').innerHTML = (AS.side === 'them' && !AS.test) ? '' : list.map((u, i) => `<button class="as-tile is-loud${picked.includes(u.id) ? ' is-picked' : ''}${cur && cur.id === u.id ? ' is-cur' : ''}" data-as="pick:${i}" style="--i:${i};--uc:${u.color || '#4a8ad8'}"><span class="as-tpic"><img src="${art(u.pic)}" alt=""${asFocus(u.pic)}></span><b>${u.name}</b>${picked.includes(u.id) ? `<i>${AS.side === 'you' ? 'P1' : 'CPU'}</i>` : ''}</button>`).join('');
  el.querySelector('.as-items').innerHTML = AS.pool.length ? AS.pool.map((k, i) => ITEMS[k] ? `<button class="as-item${AS.held && AS.held.from === 'pool' && AS.held.i === i ? ' is-held' : ''}" data-as="gitem:${i}" style="--rar:${RARITY[ITEMS[k].rarity].color}" title="${ITEMS[k].name}: ${ITEMS[k].desc}">${icon(ITEMS[k].icon)}<b>${ITEMS[k].name}</b></button>` : '').join('')
    : `<span class="as-noitem">No spare gear. Tap an item under a fighter to take it off.</span>`;
  const h = AS.held, hk = h && (h.from === 'pool' ? AS.pool[h.i] : (AS.gear[h.id] || [])[h.i]);
  el.querySelector('.as-hint').textContent = hk ? `${ITEMS[hk].name}: ${ITEMS[hk].desc} Tap a fighter's slot.` : 'Tap an item, then a slot under a fighter.';
  el.querySelector('.as-undo').disabled = !(AS.side === 'them' && AS.test ? AS.them : AS.you).length;
  el.querySelector('.as-go').disabled = AS.you.length !== AS.n || AS.them.length < 1 || (AS.test && AS.them.length !== AS.n);
}
function asGearRow(u) {
  if (!u) return `<div class="as-gear is-off">${'<i></i>'.repeat(ITEM_SLOTS)}</div>`;
  const g = AS.gear[u.id] || [];
  return `<div class="as-gear">${Array.from({ length: ITEM_SLOTS }, (_, i) => i).map(i => { const k = g[i], it = k && ITEMS[k], held = AS.held && AS.held.from === 'slot' && AS.held.id === u.id && AS.held.i === i;
    return `<button class="as-gs${it ? ' is-full' : ''}${held ? ' is-held' : ''}" data-as="gslot:${u.id}:${i}"${it ? ` style="--rar:${RARITY[it.rarity].color}" title="${it.name}: ${it.desc}"` : ''}>${it ? icon(it.icon) : '<span>+</span>'}</button>`; }).join('')}</div>`;
}
function asGear(cmd, a, c) {
  if (cmd === 'gitem') { const i = Number(a); AS.held = AS.held && AS.held.from === 'pool' && AS.held.i === i ? null : { from: 'pool', i }; Sfx.select && Sfx.select(); return asDraw(); }
  const id = a, i = Number(c), g = AS.gear[id] || (AS.gear[id] = []), h = AS.held;
  if (!h) { if (g[i]) { AS.held = { from: 'slot', id, i }; Sfx.select && Sfx.select(); } return asDraw(); }
  if (h.from === 'slot' && h.id === id && h.i === i) { // tap it again: back to the bar
    const k = g.splice(i, 1)[0]; if (k) AS.pool.push(k); AS.held = null; Sfx.cancel && Sfx.cancel(); return asDraw();
  }
  const key = h.from === 'pool' ? AS.pool[h.i] : (AS.gear[h.id] || [])[h.i]; if (!key) { AS.held = null; return asDraw(); }
  if (h.from === 'pool') AS.pool.splice(h.i, 1); else AS.gear[h.id].splice(h.i, 1);
  if (g[i]) { const out = g[i]; g[i] = key; if (h.from === 'pool') AS.pool.push(out); else AS.gear[h.id].push(out); }
  else if (g.length < ITEM_SLOTS) g.push(key); else { AS.pool.push(key); }
  AS.held = null; Sfx.pop ? Sfx.pop(3) : Sfx.select && Sfx.select(); asDraw();
}
function asSwap(el) { if (!el) return; el.classList.remove('is-swap'); void el.offsetWidth; el.classList.add('is-swap'); }
function asPop(side, id) { // the panel that just changed punches in
  const el = document.querySelector(`#asSel .as-side.${side === 'you' ? 'is-p1' : 'is-cpu'} .as-big[data-key="${CSS.escape(String(id))}"]`); asSwap(el);
}
function asLock(side, id) { // v139 (user): the socket lights up and the portrait locks in
  const el = document.querySelector(`#asSel .as-side.${side === 'you' ? 'is-p1' : 'is-cpu'} .as-big[data-key="${CSS.escape(String(id))}"]`); if (!el) return;
  el.classList.remove('is-lockfx'); void el.offsetWidth; el.classList.add('is-lockfx'); Sfx.shock && Sfx.shock();
}
function asCard(b) {
  if (!AS) return;
  let side = AS.side, u;
  if (b.dataset.as.startsWith('pick:')) u = (side === 'you' ? AS.youList : AS.themList)[Number(b.dataset.as.split(':')[1])];
  else { side = b.closest('.is-cpu') ? 'them' : 'you'; u = (side === 'you' ? AS.youList : AS.themList).find(x => String(x.id) === b.dataset.key); }
  if (!u) return;
  if (side === 'you' && !AS.test) { const h = state.heroes.find(x => String(x.id) === String(u.id)); if (!h) return; state.ui = { card: h.id }; }
  else if (side === 'you' || HEROES[u.id]) state.ui = { def: u.id };
  else { const k = foeViewDef(u.id); if (!k) return; state.ui = { def: k }; }
  Sfx.select && Sfx.select(); render();
  const el = document.getElementById('asSel'); if (!el) return;
  el.classList.add('is-under'); // the select steps under the card until it closes
  const t = setInterval(() => { if (!state.ui || !document.getElementById('asSel')) { clearInterval(t); el.classList.remove('is-under'); } }, 150);
}
function asClick(e) {
  const b = e.target.closest('[data-as]'); if (!b || !AS) return;
  if (AS.longAt && performance.now() - AS.longAt < 700) { e.stopPropagation(); e.preventDefault(); AS.longAt = 0; return; } // the hold opened a card
  const [cmd, a, c] = b.dataset.as.split(':');
  if (cmd === 'gitem' || cmd === 'gslot') return asGear(cmd, a, c);
  if (cmd === 'mode') { AS.n = Number(a); AS.you = AS.you.slice(0, AS.n); AS.them = AS.them.slice(0, AS.n); Sfx.select && Sfx.select(); return asDraw(); }
  if (cmd === 'side') { AS.side = a; Sfx.select && Sfx.select(); return asDraw(); }
  if (cmd === 'slot') { // tap a filled slot: show that unit in the big panel (and, in Test Mode, open that side)
    const list = a === 'you' ? AS.you : AS.them, id = list[Number(c)];
    if (AS.test) AS.side = a;
    if (id) { AS.cur[a] = (a === 'you' ? AS.youList : AS.themList).find(u => u.id === id); Sfx.select && Sfx.select(); asDraw(); return asPop(a, id); }
    return asDraw();
  }
  if (cmd === 'pick') {
    const side = AS.side, list = side === 'you' ? AS.youList : AS.themList, u = list[Number(a)]; if (!u) return;
    const picked = side === 'you' ? AS.you : AS.them;
    const changed = AS.cur[side] !== u; AS.cur[side] = u;
    if (picked.includes(u.id)) picked.splice(picked.indexOf(u.id), 1);
    else { picked.push(u.id); if (picked.length > AS.n) picked.shift(); }
    Sfx.pop ? Sfx.pop(2) : Sfx.select && Sfx.select();
    if (AS.test && side === 'you' && picked.length === AS.n && AS.them.length < AS.n) { asDraw(); asPop(side, u.id); AS.side = 'them'; setTimeout(() => asDraw(), 380); return; }
    asDraw(); asPop(side, u.id); if (picked.includes(u.id)) asLock(side, u.id);
  }
  if (cmd === 'undo') { // v139 (user): take the last pick back, P2 first, then P1
    const side = AS.test && AS.side === 'them' ? 'them' : 'you', picked = side === 'you' ? AS.you : AS.them;
    if (!picked.length) return; const id = picked.pop();
    AS.cur[side] = (side === 'you' ? AS.youList : AS.themList).find(u => u.id === id) || AS.cur[side];
    Sfx.cancel ? Sfx.cancel() : Sfx.select && Sfx.select(); return asDraw();
  }
  if (cmd === 'back') { closeArenaSelect(); AS = null; return; }
  if (cmd === 'go') {
    const go = AS; if (b.disabled) return;
    Sfx.shock ? Sfx.shock() : Sfx.select && Sfx.select();
    const el = document.getElementById('asSel'); el.classList.add('is-go');
    setTimeout(() => {
      closeArenaSelect(); AS = null;
      if (!INSTANT) { const k = document.createElement('div'); k.className = 'as-black'; document.body.appendChild(k); setTimeout(() => k.classList.add('is-out'), 120); setTimeout(() => k.remove(), 900); } // v137: black, then the arena fades in (no flash of the screen underneath)
      if (go.test) return startArenaTest(go.you, go.them, go.gear);
      if (!go.test) { for (const id of go.you) { const h = state.heroes.find(x => String(x.id) === id); if (h) { h.items = [...(go.gear[id] || [])]; typeof gearHp === 'function' && gearHp(h); } } state.stash = [...go.pool]; }
      go.opts.done(go.you);
    }, INSTANT ? 0 : 900);
  }
}

// Test Mode: your picks (level from the test options) against theirs, straight into the VS fight.
function startArenaTest(you, them, gear) {
  const t = state.test || (state.test = testDefaults());
  state.testMode = true; t.held = null;
  pawnCount = {}; state.heroes = []; state.fallen = []; state.fallenFoes = []; state.log = []; state.dock = [];
  state.bag = { ...STARTING_BAG }; state.ui = null; state.using = null; state.team = null;
  state.act = 1; state.fight = 0; state.fightInAct = 0; state.chosen = {};
  you.forEach((k, i) => { const lv = HEROES[k].levels[t.level] ? t.level : 1; state.heroes.push(makeMember(k, lv, 'front', [...(gear && gear[k] || HEROES[k].items || [])], you.length === 1 ? 1 : i)); });
  const foes = them.map(n => MONSTERS.find(m => m.name === n) || (HEROES[n] ? heroAsFoe(n) : null)).filter(Boolean);
  state.arena = { test: true, champ: state.heroes[0].id, champs: state.heroes.map(h => h.id), foes, foe: foes[0], bench: [], order: state.heroes.map(h => h.id), was: [] };
  startBattle('arena');
  for (const m of state.monsters) { const def = MONSTERS.find(x => x.name === m.kind); if (def && def.fromHero) { const d = HEROES[def.fromHero]; m.portrait = Array.isArray(d.portrait) ? d.portrait[0] : d.portrait; } }
  state.log = [`Arena test: ${state.heroes.map(h => h.name).join(' & ')} vs ${state.monsters.map(m => m.name).join(' & ')}.`];
  startFight();
}
