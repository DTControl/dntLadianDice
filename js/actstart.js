// LadianDice — Euler's scenes (the act's quest-giver screen you come back to) and the Team screen.
//
// Scenes (ACT_SCENES in data.js): a full screen over the board. The act's street on top, then the speaker, big and alive
// (breathing, lamp light, a bob while she talks, a new face for every mood) with a dialogue box and the scene's title,
// which lingers a few seconds and fades. Below her, a table where what she gives or shows lands: the 2 Ladian guards
// and the gold, or 3 heroes to pick from. Each line either moves on by itself (tap to hurry) or waits: for a button,
// for a pick, or for you to place a newcomer on the Team screen. The last button leaves: into the first fight, or out
// exploring (a random next stop). The act-start scene is built under the act's intro, so the intro fades straight into it.
// Scenes are built once and then only nudged (classes, text), so nothing re-renders or stutters.
//
// Team screen: its own pop-up, opened from a Team button. Tabs Team / Items / Graveyard. The playing field on top
// (where everyone stands: fights start from it, there is no formation step). 2 items per member.

const ITEM_SLOTS = 3; // user, Dec 15 (v172): 3 gear slots per unit
// Where each slot sits in a die net's free corners: [row, column]. 1 top right, 2 bottom right, 3 bottom left.
const SLOT_CELLS = [[1, 4], [3, 4], [3, 1]];
const EVS = { typing: 0, auto: 0, line: '', shown: 0 };

// ---------- scenes ----------
const sceneSet = () => ACT_SCENES[state.act] || null;
const sceneDef = key => { const s = sceneSet(); return s && s.scenes[key] ? { ...s, ...s.scenes[key], key } : null; };
const curScene = () => state.actStart && sceneDef(state.actStart.scene);
function actStartDef() { return sceneDef('start'); }
// Two different guards nobody in the party is yet.
function drawGuards(n) {
  const have = new Set(state.heroes.map(h => h.hero)), out = [];
  for (let tries = 0; out.length < n && tries < 60; tries++) {
    const k = drawFromPool('Ladian');
    if (k && !out.includes(k) && (!have.has(k) || tries > 30)) out.push(k);
  }
  return out;
}
// Three heroes the run hasn't had yet.
function drawHeroes(n) {
  const have = new Set([...state.heroes, ...(state.fallen || []), ...(state.sold || [])].map(h => h.hero));
  const offer = HERO_POOL.filter(k => !have.has(k)), out = [];
  while (out.length < n && offer.length) out.push(offer.splice(Math.floor(Math.random() * offer.length), 1)[0]);
  return out;
}
// The guards' gift: they stand in front, the gold goes in the purse. Safe to call twice.
function actGift() {
  const a = state.actStart;
  if (!a || a.given) return;
  a.given = true;
  // guards hold the front, center first, so a ranged starter in mid-center is covered (user, v116)
  for (const k of a.guards || []) {
    if (livingHeroes().length >= PARTY_MAX) break;
    const m = makeMember(k, 1, 'front');
    const p = !memberAt('front', 1) ? 1 : freePos('front');
    if (p != null) { m.row = 'front'; m.pos = p; } else if (!seat(m, 'front')) continue;
    state.heroes.push(m);
    log(`${m.name} joins the party.`);
  }
  addGold(a.gold || 0, a.who);
  if (a.srGift && ITEMS[a.srGift]) { (state.stash = state.stash || []).push(a.srGift); log(`Euler gives you ${ITEMS[a.srGift].name} (Super Rare). Equip it on the Team screen.`); }
  saveRun();
}
// Open one of the act's scenes ('start' when the act begins, 'afterFight1' after its first fight).
function openScene(key) {
  const def = sceneDef(key);
  if (!def) return false;
  const shows = def.beats.map(b => b.show).filter(Boolean);
  state.actStart = { act: state.act, scene: key, beat: 0, who: def.who, gold: def.gold || 0,
    guards: shows.includes('guards') ? drawGuards(RULES.startingPawns) : [], heroes: shows.includes('heroes') ? drawHeroes(3) : [],
    items: shows.includes('items') ? (def.offers === 'typhoon' ? TY_KEYS.map(key => ({ kind: 'ty', key })) : eulerItems()) : [] };
  // v177 (user): Super Rares drop 1% of the time, so Euler hands you one sure Super Rare when Act 1 begins.
  if (state.act === 1 && shows.includes('guards') && !state.testMode && !state.sandbox) state.actStart.srGift = drawGear(1, i => i.rarity === 'Super Rare', itemDropWeight)[0] || null;
  if (INSTANT) { evsAutoplay(); return true; }
  saveRun();
  buildEvs();
  render();
  if (!state.cine) evsStart(); // else the act's intro is still playing on top: it starts her when it ends
  return true;
}
function openActStart() {
  if (openScene('start')) return;
  // an act with no scene still hands over its guards
  state.actStart = { act: state.act, guards: drawGuards(RULES.startingPawns), gold: 0, who: 'Ladian guards' };
  actGift(); state.actStart = null; render();
  if (!state.cine) assembleBoard();
}
// Tests / no animation: take what the scene gives and move on.
function evsAutoplay() {
  const a = state.actStart, def = curScene();
  if (a.guards.length) actGift();
  if (a.heroes.length) { const k = a.heroes[0]; a.heroes = []; addHeroFromScene(k); }
  if ((a.items || []).length) { a.itemPick = 0; evsGiveItem(); }
  state.actStart = null;
  if (def.then && def.then !== 'fight') return sceneThen(def.then);
  render();
}

