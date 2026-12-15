// N. Jacha's Secret Emporium: a LadTown exploration event (user, 2026-12-04).
// He walks up out of the rain (a short push-in on his art), says his line, then the hub opens: his open briefcase
// on a velvet table holds 6 random items (4 from the bag pool, 2 pieces of gear). Tap one to see it, Deal buys it.
// His two lines are the user's: "I know you work for Euler, you must be rrrrich-ah!" and "Shall we strike a deal?".
// The rest of his talk is Claude's placeholder. Prices = the item's rarity price.
const JACHA = {
  who: 'N. Jacha',
  title: "N. Jacha's Secret Emporium",
  sub: 'Only for the privileged.',
  hello: 'I know you work for Euler. You must be rrrrich-ah!',
  deal: 'Shall we strike a deal?',
  sold: ['A pleasure, hero.', 'Heh. Euler pays you well.', 'Use it wisely-ah.', 'No refunds. Ever.'],
  broke: 'No gold, no deal-ah.',
  bye: 'Until we meet again... in the rain.',
  // where the 6 compartments sit on art/jacha/case.png, in % of the case image: [left, top, width, height]
  slots: [[9.5, 45.5, 26.6, 13], [39, 45.5, 22.4, 13], [64.4, 45.5, 26.6, 13], [9.3, 60.6, 26.8, 14], [39, 60.6, 22.6, 14], [64.4, 60.6, 26.6, 14]],
};
// v144 (user): recruits sell here too: Rare 40g, Super Rare 40g or 80g (RECRUITS in v144.js)
// v145: the same shop runs other bazaars (Clyde's library, Doctor Apple Door): state.jacha.cfg overrides JACHA.
const jcCfg = () => ({ ...JACHA, ...((state.jacha && state.jacha.cfg) || {}) });
const jcPrice = it => (state.jacha && state.jacha.cfg && state.jacha.cfg.free) ? 0 : it.price != null ? it.price : it.kind === 'hero' ? RECRUITS[it.key].price : it.kind === 'revive' ? 80 : RARITY[(it.kind === 'gear' ? ITEMS : CONSUMABLES)[it.key].rarity].price;
const jcDef = it => it.kind === 'hero' ? { name: HEROES[it.key].name.replace(/ \d$/, ''), rarity: (RECRUITS[it.key] || { rarity: 'Super Rare' }).rarity, desc: `${HEROES[it.key].role} · ${HEROES[it.key].levels[1].hp} HP. ${RECRUITS[it.key] && RECRUITS[it.key].entry ? 'An SGE girl from the palace.' : HEROES[it.key].notes[1]} Joins the party.`, pic: HEROES[it.key].portrait }
  : it.kind === 'revive' ? { name: 'Raise the dead', rarity: 'Rare', desc: 'One of your fallen gets up again, at full HP, with their gear. You pick who.', pic: 'art/cards/cemetery.jpg' }
  : (it.kind === 'ty' ? TY_OFFERS : it.kind === 'gear' ? ITEMS : CONSUMABLES)[it.key];
