// v171 (user, Dec 15): "Make every die follow the rules. No remnants from the old wording."
//   - one attack type per side (Area | Targeted | Ranged | Melee): heroKw/foeKw/typeLine in game.js
//   - Targeted needs no cover, for enemies too (Katana, Backstab, Drain, Jinx, Snipe, Splash, Cyclone, Dart)
//   - Grey's Stealth is a plain Dodge; the Undead Caster's "evil" orb is a Curse (ranged evil = Curse)
//   - side texts: "Ultimate." only on real Ults, Heavy said out loud, Curse/Poison/Bleeding said on every side that does it
// Loaded last.

// ---------- 1. Data ----------
for (const fa of Object.values(FOE_ACTIONS)) if (fa.any) { delete fa.reach; fa.ranged = false; } // Targeted = no cover rules at all
(function () {
  const each = (k, f) => { const d = HEROES[k]; if (d) for (const lv of [1, 2, 3]) { const L = d.levels && d.levels[lv]; if (L && L.sides) L.sides = L.sides.map(f); } };
  each('grey', sd => sd && sd.face === 'stealth' ? { ...sd, action: 'Dodge', face: undefined, label: 'Dodge' } : sd);
  each('undeadcaster', sd => sd && (sd.tags || []).includes('evil') ? { ...sd, tags: [...sd.tags.filter(t => t !== 'evil'), 'curse'], label: `Curse ${sd.value}` } : sd);
})();

// Only the back side (index 0) is the Ult: Bianca's second Regenerate is a normal side.
foeSides = (base => function () { const out = base.apply(this, arguments); return Array.isArray(out) ? out.map((sd, i) => i > 0 && sd && sd.ult ? { ...sd, ult: false } : sd) : out; })(foeSides); // eslint-disable-line no-global-assign

// ---------- 2. Side texts ----------
// An Area side says Area, never Melee/Ranged (user: "AoE is a type of these things. So again, just AoE").
const areaWords171 = t => t
  .replace(/(?:<b class="gl"[^>]*>)?\b(Melee|melee|Ranged|ranged)\b(?:<\/b>)? (?=(?:(?:<[^>]+>)?(?:wind|fire|water)(?:<\/b>)? )?(?:on a )?\d+x\d|of (?:<[^>]+>)?wind)/g, (m, w) => /^[MR]/.test(w) ? 'Area ' : '')
  .replace(/ ?Needs an ally (?:standing )?in front(?: of [a-z ]+)?\./g, '');
const ULT_RE171 = /^((?:<[^>]+>)*)(?:<b class="gl"[^>]*>)?Ultimate(?:<\/b>)?[.:] /;
// Effects every attack side must say when it has them (the base texts only said some of them).
const V171_EFFECTS = [
  [sd => (sd.tags || []).includes('curse'), /weaken/i, 'Curse: the target gets Weaken equal to the damage.'],
  [sd => (sd.tags || []).includes('toxic') || sd.tox, /poison/i, sd => `Poison ${sd.tox || sd.value} straight onto the target.`],
  [sd => (sd.tags || []).includes('slice') || sd.bleed, /bleed/i, 'Slice: the target starts Bleeding.'],
  [sd => (sd.tags || []).includes('lifesteal'), /lifesteal|heals what|heals itself|heals 1 per/i, 'Lifesteal: heals 1 for every 1 of damage dealt.'],
  [sd => (sd.tags || []).includes('wind'), /shove/i, 'Wind: the target is shoved one square.'],
  [sd => (sd.tags || []).includes('direct'), /shield/i, 'Direct: goes straight through shields.'],
];
const _sideHelp171 = sideHelp;
sideHelp = function (sd) { // eslint-disable-line no-global-assign
  let t = _sideHelp171.apply(this, arguments) || '';
  if (!sd || sd.foe || typeof t !== 'string') return t;
  const plain = t.replace(/<[^>]+>/g, '');
  if (['Damage', 'Colossus', 'Stun'].includes(sd.action)) for (const [has, said, line] of V171_EFFECTS) if (has(sd) && !said.test(plain)) t += ' ' + glossHtml(typeof line === 'function' ? line(sd) : line);
  if (!sd.ult) t = t.replace(ULT_RE171, '$1');
  if (heroSideType(sd) === 'A' && ['Damage', 'Colossus'].includes(sd.action)) t = areaWords171(t);
  return t;
};
const _foeSideHelp171 = foeSideHelp;
foeSideHelp = function (sd) { // eslint-disable-line no-global-assign
  let t = _foeSideHelp171.apply(this, arguments) || '';
  if (!sd || typeof t !== 'string') return t;
  if (!sd.ult) t = t.replace(ULT_RE171, '$1'); // Bianca's Middle is not an Ult
  const plain = t.replace(/<[^>]+>/g, '');
  if (sd.heavy && !/heavy|most HP/i.test(plain)) t += ' ' + glossHtml('Heavy: it must hit the hero with the most HP it can reach.');
  if (sd.selfHeal && !/^Self/.test(plain)) t = 'Self. ' + t;
  if (foeSideType(sd) === 'A') t = areaWords171(t);
  return t;
};
