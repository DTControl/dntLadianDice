// v159 (user, Dec 11): act title cards are posters.
// - The act roll after Act 1 is no longer the event-style wheel: it is a full-screen vertical roll of the acts' posters.
//   Where it lands, that act's title slams onto the top of its poster, then the act starts.
// - Act 1's title card (after its comic) is its poster too: The Battle for Tops.
// - Rika Thatcher has a new portrait (art only, tools/ladian16/v159.py).
// One component draws a poster + title (posterEl / posterSlam); the roll and Cine's act title both use it.

const ACT_POSTERS = {
  1: { img: 'art/posters/act1_tops.jpg', kicker: 'Act I', lines: ['The Battle for', 'Tops'], theme: 'tops', foot: 'LadTown · 539 Human Era' },
  inv15: { img: 'art/posters/act15_aquitar.jpg', kicker: 'Act 1.5', lines: ['Aquitar', 'Invasion'], theme: 'aquitar', foot: 'The beaches of LadTown' },
};

// A poster with its title (hidden until posterSlam).
function posterEl(key) {
  const p = ACT_POSTERS[key], d = document.createElement('div');
  d.className = `pt is-${p.theme}`;
  d.innerHTML = `<img class="pt-img" src="${art(p.img)}" alt="">
    <i class="pt-scrim"></i>
    <div class="pt-title"><span class="pt-kick">${p.kicker}</span>${p.lines.map((l, i) => `<b class="pt-l pt-l${i + 1}"><span class="pt-ink">${l}</span><span class="pt-fill">${l}</span></b>`).join('')}</div>
    <div class="pt-foot">${p.foot}</div><i class="pt-flash"></i>`;
  return d;
}
// The title lands: white flash, the kicker plate slides in, each line slams down with a shake, a shine runs over it.
function posterSlam(d, opts = {}) {
  const q = s => d.querySelector(s), E = 'cubic-bezier(.2,.9,.3,1)', go = (e, f, o) => e && e.animate(f, { fill: 'both', easing: E, ...o });
  d.classList.add('is-on');
  if (!opts.noFlash) go(q('.pt-flash'), [{ opacity: .95 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' });
  go(q('.pt-img'), [{ transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 900 });
  go(q('.pt-scrim'), [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 120 });
  go(q('.pt-kick'), [{ opacity: 0, transform: 'translateX(-140%) skewX(-14deg)' }, { opacity: 1, transform: 'translateX(0) skewX(-14deg)' }], { duration: 340, delay: 240 });
  const lines = [...d.querySelectorAll('.pt-l')];
  lines.forEach((l, i) => {
    const t = 440 + i * 300;
    go(l, [{ opacity: 0, transform: 'scale(2.6)', filter: 'blur(3px)' }, { opacity: 1, transform: 'scale(.93)', filter: 'blur(0)', offset: .7 }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' }], { duration: 420, delay: t });
    setTimeout(() => {
      if (!d.isConnected) return;
      Sfx.shock && Sfx.shock();
      d.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-5px,4px)' }, { transform: 'translate(5px,-3px)' }, { transform: 'translate(-3px,2px)' }, { transform: 'translate(0,0)' }], { duration: 260, easing: 'ease-out' });
    }, t + 290);
    go(l, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.8)' }, { filter: 'brightness(1)' }], { duration: 520, delay: 1300 + i * 120, fill: 'none', easing: 'ease-in-out' });
  });
  go(q('.pt-foot'), [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 1100 });
}
posterEl.has = key => !!ACT_POSTERS[key];

// ---------- the act roll ----------
// Full-screen (inside the phone column), the posters run upward like a slot reel and land on the chosen act.
// Locked acts are sealed "?" posters. Tap during the roll to land at once; tap after the title (or wait) to go on.
// Used after Act 1 (the 1.5 acts) and at a new run right after the hero pick (the Act 1s).
function posterRoll(o) {
  if (INSTANT) return o.then(o.key);
  document.querySelectorAll('.ex-wheel, .pr').forEach(e => e.remove());
  const el = document.createElement('div'); el.className = 'pr' + (o.cut ? ' is-cut' : '');
  const order = o.order || [o.key, 'lock1', 'lock2', o.key, 'lock3', 'lock1', 'lock2', 'lock3']; // v188: o.order mixes in the other acts' posters (order[0] = where it lands)
  const reps = 4, strip = []; for (let r = 0; r < reps; r++) strip.push(...order);
  const land = strip.length - order.length; // the last real poster with a full poster above it
  el.innerHTML = `<div class="pr-strip">${strip.map((k, i) => ACT_POSTERS[k] ? `<div class="pr-card" data-i="${i}" data-k="${k}"></div>`
    : `<div class="pr-card is-lock" data-i="${i}"><b class="pr-q">?</b><small>${o.lock}</small></div>`).join('')}</div>
    <i class="pr-streak"></i>
    <div class="pr-head"><small>${o.small}</small><b>${o.big}</b></div>
    <i class="pr-mark is-t"></i><i class="pr-mark is-b"></i>
    <p class="pr-tap">Tap to begin</p>`;
  document.body.appendChild(el);
  el.querySelectorAll('.pr-card[data-k]').forEach(c => c.appendChild(posterEl(c.dataset.k)));
  const sEl = el.querySelector('.pr-strip'), H = el.clientHeight;
  el.style.setProperty('--h', H + 'px');
  const to = -land * H, over = to - H * .05;
  let phase = 'roll'; const T = [];
  const anim = sEl.animate([
    { transform: 'translate3d(0,0,0)' },
    { transform: `translate3d(0,${over}px,0)`, offset: .9 },
    { transform: `translate3d(0,${to}px,0)` },
  ], { duration: 4200, delay: 500, easing: 'cubic-bezier(.3,.05,.2,1)', fill: 'both' });
  el.querySelector('.pr-streak').animate([{ opacity: 0 }, { opacity: .9, offset: .25 }, { opacity: .9, offset: .55 }, { opacity: 0 }], { duration: 3900, delay: 500, fill: 'both' });
  const leave = () => {
    if (phase === 'out') return; phase = 'out'; T.forEach(clearTimeout);
    el.classList.add('is-out'); o.then(o.key); setTimeout(() => el.remove(), 700);
  };
  const landed = () => {
    if (phase !== 'roll') return; phase = 'title';
    anim.cancel(); sEl.style.transform = `translate3d(0,${to}px,0)`;
    el.classList.add('is-landed');
    Sfx.reveal ? Sfx.reveal(true) : Sfx.select && Sfx.select();
    posterSlam(sEl.querySelector(`[data-i="${land}"] .pt`));
    T.push(setTimeout(() => el.classList.add('is-ready'), 2000));
    T.push(setTimeout(leave, 6500));
  };
  anim.finished.then(landed, () => {});
  el.addEventListener('click', () => { if (phase === 'roll') landed(); else if (el.classList.contains('is-ready')) leave(); });
  Sfx.whoosh && Sfx.whoosh();
}
actWheel15 = then => posterRoll({ key: 'inv15', small: 'Act 1 complete', big: 'Rolling the next act', lock: 'A sealed 1.5 act', then }); // eslint-disable-line no-global-assign
// New run: after the book ("...What even happened?"), the Act 1s roll (only The Battle for Tops exists yet). Its title is shown here,
// so the comic after it ends without a second title card (state.posterSeen).
function actRoll1(then) {
  posterRoll({ key: 1, cut: true, small: 'A new run', big: 'Rolling the first act', lock: 'A sealed act', then: () => { state.posterSeen = 1; then(); } });
}

// ---------- Test Lab: the roll and Act 1's title card on their own ----------
if (typeof LAB_EVENTS !== 'undefined') {
  const g = LAB_EVENTS.find(x => x[0] === 'Act 1.5');
  if (g) g[1].splice(1, 0,
    ['roll15', 'Act roll (posters)', 'The poster roll lands on Aquitar Invasion, then its intro', 'art/posters/act15_aquitar.jpg', ['poster', 'roll']],
    ['roll1', 'New run act roll', 'The book, then the Act 1 roll lands on Battle for Tops, then the comic', 'art/posters/act1_tops.jpg', ['poster', 'roll1']],
    ['title1', 'Act 1 title card', 'The Battle for Tops poster + title', 'art/posters/act1_tops.jpg', ['poster', 'act1']]);
  labRun = (base => function (id) { // eslint-disable-line no-global-assign
    const ev = labFind(id); if (!ev || ev[4][0] !== 'poster') return base.apply(this, arguments);
    const how = ev[4], se = storyEnter;
    ev[4] = ['step', 8]; storyEnter = () => {}; // eslint-disable-line no-global-assign
    try { base.call(this, id); } finally { storyEnter = se; ev[4] = how; } // eslint-disable-line no-global-assign
    state.inv15 = null; state.inv15Done = false;
    if (how[1] === 'roll') return actWheel15(() => startInv15());
    if (how[1] === 'roll1') return Cine.book(() => actRoll1(() => Cine.act(1, () => render())));
    state.posterSeen = 0;
    return Cine.title(1, () => render());
  })(labRun);
}

// ---------- Coconia's reinforcement dock (v159f/g, user) ----------
// The purple dialogue box sits just above the bottom bar: Coconia leans out from behind it, flush with the left edge,
// her line is in the box, and every newcomer of the wave stands on top of the box as a stone, all at once.
// The active one is draggable; grabbing another stone swaps it in (the first goes back in line).
// The camera puts our 3x3 right above the stones.
const COCO_POSE = { 1: 'info', 2: 'present', 3: 'present' }; // wave 1: eyes closed, fingers on her temples (user)
INV15_HELP[1].text = 'Battle has started! Hero, join up with Lt. Golden Dig and Lt. Bruh. You must clear a path to their center!';
coconiaSay = function (text) { // eslint-disable-line no-global-assign
  const g = state.inv15; if (!g) return;
  g.say = { text, pose: COCO_POSE[g.stage] || 'present', at: Date.now(), cam: false };
  Sfx.typeBlip && Sfx.typeBlip();
};
coconiaBye = function () { // eslint-disable-line no-global-assign
  const g = state.inv15; if (g && g.say) { g.say = null; render(); }
  const old = $('i15Coco'); old && old.remove();
  if (document.body.classList.contains('coco-on')) { document.body.classList.remove('coco-on'); document.documentElement.style.scrollSnapType = ''; }
};
const stoneHtml = (h, extra) => `<div class="coco-stone${extra}"><b>${h.nick || h.name}</b><div class="pf-wrap">${portraitHtml(h)}</div></div>`;
lineupHtml = (base => function () { // eslint-disable-line no-global-assign
  const html = base.apply(this, arguments), g = state.inv15;
  if (!g || !g.say || state.fightKind !== 'inv15' || !(placingOn() || g.arrange || (g.queue || []).length)) return html; // v159k: the box stays up between two stones (no flicker) and while you arrange
  const fresh = Date.now() - g.say.at < 500, cur = hero(state.placing);
  const look = k => { const d = HEROES[k]; return { hero: k, name: d.name, level: 1, category: d.category, pawn: d.category !== 'Hero', portrait: Array.isArray(d.portrait) ? d.portrait[0] : d.portrait, hp: 1, maxHp: 1 }; }; // display only: makeMember would bump the pawn counters
  const next = (g.queue || []).map(k => stoneHtml(look(k), `" data-qk="${k}" data-drag="seat`)).join('');
  requestAnimationFrame(() => {
    const c = $('controls'); document.body.style.setProperty('--ctlH', (c ? c.offsetHeight : 0) + 'px');
    if (!g.say || g.say.cam) return; g.say.cam = true;
    setTimeout(() => { // our 3x3 right above the stones (the fight's scroll-snap is off while the dock is up)
      const party = $('party'), top = document.querySelector('.coco-stones');
      if (!party || !top) return;
      document.documentElement.style.scrollSnapType = 'none'; document.body.classList.add('coco-on');
      const d = party.getBoundingClientRect().bottom - (top.getBoundingClientRect().top - 6);
      if (Math.abs(d) > 4) window.scrollBy({ top: d, behavior: 'smooth' });
    }, 80);
  });
  return `<div class="coco-dock${fresh ? ' is-new' : ''}">
    <img class="coco-cut" src="${art(`art/heroes/coconia/${g.say.pose}.png`)}" alt="">
    <div class="coco-box" style="background-image:url(${art('art/battle/dialogue_purple.png')})"><b>Coconia</b><p>${g.say.text}</p></div>
    <div class="coco-stones">${cur && placingOn() ? `<div class="place-seat coco-stone is-active" data-drag="seat"><i>Drop me</i><b>${cur.nick || cur.name}</b><div class="pf-wrap">${portraitHtml(cur)}</div></div>` : ''}${next}</div>
    </div>`;
})(lineupHtml);
// Grabbing a waiting stone: it becomes the one being placed, the current one steps back in line (before the drag starts).
document.addEventListener('pointerdown', e => {
  const st = e.target.closest && e.target.closest('.coco-stone[data-qk]'), g = state.inv15;
  if (!st || !g || !state.placing) return;
  const cur = hero(state.placing), k = st.dataset.qk;
  if (!cur || !(g.queue || []).includes(k)) return;
  state.heroes = state.heroes.filter(h => h.id !== cur.id);
  g.queue = [cur.hero, ...g.queue.filter(x => x !== k)];
  const m = makeMember(k, 1, 'front');
  if (!seat(m, newcomerRow(HEROES[k].role && /Lieutenant|Ranger|Caster|Cleric/.test(HEROES[k].role)))) return;
  state.heroes.push(m); state.placing = m.id;
  st.classList.add('is-active'); delete st.dataset.qk;
}, true);
// The boards still to come: plain 3x3s at the back. No names, no faces: who is in them is a surprise.
inv15QueueHtml = function () { // eslint-disable-line no-global-assign
  const g = inv15(), out = [];
  for (let s = (g.stage || 1) + 1; s <= 3; s++) {
    const used = new Set(inv15Lineup(s).map(([, row, sub, col]) => `${row === 'back' ? 1 + sub : 0}:${col}`));
    out.push(`<div class="i15-q is-blind" data-stage="${s}"><h4>Wave ${s}</h4>
      <div class="i15-qgrid">${[2, 1, 0].map(r => [0, 1, 2].map(c => `<span class="i15-qc${used.has(`${r}:${c}`) ? ' is-foe' : ' is-empty'}">${used.has(`${r}:${c}`) ? '<b>?</b>' : ''}</span>`).join('')).join('')}</div></div>`);
  }
  return out.reverse().join('');
};

// ---------- The Act 1.5 comic (v159g, user's art) ----------
// Played like Act 1's comic, panel by panel, with more energy:
// 1 Yota + Katara on their ship, rocking on the waves; 2 Rika reads a letter; 3 her shocked eye pops in;
// 4 she slams the desk: "WE'RE GETTING ATTACKED?!"; 5 the beach defences, captioned "Defense of LadTown".
// Then Lucia's EMERGENCY call as before. Tap to skip.
const COMIC15 = {
  img: 'art/intro/act15_comic.jpg', ratio: 1086 / 1448,
  p: [
    { clip: '0 0, 100% 0, 100% 36.1%, 0 36.1%', from: 'translateX(-45%)', origin: '50% 18%' },
    { clip: '0 36.1%, 49.4% 36.1%, 49.4% 70.4%, 0 70.4%', from: 'translateX(-40%)', origin: '25% 53%' },
    { clip: '49.4% 36.1%, 100% 36.1%, 100% 70.4%, 49.4% 70.4%', from: 'translateX(45%) scale(1.2)', origin: '75% 53%' },
    { clip: '0 70.4%, 100% 70.4%, 100% 100%, 0 100%', from: 'translateY(35%)', origin: '50% 86%' },
  ],
};
function comic15(then) {
  if (INSTANT || reduced()) return then();
  const root = document.createElement('div'); root.className = 'cine is-comic c15';
  const c = COMIC15;
  root.innerHTML = `<div class="comic-stage" style="--ratio:${c.ratio}">
      ${c.p.map((p, i) => `<div class="comic-panel c15-p${i}" style="clip-path:polygon(${p.clip});opacity:0"><img src="${art(c.img)}" alt="" style="transform-origin:${p.origin}"></div>`).join('')}
      <img class="c15-eye" src="${art('art/intro/act15_eye.png')}" alt="">
      <div class="c15-burst"><svg viewBox="0 0 100 100">${Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2, r1 = 30 + (i % 3) * 4, r2 = 48 + (i % 2) * 4; return `<line x1="${50 + Math.cos(a) * r1}" y1="${50 + Math.sin(a) * r1}" x2="${50 + Math.cos(a) * r2}" y2="${50 + Math.sin(a) * r2}"/>`; }).join('')}</svg></div>
      <div class="c15-shout"><svg viewBox="0 0 200 120" preserveAspectRatio="none"><polygon points="${Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, r = i % 2 ? .78 : 1; return `${100 + Math.cos(a) * 96 * r},${60 + Math.sin(a) * 56 * r}`; }).join(' ')}"/></svg><b>WE'RE GETTING<br>ATTACKED?!</b></div>
      <div class="comic-caption c15-cap">Defense of LadTown</div>
    </div><div class="cine-skip">Tap to skip</div>`;
  document.body.appendChild(root);
  const q = s => root.querySelector(s), P = [...root.querySelectorAll('.comic-panel')], T = [];
  let over = false;
  const at = (ms, f) => T.push(setTimeout(() => { if (!over) f(); }, ms));
  const go = (e, f, o) => e.animate(f, { fill: 'both', easing: 'cubic-bezier(.2,.8,.2,1)', ...o });
  const snd = n => Sfx[n] && Sfx[n]();
  const shake = (px = 6) => go(q('.comic-stage'), [{ transform: 'none' }, { transform: `translate(${-px}px,${px * .6}px)` }, { transform: `translate(${px}px,${-px * .5}px)` }, { transform: `translate(${-px * .5}px,${px * .3}px)` }, { transform: 'none' }], { duration: 320, fill: 'none', easing: 'ease-out' });
  const reveal = (i, ms = 650) => go(P[i], [{ opacity: 0, transform: c.p[i].from, filter: 'brightness(2.4)' }, { opacity: 1, transform: 'none', filter: 'brightness(1)' }], { duration: ms });
  const end = () => {
    if (over) return; over = true; T.forEach(clearTimeout);
    then(); // Lucia's scene builds under the comic while it fades: nothing else shows in between
    root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }).finished.then(() => root.remove());
  };
  root.addEventListener('click', end);
  // 1: the ship rides the waves
  at(200, () => { snd('panel'); reveal(0, 800);
    P[0].firstChild.animate([{ transform: 'scale(1.035) translate(0,0) rotate(0deg)' }, { transform: 'scale(1.035) translate(0,-.7%) rotate(.6deg)' }, { transform: 'scale(1.035) translate(0,.5%) rotate(-.5deg)' }, { transform: 'scale(1.035) translate(0,0) rotate(0deg)' }], { duration: 3200, iterations: Infinity, easing: 'ease-in-out' });
    snd('whoosh'); });
  // 2: Rika reads
  at(2600, () => { snd('panel'); reveal(1); P[1].firstChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }], { duration: 2600, fill: 'both', easing: 'ease-in-out' }); });
  // 3: her eye pops in, shocked
  at(4300, () => {
    const e = q('.c15-eye'); snd('shock');
    go(e, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(2.2) rotate(-8deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(.94) rotate(2deg)', offset: .7 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(0deg)' }], { duration: 380 });
    e.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.25)' }], { duration: 160, iterations: 6, direction: 'alternate', delay: 380 });
    shake(5);
  });
  // 4: she slams the desk and shouts
  at(5900, () => {
    const e = q('.c15-eye');
    go(e, [{ opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.4) rotate(12deg)' }], { duration: 260, easing: 'ease-in' });
    snd('panel'); reveal(2, 360); shake(9); snd('shock');
    const b = q('.c15-burst'); go(b, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 260, delay: 150 });
    b.firstChild.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.1)', opacity: .65 }], { duration: 260, iterations: Infinity, direction: 'alternate', delay: 420 });
    const s = q('.c15-shout');
    go(s, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.2) rotate(-10deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.12) rotate(3deg)', offset: .65 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-2deg)' }], { duration: 420, delay: 260, easing: 'cubic-bezier(.2,1.4,.4,1)' });
    s.animate([{ transform: 'translate(-50%,-50%) rotate(-2deg)' }, { transform: 'translate(calc(-50% + 2px),calc(-50% - 1px)) rotate(-1deg)' }], { duration: 90, iterations: 16, direction: 'alternate', delay: 700 });
  });
  // 5: the beach defences, captioned
  at(8600, () => {
    snd('panel'); reveal(3, 800);
    P[3].firstChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }], { duration: 4200, fill: 'both', easing: 'ease-in-out' });
    go(q('.c15-cap'), [{ opacity: 0, transform: 'translateY(-14px) rotate(-2deg)' }, { opacity: 1, transform: 'rotate(-2deg)' }], { duration: 450, delay: 500 });
  });
  at(12400, end);
}
inv15Intro = function (then) { // eslint-disable-line no-global-assign
  // nothing from an earlier scene (Aelita's Typhoon in the Test Lab) may show under the comic or before Lucia
  const sn = $('snoopo'); if (sn && !state.tycine) { sn.className = 'snoopo'; sn.innerHTML = ''; document.body.classList.remove('snoopo-on'); }
  if (state.tycine) { state.tycine = null; sn.className = 'snoopo'; sn.innerHTML = ''; document.body.classList.remove('snoopo-on'); }
  comic15(then);
};

