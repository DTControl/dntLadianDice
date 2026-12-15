// v152 (user, Dec 10): Riposte hits at once, Clyde's spells look and read like items, the Typhoon pick opens Team Setup,
// and the Aquitar beach gets its own board (ocean left, sand middle, buildings right). Dice at 4/5 size is in tray.js.

// ---------- 1. Riposte (user): "dodge and deal 2 damage to anyone who is attacking. The damage happens when the character
// activates the dice." Every enemy whose attack would land on her takes it the moment she uses the side (shields block). ----------
const _dodge152 = dodge;
dodge = function (h) { // eslint-disable-line no-global-assign
  const v = (h && h.roll && h.roll.riposte) || 0;
  if (!v || state.anim) return _dodge152.apply(this, arguments);
  const foes = livingMonsters().filter(m => m.hp > 0 && hitsOf(m).some(x => x.hero === h)); // read BEFORE she becomes untargetable
  snapshot();
  h.used = true; h.untargetable = true; h.riposte = 0; // spent now: nothing more happens when they swing
  state.selected = null;
  const strike = () => {
    state.hits = {};
    for (const m of foes) {
      if (m.hp <= 0) continue;
      const blocked = Math.min(m.shield || 0, v); m.shield = (m.shield || 0) - blocked;
      m.hp = Math.max(0, m.hp - (v - blocked)); state.hits[m.id] = v - blocked;
      log(`${h.name} ripostes: ${v} to ${m.label} ${m.name}${blocked ? ` (shield blocks ${blocked})` : ''}.`);
      if (m.hp === 0) log(`${m.label} ${m.name} is down.`);
    }
  };
  log(`${h.name} dodges out of reach. Attacks on ${h.name} this turn are cancelled.${foes.length ? '' : ' Nobody was attacking, so the riposte hits no one.'}`);
  if (INSTANT || !foes.length) { strike(); afterUse(); if (!INSTANT) flash(h.id, 'is-raging'); return; }
  state.anim = true; flash(h.id, 'is-raging'); render();
  (async () => {
    try {
      await Promise.all(foes.map((m, i) => pause(i * 120).then(() => fly(portraitOf(h.id), portraitOf(m.id), ACTION_FX.Damage({ action: 'Damage', value: v, face: 'riposte' }), { size: 46, aim: true, spin: 0 }))));
    } catch (e) { /* a unit left the screen: just land it */ }
    strike(); Sfx.hit && Sfx.hit();
    state.anim = false; afterUse();
  })();
};

// ---------- 2. Clyde's spells are items (user): item cards on his shelf, and the explanation on hover too ----------
const _jcBuild152 = jcBuild;
jcBuild = function () { // eslint-disable-line no-global-assign
  const out = _jcBuild152.apply(this, arguments);
  const j = state.jacha, C = jcCfg();
  document.querySelectorAll('#jacha .jc-slot').forEach((b, i) => {
    const it = j && j.items[i]; if (!it) return;
    const d = jcDef(it);
    b.title = `${d.name} (${d.rarity}): ${d.desc}`;
    if (C.cls !== 'is-library' || it.kind !== 'gear') return;
    b.classList.add('jc-itemcard');
    b.innerHTML = `<span class="jc-ico">${icon(d.icon, 'big')}</span><b class="ic-name">${d.name}</b><i class="rar-tag">${d.rarity}</i><span class="ic-desc">${d.desc}</span><i class="jc-tag">${C.gearTag || 'Gear'}</i><b class="jc-price">${C.free ? 'Free' : icon('coin') + jcPrice(it)}</b>`;
  });
  return out;
};
// Hover (PC) shows what a slot is in the speech box, like a tap does, without picking it.
document.addEventListener('mouseover', e => {
  const b = e.target.closest && e.target.closest('#jacha .jc-slot'); const j = state.jacha;
  if (!b || !j || j.stage !== 'shop' || j.sel != null || b._hov152) return;
  document.querySelectorAll('#jacha .jc-slot').forEach(x => { x._hov152 = x === b; });
  const i = [...document.querySelectorAll('#jacha .jc-slot')].indexOf(b), it = j.items[i]; if (!it || it.sold) return;
  const d = jcDef(it), p = document.querySelector('#jacha .jc-sign .jc-say'); if (!p) return;
  clearTimeout(p._t);
  p.innerHTML = `<b>${d.name}</b> <em style="color:${RARITY[d.rarity].color}">${d.rarity}</em><br>${d.desc}`;
});

