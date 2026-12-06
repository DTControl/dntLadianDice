// LadianDice — v109 (user, 2026-12-04): the LadTown afternoon, the bounty hunt, Luke Simitar and the Arena.
//
// LadTown afternoon (the 'crossroads' pool event after Euler's first scene): its own screen under the street panorama,
// no board behind it, three big choices: hunt bounties (a harder fight, 3+ criminals, about 10 gold), explore LadTown
// (N. Jacha or the Snoopo Brothers), or rest. Whatever you pick, you end up back at Euler's (scene 'afterTown').
// Euler then sends you to Luke Simitar. He talks like a cowboy and offers three trails:
//   pay him 100 gold / do him a favor (the Arena: one of your heroes 1v1 against a special enemy) / fight him and 4 criminals.
// All three end with him pointing you to the Typhon (where TOPS, the comet girl, is). Lines are Claude's placeholders
// except the user's "Reminder: in a run dead characters stay dead".

// ---------- the standard retro choice (user, v115) ----------
// One of your heroes turns to the player and asks; the answers sit in a 90s RPG command box with a ▶ cursor.
// Use it for every "what do we do?" moment: retroAsk({ who, line, opts: [{ label, action, id }], bg, place }).
function retroAsk({ who, line, opts, bg, place }) {
  const face = who && (who.portrait || (HEROES[who.hero] || {}).portrait);
  const name = who ? (who.nick || who.name) : '';
  const list = opts.map((o, i) => `<button class="ra-opt" style="--i:${i}" data-action="${o.action}" data-id="${o.id}"><i class="ra-cur">▶</i>${o.label}</button>`).join('');
  return `<div class="town-ov ra-ov"><div class="ra-bg" style="background-image:url(${art(bg || 'art/jacha/alley.jpg')})"></div>
    ${place ? `<div class="ra-place">${place}</div>` : ''}
    <div class="ra">
      <div class="ra-talk">
        ${face ? `<div class="ra-face"><img src="${art(Array.isArray(face) ? face[0] : face)}" alt=""></div>` : ''}
        <div class="ra-box"><b class="ra-name">${name}</b><p class="ra-line">${line}</p></div>
      </div>
      <div class="ra-menu">${list}</div>
    </div>
  </div>`;
}
// The hero you started the run with does the talking (else whoever is first in line).
function leadHero() { return livingHeroes().find(h => h.hero === state.picked) || livingHeroes().find(h => !h.pawn) || livingHeroes()[0]; }

// ---------- the LadTown afternoon ----------
function townHtml() {
  return retroAsk({ who: leadHero(), line: 'What should we do?', place: 'LadTown · Afternoon', opts: [
    { label: 'Hunt bounties', action: 'eventChoice', id: 0 },
    { label: 'Explore LadTown', action: 'eventChoice', id: 1 },
    { label: 'Rest', action: 'eventChoice', id: 2 },
  ] });
}
// The town screen starts right under the street panorama, so the street stays in view.
function townFit() {
  const ov = document.querySelector('.town-ov'); if (!ov) return;
  const p = document.querySelector('#app .pano'); if (!p) { ov.style.top = '0'; return; }
  const r = p.getBoundingClientRect(); // same column as the panorama: on PC it mirrors the phone layout
  Object.assign(ov.style, { top: Math.max(0, r.bottom) + 'px', left: r.left + 'px', width: r.width + 'px', right: 'auto' });
}

// ---------- the bounty hunt ----------
function bountyCrew() {
  const crooks = MONSTERS.filter(m => /^Criminal|^Thief$/.test(m.name));
  const n = BOUNTY.min + Math.floor(Math.random() * (BOUNTY.max - BOUNTY.min + 1));
  state.bountyGold = BOUNTY.gold[n] || 10; // user v115: 10 gold for 3 criminals, 20 for 4
  const out = [MONSTERS.find(m => m.name === 'Criminal (Knight)')]; // someone always holds the front
  while (out.length < n) out.push(pick(crooks));
  return out.filter(Boolean);
}
function lukeCrew() {
  const crooks = MONSTERS.filter(m => /^Criminal/.test(m.name));
  return [MONSTERS.find(m => m.name === 'Luke Simitar'), ...Array.from({ length: state.lukeGoons || 4 }, () => pick(crooks))];
}

