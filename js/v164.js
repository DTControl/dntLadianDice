// LadianDice v164 (user, Dec 14):
//  1. Seduced heroes on the enemy board look like every other stone: number panel (not the old heart symbols),
//     a pink "seduced" look on the stone + a gem, and the walk-over animation plays once, not on every tap/render.
//  2. Intent arrows are straight lines. Arrows that end on the same stone fan out so they never sit on top of each other.
//  3. The enemy turn goes one enemy at a time: a caption says who acts and what it does to whom, that enemy and its
//     target light up (everyone else dims), only its arrow shows, a short beat, then the action plays.

// ---------- 1. seduced stones ----------
const CHARM164 = { seen: {} };
charmedHtml = function (h) { // eslint-disable-line no-global-assign
  const can = canHitCharmed(h);
  const key = `${state.fight || 0}|${state.turn || 0}`, fresh = CHARM164.seen[h.id] !== key; CHARM164.seen[h.id] = key;
  const tip = `${h.name} is seduced: fights for them this turn, comes back next turn. ${h.roll ? charmIntent(h).replace(/<[^>]+>/g, '') + '.' : ''}${can ? ' Tap to hit them anyway.' : ''}`;
  const t0 = `--t0:${-Math.round(performance.now() % 600000)}ms`;
  return `<button class="monster is-charmed-hero sx163 st-charm ${fresh ? 'is-new' : ''} ${can ? 'is-target is-aura-one' : ''}" style="--nc:#ff8ccc" data-action="hitCharm" data-id="${h.id}" ${can ? '' : 'disabled'} data-unit="${h.id}" title="${escA(tip)}" aria-label="${escA(tip)}">
    <div class="tk-name">${h.nick || h.name}</div>
    <div class="pf-wrap tk">${portraitHtml(h)}${dieBadge(h)}</div>
    ${hearts(h.hp, h.maxHp, { board: true, shield: h.shield || 0 })}
    <i class="sx sx-charm" style="${t0}"><b>♥</b><b>♥</b><b>♥</b></i>
    ${charmChips164(h)}
  </button>`;
};

function charmChips164(h) {
  const gem = '<i class="st-chip gem163 c-charm" data-st="charm" title="Seduced: on their side this turn, back next turn"><b>♥</b></i>';
  const base = slabChips(h, false) || '';
  return base.includes('gems163">') ? base.replace('gems163">', 'gems163">' + gem) : base + `<div class="st-chips gems163">${gem}</div>`;
}

// ---------- 2. straight arrows ----------
const _drawAims164 = drawAims;
drawAims = function () { // eslint-disable-line no-global-assign
  _drawAims164.apply(this, arguments);
  const svg = $('aims'); if (!svg) return;
  const paths = [...svg.querySelectorAll('.aim-lines path')];
  const pts = paths.map(p => {
    const n = (p.getAttribute('d') || '').match(/-?\d+(\.\d+)?/g); if (!n || n.length < 2) return null;
    // every path is M x,y then H/V steps (or straight): rebuild the end point by walking the commands
    let x = +n[0], y = +n[1];
    const cmds = (p.getAttribute('d') || '').match(/[MHVL][^MHVL]*/g) || [];
    for (const c of cmds.slice(1)) { const v = c.slice(1).trim().split(/[ ,]+/).map(Number); if (c[0] === 'H') x = v[0]; else if (c[0] === 'V') y = v[0]; else if (c[0] === 'L') { x = v[0]; y = v[1]; } }
    return { p, x1: +n[0], y1: +n[1], x2: x, y2: y };
  }).filter(Boolean);
  // arrows landing on the same spot fan out across the top of that stone
  const groups = {};
  for (const a of pts) (groups[`${Math.round(a.x2 / 12)}|${Math.round(a.y2 / 12)}`] = groups[`${Math.round(a.x2 / 12)}|${Math.round(a.y2 / 12)}`] || []).push(a);
  for (const g of Object.values(groups)) {
    g.sort((a, b) => a.x1 - b.x1); // left attacker lands left: lines never cross on the way in
    g.forEach((a, i) => { a.x2 += (i - (g.length - 1) / 2) * 14; });
  }
  for (const a of pts) {
    const dx = a.x2 - a.x1, dy = a.y2 - a.y1, L = Math.hypot(dx, dy) || 1;
    const sx = a.x1 + dx / L * 4, sy = a.y1 + dy / L * 4;
    a.p.setAttribute('d', `M${sx.toFixed(1)},${sy.toFixed(1)} L${a.x2.toFixed(1)},${a.y2.toFixed(1)}`);
  }
};

