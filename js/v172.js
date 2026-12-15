// v172 (user, Dec 15): one passive per character, 3 gear slots, round item sockets carved into the stone.
// - "There is only one passive per character. We can have one passive with 2 effects, but not 2 passives."
//   LEVEL_PASSIVES still holds each level's effect (the game logic checks them by id), but everything the
//   player sees shows ONE passive: the first one's name, with the higher-level effect added to its text.
// - Gear on the board: 3 round cavities in the stone's bottom-right corner, mirroring the passive gem on the
//   left. Each item is a round token lying in its cavity. Tap (or hover on PC) a token to read it.

// ---------- 1. one passive per character ----------
function mergePassives(list) {
  if (!list || list.length < 2) return list || [];
  const [first, ...rest] = list;
  const text = [first.text, ...rest.map(p => `From L${p.lv}: ${p.text}`)].filter(Boolean).join(' ');
  return [{ ...first, text, ids: list.map(p => p.id), lv: first.lv || 1 }];
}
const _unitPassives172 = unitPassives;
unitPassives = function (u) { // eslint-disable-line no-global-assign
  return mergePassives(_unitPassives172.apply(this, arguments));
};
// The single gem stands for every effect, so it lights up / flares for any of them.
const _passiveLit172 = passiveLit;
passiveLit = function (u, id) { // eslint-disable-line no-global-assign
  const p = u && _unitPassives172(u).length > 1 ? unitPassives(u)[0] : null;
  if (p && p.ids && p.ids.includes(id)) return p.ids.some(i => _passiveLit172.call(this, u, i));
  return _passiveLit172.apply(this, arguments);
};
const _passivePing172 = passivePing;
passivePing = function (id, pid) { // eslint-disable-line no-global-assign
  const u = typeof unitById167 === 'function' ? unitById167(id) : null, p = u && unitPassives(u)[0];
  if (u && p && p.ids && pid && p.ids.includes(pid) && pid !== p.id) {
    u._procT = u._procT || {}; u._procT[pid] = state.turn; // keep the real effect's proc for logic that reads it
    return _passivePing172.call(this, id, p.id);
  }
  return _passivePing172.apply(this, arguments);
};
// The character card lists the passive once, with its later-level effect inside.
function cardPassives172(h, def) {
  return h.hero && !h.pawn ? mergePassives(passivesOf(h.hero, h.level)) : def.passive ? [def.passive] : [];
}

// ---------- 2. round item sockets on the stones ----------
const canHoldGear = h => !!h && Array.isArray(h.items) && !h.foe && !h.undead && !h.summoned;
function itemPopHtml(key) {
  const it = ITEMS[key]; if (!it) return '';
  const c = (RARITY[it.rarity] || {}).color || '#bbb';
  return `<div class="gem-pop item-pop" style="--gc:${c}"><span class="isock is-big"><span class="itok" style="--rar:${c}">${icon(it.icon)}</span></span><div><b class="gl-t">${it.rarity} · ${escA(it.name)}</b><span>${typeof glossHtml === 'function' ? glossHtml(it.desc) : it.desc}</span></div></div>`;
}
function itemSocketsHtml(h) {
  if (!canHoldGear(h)) return '';
  const socks = Array.from({ length: ITEM_SLOTS }, (_, i) => {
    const k = h.items[i], it = k && ITEMS[k];
    if (!it) return `<span class="isock is-empty" aria-hidden="true"><i class="ibowl"></i></span>`;
    const c = (RARITY[it.rarity] || {}).color || '#bbb';
    return `<span class="isock" tabindex="0" role="button" data-item="${escA(k)}" aria-label="${escA(it.name + ': ' + it.desc)}"><i class="ibowl"></i><span class="itok" style="--rar:${c}">${icon(it.icon)}</span></span>`;
  }).join('');
  return `<span class="isocks">${socks}</span>`;
}
const _heroHtml172 = heroHtml;
heroHtml = function (h) { // eslint-disable-line no-global-assign
  let out = _heroHtml172.apply(this, arguments);
  if (!h || h.dead) return out;
  const s = itemSocketsHtml(h); if (!s) return out;
  // v172b (user picked mockup C): the sockets sit under the die, inside the portrait frame's box, so they
  // follow the die at every stone size; the HP row drops below them.
  const tpl = document.createElement('template'); tpl.innerHTML = out;
  const pf = tpl.content.querySelector('.h-body .pf-wrap'); if (!pf) return out;
  pf.insertAdjacentHTML('beforeend', s);
  const body = tpl.content.querySelector('.h-body'); if (body) body.classList.add('has-isocks');
  // the passive gem moves up onto the same row, under the portrait: gem left, sockets right, and the HP row gets the full width
  const gems = tpl.content.querySelector('.h-body .pgems'); if (gems) { gems.classList.add('by-socks'); pf.appendChild(gems); }
  return tpl.innerHTML;
};
// Tap = the item's pop-up (like the gem). Mouse hover opens it too.
document.addEventListener('click', e => {
  const g = e.target instanceof Element && e.target.closest('.isock[data-item]'); if (!g || g.closest('.gl-pop')) return;
  e.stopPropagation(); e.preventDefault();
  sidePop(g, itemPopHtml(g.dataset.item));
}, true);
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const g = e.target instanceof Element && e.target.closest('.isock[data-item]'); if (!g || g.closest('.gl-pop') || g._pop) return;
  g._pop = true; sidePop(g, itemPopHtml(g.dataset.item));
  const out = () => { g._pop = false; g.removeEventListener('pointerleave', out); setTimeout(() => { if (!g._pop && typeof glossClose === 'function') glossClose(0); }, 60); };
  g.addEventListener('pointerleave', out);
});
