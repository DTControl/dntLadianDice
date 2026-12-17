// v184 (user, Dec 16): the "LadianDice Collection" art pack. New colour symbols for the attack + keyword pairs that were missing,
// every support side, every Ult, and redrawn bases (sword set, bow, knife, orb, the new hammer and fist).
// Pngs live in art/dice/sym/c_*.png (64 px, from the pack's 64 folders; Skill revisions win over Support/Attacks).
// This only swaps the symbol in the face key. Rules, numbers, area labels, Ult ring and self ring are unchanged.
const C184 = n => (typeof ART_DATA !== 'undefined' && ART_DATA[`art/dice/sym/${n}.png`]) ? n : null;
// Edgar raises two from L2 on: his Ult gets the two-skull art.
for (const lv of [2, 3]) { const L = HEROES.edgar && HEROES.edgar.levels[lv]; if (L && L.sides[0]) L.sides[0].necro2 = true; }
const lbl184 = sd => String(sd.label || '').replace(/\s*\d+$/, '').trim();
function heroSym184(sd) {
  const t = sd.tags || [], f = String(sd.face || ''), L = lbl184(sd), area = !!sd.area || t.includes('all') || t.includes('area');
  const bleed = t.includes('slice') || f.startsWith('slice');
  switch (sd.action) {
    case 'Recruit': return sd.label === 'Necromancy' ? (sd.necro2 ? 'c_u_necromancy_2' : 'c_u_necromancy') : L === "Lolar's Call" ? 'c_u_lolars_call' : 'c_u_recruit_sge';
    case 'Rage': return sd.times > 1 ? 'c_u_inferno' : 'c_u_rage';
    case 'Confuse': return t.includes('all') ? 'c_u_mass_confusion' : sd.area ? 'c_u_confuse_2x1' : 'c_u_confuse';
    case 'Retribution': return /∞/.test(sd.label || '') ? 'c_u_retribution_forever' : 'c_u_retribution';
    case 'DivineHeal': return sd.lastRites || L === 'Last Rites' ? 'c_u_last_rites' : 'c_u_divine_heal';
    case 'Empower': return sd.haste || L === 'Shadow Partner' ? 'c_u_shadow_partner' : sd.ult ? 'c_u_assist' : 'c_empower';
    case 'Rewrite': return sd.times > 1 ? 'c_u_rewrite_fate_2' : 'c_u_rewrite_fate';
    case 'Poison': return sd.ult ? (sd.area ? 'c_u_great_vial' : null) : null; // the 1x1 Ult keeps the poison vial (it IS the vial)
    case 'Boost': return 'c_boost';
    case 'Mark': return 'c_mark';
    case 'Doom': return 'c_doom';
    case 'Aegis': return 'c_aegis';
    case 'ThickSkin': return 'c_thickskin';
    case 'Taunt': return t.includes('fire') ? 'c_taunt_fire' : 'c_taunt';
    case 'Guard': return 'c_guard';
    case 'Prayer': return 'c_prayer';
    case 'Dodge': return sd.riposte || f === 'riposte' ? 'c_riposte' : null;
    case 'Stun': return sd.ult ? 'c_u_stun' : 'c_sword_stun';
    case 'Silence': return f === 'silence' || L === 'Trash' ? 'c_u_trash' : 'c_silence';
    case 'Encore': return 'c_u_encore';
    case 'Remedy': return 'c_u_remedy';
    case 'Operate': return 'c_u_operate';
    case 'Suit': return 'c_u_suit';
    case 'Bloodsuck': return 'c_u_bloodsuck';
    case 'Bloodpact': return 'c_u_blood_pact';
    case 'Weaken': return 'c_orb_curse';
    case 'Undertow': return 'c_undertow';
    case 'Damage': case 'Colossus': {
      if (f === 'chomp') return L === 'Death Roll' ? 'c_death_roll' : (t.includes('lifesteal') || sd.lifesteal) ? 'c_chomp_lifesteal' : 'c_chomp';
      if (f === 'tentacle') return L === 'Kraken' ? 'c_u_kraken' : 'c_u_tentacle_slam';
      if (f === 'bite') return 'c_bite';
      if (f === 'shieldbash') return 'c_shieldbash';
      if (f.startsWith('charge')) return 'c_charge';
      if (sd.smite || f === 'smite') return 'c_smite';
      if (f === 'stab' || f.startsWith('stab')) return 'c_u_stab';
      if (f === 'dart') return 'c_u_toxic_dart';
      if (f === 'might') return 'c_u_ladian_might';
      if (f === 'volley') return sd.area ? 'c_row_volley' : 'c_volley';
      if (f === 'burst') return 'c_fist_fire';
      if (f === 'wind' && t.includes('all')) return 'c_u_gale';
      if (L === 'Water Burst') return 'c_water_burst';
      if (L === 'Storm') return 'c_fist_lightning';
      if (bleed) {
        if (t.includes('all')) return 'c_u_blood_thirster';
        if (area) return 'c_bleeding_slash';
        if (t.includes('targeted')) return 'c_knife_slice';
        return 'c_sword_bleed';
      }
      return null;
    }
  }
  return null;
}
function foeSym184(sd) {
  const a = sd.action, u = !!sd.ult, bleed = !!sd.bleed;
  switch (a) {
    case 'Sword': case 'Hit': return bleed ? 'c_sword_bleed' : null;
    case 'Hammer': return bleed ? 'c_hammer_bleed' : null;
    case 'Backstab': return bleed ? (u ? 'c_u_backstab' : 'c_knife_bleed') : null;
    case 'Drain': return bleed ? 'c_u_horseman_drain' : u ? 'c_u_drain' : null;
    case 'Maul': return sd.growth ? 'c_u_maul_growth' : 'c_hammer_lifesteal';
    case 'Trample': return 'c_hammer_wind';
    case 'Engulf': return 'c_fist_lifesteal';
    case 'Reap': return 'c_reap';
    case 'Sweep': return 'c_sweep';
    case 'Squall': return u ? 'c_u_squall' : 'c_fist_wind';
    case 'Whirl': return 'c_u_whirl';
    case 'Stampede': return 'c_u_stampede';
    case 'Cleave': return u ? 'c_u_cleave' : 'c_cleave';
    case 'Slash': return 'c_cleave';
    case 'Crush': return u ? 'c_u_crush' : null;
    case 'Quake': return 'c_u_quake';
    case 'Tide': return 'c_fist_water';
    case 'Wave': return 'c_wave'; // v184b: the water fist (user's README: Wave is a 3x1 area)
    case 'Gale': return 'c_u_gale';
    case 'Blast': return 'c_blast';
    case 'Daze': return 'c_bow_stun';
    case 'Stun': return 'c_sword_stun';
    case 'Silence': return 'c_silence';
    case 'Steal': return 'c_steal';
    case 'Summon': return 'c_summon';
    case 'Rally': return 'c_rally';
    case 'Jinx': return u && !sd.heavy ? 'c_u_jinx' : null;
    case 'Snipe': return 'c_u_snipe';
    case 'Regenerate': return u ? 'c_u_regenerate' : null;
    case 'Poison': return sd.zaza && sd.heavy ? 'c_u_heavy_poison' : u ? 'c_u_poison' : null;
    case 'Bloodsuck': return 'c_u_bloodsuck';
    case 'Dart': return 'c_u_toxic_dart';
    case 'Suit': return 'c_u_suit';
    case 'Doom': return 'c_doom';
    case 'Aegis': return 'c_aegis';
  }
  return null;
}
stdFaceKey = (base => function (sd, style, foe) { // eslint-disable-line no-global-assign
  const key = base.apply(this, arguments);
  if (!key || !sd) return key;
  let s = null;
  try { s = C184(foe ? foeSym184(sd) : heroSym184(sd)); } catch (e) { s = null; }
  if (!s) return key;
  const p = key.split('|'), old = String(p[2] || '');
  p[2] = s + (old.endsWith('+d') ? '+d' : old.endsWith('+g') && s !== 'c_u_maul_growth' ? '+g' : '');
  return p.join('|');
})(stdFaceKey);
if (typeof FACE_CACHE !== 'undefined') FACE_CACHE.clear();
// The user's self ring around colour art: give the art more room inside it (at 66% the Ult art read too small).
paintFace = (base => function (key) { // eslint-disable-line no-global-assign
  const p = key.split('|');
  if (p[6] !== 's' || !String(p[2]).startsWith('c_') || p[2] === 'c_dodge') return base.apply(this, arguments);
  // borrow the dodge sizing (86% of the room), which the user already approved for the self dodge
  const img = SYM_IMG[p[2]]; if (!img) return base.apply(this, arguments);
  const keep = SYM_IMG.c_dodge; SYM_IMG.c_dodge = img; p[2] = 'c_dodge';
  try { return base.call(this, p.join('|')); } finally { SYM_IMG.c_dodge = keep; }
})(paintFace);
if (typeof FACE_CACHE !== 'undefined') FACE_CACHE.clear();
