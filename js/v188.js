// v188 (user, Dec 17): Act 2, "The Red Queen".
// - Its poster rolls with the other acts' posters and lands, with the same title slam as Act 1 (red/gold/purple title).
// - Its comic plays panel by panel (caption, the queen's thoughts, reactions with sounds): "They put me in here..." /
//   "Started a war..." / "Help...".
// - The hub is the Euler screen with Blizhard (7 mood portraits). Her special pawn joins if you don't have her yet.
// - An act-wide clock: 40 turns (about 5 a battle, 7 battles) before the war starts. Out of turns = the run is lost.
// Not in yet (the user sends them next): Act 2's events, bosses, scenes and its own monsters. Until then the
// route is 7 fights (5 small, mid boss, boss) and the fights borrow Act 1's crews and bosses (placeholder).

const ACT2 = { turns: 40, pawn: 'blizhard' };

// ---------- the act ----------
ACTS.push({ act: 2, area: 'Actia Island', subtitle: 'The Red Queen', bg: 'jungle', music: null, midBoss: 'Act 1 mid boss', boss: 'Act 1 boss' });
PANOS[2] = 'art/pano/act2.jpg'; // placeholder: the castle band of the comic's last panel, until the user's own strip comes in
ACT_POSTERS[2] = { img: 'art/posters/act2_redqueen.jpg', kicker: 'Act II', lines: ['The Red', 'Queen'], theme: 'redqueen', foot: 'Locked Archipelago · Actia Island' };

