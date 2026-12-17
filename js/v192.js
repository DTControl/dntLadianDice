// Menu art uses the same embedded PNGs in the source game and the split build.
// Bind surfaces once, including buttons that are re-created by later renders.
(() => {
  const sprite = name => `url("${art('art/ui/menus/' + name + '.png')}")`;
  const faces = {
    secondary: '.ts-menu .tt-big',
    primary: '.ts-menu .tt-big.is-main',
    tile: '.ts-menu .tt-tile',
    fullscreen: '.title-screen .fs-btn',
    control: '.setting .btn.small',
    danger: '.setting .btn.small[data-action="erase"]',
    wide: ':is(body[data-screen="settings"] .sub-screen, .col-screen) > .btn[data-action="back"]',
    back: '.start-screen .sp-back',
    tab: '.drawers .col-tab',
    selected: '.drawers .col-tab.is-on'
  };
  const sheet = document.createElement('style');
  sheet.textContent = Object.entries(faces).map(([name, selector]) => `
    ${selector} {
      --idle: ${sprite(name)};
      --held: ${sprite(name + '-down')};
      --off: ${sprite(name + '-disabled')};
    }`).join('') + `
    .title-banner { --banner: ${sprite('banner')}; }
    .setting.frame-sm { --idle: ${sprite('row')}; }
    .col-screen .hs-card { --portrait: ${sprite('portrait')}; }
    #app { --menu-focus: ${sprite('focus')}; }`;
  document.head.append(sheet);
})();
