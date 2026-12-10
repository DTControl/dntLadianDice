// v148 (user, Dec 10 playtest): fixes.
//  1. Mini cards / Team dice use the standard net (v147.js/v146.js) and stand like the board (v147.js).
//  2. After Done Rolling the page centres both 3x3 boards (v147.js fightScroll).
//  3. Victory: the screen never replays its entry (no on/off flicker), no scrollbars, and the fight board stays hidden
//     under black while the next screen fades in.
//  4. Arena K.O. stamps play once.
//  5. Aquitar landing: EMERGENCY! sits inside the picture and fades away; Lucia's line; square SGE faces around her face;
//     it happens in LadTown.
//  6. Rage twice in a row stacks: x2 then x4.
//  7. Fire puts out Water (Dampen), the way Water puts out Burn.
//  8. Attacks that hit everyone (Rika's Blood Thirster 3x3) show the yellow area box over the enemy board.
//  9. Cards show gear bonuses on the die numbers as soon as the item is equipped.

// ---------- 3. victory ----------
let vic148 = { was: null };
const _overlayHtml148 = overlayHtml;
overlayHtml = function () { // eslint-disable-line no-global-assign
  let s = _overlayHtml148.apply(this, arguments);
  const vic = state.phase === 'won' || state.phase === 'reward', ov = $('overlays');
  if (!vic || !s.includes('rv-ov') || !ov) { if (ov) ov._raw148 = null; return s; }
  // v150 fix: return OUR last piece (never the whole #overlays html: that also holds the hero card, which then could not close)
  if (ov._raw148 === s && ov._out148 && ov.querySelector('.rv-ov')) return ov._out148; // nothing changed: same string, so the screen is left alone
  const up = !!ov.querySelector('.rv-ov'); ov._raw148 = s;
  if (up) s = s.replace('class="overlay vic-ov rv-ov', 'class="overlay vic-ov rv-ov is-settled is-kept'); // already on screen: don't play it again
  ov._out148 = s;
  return s;
};
const _render148 = render;
render = function () { // eslint-disable-line no-global-assign
  const before = state.phase, wasVic = vic148.was === 'won' || vic148.was === 'reward';
  // 7. Fire dries Dampen: Water clears Burn when it lands, so both at once means the Fire came last
  for (const u of [...(state.heroes || []), ...(state.monsters || [])]) if (u && u.burn > 0 && u.dampen > 0) { u.dampen = 0; log(`${unitName(u)} dries off: the fire burns the water away.`); }
  const out = _render148.apply(this, arguments);
  const nowVic = state.phase === 'won' || state.phase === 'reward';
  if (wasVic && !nowVic && !state.testMode && !INSTANT && state.phase !== 'lost') { // leaving the victory screen: black until the next screen is up
    document.body.classList.add('ld-hold'); clearTimeout(vic148.t); vic148.t = setTimeout(() => document.body.classList.remove('ld-hold'), 1100);
  }
  vic148.was = state.phase; void before;
  return out;
};

// ---------- 4. arena K.O. once ----------
const koSeen148 = new Map();
const _arenaKoHtml148 = arenaKoHtml;
arenaKoHtml = function (r, foe) { // eslint-disable-line no-global-assign
  const key = (vsIn && vsIn.t0) + ':' + r.id; if (!koSeen148.has(key)) koSeen148.set(key, performance.now());
  const e = (performance.now() - koSeen148.get(key)) / 1000;
  const s = _arenaKoHtml148.apply(this, arguments);
  if (e > 1.2) return s.replace('vs-ko"', 'vs-ko is-done"');
  return s.replace('vs-ko"', `vs-ko" style="animation-delay:${(-e).toFixed(3)}s"`).replace('class="ko-stamp"', `class="ko-stamp" style="animation-delay:${(.3 - e).toFixed(3)}s"`);
};

