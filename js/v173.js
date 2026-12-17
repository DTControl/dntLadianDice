// v173 (user, Dec 15): the DOOM AND DEFENSE build.
// - Rule (v177): Weaken stays all fight; every 10 Weaken (items: 7, or 5) = one Doom level, Doom xN = 10 x N after 5 turns. Boss immunity: DOOM_IMMUNE switch (v176).
// - Rule: no unit can Dodge (Dodge, Untargetable sides, an enemy's Hide) more than 3 turns in a row.
// - Gideon: his Ult (Confuse / Confuse 2x1 / Mass Confusion) also Dooms what it hits: Doom 5 / 4 / 3.
// - New side: Weaken N (Targeted, Curse): puts N Weaken on any enemy, no damage.
// - Cursed Thunder: Curse meets Thunder (either order) and the Weaken jumps to the 4 units next to it.
// - Items: Sands of Ruin, Black Candle, Death Knell, Twin Hex, Warden's Plate, Clean Hands, Doom Sigil,
//   Hex Charm (Weaken 1), Hex Seal (Weaken 3). All tagged build: 'Doom'.
// - FX: a pentagram curse seal when Doom lands, the seal flaring when it falls, purple chain lightning.
// - Test Lab: "Gideon: Doom and Defense" special build + a non-boss crew that fights back.

// ---------- numbers ----------
const DOOM_HP = 10, DOOM_FROM_WEAKEN = 5, /* v177 (user): Hexed Doom falls after 5 turns */ GIDEON_ULT_DOOM = { 1: 5, 2: 4, 3: 3 };
const isBoss173 = u => !!u && (u.type === 'Mid boss' || u.type === 'Boss');
// v176 (user, Dec 16): who shrugs off Doom. 'none' = everyone takes it (Doom is 10 damage, not a kill).
const DOOM_IMMUNE = 'none'; // 'none' | 'final' | 'bosses'
const DOOM_IMM_TXT = { none: '', final: ' The final boss is immune.', bosses: ' Bosses are immune.' }[DOOM_IMMUNE];
const doomImmune173 = u => !!u && (DOOM_IMMUNE === 'bosses' ? isBoss173(u) : DOOM_IMMUNE === 'final' ? u.type === 'Boss' : false);
const isFoe173 = u => !!u && (state.monsters || []).includes(u);
const gearCount173 = type => livingHeroes().filter(h => !h.charmed).reduce((n, h) => n + (typeof allMods === 'function' ? allMods(h).filter(m => m.type === type).length : 0), 0);
// The Weaken it takes to Doom an enemy: 10, or 7 / 5 with the candles in the party.
function doomAt(u) { if (u && !isFoe173(u)) return 10; return partyGear('doomAt5') ? 7 : partyGear('doomAt7') ? 8 : 10; } // v179 (user): Death Knell every 7 (was 5), Black Candle every 8 (was 7)
// v177 (user, Dec 16): Weaken no longer adds +1 per hit and it stays all fight. Every full 10 stacks (7 / 5 with the candles)
// is one more Doom level: Doom xN deals 10 x N straight through shields when it runs out. Heroes follow the same rule (10).
const doomDmg177 = u => DOOM_HP * Math.max(1, u.doomX || 1);

// ---------- Doom: immunity, Sands of Ruin, the seal ----------
// v178 (user, Dec 16): every Doom is its own countdown. Hit 10 Weaken on turn 2: Doom (10) falls on turn 7. Hit 20 on
// turn 4: a separate Doom x2 (20) falls on turn 9. They never merge or reset. u.dooms = [{ t: turns left, x: level }];
// u.doom / u.doomX mirror the soonest one, for the chip, the overlay and older code.
function syncDoom178(u) {
  const ds = (u.dooms || []).filter(d => d.t > 0); u.dooms = ds;
  if (!ds.length) { u.doom = 0; u.doomX = 0; return; }
  const next = ds.reduce((a, d) => d.t < a.t || (d.t === a.t && d.x > a.x) ? d : a);
  u.doom = next.t; u.doomX = next.x;
}
function doomList178(u) { return (u.dooms || []).filter(d => d.t > 0).sort((a, b) => a.t - b.t); }
addDoom = function (u, n, x) { // eslint-disable-line no-global-assign
  if (!u || u.hp <= 0) return;
  if (doomImmune173(u)) { log(`${unitName(u)} is immune to Doom.`); immuneFx173(u); return; }
  if (isFoe173(u) && partyGear('doomFast')) n = Math.max(1, n - gearCount173('doomFast'));
  if (!u.dooms && u.doom > 0) u.dooms = [{ t: u.doom, x: u.doomX || 1 }]; // a Doom set the old way
  (u.dooms = u.dooms || []).push({ t: n, x: Math.max(1, x || 1) });
  syncDoom178(u);
  log(`${unitName(u)} is Doomed${x > 1 ? ` x${x}` : ''}: in ${n} turn${n > 1 ? 's' : ''} it takes ${DOOM_HP * Math.max(1, x || 1)}, straight through shields.`);
  if (!combatFx.apply('doom', u.id)) doomSealFx(u);
};
// Every Doom counts down when your turn ends, on both sides. Each one that reaches 0 deals 10 x its level.
doomTick = function () { // eslint-disable-line no-global-assign
  for (const m of [...livingMonsters(), ...livingHeroes()]) {
    if (!m.dooms && m.doom > 0) m.dooms = [{ t: m.doom, x: m.doomX || 1 }];
    if (!(m.dooms || []).length) continue;
    let d = 0;
    for (const dm of m.dooms) { dm.t--; if (dm.t <= 0) d += DOOM_HP * Math.max(1, dm.x || 1); }
    syncDoom178(m);
    if (!d) continue;
    m.hp = Math.max(0, m.hp - d); state.hits = { ...(state.hits || {}), [m.id]: d };
    log(`DOOM falls on ${unitName(m)}: ${d} damage.`);
    if (!combatFx.trigger('doom', m.id)) {
      if (!INSTANT) flash(m.id, 'is-doom');
      doomFallFx(m.id, d);
    }
    if (m.hp === 0) {
      if (!isFoe173(m)) { m.dead = true; m.killedBy = m.killedBy || { who: 'Doom', how: 'doom' }; log(`${m.name} died. Dead stays dead.`); }
      else log(`${unitName(m)} is down.`);
    }
  }
};

