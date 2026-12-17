// v188 (user, Dec 17): Act 2, "The Red Queen".
// - Its poster rolls with the other acts' posters and lands, with the same title slam as Act 1 (red/gold/purple title).
// - Its comic plays panel by panel (caption, the queen's thoughts, reactions with sounds): "They put me in here..." /
//   "Started a war..." / "Help...".
// - The hub is the Euler screen with Blizhard (7 mood portraits). Her special pawn joins if you don't have her yet.
// - An act-wide clock: 40 turns (about 5 a battle, 7 battles) before the war starts. Out of turns = the run is lost.
// Not in yet (the user sends them next): Act 2's events, bosses, scenes and its own monsters. Until then the
// route is 7 fights (5 small, mid boss, boss) and the fights borrow Act 1's crews and bosses (placeholder).

const ACT2 = { turns: 40, pawn: 'blizhard' }; // turns: the user's budget (Dec 17: "40 turn timer"); v189 reads it as A2_CFG.limit

// ---------- the act ----------
ACTS.push({ act: 2, area: 'Actia Island', subtitle: 'The Red Queen', bg: 'jungle', music: null, midBoss: 'Act 1 mid boss', boss: 'Act 1 boss' });
PANOS[2] = 'art/pano/act2.jpg'; // placeholder: the castle band of the comic's last panel, until the user's own strip comes in
ACT_POSTERS[2] = { img: 'art/posters/act2_redqueen.jpg', kicker: 'Act II', lines: ['The Red', 'Queen'], theme: 'redqueen', foot: 'Locked Archipelago · Actia Island' };

// Route (v189, user's timer spec): 7 eligible encounters, then the deadline battle at Protagonia (the 'Boss' slot).
// Encounter 1 is the beach fight, before Blizhard. Until the user's Act 2 events come in, all 7 are battles.
buildRoute = (base => function () { // eslint-disable-line no-global-assign
  if (state.act === 2) { state.pool = []; return ['Fight', 'Fight', 'Fight', 'Mid boss', 'Fight', 'Fight', 'Fight', 'Boss']; }
  return base.apply(this, arguments);
})(buildRoute);
// Act 2 has no monsters of its own yet: its fights borrow Act 1's crews and bosses.
pickMonsters = (base => function () { // eslint-disable-line no-global-assign
  if (state.act !== 2) return base.apply(this, arguments);
  state.act = 1;
  try { return base.apply(this, arguments); } finally { state.act = 2; }
})(pickMonsters);

// ---------- the start: poster roll > comic > Blizhard ----------
const A2 = { skipIntro: false };
// The act opens: poster roll > comic > straight into the beach fight (user, Dec 17: "First event will be a beach fight.
// Even before you talk to Blizhard."). Blizhard's scene opens when you come back from it (toMap below).
startAct = (base => function () { // eslint-disable-line no-global-assign
  if (state.act !== 2) return base.apply(this, arguments);
  if (!A2.skipIntro && !INSTANT && state.posterSeen !== 2) {
    return posterRoll({ key: 2, order: [2, 1, 'lock1', 'inv15', 2, 'lock2', 1, 'inv15'], small: state.inv15Done ? 'Act 1.5 complete' : 'Act 1 complete', big: 'Rolling the next act',
      lock: 'A sealed act', then: () => { state.posterSeen = 2; startAct(); } });
  }
  state.a2 = a2New(); // a new Act 2 run: a fresh turn ledger (v189)
  state.a2.metBliz = false;
  const oas = openActStart, has = Cine.has, title = Cine.title;
  openActStart = () => { state.actStart = null; }; // eslint-disable-line no-global-assign
  if (A2.skipIntro) { Cine.has = () => false; Cine.title = (n, done) => done && done(); } // Test Lab: no comic, no title
  A2.beachNext = true;
  try { base.apply(this, arguments); } finally { openActStart = oas; Cine.has = has; Cine.title = title; } // eslint-disable-line no-global-assign
  if (!state.cine) a2Beach();
})(startAct);
// After the intro: the beach fight (route step 0) starts by itself.
function a2Beach() {
  if (!A2.beachNext || state.act !== 2 || state.step !== 0) return;
  A2.beachNext = false;
  enterNode(0);
}
fightBoard = (base => function () { return state.act === 2 && state.step === 0 && state.fightKind === 'fight' ? 'beach' : base.apply(this, arguments); })(fightBoard); // eslint-disable-line no-global-assign
// Back from the beach: Blizhard's scene (once).
toMap = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  if (state.act === 2 && state.a2 && !state.a2.metBliz && state.step === 1 && !state.testMode) { state.a2.metBliz = true; state.cine = false; openScene('start'); }
  return out;
})(toMap);