// ---------- Luke Simitar ----------
const LUKE_TALK = {
  who: 'Luke Simitar', gold: 15,
  intro: [
    'Well, well. Euler\'s new hired guns, moseyin\' into the Red Lights like y\'all own the place.',
    'TOPS, huh? The gal that fell outta that comet. Sure, I know where she\'s at.',
    'But nothin\' in this part o\' town comes free, partner. Way I see it, you got three trails to ride.',
  ],
  pay: ['Hundred gold, right on the barrel. Pleasure doin\' business.', 'Your comet gal\'s been seen sniffin\' round the Typhon. Go on, git.'],
  favor: ['Heh. A fella at the Arena owes me a purse, and I aim to collect.', 'Send one o\' yours in. Just one. Win, and the purse is mine.', 'Reminder: in a run, dead characters stay dead.'],
  duel: ['Ha! Now I like your grit.', 'Boys! We got ourselves a hoedown!'],
  beaten: ['Alright, alright! Holster it, I yield.', 'TOPS is holed up near the Typhon. You earned that, partner.'],
  arenaWin: ['Now THAT\'S a show! The purse is mine, like we shook on.', 'Your comet gal\'s near the Typhon. Ride safe, y\'hear?'],
};
function openLuke(stage = 'intro') {
  if (!storyOn()) state.detour = true; // nothing here moves the route (on the story route it is the step itself)
  state.lukeTalk = { stage, lines: LUKE_TALK[stage], i: -1 };
  lkBuild();
  if (INSTANT || reduced()) return lkNext();
  Sfx.rumble && Sfx.rumble();
  state.lukeTalk.t = setTimeout(lkNext, stage === 'intro' ? 2400 : 1000);
}
function lkBuild() {
  const el = $('luke'), s = state.lukeTalk, intro = s.stage === 'intro';
  const motes = Array.from({ length: 14 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i * 0.7) % 6}s;--s:${0.5 + (i % 4) * 0.25}"></i>`).join('');
  const can = state.gold >= ARENA.fee;
  el.innerHTML = `<div class="sn-col lk-col" data-action="lkTap">
    <div class="sn-art lk-art"><img src="${art('art/luke/full.jpg')}" alt="Luke Simitar"></div>
    <i class="lk-lamp"></i><div class="lk-motes">${motes}</div><i class="sn-vig"></i>
    <span class="sn-gold hud-chip lk-gold">${icon('coin')}<b>${state.gold}</b></span>
    ${intro ? `<div class="lk-title"><small>The Red Lights District</small><h2><span>Luke Simitar</span></h2><em>gun for hire · sword for less</em></div>` : ''}
    <div class="sn-box"><b class="sn-name" style="--sc:#8a4a1e">${LUKE_TALK.who}</b><p class="sn-say"></p><i class="sn-next">▸</i></div>
    <div class="lk-opts">
      <button class="lk-opt" style="--i:0" data-action="lkPick" data-id="pay" ${can ? '' : 'disabled'}><b>${icon('coin')} Pay him ${ARENA.fee} gold</b><small>${can ? 'Quick and clean.' : `You only have ${state.gold}.`}</small></button>
      <button class="lk-opt" style="--i:1" data-action="lkPick" data-id="favor"><b>Do him a favor</b><small>The Arena: one of your heroes, 1 vs 1. Lose and they die, and your gold is gone.</small></button>
      <button class="lk-opt" style="--i:2" data-action="lkPick" data-id="duel"><b>Fight him</b><small>Luke and 4 criminals.</small></button>
    </div>
    <button class="sn-skip" data-action="lkSkip">Skip ▸▸</button>
  </div>`;
  el.className = 'luke snoopo is-open' + (intro ? ' is-intro' : '');
  document.body.classList.add('snoopo-on');
}
function lkNext() {
  const s = state.lukeTalk; if (!s) return;
  clearTimeout(s.t);
  if (s.choosing) return;
  s.i++;
  if (s.i >= s.lines.length) return lkDone();
  const el = $('luke');
  el.classList.add('is-talking');
  el.querySelector('.sn-box').classList.add('is-on');
  s.typing = true;
  jcTypeIn('#luke .sn-say', s.lines[s.i], 30, () => { s.typing = false; });
}
function lkTap() {
  const s = state.lukeTalk; if (!s || s.i < 0 || s.choosing || s.leaving) return;
  if (s.typing) { const p = document.querySelector('#luke .sn-say'); clearTimeout(p._t); p.textContent = s.lines[s.i]; s.typing = false; return; }
  Sfx.select && Sfx.select();
  lkNext();
}
function lkSkip() {
  const s = state.lukeTalk; if (!s || s.leaving || s.choosing) return;
  const p = document.querySelector('#luke .sn-say'); if (p) { clearTimeout(p._t); p.textContent = s.lines[s.lines.length - 1]; }
  $('luke').querySelector('.sn-box').classList.add('is-on');
  s.typing = false; s.i = s.lines.length; lkDone();
}
// The end of a stretch of talk: his three trails, or what you picked.
function lkDone() {
  const s = state.lukeTalk, el = $('luke');
  if (s.stage === 'intro') { s.choosing = true; el.classList.add('is-choosing'); return; }
  if (s.stage === 'favor') return openArena();
  if (s.stage === 'duel') { lkClose(); return startBattle('luke'); }
  lkLeave();
}
function lkPick(id) {
  const s = state.lukeTalk; if (!s || !s.choosing) return;
  if (id === 'pay' && state.gold < ARENA.fee) return;
  Sfx.select && Sfx.select();
  if (id === 'pay') { addGold(-ARENA.fee, 'paid Luke Simitar'); const b = document.querySelector('#luke .lk-gold b'); if (b) b.textContent = state.gold; }
  Object.assign(s, { stage: id, lines: LUKE_TALK[id], i: -1, choosing: false });
  $('luke').classList.remove('is-choosing', 'is-intro');
  if (INSTANT) lkNext(); else setTimeout(lkNext, 450);
}
function lkClose() {
  const el = $('luke'); if (state.lukeTalk) clearTimeout(state.lukeTalk.t);
  state.lukeTalk = null;
  el.className = 'luke'; el.innerHTML = '';
  if (!state.snoopo) document.body.classList.remove('snoopo-on');
}
// He points you at the Typhon; back to the road.
function lkLeave() {
  const s = state.lukeTalk; if (!s || s.leaving) return;
  s.leaving = true; state.typhon = true;
  log('Luke Simitar points you to the Typhon. TOPS should be there.');
  const go = () => { lkClose(); s.stage === 'beaten' || s.stage === 'arenaWin' ? offerReward() : finishNode(); }; // every won fight: pick 1 of 3 (v129)
  if (INSTANT) return go();
  $('luke').classList.add('is-leaving');
  setTimeout(go, 500);
}
function lukeBeaten() {
  state.luke = { ...(state.luke || {}), beaten: true };
  log('Luke Simitar is beaten. He might turn up in a shop later, looking for work.');
  state.screen = 'map'; state.phase = 'map'; render();
  openLuke('beaten');
}

