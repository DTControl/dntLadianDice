// v147 (user, Dec 10): the fight page reworked around a fixed dice box and little character cards.
//  - Our roll: the street scrolls until our own units hit the top. The dice box runs from under our 3x3 board down to
//    about a third of the screen from the bottom; that last third holds a mini card per unit (portrait, HP, items, the
//    die unfolded), like Slice & Dice's team view.
//  - Pawns and heroes roll in one press. The pawns' dice leave the box once they land (pawns can't reroll).
//  - No hero portraits in the roll area any more.
//  - The enemies' roll: the page scrolls to the very top, their dice roll behind them (above their board), and above
//    that sit their own mini cards (die unfolded + passives).
//  - The Arena keeps its own VS layout (v146's scrolling made its dice gigantic): none of this applies there.

const fsOn = () => state.screen === 'battle' && document.body.classList.contains('look-field') && !arenaVs();

// ---------- 1. one press rolls everyone ----------
const _rollParty147 = rollParty;
rollParty = function () { // eslint-disable-line no-global-assign
  if (state.rolling) return;
  if (!fsOn()) return _rollParty147.apply(this, arguments);
  state.ourRoll = true;
  feelRoll();
  state.undo = []; state.warn = null;
  for (const h of livingHeroes().filter(x => x.stunned && !x.roll)) { h.roll = { action: 'Blank', value: 0, thrown: [], tags: [], stunned: true }; h.used = true; }
  const pawns = livingHeroes().filter(h => h.pawn && !h.stunned && !h.charmed), heroes = livingHeroes().filter(h => !h.pawn && !h.stunned && !h.charmed);
  const theirs = livingHeroes().filter(h => h.charmed && !h.pawn && !h.stunned && !h.roll);
  for (const h of theirs) charmRoll(h);
  state.phase = 'rolling'; state.pawnsRolled = true;
  for (const h of [...pawns, ...heroes]) h.roll = rollHero(h);
  if (!canReroll()) state.rerolls = 0;
  const leave = pawns.length && heroes.length && !RULES.pawnsCanReroll; // the pawns' dice go home, the heroes' stay to reroll
  animateRoll([{ title: 'Their heroes roll', units: theirs }, { title: 'Roll!', units: [...heroes, ...pawns] }], () => {
    if (!leave || INSTANT) { for (const p of pawns) state.hidden.delete(p.id); return afterRoll(); }
    const targets = {}; for (const p of pawns) for (const t of throwsFor(p)) targets[t.key] = document.querySelector(`[data-die="${p.id}"]`);
    Tray.flyOut(targets, true, true).then(() => { for (const p of pawns) state.hidden.delete(p.id); afterRoll(); });
  }, { stay: heroes.length > 0 });
};
const _fieldBarHtml147 = fieldBarHtml;
fieldBarHtml = function () { // eslint-disable-line no-global-assign
  const s = _fieldBarHtml147.apply(this, arguments);
  return fsOn() ? s.replace(/<span class="sh-l">Roll (pawns|heroes)<\/span>/, '<span class="sh-l">Roll</span>') : s;
};

