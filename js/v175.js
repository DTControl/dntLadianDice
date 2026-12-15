// v175 (user, Dec 15): a new layout for YOUR stones on the board (enemies keep theirs).
//   big portrait top-left | name glued to the top on the right, die under it
//   item sockets under the die (bigger) | HP centred along the bottom | passive gem stays in the bottom-left corner
//   Long names are shortened (titles dropped, first word, max 8 letters). Heart symbols now show up to 7 HP (v161.js).
const V175_TITLES = /^(Lt\.?|Lieutenant|Dr\.?|Doctor|Sir|Lady|Lord|Capt\.?|Captain|Sgt\.?|Mr\.?|Ms\.?|Mrs\.?|Miss|N\.)\s+/i;
function shortName175(name) {
  let s = String(name || '').trim().replace(V175_TITLES, '');
  s = s.split(/\s+/)[0] || s;
  return s.length > 8 ? s.slice(0, 7) + '.' : s;
}
heroHtml = (base => function (h) { // eslint-disable-line no-global-assign
  const out = base.apply(this, arguments);
  if (!h || typeof out !== 'string') return out;
  const full = h.nick || h.name, short = shortName175(full);
  return out.replace(`<div class="h-name">${full}</div>`, `<div class="h-name" title="${escA(full)}" style="--nl:${Math.max(4, short.length)}">${short}</div>`);
})(heroHtml);
