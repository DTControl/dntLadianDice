// LadianDice — Operation Dice standardization (user, v112).
//
// THE DICE STANDARD (also on the Rules page, "Dice standard"):
//   1. Every die is a d6. Its six sides have fixed positions, laid out like the net on the hero card:
//          [Top]
//   [Ult][Left][Middle][Right]
//          [Bottom]
//      Ult (the back side) is the most desirable side, for heroes, pawns and enemies alike.
//      The worst side sits on the Right, the second worst on the Bottom (user, v113).
//      Side arrays in data.js are written in this order: [Ult, Left, Middle, Right, Top, Bottom].
//   2. A symbol means one thing, everywhere. Only the frame colours (border, background, ink) change per owner.
//      Heroes, special pawns and strong enemies/bosses: thick coloured border (Dundee's red rim).
//      Pawns and small enemies: thin black border.
//   3. Dundee's die is the base: dark well, corner lines in the symbol's colour, number box bottom right
//      (it handles +N and -N), the Blank X always in the same red and proportion.
//   4. Area sides print their size (2x2, 1x2, 3x3 ...) top left, over the symbol.
//   5. Items can aim at a position: +1 to the Middle, copy Top onto Middle, turn Right into something else.
//      A side an item puts on a die is drawn in that die's colours (ults and special cases excepted).
//
// Faces are painted here, on a canvas, from one-colour symbol masks (art/dice/sym, cut by
// tools/stdface/make_syms.py) and cached as data URLs. faceArt / foeFaceArt return a 'std|...' key and
// art() turns it into the picture, so every screen that already shows faces gets the standard ones.

const FACE_POS = ['ult', 'left', 'middle', 'right', 'top', 'bottom']; // die side index 0..5
const FACE_POS_NAME = { ult: 'Ult', left: 'Left', middle: 'Middle', right: 'Right', top: 'Top', bottom: 'Bottom' };
const posIndex = p => FACE_POS.indexOf(String(p).toLowerCase());

// Owner colours. thick = coloured rim (heroes, special pawns, bosses); otherwise a thin black rim.
const FACE_STYLES = {
  dundee:  { border: '#e3201b', bg: '#062406', ink: '#ffffff', thick: true },
  akuma:   { border: '#f0a21e', bg: '#5a0e08', ink: '#ffd27a', thick: true },
  gideon:  { border: '#c0305a', bg: '#2a1446', ink: '#f2dcff', thick: true },
  kalius:  { border: '#ffb347', bg: '#b8480c', ink: '#ffffff', thick: true },
  kichiro: { border: '#f0a818', bg: '#f7eed2', ink: '#1a1a1a', thick: true },
  stinger: { border: '#b5a89e', bg: '#1e1917', ink: '#f2e8de', thick: true },
  balasar: { border: '#cbbcbc', bg: '#0b1a3e', ink: '#ffffff', thick: true },
  baltus:  { border: '#3c8f22', bg: '#f2c012', ink: '#121212', thick: true },
  edgar:   { border: '#f08a18', bg: '#5a2c9a', ink: '#ffffff', thick: true },
  laedina: { border: '#f08a18', bg: '#2a7a40', ink: '#ffffff', thick: true },
  rodrik:  { border: '#f08a18', bg: '#1f8bd2', ink: '#ffffff', thick: true },
  luke:    { border: '#d9a441', bg: '#8e2a20', ink: '#fae8be', thick: true },
  sgexs:   { border: '#3a5ad0', bg: '#f8f8f4', ink: '#14285a', thick: true },  // SGE special pawns
  snoopo:  { border: '#c89a5a', bg: '#3a2412', ink: '#f6e6c8', thick: true },  // the Snoopo horse (special pawn)
  ladian:  { bg: '#0f4f1c', ink: '#f2f2ea' },
  sge:     { bg: '#1d3f8a', ink: '#ffffff' },
  sgex:    { bg: '#f8f8f4', ink: '#14285a' },
  undead:  { bg: '#1e0a2c', ink: '#7dff5c' },
  plain:   { bg: '#2a2a2a', ink: '#eeeeee' },
  // enemies
  foe:     { bg: '#8e2a20', ink: '#fae8be' },                                // small criminals
  pink:    { bg: '#d9508f', ink: '#ffffff' },                                // District workers
  pinkboss:{ border: '#ffd1ea', bg: '#d9508f', ink: '#ffffff', thick: true }, // Aelita and her specials
  neon:    { border: '#19d9ff', bg: '#02090e', ink: '#5ff4ff', thick: true }, // the Stentor
  zaza:    { border: '#3aa14a', bg: '#f3fdef', ink: '#2e8a3c', thick: true }, // Team Zaza
  orc:     { border: '#4f9a2a', bg: '#3c4038', ink: '#d6e8c6', thick: true }, // v139 the orcs: green and grey
  vamp:    { border: '#8a8a92', bg: '#0c0c10', ink: '#d0d0d8', thick: true }, // v139 Transmogar: black and grey
  ricardo: { border: '#e0b030', bg: '#1d3f96', ink: '#ffffff', thick: true }, // v140 (user): blue and gold, white symbols
  base:    { border: '#9a9a9a', bg: '#3a3a3a', ink: '#ffffff', thick: true },  // grey base (asset export)
  basethin:{ bg: '#3a3a3a', ink: '#ffffff' },
};
const BLANK_RED = '#ff1f1f';
const styleKey = style => String(style || '').split(',').find(s => FACE_STYLES[s]) || 'plain';

