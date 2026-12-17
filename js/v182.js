// v182 (user, Dec 16):
//  1. Thunder STACKS (js/v166.js): an Electric hit puts its number in Thunder on the target, +1 on each neighbour.
//     10 Thunder = OVERLOAD: stunned, the 10 are spent.
//  2. Thunder + Water (Dampen) = SHOCK: 3 damage + stunned, then Shocked (immune to Thunder) (js/v166.js).
//  3. Fire + Poison on one unit = EXPLOSION: 2 damage to every unit next to it (its 4 neighbours, same side);
//     the Burn and Poison on it are spent by the blast. Clouds under it count as Poison.
//  4. Every combo gets a stamp on the stone and, the first time it happens in a run, a short Euler line saying what it did.
//     The Rules (glossary + "status meets status" cards) describe all three.
//  5. Luke's duel offer is ONE speech bubble on his stone with Yes / No buttons. It stays until you answer.
//  6. The Aquitar spies' opening plays slower, one thing at a time.

const EXPLODE_DMG = 2;
const fx182On = () => !INSTANT && !reduced() && state.screen === 'battle';

// ======================= 1-3. The combos =======================
const COMBO182 = {
  shock:    { word: 'SHOCK!',    sub: `-${SHOCK_DMG} ✦`, c1: '#7fd8ff', c2: '#1a5fc0', teach: `Shock! Thunder met Water: ${SHOCK_DMG} damage and a stun. It's Shocked now, so no more Thunder on it this fight.` },
  overload: { word: 'OVERLOAD!', sub: '✦ STUN',          c1: '#fff36a', c2: '#c09000', teach: 'Overload! 10 Thunder stacks: it is stunned, and the 10 stacks are spent.' },
  boom:     { word: 'BOOM!',     sub: `-${EXPLODE_DMG} around`, c1: '#ffb040', c2: '#3f9a1f', teach: `Fire met Poison and blew up: ${EXPLODE_DMG} damage to everyone next to it. The Burn and Poison on it are gone.` },
};
function comboBanner182(u, kind) {
  const c = COMBO182[kind]; if (!c || !u) return;
  const seen = state.combos182 = state.combos182 || {};
  if (!seen[kind] && !INSTANT && !state.testMode) { seen[kind] = true; setTimeout(() => v180Call('Euler Lolar', 'art/cards/euler_thinking.jpg', c.teach, 5200), 900); }
  if (!fx182On() || kind !== 'boom') return; // Shock and Overload use the Thunder burst (stormFx) with their own word
  const id = u.id;
  setTimeout(() => {
    const slab = slabOf(id); if (!slab) return;
    const r = pageRect(slab), cx = r.left + r.width / 2, cy = r.top + r.height * 0.5;
    for (let j = 0; j < 10; j++) {
      const ang = j / 10 * 360 + rnd(-8, 8);
      const ln = fxNode('fx-line', { left: cx + 'px', top: cy + 'px', width: rnd(40, 70) + 'px', height: '4px', background: `linear-gradient(90deg, transparent, ${c.c1})` });
      fxPlay(ln, [{ transform: `rotate(${ang}deg) translateX(8px) scaleX(.1)`, opacity: 0 }, { transform: `rotate(${ang}deg) translateX(26px) scaleX(1)`, opacity: 1, offset: .35 }, { transform: `rotate(${ang}deg) translateX(46px) scaleX(.4)`, opacity: 0 }], { duration: 520, easing: 'ease-out' });
    }
    const el = fxNode('fx-combo', { left: cx + 'px', top: cy + 'px' }, `<b>${c.word}</b><span>${c.sub}</span>`);
    el.style.setProperty('--c1', c.c1); el.style.setProperty('--c2', c.c2);
    fxPlay(el, [
      { transform: 'translate(-50%,-50%) scale(2.6) rotate(-10deg)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(.92) rotate(-6deg)', opacity: 1, offset: .14 },
      { transform: 'translate(-50%,-50%) scale(1.05) rotate(-6deg)', opacity: 1, offset: .22 },
      { transform: 'translate(-50%,-50%) scale(1) rotate(-6deg)', opacity: 1, offset: .8 },
      { transform: 'translate(-50%,-90%) scale(.96) rotate(-6deg)', opacity: 0 },
    ], { duration: 1600, easing: 'ease-out' });
    slab.animate([{ filter: 'none' }, { filter: `brightness(1.7) drop-shadow(0 0 10px ${c.c1})` }, { filter: 'none' }], { duration: 420, easing: 'ease-out' });
    Sfx.crit && Sfx.crit();
  }, 200);
}
// The blast: a ring on the stone, then a fireball rolls to each neighbour, which flashes as it is hit.
function boomFx182(u, near) {
  if (!fx182On()) return;
  const id = u.id, ids = near.map(x => x.id);
  setTimeout(() => {
    const slab = slabOf(id); if (!slab) return;
    const r = pageRect(slab), cx = r.left + r.width / 2, cy = r.top + r.height * 0.5;
    const ring = fxNode('fx-boom182', { left: cx + 'px', top: cy + 'px' });
    fxPlay(ring, [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.6)', opacity: .9, offset: .5 }, { transform: 'translate(-50%,-50%) scale(2.1)', opacity: 0 }], { duration: 560, easing: 'ease-out' });
    slab.animate([{ transform: 'none' }, { transform: 'translate(-3px,2px)' }, { transform: 'translate(3px,-2px)' }, { transform: 'none' }], { duration: 260 });
    for (const nid of ids) {
      const t = slabOf(nid); if (!t) continue;
      const q = pageRect(t), tx = q.left + q.width / 2 - cx, ty = q.top + q.height * 0.5 - cy;
      const ball = fxNode('fx-ember182', { left: cx + 'px', top: cy + 'px' });
      fxPlay(ball, [{ transform: 'translate(-50%,-50%) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .2 }, { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(1.2)`, opacity: 1, offset: .85 }, { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(1.8)`, opacity: 0 }], { duration: 520, delay: 160, easing: 'cubic-bezier(.3,.7,.4,1)' });
      setTimeout(() => t.animate([{ filter: 'none' }, { filter: 'brightness(1.9) sepia(1) saturate(4) hue-rotate(-20deg)' }, { filter: 'none' }], { duration: 380 }), 600);
    }
    Sfx.impact && Sfx.impact('fire', 4);
  }, 150);
}
const toxOn182 = u => (u.tox || 0) > 0 || (isFoe166(u) ? zoneAt(u) > 0 : typeof pzoneAt === 'function' && pzoneAt(u.row, u.pos) > 0);
// Fire + Poison: any unit burning AND poisoned (or standing in a cloud) blows up.
function explodeCheck182() {
  if (state.screen !== 'battle') return false;
  let any = false;
  for (const u of [...livingMonsters(), ...livingHeroes().filter(h => !h.charmed)]) {
    if (u.hp <= 0 || !(u.burn > 0) || !toxOn182(u)) continue;
    any = true;
    const near = thunderNear(u).filter(x => x.hp > 0);
    u.burn = 0; u.tox = 0;
    const hit = near.map(x => `${unitName(x)} ${comboDamage(x, EXPLODE_DMG, 'Explosion', 'Fire + Poison')}`);
    log(`Boom! Fire and Poison blow up on ${unitName(u)}${hit.length ? `: ${hit.join(', ')} damage to its neighbours` : ' (nobody next to it)'}. Its Burn and Poison are spent.`);
    comboBanner182(u, 'boom'); boomFx182(u, near);
  }
  return any;
}
v141After = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  explodeCheck182();
  return r;
})(v141After);
burnTick = (base => async function () { // eslint-disable-line no-global-assign
  const r = await base.apply(this, arguments);
  if (explodeCheck182()) { render(); await pause(INSTANT ? 0 : 700); state.hits = {}; }
  return r;
})(burnTick);
pzoneTick = (base => async function () { // eslint-disable-line no-global-assign
  const r = await base.apply(this, arguments);
  if (explodeCheck182()) { render(); await pause(INSTANT ? 0 : 700); state.hits = {}; }
  return r;
})(pzoneTick);

// ======================= 4. Rules text =======================
{
  const THUNDER_TXT = `From Electric hits: the hit's number in stacks on the target, +1 on each of the 4 units next to it. Stacks stay all fight. 10 stacks = Overload: stunned, and the 10 are spent. Thunder + Water (Dampen), in either order = Shock: ${SHOCK_DMG} damage + stunned.`;
  const SHOCKED_TXT = `Immune to Thunder for the rest of the fight. It already took a Shock (Thunder + Water: ${SHOCK_DMG} damage + stun).`;
  if (typeof V170_WORDS !== 'undefined') { V170_WORDS.Thunder = THUNDER_TXT; V170_WORDS.Shocked = SHOCKED_TXT; }
  if (typeof GLOSSARY_ROWS !== 'undefined') for (const [title, text] of [['Thunder', THUNDER_TXT], ['Shocked', SHOCKED_TXT]]) {
    const row = GLOSSARY_ROWS.find(r => r[0][0] === title); if (!row) continue;
    row[2] = text; for (const w of row[0]) if (GLOSSARY[w.toLowerCase()]) GLOSSARY[w.toLowerCase()].text = text;
  }
  if (typeof KW !== 'undefined' && KW.E) KW.E.tip = `Electric damage adds Thunder: the hit's number on the target, +1 on the 4 units next to it. 10 Thunder = Overload (stun). Thunder + Water = Shock (${SHOCK_DMG} damage + stun).`;
  if (typeof RU170_MIX !== 'undefined') {
    const i = RU170_MIX.findIndex(m => /Thunder \+ Dampen/.test(m[3]));
    const shock = [['shock', '⚡3'], ['dampen', '💧'], [['hit', `-${SHOCK_DMG}`], ['stun', '✦✦'], ['charged', 'ϟ']], 'Thunder + Water = Shock', `In <b>either order</b>. The unit takes <b>${SHOCK_DMG} damage</b> and is Stunned (an enemy loses its action, a hero doesn't roll next turn). Then it is Shocked: no more Thunder on it this fight.`];
    const over = [['shock', '⚡8'], ['shock', 'Electric 2'], [['stun', '✦✦'], ['shock', '⚡0']], '10 Thunder = Overload', 'Thunder stacks. When a unit reaches <b>10</b> it Overloads: Stunned, and the 10 stacks are spent.'];
    const boom = [['burn', '🔥'], ['poison', '☠'], [['hit', `BOOM -${EXPLODE_DMG}`]], 'Fire + Poison = Explosion', `Burning and poisoned at once (a cloud counts), in either order: it blows up. Every unit <b>next to it</b> (left, right, front, back) takes <b>${EXPLODE_DMG} damage</b>. Its Burn and Poison are spent.`];
    if (i >= 0) RU170_MIX.splice(i, 1, shock, over); else RU170_MIX.push(shock, over);
    const k = RU170_MIX.findIndex(m => /Kalius/.test(m[3]));
    if (k >= 0) { RU170_MIX.splice(k, 0, boom); RU170_MIX[k + 1][4] = 'With Kalius on your team (his Alchemy passive), an enemy burning and poisoned at once also gets Doom 2, before it blows up.'; }
    else RU170_MIX.push(boom);
  }
  if (typeof RU_STATUS !== 'undefined') { const row = RU_STATUS.find(r => r[0] === 'shock'); if (row) row[3] = THUNDER_TXT; }
}

// ======================= 5. Luke: one speech bubble with Yes / No, until you answer =======================
lukeDuelCheck = function () { // eslint-disable-line no-global-assign
  if (v180Kind() !== 'luke' || INSTANT || !state.v180 || state.v180.lukeAsked) return;
  const luke = state.monsters.find(m => m.kind === 'Luke Simitar' && m.hp > 0);
  if (!luke || luke.hp > luke.maxHp * V180.lukeDuelAt || livingMonsters().length < 2) return;
  state.v180.lukeAsked = true; state.v180.lukeOffer = true;
  Sfx.reveal && Sfx.reveal(false);
  lukeBubble182();
};
function lukeBubble182() {
  const g = state.v180, luke = state.monsters.find(m => m.kind === 'Luke Simitar' && m.hp > 0);
  let b = document.querySelector('.luke-ask182');
  const show = g && g.lukeOffer && luke && v180Kind() === 'luke' && ['assign', 'intent'].includes(state.phase) && !state.rolling;
  if (!show) { if (b) b.remove(); if (g && g.lukeOffer && !luke) g.lukeOffer = false; return; }
  const el = foeEl180(luke); if (!el) return;
  if (!b) {
    b = document.createElement('div'); b.className = 'foe-say luke-ask182';
    b.innerHTML = `<p>Hold it, partner! A duel? Just you and me in the Arena.</p><div class="la-btns"><button data-v="yes">Duel!</button><button data-v="no">No</button></div>`;
    b.addEventListener('click', e => {
      const v = e.target.closest('button') && e.target.closest('button').dataset.v; if (!v) return;
      e.stopPropagation(); Sfx.select && Sfx.select();
      state.v180.lukeOffer = false; b.remove();
      const lk = state.monsters.find(m => m.kind === 'Luke Simitar' && m.hp > 0); if (!lk) return;
      if (v === 'yes') lukeDuelGo(lk); else foeSay(lk.id, 'Your funeral, partner.', 1800);
    });
    document.body.appendChild(b);
  }
  // over Luke's stone, kept inside the phone column
  const r = pageRect(el), col = (document.querySelector('.field') || document.body).getBoundingClientRect();
  const w = b.offsetWidth || 240, lo = col.left + scrollX + 6 + w / 2, hi = col.right + scrollX - 6 - w / 2;
  const x = Math.min(Math.max(r.left + r.width / 2, lo), Math.max(lo, hi));
  Object.assign(b.style, { position: 'absolute', left: x + 'px', top: Math.max(4, r.top - 6) + 'px' });
}
render = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  try { lukeBubble182(); } catch (e) { console.warn('v182 luke', e); }
  return r;
})(render);