// ---------- v159h (user): Lucia's call on its own, then the opening of wave 1 ----------
// Lucia's EMERGENCY call: no Red Light District behind her, only Lucia. The SGE girls answer "By the LADS!" with a
// flash and a screen shake, and it goes straight into the battle.
TYPHON.who.sge = { name: 'The SGE', color: '#2f6ad0' };
TYPHON.inv15 = [
  ['lu', 'Calling all SGE members. Gather all fighters and troops at the beach. Incoming army.', { art: 'art/heroes/lucianancia/art.jpg', fx: 'emergency' }],
  ['sge', 'By the LADS!', { fx: 'sgeLads' }],
];
tyFx = (base => function (fx) { // eslint-disable-line no-global-assign
  if (fx !== 'sgeLads') return base.apply(this, arguments);
  base.call(this, 'sgeFaces');
  const el = $('snoopo'); el.classList.remove('is-shake'); void el.offsetWidth; el.classList.add('is-shake');
  Sfx.shock && Sfx.shock();
  setTimeout(() => { el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash'); }, 260);
})(tyFx);
tyNext = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments), s = state.tycine;
  if (s && s.stage === 'inv15' && s.i === s.lines.length - 1 && !INSTANT) { clearTimeout(s.t2); s.t2 = setTimeout(() => state.tycine === s && tyLeave(), 1500); } // the shout, then into battle
  return r;
})(tyNext);

