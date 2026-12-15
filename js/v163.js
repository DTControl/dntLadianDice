// LadianDice v163 (user, Dec 14): polish pass.
//  1. Leftovers: effects now stick to their stone even when the stone itself slides (board glide, drags, moves),
//     not just when the page scrolls; the old fixed-position effects (dice flying from the tray, claw marks, gas,
//     column sweeps, speech bubbles, pop-ups) follow the camera; the effect layer never stretches the page; and
//     anything left over is swept when the fight ends.
//  2. Ults: a 90s anime cut-in (slanted band, the hero's art, speed lines, the move's name slammed in) plays before
//     the Ult's throw, and its hit lands with a gold burst. Enemy Ults get a red version.
//  3. Hits are poppier: the stone squashes and flashes, the portrait flinches, the HP panel jolts, a comic word
//     says what kind of hit it was (SLASH!, SPLASH!, CRUSH!...), and each kind has its own sound.
//  4. Statuses live on the stone: its colour, rim and shape change (burning cracks, poison ooze, ice, cursed
//     cracks, thorns...). The old tags over the name became small gems hanging under the stone (number only).
//  5. Title screen: real 3D dice (rounded, lit, with the heroes' faces) float up through the void.

const FX163 = { cur: null, raf: 0, fixed: new Set(), lastImpact: 0, flared: new WeakMap(), cutRoll: null, cutEnd: 0, flyTo: null, inFly: false };

// ======================= 1. leftovers =======================
// The layer is as tall as the page while something plays, and 0 tall when empty (it used to keep its height,
// and measured itself, so the page could never get shorter again).
fxLayer = function () { // eslint-disable-line no-global-assign
  let d = FX162.layer;
  if (!d || !d.isConnected) {
    d = document.createElement('div'); d.id = 'fx162'; document.body.appendChild(d); FX162.layer = d; d._h = 0;
    new MutationObserver(() => { if (!d.childElementCount) { d.style.height = '0px'; d._h = 0; } }).observe(d, { childList: true });
  }
  if (!d._h) { d.style.height = '0px'; const H = Math.max(document.documentElement.scrollHeight, innerHeight); d.style.height = H + 'px'; d._h = H; }
  return d;
};
// Every effect node remembers which stone it was made for and where that stone was; each frame it is moved by
// however far the stone has moved since (the independent `translate` property, so it adds to the node's own animation).
const _pageRect163 = pageRect;
pageRect = function (el) { // eslint-disable-line no-global-assign
  const r = _pageRect163(el);
  const id = el && el.matches && el.matches('[data-unit], .monster[data-id]') ? (el.dataset.unit || el.dataset.id) : null;
  if (id) { FX163.cur = { id, x: r.left, y: r.top }; queueMicrotask(() => { FX163.cur = null; }); }
  return r;
};
const _fxNode163 = fxNode;
fxNode = function (cls, css, html) { // eslint-disable-line no-global-assign
  const n = _fxNode163(cls, css, html);
  if (FX163.cur && !FX163.inFly) { n._anc = FX163.cur; fxTrack(); }
  return n;
};
function fxTrack() { if (!FX163.raf) FX163.raf = requestAnimationFrame(fxFollow); }
function fxFollow() {
  FX163.raf = 0;
  const L = FX162.layer; if (!L || !L.childElementCount) return;
  const at = {}; let any = false;
  for (const n of L.children) {
    const a = n._anc; if (!a) continue; any = true;
    if (!(a.id in at)) { const s = slabOf(a.id); at[a.id] = s && s.isConnected && s.getClientRects().length ? _pageRect163(s) : null; }
    const p = at[a.id]; if (!p) continue;
    const dx = p.left - a.x, dy = p.top - a.y;
    n.style.translate = Math.abs(dx) + Math.abs(dy) > 0.5 ? `${dx}px ${dy}px` : '';
  }
  if (any) fxTrack();
}
// Old screen-fixed effects: shifted back by however far the camera has scrolled since they appeared.
const FIXED163 = /(^|\s)(fly-die|mark-fx|gas-burst|col-sweep|foe-say|v145-bubble|stc-pop|gl-pop|fly-fx)(\s|$)/;
new MutationObserver(ms => {
  for (const m of ms) for (const n of m.addedNodes) {
    if (n.nodeType === 1 && typeof n.className === 'string' && FIXED163.test(n.className)) { n._sx = scrollX; n._sy = scrollY; FX163.fixed.add(n); }
  }
}).observe(document.body, { childList: true });
addEventListener('scroll', () => {
  for (const n of FX163.fixed) {
    if (!n.isConnected) { FX163.fixed.delete(n); continue; }
    n.style.translate = `${n._sx - scrollX}px ${n._sy - scrollY}px`;
  }
}, { passive: true });
// Out of the fight (or into a new one), nothing from the last one survives.
function fxSweep163() {
  const L = FX162.layer; if (L) { L.replaceChildren(); L.style.height = '0px'; L._h = 0; }
  document.querySelectorAll('body > :is(.fly-die, .mark-fx, .gas-burst, .col-sweep, .foe-say, .v145-bubble, .fly-fx, .ci163)').forEach(n => n.remove());
  FX163.fixed.clear(); FX162.hint = {};
}