// ---------- Weaken: the Doom threshold and Cursed Thunder ----------
let CURSE_SPREAD = false;
// v178 (user, Dec 16): how the candles count. 'first' = only the first Doom comes sooner (7 / 5), then every 10;
// 'every' = a level every 7 / 5; 'timer' = levels every 10, the candles make Doom fall 1 / 2 turns sooner.
const CANDLE_MODE = 'every'; // v179 (user): "stack every 7" = every level, not only the first
function CANDLE_TXT178() {
  if (CANDLE_MODE === 'every') return 'Black Candle: a Doom every 8 Weaken, Death Knell: every 7.';
  if (CANDLE_MODE === 'timer') return 'Black Candle: those Dooms fall 1 turn sooner, Death Knell: 2 turns sooner.';
  return 'Black Candle: the first Doom comes at 7 Weaken (then 17, 27...), Death Knell: at 5 (then 15, 25...).';
}
function hexLevel(u) {
  const w = u.weaken || 0, at = doomAt(u);
  if (CANDLE_MODE === 'every') return Math.floor(w / at);
  if (CANDLE_MODE === 'timer') return Math.floor(w / 10);
  return w < at ? 0 : 1 + Math.floor((w - at) / 10);
}
function hexTurns(u) {
  if (CANDLE_MODE !== 'timer' || !isFoe173(u)) return DOOM_FROM_WEAKEN;
  return Math.max(1, DOOM_FROM_WEAKEN - (partyGear('doomAt5') ? 2 : partyGear('doomAt7') ? 1 : 0));
}
function hexCheck(u) {
  if (!u || u.hp <= 0) return;
  const lvl = hexLevel(u);
  const from = (u.hexLvl || 0) + 1;
  if (lvl < from) return;
  u.hexLvl = lvl;
  if (doomImmune173(u)) { immuneFx173(u); log(`${unitName(u)} is immune to Doom.`); return; }
  log(`Hexed! ${u.weaken} Weaken on ${unitName(u)}: Doom x${lvl}.`);
  comboStamp173(u, 'HEXED!', `DOOM x${lvl}`, '#d9a0ff', '#5a1090');
  for (let l = from; l <= lvl; l++) addDoom(u, hexTurns(u), l); // v179: one big hit past two steps = a Doom for each level
}
function spreadCurse(u, n) {
  if (CURSE_SPREAD || !u || n <= 0 || typeof thunderNear !== 'function') return;
  const near = thunderNear(u).filter(x => x.hp > 0); if (!near.length) return;
  CURSE_SPREAD = true;
  try {
    log(`Cursed Thunder! The curse on ${unitName(u)} rides the lightning: Weaken ${n} jumps to ${near.map(unitName).join(', ')}.`);
    for (const x of near) { _addWeaken173(x, n); hexCheck(x); }
    cursedThunderFx(u, near);
  } finally { CURSE_SPREAD = false; }
}
const _addWeaken173 = addWeaken;
addWeaken = function (u, n) { // eslint-disable-line no-global-assign
  const got = _addWeaken173.apply(this, arguments);
  if (got > 0 && u && u.hp > 0) {
    hexCheck(u);
    if (u.thunder && !CURSE_SPREAD) spreadCurse(u, got);
  }
  return got;
};
// Thunder landing on someone already Weakened: same reaction, the other way round.
const _addThunder173 = addThunder;
addThunder = function (u) { // eslint-disable-line no-global-assign
  const had = !!(u && u.thunder);
  const r = _addThunder173.apply(this, arguments);
  if (r && u && !had && u.thunder && (u.weaken || 0) > 0 && !CURSE_SPREAD) spreadCurse(u, u.weaken);
  return r;
};
// Twin Hex: the Weaken this unit's attacks put on doubles. (game.js calls heroWeakenMult on Curse hits.)
function heroWeakenMult(h) { return h && gearHas(h, 'weakenX2') ? 2 : 1; }

