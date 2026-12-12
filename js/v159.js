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
  const order = [o.key, 'lock1', 'lock2', o.key, 'lock3', 'lock1', 'lock2', 'lock3'];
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

// ---------- Coconia's reinforcement dock (v159f, user) ----------
// The purple dialogue box sits just above the bottom bar: Coconia leans out from behind it (her cut-out pose),
// her line is in the box, and the newcomer's stone sits on top of the box, ready to drag onto the board or the trash.
const COCO_POSE = { 1: 'present', 2: 'info', 3: 'info' };
coconiaSay = function (text) { // eslint-disable-line no-global-assign
  const g = state.inv15; if (!g) return;
  g.say = { text, pose: COCO_POSE[g.stage] || 'info', at: Date.now() };
  Sfx.typeBlip && Sfx.typeBlip();
};
coconiaBye = function () { // eslint-disable-line no-global-assign
  const g = state.inv15; if (g && g.say) { g.say = null; render(); }
  const old = $('i15Coco'); old && old.remove();
};
lineupHtml = (base => function () { // eslint-disable-line no-global-assign
  const html = base.apply(this, arguments), g = state.inv15;
  if (!g || !g.say || state.fightKind !== 'inv15' || !placingOn()) return html;
  const fresh = Date.now() - g.say.at < 500;
  requestAnimationFrame(() => { const c = $('controls'); document.body.style.setProperty('--ctlH', (c ? c.offsetHeight : 0) + 'px'); });
  return `<div class="coco-dock${fresh ? ' is-new' : ''}">
    <img class="coco-cut" src="${art(`art/heroes/coconia/${g.say.pose}.png`)}" alt="">
    <div class="coco-box" style="background-image:url(${art('art/battle/dialogue_purple.png')})"><b>Coconia</b><p>${g.say.text}</p></div>
    ${html}</div>`;
})(lineupHtml);
