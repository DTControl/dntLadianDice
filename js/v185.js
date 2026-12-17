// v185 (user, Dec 16 playtest): arena look rolled back, passives as corner gems, dice peek on the victory screen,
// Kaho's arena art, seduced stones block melee on their new side, seduced attacks carry their statuses,
// Aelita's "AAHA! You can't hit me!" line, and a clear note when Lifesteal heals nothing.

// ---------- 1. Arena: the passive plaque goes, the gem in the stone's corner stays (heroes and enemies alike) ----------
// The tall-art layout itself comes back in style.css (the v175 party grid no longer applies in the Arena).
arenaPassiveHtml = function () { return ''; }; // eslint-disable-line no-global-assign

// ---------- 2. Arena art for the District specials (Kaho, Owa, Mano, Aelita) ----------
if (typeof DISTRICT_CARDS !== 'undefined') for (const [n, pic] of Object.entries(DISTRICT_CARDS)) if (!MONSTER_CARDS[n.toLowerCase()]) MONSTER_CARDS[n.toLowerCase()] = pic;

// ---------- 3. A seduced stone on THEIR board stands in the way like any of them ----------
// Melee reaches only the first unit in a column. Our seduced hero standing in front of a monster now counts as that first unit.
const charmDepth185 = sp => (sp.row === 'back' ? 10 : 0) + (sp.sub || 0);
function charmsInCol185(col, except) {
  return Object.entries(state.charmSpots || {}).filter(([id, sp]) => { const h = hero(id); return sp.col === col && h && h !== except && h.charmed && !h.dead; }).map(([, sp]) => charmDepth185(sp));
}
foeFirstInCol = (base => function (col) { // eslint-disable-line no-global-assign
  const m = base.apply(this, arguments); if (!m) return m;
  return charmsInCol185(col).some(d => d < foeDepth(m)) ? null : m;
})(foeFirstInCol);
// foeCovered is a const in game.js: it asks charmCovers185 (Ranged foes behind a seduced hero count as covered too).
function charmCovers185(m) { return !!m && charmsInCol185(m.col).some(d => d < foeDepth(m)); }
// Hitting our own seduced hero over there: same column rule as a monster on that square.
canHitCharmed = function (c) { // eslint-disable-line no-global-assign
  const h = hero(state.selected), a = selectedAction();
  if (state.phase !== 'assign' || state.rolling || !a || a.target !== 'monster' || !usable(h) || !c || c.dead || !c.charmed || c === h) return false;
  if (!['Damage', 'Stun'].includes(h.roll.action) || colAttack(h)) return false;
  if (isRanged(h.roll) || h.rage || sideTags(h.roll).includes('targeted') || arenaVs()) return true;
  const sp = (state.charmSpots || {})[c.id] || { row: 'front', sub: 0, col: 1 }, d = charmDepth185(sp);
  ensureCols();
  if (livingMonsters().some(m => m.col === sp.col && foeDepth(m) < d)) return false;
  return !charmsInCol185(sp.col, c).some(x => x < d);
};