// ---------- the Arena ----------
const ARENA_BG = 'art/places/arena.jpg'; // the user's LadTown Arena painting (v110)
const ARENA_FOES = ['Vod Blod', 'Kaho Byuabu', 'Stentor Dog', 'Regicide'];
// opts (Act 1 route v2, user Dec 6): { foes: [names], n: how many champions go in, purse }. No opts = Luke's favor (1v1, random foe, he takes the purse).
function openArena(opts = null) {
  const luke = !opts;
  const list = luke ? [pick(ARENA_FOES)] : opts.foes;
  const foes = list.map(n => MONSTERS.find(m => m.name === n)).filter(Boolean);
  const n = luke ? 1 : opts.n || foes.length;
  state.arenaPick = { foe: foes[0], foes, n, sel: [], luke, purse: luke ? ARENA.purse : (opts.purse ?? ARENA.encounterPurse) };
  const el = $('luke'), f = state.arenaPick.foe;
  const crowd = r => Array.from({ length: 22 }, (_, i) => `<i style="--d:${((i * 53 + r * 17) % 40) / 100}s;--h:${['#7a3a2a', '#3a4a7a', '#6a5a2a', '#2a5a3a', '#5a2a5a'][(i + r) % 5]}"></i>`).join('');
  const confetti = Array.from({ length: 46 }, (_, i) => `<i style="--x:${(i * 29) % 100}%;--d:${(i % 12) * 0.09}s;--r:${(i * 47) % 360}deg;--c:${['#ffd23a', '#ff5a6a', '#5ad0ff', '#7aff8a', '#ffffff', '#ff9a3a'][i % 6]};--t:${2.2 + (i % 5) * 0.35}s"></i>`).join('');
  const heroes = livingHeroes().filter(h => !h.escort).map((h, i) => {
    const ranged = h.sides.every(sd => sd.action === 'Blank' || !['Damage', 'Colossus'].includes(sd.action) || (sd.tags || []).includes('ranged'));
    return `<button class="ar-hero" style="--i:${i}" data-action="arPick" data-id="${h.id}">${portraitHtml(h)}<b>${h.nick || h.name}</b>${hearts(h.hp, h.maxHp)}
      <span class="ar-dice">${liveSides(h).map(sd => faceHtml(sd, 'mini', '', dieStyleOf(h))).join('')}</span>${ranged ? '<small class="ar-warn">Ranged needs an ally in front: weak alone</small>' : ''}</button>`;
  }).join('');
  el.innerHTML = `<div class="sn-col ar-col">
    <div class="ar-bg"><img src="${art(ARENA_BG)}" alt=""></div>
    <div class="ar-title"><small>LadTown</small><h2>THE ARENA</h2></div>
    <div class="ar-confetti">${confetti}</div>
    <div class="ar-panel">
      <div class="ar-vs"><span>Tonight's challenger${foes.length > 1 ? 's' : ''}</span><div class="ar-foes">${foes.map(f => `<div class="ar-foe">${portraitHtml({ name: f.name, color: '#8a2a20', portrait: MONSTER_ART[f.name.toLowerCase()] || null, kind: 'is-monster' })}<b>${f.name}</b><small>${f.hpMax} HP</small></div>`).join('')}</div></div>
      <p class="ar-ask">${n > 1 ? `Pick ${n} champions. ${n} vs ${foes.length}.` : 'Pick your champion. Just one goes in.'}</p>
      <div class="ar-heroes">${heroes}</div>
      <button class="btn primary ar-go" data-action="arGo" disabled>Into the Arena!</button>
    </div>
  </div>`;
  el.className = 'luke snoopo is-open is-arena';
  document.body.classList.add('snoopo-on');
  state.lukeTalk = null;
  Sfx.reveal && Sfx.reveal(true);
  if (INSTANT) return;
  [300, 700, 1100].forEach(t => setTimeout(() => Sfx.pop && Sfx.pop(4), t));
}
function arPick(id) {
  const a = state.arenaPick; if (!a) return;
  id = String(id);
  if (a.sel.includes(id)) a.sel = a.sel.filter(x => x !== id);
  else { a.sel.push(id); if (a.sel.length > a.n) a.sel.shift(); }
  document.querySelectorAll('#luke .ar-hero').forEach(b => b.classList.toggle('is-picked', a.sel.includes(b.dataset.id)));
  document.querySelector('#luke .ar-go').disabled = a.sel.length !== Math.min(a.n, livingHeroes().filter(h => !h.escort).length);
  Sfx.select && Sfx.select();
}
function arenaGo() {
  const a = state.arenaPick; if (!a || !a.sel.length) return;
  const champs = a.sel.map(id => state.heroes.find(h => String(h.id) === id && !h.dead)).filter(Boolean); if (!champs.length) return;
  state.arena = { champ: champs[0].id, champs: champs.map(h => h.id), order: state.heroes.map(h => h.id), bench: state.heroes.filter(h => !champs.includes(h)), was: champs.map(h => [h.row, h.pos]), foe: a.foe, foes: a.foes, luke: a.luke, purse: a.purse };
  state.arenaPick = null;
  state.heroes = champs; champs.forEach((h, i) => { h.row = 'front'; h.pos = champs.length === 1 ? 1 : i; });
  log(`${champs.map(h => h.name).join(' and ')} step${champs.length > 1 ? '' : 's'} into the Arena against ${a.foes.map(f => f.name).join(' and ')}.`);
  lkClose();
  startBattle('arena');
}
// Everyone back on the bench side of the field, the champion back in their square.
function arenaRestore() {
  const ar = state.arena; if (!ar) return null;
  const ids = ar.champs || [ar.champ];
  const champ = state.heroes.find(h => h.id === ar.champ);
  const all = [...ar.bench, ...state.heroes.filter(h => !ar.bench.includes(h))];
  state.heroes = ar.order.map(id => all.find(h => h.id === id)).filter(Boolean).concat(all.filter(h => !ar.order.includes(h.id)));
  ids.forEach((id, i) => { const h = state.heroes.find(x => x.id === id); if (h && ar.was[i]) [h.row, h.pos] = Array.isArray(ar.was[0]) ? ar.was[i] : ar.was; });
  state.arena = null;
  return champ;
}
function arenaWon() {
  if (state.arena && !state.arena.luke) { // an Arena encounter (route v2): the purse is yours, then the usual pick of 3
    const champ = arenaRestore();
    log(`${champ ? champ.name : 'Your champions'} win${champ ? 's' : ''} the Arena!`);
    return offerReward();
  }
  const champ = arenaRestore();
  log(`${champ ? champ.name : 'Your champion'} wins the Arena! Luke takes his ${ARENA.fee}.`);
  addGold(-ARENA.fee, 'Luke\'s cut');
  state.screen = 'map'; state.phase = 'map'; state.monsters = []; render();
  openLuke('arenaWin');
}
function arenaLost() {
  const champ = arenaRestore(), lost = state.gold;
  state.gold = 0;
  log(`${champ ? champ.name : 'Your champion'} falls in the Arena. All ${lost} gold is gone.`);
  state.phase = 'map'; state.screen = 'map'; render();
  notice('Beaten in the Arena', `${champ ? champ.name : 'Your champion'} fell and stays dead. The crowd and the bookies took all your gold (${lost}). Back to Euler for the next stage.`, 'skull', () => finishNode());
}