// ======================= 6. The spies' opening, slower =======================
if (typeof INTRO180 !== 'undefined') {
  INTRO180.spies = INTRO180.spiesHard = async () => {
    const kar = state.monsters.find(m => (m.kind || m.name) === 'Karibo');
    if (kar) { speechBubble(kar, 'Gas the docks!', true); flash(kar.id, 'is-attacking'); } else v180Call('Karibo', KARIBO_FACE, 'Gas the docks!', 2200);
    await v180Wait(1800);
    const cells = ROWS.flatMap(r => [0, 1, 2].map(p => `${r}:${p}`));
    Sfx.poison && Sfx.poison();
    for (const c of cells) { addPzone(c, V180.spiesPoison); if (!INSTANT) { render(); await v180Wait(170); } }
    log(`The docks are gassed: every square of your board has a Poison ${V180.spiesPoison} cloud.`);
    await v180Wait(900);
    v180Call('Euler Lolar', 'art/cards/euler_stern.jpg', `Gas on every square! Whoever ends a turn in it gets Poison ${V180.spiesPoison}.`, 4600);
    await v180Wait(5000);
    if (kar) flash(kar.id, 'is-attacking');
    v180Call('Euler Lolar', 'art/cards/euler_thinking.jpg', 'Karibo leads them (the red sash on her stone). Take her down and the spies scatter.', 4600);
    await v180Wait(5000);
  };
}

