// LadianDice v162 (user, Dec 14): "upgrade all animations of attacks, healing and shielding".
//
// One pass that covers every source at once. Instead of touching each attack/heal/shield path, the board is
// watched: after every render, each unit's HP and shield are compared with the last render, and the change plays
// its effect on that unit's slab. So hero dice, enemy dice, items, passives, burn/poison ticks and x2 repeats all
// get the same treatment, and new sides get it for free.
//   Attacks   the attacker lunges at the target, the thrown symbol leaves a glowing trail, and the hit lands with
//             a white flash, anime shock lines, sparks in the element's colour and a big bouncing damage number.
//             Big hits (5+, or a third of the target's max HP) shake the board; a KO adds a burst and "K.O.".
//   Shields   a shield plate snaps on with a light sweep and a steel number. Shield that soaks a hit shows as
//             a grey number; shield broken to 0 shatters into shards.
//   Heals     a green light pillar, rising plus signs and a green number.
//   Ticks     burn / poison / bleed / doom (no thrown symbol) play a small effect in their colour, no shake.
// Everything moves with transform/opacity on the Web Animations API (smooth, no stepped frames, per the style
// rule), all nodes are removed when they finish, and nothing plays in INSTANT mode or with reduced motion.

const FX162 = { prev: null, key: '', hint: {}, layer: null, live: 0 };
const fxOn = () => !INSTANT && !reduced() && state.screen === 'battle';
// v162b (user): the layer sits on the page, not the screen, so when the camera pans the effects stay on their stones.
function fxLayer() {
  let d = FX162.layer;
  if (!d || !d.isConnected) { d = document.createElement('div'); d.id = 'fx162'; document.body.appendChild(d); FX162.layer = d; }
  const H = Math.max(document.documentElement.scrollHeight, innerHeight);
  if (d._h !== H) { d.style.height = H + 'px'; d._h = H; }
  return d;
}
// A unit's box in page coordinates (what the layer uses).
function pageRect(el) { const r = el.getBoundingClientRect(); return { left: r.left + scrollX, top: r.top + scrollY, width: r.width, height: r.height }; }
const slabOf = id => document.querySelector(`.monster[data-id="${id}"]`) || document.querySelector(`[data-unit="${id}"]`);
const unitIdOf = el => { const s = el && el.closest && el.closest('[data-unit], .monster[data-id]'); return s ? (s.dataset.unit || s.dataset.id) : null; };
function fxNode(cls, css, html) {
  const n = document.createElement('div'); n.className = 'fx ' + cls;
  if (css) Object.assign(n.style, css); if (html != null) n.innerHTML = html;
  fxLayer().appendChild(n); return n;
}
const fxPlay = (n, frames, opts) => { const a = n.animate(frames, opts); a.finished.then(() => n.remove(), () => n.remove()); return a; };
const rnd = (a, b) => a + Math.random() * (b - a);

// What kind of thing hit the unit: from the symbol that flew at it (fly() records it), else from its statuses.
const FX_COLORS = {
  hit: ['#fff6c8', '#ffb43a'], fire: ['#ffe08a', '#ff5a14'], ranged: ['#f4fbff', '#9fd6ff'], water: ['#d8f2ff', '#2a8aff'],
  curse: ['#f2d6ff', '#a040ff'], poison: ['#e2ffb8', '#58c81e'], bleed: ['#ffc0c0', '#c4101c'], doom: ['#f0c8ff', '#7a20c0'],
  claw: ['#ffe0d8', '#ff3b2a'], heavy: ['#ffffff', '#ffcf3a'], slash: ['#ffffff', '#ffd98a'], air: ['#ffffff', '#f4f070'], holy: ['#fffbe0', '#ffd23a'],
};
function kindOfImg(src) {
  const is = p => { try { return src === art(p) || (src || '').endsWith(p); } catch (e) { return false; } };
  if (is('art/icons/heart.png')) return 'heal';
  if (is('art/icons/steel_shield.png')) return 'shield';
  if (is('art/icons/burn.png')) return 'fire';
  if (is('art/icons/bow.png')) return 'ranged';
  if (is('art/dice/foe/wave_3.png')) return 'water';
  if (is('art/dice/gideon/bow_2.png')) return 'curse';
  if (is('art/dice/foe/hammer_3.png')) return 'heavy';
  if (src === CLAW) return 'claw';
  if (/poison|vial/.test(src || '')) return 'poison';
  if (/empower|boost|rewrite|confuse|taunt|untargetable/.test(src || '')) return 'support';
  return 'hit';
}
const ATTACK_KINDS = new Set(['hit', 'slash', 'fire', 'ranged', 'water', 'curse', 'heavy', 'claw', 'air', 'holy', 'poison']);
// v162b (user): the hit looks like the attack: Rodrik's Water Sword splashes, fire burns, curses smoke...
function kindOfRoll(r) {
  if (!r) return null;
  const t = (typeof sideTags === 'function' ? sideTags(r) : r.tags) || [], el = elementOf(r);
  if (r.action === 'Poison' || el === 'Poison') return 'poison';
  if (el === 'Fire' || r.action === 'Fire') return 'fire';
  if (el === 'Water' || r.action === 'Wave') return 'water';
  if (el === 'Air') return 'air';
  if (el === 'Heavenly') return 'holy';
  if (el === 'Evil' || t.includes('curse')) return 'curse';
  if (r.heavy || r.action === 'Hammer' || r.action === 'Colossus') return 'heavy';
  if (t.includes('ranged') || r.action === 'Bow') return 'ranged';
  return 'slash';
}
// The attack paths ask ACTION_FX / FOE_FX for the picture just before they throw it: that's where the roll is known.
// v162c (user): each way of attacking also travels its own way. Delivery: melee | heavy | ranged | targeted | area.
function delOfRoll(r) {
  const t = (typeof sideTags === 'function' ? sideTags(r) : r.tags) || [];
  if (r.area || r.action === 'Poison' || r.action === 'Wave' || t.some(x => ['area', 'column', 'all', 'row'].includes(x))) return 'area';
  if (r.heavy || r.action === 'Hammer' || r.action === 'Colossus') return 'heavy';
  if (t.includes('targeted') || r.face === 'knife' || r.action === 'Backstab') return ['slash', 'heavy'].includes(kindOfRoll(r)) ? 'targeted' : 'orb'; // v162d: a spell (the orb)
  if (t.includes('ranged') || r.action === 'Bow' || r.action === 'Fire') return 'ranged';
  return 'melee';
}
const setNext = r => { FX162.next = { kind: kindOfRoll(r), del: delOfRoll(r), t: performance.now() }; };
for (const k of ['Damage', 'Poison', 'Colossus']) {
  const f = ACTION_FX[k]; if (!f) continue;
  ACTION_FX[k] = r => { setNext(r); return f(r); };
}
// Enemy throws read FOE_FX[action] just before flying (one read for all the heroes an area hits).
// v162d: every enemy action gets its delivery and element from its dice symbol (FOE_C_157: base + keyword).
const FOE_DEL = { sword: 'melee', hammer: 'heavy', axe: 'heavy', bow: 'ranged', crossbow: 'ranged', knife: 'targeted', orb: 'orb', fist: 'area' };
const FOE_EL = { fire: 'fire', water: 'water', curse: 'curse', poison: 'poison', wind: 'air', lifesteal: 'claw' };
function foeNext(k) {
  const c = typeof FOE_C_157 !== 'undefined' ? FOE_C_157[k] : null, [base, kw] = Array.isArray(c) ? c : [c, null];
  if (!base || !FOE_DEL[base]) return setNext({ action: k, tags: [] });
  const del = FOE_DEL[base], kind = FOE_EL[kw] || (del === 'heavy' ? 'heavy' : del === 'ranged' ? 'ranged' : del === 'orb' ? 'curse' : 'slash');
  FX162.next = { kind, del, t: performance.now() };
}
for (const k of new Set([...Object.keys(FOE_FX), ...Object.keys(typeof FOE_C_157 !== 'undefined' ? FOE_C_157 : {})])) {
  const v = FOE_FX[k]; // undefined for most: the game then throws its claw, but the flight and hit still follow the symbol
  Object.defineProperty(FOE_FX, k, { get() { foeNext(k); return v; }, enumerable: true, configurable: true });
}