// Wave 1 opens with no enemies on the field: Coconia speaks, the stones wait on her box, and the camera pans over
// the 3 waves (the next two at the back, this one veiled), then down to our 3x3 right above the stones.
// Once every stone is placed, the veil lifts and the enemies roll as usual.
function inv15CamToStones(smooth = true) {
  const party = $('party'), top = document.querySelector('.coco-stones');
  if (!party || !top) return;
  document.documentElement.style.scrollSnapType = 'none'; document.body.classList.add('coco-on');
  const d = party.getBoundingClientRect().bottom - (top.getBoundingClientRect().top - 6);
  if (Math.abs(d) > 4) window.scrollBy({ top: d, behavior: smooth ? 'smooth' : 'auto' });
}
animateRoll = (base => function (phases) { // eslint-disable-line no-global-assign
  const g = state.inv15;
  const foes = !state.ourRoll && (phases || []).some(p => p.units && p.units.some(u => state.monsters.includes(u)));
  if (INSTANT || !foes || !g || state.fightKind !== 'inv15' || g.stage !== 1 || !g.openPending) return base.apply(this, arguments);
  g.openPending = false; g.held = { args: arguments, intro: fs149.intro }; fs149.intro = false;
  document.body.classList.add('i15-veil');
  inv15Opening();
})(animateRoll);
// Paced for a first-time player (v159i/j, user): the camera tours first, with nobody on screen: it glides slowly up to
// the waves at sea, holds, comes down to wave 1 (still veiled), holds, and comes home to our 3x3. Only then Coconia
// slides in from the left with the stones, and the camera settles our 3x3 right above them. A caption says what
// you're looking at. A tap during the tour skips to Coconia.
function inv15Opening() {
  const g = state.inv15, h = INV15_HELP[1], owned = ownedKeys();
  g.queue = h.who.filter(k => !owned.has(k) && !g.offered.includes(k));
  g.offered.push(...g.queue);
  if (!g.queue.length) return inv15Release();
  document.documentElement.style.scrollSnapType = 'none'; document.body.classList.add('coco-on');
  g.panCancel = false; g.touring = true; document.body.classList.add('i15-tour');
  const T = g.panT = [], at = (ms, f) => T.push(setTimeout(() => { if (!g.panCancel && state.inv15 === g) f(); }, ms));
  const glide = (top, ms) => new Promise(r => {
    const s0 = window.scrollY, d = Math.max(0, top) - s0, t0 = performance.now();
    const step = t => { if (g.panCancel) return r(); const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; window.scrollTo(0, s0 + d * e); if (k < 1) requestAnimationFrame(step); else r(); };
    requestAnimationFrame(step);
  });
  const q = $('i15Queue'), mo = $('monsters'), party = $('party');
  at(600, async () => {
    inv15Chip('What\'s coming…');
    await glide(q ? docTop(q) - 50 : 0, 2600); if (g.panCancel) return;
    inv15Chip('Waves 2 and 3 wait at sea');
    at(2200, async () => {
      inv15Chip('Wave 1 · landing now');
      await glide(mo ? docTop(mo) - 70 : 0, 2000); if (g.panCancel) return;
      at(2000, async () => {
        inv15Chip(null);
        await glide(party ? docTop(party) + party.offsetHeight - window.innerHeight * .5 : window.scrollY, 1800); if (g.panCancel) return;
        inv15CocoIn();
      });
    });
  });
}
function inv15CocoIn() {
  const g = state.inv15; if (!g || !g.touring) return;
  g.touring = false; g.panCancel = true; (g.panT || []).forEach(clearTimeout); document.body.classList.remove('i15-tour');
  coconiaSay(INV15_HELP[1].text); g.say.cam = true;
  inv15PlaceNext();
  setTimeout(() => { inv15CamToStones(true); g.homeY = window.scrollY; }, 150);
}
function inv15Chip(text) {
  let c = $('i15Chip');
  if (!text) { if (c) { c.classList.add('is-out'); setTimeout(() => c.remove(), 400); } return; }
  if (!c) { c = document.createElement('div'); c.id = 'i15Chip'; c.className = 'i15-chip'; document.body.appendChild(c); }
  c.classList.remove('is-out'); c.textContent = text;
  c.animate([{ opacity: 0, transform: 'translate(-50%, -8px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], { duration: 350, easing: 'ease-out' });
}
// a tap during the tour skips to Coconia
document.addEventListener('pointerdown', () => { const g = state.inv15; if (g && g.touring) { inv15Chip(null); inv15CocoIn(); } }, true);
function inv15Release() {
  const g = state.inv15, held = g && g.held; if (!held) return;
  g.held = null; g.panCancel = true; (g.panT || []).forEach(clearTimeout); g.panT = null;
  document.body.classList.remove('coco-away'); inv15Chip(null);
  document.body.classList.remove('i15-veil');
  fs149.intro = held.intro;
  animateRoll.apply(null, held.args);
}
coconiaBye = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments), g = state.inv15;
  if (g && g.held) setTimeout(inv15Release, 250);
  return r;
})(coconiaBye);
// wave 1's usual call is replaced by the opening; waves 2 and 3 keep it
inv15Help = (base => function (stage) { // eslint-disable-line no-global-assign
  const g = state.inv15;
  if (stage === 1 && g && (g.openPending || g.held || g.say)) return;
  return base.apply(this, arguments);
})(inv15Help);
inv15Fight = (base => function (stage) { // eslint-disable-line no-global-assign
  if (state.inv15 && stage === 1 && !INSTANT) state.inv15.openPending = true;
  return base.apply(this, arguments);
})(inv15Fight);

