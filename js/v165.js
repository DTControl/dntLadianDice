// LadianDice v165 (user, Dec 15): combat feel.
//   1. A setup that pays off gets its moment: when our hit lands extra damage from the target's Weaken (Curse) or Mark,
//      a big "CURSED! +N" / "MARKED! +N" stamp slams onto the stone, with a purple burst and a sound.
//   2. Heavy blows crack the stone (fxCrack, called from v162's fxImpact). Hits over 5 shake the screen (v162.js).
//   3. Wind: units the wind shoves travel one by one, each lifted by a little tornado and set down on its new square.
//   4. Heroes stand out from pawns: a gold rim and gilded corners on their stone, and a soft underglow in their colour (css).
// (The enemy turn order and the Auto bot's curse-first rule live in game.js / bot.js.)

const fx165On = () => !INSTANT && !reduced() && state.screen === 'battle';

// ---------- 1. the payoff stamp ----------
function comboPop(t, weaken, mark, k) {
  if (!fx165On() || !t) return;
  const id = t.id;
  setTimeout(() => {
    const slab = slabOf(id); if (!slab) return;
    const r = pageRect(slab), cx = r.left + r.width / 2, cy = r.top + r.height * 0.55;
    const words = [];
    if (weaken > 0) words.push(['CURSED!', `+${weaken}`, '#c78bff', '#6a1fc0']);
    if (mark > 0) words.push(['MARKED!', `+${mark}`, '#ff9ad0', '#c0206a']);
    words.forEach(([w, n, c1, c2], i) => {
      // a burst of violet rays behind the stamp
      for (let j = 0; j < 10; j++) {
        const ang = j / 10 * 360 + rnd(-8, 8);
        const ln = fxNode('fx-line', { left: cx + 'px', top: cy + 'px', width: rnd(40, 70) + 'px', height: '4px', background: `linear-gradient(90deg, transparent, ${c1})` });
        fxPlay(ln, [{ transform: `rotate(${ang}deg) translateX(8px) scaleX(.1)`, opacity: 0 }, { transform: `rotate(${ang}deg) translateX(26px) scaleX(1)`, opacity: 1, offset: .35 }, { transform: `rotate(${ang}deg) translateX(46px) scaleX(.4)`, opacity: 0 }], { duration: 520, delay: i * 260, easing: 'ease-out' });
      }
      const el = fxNode('fx-combo', { left: cx + 'px', top: (cy + i * 30) + 'px' }, `<b>${w}</b><span>${n}</span>`);
      el.style.setProperty('--c1', c1); el.style.setProperty('--c2', c2);
      fxPlay(el, [
        { transform: 'translate(-50%,-50%) scale(2.6) rotate(-10deg)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(.92) rotate(-6deg)', opacity: 1, offset: .14 },
        { transform: 'translate(-50%,-50%) scale(1.05) rotate(-6deg)', opacity: 1, offset: .22 },
        { transform: 'translate(-50%,-50%) scale(1) rotate(-6deg)', opacity: 1, offset: .78 },
        { transform: 'translate(-50%,-90%) scale(.96) rotate(-6deg)', opacity: 0 },
      ], { duration: 1500, delay: i * 260, easing: 'ease-out' });
    });
    slab.animate([{ filter: 'none' }, { filter: 'brightness(1.6) drop-shadow(0 0 10px #a050ff)' }, { filter: 'none' }], { duration: 420, easing: 'ease-out' });
    Sfx.crit && Sfx.crit();
  }, 220 + (k || 0) * 120);
}