const SKETCH_SVG = `<svg viewBox="0 0 200 140" class="evs-sketch-svg" aria-hidden="true">
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M30 104 Q 70 99 96 22 Q 101 18 104 25 Q 128 88 172 101 Q 176 108 168 110 Q 100 116 34 112 Q 24 110 30 104 Z" fill="#7fcf5a" stroke="#1d4a12" stroke-width="3.2"/>
    <path d="M48 100 Q 99 96 158 102" stroke="#2f6a1e" stroke-width="2"/>
    <path d="M97 30 L 92 52 M 104 34 L 110 55" stroke="#2f6a1e" stroke-width="1.6"/>
    <circle cx="80" cy="84" r="7" fill="#d7f4c4" stroke="#1d4a12" stroke-width="2.4"/>
    <circle cx="101" cy="64" r="6" fill="#d7f4c4" stroke="#1d4a12" stroke-width="2.4"/>
    <circle cx="124" cy="86" r="7.5" fill="#d7f4c4" stroke="#1d4a12" stroke-width="2.4"/>
    <path d="M58 114 l -6 14 l 9 -6 l 4 13 l 5 -17 M 140 114 l 3 15 l 6 -10 l 6 9 l -2 -16" stroke="#d2632a" stroke-width="2.6"/>
    <path d="M14 60 l 22 4 M 8 76 l 26 2 M 18 92 l 14 0" stroke="#5a4a3a" stroke-width="2" stroke-dasharray="5 4"/>
    <path d="M150 28 q 12 -10 18 2 q 3 9 -8 13 l 0 7" stroke="#5a4a3a" stroke-width="2.6"/><circle cx="160" cy="58" r="1.8" fill="#5a4a3a"/>
    <path d="M176 40 l 0 16" stroke="#5a4a3a" stroke-width="2.6"/><circle cx="176" cy="63" r="1.8" fill="#5a4a3a"/>
  </g></svg>`;