// ---------- 2. mini cards: the die unfolded, HP, items / passives ----------
const NET147 = NET6; // v148 (user): the standard net, same as the hero card: Ult | Left | Middle | Right, Top/Bottom over Middle
const FOE_PASSIVE_TEXT = {
  orcHeal: ['Orc blood', 'Heals 1 at the start of every turn, all fight (a Regen 1 that never runs out).'],
  noCurse: ['Vampire', 'Immune to Curse.'],
  thornGrow: ['Growing thorns', '+1 Thorns every turn. Melee attackers take that much back.'],
  tideVeil: ['Tide veil', 'Untargetable on turns 1, 4, 7...'],
};
function foeFacesHtml(m) {
  const sides = m.sides || null;
  const one = (sd, i) => {
    const pic = sides ? foeFaceArt(sd) : monsterFaceArt(i + 1);
    return pic ? `<span class="die face net"><img src="${art(pic)}" alt=""></span>` : `<span class="die net">${sd ? sd.value || '' : i + 1}</span>`;
  };
  const n = sides ? sides.length : (DICE[m.die] || { sides: 6 }).sides;
  return { n, one: i => one(sides ? sides[i] : null, i) };
}
function miniCardHtml(u, foe) {
  let faces = '', pic, name, color, foot = '';
  if (foe) {
    const f = foeFacesHtml(u);
    faces = f.n === 6 ? NET147.map(([s, r, c]) => `<button class="td-face${s === 1 ? ' is-ult' : ''}" data-mcf="${u.id}:${s - 1}" style="grid-row:${r};grid-column:${c}">${f.one(s - 1)}</button>`).join('')
      : Array.from({ length: f.n }, (_, i) => `<button class="td-face" data-mcf="${u.id}:${i}">${f.one(i)}</button>`).join('');
    pic = u.portrait || MONSTER_ART[u.name.toLowerCase()] || null; name = `${u.label ? u.label + ' ' : ''}${u.name}`; color = MONSTER_COLORS[u.type] || MONSTER_COLORS.Grunt;
    const p = passiveOf(u), pt = p && (FOE_PASSIVE_TEXT[p] || [p, '']);
    if (pt) foot += `<i class="mc-pas" data-mcp="${p}" title="${escA(pt[0] + ': ' + pt[1])}">P</i>`;
  } else {
    const d = HEROES[u.hero] || {}, sides = liveSides(u), style = d.dieStyle;
    faces = sides.length === 6 ? NET147.map(([s, r, c]) => `<button class="td-face${s === 1 ? ' is-ult' : ''}" data-mch="${u.id}:${s - 1}" style="grid-row:${r};grid-column:${c}">${faceHtml(sides[s - 1], 'net', '', style)}</button>`).join('')
      : sides.map((sd, i) => `<button class="td-face" data-mch="${u.id}:${i}">${faceHtml(sd, 'net', '', style)}</button>`).join('');
    const pp = u.portrait || d.portrait; pic = Array.isArray(pp) ? pp[0] : pp; name = u.nick || u.name; color = d.color || '#6a6a7a';
    if (sides.length === 6) faces += (u.items || []).slice(0, ITEM_SLOTS).map((k, i) => ITEMS[k] ? `<i class="td-item mc-slot" data-tdi="${k}" title="${escA(ITEMS[k].name)}" style="grid-row:${SLOT_CELLS[i][0]};grid-column:${SLOT_CELLS[i][1]}">${icon(ITEMS[k].icon)}</i>` : '').join(''); // the hero card's gear corners
    else foot += (u.items || []).map(k => ITEMS[k] ? `<i class="td-item" data-tdi="${k}" title="${escA(ITEMS[k].name)}">${icon(ITEMS[k].icon)}</i>` : '').join('');
  }
  return `<div class="td-panel mc${u.hp <= 0 ? ' is-dead' : ''}" style="--pc:${color}">
    <div class="td-head"><i class="td-lvl">${foe ? (u.boss ? 'B' : '') || (u.rank || 1) : u.pawn ? 'P' : u.level}</i><b>${name}</b>${pic ? `<img class="td-pic" src="${art(pic)}" alt="">` : ''}</div>
    <div class="td-net">${faces}</div>
    <div class="td-foot"><span class="td-hp">${icon('heart', 'tiny')} ${Math.max(0, u.hp)}/${u.maxHp}</span>${foot}</div></div>`;
}
function cardsBoxes() {
  const field = document.querySelector('.board > .field'); if (!field) return [];
  let fc = $('foeCards'), oc = $('ourCards');
  if (!fc) { fc = document.createElement('section'); fc.id = 'foeCards'; fc.className = 'mc-row is-foe'; field.insertBefore(fc, field.firstChild); }
  if (!oc) { oc = document.createElement('section'); oc.id = 'ourCards'; oc.className = 'mc-row is-us'; field.appendChild(oc); }
  return [fc, oc];
}
function renderCards() {
  const [fc, oc] = cardsBoxes(); if (!fc) return;
  const on = fsOn() && document.body.classList.contains('fight-on');
  if (!on) { if (fc.innerHTML) fc.innerHTML = ''; if (oc.innerHTML) oc.innerHTML = ''; return; }
  // v148 (user): the cards stand where the units stand on the board (rows in screen order, 3 columns); empty rows fold away
  const place = (units, rowOf, colOf, foe) => {
    const rows = [...new Set(units.map(rowOf))].sort((a, b) => a - b);
    return units.map(u => miniCardHtml(u, foe).replace('<div class="td-panel mc', `<div style="grid-row:${rows.indexOf(rowOf(u)) + 1};grid-column:${colOf(u) + 1}" class="td-panel mc`)).join('');
  };
  ensureCols();
  const fh = place(livingMonsters(), m => (m.row === 'back' ? 10 : 20) - (m.sub || 0), m => m.col || 0, true);
  const oh = place(livingHeroes(), h => ({ front: 0, mid: 1, back: 2 })[h.row] ?? 1, h => h.pos ?? 0, false);
  if (fc._h !== fh) { fc._h = fh; fc.innerHTML = fh; }
  if (oc._h !== oh) { oc._h = oh; oc.innerHTML = oh; }
}
document.addEventListener('click', e => {
  const t = e.target instanceof Element ? e.target : null; if (!t || !t.closest('.mc-row')) return;
  if (t.closest('.gl, b.kw, .gl-pop')) return;
  e.stopPropagation(); e.preventDefault();
  const fh = t.closest('[data-mch]'), ff = t.closest('[data-mcf]'), it = t.closest('[data-tdi]'), ps = t.closest('[data-mcp]');
  document.querySelectorAll('.mc-row .td-face.is-on').forEach(x => x.classList.remove('is-on'));
  if (fh) {
    const [id, i] = fh.dataset.mch.split(':'), h = hero(id); if (!h) return;
    const sd = liveSides(h)[Number(i)], d = HEROES[h.hero] || {}; fh.classList.add('is-on');
    sidePop(fh, `${faceHtml(sd, 'mini', '', d.dieStyle)}<div><b class="gl-t">${Number(i) === 0 && sides0IsUlt(h) ? 'Ultimate · ' : ''}${sideName(sd)}</b> ${kwChips(heroKw(sd))}<span>${sideHelp(sd)}</span></div>`);
  } else if (ff) {
    const [id, i] = ff.dataset.mcf.split(':'), m = state.monsters.find(x => x.id === id); if (!m) return; ff.classList.add('is-on');
    const sd = m.sides ? m.sides[Number(i)] : { action: 'Hit', value: Number(i) + 1 };
    sidePop(ff, `${foeFacesHtml(m).one(Number(i))}<div><b class="gl-t">${sideName(sd)}</b> ${kwChips(foeKw(sd))}<span>${foeSideHelp(sd)}</span></div>`);
  } else if (it) sidePop(it, `<div><b class="gl-t">${ITEMS[it.dataset.tdi].name}</b><span>${glossHtml(ITEMS[it.dataset.tdi].desc)}</span></div>`);
  else if (ps) { const pt = FOE_PASSIVE_TEXT[ps.dataset.mcp] || [ps.dataset.mcp, '']; sidePop(ps, `<div><b class="gl-t">Passive · ${pt[0]}</b><span>${glossHtml(pt[1])}</span></div>`); }
  else glossClose(0);
}, true);

