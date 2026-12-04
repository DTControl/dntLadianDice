// The Snoopo Brothers' contract: a LadTown exploration event (user, 2026-12-04).
// Brogo (purple robe, left) and Droggo (blue robe, right) roll in, tip you 5 gold, and offer 5 times that to escort
// their Head of Labor (a horse, 2 HP) to the rebellion. Fade to black, the Team screen opens with the horse on the
// platform, then a detour fight against 3 random criminals. Win with the horse alive: they pay. Horse dead: they
// sulk. Lose everyone else: a normal defeat. The intro lines are the user's; the payout/sulk lines are Claude's.
// Which brother is which robe is Claude's pick.
const SNOOPO = {
  who: { b: { name: 'Brogo', side: 'l', color: '#9a4ad8' }, d: { name: 'Droggo', side: 'r', color: '#4a6ae0' } },
  intro: [
    ['b', 'How fare thee, my familiar?'],
    ['d', 'We rich money in LadTown. Thanks to our wagon business. But now our horses are refusing to pull their wagons now...'],
    ['b', 'Here is a tip, my familiar...', 'tip'],
    ['d', 'If you want 5 times that one... escort our Head of Labor to the rebellion.'],
    ['b', 'You work for Euler, right? I know we can trust you.'],
    ['d', 'We desperate out here.'],
  ],
  black: 'The deal is too good to ignore...',
  tip: 5, pay: 25, horse: 'headoflabor', foes: 3,
  paid: [['d', 'The Head of Labor lives! You did it, my familiar.'], ['b', 'Five times the tip, as promised.', 'pay'], ['d', 'Tell Euler the Snoopo Brothers send their love.']],
  sulk: [['b', '...Our Head of Labor.'], ['d', 'No horse, no coin, my familiar.'], ['b', 'We trusted you.']],
};
// opts.preview (the Animations tab): the intro only, nothing is paid and no fight starts.
function openSnoopo(opts = {}) {
  state.snoopo = { stage: 'intro', lines: SNOOPO.intro, i: -1, preview: !!opts.preview, done: opts.done || null };
  snBuild('');
  if (INSTANT || reduced()) return snNext();
  Sfx.rumble && Sfx.rumble();
  state.snoopo.t = setTimeout(snNext, 2300); // the art rises out of the dark first
}
// After the escort fight: they pay up or sulk, then the usual reward.
function snoopoOutcome() {
  const horse = state.heroes.find(h => h.escort);
  const alive = !!(horse && !horse.dead && horse.hp > 0);
  state.heroes = state.heroes.filter(h => !h.escort); // the horse goes home either way
  state.snoopoJob = null;
  log(alive ? 'The Head of Labor made it. The Snoopo Brothers pay up.' : 'The Head of Labor fell. The Snoopo Brothers are not pleased.');
  state.snoopo = { stage: 'outro', lines: alive ? SNOOPO.paid : SNOOPO.sulk, i: -1, mood: alive ? 'happy' : 'sad', done: null };
  snBuild(' is-' + state.snoopo.mood + ' is-outro');
  if (INSTANT || reduced()) return snNext();
  state.snoopo.t = setTimeout(snNext, 1400);
}
function snBuild(cls) {
  const el = $('snoopo');
  el.innerHTML = `<div class="sn-col" data-action="snTap">
    <div class="sn-art"><img src="${art('art/snoopo/brothers.jpg')}" alt="The Snoopo Brothers"></div>
    <i class="sn-vig"></i>
    <span class="sn-gold hud-chip">${icon('coin')}<b>${state.gold}</b></span>
    <div class="sn-box"><b class="sn-name"></b><p class="sn-say"></p><i class="sn-next">▸</i></div>
    <div class="sn-black"><p></p></div>
    <button class="sn-skip" data-action="snSkip">Skip ▸▸</button>
  </div>`;
  el.className = 'snoopo is-open' + cls;
  document.body.classList.add('snoopo-on');
}
// One line: the camera drifts to whoever talks, their name plate lights up, the line types out.
function snNext() {
  const s = state.snoopo; if (!s) return;
  clearTimeout(s.t);
  s.i++;
  if (s.i >= s.lines.length) return s.stage === 'intro' ? snBlack() : snLeave();
  const [w, text, beat] = s.lines[s.i], who = SNOOPO.who[w], el = $('snoopo');
  el.dataset.speak = who.side;
  const name = el.querySelector('.sn-name'); name.textContent = who.name; name.style.setProperty('--sc', who.color);
  el.querySelector('.sn-box').classList.add('is-on');
  s.typing = true;
  jcTypeIn('#snoopo .sn-say', text, 30, () => {
    s.typing = false;
    if (beat === 'tip' || beat === 'pay') snCoins(beat === 'tip' ? SNOOPO.tip : SNOOPO.pay);
  });
}
// Tap: finish the line that's typing, or go to the next one.
function snTap() {
  const s = state.snoopo; if (!s || s.stage === 'black' || s.leaving || s.i < 0) return;
  if (s.typing) { const p = document.querySelector('#snoopo .sn-say'); clearTimeout(p._t); p.textContent = s.lines[s.i][1]; s.typing = false; const b = s.lines[s.i][2]; if (b === 'tip' || b === 'pay') snCoins(b === 'tip' ? SNOOPO.tip : SNOOPO.pay); return; }
  if (s.coining) return;
  Sfx.select && Sfx.select();
  snNext();
}
function snSkip() {
  const s = state.snoopo; if (!s || s.leaving) return;
  // the gold still changes hands when you skip
  s.lines.forEach((l, k) => { if ((l[2] === 'tip' || l[2] === 'pay') && !(s.paid || []).includes(k) && !s.preview) addGold(l[2] === 'tip' ? SNOOPO.tip : SNOOPO.pay, 'the Snoopo Brothers'); });
  s.i = s.lines.length;
  s.stage === 'intro' ? snBlack() : snLeave();
}
// Coins burst out of the brothers' hands and fly up into your purse. Transform/opacity only.
function snCoins(n) {
  const s = state.snoopo; if (!s || (s.paid = s.paid || []).includes(s.i)) return;
  s.paid.push(s.i);
  if (!s.preview) addGold(n, 'the Snoopo Brothers');
  const el = $('snoopo'), chip = el.querySelector('.sn-gold'), col = el.querySelector('.sn-col');
  const done = () => { chip.querySelector('b').textContent = s.preview ? state.gold + n : state.gold; chip.classList.remove('is-pop'); void chip.offsetWidth; chip.classList.add('is-pop'); s.coining = false; };
  const plus = document.createElement('b'); plus.className = 'sn-plus'; plus.innerHTML = `${icon('coin')}+${n}`; col.appendChild(plus);
  if (INSTANT || reduced()) { done(); return; }
  s.coining = true;
  const cr = col.getBoundingClientRect(), gr = chip.getBoundingClientRect();
  const sx = cr.width * .5, sy = cr.height * .52, tx = gr.left - cr.left + gr.width * .3, ty = gr.top - cr.top + gr.height * .5;
  const count = Math.min(14, 4 + n);
  for (let k = 0; k < count; k++) {
    const c = document.createElement('i'); c.className = 'sn-coin'; c.innerHTML = icon('coin'); col.appendChild(c);
    const a = (k / count) * Math.PI * 2, r = 40 + Math.random() * 50, mx = sx + Math.cos(a) * r, my = sy + Math.sin(a) * r * .7;
    c.animate([
      { transform: `translate3d(${sx}px,${sy}px,0) scale(.2)`, opacity: 0 },
      { transform: `translate3d(${mx}px,${my}px,0) scale(1.15)`, opacity: 1, offset: .32, easing: 'cubic-bezier(.3,0,.6,1)' },
      { transform: `translate3d(${tx}px,${ty}px,0) scale(.6)`, opacity: 1 },
    ], { duration: 1100, delay: k * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }).finished.then(() => { c.remove(); Sfx.pop && Sfx.pop(k % 5); });
  }
  plus.animate([{ transform: 'translate3d(-50%,20px,0) scale(.6)', opacity: 0 }, { transform: 'translate3d(-50%,0,0) scale(1.1)', opacity: 1, offset: .25 }, { transform: 'translate3d(-50%,-30px,0) scale(1)', opacity: 0 }], { duration: 1700, easing: 'ease-out', fill: 'forwards' }).finished.then(() => plus.remove());
  setTimeout(done, 1100 + count * 45);
}
// Fade to black, one line, then the Team screen with the horse on the platform.
function snBlack() {
  const s = state.snoopo; if (!s) return;
  s.stage = 'black'; clearTimeout(s.t);
  const el = $('snoopo'); el.classList.add('is-black');
  const go = () => {
    const pv = s.preview, done = s.done;
    closeSnoopo();
    if (pv) return done && done();
    const h = makeMember(SNOOPO.horse, 1, 'front'); h.escort = true; h.name = HEROES[SNOOPO.horse].name; // always just "Head of Labor"
    state.snoopoJob = { horse: h.id };
    welcome(h, 'snoopo'); // the Team screen opens; closing it starts the fight (closeTeam)
    Sfx.reveal && Sfx.reveal(false);
    render();
  };
  if (INSTANT) { el.querySelector('.sn-black p').textContent = SNOOPO.black; return go(); }
  setTimeout(() => jcTypeIn('#snoopo .sn-black p', SNOOPO.black, 55, () => setTimeout(go, 1700)), 900);
}
// Closing the Team screen: the escort fight. 3 random criminals, a detour (the route stays put).
function snoopoFight() {
  state.event = null; state.detour = true;
  log('You set out with the Head of Labor. Criminals block the road to the rebellion.');
  startBattle('snoopo');
}
function snLeave() {
  const s = state.snoopo; if (!s || s.leaving) return;
  s.leaving = true;
  $('snoopo').classList.add('is-leaving');
  const go = () => { closeSnoopo(); saveRun(); offerReward(); };
  if (INSTANT) return go();
  setTimeout(go, 600);
}
function closeSnoopo() {
  if (state.snoopo) clearTimeout(state.snoopo.t);
  state.snoopo = null;
  const el = $('snoopo'); if (el) { el.className = 'snoopo'; el.innerHTML = ''; delete el.dataset.speak; }
  document.body.classList.remove('snoopo-on');
}
// A typewriter like N. Jacha's, for any element.
function jcTypeIn(sel, text, ms, done) {
  const p = document.querySelector(sel); if (!p) return;
  clearTimeout(p._t); p.textContent = ''; let i = 0;
  const step = () => {
    if (!p.isConnected) return;
    p.textContent = text.slice(0, ++i);
    if (i % 3 === 1 && Sfx.typeBlip) Sfx.typeBlip();
    if (i < text.length) p._t = setTimeout(step, /[.,!?]/.test(text[i - 1]) ? ms * 5 : ms); else if (done) done();
  };
  if (INSTANT) { p.textContent = text; return done && done(); }
  step();
}
