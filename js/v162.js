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
function fxLayer() {
  if (FX162.layer && FX162.layer.isConnected) return FX162.layer;
  const d = document.createElement('div'); d.id = 'fx162'; document.body.appendChild(d);
  return (FX162.layer = d);
}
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
  claw: ['#ffe0d8', '#ff3b2a'], heavy: ['#ffffff', '#ffcf3a'],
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
const ATTACK_KINDS = new Set(['hit', 'fire', 'ranged', 'water', 'curse', 'heavy', 'claw']);

// ---------- the throw: same path and timing as before, plus a lunge, a glow and an afterimage trail ----------
fly = function (fromEl, toEl, img, { size = 44, spin = 0, aim = false } = {}) { // eslint-disable-line no-global-assign
  if (INSTANT || reduced() || !fromEl || !toEl) return Promise.resolve();
  const kind = kindOfImg(img), to = unitIdOf(toEl);
  if (to) FX162.hint[to] = { kind, t: performance.now() };
  const a = centre(fromEl), b = centre(toEl);
  const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 45; // kit swords point up-right
  const rot0 = aim ? ang : 0, rot1 = aim ? ang : spin;
  const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 50;
  const dur = 420 / Math.sqrt(Tray.speed || 1);
  const col = (FX_COLORS[kind] || (kind === 'heal' ? ['#d8ffd0', '#3ce070'] : kind === 'shield' ? ['#e8f2ff', '#8fb8ff'] : ['#fff3c0', '#ffd34a']))[1];
  // the attacker throws its weight into it (melee lunges in, ranged kicks back a touch)
  const src = fromEl.closest && fromEl.closest('[data-unit], .monster');
  if (src && ATTACK_KINDS.has(kind)) {
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, push = kind === 'ranged' || kind === 'curse' ? -5 : 12;
    src.animate([{ translate: '0 0' }, { translate: `${(b.x - a.x) / d * push}px ${(b.y - a.y) / d * push}px`, offset: 0.35 }, { translate: '0 0' }],
      { duration: Math.max(260, dur * 0.8), easing: 'cubic-bezier(.3,.0,.3,1)' });
  }
  Sfx.whoosh();
  const frames = [
    { transform: `translate(${a.x}px, ${a.y}px) rotate(${rot0}deg) scale(0.6)` },
    { transform: `translate(${mx}px, ${my}px) rotate(${(rot0 + rot1) / 2}deg) scale(1.25)`, offset: 0.5 },
    { transform: `translate(${b.x}px, ${b.y}px) rotate(${rot1}deg) scale(1)` },
  ];
  const mk = (cls, op) => {
    const el = document.createElement('img'); el.className = cls; el.src = img;
    Object.assign(el.style, { width: size + 'px', height: size + 'px', left: -size / 2 + 'px', top: -size / 2 + 'px', opacity: op, '--fxc': col });
    document.body.appendChild(el); return el;
  };
  // afterimages: the same flight a few frames late, fainter, so the throw leaves a streak
  [0.42, 0.26, 0.14].forEach((op, i) => {
    const g = mk('fly-fx fly-ghost', op);
    g.animate(frames, { duration: dur, delay: (i + 1) * 28, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'backwards' }).finished.then(() => g.remove(), () => g.remove());
  });
  const el = mk('fly-fx fly-main', 1);
  return el.animate(frames, { duration: dur, easing: 'cubic-bezier(.4,0,.6,1)' }).finished.then(() => el.remove(), () => el.remove());
};

// ---------- impact ----------
function fxImpact(id, dmg, { kind = 'hit', soaked = 0, ko = false, maxHp = 10 } = {}) {
  const slab = slabOf(id); if (!slab) return;
  const r = slab.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.42;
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
  // the number
  fxNumber(r, `-${dmg}`, { color: tick ? c2 : '#ff3b2a', glow: c2, big, small: tick });
  if (soaked > 0) fxNumber(r, `⛨-${soaked}`, { color: '#c8d4e6', glow: '#6a7a90', small: true, dx: -26, dy: 14 });
  if (big) { boardShake(slab, 1); Sfx.crit && !ko && Sfx.crit(); }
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

// ---------- heal ----------
function fxHeal(id, n) {
  const slab = slabOf(id); if (!slab) return;
  const r = slab.getBoundingClientRect(), cx = r.left + r.width / 2;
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
  const r = slab.getBoundingClientRect();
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
  const r = slab.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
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
  for (const u of [...(state.heroes || []), ...(state.monsters || [])]) if (u && u.id != null) out[u.id] = { hp: u.hp, sh: u.shield || 0, max: u.maxHp || 10, dead: !!u.dead || u.hp <= 0 };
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
  if (key !== FX162.key || !prev || !fxOn() || state.phase === 'formation') { FX162.key = key; return; }
  const all = [...(state.heroes || []), ...(state.monsters || [])];
  const t = performance.now();
  for (const u of all) {
    const p = prev[u.id], c = now[u.id]; if (!p || !c) continue;
    const lost = p.hp - c.hp, shDrop = p.sh - c.sh;
    const h = FX162.hint[u.id], fresh = h && t - h.t < 1500;
    if (lost > 0 && !p.dead) {
      fxImpact(u.id, lost, { kind: fresh && h.kind !== 'heal' && h.kind !== 'shield' && h.kind !== 'support' ? h.kind : fxStatusKind(u), soaked: shDrop > 0 ? shDrop : 0, ko: c.dead, maxHp: c.max });
      if (p.sh > 0 && c.sh === 0) fxShatter(u.id);
    } else if (lost === 0 && shDrop > 0 && !c.dead) { // the shield ate the whole hit
      const r = slabOf(u.id) && slabOf(u.id).getBoundingClientRect();
      if (r && fresh && ATTACK_KINDS.has(h.kind)) { fxNumber(r, `⛨-${shDrop}`, { color: '#c8d4e6', glow: '#6a7a90' }); slabOf(u.id).animate([{ translate: '0 0' }, { translate: '3px 0' }, { translate: '-2px 0' }, { translate: '0 0' }], { duration: 220 }); Sfx.block(); }
      if (c.sh === 0 && fresh && ATTACK_KINDS.has(h.kind)) fxShatter(u.id);
    }
    if (lost < 0 && !c.dead && !p.dead) fxHeal(u.id, -lost);
    if (shDrop < 0 && !c.dead) fxShield(u.id, -shDrop);
    if (fresh && (lost || shDrop)) delete FX162.hint[u.id];
  }
}
const _render162 = render;
render = function () { // eslint-disable-line no-global-assign
  const r = _render162.apply(this, arguments);
  try { fxWatch(); } catch (e) { console.warn('fx162', e); }
  return r;
};
document.body.classList.add('fx162');
