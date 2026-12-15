// v149 (user, Dec 10): the fight camera has fixed stops and the dice boxes never move.
// Page, top to bottom: their cards / THEIR BOX / their 3x3 / (small gap) / our 3x3 / OUR BOX / our cards.
//  - Neutral: the two 3x3s fill the screen. One scroll (up or down) = a 3x3 + its dice box; another = the dice cards.
//    The stops snap. The boxes are wooden and always there; the 3D tray sits in whichever box is rolling.
//  - Fight start: neutral with a small zoom, 2 s to look, then up to their box, they roll, back to neutral.
//  - Roll: down to our box (only if the player is at neutral; if they scrolled somewhere, the camera stays put
//    through every reroll). After Done Rolling: back to neutral.

const fs149 = { intro: false, toNeutralOnAssign: false, phase: null };
const docTop = el => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
const stops149 = () => {
  const mo = $('monsters'), pa = $('party'), fb = $('foeBox');
  return { neutral: mo ? docTop(mo) : 0, foe: fb ? docTop(fb) : 0, ours: pa ? docTop(pa) : 0 };
};
function cam149(where, instant) {
  if (INSTANT) return;
  const y = Math.max(0, stops149()[where] || 0);
  requestAnimationFrame(() => window.scrollTo({ top: y, behavior: instant || reduced() ? 'auto' : 'smooth' }));
}
const atNeutral149 = () => Math.abs(scrollY - stops149().neutral) < 40;

// the two box frames (placeholders that stay put; the live 3D tray is laid over the active one)
function boxes149() {
  const field = document.querySelector('.board > .field'); if (!field) return;
  if (!$('foeBox')) { const b = document.createElement('div'); b.id = 'foeBox'; b.className = 'wood-box is-foe'; b.setAttribute('aria-hidden', 'true'); field.insertBefore(b, $('monsters')); }
  if (!$('ourBox')) { const b = document.createElement('div'); b.id = 'ourBox'; b.className = 'wood-box is-us'; b.setAttribute('aria-hidden', 'true'); $('party').after(b); }
}
try { const R = document.documentElement.style; R.setProperty('--wood-frame', `url(${art('art/battle/woodbox_frame.png')})`); R.setProperty('--wood-floor', `url(${art('art/battle/woodbox_floor.png')})`); } catch (e) { /* art not loaded */ }

// sizes: both 3x3s = one screen above the bar; each box = the rest of a screen under/over its 3x3
fieldRows = function () { // eslint-disable-line no-global-assign
  const root = document.documentElement;
  if (state.screen !== 'battle' || !document.body.classList.contains('look-field')) return;
  const mo = $('monsters'), pa = $('party'); if (!mo || !pa) return;
  const bar = (document.querySelector('.board > .controls') || {}).offsetHeight || 72;
  const view = innerHeight - bar, gap = 8;
  const nM = mo.querySelectorAll('.eb-row').length || 3, nP = pa.querySelectorAll('.row-wrap').length || 3;
  const cur = parseFloat(getComputedStyle(root).getPropertyValue('--cell-h')) || 100;
  const over = Math.max(0, mo.offsetHeight + pa.offsetHeight - (nM + nP) * cur);
  const h = Math.round(Math.max(56, Math.min(220, (view - gap - over) / (nM + nP))));
  if (root._rows !== h + '|' + h) { root._rows = h + '|' + h; root.style.setProperty('--cell-h', h + 'px'); root.style.setProperty('--cell-e', h + 'px'); }
  const fb = Math.max(200, view - mo.offsetHeight) + 'px', ob = Math.max(200, view - pa.offsetHeight - gap) + 'px';
  if (root.style.getPropertyValue('--fbox-h') !== fb) root.style.setProperty('--fbox-h', fb);
  if (root.style.getPropertyValue('--obox-h') !== ob) root.style.setProperty('--obox-h', ob);
  root.style.setProperty('--view-h', view + 'px');
};

fightScroll = function () { // eslint-disable-line no-global-assign
  const b = document.body;
  const fight = state.screen === 'battle' && b.classList.contains('fight-on') && b.classList.contains('look-field');
  const fs = fight && !arenaVs();
  b.classList.toggle('fight-scroll', fs); b.classList.toggle('fs2', fs); b.classList.remove('roll-room');
  document.documentElement.classList.toggle('fs-snap', fs);
  if (fs) { boxes149(); fieldRows(); }
  renderCards();
  const ph = fs ? state.phase : null, was = fs149.phase; fs149.phase = ph;
  if (!fs || ph === was) return;
  if (ph === 'assign' && fs149.toNeutralOnAssign) { fs149.toNeutralOnAssign = false; setTimeout(() => cam149('neutral'), 120); } // done rolling: back to neutral
};

// Fight start: flag the intro; the first enemy roll waits for it.
const _setupFight149 = setupFight;
setupFight = function () { fs149.intro = true; return _setupFight149.apply(this, arguments); }; // eslint-disable-line no-global-assign

// Their roll: up to their box, roll, back to neutral. (Ours never goes through here first: ourRoll is set.)
const _animateRoll149 = animateRoll;
animateRoll = function (phases, after, opts) { // eslint-disable-line no-global-assign
  const foes = !state.ourRoll && (phases || []).some(p => p.units && p.units.some(u => state.monsters.includes(u)));
  if (!foes || INSTANT || state.screen !== 'battle' || arenaVs() || !document.body.classList.contains('look-field')) return _animateRoll149.apply(this, arguments);
  const args = arguments, intro = fs149.intro; fs149.intro = false;
  state.rolling = true; // nobody can press Roll while the camera moves
  const ids = phases.flatMap(p => p.units.map(u => u.id)); state.hidden = new Set([...state.hidden, ...ids]);
  render();
  (async () => {
    if (intro) {
      cam149('neutral', true);
      const f = document.querySelector('.board > .field'); if (f) { f.classList.remove('fs-intro'); void f.offsetWidth; f.classList.add('fs-intro'); }
      await new Promise(r => setTimeout(r, 2000)); // look at what you're up against
    }
    cam149('foe'); await new Promise(r => setTimeout(r, 650));
    const done = args[1];
    args[1] = function () { cam149('neutral'); return done.apply(this, arguments); };
    _animateRoll149.apply(this, args);
  })();
};

// Our roll: down to our box only from neutral; then the camera stays until Done Rolling.
const _rollParty149 = rollParty;
rollParty = function () { // eslint-disable-line no-global-assign
  if (state.rolling || arenaVs() || !document.body.classList.contains('fs2')) return _rollParty149.apply(this, arguments);
  if (atNeutral149()) cam149('ours');
  fs149.toNeutralOnAssign = true;
  return _rollParty149.apply(this, arguments);
};

// The mouse drag (v146) must not fight the snapping: snapping is off while dragging, and lands on release.
document.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && document.documentElement.classList.contains('fs-snap')) document.documentElement.classList.add('fs-drag'); }, true);
document.addEventListener('pointerup', () => document.documentElement.classList.remove('fs-drag'), true);
addEventListener('resize', () => { if (state.screen === 'battle') { document.documentElement._rows = null; fieldRows(); } });
