// LadianDice v167 (user, Dec 15): passive gems v2, a prettier Boost, no generic Ult title cards, Kichiro's
// "I SAW THIS!", and the camera follows Laedina's newcomer.
//   Gems     every passive (heroes, pawns, monsters) is a cut gem in its owner's colour: on the stone, in the mini
//            cards, on the character card and on the Arena plaques. Tap or hover = the rule. When the passive fires the
//            gem flares (glow, rays, sparks) and its name pops over the stone; aura passives keep it softly lit.
//   Boost    a gold column of chevrons, a ring and a big "+N" that pops off the boosted die (Empower in orange).
//   Ults     the generic title-card cut-in is gone (the user will design them one hero at a time: ULT_CUTINS[key]).

// ======================= 1. the passive gem =======================
// Monster passives: name, rule, gem colour.
const FOE_GEM_COLOR = { orcHeal: '#5fd04a', noCurse: '#b06cff', thornGrow: '#ff4a3a', tideVeil: '#3ac8ff', kitanTaunt: '#ff5a3a', curseHold: '#c070ff' };
const vivid = hex => { // the owner's colour, pushed bright enough to read as a lit gem
  try {
    const n = parseInt(String(hex).slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const mx = Math.max(r, g, b) || 1, k = Math.max(1, 230 / mx); r = Math.min(255, r * k); g = Math.min(255, g * k); b = Math.min(255, b * k);
    return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  } catch (e) { return '#ffd34a'; }
};
// Every passive a unit has: [{ id, name, text, lv, color }].
function unitPassives(u) {
  if (!u) return [];
  try {
    if (u.hero && HEROES[u.hero] && !HEROES[u.hero].foe) {
      const d = HEROES[u.hero], col = vivid(d.color || '#d9a646');
      const list = !u.pawn && typeof passivesOf === 'function' ? passivesOf(u.hero, u.level) : d.passive ? [d.passive] : [];
      return list.map(p => ({ ...p, color: col }));
    }
    const p = typeof passiveOf === 'function' ? passiveOf(u) : null;
    if (!p) return [];
    const t = (typeof FOE_PASSIVE_TEXT !== 'undefined' && FOE_PASSIVE_TEXT[p]) || [p, ''];
    return [{ id: p, name: t[0], text: t[1], lv: 1, color: FOE_GEM_COLOR[p] || '#ff8a5a' }];
  } catch (e) { return []; }
}
// Passives on a name (cards for units that aren't on the board).
function passivesByName(name, heroKey, level) {
  if (heroKey && HEROES[heroKey] && !HEROES[heroKey].foe) return unitPassives({ hero: heroKey, level: level || 1, pawn: HEROES[heroKey].category !== 'Hero' });
  const p = typeof FOE_PASSIVE !== 'undefined' && FOE_PASSIVE[name];
  if (!p) return [];
  const t = (typeof FOE_PASSIVE_TEXT !== 'undefined' && FOE_PASSIVE_TEXT[p]) || [p, ''];
  return [{ id: p, name: t[0], text: t[1], lv: 1, color: FOE_GEM_COLOR[p] || '#ff8a5a' }];
}
// Aura passives keep their gem softly lit while they are "on".
function passiveLit(u, id) {
  try {
    if (!u || state.screen !== 'battle') return false;
    switch (id) {
      case 'tideRising': return dampenOnField() > 0;
      case 'bloodScent': return (u.ultBonus || 0) > 0;
      case 'burnFeast': return livingMonsters().some(m => m.burn > 0);
      case 'undeadBoost': return undeadOnField() > 0;
      case 'herGirls': return livingHeroes().some(x => x !== u && isSGE(x) && !x.charmed);
      case 'foresight': return livingHeroes().some(h => h.roll && !h.used && ['Boost', 'Empower'].includes(h.roll.action));
      case 'tideVeil': return typeof foeVeiled === 'function' && foeVeiled(u);
      case 'thornGrow': return (u.thorns || 0) > 0;
    }
  } catch (e) { /* not on the board */ }
  return false;
}
// v167b/c (user: "square, retro, more gemlike, glow only when the passive is active"): a cut stone in a gold setting.
function gemHtml(p, o = {}) {
  const cls = ['pgem', o.size ? 'is-' + o.size : '', o.lit ? 'is-lit' : ''].filter(Boolean).join(' ');
  return `<span class="${cls}" tabindex="0" role="button" style="--gc:${p.color}" data-pu="${o.uid || ''}" data-pid="${escA(p.id || '')}" data-gt="${escA(p.name || '')}" data-gx="${escA(p.text || '')}" data-gl="${p.lv || 1}" aria-label="Passive: ${escA(p.name || '')}"><i class="g-core"></i><i class="g-glint"></i><i class="g-tw"></i><i class="g-tw"></i><i class="g-tw"></i><i class="g-tw"></i></span>`;
}
function gemsFor(u) {
  const ps = unitPassives(u); if (!ps.length) return '';
  return `<span class="pgems">${ps.map((p, i) => gemHtml(p, { uid: u.id, i, lit: passiveLit(u, p.id) })).join('')}</span>`;
}
// Tap or hover: the rule, in the game's keyword pop-up.
function gemPopHtml(el) {
  const lv = Number(el.dataset.gl || 1), c = el.style.getPropertyValue('--gc') || '#ffd34a';
  return `<div class="gem-pop" style="--gc:${c}">${gemHtml({ id: '', name: el.dataset.gt, text: '', color: c }, { size: 'md', lit: true })}<div><b class="gl-t">${lv > 1 ? `L${lv} · ` : ''}Passive · ${escA(el.dataset.gt || '')}</b><span>${typeof glossHtml === 'function' ? glossHtml(el.dataset.gx || '') : escA(el.dataset.gx || '')}</span></div></div>`;
}
document.addEventListener('click', e => {
  const g = e.target instanceof Element && e.target.closest('.pgem'); if (!g || g.closest('.gem-pop')) return;
  e.stopPropagation(); e.preventDefault();
  sidePop(g, gemPopHtml(g));
}, true);
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const g = e.target instanceof Element && e.target.closest('.pgem'); if (!g || g.closest('.gem-pop') || g._pop) return;
  g._pop = true; sidePop(g, gemPopHtml(g));
  const out = () => { g._pop = false; g.removeEventListener('pointerleave', out); setTimeout(() => { if (!g._pop && typeof glossClose === 'function') glossClose(0); }, 60); };
  g.addEventListener('pointerleave', out);
});