// ---------- 3. The Typhoon pick (user): taking the item or the pawn goes straight to Team Setup ----------
// "Super rare item" turns the table into 3 Super Rare gear discs: pick one and the Team screen opens with it in hand.
// "Super rare pawn" joins on the spot and the Team screen opens to place them. Heal heals at once. Then Euler sends you off.
function tyPawn152() {
  const have = new Set(state.heroes.map(h => h.hero));
  const pool = Object.keys(HEROES).filter(k => HEROES[k].category === 'Special pawn' && HEROES[k].levels[1] && !have.has(k) && !HEROES[k].escort && k !== 'lukesimitar' && HEROES[k].pool !== 'Undead');
  const k = pick(pool.length ? pool : ['ladianguard']);
  return HEROES[k] ? makeMember(k, 1, 'front') : null;
}
const _evsYes152 = evsYes;
evsYes = function () { // eslint-disable-line no-global-assign
  const a = state.actStart, def = typeof curScene === 'function' && curScene();
  if (!a || a.leaving || a.button !== 'pickItem' || a.itemPick == null || !def || def.offers !== 'typhoon') return _evsYes152.apply(this, arguments);
  const it = a.items[a.itemPick];
  if (it.kind === 'ty' && it.key === 'item') { // swap the table for 3 Super Rares
    a.items = shuffle(drawGear(3, i => i.rarity === 'Super Rare')).map(key => ({ kind: 'gear', key })); a.itemPick = null;
    const box = document.querySelector('#evs .evs-items'); if (box) box.innerHTML = a.items.map(eulerItemHtml).join('');
    const head = document.querySelector('#evs [data-show="items"] .evs-gift-head span'); if (head) head.textContent = 'Pick your Super Rare';
    $('evs').classList.remove('has-ipick'); evsButton(def.beats[a.beat].button, 'pickItem', true);
    Sfx.select(); return;
  }
  Sfx.select(); evsButton(null);
  a.itemGiven = true; state.tyChoice = 'done'; $('evs').classList.add('is-chosen');
  if (it.kind === 'ty' && it.key === 'heal') { for (const h of livingHeroes()) h.hp = h.maxHp; log('Everyone rests up to full HP.'); Sfx.heal && Sfx.heal(); saveRun(); return evsBeat(a.beat + 1); }
  a.waiting = 'equip';
  if (it.kind === 'gear') { a.gotGear = true; (state.stash = state.stash || []).push(it.key); log(`Euler gives you ${ITEMS[it.key].name}.`); saveRun(); return evsEquip(); }
  const h = tyPawn152(); if (!h) { a.waiting = null; return evsBeat(a.beat + 1); }
  welcome(h, 'evsEquip'); Sfx.select(); render();
};
const _typhoonPick152 = typhoonPick;
typhoonPick = function (id) { // eslint-disable-line no-global-assign
  if (id === 'done') { state.typhoonAsk = false; return finishNode(); } // already handed over at the table
  return _typhoonPick152.apply(this, arguments);
};

// ---------- 4. The beach board (user art): ocean on the left, sand in the middle, buildings on the right ----------
BOARDS.beach = { l: 'art/battle/beach_l.jpg', c: 'art/battle/beach_c.jpg', r: 'art/battle/beach_r.jpg' };
const _fightBoard152 = fightBoard;
fightBoard = function () { // eslint-disable-line no-global-assign
  const b = _fightBoard152.apply(this, arguments);
  return b && state.fightKind === 'beach' ? 'beach' : b;
};
const _applyFightLook152 = applyFightLook;
applyFightLook = function () { // eslint-disable-line no-global-assign
  const out = _applyFightLook152.apply(this, arguments);
  document.body.classList.toggle('board-beach', fightLook() === 'field' && fightBoard() === 'beach');
  return out;
};