function guardCardHtml(k, i) {
  const d = HEROES[k], lv = d.levels[1];
  return `<button class="evs-guard" style="--i:${i}" data-action="viewHero" data-id="${k}">
    <i class="evs-new">NEW</i>
    <span class="evs-gpic"><img src="${art(d.portrait)}" alt=""></span>
    <b>${d.name}</b><span class="evs-grole">${d.role} · Ladian guard</span>
    <span class="evs-gdice">${lv.sides.map(sd => faceHtml(sd, 'mini', '', d.dieStyle)).join('')}</span>
    ${hearts(lv.hp, lv.hp)}
  </button>`;
}
// A hero on offer: tap to pick (the card art if they have one, else the portrait).
function heroOfferHtml(k, i) {
  const d = HEROES[k], lv = d.levels[1], pic = d.card || (Array.isArray(d.portrait) ? d.portrait[0] : d.portrait);
  return `<button class="evs-hero" style="--i:${i};--hc:${d.color}" data-action="evsPick" data-id="${k}">
    <span class="evs-hpic">${pic ? `<img src="${art(pic)}" alt="">` : ''}</span>
    <b>${d.fullName || d.name}</b><span class="evs-grole">${d.role}</span>
    <span class="evs-gdice">${lv.sides.map(sd => faceHtml(sd, 'mini', '', d.dieStyle)).join('')}</span>
    ${hearts(lv.hp, lv.hp)}
    <i class="evs-info" data-action="viewHero" data-id="${k}" title="Full card">i</i>
  </button>`;
}
// Euler's desk (foreshadowing, few details): yellow sheets of scribbles, only titles and doodled graphs readable.
// Two piles: she takes the top sheet off one, reads it in the middle, drops it on the other pile. When a pile runs out, she works back the other way.
const PX = (rects, fill) => rects.map(([x, y, w, h, f]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f || fill}"/>`).join('');
function scribbleSvg(seed, lines = 5, top = 0) {
  let r = seed * 9301 + 49297, out = '';
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let l = 0; l < lines; l++) {
    const y = top + 6 + l * 7, len = l === lines - 1 ? 16 + rnd() * 14 : 30 + rnd() * 10;
    let d = `M3 ${y}`;
    for (let x = 3; x < 3 + len; x += 3) d += ` L${x + 3} ${y + (rnd() < .5 ? -1 : 1)}`;
    out += `<path d="${d}" stroke="#7a5a2a" stroke-width="1" fill="none" opacity=".8"/>`;
  }
  return out;
}
const REPORT_PAPERS = [
  { t: 'LOLAR CAFE', g: PX([[6, 30, 5, 6], [13, 26, 5, 10], [20, 22, 5, 14], [27, 16, 5, 20], [34, 10, 5, 26]], '#3a8a2a') + PX([[4, 36, 38, 1]], '#5a3a1a') },
  { t: 'NECROMANCY', g: PX([[17, 12, 12, 10], [15, 14, 16, 6], [19, 22, 8, 4], [19, 15, 3, 3, '#e8d27a'], [24, 15, 3, 3, '#e8d27a'], [20, 23, 1, 3, '#e8d27a'], [23, 23, 1, 3, '#e8d27a']], '#5a2a6a') + PX([[8, 30, 30, 1], [8, 33, 22, 1]], '#c0382a') },
  { t: 'PROPOSAL', g: PX([[17, 14, 4, 4], [25, 14, 4, 4], [15, 16, 16, 6], [17, 22, 12, 3], [19, 25, 8, 2], [21, 27, 4, 2]], '#c0382a') },
  { t: 'GREEN COMET', g: PX([[6, 10, 34, 24]], '#1a2448') + PX([[10, 14, 1, 1], [30, 13, 1, 1], [36, 26, 1, 1], [14, 28, 1, 1]], '#fff') + PX([[12, 14, 3, 2], [15, 16, 3, 2], [18, 18, 3, 2], [21, 20, 3, 3], [24, 22, 5, 5]], '#7aff4a') },
  { t: 'HOUSING', g: PX([[6, 14, 14, 5, '#4a7a9a'], [6, 24, 34, 5, '#c0382a']]) + PX([[4, 12, 1, 20]], '#5a3a1a') },
];
function sheetHtml(i, d) {
  const body = d ? `<g transform="translate(0 4)">${d.g}</g>${scribbleSvg(i + 3, 2, 40)}` : scribbleSvg(i + 7, 7, 2);
  return `<div class="rp-paper${d ? ' is-key' : ''}" data-i="${i}">${d ? `<b>${d.t}</b>` : ''}<svg viewBox="0 0 46 ${d ? 56 : 54}" shape-rendering="crispEdges" preserveAspectRatio="none">${body}</svg></div>`;
}
function reportsHtml() {
  // key reports mixed in with plain unreadable ones
  const order = [null, REPORT_PAPERS[0], null, null, REPORT_PAPERS[1], null, REPORT_PAPERS[2], null, REPORT_PAPERS[3], null, null, REPORT_PAPERS[4], null];
  return `<div class="evs-gift evs-reports" data-show="reports"><div class="rp-desk">${order.map((d, i) => sheetHtml(i, d)).join('')}</div></div>`;
}
// Run the piles. Stops by itself once the desk is gone.
function evsReports() {
  const desk = document.querySelector('#evs .rp-desk'); if (!desk) return;
  const sheets = [...desk.querySelectorAll('.rp-paper')];
  const piles = [sheets.slice(), []], rot = sheets.map((_, i) => ((i * 37) % 11) - 5);
  const spot = (p, k, i) => { // a sheet's place: pile p at height k, or the middle (p = 2)
    const W = desk.offsetWidth, H = desk.offsetHeight, w = sheets[0].offsetWidth, h = sheets[0].offsetHeight;
    if (p === 2) return `translate3d(${(W - w) / 2}px, ${H * .02}px, 0) rotate(-1deg) scale(1.3)`;
    const x = p === 0 ? W * .05 : W * .95 - w;
    return `translate3d(${x + (i % 3) * 2}px, ${H - h - 10 - k * 3}px, 0) rotate(${rot[i] + (p ? 3 : -3)}deg)`;
  };
  const lay = () => piles.forEach((pile, p) => pile.forEach((el, k) => { const i = sheets.indexOf(el); el.style.transform = spot(p, k, i); el.style.zIndex = k + 1; }));
  lay();
  if (reduced()) return;
  let from = 0;
  const step = () => {
    if (!desk.isConnected) return;
    if (!piles[from].length) from = 1 - from;
    const el = piles[from].pop(), i = sheets.indexOf(el), key = el.classList.contains('is-key');
    el.style.zIndex = 60; el.classList.add('is-up'); el.style.transform = spot(2, 0, i);
    setTimeout(() => {
      if (!desk.isConnected) return;
      const to = piles[1 - from]; to.push(el);
      el.classList.remove('is-up'); el.style.transform = spot(1 - from, to.length - 1, i);
      setTimeout(() => { el.style.zIndex = to.length; }, 650);
      setTimeout(step, 500);
    }, key ? 1900 : 900); // the readable ones get a longer look
  };
  setTimeout(step, 900);
}
function buildEvs() {
  const el = $('evs'), def = curScene(), a = state.actStart;
  const pics = Object.entries(def.pics).map(([m, p]) => `<img class="evs-face" data-mood="${m}" src="${art(p)}" alt="">`).join('');
  const table = [];
  if (def.beats.some(b => b.sketch)) table.push(`<div class="evs-sketch">${SKETCH_SVG}<span>the Green Beacon??</span></div>`);
  if (a.guards.length) table.push(`<div class="evs-gift" data-show="guards">
        <div class="evs-gift-head"><span>${a.guards.length} Ladian guards join you</span><span class="evs-gold">${icon('coin')}+${a.gold}</span></div>
        <div class="evs-guards">${a.guards.map(guardCardHtml).join('')}</div>${a.srGift && ITEMS[a.srGift] ? `<div class="evs-srgift" style="--rar:${RARITY['Super Rare'].color}"><span class="evs-disc-ico">${icon(ITEMS[a.srGift].icon)}</span><span><b>${ITEMS[a.srGift].name}</b> <small>Super Rare · Euler's gift</small><br><small>${ITEMS[a.srGift].desc}</small></span></div>` : ''}</div>`);
  if (a.heroes.length) table.push(`<div class="evs-gift" data-show="heroes">
        <div class="evs-gift-head"><span>Pick your new teammate</span></div>
        <div class="evs-heroes n${a.heroes.length}">${a.heroes.map(heroOfferHtml).join('')}</div></div>`);
  if ((a.items || []).length) table.push(`<div class="evs-gift" data-show="items">
        <div class="evs-gift-head"><span>${def.offers === 'typhoon' ? 'Before the Typhoon: pick one' : 'Euler\'s gifts: pick one'}</span></div>
        <div class="evs-items">${a.items.map(eulerItemHtml).join('')}</div></div>`);
  if (def.beats.some(b => b.show === 'reports')) table.push(reportsHtml());
  el.innerHTML = `<div class="evs-col">
    <div class="evs-pano"><div class="evs-pano-img" style="background-image:url(${art(PANOS[state.act] || '')})"></div><header class="hud evs-hud">${hudHtml()}</header></div>
    <div class="evs-scene" data-action="evsNext">
      <div class="evs-stage"><div class="evs-talk"><div class="evs-breath">${pics}</div></div><i class="evs-lamp"></i><i class="evs-vig"></i></div>
      <div class="evs-kick"><span>${def.kicker || 'Event'}</span><h2>${def.title}</h2></div>
      <div class="evs-box"><div class="evs-name">${def.who}</div><p class="evs-say"><span class="evs-text"></span><i class="evs-caret"></i></p><i class="evs-more">▼</i></div>
    </div>
    <div class="evs-table">${table.join('')}<button class="btn primary evs-yes" data-action="evsYes"></button></div>
    <button class="evs-team" data-action="team"><span class="evs-team-faces"></span><b>Team</b><small>Customize your team</small><em>▸</em></button>
  </div>
  <div class="evs-dark"></div>`;
  el._act = state.act;
  document.body.classList.add('evs-on');
  el.classList.add('is-open');
  evsSetMood(def.beats[0].mood);
  evsFit(); setTimeout(evsFit, 600); // again after the web fonts settle
  evsTeamFaces();
}
// The scene comes alive: she starts talking.
function evsStart() {
  const a = state.actStart; if (!a || a.started) return;
  a.started = true;
  $('evs').classList.add('is-live');
  setTimeout(() => evsBeat(0), 500);
}
// PC: the layout is drawn at its natural size, then zoomed so it fills the window (phones keep 1:1).
function evsFit() {
  const col = document.querySelector('#evs .evs-col'); if (!col) return;
  col.style.zoom = '';
  if (innerWidth < 600) return;
  const top = col.getBoundingClientRect().top;
  const h = Math.max(...[...col.children].map(c => c.getBoundingClientRect().bottom)) - top + 18, w = col.offsetWidth;
  const z = Math.max(1, Math.min(2.4, (innerHeight - 4) / h, (innerWidth - 24) / w));
  col.style.zoom = z.toFixed(3);
}
addEventListener('resize', () => { if (state.actStart) evsFit(); });
function evsTeamFaces() {
  const f = document.querySelector('#evs .evs-team-faces');
  if (f) f.innerHTML = livingHeroes().map(h => portraitHtml(h)).join('');
}
function evsSetMood(mood) {
  document.querySelectorAll('#evs .evs-face').forEach(img => img.classList.toggle('is-on', img.dataset.mood === mood));
}
// Type a line out, a few letters a frame. A [pause] in the text waits a moment. Calls done when it's all there.
function evsType(text, msPerChar, done, secret) {
  const t = document.querySelector('#evs .evs-text');
  if (!t) return;
  cancelAnimationFrame(EVS.typing); clearTimeout(EVS.auto);
  const PAUSE = 650, parts = text.split('[pause]'), plain = parts.join('');
  const pauseAt = []; let acc = 0; for (const p of parts.slice(0, -1)) { acc += p.length; pauseAt.push(acc); }
  const tail = secret ? `<span class="evs-secret" title="Locked. Something to uncover later.">${secret}</span>.` : '';
  EVS.line = plain; EVS.tail = tail; EVS.shown = 0;
  EVS.done = () => { $('evs').classList.remove('is-talking'); if (tail) t.insertAdjacentHTML('beforeend', tail); done && done(); };
  $('evs').classList.add('is-talking');
  const speed = INSTANT || reduced() ? 0 : msPerChar;
  let t0 = performance.now(), blip = 0;
  const at = ms => { let n = Math.floor(ms / speed); for (const p of pauseAt) if (n > p) n = Math.max(p, n - Math.floor(PAUSE / speed)); return n; };
  const step = now => {
    const n = speed ? Math.min(plain.length, at(now - t0)) : plain.length;
    if (n !== EVS.shown) { EVS.shown = n; t.textContent = plain.slice(0, n); if (n - blip >= 3) { blip = n; Sfx.typeBlip(); } }
    if (n < plain.length) EVS.typing = requestAnimationFrame(step); else { EVS.typing = 0; const d = EVS.done; EVS.done = null; d && d(); }
  };
  EVS.typing = requestAnimationFrame(step);
}
// One line. What happens after it: wait for the button, for a pick, for a placement, or move on by itself.
function evsBeat(i) {
  const a = state.actStart, def = curScene(), root = $('evs');
  if (!a || !def || a.leaving) return;
  const b = def.beats[i]; if (!b) return;
  a.beat = i; a.waiting = null;
  evsSetMood(b.mood);
  const nm = root.querySelector('.evs-name'); if (nm) nm.textContent = b.who || def.who;
  root.classList.toggle('is-dark', !!b.dark); root.classList.toggle('is-shout', !!b.shout);
  if (b.sketch && !root.classList.contains('has-sketch')) Sfx.paper();
  root.classList.toggle('has-sketch', !!b.sketch); // the drawing lies on the table for its line only
  root.classList.toggle('is-last', !!b.wait);
  evsButton(null);
  if (b.show) evsShow(b.show);
  evsType(b.text, 30, () => {
    if (b.wait === 'button') return evsButton(b.button || def.button, 'go');
    if (b.wait === 'pick') return (a.waiting = 'pick', evsButton(b.button, 'pick', !a.picked));
    if (b.wait === 'place') return (a.waiting = 'place', setTimeout(evsPlace, 700));
    if (b.wait === 'pickItem') return (a.waiting = 'pickItem', evsButton(b.button, 'pickItem', a.itemPick == null));
    if (b.wait === 'equip') return (a.waiting = 'equip', setTimeout(evsEquip, 900));
    EVS.auto = setTimeout(() => evsBeat(i + 1), b.hold || 1900);
  }, b.secret);
}
function evsButton(label, what, disabled) {
  const btn = document.querySelector('#evs .evs-yes'); if (!btn) return;
  const a = state.actStart; if (a) a.button = what || null;
  btn.classList.toggle('is-on', !!label);
  if (label) btn.textContent = label;
  btn.disabled = !!disabled;
}
// Tap the story: finish the line, or go to the next one (lines that wait for you don't skip).
function evsNext() {
  const a = state.actStart, def = curScene();
  if (!a || a.leaving) return;
  if (EVS.typing) { cancelAnimationFrame(EVS.typing); EVS.typing = 0; const t = document.querySelector('#evs .evs-text'); if (t) t.textContent = EVS.line; const d = EVS.done; EVS.done = null; d && d(); return; }
  const b = def.beats[a.beat];
  if (b && !b.wait && a.beat < def.beats.length - 1) { clearTimeout(EVS.auto); evsBeat(a.beat + 1); }
}
// Something lands on the table: the guards (and the gold), or the heroes to pick from.
function evsShow(what) {
  const root = $('evs'), a = state.actStart;
  if (!a || root.classList.contains('show-' + what)) return;
  root.classList.add('has-gift', 'show-' + what);
  if (what === 'guards') {
    actGift();
    Sfx.reveal(false);
    a.guards.forEach((k, i) => setTimeout(() => Sfx.pop(i + 2), 300 + i * 200));
    evsCountGold(state.gold - (a.gold || 0), state.gold);
    evsTeamFaces();
  } else if (what === 'reports') {
    root.classList.remove('show-items');
    evsReports();
  } else if (what === 'items') {
    Sfx.reveal(true);
    (a.items || []).forEach((k, i) => setTimeout(() => Sfx.pop(i + 2), 400 + i * 220));
  } else {
    Sfx.reveal(true);
    a.heroes.forEach((k, i) => setTimeout(() => Sfx.pop(i + 2), 300 + i * 180));
  }
  // short screens: bring the table into view
  setTimeout(() => { const c = document.querySelector('#evs .evs-table'), r = c && c.getBoundingClientRect(); if (r && r.bottom > innerHeight) c.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'end' }); }, 650);
}
function evsCountGold(from, to) {
  const t0 = performance.now();
  const tick = now => {
    const p = Math.min(1, (now - t0) / 700), v = Math.round(from + (to - from) * p);
    const chip = document.querySelector('#evs .hud-chip b'); if (chip) chip.textContent = v;
    if (p < 1) requestAnimationFrame(tick);
  };
  setTimeout(() => requestAnimationFrame(tick), 500);
}
// Picking a hero on the table: the chosen card lifts, the others dim.
function evsPick(k) {
  const a = state.actStart; if (!a || !a.heroes.includes(k) || a.placed || a.leaving) return;
  a.picked = k;
  document.querySelectorAll('#evs .evs-hero').forEach(c => c.classList.toggle('is-picked', c.dataset.id === k));
  $('evs').classList.add('has-pick');
  Sfx.select();
  if (a.button === 'pick') evsButton(curScene().beats[a.beat].button, 'pick', false);
}
function addHeroFromScene(k) {
  const h = makeMember(k, 1, 'front', [...HEROES[k].items]);
  welcome(h, 'evs');
  return h;
}
// The newcomer waits on the platform under the field: drag them onto a square, or into the trash.
function evsPlace() {
  const a = state.actStart; if (!a || a.waiting !== 'place') return;
  const h = !a.placed && a.picked ? addHeroFromScene(a.picked) : null;
  a.placed = true;
  saveRun(); evsTeamFaces();
  if (!h) return evsAfterPlace();
  Sfx.summon(); render();
}
function evsAfterPlace() {
  const a = state.actStart; if (!a || a.waiting !== 'place') return;
  a.waiting = null;
  document.querySelector('#evs .evs-table')?.classList.add('is-cleared');
  evsTeamFaces();
  setTimeout(() => evsBeat(a.beat + 1), 400);
}
// Euler's gifts (afterTown, user v109): 3 items on the table, common to rare, as round discs like N. Jacha's.
// One bag item of each lower rarity and one piece of gear, sorted common first.
function eulerItems() {
  const order = ['Common', 'Uncommon', 'Rare', 'Super Rare'];
  const out = [];
  for (const r of ['Common', 'Uncommon', 'Rare']) { // gear, common to rare (v110: items are mostly equipment)
    const keys = Object.keys(ITEMS).filter(k => ITEMS[k].rarity === r && !NO_DROP.has(k) && itemTier(ITEMS[k]) < 3 && !out.some(o => o.key === k));
    if (keys.length) out.push({ kind: 'gear', key: pick(keys) });
  }
  return out.sort((x, y) => order.indexOf(jcDef(x).rarity) - order.indexOf(jcDef(y).rarity));
}
function eulerItemHtml(it, i) {
  const d = jcDef(it);
  return `<button class="evs-disc" style="--i:${i};--rar:${RARITY[d.rarity].color}" data-action="evsItem" data-id="${i}">
    <span class="evs-disc-ico">${icon(d.icon)}</span>
    <b>${d.name}</b><span class="evs-disc-rar">${it.kind === 'ty' ? d.tag : d.rarity}${it.kind === 'gear' ? ' · Gear' : ''}</span><small>${d.desc}</small>
  </button>`;
}
function evsItem(i) {
  const a = state.actStart; if (!a || !a.items || a.itemGiven || a.leaving) return;
  a.itemPick = Number(i);
  document.querySelectorAll('#evs .evs-disc').forEach(c => c.classList.toggle('is-picked', Number(c.dataset.id) === a.itemPick));
  $('evs').classList.add('has-ipick');
  Sfx.select();
  if (a.button === 'pickItem') evsButton(curScene().beats[a.beat].button, 'pickItem', false);
}
function evsGiveItem() {
  const a = state.actStart; if (!a || a.itemGiven || a.itemPick == null) return;
  const it = a.items[a.itemPick]; a.itemGiven = true; a.gotGear = it.kind === 'gear';
  if (it.kind === 'ty') { state.tyChoice = it.key; return saveRun(); } // the Typhoon pick happens when you head out
  if (it.kind === 'gear') (state.stash = state.stash || []).push(it.key);
  else state.bag[it.key] = (state.bag[it.key] || 0) + 1;
  log(`Euler gives you ${jcDef(it).name}.`);
  saveRun();
}
// Then the Team screen opens so you can hand it to someone (gear in your hand already; a bag item shows in Items).
function evsEquip() {
  const a = state.actStart; if (!a || a.waiting !== 'equip') return;
  if (INSTANT) return evsAfterEquip();
  state.team = { tab: a.gotGear ? 'team' : 'items', after: 'evsEquip' };
  state.teamPick = null;
  state.teamSel = a.gotGear && (state.stash || []).length ? { id: 'stash', i: state.stash.length - 1 } : null;
  Sfx.select(); render();
}
function evsAfterEquip() {
  const a = state.actStart; if (!a || a.waiting !== 'equip') return;
  a.waiting = null;
  evsTeamFaces();
  setTimeout(() => evsBeat(a.beat + 1), 400);
}
// The button: confirm a pick, or leave the scene.
function evsYes() {
  const a = state.actStart, def = curScene(), root = $('evs');
  if (!a || a.leaving) return;
  if (a.button === 'pick') {
    if (!a.picked) return;
    Sfx.select(); evsButton(null);
    root.classList.add('is-chosen');
    return evsBeat(a.beat + 1);
  }
  if (a.button === 'pickItem') {
    if (a.itemPick == null) return;
    Sfx.select(); evsButton(null);
    evsGiveItem();
    root.classList.add('is-chosen');
    return evsBeat(a.beat + 1);
  }
  if (a.button !== 'go') return;
  a.leaving = true;
  clearTimeout(EVS.auto); cancelAnimationFrame(EVS.typing); EVS.typing = 0;
  Sfx.select();
  root.classList.add('is-leaving');
  const leave = def.leave;
  if (!leave) return setTimeout(evsBoom, 500);
  setTimeout(() => {
    evsSetMood(leave.mood);
    root.classList.add('is-whisper');
    setTimeout(() => evsType(leave.text, 95, () => setTimeout(evsBoom, 1300)), 700);
  }, 650);
}
// A white flash, then where the scene sends you: the act's first fight, or out exploring (a random next stop).
function evsBoom() {
  const def = curScene(), w = document.createElement('div');
  w.className = 'evs-white';
  document.body.appendChild(w);
  Sfx.panel(); Sfx.whoosh();
  w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-in', fill: 'forwards' }).finished.then(() => {
    closeEvs();
    sceneThen(def && def.then);
    w.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 900, easing: 'ease-out', fill: 'forwards' }).finished.then(() => w.remove());
  });
}
function closeEvs() {
  state.actStart = null;
  const el = $('evs');
  el.className = 'evs';
  el.innerHTML = ''; el._act = null;
  document.body.classList.remove('evs-on');
  saveRun();
}
// Coming back from a save mid-scene: rebuild it from its first line.
function evsUpdate() {
  const el = $('evs');
  if (!el) return;
  if (state.actStart && !el.innerHTML && state.screen === 'map' && !state.cine) {
    const a = state.actStart; Object.assign(a, { beat: 0, started: false, leaving: false, waiting: null });
    if (a.placed) a.heroes = [];
    buildEvs(); evsStart(); return;
  }
  if (!state.actStart && el.innerHTML) closeEvs();
}