// ---------- where the gems go ----------
// v167c (user: "keep in mind names, statuses... position it better"): the gems are set into the
// portrait frame's bottom-left corner, clear of the name, the status chips on top and the HP row.
function gemsIntoFrame(out, gems, closer) {
  // v168 (user): set into the stone's own bottom-left corner, not the portrait
  gems = gems.replace('class="pgems"', 'class="pgems in-corner"');
  const hb = out.indexOf('class="h-body"'); // heroes: inside the stone face itself, so the bottom ledge doesn't count
  if (hb >= 0) { const j = out.indexOf('</button>', hb); if (j >= 0) return out.slice(0, j) + gems + out.slice(j); }
  const i = out.lastIndexOf(closer);
  return i < 0 ? out : out.slice(0, i) + gems + out.slice(i);
}
const _heroHtml167 = heroHtml;
heroHtml = function (h) { // eslint-disable-line no-global-assign
  const out = _heroHtml167.apply(this, arguments);
  if (!h || h.dead) return out;
  const gems = gemsFor(h); if (!gems) return out;
  return gemsIntoFrame(out, gems, '</div>');
};
const _monsterHtml167 = monsterHtml;
monsterHtml = function (m) { // eslint-disable-line no-global-assign
  const out = _monsterHtml167.apply(this, arguments);
  if (!m || m.hp <= 0) return out;
  const gems = gemsFor(m); if (!gems) return out;
  return gemsIntoFrame(out, gems, '</button>');
};
// The old labels on top of the stone (orc "✚1 ∞", vampire "⊘C") are the gem now.
const _slabStatus167 = slabStatus;
slabStatus = function (u, foe) { // eslint-disable-line no-global-assign
  return _slabStatus167.apply(this, arguments).filter(x => !/\(passive\)/.test(x[2] || ''));
};
// Mini cards: the gem instead of the old "P".
if (typeof miniCardHtml === 'function') {
  const _mini167 = miniCardHtml;
  miniCardHtml = function (u, foe) { // eslint-disable-line no-global-assign
    let out = _mini167.apply(this, arguments).replace(/<i class="mc-pas"[^>]*>P<\/i>/g, '');
    const ps = unitPassives(u); if (!ps.length) return out;
    const gems = ps.map((p, i) => gemHtml(p, { uid: u.id, i, size: 'sm', lit: passiveLit(u, p.id) })).join('');
    return out.replace('<div class="td-foot">', `<div class="td-foot"><span class="mc-gems">${gems}</span>`);
  };
}
// The character card: each passive is a plaque with its gem, in the owner's colour.
const _cardHtml167 = cardHtml;
cardHtml = function () { // eslint-disable-line no-global-assign
  let out = _cardHtml167.apply(this, arguments);
  try {
    const m = state.ui && state.ui.foe ? state.monsters.find(x => x.id === state.ui.foe) : null;
    const u = m || (typeof uiMember === 'function' ? uiMember() : null);
    let ps = m ? unitPassives(m) : u ? unitPassives(u) : [];
    if (!ps.length && u && !m) ps = passivesByName(u.name, u.hero, u.level);
    out = out.replace(/<div class="hc-passive">[\s\S]*?<\/div>(?=\s*(<div class="hc-passive">|<div class="hc-caption">))/g, '');
    if (!ps.length) return out;
    const html = ps.map(p => `<div class="hc-passive pv167" style="--gc:${p.color}">${gemHtml(p, { size: 'lg', uid: u && u.id, lit: true })}<div class="pv-txt"><b>${p.lv > 1 ? `<span class="hc-lv">L${p.lv}</span>` : ''}<small>Passive</small>${escA(p.name)}</b><span>${typeof glossHtml === 'function' ? glossHtml(p.text || '') : escA(p.text || '')}${state.ui && state.ui.card && p.id === 'undeadBoost' ? ` <i>Now: +${Math.min(14, undeadOnField())}</i>` : ''}</span></div></div>`).join('');
    const at = out.indexOf('<div class="hc-caption">');
    return at < 0 ? out : out.slice(0, at) + html + out.slice(at);
  } catch (e) { console.warn('v167 card', e); return out; }
};
// The Arena: the plaque on the fighter's art, for every passive, both sides.
arenaPassiveHtml = function (u, foe) { // eslint-disable-line no-global-assign
  const ps = unitPassives(u); if (!ps.length) return '';
  return ps.map(p => `<div class="vs-passive pv167" style="--gc:${p.color}">${gemHtml(p, { size: 'lg', uid: u.id, lit: true })}<span><b>${escA(p.name)}</b><small>${p.lv > 1 ? `L${p.lv} · ` : ''}passive</small></span></div>`).join('');
};