function jcStock() {
  const gear = drawGear(6, () => true, itemDropWeight).map(key => ({ kind: 'gear', key })); // v141: tiered like the rewards
  // bag items fill the rest, so all 6 compartments always hold something
  const bag = drawItems(6 - gear.length, () => true, { Common: 1, Uncommon: 3, Rare: 3, 'Super Rare': 1.2 }).map(key => ({ kind: 'bag', key }));
  const out = [...bag, ...gear];
  // v145 (user): a recruit counts as one slot next to the item families of its tier, so each gear compartment can be one
  if (typeof recruitSwap === 'function') for (let i = 0; i < out.length; i++) if (out[i].kind === 'gear') { const k = recruitSwap(out[i].key, out); if (k) out[i] = { kind: 'hero', key: k }; }
  return shuffle(out).map(x => ({ ...x, sold: false }));
}
// opts.preview (the Animations tab): nothing is bought for real and the run isn't touched; opts.done runs when he's gone.
function openJacha(opts = {}) {
  state.jacha = { stage: 'walk', cfg: opts.cfg || null, items: (opts.items || jcStock()).map(x => ({ sold: false, ...x })), sel: null, bought: 0, preview: !!opts.preview, done: opts.done || null, phase: state.phase };
  if (!opts.preview) state.phase = 'jacha';
  jcBuild(); render();
  const intro = (opts.cfg || {}).intro;
  if (INSTANT || reduced() || intro === 'none') return jcShop();
  if (intro === 'psst') { // v145 Apple Door: black, "Psst. I need money.", then her card, then the shop
    setTimeout(() => state.jacha && state.jacha.stage === 'walk' && jcType('.jc-psst', jcCfg().psst, 70), 700);
    state.jacha.walkTimer = setTimeout(jcShop, 6400);
    return;
  }
  // black, then only rain and a blur, then "HEY! YOU!" in pixel letters, then he steps out of the rain. His line waits for the shop.
  const live = () => state.jacha && state.jacha.stage === 'walk';
  Sfx.rumble && Sfx.rumble();
  setTimeout(() => live() && Sfx.shock && Sfx.shock(), 2300);  // HEY!
  setTimeout(() => live() && Sfx.shock && Sfx.shock(), 2900);  // YOU!
  [4300, 4900, 5500, 6100].forEach(t => setTimeout(() => live() && Sfx.knock && Sfx.knock(.5), t)); // footsteps on wet stone
  state.jacha.walkTimer = setTimeout(jcShop, 8600);
}
function jcBuild() {
  const el = $('jacha'), j = state.jacha, C = jcCfg(), shelf = !!C.shelf;
  const slots = j.items.map((it, i) => {
    const d = jcDef(it), [l, t, w, h] = JACHA.slots[i], pos = shelf ? '' : `left:${l}%;top:${t}%;width:${w}%;height:${h}%;`;
    return `<button class="jc-slot rar" data-action="jcSel" data-id="${i}" style="${pos}--rar:${RARITY[d.rarity].color};--i:${i}" title="${escA(d.name)}">
      <span class="jc-ico">${d.pic ? `<img class="jc-rc" src="${art(d.pic)}" alt="">` : icon(d.icon)}</span>${it.kind === 'gear' ? `<i class="jc-tag">${C.gearTag || 'Gear'}</i>` : it.kind === 'hero' ? '<i class="jc-tag">Recruit</i>' : it.kind === 'revive' ? '<i class="jc-tag">Revive</i>' : ''}<b class="jc-price">${C.free ? 'Free' : icon('coin') + jcPrice(it)}</b>${shelf ? `<em class="jc-label">${d.name}</em>` : ''}</button>`;
  }).join('');
  const rain = C.rain === false ? '' : '<i class="jc-rain"></i><i class="jc-rain r2"></i>';
  const walk = C.intro === 'psst' ? `<div class="jc-walk is-psst"><p class="jc-psst"></p><img class="jc-card" src="${art(C.card)}" alt=""><button class="jc-skip" data-action="jcSkip">Tap to skip ▸</button></div>`
    : `<div class="jc-walk"><img src="${art('art/jacha/walk.jpg')}" alt=""><i class="jc-blur"></i>${rain}
      <div class="jc-hey"><span>HEY!</span><span>YOU!</span></div><button class="jc-skip" data-action="jcSkip">Tap to skip ▸</button></div>`;
  const faces = C.faces || { sly: 'art/jacha/face_sly.jpg', laugh: 'art/jacha/face_laugh.jpg', facepalm: 'art/jacha/face_facepalm.jpg' };
  el.innerHTML = `<div class="jc-col">
    <div class="jc-bg" style="background-image:url(${art(C.bg || 'art/jacha/alley.jpg')})"></div>
    ${walk}
    <div class="jc-shop">
      <div class="jc-rainbox">${rain}</div>
      <img class="jc-smoke s1" src="${art('art/jacha/smoke1.png')}" alt=""><img class="jc-smoke s2" src="${art('art/jacha/smoke2.png')}" alt="">
      <div class="jc-banner"><img src="${art('art/jacha/banner.png')}" alt=""><h2>${C.title}</h2><small>${C.sub}</small></div>
      <div class="jc-sign"><img src="${art('art/jacha/sign.png')}" alt=""><div class="jc-sign-txt"><span class="jc-who">${C.who}</span><p class="jc-say"></p></div></div>
      <div class="jc-face">${['sly', 'laugh', 'facepalm'].map(m => `<img class="jc-face-pic${m === 'sly' ? ' is-on' : ''}" data-mood="${m}" src="${art(faces[m])}" alt="" style="object-position:${C.faceAt || '50% 20%'}">`).join('')}<img class="jc-frame" src="${art('art/jacha/frame.png')}" alt=""></div>
      ${shelf ? '' : `<img class="jc-cloth" src="${art('art/jacha/cloth.png')}" alt="">`}
      ${shelf ? `<div class="jc-case is-shelf"><div class="jc-shelf">${slots}</div></div>` : `<div class="jc-case"><img src="${art('art/jacha/case.png')}" alt="">${slots}</div>`}
      <span class="jc-gold hud-chip">${icon('coin')}<b>${state.gold}</b></span>
      <button class="jc-btn jc-back" data-action="jcBack"><img src="${art('art/jacha/btn_purple.png')}" alt=""><span>← ${C.backLabel || 'Back'}</span></button>
      <button class="jc-btn jc-deal" data-action="jcDeal" disabled><img src="${art('art/jacha/btn_gold.png')}" alt=""><span>${C.free ? 'Take' : `${icon('coin')} Deal`}</span></button>
    </div>
    <div class="jc-pick"></div>
    <div class="jc-dark"></div>
  </div>`;
  el.className = 'jacha is-open is-walk' + (C.cls ? ' ' + C.cls : '');
  document.body.classList.add('jacha-on');
}
// Typewriter for his lines (a soft blip per letter). Calls done when the line is out.
function jcType(sel, text, ms, done) {
  const p = document.querySelector('#jacha ' + sel); if (!p) return;
  clearTimeout(p._t); p.textContent = ''; let i = 0;
  const step = () => {
    if (!p.isConnected) return;
    p.textContent = text.slice(0, ++i);
    if (i % 3 === 1 && Sfx.typeBlip) Sfx.typeBlip();
    if (i < text.length) p._t = setTimeout(step, /[.,!?]/.test(text[i - 1]) ? ms * 6 : ms); else if (done) done();
  };
  if (INSTANT) { p.textContent = text; return done && done(); }
  step();
}
// His face: sly (default), laugh (a sale), facepalm (you can't pay). It goes back to sly after a while.
function jcMood(m, back = 2600) {
  document.querySelectorAll('#jacha .jc-face-pic').forEach(i => i.classList.toggle('is-on', i.dataset.mood === m));
  const j = state.jacha; if (!j) return;
  clearTimeout(j.moodT); if (m !== 'sly') j.moodT = setTimeout(() => jcMood('sly'), back);
}
function jcSkip() { if (state.jacha && state.jacha.stage === 'walk') jcShop(); }
function jcShop() {
  const j = state.jacha; if (!j || j.stage === 'shop') return;
  clearTimeout(j.walkTimer);
  j.stage = 'shop';
  const el = $('jacha'); el.classList.remove('is-walk'); el.classList.add('is-shop');
  if (!INSTANT) { Sfx.knock && Sfx.knock(.5); setTimeout(() => Sfx.reveal && Sfx.reveal(false), 700); j.items.forEach((_, i) => setTimeout(() => Sfx.pop(i + 1), 1100 + i * 110)); }
  if (j.items.some(it => it.kind === 'hero' && it.key === 'regicide') && typeof regicideSays === 'function') regicideSays(); // v144
  const C = jcCfg();
  setTimeout(() => jcType('.jc-sign .jc-say', C.hello, 36, () => setTimeout(() => state.jacha && state.jacha.sel == null && jcType('.jc-sign .jc-say', C.deal, 38), INSTANT ? 0 : 1600)), INSTANT ? 0 : 900);
}
function jcSel(i) {
  const j = state.jacha; i = Number(i); const it = j && j.items[i];
  if (!it || it.sold || j.stage !== 'shop') return;
  j.sel = j.sel === i ? null : i;
  document.querySelectorAll('#jacha .jc-slot').forEach((b, k) => b.classList.toggle('is-sel', k === j.sel));
  const deal = document.querySelector('#jacha .jc-deal');
  if (j.sel == null) { deal.disabled = true; return jcType('.jc-sign .jc-say', jcCfg().deal, 18); }
  const d = jcDef(it), price = jcPrice(it);
  deal.disabled = false; deal.classList.toggle('is-poor', state.gold < price);
  const p = document.querySelector('#jacha .jc-sign .jc-say'); clearTimeout(p._t);
  p.innerHTML = `<b>${d.name}</b> <em style="color:${RARITY[d.rarity].color}">${d.rarity}</em><br>${d.desc}<br><span class="jc-cost">${jcCfg().free ? 'Free' : `${icon('coin')} ${price}`}${it.kind === 'gear' ? ' · gear, give it on the Team screen' : ''}</span>`;
  Sfx.select();
}
function jcDeal() {
  const j = state.jacha; const it = j && j.sel != null && j.items[j.sel];
  if (!it || it.sold) return;
  const price = jcPrice(it), C = jcCfg();
  if (!j.preview && state.gold < price) { Sfx.cancel && Sfx.cancel(); jcMood('facepalm'); return jcType('.jc-sign .jc-say', C.broke, 30); }
  if (it.kind === 'revive' && !j.preview && !(state.fallen || []).length) { Sfx.cancel && Sfx.cancel(); jcMood('facepalm'); return jcType('.jc-sign .jc-say', C.noDead || 'Nobody to raise.', 30); }
  if (it.kind === 'revive' && !j.preview && !j.reviveAt) return jcRevivePick(); // v145: pick who gets up first
  it.sold = true; j.bought++;
  if (!j.preview) {
    state.gold -= price;
    if (it.kind === 'revive') { const h = state.fallen.splice(j.reviveAt - 1, 1)[0]; j.reviveAt = null; Object.assign(h, { dead: false, hp: h.maxHp, killedBy: null, diedAt: null, diedT: null, phasing: false }); (j.revived = j.revived || []).push(h); log(`${h.name} gets up again.`); }
    else if (it.kind === 'hero') (j.joined = j.joined || []).push(it.key); // v144: they join when you leave the shop
    else if (it.kind === 'gear') (state.stash = state.stash || []).push(it.key); else state.bag[it.key] = (state.bag[it.key] || 0) + 1;
    log(`Bought ${jcDef(it).name} from N. Jacha for ${price} gold.`);
  }
  const slot = document.querySelectorAll('#jacha .jc-slot')[j.sel];
  if (slot) { slot.classList.remove('is-sel'); slot.classList.add('is-sold'); }
  j.sel = null;
  document.querySelector('#jacha .jc-deal').disabled = true;
  document.querySelector('#jacha .jc-gold b').textContent = state.gold;
  Sfx.block && Sfx.block(); Sfx.pop(4);
  if (!j.preview) saveRun();
  if (C.limit && j.bought >= C.limit) document.querySelectorAll('#jacha .jc-slot').forEach((b, k) => { if (!j.items[k].sold) { j.items[k].sold = true; b.classList.add('is-locked'); } }); // Clyde: one spell
  jcMood('laugh'); jcType('.jc-sign .jc-say', pick(C.sold), 30);
}
// v145: Apple Door's revive: a row of your fallen; tap one to bring them back (then the deal goes through).
function jcRevivePick() {
  const box = document.querySelector('#jacha .jc-pick'); if (!box) return;
  box.innerHTML = `<div class="jc-pick-in"><b>Who gets up?</b><div class="jc-pick-row">${state.fallen.map((h, i) => `<button class="jc-pick-one" data-action="jcRevive" data-id="${i + 1}"><img src="${art(portraitSrc(h))}" alt=""><span>${h.nick || h.name}</span></button>`).join('')}</div><button class="jc-pick-x" data-action="jcRevive" data-id="0">Never mind</button></div>`;
  box.classList.add('is-on'); Sfx.select && Sfx.select();
}
function jcRevive(i) {
  const j = state.jacha, box = document.querySelector('#jacha .jc-pick'); if (box) { box.classList.remove('is-on'); box.innerHTML = ''; }
  if (!j || !Number(i)) return;
  j.reviveAt = Number(i); jcDeal();
}
const portraitSrc = h => { const d = HEROES[h.hero] || {}; const p = h.portrait || d.portrait; return Array.isArray(p) ? p[0] : p || d.card || 'art/cards/cemetery.jpg'; };
function jcBack() {
  const j = state.jacha; if (!j || j.leaving) return;
  j.leaving = true;
  const C = jcCfg();
  jcMood('laugh', 9999); jcType('.jc-sign .jc-say', C.bye, 26);
  setTimeout(() => {
    $('jacha').classList.add('is-leaving');
    setTimeout(() => {
      const pv = j.preview, done = j.done, joined = j.joined || [], revived = j.revived || []; closeJacha();
      if (pv) { if (done) done(); return; }
      if (INSTANT) { joined.forEach(k => recruitJoin(k)); revived.forEach(h => state.heroes.push({ ...h, row: 'front', pos: 0 })); }
      if (C.onLeave) return C.onLeave(j);
      if ((joined.length || revived.length) && !INSTANT) { state.screen = 'map'; state.phase = 'map'; joined.forEach(k => recruitJoin(k, 'step')); revived.forEach(h => welcome(h, 'step')); render(); } else eventDone();
    }, INSTANT ? 0 : 650);
  }, INSTANT ? 0 : 1400);
}
function closeJacha() {
  if (state.jacha) clearTimeout(state.jacha.walkTimer);
  state.jacha = null;
  const el = $('jacha'); if (el) { el.className = 'jacha'; el.innerHTML = ''; }
  document.body.classList.remove('jacha-on');
}
