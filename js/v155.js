// v155 (user, Dec 10): the new full-colour symbol art, first batch = the light melee sword and its keywords.
// The art lives in art/dice/sym/c_*.png and faces.js draws any 'c_' symbol untinted.
// Only light melee attacks change; everything else keeps its old ink symbol until its art arrives.
const SWORD_KW_155 = [['fire', 'c_sword_fire'], ['water', 'c_sword_water'], ['curse', 'c_sword_curse'], ['evil', 'c_sword_curse'],
  ['lifesteal', 'c_sword_lifesteal'], ['poison', 'c_sword_poison'], ['wind', 'c_sword_wind']];
const OLD_TO_COLOUR_155 = { sword: 'c_sword', firefist: 'c_sword_fire', watersword: 'c_sword_water', evil: 'c_sword_curse' };
heroSym = (base => function (sd) { // eslint-disable-line no-global-assign
  const s = base(sd);
  if (!sd || sd.action !== 'Damage' || sd.heavy) return s;
  const t = sd.tags || [];
  if (t.includes('ranged')) return s;
  if (s === 'sword' || s === 'drain' && !String(sd.face || '').startsWith('drain')) { // a plain melee sword, or melee lifesteal
    const kw = SWORD_KW_155.find(([k]) => t.includes(k));
    return kw ? kw[1] : 'c_sword';
  }
  return OLD_TO_COLOUR_155[s] || s;
})(heroSym);
// Foes: Sword/Hit, Flame, Torrent (melee water) and Hex (melee curse). Drain stays: it is a ranged pick.
Object.assign(FOE_SYM, { Sword: 'c_sword', Hit: 'c_sword', Flame: 'c_sword_fire', Torrent: 'c_sword_water', Hex: 'c_sword_curse' });
if (typeof FACE_CACHE !== 'undefined') FACE_CACHE.clear();