// ---------- v159k/m (user): drop, shuffle, Ready ----------
// v159m (user): no separate arrange step. While Coconia's call is up, the same 3x3 stays on screen: you drop the
// stones and move anyone anywhere (no one-step rule), before and after the last stone. She says nothing new, no
// chips. The bar is one "Ready" button the whole time (Ready drops any stones left, checks the formation, starts).
const i15Free = () => { const g = state.inv15; return !!(g && g.say && state.fightKind === 'inv15' && state.screen === 'battle' && !state.auto && !INSTANT); };
coconiaBye = (base => function () { // eslint-disable-line no-global-assign
  const g = state.inv15;
  if (g && !g.byeOk && i15Free()) { g.arrange = true; inv15Chip(null); return render(); } // last stone down: nothing changes on screen
  return base.apply(this, arguments);
})(coconiaBye);
function inv15Ready() {
  const g = state.inv15; if (!g) return;
  if (state.placing) { g.readyNow = true; return placeKeep(); } // stones still waiting: drop them all, then go
  if (formationProblem()) { state.warn = formationProblem(); Sfx.cancel && Sfx.cancel(); return render(); }
  g.arrange = false; g.readyNow = false; g.byeOk = true; state.warn = null;
  state.heroes.forEach(h => { h.moved = false; });
  inv15Chip(null); Sfx.select && Sfx.select();
  coconiaBye(); g.byeOk = false;
}
inv15PlaceNext = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments), g = state.inv15;
  if (g && g.readyNow) { if (state.placing) setTimeout(() => state.placing && placeKeep(), 60); else if (g.arrange) setTimeout(inv15Ready, 60); }
  return r;
})(inv15PlaceNext);
// free moves for the whole call: any square, swaps allowed, no one-step rule; Ready checks the formation.
// (Not by faking the 'formation' phase: its render throws the camera to the top.)
function i15Move(id, row, pos) {
  const h = hero(id); if (!h) return render();
  if (pos === 'any') { if (h.row === row) return render(); pos = freePos(row); if (pos == null) return render(); }
  if (h.row === row && h.pos === pos) return render();
  const other = memberAt(row, pos);
  if (other) { other.row = h.row; other.pos = h.pos; }
  h.row = row; h.pos = pos; state.warn = null;
  render(); flash(h.id, 'is-placed');
}
moveTo = (base => function (id, row, pos) { // eslint-disable-line no-global-assign
  if (!i15Free() || state.placing) return base.apply(this, arguments);
  return i15Move(id, row, pos);
})(moveTo);
// the game holds everyone still while a newcomer waits; here you may shuffle the others between drops
window.addEventListener('pointerup', () => {
  const d = drag;
  if (!d || !d.ghost || !i15Free() || !placingOn() || d.id === 'seat' || /^(it|tm|slot):/.test(d.id) || !hero(d.id)) return;
  drag = null; dropGhosts(); dragEndAt = performance.now();
  if (!d.cell || d.cell === 'trash') return render();
  const [row, pos] = d.cell.split(':'); i15Move(d.id, row, pos === 'any' ? 'any' : Number(pos));
}, true);
const i15ReadyBtn = () => `<div class="btns place-btns i15-ready-bar"><button class="btn primary i15-ready" data-i15ready="1">${icon('swords')}<span class="sh-l">Ready</span></button></div>`;
controlsHtml = (base => function () { // eslint-disable-line no-global-assign
  const html = base.apply(this, arguments);
  if (!i15Free()) return html;
  return `${state.warn ? `<p class="hint"><span class="warn">${state.warn}</span></p>` : ''}${i15ReadyBtn()}`; // the same bar while dropping and after
})(controlsHtml);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-i15ready]'); if (!b) return; e.stopPropagation(); e.preventDefault(); inv15Ready(); }, true);
// our tokens are draggable for the whole call; only the drag handle is added, the tokens look exactly as they do
heroHtml = (base => function (h) { // eslint-disable-line no-global-assign
  const html = base.apply(this, arguments);
  if (!i15Free() || !h || h.dead || /data-drag=/.test(html.slice(0, 400))) return html;
  return html.replace(/^(\s*<div )/, `$1data-drag="${h.id}" data-cell="${h.row}:${h.pos}" `);
})(heroHtml);

