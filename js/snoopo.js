// The Snoopo Brothers' contract: a LadTown exploration event (user, 2026-12-04).
// Brogo (purple robe, left) and Droggo (blue robe, right) roll in, tip you 5 gold, and offer 5 times that to escort
// their Head of Labor (a horse, 2 HP) to the rebellion. Fade to black, the Team screen opens with the horse on the
// platform, then a detour fight against 3 random criminals. Win with the horse alive: they pay. Horse dead: they
// sulk. Lose everyone else: a normal defeat. The intro lines are the user's; the payout/sulk lines are Claude's.
// Which brother is which robe is Claude's pick.
const SNOOPO = {
  who: { b: { name: 'Brogo', side: 'l', color: '#9a4ad8' }, d: { name: 'Droggo', side: 'r', color: '#4a6ae0' } },
  // v134 (user): "too much text and confusion". A gold "Pardon! Excuse me!" on black, then three short lines (the user's).
  call: ['Pardon!', 'Excuse me!'],
  intro: [
    ['b', 'Hello! An enemy company is trying to take out our Head of Labor.'],
    ['d', 'Please protect him. He controls all the horses in our wagon business.'],
    ['b', 'Here is a tip.', 'tip'],
  ],
  black: '',
  tip: 5, pay: 30, horse: 'headoflabor', foes: 3,
  // after the escort, one brother pops up under the victory screen (user's ideas, Claude's exact words for the thanks)
  thanks: { w: 'd', text: 'Thank you, my familiar! Here, 30 gold.' },
  again: { w: 'b', text: 'Our Head of Labor... We will meet again.' },
  // part 2, Team Zaza (user, v134). Horse alive: it's on the wheel. Horse dead: forced, no wheel.
  zazaOk: [['d', 'You did good. But we just realized we need that 30g back anyway.'], ['b', 'Team Zaza! Take them out.', 'trio']],
  zazaMad: [['b', 'You punked us. Now pay.'], ['d', 'Team Zaza! Take them out.', 'trio']],
  trio: [['Vod Blod', 'art/zaza/vod_blod_full.jpg'], ['Vestia', 'art/zaza/vestia_full.jpg'], ['Bianca', 'art/zaza/bianca_full.jpg']],
  zazaGold: 30,
};
// The horse died: Team Zaza turns up at one of the fights between the mid boss and the final boss (random, but certain).
function scheduleZaza() {
  const mid = state.route.indexOf('Mid boss');
  const spots = state.route.map((t, i) => [t, i]).filter(([t, i]) => t === 'Fight' && i > mid && i > state.step).map(([, i]) => i);
  if (spots.length) state.zazaAt = pick(spots);
}
// At that fight: the brothers call Team Zaza in, then the fight starts. opts.preview: the scene only.
function openZazaScene(opts = {}) {
  state.snoopo = { stage: 'zaza', lines: opts.mad === false ? SNOOPO.zazaOk : SNOOPO.zazaMad, i: -1, preview: !!opts.preview, done: opts.done || null, mood: 'sad' };
  snBuild(' is-sad is-zaza');
  if (INSTANT || reduced()) return snNext();
  Sfx.rumble && Sfx.rumble();
  state.snoopo.t = setTimeout(snNext, 1900);
}
function snZazaGo() {
  const s = state.snoopo; if (!s || s.leaving) return;
  s.leaving = true;
  const el = $('snoopo'); el.classList.add('is-black');
  const go = () => {
    const pv = s.preview, done = s.done;
    closeSnoopo();
    if (pv) return done && done();
    state.zazaRevenge = true;
    log('The Snoopo Brothers sent Team Zaza after you.');
    startBattle('zaza');
  };
  if (INSTANT) return go();
  Sfx.shock && Sfx.shock();
  setTimeout(go, 1300);
}
// opts.preview (the Animations tab): the intro only, nothing is paid and no fight starts.
function openSnoopo(opts = {}) {
  state.snoopo = { stage: 'intro', lines: SNOOPO.intro, i: -1, preview: !!opts.preview, done: opts.done || null };
  snBuild(' is-call');
  if (INSTANT || reduced()) return snNext();
  Sfx.knock && Sfx.knock(.8); setTimeout(() => Sfx.knock && Sfx.knock(.8), 650); // "Pardon!" ... "Excuse me!"
  setTimeout(() => Sfx.rumble && Sfx.rumble(), 1700);
  state.snoopo.t = setTimeout(snNext, 3900); // the call, then the art rises out of the dark with a slow pan and zoom
}
// v134: is the Head of Labor still standing? (read when the fight is won, before the horse goes home)
function snoopoHorseAlive() { const horse = state.heroes.find(h => h.escort); return !!(horse && !horse.dead && horse.hp > 0); }
// After the escort fight: the horse goes home, and they remember if it died. The victory screen shows a brother's line.
function snoopoSettle() {
  const alive = snoopoHorseAlive();
  state.heroes = state.heroes.filter(h => !h.escort); // the horse goes home either way
  state.snoopoJob = null;
  if (!alive) { if (storyOn()) encState().horseDied = true; else scheduleZaza(); } // they don't forget
  log(alive ? 'The Head of Labor made it. The Snoopo Brothers pay up.' : 'The Head of Labor fell. The Snoopo Brothers are not pleased.');
}
function snoopoOutcome() { snoopoSettle(); saveRun(); offerReward(); }
// The brother who pops up under the victory screen.
function snoopoPopHtml() {
  const k = state.snoopoWin; if (!k) return '';
  const l = SNOOPO[k], who = SNOOPO.who[l.w], face = l.w === 'b' ? 'art/snoopo/brogo_face.jpg' : 'art/snoopo/droggo_face.jpg';
  return `<div class="rv-sn is-${k}" style="--sc:${who.color}"><img src="${art(face)}" alt=""><p><b>${who.name}</b>${l.text}</p></div>`;
}
function snBuild(cls) {
  const el = $('snoopo');
  el.innerHTML = `<div class="sn-col" data-action="snTap">
    <div class="sn-art"><img src="${art('art/snoopo/brothers.jpg')}" alt="The Snoopo Brothers"></div>
    <i class="sn-vig"></i>
    <span class="sn-gold hud-chip">${icon('coin')}<b>${state.gold}</b></span>
    <div class="sn-box"><b class="sn-name"></b><p class="sn-say"></p><i class="sn-next">▸</i></div>
    ${cls.includes('is-zaza') ? `<div class="sn-trio">${SNOOPO.trio.map(([n, a], i) => `<figure class="sn-pc" style="--i:${i}"><img src="${art(a)}" alt=""><figcaption>${n}</figcaption></figure>`).join('')}</div>` : ''}
    <div class="sn-black"><p></p></div>
    ${cls.includes('is-call') ? `<div class="sn-call">${SNOOPO.call.map((w, i) => `<b style="--i:${i}">${w}</b>`).join('')}</div>` : ''}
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
  if (s.i >= s.lines.length) return s.stage === 'intro' ? snBlack() : s.stage === 'zaza' ? snZazaGo() : snLeave();
  const [w, text, beat] = s.lines[s.i], who = SNOOPO.who[w], el = $('snoopo');
  el.dataset.speak = who.side;
  const name = el.querySelector('.sn-name'); name.textContent = who.name; name.style.setProperty('--sc', who.color);
  el.querySelector('.sn-box').classList.add('is-on');
  s.typing = true;
  jcTypeIn('#snoopo .sn-say', text, 30, () => {
    s.typing = false;
    if (beat === 'tip' || beat === 'pay') snCoins(beat === 'tip' ? SNOOPO.tip : SNOOPO.pay);
  });
  if (beat === 'trio') snTrio();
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
  s.stage === 'intro' ? snBlack() : s.stage === 'zaza' ? (snTrio(), snZazaGo()) : snLeave();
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
// Team Zaza slips in: three portraits slide up over the darkened room, one after another.
function snTrio() {
  const el = $('snoopo'); if (!el || el.classList.contains('is-trio')) return;
  el.classList.add('is-trio');
  if (!INSTANT) [0, 1, 2].forEach(i => setTimeout(() => Sfx.whoosh && Sfx.whoosh(), 250 + i * 260));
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
  if (INSTANT) return go();
  setTimeout(go, 1200); // v134: straight to the Team screen, no extra text
}
// Closing the Team screen: the escort fight. 3 random criminals, a detour (the route stays put).
function snoopoFight() {
  state.event = null; state.detour = !storyOn(); // on the story route the escort IS the step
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
