// LadianDice — the Auto player. Tap Auto in a fight and it plays your turns for you, one visible step at a time.
// It plays like a careful player:
//   1. Keep good dice, reroll blanks and dice that can't reach. In boss fights it also rerolls weak 1s while it has spare rerolls.
//   2. Read every monster's intent and work out who dies this turn if nothing changes.
//   3. Kill what it can, picking the best threat-per-HP target and the smallest dice that still finish it (no overkill).
//      A monster whose hit would kill a hero counts as a big threat. So does a Rally or a Steal.
//   4. Save anyone still about to die: Untargetable, Dodge, shields, heals, and a potion only as a last resort.
//   5. Use the rest: summons and ultimates, Empower/Boost on the biggest attack, Confuse/Taunt on the biggest hitter,
//      Poison on whoever will live longest, chip damage on the highest-threat target, then shields and heals.
// Boss and mid-boss fights: it clears the crew first, because a big boss is a bad threat-per-HP target.
// It finishes the boss when the dice on hand can do it, uses Roll Picker on a bad die, and spends potions sooner.
const Bot = (() => {
  const isBossFight = () => state.fightKind === 'boss' || state.fightKind === 'mid';
  const ehp = m => m.hp + (m.shield || 0);
  const bag = () => Object.keys(state.bag || {}).filter(k => state.bag[k] > 0);
  const danger = h => incoming(h).hp;
  const dying = h => !h.dead && danger(h) >= h.hp;
  const reach = h => h.roll && h.roll.action !== 'Blank' && !outOfReach(h);

  // What a monster is worth killing for, per point of HP.
  function threat(m) {
    if (!m.intent || m.hp <= 0) return 0;
    let t = hitsOf(m).reduce((a, x) => a + x.dmg + (x.dmg >= x.hero.hp - (x.pierce ? 0 : x.hero.shield || 0) ? 6 : 0), 0);
    const r = m.intent.roll;
    if (r.action === 'Rally') t += r.value * Math.max(1, livingMonsters().filter(x => x !== m && isFoeAttack(x.intent && x.intent.roll)).length) + 1;
    if (r.action === 'Steal') t += 2;
    if (r.action === 'Shield') t += 1;
    // a rough average of what it does on later turns
    if (m.sides) t += m.sides.reduce((a, sd) => a + (FOE_ACTIONS[sd.action].attack ? sd.value : sd.action === 'Rally' ? 2 : 0), 0) / m.sides.length;
    else t += (DICE[m.die] ? (DICE[m.die].sides + 1) / 2 : 3) + ((m.mods[0] && m.mods[0].value) || 0);
    if (m.type === 'Boss' || m.type === 'Mid boss') t += 2;
    return t;
  }
  const value = m => threat(m) / Math.max(1, ehp(m));
  const dmgOf = h => h.roll.value * (h.rage ? 3 : 1);
  const lane = (h, m) => colAttack(h) ? columnOf(m) : [m];

  // The best attack right now: a kill (smallest dice that finish it) or the best chip.
  function planAttack() {
    const atk = livingHeroes().filter(h => usable(h) && ['Damage', 'Colossus', 'Stun'].includes(h.roll.action));
    if (!atk.length) return null;
    // v165 (user): Curse first. Its Weaken makes every hit after it on that foe land harder, so put it where the most other attacks can follow
    const cursers = atk.filter(h => sideTags(h.roll).includes('curse')), rest = atk.filter(h => !cursers.includes(h));
    if (cursers.length && rest.length) {
      let pick = null;
      for (const c of cursers) for (const m of livingMonsters()) {
        if (!canReach(c, m) || ehp(m) <= dmgOf(c)) continue; // a foe the curse kills by itself is no setup
        const s = rest.filter(h => canReach(h, m)).length * (1 + value(m));
        if (s > 0 && (!pick || s > pick.s)) pick = { h: c, m, s };
      }
      if (pick) return pick;
    }
    const targets = livingMonsters().slice().sort((a, b) => value(b) - value(a));
    for (const m of targets) {
      const can = atk.filter(h => canReach(h, m)).sort((a, b) => dmgOf(a) - dmgOf(b));
      if (!can.length) continue;
      const one = can.find(h => dmgOf(h) >= ehp(m));
      if (one) return { h: one, m };
      let sum = 0; const team = [];
      for (const h of can.slice().reverse()) { team.push(h); sum += dmgOf(h); if (sum >= ehp(m)) break; }
      if (sum >= ehp(m) && targets.indexOf(m) <= 1) return { h: team[0], m }; // the biggest die goes first
    }
    // nothing dies this turn: put the damage where it matters most
    let best = null;
    for (const h of atk) for (const m of livingMonsters()) {
      if (!canReach(h, m)) continue;
      const s = lane(h, m).reduce((a, x) => a + threat(x) * Math.min(dmgOf(h), ehp(x)) / Math.max(1, ehp(x)), 0) + (isBossFight() ? 0 : 0.01 * (m.maxHp - m.hp));
      if (!best || s > best.s) best = { h, m, s };
    }
    return best;
  }

  function useItem(k, heroId) { startUsing(k); if (heroId != null && state.using) useItemOn(heroId); return true; }
  function potion(urgent) {
    const heals = bag().filter(k => CONSUMABLES[k].effect.type === 'heal').sort((a, b) => CONSUMABLES[a].effect.value - CONSUMABLES[b].effect.value);
    if (!heals.length) return false;
    const low = isBossFight() ? 0.5 : 0.35;
    const t = livingHeroes().filter(h => dying(h) || (!urgent && h.hp <= h.maxHp * low)).sort((a, b) => (b.pawn ? 0 : 1) - (a.pawn ? 0 : 1) || (b.maxHp - b.hp) - (a.maxHp - a.hp))[0];
    if (!t || t.hp >= t.maxHp) return false;
    const need = t.maxHp - t.hp;
    return useItem(heals.find(k => CONSUMABLES[k].effect.value >= need) || heals[heals.length - 1], t.id);
  }

  // One decision in the assign phase. Returns false when there's nothing left worth doing.
  function assign() {
    const ready = livingHeroes().filter(usable);
    const A = a => ready.filter(h => h.roll.action === a);
    // a boost item that turns an attack into a kill
    const boost = bag().find(k => CONSUMABLES[k].effect.type === 'boost');
    if (boost) {
      const plus = CONSUMABLES[boost].effect.value;
      const h = ready.find(x => x.roll.action === 'Damage' && livingMonsters().some(m => canReach(x, m) && ehp(m) > dmgOf(x) && ehp(m) <= dmgOf(x) + plus && value(m) > 0.3));
      if (h) return useItem(boost, h.id);
    }
    // summons and self-buffs first: they only get better the earlier they land
    for (const a of ['Recruit', 'Rage', 'ThickSkin']) { const h = A(a)[0]; if (h && !(a === 'Recruit' && livingHeroes().length >= PARTY_MAX)) { tapHero(h.id); tapHero(h.id); return true; } }
    const ret = A('Retribution').find(h => state.monsters.some(m => m.intent && m.intent.targetId === h.id));
    if (ret) { tapHero(ret.id); tapHero(ret.id); return true; }
    // SGE specials: Remedy when someone is hurt, Trash on the worst threat (no retuning: just so Auto uses them)
    const rem = A('Remedy')[0];
    if (rem && livingHeroes().some(h => h.hp < h.maxHp)) { tapHero(rem.id); tapHero(rem.id); return true; }
    const tr = A('Silence')[0], worst = livingMonsters().filter(m => m.intent && !m.stunned).sort((a, b) => threat(b) - threat(a))[0];
    if (tr && worst && threat(worst) >= 3) { tapHero(tr.id); hitMonster(worst.id); return true; }
    // Empower / Boost the biggest attack (before it's spent)
    for (const a of ['Empower', 'Boost']) {
      const h = A(a)[0]; if (!h) continue;
      const t = livingHeroes().filter(x => (a === 'Empower' ? empowerable : boostable)(x, h) && !(h.roll.assist && x === h)).sort((x, y) => (y.roll.action === 'Damage') - (x.roll.action === 'Damage') || y.roll.value - x.roll.value)[0];
      if (t) { tapHero(h.id); tapHero(t.id); return true; }
    }
    // kills
    const plan = planAttack();
    if (plan && dmgOf(plan.h) >= ehp(plan.m)) { tapHero(plan.h.id); hitMonster(plan.m.id); return true; }
    // save whoever is still about to die
    const d = livingHeroes().filter(dying).sort((a, b) => (a.pawn ? 1 : 0) - (b.pawn ? 1 : 0) || b.maxHp - a.maxHp)[0];
    if (d) {
      const u = A('Untargetable').find(x => x === d); if (u) { tapHero(u.id); tapHero(d.id); return true; }
      if (A('Dodge').includes(d)) { tapHero(d.id); tapHero(d.id); return true; }
      const c = A('Confuse')[0], hitter = state.monsters.filter(m => hitsOf(m).some(x => x.hero === d)).sort((a, b) => threat(b) - threat(a))[0];
      if (c && hitter) { tapHero(c.id); hitMonster(hitter.id); return true; }
      const tn = A('Taunt').find(h => h !== d && h.hp > (hitter ? hitter.intent.roll.value : 0));
      if (tn && hitter && canReach(tn, hitter)) { tapHero(tn.id); hitMonster(hitter.id); return true; }
      const ag = A('Aegis')[0]; if (ag) { tapHero(ag.id); tapHero(d.id); return true; }
      const sh = A('Shield').sort((a, b) => b.roll.value - a.roll.value)[0]; if (sh) { tapHero(sh.id); tapHero(d.id); return true; }
      const hl = [...A('DivineHeal'), ...A('Heal')].sort((a, b) => b.roll.value - a.roll.value)[0]; if (hl) { tapHero(hl.id); tapHero(d.id); return true; }
      if (potion(true)) return true;
    }
    // Confuse the biggest hitter; Poison whoever will live longest
    const cf = A('Confuse')[0];
    if (cf) { const t = livingMonsters().filter(m => hitsOf(m).length).sort((a, b) => threat(b) - threat(a))[0]; if (t) { tapHero(cf.id); hitMonster(t.id); return true; } }
    const po = A('Poison')[0];
    if (po) { const t = livingMonsters().sort((a, b) => ehp(b) - ehp(a))[0]; tapHero(po.id); hitMonster(t.id); return true; }
    // v141 sides (no retuning, just so Auto uses them): Mark/Doom the toughest foe, Undertow a backliner,
    // Guard and Prayer on themselves, Antidote on whoever burns or is poisoned
    const tough = () => livingMonsters().filter(m => !foeHiding(m)).sort((a, b) => ehp(b) - ehp(a))[0];
    for (const h of A('Mark')) { const t = tough(); if (t) { tapHero(h.id); hitMonster(t.id); return true; } }
    for (const h of A('Doom')) { const t = livingMonsters().filter(m => !foeHiding(m) && !(m.doom > 0)).sort((a, b) => ehp(b) - ehp(a))[0]; if (t) { tapHero(h.id); hitMonster(t.id); return true; } }
    for (const h of A('Undertow')) { const t = livingMonsters().filter(m => !foeHiding(m)).sort((a, b) => (b.row === 'back') - (a.row === 'back') || threat(b) - threat(a))[0]; if (t) { tapHero(h.id); hitMonster(t.id); return true; } }
    for (const h of [...A('Guard'), ...A('Prayer'), ...A('Suit'), ...A('Bloodsuck')]) { tapHero(h.id); tapHero(h.id); return true; } // v144: the recruits' instants
    for (const h of A('Antidote')) { const t = livingHeroes().find(x => x.burn > 0 || x.tox > 0 || x.weaken > 0) || h; tapHero(h.id); tapHero(t.id); return true; }
    // chip damage
    if (plan) { tapHero(plan.h.id); hitMonster(plan.m.id); return true; }
    // shields on whoever takes the most, heals on whoever is most hurt
    const hurt = () => livingHeroes().filter(h => h.hp < h.maxHp).sort((a, b) => (b.maxHp - b.hp) - (a.maxHp - a.hp))[0];
    const hitHard = () => livingHeroes().filter(h => danger(h) > 0).sort((a, b) => danger(b) - danger(a))[0];
    for (const h of A('Shield')) { const t = hitHard() || hurt() || h; tapHero(h.id); tapHero(t.id); return true; }
    for (const h of A('Aegis')) { const t = hitHard() || h; tapHero(h.id); tapHero(t.id); return true; }
    for (const h of [...A('DivineHeal'), ...A('Heal')]) { const t = hurt(); if (t) { tapHero(h.id); tapHero(t.id); return true; } }
    for (const h of A('Untargetable')) { const t = hitHard(); if (t === h) { tapHero(h.id); tapHero(t.id); return true; } }
    for (const h of A('Dodge')) if (danger(h) > 0) { tapHero(h.id); tapHero(h.id); return true; }
    for (const h of A('Taunt')) { const t = livingMonsters().filter(m => canReach(h, m)).sort((a, b) => threat(b) - threat(a))[0]; if (t && h.hp > 4) { tapHero(h.id); hitMonster(t.id); return true; } }
    for (const h of A('Rewrite')) { // turn someone's dud into their best attack
      const t = livingHeroes().find(x => rewritable(x, h) && !reach(x));
      const i = t ? t.sides.reduce((b, sd, j) => sd.action === 'Damage' && (b < 0 || sd.value > t.sides[b].value) ? j : b, -1) : -1;
      if (i >= 0) { tapHero(h.id); tapHero(t.id); pickSide(i + 1); return true; }
    }
    if (potion(false)) return true;
    return false;
  }

  // While dice are in the tray: lock what's good, reroll the rest.
  function rolling() {
    const can = h => h.roll && !h.stunned && (!h.pawn || RULES.pawnsCanReroll); // a stunned or silenced die can't be rerolled
    const weak = h => isBossFight() && state.rerolls > 1 && h.roll.action === 'Damage' && h.roll.value <= 1 && h.sides.some(sd => sd.action === 'Damage' && sd.value > 1);
    const pickIt = bag().includes('rollpicker') && isBossFight();
    if (pickIt) { // Roll Picker: fix the worst die in a boss fight
      const h = livingHeroes().find(x => can(x) && !reach(x) && x.sides.some(sd => sd.action === 'Damage'));
      if (h) {
        const i = h.sides.reduce((b, sd, j) => sd.action === 'Damage' && (b < 0 || sd.value > h.sides[b].value) ? j : b, -1);
        startUsing('rollpicker'); useItemOn(h.id); pickSide(i + 1); return true;
      }
    }
    let changed = false;
    for (const h of livingHeroes()) {
      if (!can(h)) continue;
      const keep = reach(h) && !weak(h);
      if (keep !== !!h.locked) { toggleLock(h.id); changed = true; }
    }
    const bad = livingHeroes().filter(h => can(h) && !h.locked);
    if (bad.length && state.rerolls > 0) { reroll(); return true; }
    if (bad.length && bag().includes('tacticalplan')) { startUsing('tacticalplan'); return true; }
    doneRolling(); return true;
  }

  // One step of a fight. Returns true if it did something.
  function step() {
    if (state.screen !== 'battle' || state.anim || state.rolling || state.picking || state.notice) return false;
    if (state.using) { cancelUsing(); return true; }
    if (state.phase === 'formation') { if (formationProblem()) fixFormationAfterDeaths(); startFight(); return true; }
    if (state.phase === 'intent') { rollParty(); return true; }
    if (state.phase === 'rolling') return rolling();
    if (state.phase === 'assign') {
      state.selected = null; state.moving = null; state.warn = null;
      const sig = () => JSON.stringify([state.heroes.map(h => [h.used, h.hp, h.shield, h.roll && h.roll.value]), state.monsters.map(m => m.hp), state.bag, state.zones]);
      const before = sig();
      if (assign()) {
        if (state.anim || state.picking || sig() !== before) return true;
        const stuck = livingHeroes().find(usable); // that move didn't take: give up on this die
        if (stuck) { stuck.used = true; state.selected = null; return true; }
      }
      endTurn(); return true;
    }
    return false;
  }

  // ---- Auto mode: plays a step, waits for the animations, plays the next ----
  let timer = 0;
  function tick() {
    clearTimeout(timer);
    if (!state.auto || state.screen !== 'battle' || INSTANT) return;
    if (['won', 'lost', 'victory'].includes(state.phase)) return; // you take the reward yourself
    timer = setTimeout(() => {
      if (!state.auto) return;
      const busy = state.anim || state.rolling || state.phase === 'enemy' || state.picking || state.ui;
      if (busy || !step()) tick(); // try again shortly
      else if (state.auto) tick(); // v134: a step that didn't re-render (a self-buff like Rage) must not stall Auto
    }, state.phase === 'assign' ? 650 : 450);
  }
  function toggle() { state.auto = !state.auto; Sfx.select(); render(); tick(); }
  return { step, tick, toggle, planAttack, threat };
})();