// ---------- the Weaken N side ----------
const _parseSide173 = parseSide;
parseSide = function (text) { // eslint-disable-line no-global-assign
  const m = String(text).trim().match(/^weaken\s+(\d+)$/i);
  if (m) return { action: 'Weaken', value: Number(m[1]), tags: ['targeted', 'curse'], label: `Weaken ${m[1]}` };
  return _parseSide173.apply(this, arguments);
};
if (typeof ACTIONS !== 'undefined' && !ACTIONS.Weaken) ACTIONS.Weaken = { target: 'monster', color: '#e2c8ff', ink: '#4a1a7a' };
function weakenMonster(h, m) {
  snapshot(); h.used = true;
  const n = h.roll.value * procMult(h, h.roll) * heroWeakenMult(h);
  const land = () => { addWeaken(m, n, h); afterUse(); };
  if (INSTANT) return land();
  state.anim = true;
  fly(portraitOf(h.id), portraitOf(m.id), art(faceArt(h.roll, dieStyleOf(h))), { size: 46, spin: 0 }).then(() => { state.anim = false; flash(m.id, 'is-cursed'); land(); });
}
const _hitMonster173 = hitMonster;
hitMonster = function (mid) { // eslint-disable-line no-global-assign
  const h = hero(state.selected), m = state.monsters.find(x => x.id === mid);
  if (h && h.roll && h.roll.action === 'Weaken') {
    if (state.anim || !usable(h) || !canReach(h, m)) return;
    return weakenMonster(h, m);
  }
  return _hitMonster173.apply(this, arguments);
};

// ---------- Gideon: Confuse + Doom ----------
for (const [lv, d] of Object.entries(GIDEON_ULT_DOOM)) {
  const L = HEROES.gideon && HEROES.gideon.levels[lv]; if (!L) continue;
  const u = L.sides[0]; if (!u || u.action !== 'Confuse') continue;
  u.doom = d;
  u.label = `${u.label || (u.area ? `Confuse ${u.area.join('x')}` : 'Confuse')} + Doom ${d}`;
}
if (HEROES.gideon) HEROES.gideon.notes = { ...(HEROES.gideon.notes || {}), doom: 'v173 (user, Dec 15): his Ult also Dooms everything it confuses: Doom 5 at L1, 4 at L2, 3 at L3.' + DOOM_IMM_TXT };
confuseMonster = function (h, m) { // eslint-disable-line no-global-assign
  snapshot();
  h.used = true;
  const roll = h.roll;
  const land = () => {
    for (const x of (areaFoes(m, roll) || [m])) {
      x.confused = true; log(`${h.name} confuses ${x.label} ${x.name}! Its next attack hits itself.`);
      if (roll.doom) addDoom(x, roll.doom);
    }
    afterUse();
  };
  if (INSTANT) return land();
  state.anim = true;
  fly(portraitOf(h.id), portraitOf(m.id), ACTION_FX.Confuse(roll), { size: 52, spin: 720 }).then(() => { state.anim = false; land(); flash(m.id, 'is-confused'); });
};
// Units already made keep their old Ult: give it the Doom too.
const _liveSides173 = liveSides;
liveSides = function (unit) { // eslint-disable-line no-global-assign
  const out = _liveSides173.apply(this, arguments);
  if (unit && unit.hero === 'gideon' && !unit.foe && out && out[0] && out[0].action === 'Confuse' && !out[0].doom) {
    const d = GIDEON_ULT_DOOM[unit.level || 1] || GIDEON_ULT_DOOM[1];
    out[0] = { ...out[0], doom: d, label: `${out[0].label || 'Confuse'} + Doom ${d}` };
  }
  return out;
};

