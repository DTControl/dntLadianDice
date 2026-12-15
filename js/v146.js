// v146 (user, Dec 10): "look how pop-ups open pop-ups of explanations; keywords have colour and hovering gives an
// explanation" (Slice & Dice screenshots). Also: a Team button that shows every character's die at a glance, and a
// fight screen that scrolls (buttons stay put, it pans down for our roll, drag the screen after). Loaded last.

// ---------- 1. The glossary: every keyword gets a colour and a short explanation ----------
// [words (first = title), colour, text]. Texts can name other keywords: those are coloured too, so a pop-up opens pop-ups.
const GLOSSARY_ROWS = [
  [['Melee'], '#ff9a3c', 'Hits the first unit in a column. Can only be used with nobody standing in front of you.'],
  [['Ranged'], '#5fd0ff', 'Hits anyone, front or back. Needs an ally standing in front of you in the same column.'],
  [['Targeted', 'Targeted light'], '#f4f4f4', 'Total freedom: picks any unit, any row, no cover needed. Only Untargetable stops it. The knife symbol.'],
  [['Light'], '#ffd23a', 'Free choice of target, whatever its HP.'],
  [['Heavy'], '#ff4a4a', 'Must hit the target with the most HP among those it can reach.'],
  [['Area', 'areas', 'AoE'], '#ffe680', 'Hits a block of squares (the size is printed top left: 2x2, 3x1, 3x3). Locked once shown: step out to dodge.'],
  [['Ultimate', 'Ult'], '#ffd76e', 'The signature side, on the back of the die (the gold ring).'],
  [['Fire'], '#ff5a1f', 'Fire damage adds 1 Burn.'],
  [['Burn', 'burning'], '#ff7a3a', 'Permanent for the fight, stacks: 1 damage per stack at the end of every turn. Water puts it out.'],
  [['Water'], '#3a8bff', 'Water damage adds 1 Dampen.'],
  [['Dampen'], '#5aa8ff', 'Heals and shields on it are cut by its stacks next turn, then it dries. Puts out all Burn.'],
  [['Curse'], '#9b4dff', 'Curse damage adds Weaken equal to the damage dealt.'],
  [['Weaken'], '#b07aff', '+1 damage taken per stack. Cleared at the end of the turn. It eats Strengthen first.'],
  [['Bless'], '#ffd84a', 'Adds Strengthen.'],
  [['Strengthen'], '#ffc23a', '+1 on every attack per stack, for the whole fight.'],
  [['Lifesteal'], '#e03a4e', 'Heals the attacker 1 for every 1 of damage that reaches HP. Shielded damage and ticks give nothing.'],
  [['Direct'], '#c0cad8', 'Goes straight through shields.'],
  [['Poison', 'poisoned', 'Toxic'], '#7dff4a', 'Stacks. Hits its stacks at the end of the turn, then drops by 1. Vials leave a cloud: end the turn in it and you are poisoned.'],
  [['Regen'], '#5ad88a', 'Heals its stacks at the start of the turn, then drops by 1.'],
  [['Cleanse', 'cleansed', 'cleanses'], '#2ed3b7', 'Wipes the unit and its square clean: Burn, Poison, clouds, Dampen, Weaken, Bleeding.'],
  [['Slice'], '#e0404a', 'The hit leaves Bleeding.'],
  [['Bleeding', 'Bleed'], '#c8202e', 'Loses 1 HP every time it acts (not when it moves), straight through shields. Does not stack. Lasts the fight.'],
  [['Wind', 'shoved'], '#5ad8e8', 'The hit shoves the target one square in a random direction (it swaps with whoever is there). Rooted and frozen units hold.'],
  [['Stun', 'stunned'], '#ffe14a', 'Skips its next die or action.'],
  [['Mark'], '#ff8ac8', 'The next hit on it deals +N, then the Mark is gone.'],
  [['Doom'], '#8a6aff', 'Counts down when your turn ends. At 0: 10 damage, straight through shields.'],
  [['Freeze', 'Frozen'], '#9ae8ff', "Can't move, and its next hit is halved. Fire shatters it for +3."],
  [['Thorns'], '#7ac85a', 'Melee attackers take N back.'],
  [['Untargetable'], '#c9a6ff', "Can't be picked by a single attack. Areas and poison can still be aimed at its square, but skip it that turn."],
  [['Dodge'], '#c9a6ff', 'A keyword on Self sides: the user is Untargetable this turn. Single attacks can\'t pick it, and areas skip it.'],
  [['Shield', 'shields'], '#9fc8ff', 'Blocks damage until your next turn. Burn and Poison ticks hit it first.'],
  [['Self'], '#2ed3b7', 'Only works on the user. A symbol inside a circle always means self.'],
  [['Rooted'], '#a07850', "Can't move."],
  [['Empower'], '#f2c45a', '+N to an ally\'s unused attack die this turn.'],
  [['Necromancy'], '#7dff5c', 'Raises an undead from the graveyard pool; it joins the party.'],
  [['Stentor Suit'], '#19d9ff', 'The blue button: the next 2 turns this unit rolls the Stentor L2 die.'],
];
const GLOSSARY = {}; // lower-case word -> entry
GLOSSARY_ROWS.forEach(([words, color, text]) => { const e = { title: words[0], color, text }; for (const w of words) GLOSSARY[w.toLowerCase()] = e; });
const KW_TO_GLOSS = { M: 'melee', R: 'ranged', L: 'light', H: 'heavy', A: 'area', P: 'poison', X: 'rooted', F: 'fire', W: 'water', C: 'curse', V: 'lifesteal', D: 'direct', T: 'targeted', S: 'self', B: 'slice', G: 'wind', E: 'electric' };
const GLOSS_RE = new RegExp(`\\b(${Object.keys(GLOSSARY).sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'gi');
// Colour the keywords in a piece of HTML (text only, never inside a tag or an already coloured word).
function glossHtml(html, skip) {
  if (!html || typeof html !== 'string') return html;
  let inGloss = 0;
  return html.split(/(<[^>]+>)/).map(part => {
    if (part.startsWith('<')) { if (/^<b class="gl"/.test(part)) inGloss++; else if (inGloss && part === '</b>') inGloss--; return part; }
    if (inGloss) return part;
    return part.replace(GLOSS_RE, w => { const e = GLOSSARY[w.toLowerCase()]; return e && e.title !== skip ? `<b class="gl" data-gl="${escA(w.toLowerCase())}" style="--gc:${e.color}">${w}</b>` : w; });
  }).join('');
}
// The side texts on the hero card, the die tips and the status cards come out coloured.
const _sideHelp146 = sideHelp; sideHelp = function () { return glossHtml(_sideHelp146.apply(this, arguments)); }; // eslint-disable-line no-global-assign
const _foeSideHelp146 = foeSideHelp; foeSideHelp = function () { return glossHtml(_foeSideHelp146.apply(this, arguments)); }; // eslint-disable-line no-global-assign
const _statusCard146 = statusCardHtml; statusCardHtml = function () { return glossHtml(_statusCard146.apply(this, arguments)); }; // eslint-disable-line no-global-assign
const _ruStatus146 = ruStatusHtml; ruStatusHtml = function () { return glossHtml(_ruStatus146.apply(this, arguments)); }; // eslint-disable-line no-global-assign

// The pop-ups: tap (or hover with a mouse) a coloured word, or a keyword chip, and its explanation opens right under it.
// Its own coloured words open the next one on top. Tap anywhere else to close them all.
const GlossPop = { stack: [] };
function glossOpen(entry, anchor) {
  const host = GlossPop.stack.findIndex(p => p.el.contains(anchor)); // opened from inside pop-up N: keep 0..N, drop the rest
  glossClose(host + 1);
  if (GlossPop.stack.some(p => p.entry === entry)) return;
  const el = document.createElement('div'); el.className = 'gl-pop';
  el.style.setProperty('--gc', entry.color);
  el.innerHTML = `<b class="gl-t">${entry.title}</b><span>${glossHtml(entry.text, entry.title)}</span>`;
  document.body.appendChild(el);
  const r = anchor.getBoundingClientRect(), w = Math.min(290, innerWidth - 16);
  el.style.width = w + 'px';
  el.style.left = Math.round(Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8)) + 'px';
  const h = el.offsetHeight, below = r.bottom + 6 + h < innerHeight - 8;
  el.style.top = Math.round(below ? r.bottom + 6 : Math.max(8, r.top - 6 - h)) + 'px';
  el.style.zIndex = 400 + GlossPop.stack.length;
  GlossPop.stack.push({ el, entry, anchorIn: true });
  Sfx.select && Sfx.select();
}
function glossClose(keep = 0) { while (GlossPop.stack.length > keep) GlossPop.stack.pop().el.remove(); }
const glossOf = t => {
  const g = t.closest('.gl'); if (g) return GLOSSARY[g.dataset.gl];
  const k = t.closest('b.kw'); if (k) { const key = [...k.classList].map(c => c.slice(3)).find(c => KW_TO_GLOSS[c]); return key && GLOSSARY[KW_TO_GLOSS[key]]; }
  return null;
};
document.addEventListener('click', e => {
  const t = e.target instanceof Element ? e.target : null; if (!t) return;
  const g = glossOf(t);
  if (g) { e.preventDefault(); e.stopPropagation(); return glossOpen(g, t.closest('.gl, b.kw')); }
  if (t.closest('.gl-pop')) { e.stopPropagation(); return; }
  if (GlossPop.stack.length) { glossClose(0); }
}, true);
let glossHoverT = 0;
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const t = e.target instanceof Element ? e.target : null; const g = t && glossOf(t);
  clearTimeout(glossHoverT);
  if (g) glossHoverT = setTimeout(() => glossOpen(g, t.closest('.gl, b.kw')), 260);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') glossClose(0); });

// ---------- 2. The Team dice view: every character's die, the Slice & Dice way ----------
// A panel per character: name, portrait, HP, the die as a cross (Top over Middle; Left, Middle, Right, Ult; Bottom).
// Tap a face: its name and text open in a pop-up (with coloured keywords that open their own).
function teamDiceHtml() {
  const list = [...livingHeroes(), ...(state.screen === 'battle' ? [] : (state.dock || []))];
  const panel = h => {
    const d = HEROES[h.hero] || {}, sides = liveSides(h), style = d.dieStyle, pic = Array.isArray(h.portrait || d.portrait) ? (h.portrait || d.portrait)[0] : (h.portrait || d.portrait);
    const NET = NET6; // [side number, row, col]: Top / Left Middle Right Ult / Bottom
    const faces = sides.length === 6 ? NET.map(([n, r, c]) => `<button class="td-face${n === 1 ? ' is-ult' : ''}" data-td="${h.id}:${n - 1}" style="grid-row:${r};grid-column:${c}">${faceHtml(sides[n - 1], 'net', '', style)}</button>`).join('')
      : sides.map((sd, i) => `<button class="td-face" data-td="${h.id}:${i}">${faceHtml(sd, 'net', '', style)}</button>`).join('');
    return `<div class="td-panel" style="--pc:${d.color || '#6a6a7a'}">
      <div class="td-head"><i class="td-lvl">${h.pawn ? 'P' : h.level}</i><b>${h.nick || h.name}</b>${pic ? `<img class="td-pic" src="${art(pic)}" alt="">` : ''}</div>
      <div class="td-net">${faces}${sides.length === 6 ? (h.items || []).slice(0, ITEM_SLOTS).map((k, i) => ITEMS[k] ? `<i class="td-item mc-slot" data-tdi="${k}" title="${escA(ITEMS[k].name)}" style="grid-row:${SLOT_CELLS[i][0]};grid-column:${SLOT_CELLS[i][1]}">${icon(ITEMS[k].icon)}</i>` : '').join('') : ''}</div>
      <div class="td-foot"><span class="td-hp">${icon('heart', 'tiny')} ${h.hp}/${h.maxHp}</span>${(sides.length === 6 ? [] : h.items || []).map(k => ITEMS[k] ? `<i class="td-item" data-tdi="${k}" title="${escA(ITEMS[k].name)}">${icon(ITEMS[k].icon)}</i>` : '').join('')}</div>
    </div>`;
  };
  return `<div class="td-wrap" data-stop><div class="td-top"><h3>Team dice</h3><button class="td-x" data-tdclose="1" aria-label="Close">✕</button></div>
    <p class="muted td-note">Tap a face to read it. Coloured words open their own explanation.</p>
    <div class="td-grid">${list.map(panel).join('')}</div></div>`;
}
function openTeamDice() {
  closeTeamDice();
  const o = document.createElement('div'); o.className = 'td-overlay'; o.id = 'teamDice'; o.innerHTML = teamDiceHtml();
  document.body.appendChild(o); requestAnimationFrame(() => o.classList.add('is-on')); Sfx.select && Sfx.select();
}
function closeTeamDice() { glossClose(0); const o = $('teamDice'); if (o) o.remove(); }
document.addEventListener('click', e => {
  const t = e.target instanceof Element ? e.target : null; if (!t) return;
  if (t.closest('[data-teamdice]')) { e.preventDefault(); e.stopPropagation(); return openTeamDice(); }
  const o = t.closest('#teamDice'); if (!o) return;
  if (t.closest('.gl, b.kw, .gl-pop')) return; // handled by the glossary
  e.stopPropagation();
  if (t.closest('[data-tdclose]') || t === o) return closeTeamDice();
  const f = t.closest('[data-td]'), it = t.closest('[data-tdi]');
  if (f) {
    const [id, i] = f.dataset.td.split(':'), h = hero(id) || (state.dock || []).find(x => x.id === id); if (!h) return;
    const sd = liveSides(h)[Number(i)], d = HEROES[h.hero] || {};
    o.querySelectorAll('.td-face.is-on').forEach(x => x.classList.remove('is-on')); f.classList.add('is-on');
    sidePop(f, `${faceHtml(sd, 'mini', '', d.dieStyle)}<div><b class="gl-t">${Number(i) === 0 && sides0IsUlt(h) ? 'Ultimate · ' : ''}${sideName(sd)}</b> ${kwChips(heroKw(sd))}<span>${sideHelp(sd)}</span></div>`);
  } else if (it) sidePop(it, `<div><b class="gl-t">${ITEMS[it.dataset.tdi].name}</b><span>${glossHtml(ITEMS[it.dataset.tdi].desc)}</span></div>`);
  else glossClose(0);
}, true);
const sides0IsUlt = h => !!(h.sides && h.sides[0] && h.sides[0].ult);
function sidePop(anchor, html) {
  glossClose(0);
  const el = document.createElement('div'); el.className = 'gl-pop is-side'; el.innerHTML = html;
  document.body.appendChild(el);
  const r = anchor.getBoundingClientRect(), w = Math.min(300, innerWidth - 16);
  el.style.width = w + 'px'; el.style.left = Math.round(Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8)) + 'px';
  const h = el.offsetHeight; el.style.top = Math.round(r.bottom + 6 + h < innerHeight - 8 ? r.bottom + 6 : Math.max(8, r.top - 6 - h)) + 'px';
  el.style.zIndex = 400; GlossPop.stack.push({ el, entry: null, anchorIn: true });
}
// The button: in the fight's top corner, and on the Team screen
const _fieldBarHtml146 = fieldBarHtml;
fieldBarHtml = function () { // eslint-disable-line no-global-assign
  return _fieldBarHtml146.apply(this, arguments).replace('<div class="fc-corner">', `<div class="fc-corner"><button class="btn td-btn" data-teamdice="1" title="Team dice" aria-label="Team dice">${icon('die')}<span class="cb-t">Team</span></button>`);
};
const _render146 = render;
render = function () { // eslint-disable-line no-global-assign
  const out = _render146.apply(this, arguments);
  const ts = $('teamScr');
  if (ts && ts.classList.contains('is-open') && !ts.querySelector('[data-teamdice]')) {
    const top = ts.querySelector('.tm-tabs, .team-tabs, nav, .tb-tabs');
    const b = `<button class="btn td-btn is-team" data-teamdice="1">${icon('die')} Team dice</button>`;
    if (top) top.insertAdjacentHTML('beforeend', b); else ts.insertAdjacentHTML('afterbegin', b);
  }
  fightScroll();
  return out;
};

// ---------- 3. The fight scrolls (user): only the Roll / Reroll bar stays put ----------
// The grids get big rows instead of squeezing into the screen. When it's our roll the page pans down and the dice get
// a big open area at the bottom; after the roll you drag (or scroll) the page to look around.
document.body.classList.add('fight-scroll');
fieldRows = function () { // eslint-disable-line no-global-assign
  const root = document.documentElement;
  if (state.screen !== 'battle' || !document.body.classList.contains('look-field')) return;
  const h = Math.round(Math.max(92, Math.min(150, Math.min(innerWidth, 480) * .3)));
  const v = h + '|' + h; if (root._rows === v) return; root._rows = v;
  root.style.setProperty('--cell-h', h + 'px'); root.style.setProperty('--cell-e', h + 'px');
};
let scrollMode = null;
function fightScroll() {
  const b = document.body, fight = state.screen === 'battle' && b.classList.contains('fight-on') && b.classList.contains('look-field');
  const room = fight && ((state.phase === 'intent' && (!state.rolling || state.ourRoll)) || (state.ourRoll && state.phase === 'rolling')); // our roll is up, or our dice are flying
  b.classList.toggle('roll-room', !!room);
  const mode = !fight ? null : room ? 'roll' : state.phase === 'intent' && state.rolling ? 'foes' : state.phase === 'enemy' ? 'enemy' : 'free';
  if (mode === scrollMode) return;
  const was = scrollMode; scrollMode = mode;
  if (!fight || INSTANT) return;
  const go = top => requestAnimationFrame(() => window.scrollTo({ top, behavior: reduced() ? 'auto' : 'smooth' }));
  if (mode === 'roll') setTimeout(() => go(document.documentElement.scrollHeight), 60); // pan down: the dice get the room
  else if (mode === 'foes' && was !== null) go(0);                                      // their roll: back up to the enemies
  else if (mode === 'foes') window.scrollTo(0, 0);
}
// Drag the page with the mouse (touch already scrolls natively), anywhere that isn't a unit, a die or a button.
(() => {
  let d = null;
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || state.screen !== 'battle' || e.button !== 0) return;
    if (e.target.closest('button, .monster, .slot.hero, .die, [data-drag], [data-action], #trayBox canvas, .gl-pop, #teamDice, .overlay')) return;
    d = { y: e.clientY, s: window.scrollY, moved: false };
  });
  document.addEventListener('pointermove', e => { if (!d) return; const dy = e.clientY - d.y; if (Math.abs(dy) > 4) d.moved = true; if (d.moved) window.scrollTo(0, d.s - dy); });
  document.addEventListener('pointerup', () => { d = null; });
})();

// ---------- 4. Dark dice (user, Dec 10): every face background is near black with only a hint of its colour ----------
// Ahead of the symbol rehaul. The hue of each owner's background stays, lightness drops to ~8%; inks that were dark
// (made for the old light backgrounds) turn into a pale tint so the symbols still read. Rims are untouched.
(() => {
  const hex2rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
  const rgb2hsl = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, s, l]; };
  const hsl2hex = (h, s, l) => { const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  const lum = h => { const [r, g, b] = hex2rgb(h); return .299 * r + .587 * g + .114 * b; };
  const darken = c => { const [h, s] = rgb2hsl(hex2rgb(c)); return hsl2hex(h, Math.min(s, .55), s < .08 ? .07 : .085); };
  for (const S of Object.values(FACE_STYLES)) {
    if (!S || !S.bg || S.orig) continue;
    S.orig = { bg: S.bg, ink: S.ink };
    const tone = rgb2hsl(hex2rgb(lum(S.bg) > .6 && S.border ? S.border : S.bg));
    if (S.ink && lum(S.ink) < .5) S.ink = hsl2hex(tone[0], Math.min(tone[1], .6), .88); // old dark ink: a pale tint of the owner colour
    S.bg = darken(lum(S.bg) > .6 && S.border ? S.border : S.bg); // white/cream wells take their hint from the rim
  }
  if (typeof FACE_CACHE !== 'undefined') FACE_CACHE.clear();
})();