// ---------- Team screen ----------
function openTeam() { state.team = { tab: 'team' }; state.teamSel = null; state.teamPick = null; Sfx.select(); render(); }
// Anyone who joins outside a fight lands on the platform and the Team screen opens: you put them down (or bin them) yourself.
function welcome(h, after) {
  (state.dock = state.dock || []).push(h);
  const was = state.team && state.team.after;
  state.team = { tab: 'team', place: true, after: was || after || null };
  state.teamSel = null; state.teamPick = h.id;
  log(`${h.name} joins the party.`);
  saveRun();
}
function closeTeam() {
  if ((state.dock || []).length) { Sfx.cancel && Sfx.cancel(); const el = document.querySelector('#teamScr .tb-dock'); if (el) { el.classList.remove('is-nudge'); void el.offsetWidth; el.classList.add('is-nudge'); } return; } // the platform must be empty first
  const after = state.team && state.team.after;
  state.team = null; state.teamSel = null; state.teamPick = null; render();
  if (after === 'evs') evsAfterPlace();
  if (after === 'evsEquip') evsAfterEquip();
  if (after === 'snoopo') snoopoFight();
  if (after === 'step') finishNode(); // a pawn joined between steps (route v2): on to the next one
  if (after === 'reward') render(); // back to the victory screen: Continue moves on
}
function teamTab(t) { if (state.team) { state.team.tab = t; render(); } }
function holderOf(sel) { return sel.id === 'stash' ? null : hero(sel.id); }
function selItem(sel) { if (!sel) return null; const list = sel.id === 'stash' ? (state.stash || []) : ((hero(sel.id) || {}).items || []); return list[sel.i]; }
function teamItem(ref) {
  const [id, i] = ref.split(':'), sel = state.teamSel;
  if (sel && sel.id === id && sel.i === Number(i)) { // tap it again: take it off
    const h = hero(id);
    if (h) { (state.stash = state.stash || []).push(h.items.splice(Number(i), 1)[0]); gearHp(h); Sfx.cancel(); }
    state.teamSel = null; saveRun(); return render();
  }
  state.teamSel = { id, i: Number(i) }; Sfx.select(); render();
}
function teamSlot(id) {
  const sel = state.teamSel, to = hero(id);
  if (!sel || !to || to.items.length >= ITEM_SLOTS) return;
  const key = selItem(sel); if (!key) return;
  const from = holderOf(sel);
  if (from) from.items.splice(sel.i, 1); else state.stash.splice(sel.i, 1);
  to.items.push(key);
  gearHp(from); gearHp(to);
  state.tmFx = `slot:${to.id}:${to.items.length - 1}`;
  state.teamSel = null; Sfx.pop(3); saveRun(); render();
}
// Drag an item (v110): from a hero's slot or the spare grid onto a hero (a free slot, or swap with their last item) or the grid.
function itemDrop(ref, cell) {
  const [id, i] = ref.split(':'), from = id === 'stash' ? null : hero(id);
  const list = from ? from.items : (state.stash = state.stash || []);
  const key = list[Number(i)]; state.teamSel = null; $('teamScr')._html = null;
  if (!key || !cell) return render();
  if (cell === 'stash') { if (from) { list.splice(Number(i), 1); state.stash.push(key); } }
  else if (cell.startsWith('slot:') || cell.startsWith('tm:')) {
    let to, at = null;
    if (cell.startsWith('tm:')) { const [r, p] = cell.slice(3).split(':'); to = memberAt(r, Number(p)); }
    else { const [hid, si] = cell.slice(5).split(':'); to = hero(hid); at = si != null ? Number(si) : null; }
    if (!to) return render();
    if (to === from && at != null) { // moving between your own two slots: swap them
      const j = Number(i); if (j !== at) { const o = to.items[at]; to.items[at] = key; if (o) to.items[j] = o; else to.items.splice(j, 1); to.items = to.items.filter(Boolean); }
      state.tmFx = `slot:${to.id}:${Math.max(0, to.items.indexOf(key))}`; Sfx.pop(3); saveRun(); return render();
    }
    if (to === from) return render();
    list.splice(Number(i), 1);
    if (at != null && at < to.items.length) { const out = to.items[at]; to.items[at] = key; (from ? from.items : state.stash).push(out); } // a full slot: swap
    else if (to.items.length >= ITEM_SLOTS) { const out = to.items.pop(); (from ? from.items : state.stash).push(out); to.items.push(key); }
    else to.items.push(key);
    gearHp(to); state.tmFx = `slot:${to.id}:${Math.max(0, to.items.indexOf(key))}`;
  } else return render();
  gearHp(from);
  Sfx.pop(3); saveRun(); render();
}
function stashItem(i) { state.teamSel = { id: 'stash', i: Number(i) }; state.team.tab = 'team'; Sfx.select(); render(); }
// v136 (user): gear that starts the fight shielded (Tower Shield) shows its grey shield hearts on the Team Setup screen,
// in front of the red ones, never on top of the empty HP.
function setupHearts(h) { const g = modFlags({ items: h.items || [] }); return hearts(h.hp, h.maxHp, { shield: g.shield || 0 }); }
function teamItemGem(key, ref, on) {
  const it = ITEMS[key];
  return `<button class="tm-item rar${on ? ' is-sel' : ''}" style="--rar:${RARITY[it.rarity].color}" data-action="teamItem" data-id="${ref}" data-drag="it:${ref}" title="${escA(it.name + ': ' + it.desc)}">${icon(it.icon)}</button>`;
}
function tsGem(key, ref, on, i) {
  const it = ITEMS[key];
  return `<button class="ts-gem${on ? ' is-sel' : ''}" style="--rar:${RARITY[it.rarity].color};--i:${i || 0}" data-action="teamItem" data-id="${ref}" data-drag="it:${ref}" title="${escA(it.name + ': ' + it.desc)}"><span class="ts-gem-ic">${icon(it.icon)}</span><b>${it.name}</b></button>`;
}
// Where they fell: act and route step (user, v131).
function graveWhere(h) {
  if (h.diedAct == null && h.diedFight == null) return '';
  const step = h.diedStep != null ? (typeof STORY_ROUTE !== 'undefined' && STORY_ROUTE[h.diedStep] ? `Step ${h.diedStep + 1} · ${STORY_ROUTE[h.diedStep]}` : `Step ${h.diedStep + 1}`) : `Fight ${h.diedFight}`;
  return `<span class="gv-where">Act ${h.diedAct || 1} · ${step}</span>`;
}
function teamHtml() {
  const t = state.team; if (!t) return '';
  const sel = state.teamSel, holding = selItem(sel);
  let body = '';
  if (t.tab === 'team') {
    // v138 (user: "use the stones better, the item space is minuscule, rework it from the ground up"): the board takes
    // the screen, every stone carries 2 big gear sockets, an info bar says what you hold, and the armory sits below.
    const hk = holding && ITEMS[holding];
    const info = hk ? `<div class="ts-info is-item" style="--rar:${RARITY[hk.rarity].color}"><span class="ts-info-ic">${icon(hk.icon)}</span><div><b>${hk.name}</b><small>${hk.rarity} · ${hk.desc}</small></div></div>`
      : `<div class="ts-info"><div><b>Gear up</b><small>Drag gear into a stone's sockets (slots work in order: 1, then 2, then 3), or tap gear then a socket. Drag a stone to move it.</small></div></div>`;
    const spare = (state.stash || []).map((k, i) => tsGem(k, `stash:${i}`, sel && sel.id === 'stash' && sel.i === i, i)).join('');
    const armory = `<div class="ts-armory" data-cell="stash"><div class="ts-lab">Armory <small>${(state.stash || []).length} spare</small></div>${spare ? `<div class="ts-gems">${spare}</div>` : '<p class="ts-empty">Nothing spare. Drag gear here to take it off.</p>'}</div>`;
    const newbie = (state.dock || [])[0];
    body = `${newbie ? `<div class="tm-place">${portraitHtml(newbie)}<div><b>${state.dock.length > 1 ? state.dock.length + ' newcomers wait' : (newbie.nick || newbie.name) + ' joins the team!'}</b><span>Drag them from the platform onto the field. No room, or no need? Drop them in the trash.</span></div></div>` : ''}${teamBoardHtml()}${info}${armory}`;
  } else if (t.tab === 'items') {
    const gear = (state.stash || []).map((k, i) => `<li class="bag-item rar" style="--rar:${RARITY[ITEMS[k].rarity].color}"><div class="bag-icon equip">${icon(ITEMS[k].icon)}</div><div class="bag-text"><b>${ITEMS[k].name}</b><br><span class="muted">${ITEMS[k].desc}</span></div><button class="btn small primary" data-action="stashItem" data-id="${i}">Give</button></li>`).join('');
    const bag = Object.entries(CONSUMABLES).filter(([id]) => state.bag[id]).map(([id, c]) => `<li class="bag-item rar" style="--rar:${RARITY[c.rarity].color}"><div class="bag-icon">${icon(c.icon)}</div><div class="bag-text"><b>${c.name}</b> <span class="muted">×${state.bag[id]}</span><br><span class="muted">${c.desc}</span></div></li>`).join('');
    body = `<div class="bag-label">Spare gear</div><ul class="bag">${gear || '<li class="muted">Nothing unequipped. Take an item off someone and it waits here.</li>'}</ul>
      <div class="bag-label">Bag</div><ul class="bag">${bag || '<li class="muted">Empty.</li>'}</ul>`;
  } else {
    // in the order they fell, as they were (user, v108): a die that was cut or stitched shows it
    const dead = (state.fallen || []).map((h, i) => `<div class="tm-grave"><i class="gv-n">#${i + 1}</i>${portraitHtml(h)}<b>${h.nick || h.name}</b><span>${h.pawn ? h.category : h.role}</span>${graveWhere(h)}${h.killedBy ? `<span class="gv-kill">${icon('skull')} ${h.killedBy.who}${h.killedBy.how ? ` · <i>${h.killedBy.how}</i>` : ''}</span>` : ''}${h.operated ? '<span class="gv-mod">✂ altered die</span>' : ''}</div>`).join('');
    body = dead ? `<div class="tm-graves">${dead}</div>` : '<p class="tm-hint">No one has fallen. Yet.</p>';
  }
  const tab = (id, name, n) => `<button class="tm-tab${t.tab === id ? ' is-on' : ''}" data-action="teamTab" data-id="${id}">${name}${n != null ? ` <small>${n}</small>` : ''}</button>`;
  return `<div class="tm-col">
    <div class="tm-head"><h2>Team Setup</h2><span class="hud-chip">${icon('coin')}<b>${state.gold}</b></span><button class="tm-x" data-action="closeTeam" aria-label="Close">✕</button></div>
    <div class="tm-tabs">${tab('team', 'Team', livingHeroes().length)}${tab('items', 'Items')}${tab('graves', 'Graveyard', (state.fallen || []).length)}</div>
    <div class="tm-body">${body}</div>
    <button class="btn primary tm-done${(state.dock || []).length ? ' is-off' : ''}" data-action="closeTeam">${(state.dock || []).length ? 'Place or trash the newcomer first' : 'Done'}</button>
  </div>`;
}
// The playing field: the same 3x3 grid as the fight (enemies are above the Frontline). Drag someone, or tap them then a square.
// Under it: the platform where newcomers wait, and the trash can.
function tmFind(id) { return state.heroes.find(h => h.id === id && h.hp > 0) || (state.dock || []).find(h => h.id === id) || null; }
function tmUnit(h, pick, where) {
  const dock = where === 'dock', sel = state.teamSel, holding = !!selItem(sel);
  const sock = i => { const k = h.items[i], it = k && ITEMS[k], on = sel && sel.id === h.id && sel.i === i;
    return `<i class="ts-sock${it ? ' is-full' : ''}${on ? ' is-sel' : ''}${!it && holding ? ' is-open' : ''}" data-cell="slot:${h.id}:${i}"${it ? ` data-action="teamItem" data-id="${h.id}:${i}" style="--rar:${RARITY[it.rarity].color}" title="${escA(it.name + ': ' + it.desc)}"` : holding ? ` data-action="teamSlot" data-id="${h.id}"` : ''}><small>${i + 1}</small>${it ? `<span class="ts-sock-ic" data-drag="it:${h.id}:${i}">${icon(it.icon)}</span>` : ''}</i>`; };
  const socks = dock ? '' : `<span class="ts-socks">${Array.from({ length: ITEM_SLOTS }, (_, i) => sock(i)).join('')}</span>`;
  return `<button class="tb-cell has-unit tb-stone ts-slab${pick === h ? ' is-pick' : ''}${pick && pick !== h ? ' is-target' : ''}${dock ? ' tb-new' : ''}" style="${typeof stoneOff === 'function' ? stoneOff(h.id) : ''};--nc:${(HEROES[h.hero] || {}).color || '#e8dcc0'}" data-action="${dock ? 'teamPos' : 'teamOpen'}" data-id="${dock ? where : h.id}" data-drag="tm:${h.id}"${dock ? '' : ` data-cell="tm:${where}"`}><b class="ts-name">${h.nick || h.name}</b><span class="ts-mid"><span class="ts-face">${portraitHtml(h)}</span>${socks}</span>${dock ? '' : `<span class="ts-hp">${setupHearts(h)}</span>`}</button>`;
}
function teamBoardHtml() {
  const pick = state.teamPick && tmFind(state.teamPick), c = rowCounts(), dock = state.dock || [];
  const rows = ROWS.map(r => `<div class="tb-row"><div class="tb-cells">${Array.from({ length: ROW_SIZE }, (_, p) => {
    const h = memberAt(r, p);
    if (h) return tmUnit(h, pick, `${r}:${p}`);
    return `<button class="tb-cell${pick ? ' is-target' : ''}" data-action="teamPos" data-id="${r}:${p}" data-cell="tm:${r}:${p}" ${pick ? '' : 'disabled'} aria-label="Empty square"></button>`;
  }).join('')}</div></div>`).join('');
  const warn = formationProblem();
  const hint = pick ? `Moving <b>${pick.nick || pick.name}</b>: tap a square (someone there swaps places), the platform, or the trash. Tap them again to cancel.` : 'Drag someone to move them, or tap them and then a square.';
  const dockHtml = `<div class="tb-dock${dock.length ? ' has-new' : ''}">
      <div class="tb-plat${pick && !dock.includes(pick) ? ' is-target' : ''}" data-cell="tm:dock" data-action="teamPos" data-id="dock"><span class="tb-plat-label">Platform</span>
        <div class="tb-plat-units">${dock.map(h => tmUnit(h, pick, 'dock')).join('') || '<span class="tb-plat-empty">Drop someone here to bench them</span>'}</div></div>
      <button class="trash-can tb-trash${pick ? ' is-armed' : ''}" data-cell="tm:trash" data-action="teamTrash" aria-label="Trash">${TRASH_SVG}<span>Send home</span></button>
    </div>`;
  return `<div class="tb ts-board"><div class="tb-foe">▲ Enemies this way ▲</div>${rows}${dockHtml}${warn || pick ? `<p class="tm-hint${warn ? ' tb-warn' : ''}">${warn ? warn + ' Fix it before the fight.' : hint}</p>` : ''}</div>`;
}
// Tap: pick someone up, or put the one you hold down here.
function teamPos(where) {
  const pick = state.teamPick && tmFind(state.teamPick);
  if (!pick) {
    const at = where === 'dock' ? null : memberAt(...where.split(':').map((v, i) => i ? Number(v) : v));
    if (at) { state.teamPick = at.id; Sfx.select(); }
    return render();
  }
  if (where === 'dock' && (state.dock || []).includes(pick)) { state.teamPick = null; return render(); }
  teamDrop(pick.id, where);
}
function teamTrash() { const pick = state.teamPick && tmFind(state.teamPick); if (pick) teamDrop(pick.id, 'trash'); }
// Move someone (from the field or the platform) to a square, the platform, or the trash.
function teamDrop(id, where) {
  const m = tmFind(id); state.teamPick = null;
  $('teamScr')._html = null; // redraw even if nothing changed (clears the drag look)
  if (!m) return render();
  const dock = state.dock = state.dock || [], onDock = dock.includes(m);
  const off = x => { state.heroes = state.heroes.filter(y => y !== x); };
  if (where === 'trash') {
    if (m.escort) { Sfx.cancel && Sfx.cancel(); state.warn = null; return render(); } // the job is to escort him
    if (state.heroes.filter(x => x.hp > 0 && x !== m).length + dock.filter(x => x !== m).length < 1) { Sfx.cancel && Sfx.cancel(); return render(); } // someone has to stay
    if (onDock) dock.splice(dock.indexOf(m), 1); else off(m);
    (state.sold = state.sold || []).push(m);
    log(`${m.name} ${m.undead ? 'is put back in the grave' : 'is sent home'}.`);
    Sfx.cancel && Sfx.cancel();
  } else if (where === 'dock') {
    if (onDock) return render();
    off(m); dock.push(m); Sfx.select();
  } else {
    const [row, p] = where.split(':'), pos = Number(p), at = memberAt(row, pos);
    if (at === m) return render();
    if (onDock) {
      dock.splice(dock.indexOf(m), 1);
      if (at) { off(at); dock.push(at); } // the one standing there steps onto the platform
      m.row = row; m.pos = pos; state.heroes.push(m);
      Sfx.pop(3);
    } else {
      if (at) { at.row = m.row; at.pos = m.pos; }
      m.row = row; m.pos = pos; Sfx.pop(2);
    }
    state.tmFx = `tm:${row}:${pos}`;
  }
  saveRun(); render();
}
function teamUpdate() {
  const el = $('teamScr'); if (!el) return;
  const html = teamHtml();
  if (html && el._html !== html) { el.innerHTML = html; el._html = html; }
  if (state.tmFx) { const fx = state.tmFx; state.tmFx = null; const c = el.querySelector(`[data-cell="${fx}"]`); if (c) { c.classList.remove('is-snap'); void c.offsetWidth; c.classList.add('is-snap'); } } // v138: what you just placed clicks in
  el.classList.toggle('is-open', !!state.team);
  document.body.classList.toggle('team-on', !!state.team);
}