// ---------- die faces: Weaken = the pentagram orb, a Dooming Ult gets the hourglass badge ----------
stdFaceKey = (base => function (sd, style, foe) { // eslint-disable-line no-global-assign
  const key = base.apply(this, arguments);
  if (!key || !sd || foe) return key;
  const p = key.split('|');
  if (sd.action === 'Weaken') { p[2] = 'evilorb'; return p.join('|'); }
  if (sd.doom && sd.action === 'Confuse') { p[2] = String(p[2]).replace(/\+d$/, '') + '+d'; p[4] = String(sd.doom); return p.join('|'); }
  return key;
})(stdFaceKey);
paintFace = (base => function (key) { // eslint-disable-line no-global-assign
  const parts = key.split('|'), sym = parts[2] || '';
  if (!sym.endsWith('+d')) return base.apply(this, arguments);
  parts[2] = sym.slice(0, -2);
  base.call(this, parts.join('|'));
  const c = faceCanvas, g = c.getContext('2d'), im = SYM_IMG.doom;
  if (im && im.complete && im.naturalWidth) {
    g.imageSmoothingEnabled = false;
    const s = 34, x = 128 - 12 - s, y = 12;
    const tint = col => { const t = document.createElement('canvas'); t.width = im.naturalWidth; t.height = im.naturalHeight; const x2 = t.getContext('2d'); x2.drawImage(im, 0, 0); x2.globalCompositeOperation = 'source-in'; x2.fillStyle = col; x2.fillRect(0, 0, t.width, t.height); return t; };
    const blk = tint('#000'), pur = tint('#c27aff');
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2]]) g.drawImage(blk, x + dx, y + dy, s, s);
    g.drawImage(pur, x, y, s, s);
  }
  return c.toDataURL('image/png');
})(paintFace);
if (typeof FACE_CACHE !== 'undefined') FACE_CACHE.clear();

// ---------- side texts ----------
const DOOM_LINE = `Doom: in N turns it takes ${DOOM_HP} damage, straight through shields.${DOOM_IMM_TXT}`;
const _sideHelp173 = sideHelp;
sideHelp = function (sd) { // eslint-disable-line no-global-assign
  if (sd && sd.action === 'Weaken') return glossHtml(`Targeted: any enemy, any row. It gets Weaken ${sd.value} (it stays all fight), no damage. ${doomAtText()}`);
  let out = _sideHelp173.apply(this, arguments);
  if (sd && sd.action === 'Confuse' && sd.doom) out += ' ' + glossHtml(`Everything it confuses is also Doomed: in ${sd.doom} turns it takes ${DOOM_HP} damage, straight through shields.${DOOM_IMM_TXT}`);
  return out;
};
function doomAtText() { const at = state && state.screen === 'battle' ? doomAt() : 10; return `Every ${at} Weaken on an enemy is one Doom level: Doom xN deals ${DOOM_HP} x N after ${DOOM_FROM_WEAKEN} turns.`; }

// ---------- Dodge: 3 turns in a row at most ----------
const DODGE_ACTIONS = new Set(['Dodge', 'Untargetable']);
const dodgeTired = u => !!u && u.dodgeLast === state.turn - 1 && (u.dodgeRun || 0) >= 3;
function noteDodge(u) {
  if (!u || u.dodgeLast === state.turn) return;
  u.dodgeRun = u.dodgeLast === state.turn - 1 ? (u.dodgeRun || 0) + 1 : 1;
  u.dodgeLast = state.turn;
}
const _usable173 = usable;
usable = function (h) { // eslint-disable-line no-global-assign
  if (!_usable173.apply(this, arguments)) return false;
  return !(DODGE_ACTIONS.has(h.roll.action) && dodgeTired(h));
};
const _dodge173 = dodge;
dodge = function (h) { // eslint-disable-line no-global-assign
  if (dodgeTired(h)) { state.warn = `${h.name} dodged 3 turns in a row: too tired to dodge this turn.`; return render(); }
  noteDodge(h);
  return _dodge173.apply(this, arguments);
};
const _useOnHero173 = useOnHero;
useOnHero = function (targetId) { // eslint-disable-line no-global-assign
  const h = hero(state.selected);
  if (h && h.roll && h.roll.action === 'Untargetable' && !h.used) {
    if (dodgeTired(h)) { state.warn = `${h.name} dodged 3 turns in a row: too tired to dodge this turn.`; return render(); }
    const r = _useOnHero173.apply(this, arguments);
    if (h.used) noteDodge(h);
    return r;
  }
  return _useOnHero173.apply(this, arguments);
};
// Enemies: a 4th Hide in a row does nothing.
makeIntent = (base => function (m, roll) { // eslint-disable-line no-global-assign
  if (m && roll && roll.action === 'Hide' && m.dodgeLast !== state.turn) {
    if (dodgeTired(m)) { log(`${unitName(m)} has dodged 3 turns in a row: too tired to Hide.`); roll = { ...roll, action: 'Blank', value: 0, label: 'Too tired to dodge', tired: true }; }
    else noteDodge(m);
  }
  return base.call(this, m, roll);
})(makeIntent);
const _startTurn173 = startTurn;
startTurn = function () { // eslint-disable-line no-global-assign
  if (state.turn === 1) for (const u of [...(state.heroes || []), ...(state.monsters || [])]) { u.dodgeLast = null; u.dodgeRun = 0; }
  return _startTurn173.apply(this, arguments);
};