// Which symbol a side shows, its area label and its number. One table for heroes and monsters.
const SIGNED = new Set(['Empower', 'Boost', 'Rally']);              // these print +N
const NO_NUM = new Set(['Blank', 'Untargetable', 'Recruit', 'Confuse', 'Rage', 'Retribution', 'Taunt', 'Dodge', 'Encore', 'Operate',
  'Rewrite', 'Hide', 'Summon', 'Suit', 'Seduce', 'Silence', 'Echo', 'Antidote']);
function heroSym(sd) {
  const t = sd.tags || [], f = String(sd.face || '');
  switch (sd.action) {
    case 'Blank': return 'blank';
    case 'Damage':
      if (f === 'chomp') return 'chomp';
      if (['volley', 'shieldbash', 'card', 'bite', 'knife', 'drain'].includes(f)) return f; // v141
      if (f === 'burst') return 'explosion';
      if (sd.heavy && t.includes('ranged')) return 'bolt'; // the standard heavy ranged (Gideon's Heavy Curse)
      if (f.startsWith('stab')) return 'stab';
      if (f === 'backline') return 'backline';
      if (f === 'tentacle') return 'tentacle';
      if (f.startsWith('spear')) return 'spear';
      if (f.startsWith('charge')) return 'charge';
      if (f.startsWith('evil') || t.includes('evil') || t.includes('curse')) return t.includes('ranged') ? 'evilorb' : 'evil'; // v133: ranged evil = pentagram, melee evil = palm
      if (f.startsWith('water')) return 'water';
      if (f.startsWith('fire')) return 'fire';          // Fire N and Firebolt N: the fire spell
      if (f.startsWith('grab')) return 'grab';
      if (sd.heavy) return 'hammer';
      if (t.includes('fire') && !t.includes('ranged')) return 'firefist'; // v133 standard melee fire: sword + flame
      if (t.includes('water') && !t.includes('ranged')) return 'watersword'; // v139 standard melee water: sword + waves
      if (t.includes('curse')) return t.includes('ranged') ? 'evilorb' : 'evil'; // v139: curse = the evil symbols
      if (t.includes('lifesteal')) return 'drain';
      return t.includes('ranged') ? 'bow' : 'sword';
    case 'Colossus': return sd.smite ? 'smite' : (sd.tags || []).includes('ranged') ? 'bolt' : 'hammer'; // v151: gear made it ranged = the heavy ranged bolt
    case 'Mark': return 'mark';
    case 'Doom': return 'doom';
    case 'Undertow': return 'undertow';
    case 'Guard': return 'guard';
    case 'Prayer': return 'prayer';
    case 'Echo': return 'echo';
    case 'Antidote': return 'antidote';
    case 'Shield': return t.includes('fire') ? 'fireshield' : t.includes('water') ? 'watershield' : 'shield';
    case 'Aegis': return 'aegis';
    case 'ThickSkin': return 'thickskin';
    case 'Heal': return 'heal';
    case 'DivineHeal': return sd.lastRites ? 'lastrites' : 'divineheal';
    case 'Untargetable': return 'untargetable';
    case 'Recruit': return sd.label === 'Necromancy' ? 'necromancy' : 'recruit';
    case 'Empower': return sd.haste ? 'shadow' : 'empower';
    case 'Boost': return 'boost';
    case 'Dodge': return f === 'stealth' ? 'stealth' : sd.riposte ? 'riposte' : 'dodge';
    case 'Poison': return 'poison';
    case 'Silence': return 'trash';
    case 'Move': return 'move';
  }
  return sd.action.toLowerCase(); // rage, confuse, retribution, taunt, stun, encore, remedy, operate, rewrite
}
const FOE_SYM = { Sword: 'sword', Hit: 'sword', Hammer: 'hammer', Bow: 'bow', Fire: 'fire', Wave: 'water', Backstab: 'knife', Jinx: 'evilorb', Blast: 'explosion', Stun: 'stun',
  Heal: 'heal', Shield: 'shield', Rally: 'empower', Steal: 'steal', Hide: 'hide', Silence: 'silence', Summon: 'summon', Katana: 'bow',
  Bash: 'fist', Crush: 'fist', Smash: 'fist', Quake: 'quake', Poison: 'poison', Gas: 'poison', Suit: 'suit', Bolt: 'bolt',
  Cleave: 'cleave', Regenerate: 'regenerate', Blank: 'blank',
  Curse: 'evilorb', Hex: 'evil', Drain: 'drain', Mend: 'cleanse', Bless: 'bless', Regrow: 'regenerate' }; // v139