ACT_SCENES[2] = {
  who: 'Blizhard',
  pics: { calm: 'art/cards/bliz_calm.jpg', angry: 'art/cards/bliz_angry.jpg', bored: 'art/cards/bliz_bored.jpg', sigh: 'art/cards/bliz_sigh.jpg',
    sad: 'art/cards/bliz_sad.jpg', flustered: 'art/cards/bliz_flustered.jpg', smile: 'art/cards/bliz_smile.jpg' },
  scenes: {
    start: { // the user's lines (Dec 17): "a little bit angrily, quickly"
      kicker: 'Blizhard Hub · Actia Island', title: 'The Red Queen', then: 'fight',
      beats: [
        { mood: 'angry', text: 'I have to say, I hate it here.', hold: 1300 },
        { mood: 'sigh', text: 'We are here to investigate the Red Queen.', hold: 1500 },
        { mood: 'angry', text: 'We have a time limit before the war starts...[pause] get there fast.', show: 'bliz', wait: 'button', button: 'Get going' },
      ],
    },
  },
};
// Her table: Blizhard's pawn card (or "already with you") and the war clock.
const hasBliz = () => state.heroes.some(h => h.hero === ACT2.pawn && !h.dead && h.hp > 0) || (state.dock || []).some(h => h.hero === ACT2.pawn);
function blizGiftHtml(joins) {
  const d = HEROES[ACT2.pawn], lv = d && d.levels[1];
  const card = joins && lv ? `<button class="evs-guard" style="--i:0" data-action="viewHero" data-id="${ACT2.pawn}">
      <i class="evs-new">NEW</i><span class="evs-gpic"><img src="${art(d.portrait)}" alt=""></span>
      <b>${d.name}</b><span class="evs-grole">${d.role} · SGE special</span>
      <span class="evs-gdice">${lv.sides.map(sd => faceHtml(sd, 'mini', '', d.dieStyle)).join('')}</span>${hearts(lv.hp, lv.hp)}</button>`
    : `<div class="a2-have">Blizhard is already in your team.</div>`;
  return `<div class="evs-gift" data-show="bliz">
    <div class="evs-gift-head"><span>${joins ? 'Blizhard joins you' : 'Blizhard'}</span></div>
    <div class="a2-gift">${card}
      <div class="a2-clock-card"><i class="a2-glass"></i><b>${ACT2.turns}</b><span>turns before<br>the war starts</span></div></div></div>`;
}
buildEvs = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  const def = curScene(), a = state.actStart;
  if (def && def.beats.some(b => b.show === 'bliz')) {
    if (a.blizJoins == null) a.blizJoins = !hasBliz() && !!HEROES[ACT2.pawn];
    const btn = document.querySelector('#evs .evs-table .evs-yes');
    if (btn) btn.insertAdjacentHTML('beforebegin', blizGiftHtml(a.blizJoins));
  }
  return out;
})(buildEvs);
function blizJoin() {
  const a = state.actStart; if (!a || !a.blizJoins || a.blizGiven) return;
  a.blizGiven = true;
  if (livingHeroes().length >= PARTY_MAX) { log('Blizhard waits on the platform: the team is full.'); }
  const m = makeMember(ACT2.pawn, 1, 'back');
  if (livingHeroes().length < PARTY_MAX && seat(m, 'back')) { state.heroes.push(m); log('Blizhard joins the party.'); }
  else (state.dock = state.dock || []).push(m);
  saveRun();
}
evsShow = (base => function (what) { // eslint-disable-line no-global-assign
  if (what !== 'bliz') return base.apply(this, arguments);
  const root = $('evs'); if (!root || root.classList.contains('show-bliz')) return;
  root.classList.add('has-gift', 'show-bliz');
  blizJoin();
  Sfx.reveal(false);
  setTimeout(() => Sfx.pop(2), 300); setTimeout(() => Sfx.clang ? Sfx.clang() : Sfx.pop(3), 650);
  evsTeamFaces();
  setTimeout(() => { const c = document.querySelector('#evs .evs-table'), r = c && c.getBoundingClientRect(); if (r && r.bottom > innerHeight) c.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'end' }); }, 650);
})(evsShow);
evsAutoplay = (base => function () { // eslint-disable-line no-global-assign
  const def = curScene();
  if (def && def.beats.some(b => b.show === 'bliz')) { if (state.actStart.blizJoins == null) state.actStart.blizJoins = !hasBliz(); blizJoin(); }
  return base.apply(this, arguments);
})(evsAutoplay);