// ======================= 2. Ult cut-ins =======================
const unitById163 = id => (state.heroes || []).find(h => h.id === id) || (state.monsters || []).find(m => m.id === id) || null;
const ultRoll163 = u => { const r = u && (u.intent ? u.intent.roll : u.roll); return r && r.ult ? r : null; };
const turn163 = () => `${state.fight || 0}|${state.turn || 0}`;
function ultFlared(r) { return FX163.flared.get(r) === turn163(); }
// Returns how long the throw should wait so the cut-in reads first.
function cutIn163(u, roll) {
  if (ultFlared(roll)) return FX163.cutRoll === roll ? Math.max(0, FX163.cutEnd - performance.now()) : 0;
  FX163.flared.set(roll, turn163());
  if (!fxOn() || !u) return 0;
  const foe = !(state.heroes || []).includes(u);
  const sp = Math.sqrt(Tray.speed || 1), D = Math.round(1150 / sp);
  const def = !foe && HEROES[u.hero];
  let move = (() => { try { return sideName(roll); } catch (e) { return 'Ultimate'; } })();
  if (!foe && def && def.ultimate && /^(Damage|Heal|Shield)\b/.test(move)) move = def.ultimate; // a plain number reads flat: use the hero's Ult name
  const slab = slabOf(u.id), pimg = slab && slab.querySelector('.portrait img');
  const pic = !foe && u.card ? art(u.card) : pimg ? pimg.src : '';
  const col = foe ? '#c0141c' : (def && def.color) || '#d9a646';
  const o = document.createElement('div');
  o.className = 'ci163' + (foe ? ' is-foe' : '');
  o.style.setProperty('--cc', col);
  o.innerHTML = `<i class="ci-dim"></i><div class="ci-band"><i class="ci-lines"></i>${pic ? `<img class="ci-art${!foe && u.card ? ' is-card' : ''}" src="${pic}" alt="">` : ''}
    <div class="ci-txt"><small>${foe ? 'ENEMY ULTIMATE' : 'ULTIMATE'}</small><b>${escA(move)}</b><em>${escA(u.name || '')}</em></div></div><i class="ci-flash"></i>`;
  document.body.appendChild(o);
  const q = s => o.querySelector(s);
  const A = (el, f, x = {}) => el && el.animate(f, { duration: D, easing: 'linear', fill: 'both', ...x });
  A(q('.ci-dim'), [{ opacity: 0 }, { opacity: 1, offset: .14 }, { opacity: 1, offset: .8 }, { opacity: 0 }]);
  A(q('.ci-band'), [{ transform: 'skewY(-7deg) scaleY(0)' }, { transform: 'skewY(-7deg) scaleY(1.12)', offset: .12 }, { transform: 'skewY(-7deg) scaleY(1)', offset: .2 }, { transform: 'skewY(-7deg) scaleY(1)', offset: .82 }, { transform: 'skewY(-7deg) scaleY(0)' }]);
  A(q('.ci-art'), [{ transform: 'translateX(-70%)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1, offset: .22 }, { transform: 'translateX(5%)', opacity: 1, offset: .8 }, { transform: 'translateX(30%)', opacity: 0 }], { easing: 'linear' });
  A(q('.ci-txt'), [{ transform: 'translateX(70%) scale(1.5)', opacity: 0 }, { transform: 'translateX(0) scale(1)', opacity: 1, offset: .26 }, { transform: 'translateX(-4%) scale(1)', opacity: 1, offset: .8 }, { transform: 'translateX(-30%) scale(1)', opacity: 0 }], { easing: 'linear' });
  A(q('.ci-flash'), [{ opacity: 0 }, { opacity: 0, offset: .78 }, { opacity: .85, offset: .84 }, { opacity: 0 }]);
  setTimeout(() => o.remove(), D + 60);
  if (slab) { // the caster flares gold as the cut-in ends
    setTimeout(() => {
      if (!slab.isConnected) return;
      const r = pageRect(slab), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      fxPlay(fxNode('fx-ring is-ult', { left: cx + 'px', top: cy + 'px', borderColor: foe ? '#ff6a5a' : '#ffe27a', boxShadow: `0 0 24px ${foe ? '#c0141c' : '#ffb21a'}` }),
        [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(2.6)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)' });
      fxPlay(fxNode('fx-aura', { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', '--fxc': foe ? '#ff3b2a' : '#ffd34a' }), [{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 0 }], { duration: 700 });
    }, D * 0.72);
  }
  Sfx.ult && Sfx.ult(foe);
  FX163.cutRoll = roll; FX163.cutEnd = performance.now() + D * 0.78;
  return D * 0.78;
}
// The throw waits for the cut-in; its hit is marked as an Ult hit.
const _fly163 = fly;
fly = function (fromEl, toEl, img, o) { // eslint-disable-line no-global-assign
  if (INSTANT || reduced() || !fromEl || !toEl) return _fly163.apply(this, arguments);
  const u = unitById163(unitIdOf(fromEl)), r = ultRoll163(u);
  const wait = r ? cutIn163(u, r) : 0;
  const go = () => {
    FX163.inFly = true; FX163.flyTo = unitIdOf(toEl);
    let p; try { p = _fly163(fromEl, toEl, img, o); } finally { FX163.inFly = false; }
    const to = FX163.flyTo; if (r && to && FX162.hint[to]) FX162.hint[to].ult = true;
    return p;
  };
  return wait > 30 ? new Promise(res => setTimeout(res, wait)).then(go) : go();
};
// The launch sound follows how the thing travels (bow twang, heavy whoosh, spell shimmer, soft chime).
const _whoosh163 = Sfx.whoosh;
Sfx.whoosh = function () {
  if (!FX163.inFly || !Sfx.launch) return _whoosh163.apply(this, arguments);
  const h = FX162.hint[FX163.flyTo] || {};
  return Sfx.launch(['heal', 'shield', 'support'].includes(h.kind) ? 'soft' : h.del || 'melee');
};
// The game's own generic hit/claw sounds step aside when the new impact sound plays for the same hit.
for (const k of ['hit', 'claw']) {
  const o = Sfx[k];
  Sfx[k] = function () {
    if (!fxOn()) return o.apply(this, arguments);
    const t = performance.now();
    setTimeout(() => { if (Math.abs(FX163.lastImpact - t) > 250) o(); }, 90);
  };
}
const _crit163 = Sfx.crit;
Sfx.crit = function () { if (performance.now() - FX163.lastImpact < 80) return; return _crit163 && _crit163.apply(this, arguments); };

// ======================= 3. poppier hits =======================
const WORD163 = { slash: 'SLASH!', hit: 'WHAM!', claw: 'SKRTCH!', heavy: 'CRUSH!', ranged: 'THWK!', fire: 'FWOOSH!', water: 'SPLASH!', curse: 'HEX!', air: 'ZZAP!', holy: 'SMITE!', poison: 'GLUG!' };
const _fxImpact163 = fxImpact;
fxImpact = function (id, dmg, o = {}) { // eslint-disable-line no-global-assign
  const kind = o.kind || 'hit', hint = FX162.hint[id], ult = !!(hint && hint.ult && performance.now() - hint.t < 1600);
  const tick = kind === 'tick' || (['poison', 'bleed', 'doom'].includes(kind) && !hint);
  FX163.lastImpact = performance.now();
  _fxImpact163(id, dmg, o);
  const slab = slabOf(id); if (!slab) return;
  const big = !tick && (dmg >= 5 || dmg >= (o.maxHp || 10) / 3 || kind === 'heavy' || ult);
  // hit-stop: the stone squashes, flashes hot and springs back; the portrait flinches
  slab.animate([{ scale: '1' }, { scale: big ? '.86 1.1' : '.92 1.05', offset: .1 }, { scale: big ? '1.08 .94' : '1.04 .97', offset: .32 }, { scale: '.98 1.01', offset: .6 }, { scale: '1' }], { duration: big ? 420 : 320, easing: 'ease-out' });
  if (!tick) slab.animate([{ filter: 'brightness(2.4) saturate(.2)' }, { filter: 'brightness(1.5) saturate(1.6) hue-rotate(-12deg)', offset: .3 }, { filter: 'none' }], { duration: 260, easing: 'ease-out' });
  const pf = slab.querySelector('.portrait');
  if (pf && !tick) pf.animate([{ rotate: '0deg', translate: '0 0' }, { rotate: `${big ? -9 : -5}deg`, translate: '-3px 1px', offset: .15 }, { rotate: '3deg', translate: '1px 0', offset: .45 }, { rotate: '0deg', translate: '0 0' }], { duration: 380, easing: 'ease-out' });
  const hp = slab.querySelector('.hearts');
  if (hp) hp.animate([{ scale: '1', filter: 'none' }, { scale: '1.35', filter: 'brightness(1.8) drop-shadow(0 0 6px #ff2a1a)', offset: .2 }, { scale: '1', filter: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1.6,.4,1)' });
  if (!tick && WORD163[kind] && (dmg >= 2 || big)) fxWord163(slab, ult ? 'ULTIMATE!' : WORD163[kind], kind, big, ult);
  if (ult) fxUltHit163(slab);
  Sfx.impact && Sfx.impact(tick ? (kind === 'tick' ? 'bleed' : kind) : kind, dmg);
};
const _fxKO163 = fxKO;
fxKO = function (r, col) { FX163.lastImpact = performance.now(); _fxKO163(r, col); Sfx.ko && Sfx.ko(); }; // eslint-disable-line no-global-assign
// A comic sound word next to the hit, in the element's colours.
function fxWord163(slab, text, kind, big, ult) {
  const r = pageRect(slab), [c1, c2] = ult ? ['#fff3a8', '#ffb21a'] : FX_COLORS[kind] || FX_COLORS.hit;
  const left = Math.random() < 0.5, x = r.left + r.width * (left ? .2 : .8), y = r.top + r.height * .2, rot = (left ? -1 : 1) * rnd(8, 16);
  const n = fxNode('fx-word' + (big ? ' is-big' : '') + (ult ? ' is-ult' : ''), { left: x + 'px', top: y + 'px', color: c1, '--wc': c2 }, text);
  fxPlay(n, [
    { transform: `translate(-50%,-50%) rotate(${rot}deg) scale(2.2)`, opacity: 0 },
    { transform: `translate(-50%,-50%) rotate(${rot}deg) scale(.9)`, opacity: 1, offset: .14 },
    { transform: `translate(-50%,-50%) rotate(${rot}deg) scale(1.05)`, opacity: 1, offset: .24 },
    { transform: `translate(-50%,-62%) rotate(${rot}deg) scale(1)`, opacity: 1, offset: .72 },
    { transform: `translate(-50%,-80%) rotate(${rot}deg) scale(.95)`, opacity: 0 },
  ], { duration: big ? 900 : 760, easing: 'ease-out' });
}
// An Ult hit: gold starburst, a bright screen pop, a heavier jolt.
function fxUltHit163(slab) {
  const r = pageRect(slab), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const s = fxNode('fx-burst163', { left: cx + 'px', top: cy + 'px', width: r.width * 2.2 + 'px', height: r.width * 2.2 + 'px' });
  fxPlay(s, [{ transform: 'translate(-50%,-50%) scale(.2) rotate(0deg)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1) rotate(25deg)', opacity: .9, offset: .4 }, { transform: 'translate(-50%,-50%) scale(1.2) rotate(40deg)', opacity: 0 }], { duration: 640, easing: 'ease-out' });
  const f = document.createElement('div'); f.className = 'ci163-pop'; document.body.appendChild(f);
  f.animate([{ opacity: .55 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' }).finished.then(() => f.remove(), () => f.remove());
  boardShake(null, 1.8);
}
// A shield that eats the whole hit: a clang and a steel BLOCK! word.
const _fxNumber163 = fxNumber;
fxNumber = function (r, text, opt = {}) { // eslint-disable-line no-global-assign
  _fxNumber163(r, text, opt);
  if (/^⛨-/.test(text) && !opt.small && performance.now() - FX163.lastImpact > 60) {
    const slab = FX163.cur && slabOf(FX163.cur.id);
    if (slab) fxWord163(slab, 'BLOCK!', 'shieldw', false, false);
    Sfx.clang && Sfx.clang();
  }
};
FX_COLORS.shieldw = ['#eef4ff', '#6a8ac0'];

// ======================= 4. statuses on the stone =======================
// What each status looks like on the stone (a layer inside it) and on its gem.
const SX163 = {
  burn: { ic: '✹', fx: '<b></b><b></b><b></b><b></b>' }, poison: { ic: '☠', fx: '<b></b><b></b><b></b>' },
  weaken: { ic: '▼', fx: '' }, dampen: { ic: '≈', fx: '<b></b><b></b>' }, strength: { ic: '▲', fx: '<b>▲</b><b>▲</b>' },
  regen: { ic: '✚', fx: '<b>✚</b><b>✚</b><b>✚</b>' }, hide: { ic: '◌', fx: '' }, stun: { ic: '✦', fx: '' }, confuse: { ic: '?', fx: '<b>?</b><b>?</b>' },
  x2: { ic: '×', fx: '' }, aegis: { ic: '◎', fx: '' }, fireshield: { ic: 'F', fx: '' }, watershield: { ic: 'W', fx: '' }, shield: { ic: '⛨', fx: '' },
  mark: { ic: '◎', fx: '<b></b><b></b><b></b><b></b>' }, bleed: { ic: '♦', fx: '<b></b><b></b><b></b>' }, freeze: { ic: '❄', fx: '<b></b><b></b><b></b><b></b>' },
  doom: { ic: '⧗', fx: '' }, shock: { ic: 'ϟ', fx: '' }, fury: { ic: '!', fx: '' }, guard: { ic: '⛨', fx: '<b></b><b></b>' }, thorns: { ic: '✶', fx: '' },
};
slabCls = function (u, foe) { // eslint-disable-line no-global-assign
  if (fightLook() !== 'field' || state.screen !== 'battle') return '';
  const k = [...new Set(slabStatus(u, foe).map(x => x[0]))];
  return k.length ? k.map(x => 'st-' + x).join(' ') + ' sx163' : '';
};
const _slabChips163 = slabChips;
slabChips = function (u, foe) { // eslint-disable-line no-global-assign
  const base = _slabChips163(u, foe); if (!base) return '';
  const st = slabStatus(u, foe);
  const keep = base.replace(/<div class="st-chips">[\s\S]*$/, ''); // the old overlays (embers, aegis bubble, fire/water shield) stay
  const t0 = `--t0:${-Math.round(performance.now() % 600000)}ms`; // animations continue across re-renders instead of restarting
  const seen = new Set(), layers = [];
  for (const [k] of st) if (!seen.has(k) && SX163[k]) { seen.add(k); layers.push(`<i class="sx sx-${k}" style="${t0}">${k === 'doom' ? `<b>${u.doom}</b>` : SX163[k].fx}</i>`); }
  const gems = st.map(([k, t, tip]) => {
    const num = (String(t).match(/\d+/) || [''])[0];
    return `<i class="st-chip gem163 c-${k}" title="${escA(tip)}" data-st="${k}"><b>${(SX163[k] || {}).ic || '•'}</b>${num && k !== 'x2' ? `<em>${num}</em>` : k === 'x2' ? `<em>${num || 2}</em>` : ''}</i>`;
  }).join('');
  return keep + layers.join('') + `<div class="st-chips gems163">${gems}</div>`;
};

// ======================= 5. title screen: real dice =======================
const TitleDice = (() => {
  let R = null, scene, cam, canvas, dice = [], raf = 0, last = 0, W = 1, H = 1, geo = null;
  const hasGL = () => { try { const c = document.createElement('canvas'); return !!(window.THREE && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } };
  // A rounded cube: a finely cut box whose corners are pulled onto spheres, with smooth normals on the bevel.
  function roundedBox(rad = 0.15, seg = 14) {
    const g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg), p = g.attributes.position, nrm = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), inner = 0.5 - rad;
    const warp = x => Math.sign(x) * Math.pow(Math.abs(x) * 2, 0.55) / 2; // more cuts near the edges, where the bevel is
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); v.set(warp(v.x), warp(v.y), warp(v.z));
      c.set(Math.max(-inner, Math.min(inner, v.x)), Math.max(-inner, Math.min(inner, v.y)), Math.max(-inner, Math.min(inner, v.z)));
      n.subVectors(v, c);
      if (n.lengthSq() > 1e-8) { n.normalize(); v.copy(c).addScaledVector(n, rad); nrm.setXYZ(i, n.x, n.y, n.z); }
      p.setXYZ(i, v.x, v.y, v.z);
    }
    p.needsUpdate = true; nrm.needsUpdate = true;
    return g;
  }
  // A face: the die's body colour, the face art printed inside the flat part, a little worn shine.
  function faceMat(src, body) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = body; g.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
    const im = new Image();
    im.onload = () => {
      const m = 34, s = 256 - m * 2;
      g.save(); g.beginPath(); if (g.roundRect) g.roundRect(m, m, s, s, 20); else g.rect(m, m, s, s); g.clip();
      g.imageSmoothingEnabled = false; g.drawImage(im, m, m, s, s); g.restore();
      g.strokeStyle = '#00000066'; g.lineWidth = 4; g.beginPath(); if (g.roundRect) g.roundRect(m, m, s, s, 20); else g.rect(m, m, s, s); g.stroke();
      tex.needsUpdate = true;
    };
    im.src = src;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.08 });
  }
  const shade = (hex, k) => { const n = parseInt((hex || '#888').slice(1), 16); const f = x => Math.max(0, Math.min(255, Math.round(x * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  function pool() { return Object.keys(HEROES).filter(x => HEROES[x].category === 'Hero' && HEROES[x].levels[1] && HEROES[x].levels[1].die === 'd6'); }
  function makeDie(k) {
    const d = HEROES[k], sides = d.levels[1].sides.slice(0, 6), body = shade(d.color || '#7a6a50', 1.25);
    const mats = [0, 1, 2, 3, 4, 5].map(i => { const sd = sides[i]; let src = 'art/dice/blank.png'; try { src = faceArt(sd, d.dieStyle) || src; } catch (e) {} return faceMat(art(src), body); });
    return new THREE.Mesh(geo, mats);
  }
  function place(m, fresh) {
    const z = -rnd(0, 10), s = rnd(0.5, 0.78);
    const half = Math.tan(cam.fov * Math.PI / 360) * (cam.position.z - z), halfW = half * cam.aspect;
    m.position.set(rnd(-halfW * 0.92, halfW * 0.92), fresh ? rnd(-half, half) : -half - 1.2, z);
    m.scale.setScalar(s);
    m.userData = { v: rnd(0.35, 0.7), ax: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), w: rnd(0.4, 1.1), sw: rnd(0, 6), half, born: performance.now() };
    m.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
  }
  function build() {
    canvas = document.createElement('canvas'); canvas.className = 'td163';
    R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    R.outputEncoding = THREE.sRGBEncoding;
    scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x120a1c, 9, 22);
    cam = new THREE.PerspectiveCamera(38, 1, 0.1, 60); cam.position.set(0, 0, 11);
    scene.add(new THREE.HemisphereLight(0xfff2d8, 0x2a1840, 0.75));
    const key = new THREE.DirectionalLight(0xffffff, 1.05); key.position.set(-4, 6, 8); scene.add(key);
    const rim = new THREE.PointLight(0xffc860, 1.1, 30); rim.position.set(3, -5, 4); scene.add(rim);
    geo = roundedBox();
    const ks = shuffle(pool());
    for (let i = 0; i < 9; i++) { const m = makeDie(ks[i % ks.length]); dice.push(m); scene.add(m); }
  }
  function size() {
    const p = canvas.parentNode; if (!p) return;
    const w = p.clientWidth || innerWidth, h = p.clientHeight || innerHeight;
    if (w === W && h === H) return; W = w; H = h;
    R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  function frame(t) {
    raf = 0;
    if (!canvas || !canvas.isConnected || state.screen !== 'title') return;
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    size();
    for (const m of dice) {
      const u = m.userData;
      m.position.y += u.v * dt;
      m.position.x += Math.sin(t / 1000 * 0.6 + u.sw) * 0.12 * dt;
      m.rotateOnAxis(u.ax, u.w * dt);
      if (m.position.y > u.half + 1.4) place(m, false);
    }
    R.render(scene, cam);
    if (!document.hidden && !reduced()) raf = requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && canvas && canvas.isConnected && !raf) { last = 0; raf = requestAnimationFrame(frame); } });
  return {
    mount(box) {
      if (!box || !hasGL()) return;
      try {
        if (!R) { build(); W = H = 0; }
        if (canvas.parentNode !== box) box.appendChild(canvas);
        box.classList.add('has-gl');
        size();
        if (!dice[0].userData.half) dice.forEach(m => place(m, true));
        if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
      } catch (e) { console.warn('title dice', e); }
    },
  };
})();

// ======================= render hook =======================
const _render163 = render;
render = function () { // eslint-disable-line no-global-assign
  const was = FX163.screen;
  const out = _render163.apply(this, arguments);
  FX163.screen = state.screen;
  try {
    if (state.screen !== 'battle' && (was === 'battle' || (FX162.layer && FX162.layer.childElementCount))) fxSweep163();
    if (state.screen === 'battle' && !INSTANT && !reduced()) { // an Ult used without a throw (self buffs, summons...) still gets its cut-in
      const wasU = FX163.used || {}; FX163.used = {};
      for (const h of state.heroes || []) {
        FX163.used[h.id] = !!h.used;
        if (h.used && wasU[h.id] === false && !h.moved && h.roll && h.roll.ult && !ultFlared(h.roll)) cutIn163(h, h.roll);
      }
    } else FX163.used = null;
    if (state.screen === 'title') TitleDice.mount(document.querySelector('.ts-dice'));
  } catch (e) { console.warn('v163', e); }
  return out;
};
// A new fight starts clean.
const _startFight163 = typeof startFight === 'function' ? startFight : null;
if (_startFight163) startFight = function () { fxSweep163(); return _startFight163.apply(this, arguments); }; // eslint-disable-line no-global-assign
// The title is drawn once before this file loads: hand it its dice now.
const mountTitle163 = () => { if (state.screen === 'title') TitleDice.mount(document.querySelector('.ts-dice')); };
setTimeout(mountTitle163, 0); addEventListener('load', mountTitle163);