function foeSym(sd) {
  if (sd.zaza && sd.action === 'Poison' && sd.heavy) return 'venom'; // Vestia's ult
  return FOE_SYM[sd.action] || 'blank';
}
// Area size printed top left: from FOE_ACTIONS (area/row/all) and the square-aimed poisons.
function areaLabel(sd, foe) {
  if (foe) {
    const a = FOE_ACTIONS[sd.action] || {};
    if (a.area) return `${a.area[0]}x${a.area[1]}`;
    if (a.all || sd.action === 'Gas') return '3x3';
    if (a.row) return '3x1';
    if (sd.action === 'Poison') return '1x1';
    return '';
  }
  if (sd.area) return `${sd.area[0]}x${sd.area[1]}`; // v141: Fire Burst, Great Vial, Confuse 2x1
  if ((sd.tags || []).includes('all')) return '3x3';   // Volley, Mass Confusion
  if (sd.kraken) return '2x3';
  if (sd.action === 'Poison') return '1x1';
  if ((sd.tags || []).includes('column')) return '1x3'; // v139: Rodrik's spear / slam
  return '';
}
function numText(sd) {
  if (sd.times > 1 && (sd.action === 'Rage' || sd.action === 'Rewrite')) return `x${sd.times}`; // v141: Inferno x4, Rewrite Fate x2
  if (sd.riposte) return String(sd.riposte);
  if (sd.selfShield && sd.action === 'Taunt') return String(sd.selfShield);
  if (NO_NUM.has(sd.action) || !sd.value) return '';
  const v = sd.value;
  return v < 0 ? `-${-v}` : SIGNED.has(sd.action) ? `+${v}` : String(v);
}
// v139 STANDARD (user): a symbol inside a circle means SELF only. Self heal, self shield, self regen, self bless...
const SELF_HERO = new Set(['ThickSkin', 'Dodge', 'Rage', 'Retribution', 'Guard']);
const SELF_FOE = new Set(['Mend', 'Bless', 'Regrow', 'Hide']);
const isSelfSide = (sd, foe) => !!sd && (sd.self || (foe ? SELF_FOE.has(sd.action) : SELF_HERO.has(sd.action)));
// The key art() understands. ult = the side sits in the Ult position of a hero's die.
function stdFaceKey(sd, style, foe) {
  if (!sd) return null;
  const sym = foe ? foeSym(sd) : heroSym(sd);
  const fx = (sd.tags || []).includes('lifesteal') || sd.lifesteal ? 'l' : ''; // v143 (user): a lifesteal side shows it (red edge, blood on the teeth)
  return ['std', styleKey(style), sym, foe ? areaLabel(sd, true) : areaLabel(sd, false), numText(sd), sd.ult ? 'u' : '', isSelfSide(sd, foe) ? 's' : '', fx].join('|');
}