// ---------- the throw: same path and timing as before, plus a lunge, a glow and an afterimage trail ----------
fly = function (fromEl, toEl, img, { size = 44, spin = 0, aim = false } = {}) { // eslint-disable-line no-global-assign
  if (INSTANT || reduced() || !fromEl || !toEl) return Promise.resolve();
  const k0 = kindOfImg(img), nx = FX162.next && performance.now() - FX162.next.t < 120 ? FX162.next : null;
  const use = nx && (ATTACK_KINDS.has(k0) || k0 === 'hit');
  const kind = use ? nx.kind : k0, del = use ? nx.del : 'melee', to = unitIdOf(toEl);
  if (to) FX162.hint[to] = { kind, del, t: performance.now() };
  const a0 = centre(fromEl), b0 = centre(toEl), a = { x: a0.x + scrollX, y: a0.y + scrollY }, b = { x: b0.x + scrollX, y: b0.y + scrollY };
  const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 45; // kit swords point up-right
  const rot0 = aim ? ang : 0, rot1 = aim ? ang : spin;
  const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 50;
  const dur = 420 / Math.sqrt(Tray.speed || 1);
  const col = ((FX_COLORS[kind] || [])[1] && FX_COLORS[kind] || (kind === 'heal' ? ['#d8ffd0', '#3ce070'] : kind === 'shield' ? ['#e8f2ff', '#8fb8ff'] : ['#fff3c0', '#ffd34a']))[1];
  // the attacker throws its weight into it (melee lunges in, ranged kicks back a touch)
  const src = fromEl.closest && fromEl.closest('[data-unit], .monster');
  if (src && ATTACK_KINDS.has(kind)) {
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
    if (del === 'heavy') // wind up: rear back, then throw everything in
      src.animate([{ translate: '0 0' }, { translate: `${-ux * 8}px ${-uy * 8 - 6}px`, offset: 0.3 }, { translate: `${ux * 20}px ${uy * 20}px`, offset: 0.6 }, { translate: '0 0' }], { duration: Math.max(380, dur), easing: 'ease-in-out' });
    else if (del === 'targeted') // a blink: the attacker flickers out for a moment
      src.animate([{ opacity: 1 }, { opacity: .25, offset: .2 }, { opacity: .25, offset: .7 }, { opacity: 1 }], { duration: dur });
    else {
      const push = del === 'ranged' || del === 'area' ? -6 : 12;
      src.animate([{ translate: '0 0' }, { translate: `${ux * push}px ${uy * push}px`, offset: 0.35 }, { translate: '0 0' }], { duration: Math.max(260, dur * 0.8), easing: 'cubic-bezier(.3,.0,.3,1)' });
    }
  }
  Sfx.whoosh();
  const T = (x, y, r, sc) => `translate(${x}px, ${y}px) rotate(${r}deg) scale(${sc})`;
  const soft = !ATTACK_KINDS.has(kind) && !use;
  const wob = (f, k) => Math.sin(f * Math.PI * 3) * 18 * (1 - f) * k;
  const frames = soft ? [ // v162d (user): heals, shields and support float over softly: no spin, a slow bob
    { transform: T(a.x, a.y, 0, .5), opacity: 0 }, { transform: T(a.x, a.y - 16, 0, 1), opacity: 1, offset: .18 },
    { transform: T(mx, my - 10, 0, 1.15), offset: .6 }, { transform: T(b.x, b.y, 0, 1), opacity: 1 },
  ] : del === 'orb' ? [0, .2, .4, .6, .8, 1].map(f => { // a spell: the orb swims along a wavy path, pulsing
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, w = wob(f, 1);
    return { transform: T(a.x + dx * f - dy / L * w, a.y + dy * f + dx / L * w - Math.sin(f * Math.PI) * 40, f * 200, f === 0 ? .4 : 1 + .25 * Math.sin(f * Math.PI * 4)), offset: f };
  }) : del === 'ranged' ? [ // a straight, flat shot that speeds up
    { transform: T(a.x, a.y, ang, .8), easing: 'cubic-bezier(.5,0,1,1)' }, { transform: T(b.x, b.y, ang, 1.05) },
  ] : del === 'heavy' ? [ // up high, a pause at the top, then it drops like a rock
    { transform: T(a.x, a.y, rot0, .7), easing: 'cubic-bezier(.2,.8,.4,1)' },
    { transform: T(b.x, b.y - 110, rot0 - 40, 1.7), offset: .62, easing: 'cubic-bezier(.7,0,1,1)' },
    { transform: T(b.x, b.y, rot0 + (spin || 20), 1.15) },
  ] : del === 'targeted' ? [ // vanishes, reappears right on the target
    { transform: T(a.x, a.y, ang, 1), opacity: 1 }, { transform: T(a.x, a.y, ang, .3), opacity: 0, offset: .3 },
    { transform: T(b.x - 30, b.y - 20, ang, 1.4), opacity: 0, offset: .55 }, { transform: T(b.x - 14, b.y - 8, ang, 1.3), opacity: 1, offset: .75 },
    { transform: T(b.x, b.y, ang, 1), opacity: 1 },
  ] : del === 'area' ? [ // a high lob that grows as it falls
    { transform: T(a.x, a.y, 0, .6) }, { transform: T(mx, Math.min(a.y, b.y) - 120, 180, 1.4), offset: .5 }, { transform: T(b.x, b.y, 360, 1.7) },
  ] : [ // light melee: a quick low dash
    { transform: T(a.x, a.y, rot0, .7) }, { transform: T(mx, Math.min(a.y, b.y) - 22, rot1, 1.2), offset: .45 }, { transform: T(b.x, b.y, rot1, 1) },
  ];
  if (use && del === 'orb') fxCharge(fromEl, col); // the caster draws a magic circle first
  if (soft) fxCharge(fromEl, col, true);
  if (use && del === 'ranged') { // the shot leaves a streak along its line
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const st = fxNode('fx-streak', { left: a.x + 'px', top: a.y + 'px', width: len + 'px', background: `linear-gradient(90deg, transparent, ${col})`, transform: `rotate(${ang - 45}deg)` });
    fxPlay(st, [{ clipPath: 'inset(0 100% 0 0)', opacity: .9 }, { clipPath: 'inset(0 0 0 0)', opacity: .9, offset: .85 }, { clipPath: 'inset(0 0 0 100%)', opacity: 0 }], { duration: dur * 1.25, easing: 'cubic-bezier(.5,0,1,1)' });
  }
  const mk = (cls, op) => {
    const el = document.createElement('img'); el.className = cls; el.src = img;
    Object.assign(el.style, { width: size + 'px', height: size + 'px', left: -size / 2 + 'px', top: -size / 2 + 'px', opacity: op, '--fxc': col });
    fxLayer().appendChild(el); return el;
  };
  // afterimages: the same flight a few frames late, fainter, so the throw leaves a streak
  [0.42, 0.26, 0.14].forEach((op, i) => {
    const g = mk('fly-fx fly-ghost', op);
    g.animate(frames, { duration: dur, delay: (i + 1) * 28, easing: del === 'ranged' || del === 'heavy' ? 'linear' : 'cubic-bezier(.4,0,.6,1)', fill: 'backwards' }).finished.then(() => g.remove(), () => g.remove());
  });
  if (del === 'orb' || soft) { // a soft glowing ball rides under the symbol
    const ball = document.createElement('div'); ball.className = 'fx fx-orbball' + (soft ? ' is-soft' : '');
    ball.style.setProperty('--fxc', col); fxLayer().appendChild(ball);
    ball.animate(frames, { duration: dur * (soft ? 1.25 : 1.1), easing: 'ease-in-out' }).finished.then(() => ball.remove(), () => ball.remove());
    for (let i = 0; i < 5; i++) { // sparkles shed along the way
      const sp = document.createElement('div'); sp.className = 'fx fx-mote'; sp.style.setProperty('--fxc', col); fxLayer().appendChild(sp);
      sp.animate(frames.map(f => ({ ...f, opacity: .9 })), { duration: dur * (soft ? 1.25 : 1.1), delay: 40 + i * 45, easing: 'ease-in-out', fill: 'backwards' }).finished.then(() => sp.remove(), () => sp.remove());
    }
  }
  const el = mk('fly-fx fly-main' + (del === 'orb' ? ' is-orb' : '') + (soft ? ' is-soft' : ''), 1);
  return el.animate(frames, { duration: soft ? dur * 1.25 : del === 'orb' ? dur * 1.1 : dur, easing: del === 'ranged' || del === 'heavy' ? 'linear' : soft ? 'ease-in-out' : 'cubic-bezier(.4,0,.6,1)' }).finished.then(() => el.remove(), () => el.remove());
};