// ---------- 3. layout + scrolling ----------
fieldRows = function () { // eslint-disable-line no-global-assign
  const root = document.documentElement;
  if (state.screen !== 'battle' || !document.body.classList.contains('look-field')) return;
  const h = Math.round(Math.max(80, Math.min(130, Math.min(innerWidth, 480) * .27)));
  const v = h + '|' + h; if (root._rows === v) return; root._rows = v;
  root.style.setProperty('--cell-h', h + 'px'); root.style.setProperty('--cell-e', h + 'px');
};
let scroll147 = null;
function trayHeight(mode) {
  const H = innerHeight;
  if (mode === 'foes') return Math.round(Math.max(170, Math.min(300, H * .3)));
  const party = $('party'), ph = party ? party.offsetHeight : 330;
  return Math.round(Math.max(170, H * 2 / 3 - ph - 16)); // under our board, down to a third of the screen from the bottom
}
fightScroll = function () { // eslint-disable-line no-global-assign
  const b = document.body;
  const fight = state.screen === 'battle' && b.classList.contains('fight-on') && b.classList.contains('look-field');
  const fs = fight && !arenaVs();
  b.classList.toggle('fight-scroll', fs);
  b.classList.toggle('fs2', fs);
  b.classList.remove('roll-room');
  renderCards();
  const mode = !fs ? null : state.phase === 'intent' && state.rolling && !state.ourRoll ? 'foes' : state.phase === 'enemy' ? 'enemy'
    : (state.phase === 'intent' && !state.rolling) || (state.ourRoll && (state.phase === 'rolling' || state.phase === 'intent')) ? 'roll' : 'free';
  if (fs) { const th = trayHeight(mode === 'foes' ? 'foes' : 'roll') + 'px'; if (b.style.getPropertyValue('--tray-h') !== th) b.style.setProperty('--tray-h', th); }
  if (mode === scroll147) return;
  scroll147 = mode;
  if (!fs || INSTANT) return;
  const smooth = reduced() ? 'auto' : 'smooth';
  if (mode === 'free' && state.phase === 'assign') setTimeout(() => requestAnimationFrame(() => { // v148 (user): both 3x3s centred
    const top = el => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
    const mo = $('monsters'), pa = $('party'); if (!mo || !pa) return;
    const a = top(mo), z = top(pa) + pa.offsetHeight, view = innerHeight - 76; // above the button bar
    window.scrollTo({ top: Math.max(0, (a + z) / 2 - view / 2), behavior: smooth });
  }), 120);
  else if (mode === 'foes' || mode === 'enemy') requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: smooth }));
  else if (mode === 'roll') setTimeout(() => requestAnimationFrame(() => {
    const p = $('party'); if (!p) return;
    let y = 0; for (let e = p; e; e = e.offsetParent) y += e.offsetTop; // layout position: the grids may still be gliding (FLIP transforms)
    window.scrollTo({ top: Math.max(0, y - 42), behavior: smooth }); // our units at the top (under the corner icons)
  }), 120);
};
addEventListener('resize', () => { scroll147 = '?'; if (state.screen === 'battle') fightScroll(); });