// ---------- painting ----------
const FACE_PX = 128;
// 4x7 pixel digits (bold, Dundee-like) plus + - x.
const GLYPHS = {
  '0': ['0110', '1001', '1011', '1101', '1001', '1001', '0110'], '1': ['0010', '0110', '1010', '0010', '0010', '0010', '1111'],
  '2': ['0110', '1001', '0001', '0010', '0100', '1000', '1111'], '3': ['1110', '0001', '0001', '0110', '0001', '0001', '1110'],
  '4': ['0010', '0110', '1010', '1010', '1111', '0010', '0010'], '5': ['1111', '1000', '1110', '0001', '0001', '1001', '0110'],
  '6': ['0110', '1000', '1000', '1110', '1001', '1001', '0110'], '7': ['1111', '0001', '0010', '0010', '0100', '0100', '0100'],
  '8': ['0110', '1001', '1001', '0110', '1001', '1001', '0110'], '9': ['0110', '1001', '1001', '0111', '0001', '0001', '0110'],
  '+': ['0000', '0000', '0100', '1110', '0100', '0000', '0000'], '-': ['0000', '0000', '0000', '1110', '0000', '0000', '0000'],
  'x': ['0000', '0000', '1001', '0110', '0110', '1001', '0000'],
};
function drawText(g, text, x, y, s, color) { // bold: each pixel is s x s, with a 1px fatter stroke
  g.fillStyle = color;
  let cx = x;
  for (const ch of text) {
    const rows = GLYPHS[ch]; if (!rows) { cx += 3 * s; continue; }
    const w = ch === '+' || ch === '-' ? 3 : 4;
    rows.forEach((r, j) => { for (let i = 0; i < w; i++) if (r[i] === '1') g.fillRect(cx + i * s, y + j * s, s + 1, s); });
    cx += (w + 1) * s;
  }
  return cx - x - s;
}
const textW = (text, s) => [...text].reduce((w, ch) => w + ((ch === '+' || ch === '-' ? 3 : 4) + 1) * s, 0) - s;
function mix(hex, to, k) { // k>0 toward white, k<0 toward black
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
  const t = k > 0 ? 255 : 0, a = Math.abs(k);
  return '#' + c.map(v => Math.round(v + (t - v) * a).toString(16).padStart(2, '0')).join('');
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// Dundee's stepped corner line: an L with a two-step chamfer. (x, y) = the corner, dx/dy = which way it opens.
function cornerLine(g, x, y, dx, dy, ink) {
  g.fillStyle = ink;
  const R = (a, b, w, h) => g.fillRect(dx > 0 ? x + a : x - a - w, dy > 0 ? y + b : y - b - h, w, h);
  R(0, 6, 3, 8); R(1, 3, 3, 4); R(3, 1, 4, 3); R(6, 0, 8, 3);
}
const darkInk = hex => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 60; };
const SYM_IMG = {};
let FACES_READY = false;
function loadSymbols() {
  if (typeof ART_DATA === 'undefined') return;
  const keys = Object.keys(ART_DATA).filter(k => k.startsWith('art/dice/sym/'));
  let left = keys.length;
  const done = () => { if (--left > 0) return; FACES_READY = true; FACE_CACHE.clear(); if (typeof render === 'function' && typeof state !== 'undefined' && state) try { render(); } catch (e) { /* first paint not up yet */ } };
  for (const k of keys) {
    const im = new Image();
    im.onload = im.onerror = done;
    im.src = ART_DATA[k];
    SYM_IMG[k.slice(13, -4)] = im;
  }
}
const FACE_CACHE = new Map();
let faceCanvas = null, tintCanvas = null, lineCanvas = null;
function paintFace(key) {
  const [, st, sym, area, num, ult, self, fx] = key.split('|');
  const S = FACE_STYLES[st] || FACE_STYLES.plain;
  const c = faceCanvas || (faceCanvas = document.createElement('canvas'));
  c.width = c.height = FACE_PX;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, FACE_PX, FACE_PX);
  // frame
  let inset;
  if (S.thick) {
    rrect(g, 0, 0, 128, 128, 13); g.fillStyle = mix(S.border, -0.55); g.fill();
    rrect(g, 2, 2, 124, 124, 11); g.fillStyle = S.border; g.fill();
    g.fillStyle = mix(S.border, 0.45); g.fillRect(6, 4, 114, 2); g.fillRect(4, 6, 2, 114);   // light from the top left
    g.fillStyle = mix(S.border, -0.3); g.fillRect(8, 122, 114, 2); g.fillRect(122, 8, 2, 114); // shade bottom right
    g.fillStyle = mix(S.border, -0.6); g.fillRect(9, 9, 110, 110);
    inset = 10;
  } else {
    rrect(g, 0, 0, 128, 128, 10); g.fillStyle = '#000'; g.fill();
    inset = 4;
  }
  g.fillStyle = S.bg; g.fillRect(inset, inset, 128 - 2 * inset, 128 - 2 * inset);
  g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(inset, inset, 128 - 2 * inset, 2); g.fillRect(inset, inset, 2, 128 - 2 * inset); // the well's lip
  if (fx === 'l') { // v143 lifesteal: the well's edge bleeds red, darker toward the rim
    const w = 128 - 2 * inset;
    for (let k = 0; k < 6; k++) { g.strokeStyle = `rgba(200,16,32,${(0.75 - k * 0.12).toFixed(2)})`; g.lineWidth = 2; g.strokeRect(inset + 5 + k * 2, inset + 5 + k * 2, w - 10 - k * 4, w - 10 - k * 4); } // inside the Ult's gold ring
  }
  if (ult === 'u') { // the Ult side: a thin gold ring inside the rim
    g.strokeStyle = '#ffd76a'; g.lineWidth = 2; g.strokeRect(inset + 2, inset + 2, 128 - 2 * inset - 4, 128 - 2 * inset - 4);
  }
  // corner lines in the ink colour (top left becomes the area size when there is one)
  const a = inset + 5, b = 128 - inset - 5;
  const areaBadge = area && SYM_IMG['area_' + area]; // v186 (user): the area is a little grid of squares (2x1 = two side by side), not text
  if (areaBadge && areaBadge.complete && areaBadge.naturalWidth) g.drawImage(areaBadge, a, a); // native size, nearest neighbour
  else if (area) drawText(g, area, a, a, 2, S.ink);
  else cornerLine(g, a, a, 1, 1, S.ink);
  cornerLine(g, b, a, -1, 1, S.ink);
  cornerLine(g, a, b, 1, -1, S.ink);
  if (num) { // number box: "/‾" bracket, then the number (chunky like Dundee's: 4 px per pixel for one digit)
    const s = num.length >= 3 ? 2 : num.length === 2 ? 3 : 4, w = textW(num, s) + 1, h = 7 * s;
    const nx = b - w, ny = b - h;
    g.fillStyle = S.ink;
    const bx = nx - 8, by = ny - 8;
    g.fillRect(bx, by + 6, 3, b - by - 6); g.fillRect(bx + 1, by + 3, 3, 4); g.fillRect(bx + 3, by + 1, 3, 3); g.fillRect(bx + 5, by, b - bx - 5, 3);
    drawText(g, num, nx, ny + 1, s, S.ink);
  } else cornerLine(g, b, b, -1, -1, S.ink);
  // the symbol, tinted
  const im = SYM_IMG[sym];
  if (im && im.complete && im.naturalWidth) {
    const big = ult === 'u' || sym === 'chomp';
    let room = big ? (num ? 78 : 84) : 74; const top = area ? 10 : 0;
    if (self === 's') room = Math.round(room * (sym === 'c_dodge' ? .86 : .66)); // room for the self ring (v158 user: the self dodge reads bigger)
    const iw = im.naturalWidth, ih = im.naturalHeight, m = Math.max(iw, ih);
    let k = m > room ? room / m : m < 50 ? Math.min(64, room) / m : 1;
    if (num && !big) k = Math.min(k, (self === 's' ? 46 : 68) / m);
    if (sym.startsWith('c_')) k = (self === 's' ? room : num && !big ? 76 : Math.max(room, 80)) / m; // v155: the colour art runs corner to corner, so it can take more of the well
    const w = Math.round(iw * k), h = Math.round(ih * k);
    const tint = (c, col) => { c.width = iw; c.height = ih; const x = c.getContext('2d'); x.clearRect(0, 0, iw, ih); x.globalCompositeOperation = 'source-over'; x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, iw, ih); return c; };
    const colour = sym.startsWith('c_'); // v155: the user's full-colour symbols are drawn as they are, never tinted
    const t = colour ? im : tint(tintCanvas || (tintCanvas = document.createElement('canvas')), sym === 'blank' ? BLANK_RED : S.ink);
    const o = tint(lineCanvas || (lineCanvas = document.createElement('canvas')), '#000');
    const cx = num ? 59 : 64, cy = (num ? 59 : 64) + top / 2;
    const x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
    // black outline (user, v114): the symbol stamped in black 2px around, then the symbol on top
    // (a near-black ink is its own outline: stamping black round it would fill its inner lines)
    if (colour) { for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) g.drawImage(o, x0 + dx, y0 + dy, w, h); } // a thin black edge so it reads on any well
    else if (!darkInk(S.ink) || sym === 'blank') for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx || dy) && dx * dx + dy * dy <= 5) g.drawImage(o, x0 + dx, y0 + dy, w, h);
    g.drawImage(t, x0, y0, w, h);
    if (fx === 'l' && sym === 'chomp') { // v143 (user): blood between Dundee's teeth
      const drip = (x, y, n) => { g.fillStyle = '#000'; g.fillRect(x - 1, y - 1, 6, n + 4); g.fillStyle = '#d0102a'; g.fillRect(x, y, 4, n); g.fillStyle = '#ff5a6a'; g.fillRect(x, y, 2, 2); };
      drip(x0 + Math.round(w * .30), y0 + Math.round(h * .48), 9); drip(x0 + Math.round(w * .52), y0 + Math.round(h * .50), 13); drip(x0 + Math.round(w * .70), y0 + Math.round(h * .47), 7);
    }
    const ring = SYM_IMG.c_ov_self;
    if (self === 's' && colour && ring && ring.complete && ring.naturalWidth) { // v157: the user's white self ring around colour art
      const r = Math.max(w, h) + 22, rx = Math.round(cx - r / 2), ry = Math.round(cy - r / 2);
      g.drawImage(ring, rx, ry, r, r);
    } else if (self === 's') { // the self ring, outlined in black like the symbols
      const r = Math.max(w, h) / 2 + 9;
      g.lineWidth = 9; g.strokeStyle = '#000'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 5; g.strokeStyle = S.ink; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    }
  }
  return c.toDataURL('image/png');
}
function stdFaceUrl(key) {
  let u = FACE_CACHE.get(key);
  if (u) return u;
  if (typeof document === 'undefined') return '';
  u = paintFace(key);
  if (FACES_READY) FACE_CACHE.set(key, u);
  return u;
}
// art() learns the 'std|' keys.
if (typeof art === 'function') {
  const artFile = art;
  art = path => (typeof path === 'string' && path.startsWith('std|') ? stdFaceUrl(path) : artFile(path)); // eslint-disable-line no-global-assign
}
loadSymbols();