// ---------- impact ----------
function fxImpact(id, dmg, { kind = 'hit', soaked = 0, ko = false, maxHp = 10 } = {}) {
  const slab = slabOf(id); if (!slab) return;
  const r = pageRect(slab), cx = r.left + r.width / 2, cy = r.top + r.height * 0.42;
  const tick = kind === 'tick' || ['poison', 'bleed', 'doom'].includes(kind) && !FX162.hint[id];
  const [c1, c2] = FX_COLORS[kind] || FX_COLORS.hit;
  const big = !tick && (dmg >= 5 || dmg >= maxHp / 3 || kind === 'heavy');
  // the slab itself recoils (translate, so it doesn't fight the slab's own transform)
  slab.animate([{ translate: '0 0' }, { translate: `${big ? 7 : 4}px ${big ? -3 : -1}px` }, { translate: `${big ? -6 : -3}px 1px` }, { translate: '2px 0' }, { translate: '0 0' }], { duration: big ? 380 : 280, easing: 'ease-out' });
  // white flash over the slab
  fxPlay(fxNode('fx-flash', { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', background: tick ? c2 : '#fff' }),
    [{ opacity: tick ? 0.45 : 0.9 }, { opacity: 0 }], { duration: tick ? 260 : 220, easing: 'ease-out' });
  if (!tick) {
    // impact ring
    const ring = fxNode('fx-ring', { left: cx + 'px', top: cy + 'px', borderColor: c1, boxShadow: `0 0 12px ${c2}, inset 0 0 10px ${c2}` });
    fxPlay(ring, [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: `translate(-50%,-50%) scale(${big ? 2.4 : 1.7})`, opacity: 0 }], { duration: 360, easing: 'cubic-bezier(.2,.7,.3,1)' });
    // anime shock lines
    const n = big ? 12 : 8;
    for (let i = 0; i < n; i++) {
      const ang = i / n * 360 + rnd(-10, 10), len = rnd(22, big ? 60 : 40);
      const ln = fxNode('fx-line', { left: cx + 'px', top: cy + 'px', width: len + 'px', background: `linear-gradient(90deg, transparent, ${c1})` });
      fxPlay(ln, [{ transform: `rotate(${ang}deg) translateX(10px) scaleX(.1)`, opacity: 1 }, { transform: `rotate(${ang}deg) translateX(${big ? 34 : 24}px) scaleX(1)`, opacity: 1, offset: 0.45 }, { transform: `rotate(${ang}deg) translateX(${big ? 52 : 36}px) scaleX(.3)`, opacity: 0 }], { duration: 340, easing: 'ease-out' });
    }
  }
  // sparks in the element's colour
  const sp = tick ? 5 : big ? 14 : 9;
  for (let i = 0; i < sp; i++) {
    const ang = rnd(0, Math.PI * 2), d = rnd(18, tick ? 30 : big ? 70 : 50), s = rnd(3, tick ? 5 : 7);
    const dot = fxNode('fx-spark', { left: cx + 'px', top: cy + 'px', width: s + 'px', height: s + 'px', background: Math.random() < 0.5 ? c1 : c2, boxShadow: `0 0 6px ${c2}` });
    const fall = kind === 'fire' ? -24 : kind === 'poison' ? -14 : 18;
    fxPlay(dot, [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(ang) * d}px), calc(-50% + ${Math.sin(ang) * d + fall}px)) rotate(${rnd(90, 270)}deg) scale(.4)`, opacity: 0 }], { duration: rnd(380, 620), easing: 'cubic-bezier(.15,.7,.3,1)' });
  }
  if (!tick || kind === 'fire' || kind === 'poison') fxElement(kind, r, cx, cy, big, tick);
  // the number
  fxNumber(r, `-${dmg}`, { color: tick ? c2 : '#ff3b2a', glow: c2, big, small: tick });
  if (soaked > 0) fxNumber(r, `⛨-${soaked}`, { color: '#c8d4e6', glow: '#6a7a90', small: true, dx: -26, dy: 14 });
  if (big) { Sfx.crit && !ko && Sfx.crit(); }
  if (!tick && dmg > 5) boardShake(slab, Math.min(1.8, 0.8 + (dmg - 6) * 0.15)); // v165 (user): only hits over 5 shake the screen, harder the bigger
  if (!tick && kind === 'heavy' && typeof fxCrack === 'function') fxCrack(slab, dmg); // v165 (user): heavy blows crack the stone
  if (ko) fxKO(r, c2);
}
function fxNumber(r, text, { color, glow, big = false, small = false, dx = 0, dy = 0 } = {}) {
  const x = r.left + r.width / 2 + dx + rnd(-6, 6), y = r.top + r.height * 0.32 + dy;
  const n = fxNode('fx-num' + (big ? ' is-big' : '') + (small ? ' is-small' : ''), { left: x + 'px', top: y + 'px', color, textShadow: `0 0 8px ${glow}, 2px 2px 0 #000, -2px 2px 0 #000, 2px -2px 0 #000, -2px -2px 0 #000` }, text);
  fxPlay(n, [
    { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
    { transform: `translate(-50%,-50%) scale(${big ? 1.7 : small ? 1 : 1.35})`, opacity: 1, offset: 0.16 },
    { transform: 'translate(-50%,-60%) scale(1)', opacity: 1, offset: 0.32 },
    { transform: 'translate(-50%,-130%) scale(1)', opacity: 1, offset: 0.75 },
    { transform: 'translate(-50%,-170%) scale(.9)', opacity: 0 },
  ], { duration: big ? 1150 : 950, easing: 'ease-out' });
}
function fxKO(r, col) {
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  fxPlay(fxNode('fx-ring is-ko', { left: cx + 'px', top: cy + 'px', borderColor: '#fff', boxShadow: `0 0 22px ${col}` }),
    [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(3.2)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.2,.7,.3,1)' });
  const t = fxNode('fx-ko', { left: cx + 'px', top: cy + 'px' }, 'K.O.');
  fxPlay(t, [{ transform: 'translate(-50%,-50%) scale(2.6) rotate(-8deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-8deg)', opacity: 1, offset: 0.18 },
    { transform: 'translate(-50%,-50%) scale(1.05) rotate(-8deg)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%,-70%) scale(1) rotate(-8deg)', opacity: 0 }], { duration: 1000, easing: 'ease-out' });
  boardShake(null, 1.4); Sfx.crit && Sfx.crit();
}
// The whole field jolts on a big hit (eased, a few pixels, under 0.3 s).
function boardShake(_, k = 1) {
  const f = document.querySelector('.field') || document.body;
  const a = 5 * k;
  f.animate([{ translate: '0 0' }, { translate: `${a}px ${-a / 2}px` }, { translate: `${-a}px ${a / 3}px` }, { translate: `${a / 2}px 0` }, { translate: '0 0' }], { duration: 280, easing: 'ease-out' });
}

// ---------- area blast: a shockwave over every stone the area covers ----------
function fxAreaBlast(slabs, kind) {
  if (!slabs.length) return;
  const rs = slabs.map(pageRect), L = Math.min(...rs.map(r => r.left)), T = Math.min(...rs.map(r => r.top));
  const R = Math.max(...rs.map(r => r.left + r.width)), B = Math.max(...rs.map(r => r.top + r.height));
  const [c1, c2] = FX_COLORS[kind] || FX_COLORS.heavy, cx = (L + R) / 2, cy = (T + B) / 2;
  fxPlay(fxNode('fx-zone', { left: L - 6 + 'px', top: T - 6 + 'px', width: R - L + 12 + 'px', height: B - T + 12 + 'px', borderColor: c1, boxShadow: `0 0 18px ${c2}, inset 0 0 26px ${c2}`, background: `radial-gradient(ellipse at center, ${c1}66, ${c2}22 70%)` }),
    [{ transform: 'scale(.85)', opacity: 0 }, { transform: 'scale(1.03)', opacity: 1, offset: .2 }, { transform: 'scale(1.1)', opacity: 0 }], { duration: 600, easing: 'ease-out' });
  const size = Math.max(R - L, B - T);
  fxPlay(fxNode('fx-ring is-area', { left: cx + 'px', top: cy + 'px', width: size + 'px', height: size + 'px', borderColor: c1, boxShadow: `0 0 20px ${c2}` }),
    [{ transform: 'translate(-50%,-50%) scale(.1)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.3)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)' });
  for (let i = 0; i < 16; i++) {
    const ang = i / 16 * Math.PI * 2, d = size * rnd(.45, .7);
    const dot = fxNode('fx-spark', { left: cx + 'px', top: cy + 'px', width: '6px', height: '6px', background: c1, boxShadow: `0 0 8px ${c2}` });
    fxPlay(dot, [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(ang) * d}px), calc(-50% + ${Math.sin(ang) * d}px)) scale(.4)`, opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.15,.7,.3,1)' });
  }
  if (slabs.length > 1) boardShake(null, 1.2);
}

// ---------- what the element adds on top ----------
function fxElement(kind, r, cx, cy, big, tick) {
  const n = tick ? 3 : big ? 1.5 : 1;
  if (kind === 'water') { // a splash: droplets thrown up that fall back, and a flat ripple
    fxPlay(fxNode('fx-ripple', { left: cx + 'px', top: r.top + r.height * 0.8 + 'px' }), [{ transform: 'translate(-50%,-50%) scale(.2, .07)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.6, .45)', opacity: 0 }], { duration: 600, easing: 'ease-out' });
    fxPlay(fxNode('fx-flash', { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', background: '#3aa0ff' }), [{ opacity: .55 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
    for (let i = 0; i < 12 * n; i++) {
      const dx = rnd(-55, 55), up = rnd(30, 70), s = rnd(4, 8);
      const d = fxNode('fx-drop', { left: cx + 'px', top: cy + 'px', width: s + 'px', height: s * 1.3 + 'px' });
      fxPlay(d, [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx * .6}px), calc(-50% - ${up}px))`, opacity: 1, offset: .4 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${rnd(10, 40)}px)) scale(.6)`, opacity: 0 }], { duration: rnd(550, 800), easing: 'cubic-bezier(.2,.6,.5,1)' });
    }
  } else if (kind === 'fire') { // flames lick up the stone, embers drift off
    for (let i = 0; i < (tick ? 3 : 7 * n); i++) {
      const x = r.left + rnd(.15, .85) * r.width, w = rnd(12, 22);
      const f = fxNode('fx-flame', { left: x + 'px', top: r.top + r.height * rnd(.55, .85) + 'px', width: w + 'px', height: w * 1.6 + 'px' });
      fxPlay(f, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-70%) scale(1)', opacity: 1, offset: .3 }, { transform: `translate(-50%, -${rnd(150, 230)}%) scale(.4, .8)`, opacity: 0 }], { duration: rnd(500, 750), delay: i * 30, easing: 'ease-out', fill: 'backwards' });
    }
    for (let i = 0; i < (tick ? 3 : 8 * n); i++) {
      const e = fxNode('fx-ember', { left: r.left + rnd(.2, .8) * r.width + 'px', top: r.top + r.height * .6 + 'px' });
      fxPlay(e, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${rnd(-25, 25)}px, -${rnd(50, 90)}px)`, opacity: 0 }], { duration: rnd(700, 1100), delay: rnd(0, 200), easing: 'ease-out', fill: 'backwards' });
    }
  } else if (kind === 'curse') { // dark smoke rolls out of it
    for (let i = 0; i < 6 * n; i++) {
      const p = fxNode('fx-smoke', { left: cx + rnd(-20, 20) + 'px', top: cy + rnd(-10, 15) + 'px' });
      fxPlay(p, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: .9 }, { transform: `translate(calc(-50% + ${rnd(-40, 40)}px), calc(-50% - ${rnd(10, 45)}px)) scale(${rnd(1.4, 2.2)})`, opacity: 0 }], { duration: rnd(700, 1000), delay: i * 40, easing: 'ease-out', fill: 'backwards' });
    }
  } else if (kind === 'poison') { // green bubbles
    for (let i = 0; i < (tick ? 4 : 8 * n); i++) {
      const s = rnd(6, 12), b = fxNode('fx-bubble', { left: r.left + rnd(.2, .8) * r.width + 'px', top: r.top + r.height * rnd(.5, .9) + 'px', width: s + 'px', height: s + 'px' });
      fxPlay(b, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-80%) scale(1)', opacity: 1, offset: .3 }, { transform: `translate(calc(-50% + ${rnd(-10, 10)}px), -${rnd(300, 500)}%) scale(1.2)`, opacity: 0 }], { duration: rnd(700, 1000), delay: i * 50, easing: 'ease-out', fill: 'backwards' });
    }
  } else if (kind === 'air') { // a lightning crack across the stone
    const z = fxNode('fx-bolt', { left: cx + 'px', top: r.top - 10 + 'px', height: r.height + 20 + 'px' });
    fxPlay(z, [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: .3, offset: .3 }, { opacity: 1, offset: .45 }, { opacity: 0 }], { duration: 420 });
  } else if (kind === 'holy') { // a gold cross of light
    fxPlay(fxNode('fx-cross', { left: cx + 'px', top: cy + 'px' }), [{ transform: 'translate(-50%,-50%) scale(.2) rotate(0deg)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.4) rotate(45deg)', opacity: 0 }], { duration: 600, easing: 'ease-out' });
  } else if (kind === 'slash' || kind === 'claw' || kind === 'hit') { // a blade streak across the stone
    const ang = kind === 'claw' ? 70 : rnd(-35, -20);
    for (let i = 0; i < (kind === 'claw' ? 3 : 1); i++) {
      const sl = fxNode('fx-slash', { left: cx + (i - 1) * 14 + 'px', top: cy + 'px', width: r.width * 1.1 + 'px' });
      fxPlay(sl, [{ transform: `translate(-50%,-50%) rotate(${ang}deg) scaleX(0)`, opacity: 1 }, { transform: `translate(-50%,-50%) rotate(${ang}deg) scaleX(1)`, opacity: 1, offset: .35 }, { transform: `translate(-50%,-50%) rotate(${ang}deg) scaleX(1) scaleY(.2)`, opacity: 0 }], { duration: 380, delay: i * 50, easing: 'ease-out', fill: 'backwards' });
    }
  } else if (kind === 'heavy') { // a ground slam
    fxPlay(fxNode('fx-ripple is-slam', { left: cx + 'px', top: r.top + r.height * .9 + 'px' }), [{ transform: 'translate(-50%,-50%) scale(.2, .1)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(2.2, .55)', opacity: 0 }], { duration: 520, easing: 'ease-out' });
  } else if (kind === 'ranged') { // the shot punches through
    const sl = fxNode('fx-slash is-pierce', { left: cx + 'px', top: cy + 'px', width: r.width * .9 + 'px' });
    fxPlay(sl, [{ transform: 'translate(-50%,-50%) scaleX(0)', opacity: 1 }, { transform: 'translate(-50%,-50%) scaleX(1)', opacity: 1, offset: .3 }, { transform: 'translate(-50%,-50%) scaleX(1.2) scaleY(.2)', opacity: 0 }], { duration: 320, easing: 'ease-out' });
  }
}

