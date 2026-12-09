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
const jcPrice = it => it.kind === 'hero' ? RECRUITS[it.key].price : RARITY[(it.kind === 'gear' ? ITEMS : CONSUMABLES)[it.key].rarity].price;
const jcDef = it => it.kind === 'hero' ? { name: HEROES[it.key].name, rarity: RECRUITS[it.key].rarity, desc: `${HEROES[it.key].role} · ${HEROES[it.key].levels[1].hp} HP. ${HEROES[it.key].notes[1]} Joins the party.`, pic: HEROES[it.key].portrait }
  : (it.kind === 'ty' ? TY_OFFERS : it.kind === 'gear' ? ITEMS : CONSUMABLES)[it.key];
function jcStock() {
  const gear = drawGear(6, () => true, itemDropWeight).map(key => ({ kind: 'gear', key })); // v141: tiered like the rewards
  // bag items fill the rest, so all 6 compartments always hold something
  const bag = drawItems(6 - gear.length, () => true, { Common: 1, Uncommon: 3, Rare: 3, 'Super Rare': 1.2 }).map(key => ({ kind: 'bag', key }));
  const out = [...bag, ...gear];
  if (typeof RECRUITS !== 'undefined' && Math.random() < 0.35) { // v144: sometimes a recruit sits in one compartment (Claude's rate)
    const owned = new Set([...(state.heroes || []), ...(state.dock || []), ...(state.fallen || [])].map(h => h.hero));
    const pool = Object.keys(RECRUITS).filter(k => !owned.has(k));
    if (pool.length) out[out.length - 1] = { kind: 'hero', key: pick(pool) };
  }
  return shuffle(out).map(x => ({ ...x, sold: false }));
}
// opts.preview (the Animations tab): nothing is bought for real and the run isn't touched; opts.done runs when he's gone.
function openJacha(opts = {}) {
  state.jacha = { stage: 'walk', items: jcStock(), sel: null, preview: !!opts.preview, done: opts.done || null, phase: state.phase };
  if (!opts.preview) state.phase = 'jacha';
  jcBuild(); render();
  if (INSTANT || reduced()) return jcShop();
  // black, then only rain and a blur, then "HEY! YOU!" in pixel letters, then he steps out of the rain. His line waits for the shop.
  const live = () => state.jacha && state.jacha.stage === 'walk';
  Sfx.rumble && Sfx.rumble();
  setTimeout(() => live() && Sfx.shock && Sfx.shock(), 2300);  // HEY!
  setTimeout(() => live() && Sfx.shock && Sfx.shock(), 2900);  // YOU!
  [4300, 4900, 5500, 6100].forEach(t => setTimeout(() => live() && Sfx.knock && Sfx.knock(.5), t)); // footsteps on wet stone
  state.jacha.walkTimer = setTimeout(jcShop, 8600);
}
function jcBuild() {
  const el = $('jacha'), j = state.jacha;
  const slots = j.items.map((it, i) => {
    const d = jcDef(it), [l, t, w, h] = JACHA.slots[i];
    return `<button class="jc-slot rar" data-action="jcSel" data-id="${i}" style="left:${l}%;top:${t}%;width:${w}%;height:${h}%;--rar:${RARITY[d.rarity].color};--i:${i}" title="${escA(d.name)}">
      <span class="jc-ico">${d.pic ? `<img class="jc-rc" src="${art(d.pic)}" alt="">` : icon(d.icon)}</span>${it.kind === 'gear' ? '<i class="jc-tag">Gear</i>' : it.kind === 'hero' ? '<i class="jc-tag">Recruit</i>' : ''}<b class="jc-price">${icon('coin')}${jcPrice(it)}</b></button>`;
  }).join('');
  el.innerHTML = `<div class="jc-col">
    <div class="jc-bg" style="background-image:url(${art('art/jacha/alley.jpg')})"></div>
    <div class="jc-walk"><img src="${art('art/jacha/walk.jpg')}" alt=""><i class="jc-blur"></i><i class="jc-rain"></i><i class="jc-rain r2"></i>
      <div class="jc-hey"><span>HEY!</span><span>YOU!</span></div><button class="jc-skip" data-action="jcSkip">Tap to skip ▸</button></div>
    <div class="jc-shop">
      <div class="jc-rainbox"><i class="jc-rain"></i><i class="jc-rain r2"></i></div>
      <img class="jc-smoke s1" src="${art('art/jacha/smoke1.png')}" alt=""><img class="jc-smoke s2" src="${art('art/jacha/smoke2.png')}" alt="">
      <div class="jc-banner"><img src="${art('art/jacha/banner.png')}" alt=""><h2>${JACHA.title}</h2><small>${JACHA.sub}</small></div>
      <div class="jc-sign"><img src="${art('art/jacha/sign.png')}" alt=""><div class="jc-sign-txt"><span class="jc-who">${JACHA.who}</span><p class="jc-say"></p></div></div>
      <div class="jc-face">${['sly', 'laugh', 'facepalm'].map(m => `<img class="jc-face-pic${m === 'sly' ? ' is-on' : ''}" data-mood="${m}" src="${art(`art/jacha/face_${m}.jpg`)}" alt="">`).join('')}<img class="jc-frame" src="${art('art/jacha/frame.png')}" alt=""></div>
      <img class="jc-cloth" src="${art('art/jacha/cloth.png')}" alt="">
      <div class="jc-case"><img src="${art('art/jacha/case.png')}" alt="">${slots}</div>
      <span class="jc-gold hud-chip">${icon('coin')}<b>${state.gold}</b></span>
      <button class="jc-btn jc-back" data-action="jcBack"><img src="${art('art/jacha/btn_purple.png')}" alt=""><span>← Back</span></button>
      <button class="jc-btn jc-deal" data-action="jcDeal" disabled><img src="${art('art/jacha/btn_gold.png')}" alt=""><span>${icon('coin')} Deal</span></button>
    </div>
    <div class="jc-dark"></div>
  </div>`;
  el.className = 'jacha is-open is-walk';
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
  setTimeout(() => jcType('.jc-sign .jc-say', JACHA.hello, 36, () => setTimeout(() => state.jacha && state.jacha.sel == null && jcType('.jc-sign .jc-say', JACHA.deal, 38), INSTANT ? 0 : 1600)), INSTANT ? 0 : 900);
}
function jcSel(i) {
  const j = state.jacha; i = Number(i); const it = j && j.items[i];
  if (!it || it.sold || j.stage !== 'shop') return;
  j.sel = j.sel === i ? null : i;
  document.querySelectorAll('#jacha .jc-slot').forEach((b, k) => b.classList.toggle('is-sel', k === j.sel));
  const deal = document.querySelector('#jacha .jc-deal');
  if (j.sel == null) { deal.disabled = true; return jcType('.jc-sign .jc-say', JACHA.deal, 18); }
  const d = jcDef(it), price = jcPrice(it);
  deal.disabled = false; deal.classList.toggle('is-poor', state.gold < price);
  const p = document.querySelector('#jacha .jc-sign .jc-say'); clearTimeout(p._t);
  p.innerHTML = `<b>${d.name}</b> <em style="color:${RARITY[d.rarity].color}">${d.rarity}</em><br>${d.desc}<br><span class="jc-cost">${icon('coin')} ${price}${it.kind === 'gear' ? ' · gear, give it on the Team screen' : ''}</span>`;
  Sfx.select();
}
function jcDeal() {
  const j = state.jacha; const it = j && j.sel != null && j.items[j.sel];
  if (!it || it.sold) return;
  const price = jcPrice(it);
  if (!j.preview && state.gold < price) { Sfx.cancel && Sfx.cancel(); jcMood('facepalm'); return jcType('.jc-sign .jc-say', JACHA.broke, 30); }
  it.sold = true;
  if (!j.preview) {
    state.gold -= price;
    if (it.kind === 'hero') (j.joined = j.joined || []).push(it.key); // v144: they join when you leave the shop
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
  jcMood('laugh'); jcType('.jc-sign .jc-say', pick(JACHA.sold), 30);
}
function jcBack() {
  const j = state.jacha; if (!j || j.leaving) return;
  j.leaving = true;
  jcMood('laugh', 9999); jcType('.jc-sign .jc-say', JACHA.bye, 26);
  setTimeout(() => {
    $('jacha').classList.add('is-leaving');
    setTimeout(() => { const pv = j.preview, done = j.done, joined = j.joined || []; closeJacha(); if (pv) { if (done) done(); } else if (joined.length && !INSTANT) { state.screen = 'map'; state.phase = 'map'; joined.forEach(k => recruitJoin(k, 'step')); } else eventDone(); }, INSTANT ? 0 : 650);
  }, INSTANT ? 0 : 1400);
}
function closeJacha() {
  if (state.jacha) clearTimeout(state.jacha.walkTimer);
  state.jacha = null;
  const el = $('jacha'); if (el) { el.className = 'jacha'; el.innerHTML = ''; }
  document.body.classList.remove('jacha-on');
}
