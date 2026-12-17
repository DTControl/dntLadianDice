// v191 (user, Dec 17): in the Arena the passive gems overlapped the hearts. The hearts now sit centred under the
// stone's image. When the image is the left column (2 VS 2 heroes), the gem moves to the bottom-right corner so the
// two never meet. Layout only: reads the stones after each render, touches no game state.
function arenaHearts191() {
  if (!document.body.classList.contains('arena-vs')) return;
  document.querySelectorAll('.board .slot.hero .h-body, .board .monster').forEach(stone => {
    const pic = stone.querySelector('.portrait'), hp = stone.querySelector(':scope > .hearts'), gem = stone.querySelector(':scope > .pgems.in-corner');
    if (!pic || !hp) return;
    const s = stone.getBoundingClientRect(), p = pic.getBoundingClientRect();
    if (!s.width || !p.width) return;
    const sc = s.width / stone.offsetWidth || 1; // stones can be scaled by the camera: work in the stone's own px
    const pl = (p.left - s.left) / sc, pw = p.width / sc;
    const leftCol = pl + pw / 2 < stone.offsetWidth * .42; // the image sits in the left half
    if (gem) gem.classList.toggle('at-right191', leftCol);
    hp.classList.add('under-pic191');
    hp.style.scale = ''; hp.style.marginLeft = '0px';
    const w = hp.offsetWidth, k = w > pw ? Math.max(.6, pw / w) : 1;
    hp.style.scale = k < 1 ? String(k) : '';
    hp.style.setProperty('margin-left', (pl + pw / 2 - w / 2) + 'px', 'important');
  });
}
render = (base => function () { // eslint-disable-line no-global-assign
  const r = base.apply(this, arguments);
  try { arenaHearts191(); } catch (e) { /* layout only */ }
  return r;
})(render);
addEventListener('resize', () => { try { arenaHearts191(); } catch (e) {} });
