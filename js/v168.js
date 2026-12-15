// v168 (user, Dec 15):
//   - Foresight counts Boosts only (game.js / v166.js edits).
//   - Boost is a keyword: own colour (chartreuse), a glossary pop-up, a Rules entry. Electric, Thunder, Charged and
//     Growth join the coloured words too (they were missing: the keyword regex was built before they existed).
//   - Passive gems sit in the stone's bottom-left corner and light up "like a Christmas tree" when the passive
//     procs, staying lit for the rest of that turn.

// ---------- 1. keywords ----------
(function () {
  if (typeof GLOSSARY_ROWS === 'undefined') return;
  const add = (words, color, text) => {
    const row = GLOSSARY_ROWS.find(r => r[0][0] === words[0]);
    if (row) { row[1] = color; row[2] = text; } else GLOSSARY_ROWS.push([words, color, text]);
  };
  add(['Boost', 'Boosts', 'Boosted'], '#d4ff3a', '+N on an ally\'s unused die: attack, shield OR heal. Wider than Empower (attacks only). Kichiro throws a card for every Boost used.');
  add(['Electric', 'Spark', 'Storm'], '#ffe23a', 'Electric damage adds Thunder to the target, and it jumps once to the 4 units next to it.');
  add(['Thunder'], '#ffd000', 'Stays for the fight, does not stack. Thunder + Dampen (either order) = Stunned, then the unit is Shocked.');
  add(['Shocked'], '#4aa8ff', 'Immune to Thunder for the rest of the fight. It already took a Thunder + Dampen stun.');
  GLOSSARY_ROWS.forEach(([words, color, text]) => { const e = { title: words[0], color, text }; for (const w of words) GLOSSARY[w.toLowerCase()] = e; });
  const re = new RegExp(`\\b(${Object.keys(GLOSSARY).sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'gi');
  glossHtml = function (html, skip) { // eslint-disable-line no-global-assign
    if (!html || typeof html !== 'string') return html;
    let inGloss = 0;
    return html.split(/(<[^>]+>)/).map(part => {
      if (part.startsWith('<')) { if (/^<b class="gl"/.test(part)) inGloss++; else if (inGloss && part === '</b>') inGloss--; return part; }
      if (inGloss) return part;
      return part.replace(re, w => { const e = GLOSSARY[w.toLowerCase()]; return e && e.title !== skip ? `<b class="gl" data-gl="${escA(w.toLowerCase())}" style="--gc:${e.color}">${w}</b>` : w; });
    }).join('');
  };
})();
// Rules: Boost gets its own coloured entry at the top of Support dice.
if (typeof ruSupportHtml === 'function') {
  const _ruSup168 = ruSupportHtml;
  ruSupportHtml = function () { // eslint-disable-line no-global-assign
    const out = _ruSup168.apply(this, arguments);
    const kw = `<div class="ru-sup ru-boost168"><div class="ru-kwbig" style="--gc:#d4ff3a">BOOST</div><div><b class="kw-t-boost">Boost (keyword)</b><span>A Boost adds <b>+N</b> to an ally's unused die <b>of any kind</b>: an attack hits harder, a shield blocks more, a heal heals more. Empower only works on attacks. Items and passives that say "Boost" count every Boost: Kichiro throws a card for each one, Echo Deck makes it x2, Grand Boost hits every ally.</span></div></div>`;
    const i = out.indexOf('<div class="ru-sup">');
    return i < 0 ? out + kw : out.slice(0, i) + kw + out.slice(i);
  };
}

// ---------- 2. gems stay lit for the turn their passive procced ----------
const _passiveLit168 = passiveLit;
passiveLit = function (u, id) { // eslint-disable-line no-global-assign
  if (u && u._procT && u._procT[id] === state.turn) return true;
  return _passiveLit168.apply(this, arguments);
};
const _passivePing168 = passivePing;
passivePing = function (id, pid) { // eslint-disable-line no-global-assign
  const u = unitById167(id);
  if (u) {
    const p = pid || (unitPassives(u)[0] || {}).id;
    if (p) { u._procT = u._procT || {}; u._procT[p] = state.turn; }
    const slab = slabOf(id), g = slab && ((p && slab.querySelector(`.pgem[data-pid="${p}"]`)) || slab.querySelector('.pgem'));
    if (g) g.classList.add('is-lit');
  }
  return _passivePing168.apply(this, arguments);
};
if (typeof v141FightStart === 'function') {
  const _fs168 = v141FightStart;
  v141FightStart = function () { // eslint-disable-line no-global-assign
    for (const u of [...(state.heroes || []), ...(state.monsters || [])]) if (u) u._procT = null;
    return _fs168.apply(this, arguments);
  };
}