// Route: 7 battles for now (the user plans about 7). No events or shops until Act 2's own are in.
buildRoute = (base => function () { // eslint-disable-line no-global-assign
  if (state.act === 2) { state.pool = []; return ['Fight', 'Fight', 'Fight', 'Fight', 'Mid boss', 'Fight', 'Boss']; }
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
startAct = (base => function () { // eslint-disable-line no-global-assign
  if (state.act !== 2) return base.apply(this, arguments);
  state.a2 = { turns: 0 };
  if (!A2.skipIntro && !INSTANT && state.posterSeen !== 2) {
    return posterRoll({ key: 2, order: [2, 1, 'lock1', 'inv15', 2, 'lock2', 1, 'inv15'], small: state.inv15Done ? 'Act 1.5 complete' : 'Act 1 complete', big: 'Rolling the next act',
      lock: 'A sealed act', then: () => { state.posterSeen = 2; startAct(); } });
  }
  if (!A2.skipIntro) return base.apply(this, arguments);
  const has = Cine.has, title = Cine.title; // the Test Lab's "hub only": no comic, no title
  Cine.has = () => false; Cine.title = (n, done) => done && done();
  try { return base.apply(this, arguments); } finally { Cine.has = has; Cine.title = title; }
})(startAct);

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

// ---------- the war clock ----------
const a2Left = () => ACT2.turns - ((state.a2 && state.a2.turns) || 0);
startTurn = (base => function () { // eslint-disable-line no-global-assign
  if (state.act === 2 && !state.testMode && state.screen === 'battle' && state.a2 && state.fightKind !== 'arena') {
    state.a2.turns++;
    if (state.a2.turns > ACT2.turns) {
      log(`Out of time: ${ACT2.turns} turns are up and the war has started.`);
      state.a2.war = true;
      return lose();
    }
  }
  return base.apply(this, arguments);
})(startTurn);
function a2ClockHtml() {
  const left = Math.max(0, a2Left()), low = left <= 5 ? ' is-low' : '';
  return `<span class="hud-chip a2-clock${low}" title="Turns left before the war starts"><i class="a2-glass"></i><b>${left}</b></span>`;
}
hudHtml = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  return state.act === 2 && state.a2 && !state.testMode ? out.replace('<div class="hud-right">', `<div class="hud-right">${a2ClockHtml()}`) : out;
})(hudHtml);
vicRouteHtml = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  if (state.act !== 2 || !state.a2 || !out) return out;
  return out.replace('<div class="pips">', `${a2ClockHtml()}<div class="pips">`);
})(vicRouteHtml);
// In fights the clock also floats top left (the same pill as Act 1.5's turn counter), so it never scrolls away.
function a2Hud() {
  const on = state.act === 2 && state.a2 && !state.testMode && state.screen === 'battle' && !['won', 'lost', 'reward', 'choose'].includes(state.phase);
  let hud = $('a2Hud');
  if (!on) { if (hud) hud.remove(); return; }
  if (!hud) { hud = document.createElement('div'); hud.id = 'a2Hud'; hud.className = 'i15-hud a2-hud'; document.body.appendChild(hud); }
  const left = Math.max(0, a2Left()), html = `<i class="a2-glass"></i> <b>War in</b><em>${left}</em> turns`;
  if (hud._h !== html) { hud._h = html; hud.innerHTML = html; }
  hud.classList.toggle('is-low', left <= 5);
}
// The loss screen says why: "Party wiped" becomes "The war has started".
render = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  try { a2Hud(); } catch (e) { console.warn('v188 hud', e); }
  if (state.phase === 'lost' && state.a2 && state.a2.war) {
    const h = [...document.querySelectorAll('.overlay .panel h2')].find(x => x.textContent === 'Party wiped');
    if (h) { h.textContent = 'The war has started'; h.insertAdjacentHTML('afterend', `<p class="a2-war">${ACT2.turns} turns are up on Actia Island.</p>`); }
  }
  return out;
})(render);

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
  // A thought: a cloud bubble whose words type in, with a blip every few letters. whisper = small, slow, trembling.
  const think = async (text, x, y, cls = '') => {
    const b = el(`comic-bubble a2-think ${cls}`, '<span></span><i class="a2-dot d1"></i><i class="a2-dot d2"></i>', stage);
    b.style.left = x + '%'; b.style.top = y + '%';
    anim(b, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.06)', offset: .7 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 380, easing: 'cubic-bezier(.2,1.4,.4,1)' });
    const s = b.querySelector('span'), slow = cls.includes('is-whisper') ? 140 : 60;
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
    await think('They put me in here...', 31, 23.5);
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
    await think('Started a war...', 50, 33.5);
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
    const help = await think('Help...', 30, 71, 'is-whisper');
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
Cine.act = (base => function (n, done) { return n === 2 ? comic2(done) : base.apply(this, arguments); })(Cine.act);
Cine.has = (base => function (n) { return n === 2 || base.apply(this, arguments); })(Cine.has);

// ---------- Test Lab: Act 2 ----------
if (typeof LAB_EVENTS !== 'undefined') {
  LAB_EVENTS.push(['Act 2', [
    ['a2open', 'Act 2 opening', 'Poster roll > comic > Blizhard hub', 'art/posters/act2_redqueen.jpg', ['act2', 'open']],
    ['a2comic', 'Act 2 comic', 'The Red Queen comic on its own', 'art/intro/act2_comic.jpg', ['act2', 'comic']],
    ['a2hub', 'Blizhard hub', 'Act 2 start scene only (Blizhard joins + the war clock)', 'art/cards/bliz_angry.jpg', ['act2', 'hub']],
    ['a2fight', 'Act 2 fight (war clock)', 'First Act 2 fight with the 40-turn clock running', 'art/cards/bliz_bored.jpg', ['act2', 'fight']],
  ]]);
  labRun = (base => function (id) { // eslint-disable-line no-global-assign
    const ev = labFind(id); if (!ev || ev[4][0] !== 'act2') return base.apply(this, arguments);
    const how = ev[4][1], sa = startAct;
    ev[4] = ['start']; startAct = () => {}; // eslint-disable-line no-global-assign
    try { base.call(this, id); } finally { startAct = sa; ev[4] = ['act2', how]; } // eslint-disable-line no-global-assign
    state.heroes = state.heroes.filter(h => h.hero !== ACT2.pawn);
    state.act = 2; state.inv15Done = true; state.posterSeen = 0;
    if (how === 'comic') { state.a2 = { turns: 0 }; return Cine.act(2, () => render()); }
    if (how === 'open') return startAct();
    A2.skipIntro = true;
    try { startAct(); } finally { A2.skipIntro = false; }
    if (how === 'fight') { if (state.actStart) { evsAutoplay(); closeEvs(); } return enterNode(0); }
  })(labRun);
}