// ---------- heal ----------
function fxHeal(id, n) {
  const slab = slabOf(id); if (!slab) return;
  const r = pageRect(slab), cx = r.left + r.width / 2;
  fxPlay(fxNode('fx-pillar', { left: r.left + r.width * 0.15 + 'px', top: r.top - 20 + 'px', width: r.width * 0.7 + 'px', height: r.height + 20 + 'px' }),
    [{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'scaleY(1)', opacity: .85, offset: 0.25 }, { transform: 'scaleY(1)', opacity: 0 }], { duration: 750, easing: 'ease-out' });
  fxPlay(fxNode('fx-flash', { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', background: '#7dff9a' }), [{ opacity: 0.5 }, { opacity: 0 }], { duration: 500, easing: 'ease-out' });
  for (let i = 0; i < 9; i++) {
    const x = r.left + rnd(0.15, 0.85) * r.width, y = r.top + rnd(0.45, 0.95) * r.height, s = rnd(9, 15);
    const p = fxNode('fx-plus', { left: x + 'px', top: y + 'px', fontSize: s + 'px' }, '+');
    fxPlay(p, [{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-90%) scale(1)', opacity: 1, offset: 0.3 }, { transform: `translate(-50%, ${-rnd(160, 260)}%) scale(.8)`, opacity: 0 }],
      { duration: rnd(700, 1000), delay: i * 45, easing: 'ease-out', fill: 'backwards' });
  }
  fxNumber(r, `+${n}`, { color: '#6dff7a', glow: '#1f9a3a' });
  Sfx.heal && Sfx.heal();
}

// ---------- shield ----------
function fxShield(id, n) {
  const slab = slabOf(id); if (!slab) return;
  const r = pageRect(slab);
  const plate = fxNode('fx-shield', { left: r.left - 3 + 'px', top: r.top - 3 + 'px', width: r.width + 6 + 'px', height: r.height + 6 + 'px' }, '<i></i>');
  fxPlay(plate, [{ transform: 'scale(1.25)', opacity: 0 }, { transform: 'scale(.97)', opacity: 1, offset: 0.25 }, { transform: 'scale(1)', opacity: 1, offset: 0.55 }, { transform: 'scale(1)', opacity: 0 }], { duration: 900, easing: 'ease-out' });
  plate.firstChild.animate([{ transform: 'translateX(-120%) skewX(-20deg)' }, { transform: 'translateX(220%) skewX(-20deg)' }], { duration: 560, delay: 160, easing: 'ease-in-out', fill: 'backwards' });
  for (let i = 0; i < 6; i++) {
    const x = r.left + rnd(0.1, 0.9) * r.width, y = r.top + rnd(0.1, 0.9) * r.height;
    fxPlay(fxNode('fx-glint', { left: x + 'px', top: y + 'px' }), [{ transform: 'translate(-50%,-50%) scale(0) rotate(0deg)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1) rotate(45deg)', opacity: 1, offset: 0.4 }, { transform: 'translate(-50%,-50%) scale(0) rotate(90deg)', opacity: 0 }],
      { duration: 520, delay: 120 + i * 60, easing: 'ease-out', fill: 'backwards' });
  }
  fxNumber(r, `⛨+${n}`, { color: '#cfe0ff', glow: '#4a78d0', dy: -4 });
  Sfx.shield && Sfx.shield();
}
function fxShatter(id) {
  const slab = slabOf(id); if (!slab) return;
  const r = pageRect(slab), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < 10; i++) {
    const ang = rnd(0, Math.PI * 2), d = rnd(30, 70);
    const s = fxNode('fx-shard', { left: cx + rnd(-r.width / 3, r.width / 3) + 'px', top: cy + rnd(-r.height / 3, r.height / 3) + 'px' });
    fxPlay(s, [{ transform: 'translate(-50%,-50%) rotate(0deg)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(ang) * d}px), calc(-50% + ${Math.sin(ang) * d + 30}px)) rotate(${rnd(-300, 300)}deg) scale(.5)`, opacity: 0 }], { duration: rnd(450, 700), easing: 'cubic-bezier(.2,.6,.4,1)' });
  }
  Sfx.shatter && Sfx.shatter();
}

// ---------- the watcher ----------
function fxSnap() {
  const out = {};
  for (const u of [...(state.heroes || []), ...(state.monsters || [])]) if (u && u.id != null) out[u.id] = { hp: u.hp, sh: u.shield || 0, max: u.maxHp || 10, dead: !!u.dead || u.hp <= 0, st: fxStatusSnap(u) };
  return out;
}
function fxStatusKind(u) {
  if (u.burn > 0) return 'fire'; if ((u.tox || 0) > 0) return 'poison'; if (u.bleed > 0) return 'bleed'; if (u.doom === 0 || u.doom > 0) return 'doom';
  return 'tick';
}
function fxWatch() {
  const key = `${state.screen}|${state.fight}|${state.fightKind}|${state.act}|${state.wave || ''}`;
  const now = fxSnap();
  const prev = FX162.prev;
  FX162.prev = now;
  if (key !== FX162.key || state.phase === 'formation') combatFx.stop();
  if (key !== FX162.key || !prev || !fxOn() || state.phase === 'formation') { FX162.key = key; return; }
  const all = [...(state.heroes || []), ...(state.monsters || [])];
  const t = performance.now();
  // v162c: an area attack blasts the whole block it covers, once, before each unit's own hit
  const areaHit = all.filter(u => prev[u.id] && now[u.id] && prev[u.id].hp > now[u.id].hp && FX162.hint[u.id] && t - FX162.hint[u.id].t < 1500 && FX162.hint[u.id].del === 'area');
  if (areaHit.length) fxAreaBlast(areaHit.map(u => slabOf(u.id)).filter(Boolean), FX162.hint[areaHit[0].id].kind);
  for (const u of all) {
    const p = prev[u.id], c = now[u.id]; if (!p || !c) continue;
    const lost = p.hp - c.hp, shDrop = p.sh - c.sh;
    const h = FX162.hint[u.id], fresh = h && t - h.t < 1500;
    if (lost > 0 && !p.dead) {
      if (fresh && h.del === 'orb') fxRune(u.id, (FX_COLORS[h.kind] || FX_COLORS.curse)[1]);
      if (!combatFx.impact(u.id, lost, shDrop, c.dead)) {
        const kind = fresh && !['heal', 'shield', 'support'].includes(h.kind) ? h.kind : fxStatusKind(u);
        fxImpact(u.id, lost, { kind, soaked: Math.max(0, shDrop), ko: c.dead, maxHp: c.max });
      }
      if (p.sh > 0 && c.sh === 0) fxShatter(u.id);
    } else if (lost === 0 && shDrop > 0 && !c.dead) { // the shield ate the whole hit
      const r = slabOf(u.id) && pageRect(slabOf(u.id));
      if (r && fresh && ATTACK_KINDS.has(h.kind)) { fxNumber(r, `⛨-${shDrop}`, { color: '#c8d4e6', glow: '#6a7a90' }); slabOf(u.id).animate([{ translate: '0 0' }, { translate: '3px 0' }, { translate: '-2px 0' }, { translate: '0 0' }], { duration: 220 }); Sfx.block(); }
      if (c.sh === 0 && fresh && ATTACK_KINDS.has(h.kind)) fxShatter(u.id);
    }
    if (lost < 0 && !c.dead && !p.dead) fxHeal(u.id, -lost);
    if (shDrop < 0 && !c.dead) fxShield(u.id, -shDrop);
    if (fresh && (lost || shDrop)) delete FX162.hint[u.id];
    if (!c.dead) fxStatusDiff(u.id, p.st, c.st);
  }
}
const _render162 = render;
render = function () { // eslint-disable-line no-global-assign
  const r = _render162.apply(this, arguments);
  try { fxWatch(); } catch (e) { console.warn('fx162', e); }
  finally { combatFx.rendered(); }
  return r;
};
document.body.classList.add('fx162');

// ================= v162d (user, Dec 14): soft animations for every shared skill and status =================
// "Watches" read as buffs/statuses. Each one, when it lands on a unit, plays a small soft effect on its stone.
// Spells (the orb) get a magic circle on the caster, a wavy glowing flight and a spinning rune on the target.

// A magic circle under the caster as the spell (or a heal/buff) leaves.
function fxCharge(fromEl, col, soft) {
  const slab = fromEl && fromEl.closest && fromEl.closest('[data-unit], .monster'); if (!slab) return;
  const r = pageRect(slab), cx = r.left + r.width / 2, cy = r.top + r.height / 2, s = Math.min(r.width, r.height) * (soft ? .8 : 1.05);
  const c = fxNode('fx-circle' + (soft ? ' is-soft' : ''), { left: cx + 'px', top: cy + 'px', width: s + 'px', height: s + 'px', '--fxc': col }, '<i></i>');
  fxPlay(c, [{ transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(60deg)', opacity: 1, offset: .35 }, { transform: 'translate(-50%,-50%) scale(1.1) rotate(160deg)', opacity: 0 }], { duration: soft ? 700 : 620, easing: 'ease-out' });
}
// A rune that turns on the target as a spell lands.
function fxRune(id, col) {
  const slab = slabOf(id); if (!slab) return;
  const r = pageRect(slab), s = Math.min(r.width, r.height) * 1.1;
  const c = fxNode('fx-circle is-rune', { left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px', width: s + 'px', height: s + 'px', '--fxc': col }, '<i></i>');
  fxPlay(c, [{ transform: 'translate(-50%,-50%) scale(1.5) rotate(0deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-90deg)', opacity: 1, offset: .3 }, { transform: 'translate(-50%,-50%) scale(.8) rotate(-200deg)', opacity: 0 }], { duration: 760, easing: 'ease-out' });
}

// What's on a unit, for the diff: buffs and statuses.
function fxStatusSnap(u) {
  const r = u.roll && !u.used ? u.roll : null;
  return {
    aegis: u.aegis || 0, untargetable: !!u.untargetable, fireW: (u.counters || []).includes('Fire'), waterW: (u.counters || []).includes('Water'),
    regen: u.regen || 0, strength: u.strength || 0, weaken: u.weaken || 0, mark: u.mark || 0, doom: u.doom || 0, confused: !!u.confused,
    stunned: !!u.stunned, x2: u.double || null, guard: !!u.guard, riposte: u.riposte || 0, reflect: u.reflect || 0, frozen: !!u.frozen,
    burn: u.burn || 0, tox: u.tox || 0, dampen: u.dampen || 0, bleed: u.bleed || 0, silenced: !!(u.silenced || u.silence > 0),
    rollA: r ? r.action : null, rollV: r ? r.value || 0 : null, target: u.intent ? u.intent.targetId : null,
  };
}
function fxStatusDiff(id, p, c) {
  if (!p || !c) return;
  const up = k => (c[k] || 0) > (p[k] || 0), on = k => !!c[k] && !p[k];
  if (p.rollA && c.rollA === p.rollA && c.rollV > p.rollV) fxBuff(id, 'empower', c.rollV - p.rollV);
  if (up('aegis')) fxBuff(id, 'aegis');
  if (on('untargetable')) fxBuff(id, 'vanish');
  if (on('fireW')) fxBuff(id, 'fireward'); if (on('waterW')) fxBuff(id, 'waterward');
  if (up('regen') && c.regen - p.regen > 1) fxBuff(id, 'regen'); // a new Regen, not the turn's tick
  if (up('strength')) fxBuff(id, 'bless'); if (up('weaken')) fxBuff(id, 'curse');
  if (up('mark')) fxBuff(id, 'mark'); if (on('doom') && !combatFx.enabled('doom')) fxBuff(id, 'doom');
  if (on('confused')) fxBuff(id, 'confuse'); if (on('stunned')) fxBuff(id, 'stun'); if (on('silenced')) fxBuff(id, 'silence');
  if (c.x2 && c.x2 !== p.x2) fxBuff(id, 'x2');
  if (on('guard')) fxBuff(id, 'guard'); if (up('riposte')) fxBuff(id, 'riposte'); if (up('reflect')) fxBuff(id, 'reflect');
  if (on('frozen') && !combatFx.apply('ice', id)) fxBuff(id, 'freeze');
  if (up('dampen')) fxBuff(id, 'drip'); if (up('bleed') && !combatFx.apply('bleed', id)) fxBuff(id, 'blood');
  if (c.target && p.target && c.target !== p.target && state.phase === 'assign') fxBuff(id, 'taunt');
  const bad = ['burn', 'tox', 'weaken', 'dampen'];
  if (state.phase === 'assign' && bad.filter(k => p[k] > 0 && !c[k]).length >= 1 && bad.every(k => !c[k]) && bad.filter(k => p[k] > 0).length >= 1 && (p.burn || p.tox)) fxBuff(id, 'cleanse');
}

// Little floating glyphs: rise, drift, orbit. All soft: ease-in-out, ~0.8-1.2 s.
function glyph(r, ch, cls, frames, opts, css = {}) {
  const n = fxNode('fx-glyph ' + (cls || ''), { left: r.x + 'px', top: r.y + 'px', ...css }, ch);
  return fxPlay(n, frames, { easing: 'ease-in-out', fill: 'backwards', ...opts });
}
const rise = (dy, s0 = .4, s1 = 1) => [{ transform: `translate(-50%,-50%) scale(${s0})`, opacity: 0 }, { transform: `translate(-50%,-80%) scale(${s1})`, opacity: 1, offset: .3 }, { transform: `translate(-50%, calc(-50% - ${dy}px)) scale(${s1 * .9})`, opacity: 0 }];
function orbitRing(r, ch, cls, n, { rad, dur = 1200, tilt = .35, css = {} } = {}) { // glyphs circling the stone
  for (let i = 0; i < n; i++) {
    const wrap = fxNode('fx-orbit', { left: r.cx + 'px', top: r.cy + 'px' });
    const g = document.createElement('div'); g.className = 'fx-glyph ' + (cls || ''); g.textContent = ch; Object.assign(g.style, { left: rad + 'px', ...css }); wrap.appendChild(g);
    const a0 = i / n * 360;
    wrap.animate([{ transform: `scaleY(${tilt}) rotate(${a0}deg)` }, { transform: `scaleY(${tilt}) rotate(${a0 + 360}deg)` }], { duration: dur, easing: 'linear' });
    g.animate([{ transform: `translate(-50%,-50%) rotate(${-a0}deg) scaleY(${1 / tilt})` }, { transform: `translate(-50%,-50%) rotate(${-a0 - 360}deg) scaleY(${1 / tilt})` }], { duration: dur, easing: 'linear' });
    fxPlay(wrap, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: dur });
  }
}
function fxBuff(id, type, n) {
  const slab = slabOf(id); if (!slab) return;
  const R = pageRect(slab), r = { ...R, cx: R.left + R.width / 2, cy: R.top + R.height / 2, x: R.left + R.width / 2, y: R.top + R.height / 2 };
  const at = (fx, fy) => ({ x: R.left + R.width * fx, y: R.top + R.height * fy });
  const glow = (col, d = 800) => fxPlay(fxNode('fx-aura', { left: R.left + 'px', top: R.top + 'px', width: R.width + 'px', height: R.height + 'px', '--fxc': col }), [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0 }], { duration: d, easing: 'ease-in-out' });
  switch (type) {
    case 'empower': { // gold chevrons climb out of the die, the die glows
      glow('#ffd34a', 700);
      for (let i = 0; i < 3; i++) glyph(at(.74, .62), '︽', 'is-gold', rise(46), { duration: 900, delay: i * 130 });
      fxNumber(R, `+${n}`, { color: '#ffe27a', glow: '#c08a10', small: true, dx: R.width * .22 });
      return Sfx.pop && Sfx.pop();
    }
    case 'aegis': { // a golden dome settles over the stone
      const d = fxNode('fx-dome', { left: R.left - 6 + 'px', top: R.top - 10 + 'px', width: R.width + 12 + 'px', height: R.height + 14 + 'px' });
      fxPlay(d, [{ transform: 'scale(1.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .3 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: 1100, easing: 'ease-out' });
      return glyph(at(.5, .1), '✦', 'is-gold', rise(10, .2, 1.4), { duration: 800, delay: 250 });
    }
    case 'vanish': { // the unit thins out and wisps drift off it
      slab.animate([{ opacity: 1 }, { opacity: .35 }, { opacity: .75 }, { opacity: .5 }, { opacity: 1 }], { duration: 900, easing: 'ease-in-out' });
      for (let i = 0; i < 6; i++) { const p0 = at(rnd(.2, .8), rnd(.3, .8)); glyph(p0, '', 'fx-wisp', [{ transform: 'translate(-50%,-50%) scale(.5)', opacity: .8 }, { transform: `translate(calc(-50% + ${rnd(-40, 40)}px), calc(-50% - ${rnd(10, 30)}px)) scale(1.6)`, opacity: 0 }], { duration: rnd(700, 1000), delay: i * 60 }); }
      return;
    }
    case 'fireward': return orbitRing(r, '🔥', 'is-small', 5, { rad: R.width * .52, dur: 1300 });
    case 'waterward': return orbitRing(r, '', 'fx-bubble is-ring', 6, { rad: R.width * .52, dur: 1400, css: { width: '9px', height: '9px' } });
    case 'regen': { glow('#5fe08a', 900); for (let i = 0; i < 6; i++) glyph(at(rnd(.2, .8), rnd(.6, .9)), '❋', 'is-leaf', rise(rnd(40, 70)), { duration: rnd(900, 1200), delay: i * 90 }); return; }
    case 'bless': { glow('#ffd34a', 900); for (let i = 0; i < 4; i++) glyph(at(.2 + i * .2, .8), '▲', 'is-gold', rise(55), { duration: 1000, delay: i * 90 }); return; }
    case 'curse': { glow('#a040ff', 900); for (let i = 0; i < 4; i++) glyph(at(.2 + i * .2, .15), '▼', 'is-purple', [{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-30%) scale(1)', opacity: 1, offset: .3 }, { transform: 'translate(-50%, 120%) scale(.9)', opacity: 0 }], { duration: 1000, delay: i * 90 }); return; }
    case 'mark': { // a reticle closes in and locks
      const s = Math.min(R.width, R.height) * .9;
      const m = fxNode('fx-reticle', { left: r.cx + 'px', top: r.cy + 'px', width: s + 'px', height: s + 'px' });
      return fxPlay(m, [{ transform: 'translate(-50%,-50%) scale(2) rotate(-90deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1, offset: .4 }, { transform: 'translate(-50%,-50%) scale(.9) rotate(0deg)', opacity: 1, offset: .55 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 0 }], { duration: 1100, easing: 'ease-out' });
    }
    case 'doom': { glow('#7a20c0', 1200); return glyph(r, '⏳', 'is-big', [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.3)', opacity: 1, offset: .3 }, { transform: 'translate(-50%,-50%) scale(1) rotate(180deg)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-60%) scale(.8) rotate(180deg)', opacity: 0 }], { duration: 1300 }); }
    case 'confuse': { for (let i = 0; i < 3; i++) glyph(at(.3 + i * .2, .2), '?', 'is-purple is-mid', [{ transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)', opacity: 0 }, { transform: 'translate(-50%,-80%) scale(1) rotate(-20deg)', opacity: 1, offset: .3 }, { transform: 'translate(-50%,-160%) scale(.9) rotate(25deg)', opacity: 0 }], { duration: 1100, delay: i * 120 }); return orbitRing({ ...r, cy: R.top + R.height * .2 }, '◌', 'is-purple', 3, { rad: R.width * .3, dur: 1100 }); }
    case 'stun': return orbitRing({ ...r, cy: R.top + R.height * .15 }, '★', 'is-gold', 3, { rad: R.width * .3, dur: 1300 });
    case 'silence': return glyph(at(.5, .2), '…', 'is-big is-grey', rise(20, .4, 1.2), { duration: 1100 });
    case 'x2': { glow('#ff5a1a', 800); return glyph(r, 'x2', 'is-big is-red', [{ transform: 'translate(-50%,-50%) scale(2.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .3 }, { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-70%) scale(1)', opacity: 0 }], { duration: 1000 }); }
    case 'guard': { // steel brackets snap onto the corners
      const g = fxNode('fx-brackets', { left: R.left - 4 + 'px', top: R.top - 4 + 'px', width: R.width + 8 + 'px', height: R.height + 8 + 'px' });
      return fxPlay(g, [{ transform: 'scale(1.25)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .3 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 1000, easing: 'ease-out' });
    }
    case 'riposte': return glyph(r, '⚔', 'is-big is-gold', rise(16, .3, 1.3), { duration: 900 });
    case 'reflect': { const p0 = fxNode('fx-shield is-mirror', { left: R.left - 3 + 'px', top: R.top - 3 + 'px', width: R.width + 6 + 'px', height: R.height + 6 + 'px' }, '<i></i>'); fxPlay(p0, [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0 }], { duration: 900 }); p0.firstChild.animate([{ transform: 'translateX(-120%) skewX(-20deg)' }, { transform: 'translateX(220%) skewX(-20deg)' }], { duration: 600, delay: 150, fill: 'backwards' }); return; }
    case 'freeze': { glow('#a8e8ff', 1000); for (let i = 0; i < 6; i++) glyph(at(rnd(.15, .85), rnd(.2, .85)), '❄', 'is-ice', [{ transform: 'translate(-50%,-50%) scale(0) rotate(0deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(60deg)', opacity: 1, offset: .4 }, { transform: 'translate(-50%,-50%) scale(.6) rotate(90deg)', opacity: 0 }], { duration: 1000, delay: i * 60 }); return; }
    case 'drip': { for (let i = 0; i < 5; i++) glyph(at(rnd(.2, .8), .15), '', 'fx-drop', [{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .2 }, { transform: `translate(-50%, ${rnd(400, 700)}%) scale(.7)`, opacity: 0 }], { duration: 900, delay: i * 80 }, { width: '6px', height: '8px' }); return; }
    case 'blood': { for (let i = 0; i < 5; i++) glyph(at(rnd(.2, .8), .4), '', 'fx-drop is-blood', [{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .2 }, { transform: `translate(-50%, ${rnd(300, 500)}%) scale(.7)`, opacity: 0 }], { duration: 900, delay: i * 70 }, { width: '6px', height: '8px' }); return; }
    case 'taunt': { glow('#ff3b2a', 700); return glyph(at(.82, .12), '💢', 'is-big', [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.3)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .4 }, { transform: 'translate(-50%,-50%) scale(1.15)', opacity: 1, offset: .55 }, { transform: 'translate(-50%,-70%) scale(1)', opacity: 0 }], { duration: 1100 }); }
    case 'cleanse': { glow('#ffffff', 800); const s = Math.max(R.width, R.height); fxPlay(fxNode('fx-ring', { left: r.cx + 'px', top: r.cy + 'px', width: s + 'px', height: s + 'px', borderColor: '#fff', boxShadow: '0 0 14px #bff' }), [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.2)', opacity: 0 }], { duration: 700, easing: 'ease-out' }); for (let i = 0; i < 6; i++) glyph(at(rnd(.15, .85), rnd(.2, .8)), '✧', 'is-white', rise(30, .3, 1), { duration: 800, delay: i * 70 }); return; }
  }
}
// Heals got a softer bloom too: a ring of light breathes out from the stone.
const _fxHeal162 = fxHeal;
fxHeal = function (id, n) { // eslint-disable-line no-func-assign
  _fxHeal162(id, n);
  const slab = slabOf(id); if (!slab) return;
  const R = pageRect(slab), s = Math.max(R.width, R.height);
  fxPlay(fxNode('fx-ring is-heal', { left: R.left + R.width / 2 + 'px', top: R.top + R.height / 2 + 'px', width: s + 'px', height: s + 'px' }), [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: .9 }, { transform: 'translate(-50%,-50%) scale(1.15)', opacity: 0 }], { duration: 900, easing: 'ease-out' });
};