// ---------- v110: the Act 1 story route (user, 2026-12-05) ----------
// Fight → Euler picks a teammate → LadTown afternoon → (TV House) Euler's gift → Luke → (TV House) keep calm, an SGE girl
// takes the case → a forced event → (TV House) off to the Typhon → Aelita won't let you see TOPS: her girls fight you →
// Geopolitical and Stratosphere walk in: the mid boss → (TV House) rest or an event → the criminals ambush you (veterans)
// → (TV House) Euler is proud, then Infinite appears: the final boss.
// ---------- Act 1 route v2 (user, 2026-12-06: "abstract the story, snappier, better paced") ----------
// 0 Fight · 1 Euler Hub: Choosing Day · 2 encounter 1 · 3 encounter 2 · 4 Euler Hub -> mid boss · 5 encounter 3
// · 6 Euler Hub: Tops is in the Typhoon (heal / super rare item / super rare pawn) · 7 Secs district fight · 8 final boss · then Euler's act end.
// Every won fight: pick 1 of 3 items, then Team Setup, then Continue.
const STORY_ROUTE = ['Fight', 'Event', 'Event', 'Event', 'Mid boss', 'Event', 'Event', 'Fight', 'Boss'];
const ENCOUNTER = { jacha2: 1 / 7, jacha3: 1 / 5 }; // N. Jacha's odds at encounters 2 and 3 (0 once you've met him)
const storyOn = () => state.act === 1 && !state.testMode && typeof ACT_SCENES !== 'undefined' && !!ACT_SCENES[1];
const PLACES = {
  tvhouse: { name: 'TV House', sub: 'Euler Hub', pic: 'art/places/tvhouse.jpg' },
  typhon:  { name: 'The Typhoon', sub: 'Secs District', pic: 'art/cards/district_bar.jpg' },
  arena:   { name: 'The Arena', sub: 'LadTown', pic: 'art/places/arena.jpg' },
  street:  { name: 'LadTown', sub: 'Out on the streets', pic: 'art/jacha/alley.jpg' },
};
function storyEnter(i) {
  state.screen = 'map'; state.phase = 'map'; state.monsters = []; render();
  switch (i) {
    case 0: return startBattle('fight');
    case 1: return place('tvhouse', () => openScene('afterFight1'));
    case 2: return runEncounter(encounter1());
    case 3: return runEncounter(encounter2());
    case 4: return place('tvhouse', () => openScene('toMid'));
    case 5: return runEncounter(encounter3());
    case 6: return place('tvhouse', () => openScene('toTyphon'));
    case 7: return place('typhon', () => openTyphon('intro'));
    case 8: return openTyphon('handover'); // v131: Aelita hands TOPS over, then Infinite
  }
}
// The pools. enc = what happened so far: the first pick, what it missed, Jacha met, Luke beaten, horse dead.
const encState = () => state.enc || (state.enc = { missed: [], jacha: false, done: [] });
function encounter1() {
  const e = encState(), all = ['criminals', 'ogres', 'snoopo'], got = pick(all);
  e.missed = all.filter(x => x !== got);
  return got;
}
function encounter2() {
  const e = encState();
  if (!e.jacha && Math.random() < ENCOUNTER.jacha2) return 'jacha';
  return pick([...e.missed, 'luke']); // whatever fight was missed, or Luke Simitar's offer
}
function encounter3() {
  const e = encState();
  const horseDied = state.zazaAt != null || e.horseDied;
  if (horseDied && !e.done.includes('zaza')) return 'zaza'; // mandatory once the horse died
  if (!e.jacha && Math.random() < ENCOUNTER.jacha3) return 'jacha';
  const lukeOk = !(state.luke && state.luke.beaten) && !state.heroes.some(h => h.hero === 'lukesimitar');
  return pick(['vampire', 'zaza', ...(lukeOk ? ['lukeGang'] : [])]);
}
function runEncounter(id) {
  const e = encState(); e.done.push(id);
  log(`Encounter: ${ENC_NAMES[id] || id}.`);
  switch (id) {
    case 'criminals': return place('street', () => startBattle('fight'));
    case 'ogres':     return place('arena', () => openArena({ foes: ['Ogre 1', 'Ogre 2'], n: 2 }));
    case 'vampire':   return place('arena', () => openArena({ foes: ['Vampire Man 1'], n: 1 }));
    case 'snoopo':    return openSnoopo();
    case 'jacha':     e.jacha = true; return openJacha();
    case 'luke':      return openLuke();
    case 'lukeGang':  state.lukeGoons = 3; return place('street', () => startBattle('luke'));
    case 'zaza':      e.horseDied = false; state.zazaAt = null; return openZazaScene();
  }
}
const ENC_NAMES = { criminals: 'criminals', ogres: 'the Arena, 2 vs 2', vampire: 'the Arena, 1 vs 1', snoopo: 'the Snoopo Brothers', jacha: 'N. Jacha', luke: 'Luke Simitar', lukeGang: 'Luke Simitar and his goons', zaza: 'Team Zaza' };
// v131 (user): the Typhoon choice is a standard Euler Hub pick: 3 discs on the table where the heroes and items sit.
const TY_KEYS = ['heal', 'item', 'pawn'];
const TY_OFFERS = {
  heal: { name: 'Full rest', desc: 'Everyone heals to 100% HP.', icon: 'heart', rarity: 'Good', tag: 'Heal' },
  item: { name: 'Super rare item', desc: 'Pick 1 of 3 Legendaries.', icon: 'star', rarity: 'Legendary', tag: 'Legendary' },
  pawn: { name: 'Super rare pawn', desc: 'A special pawn joins the team.', icon: 'recruit', rarity: 'Legendary', tag: 'Recruit' },
};
// "Tops is in the Typhoon": heal everyone to full, a super rare item (1 of 3 Legendaries) or a super rare pawn.
function typhoonAskHtml() {
  return retroAsk({ who: { name: 'Euler Lolar', portrait: 'art/cards/euler_smile.jpg' }, line: 'Before the Typhoon: what do you need?', place: 'Euler Hub · TV House', bg: 'art/places/tvhouse.jpg', opts: [
    { label: 'Heal everyone to 100%', action: 'typhoonPick', id: 'heal' },
    { label: 'A super rare item', action: 'typhoonPick', id: 'item' },
    { label: 'A super rare pawn', action: 'typhoonPick', id: 'pawn' },
  ] });
}
function typhoonPick(id) {
  state.typhoonAsk = false;
  if (id === 'heal') { for (const h of livingHeroes()) h.hp = h.maxHp; log('Everyone rests up to full HP.'); Sfx.heal && Sfx.heal(); return finishNode(); }
  if (id === 'item') { state.reward = shuffle([...drawGear(2, i => i.rarity === 'Legendary'), ...drawItems(1, i => i.rarity === 'Legendary')]); state.rewardFrom = 'gift'; state.phase = 'reward'; return render(); }
  // a super rare pawn: the best special pawn you don't have yet
  const have = new Set(state.heroes.map(h => h.hero));
  const pool = Object.keys(HEROES).filter(k => HEROES[k].category === 'Special pawn' && HEROES[k].levels[1] && !have.has(k) && !HEROES[k].escort && k !== 'lukesimitar' && HEROES[k].pool !== 'Undead');
  const k = pick(pool.length ? pool : ['ladianguard']);
  if (!HEROES[k]) return finishNode();
  const h = makeMember(k, 1, 'front');
  state.screen = 'map'; state.phase = 'map';
  welcome(h, 'step'); render();
}
// Where a scene's last button goes.
function sceneThen(then) {
  switch (then) {
    case 'step': return finishNode(); // route v2: the hub's Go out = on to the next step
    case 'geo': return openScene('geo') || startBattle('mid');
    case 'typhoonDo': { const k = state.tyChoice || 'heal'; state.tyChoice = null; state.screen = 'map'; state.phase = 'map'; return typhoonPick(k); }
    case 'typhoonAsk': state.typhoonAsk = true; state.screen = 'map'; state.phase = 'event'; state.event = null; return render();
    case 'actOver': return actOver();
    case 'explore': return openPoolEvent('fight1');
    case 'luke': return openLuke();
    case 'event': return openStoryEvent();
    case 'typhon': return place('typhon', () => openTyphon('intro'));
    case 'typhonFight': return startBattle('typhon');
    case 'mid': return startBattle('mid');
    case 'restOrEvent': return openPoolEvent('afterMid');
    case 'boss': return startBattle('boss');
  }
  const opts = nextOptions();
  if (opts.length === 1) return chooseStop(opts[0]);
  render();
}
// The forced event: one of the act's event cards (not the ones that clash with the story).
function openStoryEvent() {
  const seen = state.seenEvents || (state.seenEvents = []);
  const ok = e => e.act === state.act && !e.pool && !['snoopo', 'euler'].includes(e.id);
  let pool = EVENT_DEFS.filter(e => ok(e) && !seen.includes(e.id));
  if (!pool.length) pool = EVENT_DEFS.filter(ok);
  const ev = pick(pool); seen.push(ev.id);
  state.screen = 'map'; state.event = { id: ev.id, stage: 'card' }; state.phase = 'event';
  render();
}
// On the way back from the afternoon (user v115): 3 melee in front, 3 ranged behind. Fixed kinds, so the fight is
// always the same shape: a Knight, a Corrupted Guard and a Thief up front; two Rangers and a Caster in the back.
const WAYBACK_CREW = ['Criminal (Knight)', 'Corrupted Guard', 'Thief', 'Criminal (Ranger)', 'Criminal (Ranger)', 'Criminal (Caster)'];
function waybackCrew() { return WAYBACK_CREW.map(n => MONSTERS.find(m => m.name === n)).filter(Boolean); }
function ambushCrew() {
  const crooks = MONSTERS.filter(m => /^Criminal/.test(m.name));
  return [MONSTERS.find(m => m.name === 'Criminal (Knight)'), MONSTERS.find(m => m.name === 'Criminal (Knight)'), ...Array.from({ length: AMBUSH.count - 2 }, () => pick(crooks))];
}
// A location card: the place's painting fills the screen, its name slides in, then it fades into what happens there.
function place(key, then) {
  const p = PLACES[key];
  if (!p || INSTANT) return then();
  const el = document.createElement('div');
  el.className = 'place-card';
  el.innerHTML = `<div class="pc-img" style="background-image:url(${art(p.pic)})"></div><i class="pc-shade"></i>
    <div class="pc-name"><small>${p.sub}</small><b>${p.name}</b></div>`;
  document.body.appendChild(el);
  Sfx.whoosh && Sfx.whoosh();
  let gone = false;
  const go = () => {
    if (gone) return; gone = true;
    then();
    el.classList.add('is-out');
    setTimeout(() => el.remove(), 700);
  };
  el.addEventListener('click', go);
  setTimeout(go, reduced() ? 1200 : 2400);
}