// ---------- 2. heavy blows crack the stone ----------
function fxCrack(slab, dmg) {
  if (!fx165On() || !slab) return;
  const r = pageRect(slab), w = r.width, h = r.height, cx = w * rnd(.4, .6), cy = h * rnd(.38, .5);
  // jagged cracks running out from the impact point
  const arms = Math.min(7, 4 + Math.floor((dmg || 0) / 4)), paths = [];
  for (let i = 0; i < arms; i++) {
    let x = cx, y = cy, a = i / arms * Math.PI * 2 + rnd(-.3, .3), d = `M${x.toFixed(1)},${y.toFixed(1)}`;
    const len = Math.min(w, h) * rnd(.32, .55), steps = 4;
    for (let s = 0; s < steps; s++) { a += rnd(-.5, .5); x += Math.cos(a) * len / steps; y += Math.sin(a) * len / steps; d += ` L${x.toFixed(1)},${y.toFixed(1)}`; }
    paths.push(`<path d="${d}" />`);
  }
  const el = fxNode('fx-crack', { left: r.left + 'px', top: r.top + 'px', width: w + 'px', height: h + 'px' },
    `<svg viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}"><g class="ck-dark">${paths.join('')}</g><g class="ck-lit">${paths.join('')}</g></svg>`);
  fxPlay(el, [{ opacity: 0, clipPath: `circle(0% at ${cx}px ${cy}px)` }, { opacity: 1, clipPath: `circle(80% at ${cx}px ${cy}px)`, offset: .14 }, { opacity: 1, clipPath: `circle(80% at ${cx}px ${cy}px)`, offset: .7 }, { opacity: 0, clipPath: `circle(80% at ${cx}px ${cy}px)` }], { duration: 1300, easing: 'ease-out' });
  // chips of stone flying off
  for (let i = 0; i < 8; i++) {
    const ang = rnd(0, Math.PI * 2), d = rnd(24, 60), s = rnd(3, 7);
    const ch = fxNode('fx-chip', { left: (r.left + cx) + 'px', top: (r.top + cy) + 'px', width: s + 'px', height: s + 'px' });
    fxPlay(ch, [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(ang) * d}px), calc(-50% + ${Math.sin(ang) * d + 26}px)) rotate(${rnd(120, 400)}deg)`, opacity: 0 }], { duration: rnd(500, 800), easing: 'cubic-bezier(.2,.6,.4,1)' });
  }
  Sfx.impact ? Sfx.impact('heavy', dmg) : Sfx.hit && Sfx.hit();
}

// ---------- 3. wind: one shove at a time, each with its tornado ----------
const WIND165 = { queue: [], busy: false, style: null, hide: new Set() };
function windHideCss() {
  if (!WIND165.style || !WIND165.style.isConnected) { WIND165.style = document.createElement('style'); WIND165.style.id = 'wind165'; document.head.appendChild(WIND165.style); }
  WIND165.style.textContent = [...WIND165.hide].map(id => `#monsters .monster[data-id="${id}"], #party [data-unit="${id}"] { visibility: hidden !important; }`).join('\n');
}
// a copy of a stone, kept inside copies of its parents so it keeps its look (the same trick as dragging)
function stoneGhost(slab) {
  const r = pageRect(slab), g = slab.cloneNode(true);
  g.classList.add('wind-ghost'); g.removeAttribute('data-unit'); g.removeAttribute('data-id');
  Object.assign(g.style, { width: r.width + 'px', height: r.height + 'px', visibility: 'visible' });
  let host = g;
  for (let a = slab.parentElement; a && a !== document.body; a = a.parentElement) {
    if (!a.className || typeof a.className !== 'string') continue;
    const w = document.createElement('div'); w.className = a.className; w.removeAttribute('id'); w.style.setProperty('display', 'contents', 'important'); w.appendChild(host); host = w;
  }
  const box = document.createElement('div'); box.className = 'wind-box';
  Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  box.appendChild(host); fxLayer().appendChild(box);
  return { box, r };
}
const posOf165 = u => `${u.row}|${u.pos}|${u.col}|${u.sub || 0}`;
const _windPush165 = windPush;
windPush = function (u) { // eslint-disable-line no-global-assign
  if (!fx165On()) return _windPush165.apply(this, arguments);
  const all = [...state.heroes.filter(x => !x.dead), ...livingMonsters()];
  const before = new Map(all.map(x => [x.id, posOf165(x)]));
  const ghosts = new Map(); // ghosts made now, while the stones still stand where they were
  for (const x of all) { const s = slabOf(x.id); if (s && !WIND165.hide.has(x.id)) ghosts.set(x.id, s); }
  const moved = _windPush165.apply(this, arguments);
  if (!moved) return moved;
  const step = all.filter(x => before.get(x.id) !== posOf165(x)).map(x => {
    const s = ghosts.get(x.id); if (!s) return null;
    const g = stoneGhost(s); WIND165.hide.add(x.id);
    return { id: x.id, main: x === u, ...g };
  }).filter(Boolean);
  windHideCss();
  if (step.length) { WIND165.queue.push(step); windRun(); }
  return moved;
};
async function windRun() {
  if (WIND165.busy) return; WIND165.busy = true;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(260); // let the hit land first
  while (WIND165.queue.length) {
    const step = WIND165.queue.shift(), main = step.find(s => s.main) || step[0];
    // the tornado spins up under the stone that was hit
    const c = { x: main.r.left + main.r.width / 2, y: main.r.top + main.r.height / 2 };
    const tor = fxNode('fx-tornado', { left: c.x + 'px', top: c.y + 'px', width: main.r.width * 1.1 + 'px', height: main.r.height * 1.25 + 'px' },
      '<i></i><i></i><i></i><i></i><i></i><b></b><b></b><b></b><b></b><b></b><b></b>');
    fxPlay(tor, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.5)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .25 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .7 }, { opacity: 0, transform: 'translate(-50%,-60%) scale(1.15)' }], { duration: 1050, easing: 'ease-in-out' });
    Sfx.whoosh && Sfx.whoosh();
    main.box.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-10px) rotate(-7deg)', offset: .3 }, { transform: 'translateY(-14px) rotate(6deg)', offset: .6 }, { transform: 'translateY(-12px) rotate(-3deg)' }], { duration: 480, easing: 'ease-in-out', fill: 'forwards' });
    await wait(480);
    // then each stone of this shove glides to where it now stands
    const glides = step.map(s => {
      const real = slabOf(s.id), to = real ? pageRect(real) : s.r;
      const dx = to.left - s.r.left, dy = to.top - s.r.top, lift = s === main ? -12 : 0;
      return s.box.animate([{ transform: `translate(0, ${lift}px) rotate(${s === main ? -3 : 0}deg)` }, { transform: `translate(${dx * .5}px, ${dy * .5 - 22}px) rotate(${s === main ? 200 : 0}deg) scale(1.06)` }, { transform: `translate(${dx}px, ${dy}px) rotate(${s === main ? 360 : 0}deg)` }],
        { duration: 620, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' }).finished;
    });
    await Promise.all(glides.map(p => p.catch(() => {})));
    for (const s of step) { s.box.remove(); WIND165.hide.delete(s.id); }
    windHideCss();
    for (const s of step) { const real = slabOf(s.id); if (real) real.animate([{ transform: 'translateY(-4px)' }, { transform: 'translateY(0)' }], { duration: 180, easing: 'ease-out' }); }
    if (WIND165.queue.length) await wait(160);
  }
  WIND165.busy = false;
}
// nothing may stay hidden once the fight screen goes
const _render165 = render;
render = function () { // eslint-disable-line no-global-assign
  const r = _render165.apply(this, arguments);
  if (WIND165.hide.size && state.screen !== 'battle') { WIND165.queue = []; WIND165.hide.clear(); windHideCss(); document.querySelectorAll('.wind-box').forEach(b => b.remove()); WIND165.busy = false; }
  return r;
};

// ---------- 4. heroes stand out: css only (.slot.hero.is-hero), see style.css v165 ----------