// ---------- the flare when it fires ----------
const fx167On = () => !INSTANT && !reduced() && state.screen === 'battle';
passivePing = function (id, pid) { // eslint-disable-line no-global-assign
  if (!fx167On()) return;
  const slab = slabOf(id); if (!slab) return;
  const g = (pid && slab.querySelector(`.pgem[data-pid="${pid}"]`)) || slab.querySelector('.pgem');
  const u = unitById167(id), p = u && unitPassives(u).find(x => x.id === pid);
  const c = (p && p.color) || (g && g.style.getPropertyValue('--gc')) || '#ffd34a', name = (p && p.name) || pid || '';
  if (g) {
    g.classList.add('is-firing'); setTimeout(() => g.isConnected && g.classList.remove('is-firing'), 900);
    g.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: .25 }, { transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1)' });
    const gr = pageRect(g), gx = gr.left + gr.width / 2, gy = gr.top + gr.height / 2;
    fxPlay(fxNode('fx-gemglow', { left: gx + 'px', top: gy + 'px', '--gc': c }), [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.6)', opacity: .9, offset: .35 }, { transform: 'translate(-50%,-50%) scale(2.4)', opacity: 0 }], { duration: 700, easing: 'ease-out' });
    for (let j = 0; j < 8; j++) {
      const ang = j / 8 * 360 + rnd(-12, 12);
      fxPlay(fxNode('fx-line', { left: gx + 'px', top: gy + 'px', width: rnd(22, 38) + 'px', height: '3px', background: `linear-gradient(90deg, transparent, ${c})` }),
        [{ transform: `rotate(${ang}deg) translateX(4px) scaleX(.1)`, opacity: 0 }, { transform: `rotate(${ang}deg) translateX(14px) scaleX(1)`, opacity: 1, offset: .35 }, { transform: `rotate(${ang}deg) translateX(30px) scaleX(.3)`, opacity: 0 }], { duration: 520, easing: 'ease-out' });
    }
    for (let j = 0; j < 6; j++) {
      const sp = fxNode('fx-gemspark', { left: (gx + rnd(-6, 6)) + 'px', top: gy + 'px', background: c });
      fxPlay(sp, [{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(${rnd(-28, 28)}px, ${rnd(-46, -18)}px) scale(.4)`, opacity: 0 }], { duration: rnd(520, 820), easing: 'cubic-bezier(.2,.8,.4,1)' });
    }
  }
  const p2 = slab.querySelector('.portrait') || slab;
  p2.animate([{ filter: 'none' }, { filter: `brightness(1.6) drop-shadow(0 0 10px ${c})` }, { filter: 'none' }], { duration: 600, easing: 'ease-out' });
  const r = pageRect(slab), el = fxNode('fx-pas167', { left: (r.left + r.width / 2) + 'px', top: (r.top + 2) + 'px', '--gc': c }, `${gemHtml({ id: pid, name, color: c }, { size: 'sm', lit: true })}<b>${escA(name)}!</b>`);
  fxPlay(el, [{ transform: 'translate(-50%,6px) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-14px) scale(1.12)', opacity: 1, offset: .18 }, { transform: 'translate(-50%,-16px) scale(1)', opacity: 1, offset: .78 }, { transform: 'translate(-50%,-30px) scale(.96)', opacity: 0 }], { duration: 1100, easing: 'ease-out' });
  Sfx.reveal && Sfx.reveal(false);
};
const unitById167 = id => (state.heroes || []).find(h => h.id === id) || (state.monsters || []).find(m => m.id === id) || null;
// Which passive a log line comes from, and whose it is. One table, so every passive that already writes a line flares.
const PING_RULES = [
  [/^Holy Reflex: (.+?) raises/, 'holyReflex', 'hero'],
  [/^(.+?) smells blood/, 'bloodScent', 'hero'],
  [/^The raven caws|^The Raven:/, 'raven', 'has'],
  [/hits thorns: \d+ back/, ['thorns', 'scales'], 'has'],
  [/^Volatile!/, 'volatile', 'has'],
  [/^(.+?) grunts and heals \d+ \(orc blood\)/, 'orcHeal', 'foe'],
  [/^(.+?)'s passive: Thorns/, 'thornGrow', 'foe'],
  [/^(.+?) shrugs off the curse/, 'noCurse', 'foe'],
  [/^(.+?) is challenged by (.+?):/, 'kitanTaunt', 'foe2'],
  [/stands in front of (.+?) and takes the hit/, 'herGirls', 'hero'],
  [/^Second Look:/, 'fateReroll', 'has'],
];
const PING_SEEN = {};
const _log167 = log;
log = function (msg) { // eslint-disable-line no-global-assign
  const r = _log167.apply(this, arguments);
  if (!fx167On() || typeof msg !== 'string') return r;
  try {
    for (const [re, pid, who] of PING_RULES) {
      const m = msg.match(re); if (!m) continue;
      const ids = Array.isArray(pid) ? pid : [pid];
      let units = [];
      if (who === 'has') units = livingHeroes().filter(h => ids.some(i => hasPassive(h, i)));
      else if (who === 'hero') units = livingHeroes().filter(h => h.name === m[1] || unitName(h) === m[1]);
      else if (who === 'foe') units = livingMonsters().filter(x => unitName(x) === m[1] || x.name === m[1]);
      else if (who === 'foe2') units = livingMonsters().filter(x => x.name === m[2] || unitName(x) === m[2]);
      for (const u of units) {
        const id = ids.find(i => unitPassives(u).some(p => p.id === i)) || ids[0];
        const k = u.id + id, now = performance.now(); if (PING_SEEN[k] && now - PING_SEEN[k] < 900) continue; PING_SEEN[k] = now;
        setTimeout(() => passivePing(u.id, id), 60);
      }
      break;
    }
  } catch (e) { /* a log line is never worth an error */ }
  return r;
};
// Passives that don't write a line: checked where they act.
const _heroHitEffects167 = heroHitEffects;
heroHitEffects = function (h, t, roll) { // eslint-disable-line no-global-assign
  try {
    if (h && t && roll && fx167On()) {
      const ping = id => { const k = h.id + id, now = performance.now(); if (PING_SEEN[k] && now - PING_SEEN[k] < 900) return; PING_SEEN[k] = now; setTimeout(() => passivePing(h.id, id), 80); };
      if (hasPassive(h, 'burnFeast') && elementOf(roll) === 'Fire' && t.burn > 0) ping('burnFeast');
      if (hasPassive(h, 'drowning') && t.dampen > 0) ping('drowning');
      if (procMult(h, roll) > 1 && (roll.mark || roll.bleed || elementOf(roll) || sideTags(roll).includes('curse'))) ping('hexEcho');
      if (hasPassive(h, 'tideRising') && roll.ult && dampenOnField() > 0) ping('tideRising');
    }
  } catch (e) { /* fx only */ }
  return _heroHitEffects167.apply(this, arguments);
};
const _startTurn167 = startTurn;
startTurn = function () { // eslint-disable-line no-global-assign
  const r = _startTurn167.apply(this, arguments);
  if (fx167On()) setTimeout(() => {
    for (const h of livingHeroes()) if (hasPassive(h, 'ironHide')) passivePing(h.id, 'ironHide');
    for (const m of livingMonsters()) if (passiveOf(m) === 'tideVeil' && typeof foeVeiled === 'function' && foeVeiled(m)) passivePing(m.id, 'tideVeil');
  }, 500);
  return r;
};
const _afterUse167 = afterUse;
afterUse = function () { // eslint-disable-line no-global-assign
  const doomed = new Set(livingMonsters().filter(m => m.kaliusDoomed).map(m => m.id));
  const r = _afterUse167.apply(this, arguments);
  try { if (fx167On() && livingMonsters().some(m => m.kaliusDoomed && !doomed.has(m.id))) { const k = livingHeroes().find(h => hasPassive(h, 'alchemy')); if (k) setTimeout(() => passivePing(k.id, 'alchemy'), 120); } } catch (e) { /* fx only */ }
  return r;
};

// ======================= 2. Boost / Empower: a proper power-up =======================
const _applyOnce167 = applyOnce;
applyOnce = function (h, t) { // eslint-disable-line no-global-assign
  const act = h && h.roll && h.roll.action, before = t && t.roll ? t.roll.value : null;
  const r = _applyOnce167.apply(this, arguments);
  if ((act === 'Boost' || act === 'Empower') && t && t.roll && before != null && fx167On()) {
    const n = t.roll.value - before; if (n > 0) setTimeout(() => boostFx(t.id, n, act === 'Empower'), 40);
  }
  return r;
};
function boostFx(id, n, emp) {
  const slab = slabOf(id); if (!slab) return;
  const c1 = emp ? '#ffb24a' : '#efff8a', c2 = emp ? '#e04a14' : '#8fd01a'; // v168: Boost = chartreuse (its keyword colour)
  const r = pageRect(slab), cx = r.left + r.width / 2, bottom = r.top + r.height;
  // a column of light rising through the stone
  fxPlay(fxNode('fx-boostcol', { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', '--c1': c1, '--c2': c2 }),
    [{ opacity: 0, transform: 'scaleY(.2)' }, { opacity: 1, transform: 'scaleY(1)', offset: .25 }, { opacity: 0, transform: 'scaleY(1.05)' }], { duration: 760, easing: 'ease-out' });
  // chevrons climbing
  for (let j = 0; j < 4; j++) {
    const ch = fxNode('fx-chev', { left: cx + 'px', top: (bottom - 10) + 'px', '--c1': c1, '--c2': c2 });
    fxPlay(ch, [{ transform: 'translate(-50%,0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-30px) scale(1)', opacity: 1, offset: .3 }, { transform: `translate(-50%,-${r.height + 10}px) scale(.8)`, opacity: 0 }], { duration: 760, delay: j * 110, easing: 'cubic-bezier(.3,.6,.4,1)' });
  }
  // the die badge pumps, a ring bursts off it, and the bonus pops
  const die = slab.querySelector('[data-die]') || slab;
  const dr = pageRect(die), dx = dr.left + dr.width / 2, dy = dr.top + dr.height / 2;
  die.animate([{ transform: 'scale(1)', filter: 'none' }, { transform: 'scale(1.35)', filter: `brightness(1.8) drop-shadow(0 0 8px ${c1})`, offset: .3 }, { transform: 'scale(.95)', offset: .6 }, { transform: 'scale(1)', filter: 'none' }], { duration: 620, delay: 260, easing: 'cubic-bezier(.2,.9,.3,1)' });
  fxPlay(fxNode('fx-ring', { left: dx + 'px', top: dy + 'px', borderColor: c1, boxShadow: `0 0 16px ${c2}` }), [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(2.2)', opacity: 0 }], { duration: 560, delay: 260, easing: 'cubic-bezier(.2,.7,.3,1)' });
  const num = fxNode('fx-boostnum', { left: dx + 'px', top: dy + 'px', '--c1': c1, '--c2': c2 }, `+${n}`);
  fxPlay(num, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-90%) scale(1.5)', opacity: 1, offset: .22 }, { transform: 'translate(-50%,-110%) scale(1)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-160%) scale(.9)', opacity: 0 }], { duration: 1050, delay: 240, easing: 'cubic-bezier(.2,.9,.3,1)' });
  for (let j = 0; j < 7; j++) {
    const sp = fxNode('fx-gemspark', { left: (dx + rnd(-10, 10)) + 'px', top: dy + 'px', background: j % 2 ? c1 : '#ffffff' });
    fxPlay(sp, [{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(${rnd(-34, 34)}px, ${rnd(-54, -20)}px) scale(.3)`, opacity: 0 }], { duration: rnd(560, 900), delay: 280, easing: 'cubic-bezier(.2,.8,.4,1)' });
  }
  setTimeout(() => Sfx.shield ? Sfx.shield() : Sfx.select && Sfx.select(), 260);
}

// ======================= 3. Ults: no generic title card =======================
// (user: "Remove these ult title cards... we will go one by one".) A hero gets one back by adding ULT_CUTINS[key] = (u, roll) => ms.
const ULT_CUTINS = {};
cutIn163 = function (u, roll) { // eslint-disable-line no-global-assign
  if (ultFlared(roll)) return 0;
  FX163.flared.set(roll, turn163());
  const f = u && u.hero && ULT_CUTINS[u.hero];
  if (f && fxOn()) { try { return f(u, roll) || 0; } catch (e) { return 0; } }
  return 0; // the Ult hit still gets its gold burst (v163)
};

// ======================= 4. Kichiro: "I SAW THIS!" =======================
const _pickSide167 = pickSide;
pickSide = function () { // eslint-disable-line no-global-assign
  const by = state.rewriteBy && hero(state.rewriteBy);
  const r = _pickSide167.apply(this, arguments);
  if (by && fx167On()) sawThis(by);
  return r;
};
function sawThis(k) {
  const d = HEROES[k.hero] || {}, pic = k.card || d.card || (Array.isArray(k.portrait) ? k.portrait[0] : k.portrait) || d.portrait;
  const o = document.createElement('div'); o.className = 'saw167';
  o.innerHTML = `<i class="sw-lines"></i><div class="sw-band"><div class="sw-pic">${pic ? `<img src="${art(pic)}" alt=""${typeof faceFocus === 'function' ? faceFocus(pic) : ''}>` : ''}</div><b>I SAW THIS!</b></div><i class="sw-flash"></i>`;
  document.body.appendChild(o);
  const q = s => o.querySelector(s), D = 900;
  q('.sw-flash').animate([{ opacity: .9 }, { opacity: 0 }], { duration: 160, fill: 'both' });
  q('.sw-lines').animate([{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: D, fill: 'both' });
  q('.sw-band').animate([{ transform: 'skewY(-6deg) translateX(110%)' }, { transform: 'skewY(-6deg) translateX(-3%)', offset: .14 }, { transform: 'skewY(-6deg) translateX(0)', offset: .22 }, { transform: 'skewY(-6deg) translateX(-2%)', offset: .78 }, { transform: 'skewY(-6deg) translateX(-115%)' }], { duration: D, easing: 'linear', fill: 'both' });
  q('.sw-band b').animate([{ transform: 'scale(2.2)', opacity: 0 }, { transform: 'scale(.94)', opacity: 1, offset: .2 }, { transform: 'scale(1.04)', offset: .3 }, { transform: 'scale(1)', offset: .78 }, { transform: 'scale(1)', opacity: 1 }], { duration: D, easing: 'ease-out', fill: 'both' });
  setTimeout(() => o.remove(), D + 40);
  Sfx.crit ? Sfx.crit() : Sfx.reveal && Sfx.reveal(true);
  setTimeout(() => passivePing(k.id, 'foresight'), 120);
}

// ======================= 5. Laedina's newcomer: the camera goes to the seat and back =======================
// The seat for a newcomer sits under the board, often below the screen. Glide down to it, and back up once placed.
const PLACE167 = { id: null, back: null, snap: null };
function glide167(y1, ms, done) {
  const y0 = scrollY, d = y1 - y0; if (Math.abs(d) < 4) { if (done) done(); return; }
  const t0 = performance.now();
  const step = t => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; window.scrollTo(0, y0 + d * e); if (k < 1) requestAnimationFrame(step); else if (done) done(); };
  requestAnimationFrame(step);
}
// Scroll snapping would pull the camera straight back: it is off while a newcomer waits for their square.
const snapOff167 = on => { const html = document.documentElement; if (on) { if (PLACE167.snap == null) PLACE167.snap = html.style.scrollSnapType; html.style.scrollSnapType = 'none'; } else if (PLACE167.snap != null) { html.style.scrollSnapType = PLACE167.snap; PLACE167.snap = null; } };
const _render167 = render;
render = function () { // eslint-disable-line no-global-assign
  const r = _render167.apply(this, arguments);
  try {
    const p = state.screen === 'battle' && state.placing && !INSTANT && state.fightKind !== 'inv15' ? state.placing : null;
    if (p && PLACE167.id !== p) {
      const first = PLACE167.id == null; PLACE167.id = p; if (first) PLACE167.back = scrollY; snapOff167(true);
      setTimeout(() => {
        const seat = document.querySelector('.place-seat'); if (!seat) return;
        const sr = seat.getBoundingClientRect(), ctl = document.getElementById('controls');
        const floor = ctl && getComputedStyle(ctl).position === 'fixed' ? ctl.getBoundingClientRect().top - 12 : innerHeight - 12; // the bar (Auto + trash) sits over the tray
        if (sr.top < 60 || sr.bottom > floor) glide167(Math.max(0, scrollY + sr.bottom - floor), 650);
      }, 160);
    } else if (!p && PLACE167.id) {
      const back = PLACE167.back; PLACE167.id = null; PLACE167.back = null;
      if (back != null && state.screen === 'battle') setTimeout(() => { if (!state.placing) glide167(back, 650, () => snapOff167(false)); else snapOff167(false); }, 380);
      else snapOff167(false);
    }
  } catch (e) { console.warn('v167 place', e); }
  return r;
};