// ---------- 4. Seduced attacks keep their keywords: Fire burns, Water dampens, Curse weakens, Poison, Bleed, Stun, Lifesteal, Electric ----------
function charmFx185(h, t, r, dmg) {
  if (!t || t.dead) return;
  const el = typeof elementOf === 'function' ? elementOf(r) : null, tg = sideTags(r);
  if (t.hp > 0 && el === 'Fire') { t.burn = (t.burn || 0) + 1; log(`${t.name} catches fire (Burn ${t.burn}).`); }
  if (t.hp > 0 && el === 'Water') addDampen(t, 1);
  if (t.hp > 0 && el === 'Electric' && typeof electricHit === 'function') electricHit(t, r.value || 1);
  if (tg.includes('curse') && dmg > 0 && t.hp > 0) addWeaken(t, dmg);
  if (r.tox && t.hp > 0) { t.tox = (t.tox || 0) + r.tox; log(`${t.name} is poisoned: ${t.tox} a turn.`); }
  if (r.bleed && t.hp > 0 && typeof addBleed === 'function') addBleed(t, r.bleed);
  if ((r.stun || r.action === 'Stun') && t.hp > 0) { t.stun = 1; log(`${t.name} is stunned: no roll next turn.`); }
  if ((tg.includes('lifesteal')) && dmg > 0) lifeSteal(h, dmg);
}
// What their attack will do, for the intent line under the stone.
function charmKw185(r) {
  const el = typeof elementOf === 'function' ? elementOf(r) : null, tg = sideTags(r), out = [];
  if (el === 'Fire') out.push('Burn'); if (el === 'Water') out.push('Dampen'); if (el === 'Electric') out.push('Thunder');
  if (tg.includes('curse')) out.push('Curse'); if (r.tox || r.action === 'Poison') out.push('Poison'); if (r.bleed) out.push('Bleed');
  if (r.stun || r.action === 'Stun') out.push('Stun'); if (tg.includes('lifesteal')) out.push('Lifesteal');
  return out;
}
charmIntent = (base => function (h) { // eslint-disable-line no-global-assign
  const s = base.apply(this, arguments), r = h && h.roll;
  if (!r || !hero(h.charmTarget) || state.hidden.has(h.id)) return s;
  if (r.action === 'Poison') return `Poisons <b>${hero(h.charmTarget).name}</b>: <b>${r.value}</b> a turn`;
  const k = charmKw185(r);
  return k.length ? `${s} + ${k.join(', ')}` : s;
})(charmIntent);
charmedAct = async function () { // eslint-disable-line no-global-assign
  for (const h of livingHeroes().filter(x => x.charmed && x.roll && !x.stunned)) {
    const r = h.roll, a = ACTIONS[r.action] || ACTIONS.Blank, v = r.value || 0;
    if (r.action === 'Recruit') { await charmSummon(h); continue; }
    if (a.target === 'monster' && v > 0) {
      let t = hero(h.charmTarget);
      if (!t || t.dead || t.untargetable) { const open = livingHeroes().filter(x => x !== h && !x.untargetable && !x.charmed); t = open.find(x => x.row === 'front') || open[0]; }
      if (!t) { log(`${h.name} is seduced, but there's no one to hit.`); continue; }
      if (!INSTANT) { flash(h.id, 'is-attacking'); await pause(400); await fly(portraitOf(h.id), portraitOf(t.id), CLAW, { size: 44 }); Sfx.claw(); }
      if (r.action === 'Poison') { // a vial poisons, it doesn't hit
        t.tox = (t.tox || 0) + v; log(`${h.name}, seduced, poisons ${t.name}: ${t.tox} a turn.`);
      } else {
        const blocked = Math.min(t.shield || 0, v); t.shield -= blocked;
        const dmg = v - blocked; t.hp = Math.max(0, t.hp - dmg);
        state.hits = { [t.id]: dmg };
        log(`${h.name}, seduced, hits ${t.name} for ${dmg}${blocked ? ` (${blocked} blocked)` : ''}.`);
        charmFx185(h, t, r, dmg);
        if (t.hp === 0 && !t.dead) { t.dead = true; t.killedBy = { who: h.name, how: `${r.action} ${v} (seduced)` }; log(`${t.name} died. Dead stays dead.`); }
      }
    } else if ((r.action === 'Heal' || r.action === 'Shield' || r.action === 'DivineHeal') && v > 0 && livingMonsters().length) {
      const to = foeShieldTarget(livingMonsters()[0]);
      if (r.action === 'Shield') { to.shield = (to.shield || 0) + v; log(`${h.name}, seduced, shields ${to.label} ${to.name} for ${v}.`); }
      else { const healed = Math.min(v, to.maxHp - to.hp); to.hp += healed; log(`${h.name}, seduced, heals ${to.label} ${to.name} for ${healed}.`); }
      if (!INSTANT) flash(to.id, 'is-confused');
    } else { log(`${h.name} is seduced and just stands there, smiling.`); continue; }
    if (!INSTANT) { render(); await pause(600); }
    state.hits = {};
  }
};