// ---------- 3. one enemy at a time ----------
const STEP164 = { el: null, style: null, n: 0, total: 0 };
function stepStyle164(css) {
  if (!STEP164.style || !STEP164.style.isConnected) { STEP164.style = document.createElement('style'); STEP164.style.id = 'step164'; document.head.appendChild(STEP164.style); }
  STEP164.style.textContent = css;
}
async function foeStep(m) {
  if (INSTANT || reduced() || !m || !m.intent || m.hp <= 0) return;
  if (!STEP164.n) STEP164.total = livingMonsters().filter(x => x.intent).length;
  STEP164.n++;
  const wait = ms => new Promise(r => setTimeout(r, ms / Math.sqrt(Tray.speed || 1)));
  if (STEP164.n > 1) await wait(250); // a breath between enemies
  const t = m.intent.targetId && hero(m.intent.targetId);
  let what = '';
  try { what = m.stunned ? 'is stunned: loses its turn' : m.confused ? 'is confused' : foeIntentText(m, t); } catch (e) { what = ''; }
  // the actor and its target light up, everyone else steps back
  const tgt = t && !t.dead ? `, [data-unit="${t.id}"]` : '';
  stepStyle164(`body.foe-step #monsters .monster:not([data-id="${m.id}"]), body.foe-step #party [data-unit]${t ? `:not([data-unit="${t.id}"])` : ''} { filter: brightness(.55) saturate(.6); transition: filter .25s; }
    body.foe-step #monsters .monster[data-id="${m.id}"]${tgt} { filter: none; z-index: 4; }
    body.foe-step #monsters .monster[data-id="${m.id}"] { outline: 3px solid #ffd34a; outline-offset: 2px; box-shadow: 0 0 18px #ffb21a88 !important; }
    ${t ? `body.foe-step [data-unit="${t.id}"] { outline: 3px dashed #ff5a4a; outline-offset: 2px; }` : ''}`);
  document.body.classList.add('foe-step');
  // only this enemy's arrow
  try { if (typeof setAimFocus === 'function') setAimFocus('tap', m.id); } catch (e) {}
  // the caption
  let el = STEP164.el;
  if (!el || !el.isConnected) { el = STEP164.el = document.createElement('div'); el.className = 'step164'; document.body.appendChild(el); }
  el.innerHTML = `<small>Enemy ${STEP164.n}/${Math.max(STEP164.n, STEP164.total)}</small><b>${escA(`${m.label ? m.label + ' ' : ''}${m.name}`)}</b><span>${what}</span>`;
  el.classList.remove('is-in'); void el.offsetWidth; el.classList.add('is-in');
  Sfx.select && Sfx.select();
  await wait(900);
}
function foeStepDone() {
  STEP164.n = 0; STEP164.total = 0;
  document.body.classList.remove('foe-step');
  stepStyle164('');
  if (STEP164.el) { const el = STEP164.el; el.classList.remove('is-in'); el.classList.add('is-out'); setTimeout(() => { el.remove(); }, 300); STEP164.el = null; }
  try { if (typeof setAimFocus === 'function') setAimFocus('tap', null); } catch (e) {}
}
const _render164 = render;
render = function () { // eslint-disable-line no-global-assign
  const r = _render164.apply(this, arguments);
  if (STEP164.n && (state.screen !== 'battle' || state.phase !== 'enemy')) foeStepDone(); // the turn ended some other way (a win, a loss)
  return r;
};