// ---------- defence items: Warden's Plate (+2 shields), Clean Hands (heals cleanse) ----------
const _applyOnce173 = applyOnce;
applyOnce = function (h, t, v) { // eslint-disable-line no-global-assign
  const act = h && h.roll && h.roll.action;
  if (act === 'Shield' && partyGear('shieldPlus2')) { const add = 2 * gearCount173('shieldPlus2'); v += add; log(`Warden's Plate: +${add} on the shield.`); }
  const r = _applyOnce173.call(this, h, t, v);
  if ((act === 'Heal' || act === 'DivineHeal') && t && t.hp > 0 && partyGear('healCleanse')) cleanseUnit(t, `${t.row}:${t.pos}`, state.pzones || {});
  return r;
};

// ---------- the items ----------
const V173_ITEMS = [];
const plain173 = (name, rarity, icon, desc, mods, why) => V173_ITEMS.push({ name, rarity, icon, why, text: desc, versions: [{ desc, mods }] });
const face173 = (name, rarity, icon, set, what, why) => V173_ITEMS.push({ name, rarity, icon, why, text: `One of your sides becomes ${what}. Comes in 5 versions: Left, Top, Middle, Bottom, Right.`,
  versions: POS5.map(pos => ({ suffix: POS_LABEL[pos], desc: `Your ${POS_LABEL[pos]} side becomes ${what}.`, mods: [{ type: 'face', pos, set }] })) });
plain173('Sands of Ruin', 'Rare', 'coin', 'Every Doom your party puts on an enemy falls 1 turn sooner (never below 1).', [{ type: 'doomFast' }],
  'Every Doom lands a turn earlier: about 4. Rare.');
plain173('Black Candle', 'Uncommon', 'book', 'Your party Dooms enemies every 8 Weaken instead of every 10.', [{ type: 'doomAt7' }],
  'Doom levels every 7 Weaken instead of 10: about 2-3. Uncommon.');
plain173('Death Knell', 'Rare', 'skull', 'Your party Dooms enemies every 7 Weaken instead of every 10.', [{ type: 'doomAt5' }],
  'Most Curse teams reach 5 in a turn: a Doom on almost every enemy, about 5. Rare.');
plain173('Twin Hex', 'Rare', 'eye', 'The Weaken your Curse attacks and Weaken sides put on is doubled.', [{ type: 'weakenX2' }],
  'Doubles the Weaken on 2-4 faces: +2-6 damage taken and fast Doom: about 4. Rare.');
plain173("Warden's Plate", 'Rare', 'shield', 'Every Shield your party gives is +2.', [{ type: 'shieldPlus2' }],
  '+2 on every Shield die in the party (often 3-5 faces): about 5, party-wide = Rare.');
plain173('Clean Hands', 'Uncommon', 'salve', 'Every Heal your party gives also Cleanses the one it heals (every bad status gone, and the poison cloud under them).', [{ type: 'healCleanse' }],
  'Cleanse (1) on every Heal face in the party: about 2-3. Uncommon.');
face173('Doom Sigil', 'Rare', 'skull', 'Doom 4', 'Doom 4 (Targeted: in 4 turns, 10 damage through shields)', 'Doom 4 = 10 damage later, minus the lost side 2: about 4. Rare.');
face173('Hex Charm', 'Common', 'eye', 'Weaken 1', 'Weaken 1 (Targeted, no damage)', 'Weaken 1 + Targeted 1 - lost side 2 = 0, but it feeds Doom. Common.');
face173('Hex Seal', 'Uncommon', 'eye', 'Weaken 3', 'Weaken 3 (Targeted, no damage)', 'Weaken 3 + Targeted 1 - lost side 2 = 2. Uncommon.');
for (const f of V173_ITEMS) {
  for (const v of f.versions) {
    const name = v.suffix && f.versions.length > 1 ? `${f.name} (${v.suffix})` : f.name, key = keyOf(name);
    ITEMS[key] = { name, rarity: f.rarity, icon: f.icon, desc: v.desc, mods: v.mods, family: f.versions.length > 1 ? f.name : null, late: false, why: f.why, build: 'Doom' };
    itemKeyByName[name] = key;
  }
  FAMILY_OF[f.name] = { name: f.name, rarity: f.rarity, icon: f.icon, keys: f.versions.map(v => keyOf(v.suffix && f.versions.length > 1 ? `${f.name} (${v.suffix})` : f.name)), text: f.text };
}

