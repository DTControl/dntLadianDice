// The Typhoon (v131, user): the talk with Aelita is a cinematic like the Snoopo Brothers' and N. Jacha's.
// It reuses the Snoopo stage (#snoopo, sn-* styles): full-screen art, a name plate, a typed line, tap to go on.
// intro: Aelita bars the door and calls her girls (her lines are Claude's from v110).
// handover: beaten, she hands TOPS over, "Hah... take care of her." Then Infinite: "Give me that." (user's lines).
const TYPHON = {
  who: {
    a: { name: 'Aelita Braum', color: '#b0306a' },
    t: { name: 'TOPS', color: '#2f9a58' },
    i: { name: 'Infinite', color: '#151018' },
    g: { name: 'Geopolitical', color: '#c0392b' },
    s: { name: 'Stratosphere', color: '#3a6ad0' },
    c: { name: 'Catastrophe', color: '#8a1d2a' },
  },
  bg: 'art/cards/district_bar.jpg',
  intro: [
    ['a', 'Well, well. Euler\'s errand boys, in my Typhoon.', { art: 'art/cards/aelita.jpg' }],
    ['a', 'TOPS? No. Nobody sees TOPS. Not tonight, not ever.'],
    ['a', 'Girls! Show our guests the door.', { art: 'art/cards/aelita_call.jpg', fx: 'flash' }],
  ],
  handover: [
    ['a', 'Hah...', { art: 'art/cards/aelita.jpg', fx: 'beaten' }],
    ['a', 'Take care of her.'],
    ['t', '...', { art: 'art/monsters/full/tops.jpg', fx: 'tops' }],
    // v144 (user): Infinite, Catastrophe (the dog) and Penumbra (the contortionist) walk in. The lines are the user's.
    ['i', 'Give us the girl. Now.', { art: 'art/monsters/full/final_trio.jpg', fx: 'dark' }],
    ['c', 'WOOF!', { fx: 'flash' }],
    ['i', "Yeah, exactly. It's do or die."],
  ],
  // v139 (user): the Stentor meet you on the street, in full portraits, after Euler sends you out (their lines are the user's)
  stentor: [
    ['g', 'You want Tops too, huh?', { art: 'art/monsters/full/geopolitical.jpg' }],
    ['s', 'Calm down.', { art: 'art/monsters/full/stratosphere.jpg' }],
    ['g', 'GEOPOLITICALLL!', { art: 'art/monsters/full/geopolitical.jpg', fx: 'flash' }],
  ],
  place: { stentor: ['LadTown', 'The Stentor'] },
};
function openTyphon(stage) {
  state.tycine = { stage, lines: TYPHON[stage], i: -1 };
  const el = $('snoopo');
  el.innerHTML = `<div class="sn-col ty-col" data-action="tyTap">
    <div class="sn-art"><img src="${art(stage === 'stentor' ? (PANOS[state.act] || TYPHON.bg) : TYPHON.bg)}" alt=""></div>
    <div class="ty-char"></div>
    <i class="ty-tops"></i><i class="ty-eyes"><b></b><b></b></i>
    <i class="sn-vig"></i><i class="ty-flash"></i>
    <div class="ty-place"><small>${(TYPHON.place[stage] || ['Secs District'])[0]}</small>${(TYPHON.place[stage] || [0, 'The Typhoon'])[1]}</div>
    <div class="sn-box"><b class="sn-name"></b><p class="sn-say"></p><i class="sn-next">▸</i></div>
    <button class="sn-skip" data-action="tySkip">Skip ▸▸</button>
  </div>`;
  el.className = 'snoopo is-open is-typhon is-' + stage;
  document.body.classList.add('snoopo-on');
  if (INSTANT) return tySkip(); // tests: straight on
  if (reduced()) return tyNext();
  Sfx.rumble && Sfx.rumble();
  state.tycine.t = setTimeout(tyNext, stage === 'intro' ? 2200 : 1400);
}
function tyChar(src) {
  const c = document.querySelector('#snoopo .ty-char'); if (!c) return;
  const old = c.querySelector('img:last-child');
  if (old && old.dataset.src === src) return;
  const img = document.createElement('img'); img.src = art(src); img.dataset.src = src; img.alt = '';
  c.appendChild(img);
  if (old) setTimeout(() => old.remove(), 700);
}
function tyFx(fx) {
  const el = $('snoopo'); if (!el || !fx) return;
  if (fx === 'flash') { el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash'); Sfx.shock && Sfx.shock(); }
  if (fx === 'beaten') el.classList.add('is-beaten');
  if (fx === 'tops') { el.classList.add('is-tops'); Sfx.reveal && Sfx.reveal(true); }
  if (fx === 'dark') { el.classList.add('is-dark'); Sfx.voidDrone && Sfx.voidDrone(); setTimeout(() => { el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash', 'is-shake'); Sfx.shock && Sfx.shock(); }, 900); }
}
function tyNext() {
  const s = state.tycine; if (!s) return;
  clearTimeout(s.t);
  s.i++;
  if (s.i >= s.lines.length) return tyLeave();
  const [w, text, o = {}] = s.lines[s.i], who = TYPHON.who[w], el = $('snoopo');
  if (o.art) tyChar(o.art);
  tyFx(o.fx);
  el.dataset.who = w;
  const name = el.querySelector('.sn-name'); name.textContent = who.name; name.style.setProperty('--sc', who.color);
  el.querySelector('.sn-box').classList.add('is-on');
  s.typing = true;
  const say = () => jcTypeIn('#snoopo .sn-say', text, w === 'i' ? 70 : 34, () => { s.typing = false; });
  if (o.fx === 'dark' && !INSTANT) { el.querySelector('.sn-say').textContent = ''; s.t = setTimeout(say, 900); } else say();
}
function tyTap() {
  const s = state.tycine; if (!s || s.leaving || s.i < 0) return;
  if (s.typing) { const p = document.querySelector('#snoopo .sn-say'); clearTimeout(p._t); clearTimeout(s.t); p.textContent = s.lines[s.i][1]; s.typing = false; return; }
  Sfx.select && Sfx.select();
  tyNext();
}
function tySkip() { const s = state.tycine; if (!s || s.leaving) return; s.i = s.lines.length; tyLeave(); }
function tyLeave() {
  const s = state.tycine; if (!s || s.leaving) return;
  s.leaving = true;
  const el = $('snoopo'); el.classList.add(s.stage === 'handover' ? 'is-black' : 'is-leaving');
  const go = () => {
    state.tycine = null;
    el.className = 'snoopo'; el.innerHTML = ''; delete el.dataset.who; document.body.classList.remove('snoopo-on');
    if (s.stage === 'handover') { state.tops = true; log('Aelita hands TOPS over. Then Infinite walks in.'); return startBattle('boss'); }
    if (s.stage === 'stentor') return startBattle('mid');
    return startBattle('typhon');
  };
  if (INSTANT) return go();
  setTimeout(go, s.stage === 'handover' ? 1200 : 700);
}