// ---------- 5. Aelita alone behind one of yours, and nobody hit her: "AAHA! You can't hit me!" ----------
const isAelita185 = m => m && (m.kind || m.name) === 'Aelita Braum';
function aelitaHiding185() {
  const foes = livingMonsters(); if (foes.length !== 1 || !isAelita185(foes[0])) return null;
  const ae = foes[0]; ensureCols();
  return charmsInCol185(ae.col).some(d => d < foeDepth(ae)) ? ae : null;
}
doneRolling = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  try {
    if (state.phase === 'assign' && state.screen === 'battle' && !arenaVs()) {
      const ae = aelitaHiding185(), w = state.ae185 || {};
      if (ae && w.id === ae.id && w.turn === state.turn - 1 && ae.hp >= w.hp) { // a second turn in a row behind your own, untouched
        if (!INSTANT) setTimeout(() => foeSay(ae.id, 'AAHA! You can\'t hit me!', 2800), 350);
        log('Aelita, safe behind your own: "AAHA! You can\'t hit me!"');
      }
      if (ae) state.ae185 = { id: ae.id, turn: state.turn, hp: ae.hp };
      else state.ae185 = null;
    }
  } catch (e) { console.warn('v185 aelita', e); }
  return r;
})(doneRolling);

// ---------- 6. Lifesteal that heals nothing says why (full HP, or the shield took the hit) ----------
lifeSteal = (base => function (u, n) { // eslint-disable-line no-global-assign
  if (u && u.hp > 0 && !u.foe && state.monsters && !state.monsters.includes(u)) {
    if (n <= 0) log(`Lifesteal: ${unitName(u)} drinks nothing, the shield took the hit.`);
    else if (u.hp >= u.maxHp) log(`Lifesteal: ${unitName(u)} is already at full HP.`);
  }
  return base.apply(this, arguments);
})(lifeSteal);

// ---------- 7. Victory screen: hover (or tap) a portrait to see that character's die ----------
function rvDiceHtml185(h) {
  const d = HEROES[h.hero] || {}, sides = liveSides(h), style = d.dieStyle;
  const faces = sides.length === 6 ? NET6.map(([n, r, c]) => `<span class="td-face${n === 1 ? ' is-ult' : ''}" style="grid-row:${r};grid-column:${c}">${faceHtml(sides[n - 1], 'net', '', style)}</span>`).join('')
    : sides.map(sd => `<span class="td-face">${faceHtml(sd, 'net', '', style)}</span>`).join('');
  const items = (h.items || []).filter(k => ITEMS[k]).map(k => ITEMS[k].name).join(', ');
  return `<div class="rv185-pop"><b class="gl-t">${h.nick || h.name} · ${h.hp}/${h.maxHp} HP</b><div class="td-net">${faces}</div>${items ? `<small>${escA(items)}</small>` : ''}</div>`;
}
victoryHtml = (base => function () { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  const alive = state.heroes.filter(h => !h.dead && !h.escort);
  const fallen = [...state.heroes.filter(h => h.dead && !h.escort), ...(state.fallen || []).filter(h => h.diedFight === state.fight)];
  const ids = [...alive, ...fallen].map(h => h.id); let k = 0;
  return out.replace(/<div class="rv-unit/g, m => { const id = ids[k++]; return id == null ? m : `<div data-rvh="${escA(String(id))}" class="rv-unit`; });
})(victoryHtml);
const rvHero185 = id => state.heroes.find(h => String(h.id) === id) || (state.fallen || []).find(h => String(h.id) === id);
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const u = e.target instanceof Element && e.target.closest('[data-rvh]'); if (!u || u._pop) return;
  const h = rvHero185(u.dataset.rvh); if (!h) return;
  u._pop = true; sidePop(u, rvDiceHtml185(h));
  const out = () => { u._pop = false; u.removeEventListener('pointerleave', out); setTimeout(() => { if (!u._pop) glossClose(0); }, 60); };
  u.addEventListener('pointerleave', out);
});
document.addEventListener('click', e => {
  const u = e.target instanceof Element && e.target.closest('[data-rvh]'); if (!u || state.phase !== 'reward') return;
  const h = rvHero185(u.dataset.rvh); if (!h) return;
  e.stopPropagation(); e.preventDefault();
  sidePop(u, rvDiceHtml185(h));
}, true);