// The war clock (turn ledger, victory-screen timer, HUD chip) lives in js/v189.js.

// ---------- the comic ----------
// The user's 3-panel strip (art/intro/act2_comic.jpg, 941x1670): the crowning, the throne, the army marching on the fort.
const COMIC2 = {
  img: 'art/intro/act2_comic.jpg', ratio: 941 / 1670,
  panels: [
    { clip: '0 0, 100% 0, 100% 29.3%, 0 29.3%', from: 'translateX(-30%)' },
    { clip: '0 29.3%, 100% 29.3%, 100% 65.2%, 0 65.2%', from: 'translateX(30%)' },
    { clip: '0 65.2%, 100% 65.2%, 100% 100%, 0 100%', from: 'translateY(20%)' },
  ],
  caption: 'Locked Archipelago<small>Actia Island · 539 HE</small>',
};
function comic2(done) {
  let skipped = false; const T = [];
  const PACE = 1.45;
  const root = document.createElement('div'); root.className = 'cine is-comic a2-comic';
  root.innerHTML = '<div class="cine-skip">Tap to skip</div>';
  document.body.appendChild(root);
  const el = (cls, html = '', parent = root) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; parent.appendChild(e); return e; };
  const wait = ms => new Promise(r => { if (skipped) return r(); T.push(setTimeout(r, ms * PACE)); });
  const anim = (e, f, o) => skipped || !e ? null : e.animate(f, { fill: 'forwards', easing: 'cubic-bezier(.2,.8,.2,1)', ...o, duration: (o.duration || 0) * PACE, delay: (o.delay || 0) * PACE });
  const snd = (n, v) => { try { if (!skipped && Sfx[n]) Sfx[n](v); } catch (e) { /* a sound must never stop the comic */ } };
  const shake = (e, px = 4, ms = 300) => anim(e, [{ transform: 'none' }, { transform: `translate(${px}px,${-px * .6}px)` }, { transform: `translate(${-px}px,${px * .6}px)` }, { transform: `translate(${px * .5}px,0)` }, { transform: 'none' }], { duration: ms, fill: 'none', easing: 'ease-out' });
  const stage = el('comic-stage'); stage.style.setProperty('--ratio', COMIC2.ratio);
  const panels = COMIC2.panels.map(p => { const e = el('comic-panel', `<img src="${art(COMIC2.img)}" alt="">`, stage); e.style.clipPath = `polygon(${p.clip})`; e.style.opacity = 0; return e; });
  const reveal = (i, ms = 700) => anim(panels[i], [{ opacity: 0, transform: COMIC2.panels[i].from, filter: 'brightness(2.2)' }, { opacity: 1, transform: 'none', filter: 'brightness(1)' }], { duration: ms });
  // A thought: a cloud bubble that fades in, with its trail of dots leading back to whoever thinks it (tx, ty).
  // The dots fade in first (from the thinker out), then the bubble, then the words type in. whisper = small, slow, trembling.
  // The bubble is sized to the full line from the start (ghost text), so it never grows while typing.
  const think = async (text, x, y, cls = '', tx = x, ty = y + 8) => {
    const b = el(`comic-bubble a2-think ${cls}`, `<span class="a2-ghost">${text}</span><span class="a2-type"></span>`, stage);
    b.style.left = x + '%'; b.style.top = y + '%'; b.style.opacity = 0;
    const sr = stage.getBoundingClientRect(), br = b.getBoundingClientRect();
    const px = v => v / 100, cx = px(x) * sr.width, cy = px(y) * sr.height, gx = px(tx) * sr.width, gy = px(ty) * sr.height;
    const dx = gx - cx, dy = gy - cy, k = 1 / Math.max(1e-6, Math.hypot(dx / (br.width / 2), dy / (br.height / 2)));
    const ex = cx + dx * Math.min(1, k), ey = cy + dy * Math.min(1, k); // where the line to the thinker leaves the bubble
    const dots = [[.78, 'd2'], [.38, 'd1']].map(([t, d]) => {
      const e = el(`a2-dot ${d} ${cls}`, '', stage);
      e.style.left = (ex + (gx - ex) * t) / sr.width * 100 + '%'; e.style.top = (ey + (gy - ey) * t) / sr.height * 100 + '%'; e.style.opacity = 0;
      return e;
    });
    const fade = (e, ms, delay, from) => anim(e, [{ opacity: 0, transform: from }, { opacity: 1, transform: 'translate(-50%,-50%)' }], { duration: ms, delay, easing: 'ease-out', fill: 'forwards' });
    fade(dots[0], 320, 0, 'translate(-50%,-50%) scale(.6)'); fade(dots[1], 320, 160, 'translate(-50%,-50%) scale(.6)');
    await fade(b, 560, 300, 'translate(-50%,-44%) scale(.94)')?.finished;
    b.style.opacity = 1; dots.forEach(d => d.style.opacity = 1);
    const s = b.querySelector('.a2-type'), slow = cls.includes('is-whisper') ? 140 : 60;
    for (let i = 1; i <= text.length; i++) {
      if (skipped) { s.textContent = text; break; }
      s.textContent = text.slice(0, i);
      if (text[i - 1] !== '.' && text[i - 1] !== ' ' && i % 2) snd('typeBlip');
      await wait(text[i - 1] === '.' ? slow * 2.6 : slow);
    }
    return b;
  };
  const scene = async () => {
    await wait(250);
    // 1: the crowning. The crown settles with a clang, the panel jolts, a glint; she thinks.
    snd('panel'); reveal(0);
    await wait(420);
    const cap = el('comic-caption', COMIC2.caption, stage);
    anim(cap, [{ opacity: 0, transform: 'translateY(-14px) rotate(-2deg)' }, { opacity: 1, transform: 'rotate(-2deg)' }], { duration: 450 });
    await wait(700);
    snd('clang'); shake(panels[0], 3, 260);
    const glint = el('a2-glint', '', stage); glint.style.left = '50%'; glint.style.top = '9.5%';
    anim(glint, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.2) rotate(0deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.2) rotate(45deg)', offset: .4 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.6) rotate(90deg)' }], { duration: 800 });
    await wait(450);
    await think('They put me in here...', 29, 23.6, '', 45, 19); // bottom left, trail up to her face
    await wait(1100);
    // 2: the throne. A heartbeat, a slow push in, a sweat drop runs down; she thinks again.
    snd('panel'); reveal(1);
    await wait(600);
    snd('heartbeat');
    anim(panels[1], [{ transform: 'scale(1)' }, { transform: 'scale(1.035)' }], { duration: 3200, easing: 'ease-in-out', fill: 'forwards' });
    panels[1].style.transformOrigin = '50% 45%';
    const drop = el('a2-sweat', '', stage); drop.style.left = '55.5%'; drop.style.top = '42%';
    anim(drop, [{ opacity: 0, transform: 'translate(0,-6px) rotate(45deg)' }, { opacity: 1, transform: 'translate(0,0) rotate(45deg)', offset: .25 }, { opacity: 1, transform: 'translate(0,14px) rotate(45deg)', offset: .85 }, { opacity: 0, transform: 'translate(0,18px) rotate(45deg)' }], { duration: 1900, delay: 250, easing: 'ease-in' });
    await wait(500);
    snd('heartbeat');
    await think('Started a war...', 38, 30.6, '', 48.5, 37); // over the throne's left post, trail down to her
    await wait(1100);
    // 3: the army marches on the fort: the drums (knocks + small jolts), a rumble, embers rising, a red pulse. A whisper.
    snd('panel'); reveal(2, 900);
    await wait(500);
    snd('rumble');
    const red = el('a2-red', '', stage);
    anim(red, [{ opacity: 0 }, { opacity: .55 }, { opacity: .15 }, { opacity: .5 }, { opacity: .2 }], { duration: 3400, easing: 'ease-in-out' });
    for (let i = 0; i < 16; i++) {
      const m = el('a2-ember', '', stage);
      m.style.left = (4 + Math.random() * 92) + '%'; m.style.top = (88 + Math.random() * 10) + '%';
      anim(m, [{ opacity: 0, transform: 'translate(0,0)' }, { opacity: 1, offset: .2 }, { opacity: 0, transform: `translate(${(Math.random() - .5) * 40}px, -${120 + Math.random() * 140}px)` }], { duration: 2400 + Math.random() * 1600, delay: Math.random() * 1500, easing: 'ease-out' });
    }
    for (let i = 0; i < 3; i++) { snd('knock', .9); shake(panels[2], 2.5, 220); await wait(420); }
    await wait(250);
    const help = await think('Help...', 40, 70, 'is-whisper', 66, 72.6); // from the castle: the trail runs down into its gate
    help && anim(help, [{ opacity: 1 }, { opacity: .55 }, { opacity: 1 }], { duration: 900, iterations: 2, fill: 'none', easing: 'ease-in-out' });
    anim(stage, [{ transform: 'scale(1)' }, { transform: 'scale(1.03)' }], { duration: 2400, easing: 'ease-in-out' });
    await wait(1700);
    // to white (the roll already showed the title), then out to Blizhard
    snd('whiteout');
    const white = el('cine-white');
    await anim(white, [{ opacity: 0 }, { opacity: 1 }], { duration: 800, easing: 'ease-in' })?.finished;
  };
  const skip = new Promise(r => root.addEventListener('click', () => { skipped = true; T.forEach(clearTimeout); r(); }, { once: true }));
  Promise.race([scene().catch(e => console.warn('v188 comic', e)), skip]).then(async () => {
    if (root.isConnected) await root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }).finished;
    T.forEach(clearTimeout); root.remove();
    done && done();
  });
}
Cine.act = (base => function (n, done) { return n === 2 ? comic2(() => { done && done(); a2Beach(); }) : base.apply(this, arguments); })(Cine.act);
Cine.has = (base => function (n) { return n === 2 || base.apply(this, arguments); })(Cine.has);