// ---------- v159m (user): the Collection's Aquitar group was missing people ----------
(() => {
  const aq = COLLECTIVES.find(c => c.id === 'aquitar'), sge = COLLECTIVES.find(c => c.id === 'sge');
  if (aq) {
    aq.sub = 'Spies, the landing, the invasion';
    aq.note = 'Karibo and the spies in Act 1, the beach landing, and the Act 1.5 invasion: Kitan, Katara and Yota\'s fleet. Karibo can join you if you beat the spies.';
    aq.foes = ['Yota Nua', 'Kitan', 'Katara', 'Lala Langie', 'Karibo', 'Karibo II', 'Aquitar Warrior', 'Aquitar Archer'];
    aq.pawns = ['lalalangie', 'karibo'];
  }
  if (sge) sge.pawns = sge.pawns.concat(['ltgoldendig', 'ltbruh', 'ltsmacker'].filter(k => HEROES[k] && !sge.pawns.includes(k))); // Coconia's lieutenants fight beside the SGE
})();

// ---------- v159n (user): the foes are revealed ON their "?" stones, smoothly; waves 2 and 3 come in smoothly ----------
// Each "?" stone flips over edge-on and the foe flips in where it stood (staggered, with a knock). Only transforms
// and opacity animate (no layout), and nothing re-renders mid-flip.
function inv15Reveal(done) {
  const mo = $('monsters');
  const els = mo ? [...mo.querySelectorAll('.monster:not(.is-phasing)')] : [];
  if (INSTANT || !els.length) { document.body.classList.remove('i15-veil', 'i15-revealing'); return done && done(); }
  // the camera puts the foes in view first
  const top = mo.getBoundingClientRect().top, ctl = ($('controls') || {}).offsetHeight || 0;
  const inView = top > 30 && mo.getBoundingClientRect().bottom < innerHeight - ctl - 10;
  if (!inView) window.scrollTo({ top: Math.max(0, scrollY + top - 96), behavior: 'smooth' });
  setTimeout(() => {
    const order = els.map(el => ({ el, r: el.getBoundingClientRect() })).sort((a, b) => (b.r.top - a.r.top) || (a.r.left - b.r.left)); // front row first, left to right
    const covers = order.map(({ el }) => {
      const c = document.createElement('div'); c.className = 'i15-cover'; c._id = el.dataset.id;
      document.body.appendChild(c); return c;
    });
    // fixed covers that follow their stones every frame (the page may still settle under them)
    let live = true;
    const follow = () => {
      if (!live) return;
      for (const c of covers) {
        const el = document.querySelector(`#monsters .monster[data-id="${c._id}"]`); if (!el) continue;
        const r = el.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight; // the centre holds while it flips; the size from layout
        Object.assign(c.style, { left: (r.left + r.right - w) / 2 + 'px', top: (r.top + r.bottom - h) / 2 + 'px', width: w + 'px', height: h + 'px' });
      }
      requestAnimationFrame(follow);
    };
    follow();
    document.body.classList.add('i15-revealing'); document.body.classList.remove('i15-veil'); // the real stones are under the covers now
    const step = 150, flip = 210;
    order.forEach(({ el }, i) => {
      const d = 120 + i * step;
      covers[i].animate([{ transform: 'perspective(700px) rotateY(0)', filter: 'brightness(1)' }, { transform: 'perspective(700px) rotateY(90deg)', filter: 'brightness(1.8)' }],
        { duration: flip, delay: d, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' });
      el.animate([{ transform: 'perspective(700px) rotateY(-90deg)', filter: 'brightness(2.6)' }, { transform: 'perspective(700px) rotateY(8deg)', filter: 'brightness(1.4)', offset: .7 }, { transform: 'none', filter: 'none' }],
        { duration: 340, delay: d + flip, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
      setTimeout(() => { Sfx.knock && Sfx.knock(.7); }, d + flip);
    });
    const total = 120 + (order.length - 1) * step + flip + 340;
    setTimeout(() => { live = false; covers.forEach(c => c.remove()); }, total + 30);
    setTimeout(() => { document.body.classList.remove('i15-revealing'); done && done(); }, total + 260);
  }, inView ? 60 : 650);
}
// wave 1: the roll waits for the reveal
inv15Release = function () { // eslint-disable-line no-global-assign
  const g = state.inv15, held = g && g.held; if (!held) return;
  g.held = null; g.panCancel = true; (g.panT || []).forEach(clearTimeout); g.panT = null;
  document.body.classList.remove('coco-away'); inv15Chip(null);
  inv15Reveal(() => { fs149.intro = held.intro; animateRoll.apply(null, held.args); });
};
// waves 2 and 3: the waiting board glides down onto the field as "?" stones, then they flip like wave 1
animateRoll = (base => function () { // eslint-disable-line no-global-assign
  const g = state.inv15;
  const foes = !state.ourRoll && state.monsters.length && arguments[0] && [].some.call(arguments[0], p => p.units && p.units.some(u => state.monsters.includes(u)));
  if (!g || !g.revealNext || !foes || INSTANT) return base.apply(this, arguments);
  const args = arguments, stage = g.revealNext; g.revealNext = 0;
  inv15Reveal(() => { if (!document.body.classList.contains('coco-on')) document.documentElement.style.scrollSnapType = ''; base.apply(this, args); setTimeout(() => inv15Help(stage), 900); });
})(animateRoll);
inv15Next = function () { // eslint-disable-line no-global-assign
  const g = state.inv15; g.moving = true;
  state.selected = null; state.phase = 'wave'; state.anim = true;
  const nextStage = g.stage + 1, heal = INV15.heal[g.stage] || 2;
  log(`Wave ${g.stage} is down. The field is cleansed and everyone heals ${heal}.`);
  const q = $('i15Queue'), b = q && q.querySelector('.i15-q[data-stage="' + nextStage + '"]'), mo = $('monsters');
  const swap = (landY) => {
    const landV = landY == null ? null : landY - scrollY; // where the board landed on screen
    noteFallenFoes(); buryDead();
    state.zones = {}; state.pzones = {}; state.charmSpots = {}; state.hits = {}; state.heals = {};
    for (const h of state.heroes) {
      h.roll = null; h.shield = 0; h.used = false; h.burn = 0; h.weaken = 0; h.dampen = 0; h.tox = 0; h.stun = 0; h.stunned = false; h.silence = 0; h.kitanT = null;
      const got = Math.min(heal, h.maxHp - h.hp); h.hp += got; if (got) state.heals[h.id] = got;
    }
    g.stage = nextStage; state.monsters = []; inv15Monsters(nextStage);
    state.turn = 1; g.moving = false; state.anim = false; Tray.clear();
    if (!INSTANT) { g.revealNext = nextStage; document.body.classList.add('i15-veil'); }
    render();
    // the board above shrinks by one wave: keep the new stones exactly where the gliding board landed (no jump)
    const hold = () => { const m2 = $('monsters'); if (m2 && landV != null) { const dy = m2.getBoundingClientRect().top - landV; if (Math.abs(dy) > 1) window.scrollBy({ top: dy, behavior: 'auto' }); } };
    const tEnd = performance.now() + 900; hold(); const pin = () => { hold(); if (performance.now() < tEnd) requestAnimationFrame(pin); }; requestAnimationFrame(pin); // the queue above re-lays out over the next frames
    $('i15Fly') && $('i15Fly').remove();
    startTurn(); render();
    if (INSTANT) inv15Help(nextStage);
  };
  if (INSTANT) return swap(null);
  render();
  if (!q || !b || !mo) return setTimeout(() => swap(null), 400);
  // 1) the camera glides up to the waiting board (our own easing: the browser's smooth scroll whips over long distances)
  i15Glide(Math.max(0, scrollY + b.getBoundingClientRect().top - 64), 900);
  setTimeout(() => {
    // 2) a copy of the board glides down onto the field (one uniform scale, no stretching) and the camera rides along
    const a = b.getBoundingClientRect(), grid = b.querySelector('.i15-qgrid') || b, ga = grid.getBoundingClientRect();
    const mo2 = $('monsters'), z = mo2.getBoundingClientRect(), y0 = scrollY;
    const fly = b.cloneNode(true); fly.id = 'i15Fly'; fly.classList.add('i15-fly');
    Object.assign(fly.style, { left: a.left + scrollX + 'px', top: a.top + y0 + 'px', width: a.width + 'px' });
    document.body.appendChild(fly); b.style.visibility = 'hidden';
    const k = z.width / ga.width, tx = z.left - a.left - (ga.left - a.left) * k, ty = z.top - a.top - (ga.top - a.top) * k;
    const landPage = z.top + y0, y1 = Math.max(0, landPage - 96); // the camera ends with the new wave near the top, our team below
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, dur = 1250, t0 = performance.now();
    document.documentElement.style.scrollSnapType = 'none';
    Sfx.whoosh && Sfx.whoosh();
    const tick = now => {
      const t = Math.min(1, (now - t0) / dur), e = ease(t);
      fly.style.transform = `translate(${tx * e}px, ${ty * e}px) scale(${1 + (k - 1) * e})`;
      window.scrollTo(0, y0 + (y1 - y0) * e);
      if (t < 1) return requestAnimationFrame(tick);
      Sfx.knock && Sfx.knock(1);
      swap(landPage); // snap stays off until the stones have flipped (a snap here would yank the camera)
    };
    requestAnimationFrame(tick);
  }, 1050);
};
function i15Glide(y1, dur) {
  const y0 = scrollY, t0 = performance.now(), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  document.documentElement.style.scrollSnapType = 'none';
  const tick = now => { const t = Math.min(1, (now - t0) / dur); window.scrollTo(0, y0 + (y1 - y0) * ease(t)); if (t < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

// ---------- v159o (user): areas and poison can be aimed at an Untargetable square; they just skip whoever hides there ----------
// "Poison and AOE should work on untargetable squares. They just won't hit whoever is standing on it that turn."
const heroAreaRoll = r => !!r && (r.action === 'Poison' || !!r.area || !!r.kraken || sideTags(r).includes('all') || sideTags(r).includes('column'));
canReach = (base => function (h, m) { // eslint-disable-line no-global-assign
  if (h && m && m.hp > 0 && h.roll && foeHiding(m) && heroAreaRoll(h.roll) && !outOfReach(h)) {
    if (h.roll.action === 'Poison') return true; // a vial goes anywhere
    return isRanged(h.roll) || arenaVs() || sideTags(h.roll).includes('targeted') || foeIsFront(m); // a melee area still needs an open square
  }
  return base.apply(this, arguments);
})(canReach);
areaFoes = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  return r ? r.filter(x => !foeHiding(x)) : r; // the hidden one is skipped this turn
})(areaFoes);
// a column (spear) skips the hidden one too
columnOf = (base => function () { return base.apply(this, arguments).filter(x => !foeHiding(x)); })(columnOf); // eslint-disable-line no-global-assign
// a plain single hit never lands on a hidden foe, even if it was tapped as an area's anchor
hitMonster = (base => function (mid, viaLane) { // eslint-disable-line no-global-assign
  const m = state.monsters.find(x => x.id === mid), h = hero(state.selected);
  if (m && h && h.roll && foeHiding(m) && h.roll.action !== 'Poison' && !areaFoes(m, h.roll) && !(colAttack(h) || sideTags(h.roll).includes('column') || h.rage)) return;
  return base.apply(this, arguments);
})(hitMonster);
// end-of-turn clouds skip whoever is hidden / untargetable that turn (the cloud stays for next turn)
cloudMonsters = (base => function () { // eslint-disable-line no-global-assign
  const z = state.zones || {}, keep = {};
  for (const m of livingMonsters().filter(foeHiding)) { const k = cellKey(m); if (z[k]) { keep[k] = z[k]; z[k] = 0; } }
  try { return base.apply(this, arguments); } finally { Object.assign(z, keep); }
})(cloudMonsters);
pzoneTick = (base => async function () { // eslint-disable-line no-global-assign
  const z = state.pzones || {}, keep = {};
  for (const h of livingHeroes().filter(x => x.untargetable)) { const k = `${h.row}:${h.pos}`; if (z[k]) { keep[k] = z[k]; z[k] = 0; } }
  try { return await base.apply(this, arguments); } finally { Object.assign(z, keep); }
})(pzoneTick);

// ---------- v159o (user): a hero who hits the Stentor button (Steve, Regicide, Thermodynamics) really suits up ----------
// The cinematic only knew monster cards, so a hero's ult skipped it, and the token never changed.
// Now: the full cinematic from their own card art, and the Stentor L2 suit on their token until the suit comes off.
const heroSuitLook = u => !!u && !!u.hero && !u.foe && !!u.hsuit && u.hsuit.fight === state.fight && (state.turn || 0) <= u.hsuit.to;
heroSuit = (base => function (h) { // eslint-disable-line no-global-assign
  const k = h && h.name ? h.name.toLowerCase() : '', had = k in MONSTER_CARDS, d = h && HEROES[h.hero];
  if (h && !had && d && d.card) MONSTER_CARDS[k] = d.card; // the cinematic starts from their own card art
  const r = base.apply(this, arguments);
  if (h && !had) setTimeout(() => { delete MONSTER_CARDS[k]; }, 8000);
  return r;
})(heroSuit);
portraitHtml = (base => function (u) { // eslint-disable-line no-global-assign
  if (!heroSuitLook(u)) return base.apply(this, arguments);
  return base.apply(this, [{ ...u, portrait: STENTOR_SUIT.portrait }, ...[].slice.call(arguments, 1)]);
})(portraitHtml);