// ---------- items that aim at a side position ----------
// mods: { type: 'face', pos: 'middle', add: 1 } / { type: 'face', pos: 'middle', copy: 'top' } / { type: 'face', pos: 'right', set: 'Shield 2' }
// v141 Chaos Die: a random Ult from anyone in the party, picked once per turn per unit.
function chaosUlt(unit) {
  const key = `${(typeof state !== 'undefined' && state.turn) || 0}:${unit.id}`;
  if (!unit.chaos || unit.chaos.key !== key) {
    const ults = (typeof state !== 'undefined' ? state.heroes : []).filter(h => !h.dead && h.sides && h.sides[0] && h.sides[0].action !== 'Blank').map(h => h.sides[0]);
    const sd = ults.length ? ults[Math.floor(Math.random() * ults.length)] : { action: 'Damage', value: 3, tags: [] };
    unit.chaos = { key, sd: { ...sd, ult: false } };
  }
  return unit.chaos.sd;
}
function faceMods(unit) { return (typeof allMods === 'function' ? allMods(unit) : []).filter(m => m.type === 'face'); }
// The die a unit really rolls: its own sides with gear applied, in standard positions.
function liveSides(unit) {
  const base = unit.sides || [];
  const mods = faceMods(unit);
  const extra = typeof allMods === 'function' && !unit.foe ? allMods(unit).filter(m => ['blank', 'meleeFire', 'targeted', 'chaos'].includes(m.type)) : []; // v141 items
  if ((!mods.length && !extra.length) || base.length !== 6) return base;
  const out = base.map(sd => ({ ...sd }));
  for (const m of extra) for (let i = 0; i < 6; i++) {
    const sd = out[i], melee = (sd.action === 'Damage' || sd.action === 'Colossus') && !(sd.tags || []).includes('ranged');
    if (m.type === 'blank' && sd.action === 'Blank') out[i] = { ...parseSide(m.set), gear: true };
    if (m.type === 'meleeFire' && melee && !(sd.tags || []).includes('fire')) out[i] = { ...sd, tags: [...(sd.tags || []), 'fire'], gear: true };
    if (m.type === 'targeted' && melee && !(sd.tags || []).includes('targeted')) out[i] = { ...sd, tags: [...(sd.tags || []), 'targeted'], face: sd.face || 'knife', gear: true };
    if (m.type === 'chaos' && sd.action === 'Blank') out[i] = { ...chaosUlt(unit), gear: true };
  }
  for (const m of mods) { // v131 (user): gear applies in slot order, slot 1 then slot 2
    const i = posIndex(m.pos); if (i < 0) continue;
    if (m.copy) { const j = posIndex(m.copy); if (j >= 0) out[i] = { ...out[j], ult: i === 0 && out[j].ult, gear: true }; }
    if (m.set) out[i] = { ...(unit.foe ? parseFoeSide(m.set) : parseSide(m.set)), gear: true };
    if (m.add && out[i].action !== 'Blank') out[i] = { ...out[i], value: (out[i].value || 0) + m.add, gear: true };
  }
  return out;
}