// ---------- Rules and glossary ----------
Object.assign(V170_WORDS, {
  Weaken: V170_WORDS.Weaken + ' ' + CANDLE_TXT178(),
  Doom: `Counts down at the end of every turn. At 0 it takes ${DOOM_HP} damage, straight through shields (Doom x2 = ${DOOM_HP * 2}, x3 = ${DOOM_HP * 3}...).${DOOM_IMM_TXT} Every Doom is its own countdown: a unit can carry several, and each falls on its own turn. Every 10 Weaken adds one, falling ${DOOM_FROM_WEAKEN} turns after the turn it was reached.`,
  Untargetable: V170_WORDS.Untargetable + ' Nobody can Dodge more than 3 turns in a row: the 4th turn they are too tired.',
  Cleanse: 'Wipes the unit clean of every bad status (Burn, Poison, Dampen, Weaken, Bleeding, Mark, Doom, Thunder, Stun, Freeze...) and removes the poison cloud under it.',
});
(function () {
  for (const title of ['Weaken', 'Doom', 'Untargetable', 'Cleanse']) {
    const row = typeof GLOSSARY_ROWS !== 'undefined' && GLOSSARY_ROWS.find(r => r[0][0] === title); if (!row) continue;
    row[2] = V170_WORDS[title]; for (const w of row[0]) if (GLOSSARY[w.toLowerCase()]) GLOSSARY[w.toLowerCase()].text = V170_WORDS[title];
  }
  if (typeof GLOSSARY_ROWS !== 'undefined' && !GLOSSARY['cursed thunder']) {
    const e = { title: 'Cursed Thunder', color: '#b46aff', text: 'Curse meets Thunder, in either order: the Weaken jumps to the 4 units next to it (once, it never chains).' };
    GLOSSARY_ROWS.push([['Cursed Thunder'], e.color, e.text]); GLOSSARY['cursed thunder'] = e;
  }
  if (typeof GLOSSARY_ROWS !== 'undefined' && !GLOSSARY.hexed) {
    const e = { title: 'Hexed', color: '#b46aff', text: 'Weaken stays. At 10 the unit gets a Doom (10 damage, 5 turns later); at 20 another one, Doom x2 (20 damage, 5 turns after the turn it hit 20); and so on. Each Doom is separate. ' + CANDLE_TXT178() };
    GLOSSARY_ROWS.push([['Hexed'], e.color, e.text]); GLOSSARY.hexed = e;
  }
  if (typeof RU170_STATUS !== 'undefined') for (const [, rows] of RU170_STATUS) for (const r of rows) {
    if (r[0] === 'doom') r[3] = V170_WORDS.Doom + ' From Gideon (Doom sides, and his Ult on whatever it confuses), Doom Sigil, 10 Weaken, and Kalius\'s Alchemy.';
    if (r[0] === 'weaken') r[3] = 'From Curse damage (stacks equal to the damage dealt) and Weaken sides. ' + V170_WORDS.Weaken;
    if (r[0] === 'hide') r[3] = V170_WORDS.Untargetable + ' Dodge sides give it.';
  }
  if (typeof RU170_MIX !== 'undefined') {
    const cl = RU170_MIX.find(x => x[3] === 'Cleanse wipes the slate'); if (cl) cl[4] = 'Every bad status is gone (Burn, Poison, Dampen, Weaken, Doom, Thunder...), and so is the poison cloud under the unit.';
    RU170_MIX.push([['weaken', '⬇17'], ['weaken', 'Curse 3'], [['doom', '⏳5×2'], ['weaken', '⬇20']], 'Hexed: every 10 Weaken = a new Doom', 'Weaken <b>stays all fight</b>. At <b>10</b> the enemy gets a Doom: 10 damage 5 turns later. The stacks stay: at <b>20</b> it gets a <b>second, separate Doom x2</b> (20 damage, 5 turns after the turn it hit 20), 30 = Doom x3, and so on. The Dooms never merge. ' + CANDLE_TXT178() + DOOM_IMM_TXT]);
    RU170_MIX.push([['shock', '⚡'], ['weaken', 'Curse 2'], [['weaken', '⬇2'], ['weaken', '⬇2 ×4']], 'Cursed Thunder', 'Curse meets Thunder, in either order: the Weaken <b>jumps to the 4 units next to it</b>, riding purple lightning. It jumps once and never chains.']);
  }
})();

