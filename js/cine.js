// LadianDice — intro cinematics, 90s retro anime style.
// Rules: smooth motion only (Web Animations at the screen's own frame rate, never stepped or low-fps
// effects), sounds from Sfx, tap anywhere to skip. The book is about 10 s and the act comic about 9 s.
//   Cine.book(done)   the book rises out of the void, glows, bursts into pages; the narrator: "...What even happened?"
//   Cine.act(n, done) the act's comic strip, panel by panel, then a white fade with the act title.

const Cine = (() => {
  let root = null, skipped = false, timers = [];
  // PACE stretches every beat (holds and motion). Tap-to-skip exists, so we take our time.
  const PACE = 1.45;
  const wait = ms => new Promise(r => { if (skipped) return r(); timers.push(setTimeout(r, ms * PACE)); });
  const el = (cls, html = '', parent = root) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; parent.appendChild(e); return e; };
  const anim = (e, frames, opts) => skipped ? null : e.animate(frames, { fill: 'forwards', easing: 'cubic-bezier(.2,.8,.2,1)', ...opts, duration: (opts.duration || 0) * PACE, delay: (opts.delay || 0) * PACE });
  const snd = name => { if (!skipped && Sfx[name]) Sfx[name](); };

  function open() {
    close();
    skipped = false;
    root = document.createElement('div');
    root.className = 'cine';
    root.addEventListener('click', () => { skipped = true; timers.forEach(clearTimeout); timers = []; root.dispatchEvent(new Event('skip')); });
    document.body.appendChild(root);
    el('cine-skip', 'Tap to skip');
    return new Promise(r => root.addEventListener('skip', r, { once: true }));
  }
  function close() { timers.forEach(clearTimeout); timers = []; if (root) root.remove(); root = null; }
  // Run a scene; finish early if the player taps.
  // toBlack: end on black (another scene follows) instead of fading out to the game.
  async function play(scene, done, toBlack = false) {
    const skip = open();
    await Promise.race([scene(), skip]);
    const r = root;
    if (r && !skipped) {
      if (toBlack) { const k = el('cine-black'); await k.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: 'forwards' }).finished; }
      else await r.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }).finished;
    }
    close();
    done && done();
  }

  // ---------- the book ----------
  // Ominous: the book drifts up out of the void, dark at first, its glow slowly waking like a heartbeat.
  // It lingers, trembles, then bursts. After the pages settle, the narrator asks himself what happened.
  function book(done) {
    play(async () => {
      root.classList.add('is-void');
      root.style.backgroundImage = `url(${art('art/intro/void.jpg')})`;
      const dim = el('cine-dim');
      const glow = el('cine-glow');
      const bk = el('cine-book', `<img src="${art('art/intro/book.png')}" alt="">`);
      snd('voidDrone');
      anim(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: 1200, easing: 'ease-in-out' });
      // out of the dark: tiny, black, slowly coming closer
      anim(bk, [
        { transform: 'translate(-50%,-50%) scale(.08) rotate(-6deg)', opacity: 0, filter: 'brightness(0) blur(3px)' },
        { transform: 'translate(-50%,-50%) scale(.45) rotate(-3deg)', opacity: 1, filter: 'brightness(.15) blur(1px)', offset: .45 },
        { transform: 'translate(-50%,-50%) scale(.9) rotate(0deg)', opacity: 1, filter: 'brightness(.75) drop-shadow(0 0 18px #7a2ac0)' },
      ], { duration: 2600, easing: 'cubic-bezier(.35,0,.25,1)' });
      // a slow float while it hangs there
      bk.firstChild.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-8px)' }], { duration: 1400, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
      await wait(2600);
      // it lingers: the glow beats twice, stronger each time
      for (const k of [1, 2]) {
        snd('heartbeat');
        anim(glow, [{ opacity: .15 * k, transform: 'translate(-50%,-50%) scale(.8)' }, { opacity: .55 * k, transform: 'translate(-50%,-50%) scale(1.05)', offset: .25 }, { opacity: .2 * k, transform: 'translate(-50%,-50%) scale(.95)' }], { duration: 900, easing: 'ease-out' });
        anim(bk, [{ transform: 'translate(-50%,-50%) scale(.9)', filter: `brightness(${.7 + k * .1}) drop-shadow(0 0 18px #7a2ac0)` }, { transform: 'translate(-50%,-50%) scale(.93)', filter: `brightness(${1 + k * .15}) drop-shadow(0 0 ${30 + k * 15}px #b04aff)`, offset: .25 }, { transform: 'translate(-50%,-50%) scale(.92)', filter: `brightness(${.85 + k * .1}) drop-shadow(0 0 ${22 + k * 8}px #9a3aea)` }], { duration: 900, easing: 'ease-out' });
        await wait(900);
      }
      // trembling, the light leaks out
      snd('rumble');
      const sh = [];
      for (let i = 0; i <= 16; i++) { const a = (i / 16) * 6; sh.push({ transform: `translate(calc(-50% + ${(i % 2 ? 1 : -1) * a}px), calc(-50% + ${((i % 3) - 1) * a * .5}px)) scale(${.92 + i * .012}) rotate(${(i % 2 ? 1 : -1) * a * .4}deg)`, filter: `brightness(${1 + i * .1}) drop-shadow(0 0 ${30 + i * 4}px #d070ff)` }); }
      anim(bk, sh, { duration: 1100, easing: 'ease-in' });
      anim(glow, [{ opacity: .4, transform: 'translate(-50%,-50%) scale(.95)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.6)' }], { duration: 1100, easing: 'ease-in' });
      await wait(1100);
      // it bursts: a flash, a shake, the pages
      snd('bookBurst'); snd('paper');
      const flash = el('cine-flash');
      anim(flash, [{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' });
      anim(bk, [{ opacity: 1, transform: 'translate(-50%,-50%) scale(1.15)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.6)' }], { duration: 220 });
      anim(glow, [{ opacity: 1 }, { opacity: 0 }], { duration: 1400 });
      anim(root, [{ transform: 'translate(0,0)' }, { transform: 'translate(-9px,6px)' }, { transform: 'translate(8px,-5px)' }, { transform: 'translate(-4px,3px)' }, { transform: 'translate(0,0)' }], { duration: 450, easing: 'ease-out', fill: 'none' });
      const burst = el('cine-burst', `<img src="${art('art/intro/pages.png')}" alt="">`);
      anim(burst, [{ transform: 'translate(-50%,-50%) scale(.3) rotate(-25deg)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.15) rotate(6deg)', opacity: 1, offset: .35 }, { transform: 'translate(-50%,-50%) scale(1.45) rotate(18deg)', opacity: 0 }], { duration: 2200, easing: 'cubic-bezier(.1,.9,.3,1)' });
      for (let i = 0; i < 12; i++) { // single pages drift away and fall
        const p = el('cine-page');
        const ang = (i / 12) * Math.PI * 2 + Math.random() * .4, dist = 140 + Math.random() * 180;
        const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist, r = (Math.random() - .5) * 540;
        anim(p, [{ transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)', opacity: 1 },
          { transform: `translate(calc(-50% + ${dx * .75}px), calc(-50% + ${dy * .65}px)) scale(1) rotate(${r * .5}deg)`, opacity: 1, offset: .4 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 220}px)) scale(.85) rotate(${r}deg)`, opacity: 0 }], { duration: 2600 + Math.random() * 700, easing: 'cubic-bezier(.15,.85,.4,1)' });
      }
      await wait(1900);
      // the narrator, quietly, in a comic caption box: typed out letter by letter
      const box = el('cine-narrator', '<p></p>');
      anim(box, [{ opacity: 0, transform: 'translate(-50%,-50%) translateY(8px)' }, { opacity: 1, transform: 'translate(-50%,-50%)' }], { duration: 400 });
      const p = box.firstChild, line = '...What even happened?';
      for (let i = 1; i <= line.length && !skipped; i++) {
        p.textContent = line.slice(0, i);
        if (line[i - 1] !== '.' && line[i - 1] !== ' ') snd('typeBlip');
        await wait(line[i - 1] === '.' ? 180 : 55);
      }
      await wait(1600);
    }, done, true);
  }

  // ---------- the act comic ----------
  // Panels of the strip (percent of the image), top to bottom; each is revealed on its own.
  const COMICS = {
    1: {
      img: 'art/intro/act1_comic.jpg', ratio: 941 / 1672,
      panels: [
        { clip: '0 0, 100% 0, 100% 26.6%, 0 42.2%', from: 'translateX(-40%)' },
        { clip: '0 41.4%, 100% 25.6%, 100% 80.6%, 0 61.1%', from: 'translateX(40%)' },
        { clip: '0 60.6%, 100% 80.1%, 100% 100%, 0 100%', from: 'translateY(30%)' },
      ],
      caption: 'LadTown · 539 Human Era',
      shock: { x: 60, y: 47 },          // the woman's head: shock lines around her
      bubble: { x: 77, y: 90, text: 'It begins.' }, // the man's line
    },
  };
  function act(n, done) {
    const c = COMICS[n], a = ACTS[n - 1];
    if (!c) return done && done();
    play(async () => {
      root.classList.add('is-comic');
      const stage = el('comic-stage');
      stage.style.setProperty('--ratio', c.ratio);
      const scan = el('cine-scan');
      const panels = c.panels.map(p => { const e = el('comic-panel', `<img src="${art(c.img)}" alt="">`, stage); e.style.clipPath = `polygon(${p.clip})`; e.style.opacity = 0; return e; });
      const reveal = (i, ms = 700) => anim(panels[i], [{ opacity: 0, transform: c.panels[i].from, filter: 'brightness(2.2)' }, { opacity: 1, transform: 'none', filter: 'brightness(1)' }], { duration: ms });
      await wait(250);
      // 1: the town, with the caption box
      snd('panel'); reveal(0);
      await wait(450);
      const cap = el('comic-caption', c.caption, stage);
      anim(cap, [{ opacity: 0, transform: 'translateY(-14px) rotate(-2deg)' }, { opacity: 1, transform: 'rotate(-2deg)' }], { duration: 450 });
      await wait(1500);
      // 2: the woman, shock lines pulsing around her
      snd('panel'); reveal(1);
      await wait(500);
      snd('shock');
      const sh = el('comic-shock', shockSvg(), stage);
      sh.style.left = c.shock.x + '%'; sh.style.top = c.shock.y + '%';
      anim(sh, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 300 });
      sh.querySelector('svg').animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.08)', opacity: .7 }], { duration: 520, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
      anim(panels[1], [{ transform: 'none' }, { transform: 'translate(3px,-2px)' }, { transform: 'translate(-3px,2px)' }, { transform: 'none' }], { duration: 300, fill: 'none', delay: 0 });
      await wait(1600);
      // 3: the man: "It begins."
      snd('panel'); reveal(2, 900);
      await wait(700);
      snd('begins');
      const b = el('comic-bubble', c.bubble.text, stage);
      b.style.left = c.bubble.x + '%'; b.style.top = c.bubble.y + '%';
      anim(b, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.2)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.08)', offset: .7 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,1.4,.4,1)' });
      anim(stage, [{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }], { duration: 2600, easing: 'ease-in-out' });
      await wait(1700);
      // fade to white, then the standard act title card comes out of the white
      snd('whiteout');
      const white = el('cine-white');
      await anim(white, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-in' })?.finished;
      await titleCard(n, white);
    }, done);
  }

  // ---------- the standard act title card ----------
  // Same card for every act: a warm, softly lit scene (the act's art, blurred) with a framed parchment card:
  // gold medallion with the act number, the area name, a ribbon with the subtitle, and a small era line.
  // Data: ACTS (area, subtitle) + TITLES below (art behind the card, era line). Used after a comic, or alone.
  const TITLES = { 1: { art: 'art/intro/act1_comic.jpg', era: '539 Human Era' } };
  async function titleCard(n, cover) {
    // v159: an act with a poster gets the poster title card (posterEl / posterSlam in v159.js).
    if (typeof posterEl === 'function' && posterEl.has(n) && cover && state.posterSeen === n) { // the roll already showed this act's poster title
      root.appendChild(cover); await wait(300); return;
    }
    if (typeof posterEl === 'function' && posterEl.has(n)) {
      const box = el('pt-box'), d = posterEl(n); box.appendChild(d);
      if (cover) { root.appendChild(cover); anim(cover, [{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' }); }
      snd('actTitle');
      posterSlam(d, { noFlash: !!cover });
      await wait(4200);
      return;
    }
    const a = ACTS[n - 1] || { area: '', subtitle: '' }, t = TITLES[n] || {};
    const scene = el('tc-scene');
    if (t.art) scene.style.setProperty('--tc-art', `url(${art(t.art)})`);
    for (let i = 0; i < 18; i++) { // warm motes drifting up
      const m = el('tc-mote', '', scene);
      m.style.left = (Math.random() * 100) + '%'; m.style.setProperty('--s', (2 + Math.random() * 3) + 'px');
      m.animate([{ transform: 'translateY(0)', opacity: 0 }, { opacity: .9, offset: .2 }, { transform: `translate(${(Math.random() - .5) * 60}px, -${40 + Math.random() * 50}vh)`, opacity: 0 }],
        { duration: 5000 + Math.random() * 4000, delay: Math.random() * 3000, iterations: Infinity, easing: 'ease-in-out' });
    }
    const card = el('tc-card', `
      <div class="tc-medal"><small>Act</small><b>${ROMAN[n] || n}</b></div>
      <div class="tc-area">${a.area}</div>
      <div class="tc-rule"><i></i></div>
      <div class="tc-ribbon"><span>${a.subtitle}</span></div>
      ${t.era ? `<div class="tc-era">${t.era}</div>` : ''}`, scene);
    const parts = [...card.children];
    parts.forEach(p => p.style.opacity = 0);
    if (cover) { root.appendChild(scene); anim(cover, [{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' }); }
    snd('actTitle');
    anim(scene, [{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
    anim(card, [{ opacity: 0, transform: 'translateY(24px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.9,.3,1)' });
    anim(parts[0], [{ opacity: 0, transform: 'translateY(-30px) scale(.6)' }, { opacity: 1, transform: 'translateY(2px) scale(1.04)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 350 });
    anim(parts[1], [{ opacity: 0, letterSpacing: '.35em', filter: 'blur(4px)' }, { opacity: 1, letterSpacing: '.06em', filter: 'blur(0)' }], { duration: 900, delay: 650 });
    anim(parts[2], [{ opacity: 0, transform: 'scaleX(0)' }, { opacity: 1, transform: 'scaleX(1)' }], { duration: 600, delay: 1000 });
    anim(parts[3], [{ opacity: 0, transform: 'scaleX(.4)' }, { opacity: 1, transform: 'scaleX(1)' }], { duration: 700, delay: 1150 });
    if (parts[4]) anim(parts[4], [{ opacity: 0 }, { opacity: .85 }], { duration: 700, delay: 1500 });
    setTimeout(() => snd('ribbon'), 1150 * PACE);
    await wait(3600);
  }
  // A title card on its own (acts without a comic).
  function title(n, done) { play(() => titleCard(n), done); }
  // Radiating "shock" lines (manga emphasis) as an SVG burst.
  function shockSvg() {
    let s = '';
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (i % 2) * .08, r1 = 34 + (i % 3) * 5, r2 = 50 + (i % 4) * 4;
      s += `<line x1="${50 + Math.cos(a) * r1}" y1="${50 + Math.sin(a) * r1}" x2="${50 + Math.cos(a) * r2}" y2="${50 + Math.sin(a) * r2}"/>`;
    }
    return `<svg viewBox="0 0 100 100">${s}</svg>`;
  }
  return { book, act, title, close, has: n => !!COMICS[n] };
})();
