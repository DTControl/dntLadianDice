// Run with Playwright and a static server, see AI_HANDOVER.md. Only uses a disposable Test Lab session.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function run(browser, url, mode, width) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, isMobile: true,
    hasTouch: true, reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (mode === 'missing') {
    // Simulate an incomplete art bundle and an unavailable loose PNG.
    await page.route('**/js/v190.js', async route => {
      const response = await route.fetch();
      const body = "delete ART_DATA['art/fx/ladian/ice-ignition.png'];\n" + await response.text();
      await route.fulfill({ response, body });
    });
    await page.route('**/ice-ignition.png', route => route.abort());
  }
  await page.goto(url + (mode === 'off' ? '?combatFx=off' : ''));
  await page.evaluate(() => {
    openTest();
    state.test.hpX = 6;
    state.test.level = 3;
    const board = testBoard();
    board.F = {};
    for (let i = 0; i < 6; i++) {
      board.F[(i < 3 ? 'front:' : 'back:') + i % 3] = { k: 'mon', id: i < 3 ? 'Criminal (Knight)' : 'Criminal (Ranger)' };
    }
    INSTANT = true;
    startTest();
    Tray.clear();
    state.rolling = false;
    for (const h of state.heroes) h.roll = { ...h.sides[1], side: 2, thrown: [{ side: 2, kept: true }] };
    doneRolling();
    for (const m of state.monsters) { m.shield = 0; m.hp = m.maxHp = 42; }
    INSTANT = false;
    render();
    cam149('neutral', true);
  });
  const enabled = mode === 'on' || mode === 'missing';
  if (enabled) await page.waitForFunction(() => combatFx.enabled('shock') && combatFx.enabled('doom') && combatFx.enabled('bleed'));
  if (mode === 'on') await page.waitForFunction(() => combatFx.enabled('ice'));
  const result = await page.evaluate(() => {
    const m = state.monsters;
    const count = key => document.querySelectorAll('[data-strip="' + key + '"]').length;
    m[2].thunderProof = true;
    electricHit(m[1], 2);
    render();
    const thunder = m.map(u => u.thunder);
    const links = count('shock-link');
    addDampen(m[0], 1);
    addThunder(m[4], 9);
    addFreeze(m[1]);
    addBleed(m[2], 1);
    addDoom(m[3], 1, 1);
    addDoom(m[3], 1, 1);
    addDoom(m[3], 2, 1);
    render();
    const roll = { action: 'Damage', value: 3, tags: ['fire'] };
    m[1].hp -= 3 + heroAttackBonus(state.heroes[1], m[1], roll);
    render();
    m[2].shield = 3;
    bleedTick(m[2], 'moves');
    const before = m[2].hp;
    bleedTick(m[2], 'acts');
    doomTick();
    render();
    render();
    return { thunder, links, before, shock: [m[0].hp, m[0].thunderProof], overload: [m[4].thunder, m[4].stunned],
      after: [m[1].hp, m[2].hp, m[2].shield, m[3].hp, m[3].doom],
      ice: count('ice-shards'), bleed: count('bleed-cut'), doom: count('doom-verdict') };
  });
  assert.deepEqual(result, { thunder: [1, 2, 0, 0, 1, 0], links: enabled ? 2 : 0, before: 42,
    shock: [39, true], overload: [0, true], after: [36, 41, 3, 22, 1],
    ice: mode === 'on' ? 1 : 0, bleed: +enabled, doom: +enabled });
  await page.waitForFunction(() => !document.querySelector('.combat-strip'), null, { timeout: 4000 });
  await page.evaluate(() => { electricHit(state.monsters[1], 2); leaveTest(); });
  assert.equal(await page.locator('.combat-strip').count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(mode, width, 'passed');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    for (const [mode, width] of [['on', 390], ['off', 390], ['reduce', 320], ['missing', 430]]) {
      await run(browser, process.argv[2] || 'http://127.0.0.1:4322/', mode, width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