// ---------- FX ----------
const fx173On = () => typeof fx166On === 'function' ? fx166On() : !INSTANT;
// The curse seal: a pentagram in a ring that draws itself onto the stone, turns, then sinks into it.
function sealSvg(size, cls) {
  const R = 46, pts = [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [50 + R * Math.cos(a), 50 + R * Math.sin(a)]; });
  const star = [0, 2, 4, 1, 3, 0].map(i => pts[i].map(v => v.toFixed(1)).join(',')).join(' ');
  const runes = Array.from({ length: 10 }, (_, i) => { const a = i * 36 * Math.PI / 180; return `<rect x="${(50 + 40 * Math.cos(a) - 1.6).toFixed(1)}" y="${(50 + 40 * Math.sin(a) - 1.6).toFixed(1)}" width="3.2" height="3.2" />`; }).join('');
  return `<svg class="${cls}" viewBox="0 0 100 100" width="${size}" height="${size}"><g class="sl-glow"><circle cx="50" cy="50" r="47" pathLength="100" class="sl-ring" /><circle cx="50" cy="50" r="34" pathLength="100" class="sl-ring2" /><polyline points="${star}" pathLength="100" class="sl-star" /></g><g class="sl-runes">${runes}</g></svg>`;
}
function doomSealFx(u) {
  if (!fx173On() || !u) return;
  setTimeout(() => {
    const slab = slabOf(u.id); if (!slab) return;
    const r = pageRect(slab), cx = r.left + r.width / 2, cy = r.top + r.height * 0.45, s = Math.round(Math.min(r.width, r.height) * 1.05);
    const n = fxNode('fx-seal173', { left: cx + 'px', top: cy + 'px' }, sealSvg(s, 'seal'));
    fxPlay(n, [
      { transform: 'translate(-50%,-50%) scale(1.25) rotate(-40deg)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1, offset: .22 },
      { transform: 'translate(-50%,-50%) scale(1) rotate(24deg)', opacity: 1, offset: .72 },
      { transform: 'translate(-50%,-50%) scale(.18) rotate(70deg)', opacity: 0 },
    ], { duration: 1500, easing: 'cubic-bezier(.3,.7,.3,1)' });
    const v = fxNode('fx-vig173', { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    fxPlay(v, [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0 }], { duration: 1300, easing: 'ease-out' });
    slab.animate([{ filter: 'none' }, { filter: 'brightness(.65) saturate(1.4) drop-shadow(0 0 10px #a040ff)', offset: .35 }, { filter: 'none' }], { duration: 1300 });
    Sfx.doom && Sfx.doom();
  }, 140);
}
function doomFallFx(id, dmg) {
  if (!fx173On()) return;
  setTimeout(() => {
    const slab = slabOf(id); if (!slab) return;
    const r = pageRect(slab), cx = r.left + r.width / 2, cy = r.top + r.height * 0.45, s = Math.round(Math.max(r.width, r.height) * 1.6);
    const n = fxNode('fx-seal173 is-fall', { left: cx + 'px', top: cy + 'px' }, sealSvg(s, 'seal'));
    fxPlay(n, [
      { transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1) rotate(60deg)', opacity: 1, offset: .3 },
      { transform: 'translate(-50%,-50%) scale(1.08) rotate(90deg)', opacity: 1, offset: .55 },
      { transform: 'translate(-50%,-50%) scale(1.6) rotate(120deg)', opacity: 0 },
    ], { duration: 1200, easing: 'cubic-bezier(.2,.8,.3,1)' });
    const beam = fxNode('fx-beam173', { left: cx + 'px', top: (r.top - 260) + 'px', height: (r.height * 0.6 + 260) + 'px' });
    fxPlay(beam, [{ transform: 'translateX(-50%) scaleX(0)', opacity: 0 }, { transform: 'translateX(-50%) scaleX(1.4)', opacity: 1, offset: .45 }, { transform: 'translateX(-50%) scaleX(.2)', opacity: 0 }], { duration: 900, delay: 300, easing: 'ease-out', fill: 'backwards' });
    comboStamp173({ id }, 'DOOM', String(dmg || DOOM_HP), '#e6b8ff', '#4a0a80', 420);
    slab.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-4px,2px)' }, { transform: 'translate(4px,-2px)' }, { transform: 'translate(-2px,1px)' }, { transform: 'translate(0,0)' }], { duration: 320, delay: 420 });
  }, 60);
}
function comboStamp173(u, a, b, c1, c2, delay = 0) {
  if (!fx173On()) return;
  setTimeout(() => {
    const slab = slabOf(u.id); if (!slab) return;
    const r = pageRect(slab), cy = r.top + r.height * 0.3;
    const cx = Math.min(Math.max(r.left + r.width / 2, scrollX + 140), scrollX + innerWidth - 140); // keep the stamp on screen
    const el = fxNode('fx-combo', { left: cx + 'px', top: cy + 'px' }, `<b>${a}</b><span>${b}</span>`);
    el.style.setProperty('--c1', c1); el.style.setProperty('--c2', c2);
    fxPlay(el, [
      { transform: 'translate(-50%,-50%) scale(2.4) rotate(-8deg)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(.94) rotate(-5deg)', opacity: 1, offset: .14 },
      { transform: 'translate(-50%,-50%) scale(1) rotate(-5deg)', opacity: 1, offset: .75 },
      { transform: 'translate(-50%,-70%) scale(1) rotate(-5deg)', opacity: 0 },
    ], { duration: 1300, easing: 'cubic-bezier(.2,.9,.3,1)' });
  }, delay + 120);
}
function immuneFx173(u) {
  if (!fx173On()) return;
  comboStamp173(u, 'BOSS', 'IMMUNE', '#d0d0e0', '#2a2a40');
}
// Purple chain lightning from the cursed unit to each neighbour.
function zigPath(x1, y1, x2, y2, seg) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  let d = `M${x1.toFixed(1)} ${y1.toFixed(1)}`;
  for (let i = 1; i < seg; i++) { const k = i / seg, o = rnd(-1, 1) * Math.min(18, len * .14); d += ` L${(x1 + dx * k + nx * o).toFixed(1)} ${(y1 + dy * k + ny * o).toFixed(1)}`; }
  return d + ` L${x2.toFixed(1)} ${y2.toFixed(1)}`;
}
function cursedThunderFx(src, near) {
  if (!fx173On()) return;
  setTimeout(() => {
    const a = slabOf(src.id); if (!a) return;
    const ra = pageRect(a), ax = ra.left + ra.width / 2, ay = ra.top + ra.height * 0.45;
    const tg = near.map(x => slabOf(x.id)).filter(Boolean).map(pageRect);
    if (!tg.length) return;
    const xs = [ax, ...tg.map(r => r.left + r.width / 2)], ys = [ay, ...tg.map(r => r.top + r.height * .45)];
    const L = Math.min(...xs) - 40, T = Math.min(...ys) - 40, W = Math.max(...xs) - L + 40, H = Math.max(...ys) - T + 40;
    const paths = tg.map(r => { const bx = r.left + r.width / 2 - L, by = r.top + r.height * .45 - T; return [zigPath(ax - L, ay - T, bx, by, 7), zigPath(ax - L, ay - T, bx, by, 5)]; });
    const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${paths.map(([p, q]) => `<path class="ct-glow" d="${p}"/><path class="ct-core" d="${p}"/><path class="ct-fork" d="${q}"/>`).join('')}</svg>`;
    const n = fxNode('fx-ct173', { left: L + 'px', top: T + 'px', width: W + 'px', height: H + 'px' }, svg);
    fxPlay(n, [{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: .35, offset: .2 }, { opacity: 1, offset: .3 }, { opacity: .5, offset: .5 }, { opacity: 1, offset: .62 }, { opacity: 0 }], { duration: 900, easing: 'linear' });
    for (const r of tg) {
      const f = fxNode('fx-ctflash', { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height * .45) + 'px' });
      fxPlay(f, [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.4)', opacity: 0 }], { duration: 520, delay: 80, easing: 'ease-out', fill: 'backwards' });
    }
    comboStamp173(src, 'CURSED', 'THUNDER', '#d9a0ff', '#3a0a70');
  }, 160);
}

// ---------- Test Lab: the special build (standing rule) ----------
if (typeof LAB_BUILDS !== 'undefined') {
  LAB_BUILDS.push({
    id: 'gideonDoom', name: 'Gideon: Doom and Defense', color: '#b46aff', hero: 'gideon',
    blurb: 'Gideon L3 stacks Weaken (Twin Hex, Hex Echo x2) until enemies are Hexed into Doom, sooner with Death Knell and Sands of Ruin. Kichiro\'s Storm lays Thunder for Cursed Thunder. Stinger, Balasar and Dundee stall behind Warden\'s Plate and Clean Hands. Pick the crew that fights back, or a boss.',
    party: [
      ['gideon', 3, 'mid:1', ['twinhex', 'deathknell', 'sandsofruin']],
      ['stinger', 3, 'front:1', ['wardensplate']],
      ['balasar', 3, 'front:0', ['cleanhands']],
      ['dundee', 3, 'front:2', ['wardensplate']],
      ['lucianancia', 1, 'mid:0', ['hexsealmiddle']],
      ['ltgoldendig', 1, 'mid:2', ['hexcharmright']],
      ['kichiro', 3, 'back:1', ['hexsealleft']],
    ],
  });
  const crew = { id: 'crewFight', name: 'Tough crew (fights back)', sub: '6 District units, HP x3, they attack. Not bosses: Doom works.', list: () => ['District Bouncer', 'District Hostess', 'District Bouncer', 'District Teller', 'District Teller', 'Aelita Braum'], hpX: 3 };
  if (typeof LAB_FOES !== 'undefined' && !LAB_FOES.some(f => f.id === crew.id)) LAB_FOES.push(crew);
  if (typeof LAB_TEAMS !== 'undefined') { const i = LAB_TEAMS.findIndex(t => t.id === 'custom'); const t = { id: 'b:gideonDoom', name: 'Gideon: Doom and Defense', sub: 'The special build', party: () => LAB_BUILDS.find(b => b.id === 'gideonDoom').party }; LAB_TEAMS.splice(i < 0 ? LAB_TEAMS.length : i, 0, t); }
}