// ---------- Test Lab: Act 2 ----------
if (typeof LAB_EVENTS !== 'undefined') {
  LAB_EVENTS.push(['Act 2', [
    ['a2open', 'Act 2 opening', 'Poster roll > comic > beach fight > Blizhard', 'art/posters/act2_redqueen.jpg', ['act2', 'open']],
    ['a2comic', 'Act 2 comic', 'The Red Queen comic on its own', 'art/intro/act2_comic.jpg', ['act2', 'comic']],
    ['a2beach', 'Beach fight (encounter 1)', 'Act 2 starts at the beach fight, the war timer counts it', 'art/battle/beach_c.jpg', ['act2', 'beach']],
    ['a2hub', 'Blizhard hub', 'Back from the beach: Blizhard joins + the war clock', 'art/cards/bliz_angry.jpg', ['act2', 'hub']],
    ['a2mid', 'War timer: mid run', 'Encounter 4 of 7, 11 turns already spent (2+5+4)', 'art/cards/bliz_sigh.jpg', ['act2', 'mid']],
    ['a2late', 'War timer: 7th encounter', 'Encounter 7 of 7, 30 of 40 spent: the alarm, maybe the deadline', 'art/cards/bliz_sad.jpg', ['act2', 'late']],
  ]]);
  labRun = (base => function (id) { // eslint-disable-line no-global-assign
    const ev = labFind(id); if (!ev || ev[4][0] !== 'act2') return base.apply(this, arguments);
    const how = ev[4][1], sa = startAct;
    ev[4] = ['start']; startAct = () => {}; // eslint-disable-line no-global-assign
    try { base.call(this, id); } finally { startAct = sa; ev[4] = ['act2', how]; } // eslint-disable-line no-global-assign
    state.heroes = state.heroes.filter(h => h.hero !== ACT2.pawn);
    state.act = 2; state.inv15Done = true; state.posterSeen = 0;
    if (how === 'comic') { state.a2 = a2New(); return Cine.act(2, () => render()); }
    if (how === 'open') return startAct();
    A2.skipIntro = true;
    try { startAct(); } finally { A2.skipIntro = false; }
    if (how === 'beach') return;
    // the others jump ahead: leave the beach fight, settle the earlier encounters with fixed costs (a test fixture)
    const fixture = { hub: [3], mid: [2, 5, 4], late: [3, 6, 5, 4, 7, 5] }[how] || [];
    Tray.clear(); state.monsters = []; state.screen = 'map'; state.phase = 'map'; state.fightKind = null;
    fixture.forEach((cost, i) => { state.step = i; a2Settle(a2SlotId(i), cost, 'fixture'); });
    state.a2.metBliz = how !== 'hub';
    state.step = fixture.length;
    toMap();
    if (how !== 'hub') enterNode(state.step);
  })(labRun);
}
