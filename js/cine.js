// LadianDice — intro cinematics, 90s retro anime style.
// Rules: smooth motion only (Web Animations at the screen's own frame rate, never stepped or low-fps
// effects), sounds from Sfx, tap anywhere to skip. Whole intro (book + act comic) stays under 15 seconds.
//   Cine.book(done)   the book flies out of the void and bursts into pages: "What even happened?"
//   Cine.act(n, done) the act's comic strip, panel by panel, then a white fade with the act title.

const Cine = (() => {
  let root = null, skipped = false, timers = [];
  const wait = ms => new Promise(r => { if (skipped) return r(); timers.push(setTimeout(r, ms)); });
  const el = (cls, html = '', parent = root) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; parent.appendChild(e); return e; };
  const anim = (e, frames, opts) => skipped ? null : e.animate(frames, { fill: 'forwards', easing: 'cubic-bezier(.2,.8,.2,1)', ...opts });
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
  async function play(scene, done) {
    const skip = open();
    await Promise.race([scene(), skip]);
    const r = root;
    if (r && !skipped) { await r.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }).finished; }
    close();
    done && done();
  }

  // ---------- the book ----------
  function book(done) {
    play(async () => {
      root.classList.add('is-void');
      root.style.backgroundImage = `url(${art('art/intro/void.jpg')})`;
      const rays = el('cine-rays');
      const bk = el('cine-book', `<img src="${art('art/intro/book.png')}" alt="">`);
      snd('bookRise');
      anim(rays, [{ opacity: 0, transform: 'scale(.4) rotate(0deg)' }, { opacity: .9, transform: 'scale(1.1) rotate(40deg)' }], { duration: 1500 });
      anim(bk, [{ transform: 'translate(-50%,-50%) scale(.05) rotate(-25deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.05) rotate(4deg)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1 }], { duration: 1000 });
      await wait(1000);
      // it shakes harder and harder, glowing
      snd('bookShake');
      const sh = [];
      for (let i = 0; i <= 10; i++) { const a = (i / 10) * 7; sh.push({ transform: `translate(calc(-50% + ${(i % 2 ? 1 : -1) * a}px), calc(-50% + ${(i % 3 - 1) * a * .6}px)) scale(${1 + i * .02}) rotate(${(i % 2 ? 1 : -1) * a * .6}deg)`, filter: `brightness(${1 + i * .08}) drop-shadow(0 0 ${10 + i * 4}px #d070ff)` }); }
      anim(bk, sh, { duration: 650, easing: 'linear' });
      await wait(650);
      // BOOM: white flash, the book is gone, pages everywhere
      snd('bookBurst'); snd('paper');
      const flash = el('cine-flash');
      anim(flash, [{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease-out' });
      anim(bk, [{ opacity: 1, transform: 'translate(-50%,-50%) scale(1.2)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.8)' }], { duration: 250 });
      anim(root, [{ transform: 'translate(0,0)' }, { transform: 'translate(-8px,6px)' }, { transform: 'translate(7px,-5px)' }, { transform: 'translate(-4px,3px)' }, { transform: 'translate(0,0)' }], { duration: 400, easing: 'ease-out', fill: 'none' });
      const burst = el('cine-burst', `<img src="${art('art/intro/pages.png')}" alt="">`);
      anim(burst, [{ transform: 'translate(-50%,-50%) scale(.3) rotate(-30deg)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.25) rotate(10deg)', opacity: 1, offset: .4 }, { transform: 'translate(-50%,-50%) scale(1.6) rotate(25deg)', opacity: 0 }], { duration: 1500, easing: 'cubic-bezier(.1,.9,.3,1)' });
      for (let i = 0; i < 14; i++) { // single pages flutter outwards
        const p = el('cine-page');
        const ang = (i / 14) * Math.PI * 2 + Math.random() * .4, dist = 150 + Math.random() * 200;
        const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist + 60, r = (Math.random() - .5) * 720;
        anim(p, [{ transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)', opacity: 1 },
          { transform: `translate(calc(-50% + ${dx * .7}px), calc(-50% + ${dy * .6}px)) scale(1) rotate(${r * .6}deg)`, opacity: 1, offset: .45 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 120}px)) scale(.9) rotate(${r}deg)`, opacity: 0 }], { duration: 2000 + Math.random() * 600, easing: 'cubic-bezier(.15,.85,.4,1)' });
      }
      await wait(450);
      // "What even happened?!" slams in over speed lines
      const lines = el('cine-speed');
      anim(lines, [{ opacity: 0 }, { opacity: .85 }], { duration: 250 });
      const txt = el('cine-what', '<span>What even</span><span>happened?!</span>');
      snd('huh');
      anim(txt, [{ transform: 'translate(-50%,-50%) scale(2.6) rotate(-8deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.95) rotate(-4deg)', opacity: 1, offset: .55 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,1.3,.4,1)' });
      await wait(1400);
      anim(txt, [{ transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)' }, { transform: 'translate(-50%,-50%) scale(1.06) rotate(-4deg)' }], { duration: 400 });
      await wait(250);
    }, done);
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
      sh.querySelector('svg').animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.08)', opacity: .7 }], { duration: 260, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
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
      // fade to white, then the act title
      snd('whiteout');
      const white = el('cine-white');
      await anim(white, [{ opacity: 0 }, { opacity: 1 }], { duration: 800, easing: 'ease-in' })?.finished;
      const t = el('cine-act', `<b>Act ${n}</b><span>${a ? a.subtitle : ''}</span>`, white);
      snd('actTitle');
      anim(t.firstChild, [{ opacity: 0, letterSpacing: '.8em' }, { opacity: 1, letterSpacing: '.25em' }], { duration: 700 });
      anim(t.lastChild, [{ opacity: 0, transform: 'scale(1.3)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 700, delay: 250 });
      await wait(1800);
    }, done);
  }
  // Radiating "shock" lines (manga emphasis) as an SVG burst.
  function shockSvg() {
    let s = '';
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (i % 2) * .08, r1 = 34 + (i % 3) * 5, r2 = 50 + (i % 4) * 4;
      s += `<line x1="${50 + Math.cos(a) * r1}" y1="${50 + Math.sin(a) * r1}" x2="${50 + Math.cos(a) * r2}" y2="${50 + Math.sin(a) * r2}"/>`;
    }
    return `<svg viewBox="0 0 100 100">${s}</svg>`;
  }
  return { book, act, close, has: n => !!COMICS[n] };
})();