// ---------- 5. Aquitar landing ----------
if (TYPHON.aquitar && TYPHON.aquitar[0]) TYPHON.aquitar[0][1] = 'Calling all SGE members. Gather all fighters and troops at the beach. We are being invaded. Protect the capital!';
if (TYPHON.place && TYPHON.place.aquitar) TYPHON.place.aquitar[0] = 'LadTown';
const _tyFx148 = tyFx;
tyFx = function (fx) { // eslint-disable-line no-global-assign
  const el = $('snoopo'); const col = el && (el.querySelector('.sn-col') || el);
  if (col && fx === 'emergency') {
    col.insertAdjacentHTML('beforeend', '<div class="ty-emergency v148"><b>EMERGENCY!</b></div>');
    Sfx.shock && Sfx.shock(); setTimeout(() => Sfx.shock && Sfx.shock(), 380);
    return;
  }
  if (col && fx === 'sgeFaces') {
    const faces = ['art/heroes/blizhard/face.jpg', 'art/heroes/coconia/face.jpg', 'art/heroes/paleturquoise/face.jpg', 'art/sge/blue_08.png'];
    col.insertAdjacentHTML('beforeend', `<div class="ty-sgefaces v148">${faces.map((f, i) => `<img src="${art(f)}" style="--i:${i}" alt="">`).join('')}</div>`);
    el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash'); Sfx.reveal && Sfx.reveal(true);
    return;
  }
  return _tyFx148.apply(this, arguments);
};

// ---------- 6. Rage stacks ----------
const _enrage148 = enrage;
enrage = function (h) { // eslint-disable-line no-global-assign
  const prev = h && (h.double === 'ready' || h.double === 'armed') ? (h.dblN || 2) : 1; // this Rage die is itself doubled: x2 x2 = x4
  const r = _enrage148.apply(this, arguments);
  if (h && h.double === 'armed' && prev > 1) {
    h.dblN = (h.dblN || 2) * prev;
    log(`${h.name}'s rage stacks: next turn his die works ${h.dblN} times (x${h.dblN}).`);
    render();
  }
  return r;
};

// ---------- 8. hit-everyone attacks: the area box ----------
const _drawAims148 = drawAims;
drawAims = function () { // eslint-disable-line no-global-assign
  _drawAims148.apply(this, arguments);
  const h = state.selected && hero(state.selected), r = h && h.roll;
  if (!r || h.used || arenaVs() || !['Damage', 'Colossus'].includes(r.action) || !(r.tags || []).includes('all')) return;
  const cells = [...document.querySelectorAll('#monsters .eb-cell')]; if (!cells.length) return;
  const box = $app.getBoundingClientRect(), rs = cells.map(c => c.getBoundingClientRect());
  const L = Math.min(...rs.map(x => x.left)) - box.left, T = Math.min(...rs.map(x => x.top)) - box.top, R = Math.max(...rs.map(x => x.right)) - box.left, B = Math.max(...rs.map(x => x.bottom)) - box.top;
  const z = $('aims') && $('aims').querySelector('.aim-zones');
  if (z) z.insertAdjacentHTML('beforeend', `<rect class="is-mine" x="${L + 2}" y="${T + 2}" width="${R - L - 4}" height="${B - T - 4}" rx="6" />`);
};

// ---------- 9. gear bonuses on the card's numbers ----------
let showGear148 = 0;
const _liveSides148 = liveSides;
liveSides = function (unit) { // eslint-disable-line no-global-assign
  let out = _liveSides148.apply(this, arguments);
  if (!unit || !unit.items || !unit.items.length || typeof modFlags !== 'function' || unit.foe) return out;
  const f = modFlags(unit);
  // v151 (user: "real time dice editing"): gear that changes what an attack IS shows on the face itself, everywhere
  // (rollHero already applies the same at roll time: Ranged adds the tag, Heavy makes it heavy)
  if (f.ranged || f.heavy) out = out.map(sd => {
    if (!sd || !['Damage', 'Colossus'].includes(sd.action)) return sd;
    const tg = sd.tags || [];
    return { ...sd, tags: f.ranged && !tg.includes('ranged') ? [...tg, 'ranged'] : tg, heavy: sd.heavy || f.heavy || undefined, gear: true };
  });
  if (!showGear148) return out;
  if (!f.atk && !f.bonus) return out;
  return out.map(sd => {
    if (!sd || sd.action === 'Blank' || !(sd.value > 0)) return sd;
    const add = (f.bonus || 0) + (['Damage', 'Colossus'].includes(sd.action) ? f.atk || 0 : 0);
    return add ? { ...sd, value: sd.value + add, gearPlus: add } : sd;
  });
};
const withGear = fn => function () { showGear148++; try { return fn.apply(this, arguments); } finally { showGear148--; } };
cardHtml = withGear(cardHtml); // eslint-disable-line no-global-assign
teamDiceHtml = withGear(teamDiceHtml); // eslint-disable-line no-global-assign
miniCardHtml = withGear(miniCardHtml); // eslint-disable-line no-global-assign
