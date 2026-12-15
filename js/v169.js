// v169 (user, Dec 15): "what is thrown" fits the attack. A bow shoots an ARROW (not the bow), a sword cuts with a
// slash wave (not a flying sword), spells throw an energy ball in their element's colour (like Gideon's purple curse
// ball, which the user liked), knives fly as knives, cards as cards, heavy blows drop a hammer. Enemies too.
// Sprites are drawn once into small pixel canvases (data URLs); fly() in v162 still does the path, trail and timing.
const PROJ169 = {};
const EL_COL169 = { Fire: ['#fff2b0', '#ff7a1a', '#c02a00'], Water: ['#e8f8ff', '#3aa0ff', '#0a3aa8'], Air: ['#ffffff', '#c8f4ff', '#5ab8d8'],
  Electric: ['#ffffff', '#ffe63a', '#c08a00'], Heavenly: ['#ffffff', '#ffe08a', '#d09a10'], Poison: ['#f0ffd0', '#7ae03a', '#2a7a10'],
  Evil: ['#f6dcff', '#a040ff', '#4a0a8a'], Steel: ['#ffffff', '#dfe8f0', '#8a98a8'] };
function proj169(kind, el) {
  const key = kind + ':' + (el || ''); if (PROJ169[key]) return PROJ169[key];
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  const px = (x, y, col, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const [hi, mid, dk] = EL_COL169[el] || EL_COL169.Steel;
  const poly = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  if (kind === 'arrow') { // points up-right (fly() aims sprites drawn that way)
    for (let i = 0; i < 20; i++) { px(5 + i, 25 - i, '#8a5424', 2, 2); px(5 + i, 26 - i, '#3a200a'); }
    poly([[2, 21], [9, 21], [7, 25]], '#e03a2a'); poly([[10, 29], [10, 22], [6, 24]], '#c02020'); px(4, 22, '#ffffff', 3, 1); px(9, 25, '#ffffff', 1, 3);
    poly([[31, 0], [19, 5], [26, 12]], '#3a4048'); poly([[30, 1], [21, 5], [26, 10]], '#dfe8f0'); poly([[30, 1], [24, 4], [27, 7]], '#ffffff');
    if (el && EL_COL169[el]) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = mid; g.globalAlpha = .5; g.fillRect(18, 0, 14, 14); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  } else if (kind === 'ball') { // energy orb: hard pixel rings + core
    const rings = [[15, dk], [12, mid], [8, hi], [4, '#ffffff']];
    for (const [r, col] of rings) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) px(16 + x, 16 + y, col);
    for (const [x, y] of [[9, 8], [22, 9], [7, 21], [24, 22]]) px(x, y, '#ffffff', 2, 2);
    if (el === 'Electric') for (const [x, y] of [[15, 6], [14, 9], [17, 11], [16, 14], [14, 17], [17, 20], [15, 23]]) px(x, y, '#2a1a00', 2, 2);
  } else if (kind === 'slash') { // a crescent cut whose belly faces the way it flies (up-right)
    for (let d = -15; d <= 105; d += 2) {
      const t = d * Math.PI / 180, f = Math.max(0, 1 - Math.abs(d - 45) / 60), cx = 7, cy = 25;
      for (let w = 0; w <= Math.round(f * 5); w++) { const r = 20 - w; px(Math.round(cx + Math.cos(t) * r), Math.round(cy - Math.sin(t) * r), w === 0 ? '#ffffff' : w < 3 ? hi : mid, 2, 2); }
    }
  } else if (kind === 'knife') {
    for (let i = 0; i < 12; i++) { px(13 + i, 18 - i, '#dfe8f0', 2, 2); px(14 + i, 19 - i, '#8a98a8'); }
    px(25, 6, '#ffffff', 2, 2); px(10, 19, '#c9a050', 5, 2); px(11, 17, '#c9a050', 2, 5);
    for (let i = 0; i < 5; i++) px(5 + i, 26 - i, '#5a3010', 2, 2);
  } else if (kind === 'card') {
    g.translate(16, 16); g.rotate(-0.35);
    g.fillStyle = '#1a1008'; g.fillRect(-9, -12, 18, 24); g.fillStyle = '#fbf4e0'; g.fillRect(-8, -11, 16, 22);
    g.fillStyle = '#c8102e'; g.fillRect(-2, -4, 4, 8); g.fillRect(-4, -2, 8, 4); g.fillRect(-7, -10, 3, 3); g.fillRect(4, 7, 3, 3);
  }
  return (PROJ169[key] = c.toDataURL());
}
// Which projectile a roll throws. Returns null to keep the old picture (Gideon's purple ball, Dundee's chomp...).
function projOf169(r) {
  if (!r) return null;
  const el = elementOf(r), t = (typeof sideTags === 'function' ? sideTags(r) : r.tags) || [];
  if (r.face === 'chomp' || el === 'Evil') return null;
  if (t.includes('curse')) return art('art/dice/gideon/bow_2.png'); // curse attacks: the purple energy ball
  if (r.face === 'card') return proj169('card');
  if (r.heavy || r.action === 'Hammer') return art('art/dice/foe/hammer_3.png');
  if (r.face === 'knife' || r.action === 'Backstab') return el ? proj169('ball', el) : proj169('knife');
  const ranged = t.includes('ranged') || r.action === 'Bow';
  if (ranged || t.includes('targeted')) return el ? proj169('ball', el) : proj169('arrow');
  return proj169('slash', el || null);
}
if (typeof ACTION_FX !== 'undefined' && ACTION_FX.Damage) {
  const _dmg169 = ACTION_FX.Damage;
  ACTION_FX.Damage = r => { const old = _dmg169(r); return projOf169(r) || old; }; // the old call still sets fly()'s kind/delivery
}
// Enemies: their throw comes from the dice symbol (FOE_C_157: base + keyword), read just before they fly.
if (typeof FOE_FX !== 'undefined' && typeof FOE_C_157 !== 'undefined') {
  const BASE169 = { bow: 'arrow', crossbow: 'arrow', sword: 'slash', knife: 'knife', orb: 'ball' };
  const ELK169 = { fire: 'Fire', water: 'Water', curse: 'Evil', poison: 'Poison', wind: 'Air', electric: 'Electric', lightning: 'Electric' };
  for (const k of Object.keys(FOE_C_157)) {
    const d = Object.getOwnPropertyDescriptor(FOE_FX, k); if (!d || !d.get) continue;
    const c = FOE_C_157[k], [base, kw] = Array.isArray(c) ? c : [c, null], el = ELK169[kw] || null;
    let kind = BASE169[base]; if (!kind) continue;
    if (el && kind !== 'slash') kind = 'ball';
    if (kind === 'ball' && el === 'Evil') continue; // keep the purple ball art
    if (kind === 'ball' && !el) continue;
    const get0 = d.get;
    Object.defineProperty(FOE_FX, k, { get() { get0(); return proj169(kind, el); }, enumerable: true, configurable: true });
  }
}
