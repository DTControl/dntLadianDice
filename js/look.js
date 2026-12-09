// LadianDice — table textures, drawn once at startup (no image files needed).
// Wood planks for the table, fine fibre noise for the tray felt. Both tile seamlessly.

(() => {
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Tabletop: three long boards running the length of the table, no butt joints (those read as a floor),
  // tight grain and a warm varnish.
  function wood() {
    const W = 512, H = 512, boards = 3, bw = W / boards;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const tones = [[104, 58, 30], [96, 52, 27], [110, 63, 33]];
    for (let p = 0; p < boards; p++) {
      const [r, gr, b] = tones[p];
      const x = p * bw;
      const grad = g.createLinearGradient(x, 0, x + bw, 0);
      grad.addColorStop(0, `rgb(${r - 10},${gr - 7},${b - 4})`);
      grad.addColorStop(0.5, `rgb(${r + 6},${gr + 4},${b + 2})`);
      grad.addColorStop(1, `rgb(${r - 12},${gr - 8},${b - 5})`);
      g.fillStyle = grad;
      g.fillRect(x, 0, bw, H);
      // grain runs along the board; its period divides the height so the tile wraps
      for (let i = 0; i < 70; i++) {
        const x0 = x + rnd(2, bw - 2), amp = rnd(1, 6), k = 1 + Math.floor(rnd(0, 2)), off = rnd(0, 6.28);
        const dark = Math.random() < 0.65;
        g.strokeStyle = dark ? `rgba(40,18,6,${rnd(0.1, 0.25)})` : `rgba(190,120,60,${rnd(0.06, 0.14)})`;
        g.lineWidth = rnd(0.5, 2);
        g.beginPath();
        for (let y = 0; y <= H; y += 4) {
          const xx = Math.min(x + bw - 1, Math.max(x + 1, x0 + Math.sin((y / H) * 6.283 * k + off) * amp));
          y ? g.lineTo(xx, y) : g.moveTo(xx, y);
        }
        g.stroke();
      }
      // the gap between boards
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(x, 0, 1.5, H);
      g.fillStyle = 'rgba(255,210,160,0.06)'; g.fillRect(x + 1.5, 0, 1, H);
    }
    noise(g, W, H, 10);
    return c.toDataURL('image/jpeg', 0.85);
  }

  // 7x6 pixel heart for HP, with a 1px dark outline (9x8) so it reads on any background.
  const HEART_ROWS = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  const SHIELD_ROWS = ['XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  function heart(fill, shine, line = '#14060a', shade, rows = HEART_ROWS) {
    const on = (x, y) => rows[y] && rows[y][x] === 'X';
    let rects = '', edge = '', low = '';
    for (let y = -1; y <= 6; y++) for (let x = -1; x <= 7; x++) {
      if (on(x, y)) { rects += `<rect x='${x + 1}' y='${y + 1}' width='1' height='1'/>`; if (shade && (!on(x, y + 1) || !on(x + 1, y))) low += `<rect x='${x + 1}' y='${y + 1}' width='1' height='1'/>`; continue; }
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => on(x + dx, y + dy))) edge += `<rect x='${x + 1}' y='${y + 1}' width='1' height='1'/>`;
    }
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 8' shape-rendering='crispEdges'><g fill='${line}'>${edge}</g><g fill='${fill}'>${rects}</g>${shade ? `<g fill='${shade}'>${low}</g>` : ''}${shine ? `<g fill='${shine}'><rect x='2' y='2' width='2' height='1'/><rect x='2' y='3' width='1' height='1'/></g>` : ''}</svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  function felt() {
    const S = 128;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0)';
    const img = g.createImageData(S, S);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random();
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 0.5 ? 255 : 0;
      img.data[i + 3] = Math.floor(rnd(0, 18));
    }
    g.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }

  function noise(g, W, H, amount) {
    const img = g.getImageData(0, 0, W, H);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() - 0.5) * amount;
      img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    g.putImageData(img, 0, 0);
  }

  // ---------- pixel sprites (icons) ----------
  // Each sprite is a grid of letters; each letter is a color. '.' = transparent.
  const PAL = {
    k: '#1a0f08', W: '#f2ead8', w: '#d9c7a0', g: '#8a8f96', G: '#5a6068', R: '#c8322a', r: '#ff8a70',
    y: '#e8b84a', Y: '#fff0a0', o: '#e0702a', b: '#8a5a2a', B: '#4e2e14', p: '#e8d6a8', P: '#b8a07a',
    v: '#7a5ab8', t: '#3d8a5a', u: '#4a78c0',
    // monsters
    M: '#7fae48', m: '#4e7a2c', e: '#ff3b2a', f: '#8a7a68', F: '#5a4c3e', h: '#6a3a8a', H: '#3e1f56', n: '#241826',
    s: '#4fc0a0', S: '#b8f5e0', q: '#9aa04a', Q: '#6a7030', c: '#c8b48a',
  };
  // Monster portraits (16x16). Names match the Monsters tab.
  const MONSTER_ROWS = {
    goblin: ['................', '....kkkkkkkk....', 'k..kMMMMMMMMk..k', 'Mk.kMMMMMMMMk.kM', 'kMkMMMMMMMMMMkMk', '.kMMkkMMMMkkMMk.', '..kMeYMMMMeYMk..', '..kMMMMmmMMMMk..', '..kMMMMkkMMMMk..', '...kMMMMMMMMk...', '...kMkWkkWkMk...', '....kMMMMMMk....', '...kkkkkkkkkk...', '..kBBBBBBBBBBk..', '.kBBbBBBBBBbBBk.', '.kBBBBBBBBBBBBk.'],
    skeleton: ['................', '.....kkkkkk.....', '....kWWWWWWk....', '...kWWWWWWWWk...', '...kWWWWWWWWk...', '...kWkkWWkkWk...', '...kWkeWWekWk...', '...kWWWkkWWWk...', '....kWWkkWWk....', '....kWkWkWkk....', '.....kWWWWk.....', '......kkkk......', '....kgkWWkgk....', '...kWkkWWkkWk...', '...kgWkWWkWgk...', '..kWWkkWWkkWWk..'],
    wolf: ['................', '..kk........kk..', '.kFfk......kfFk.', '.kFffkkkkkkffFk.', '.kfffffffffffFk.', 'kffffffffffffffk', 'kffkkffffffkkffk', 'kffeYkffffkeYffk', '.kffffffffffffk.', '..kfffkkkkfffk..', '..kffkWkkWkffk..', '...kffkWWkffk...', '...kfffkkfffk...', '....kffffffk....', '.....kkkkkk.....', '................'],
    cultist: ['......kkkk......', '.....kHhhHk.....', '....kHhhhhHk....', '...kHhhhhhhHk...', '...kHhkkkkhHk...', '..kHhknnnnkhHk..', '..kHhkneenkhHk..', '..kHhknnnnkhHk..', '..kHhhknnkhhHk..', '.kHhhhhkkhhhhHk.', '.kHhhhhhhhhhhHk.', 'kHhhhyhhhhyhhhHk', 'kHhhhhyhhyhhhhHk', 'kHhhhhhyyhhhhhHk', 'kHhhhhhhhhhhhhHk', 'kkkkkkkkkkkkkkkk'],
    slime: ['................', '................', '.......kk.......', '......kSsk......', '.....kSsssk.....', '....kSssssskk...', '...kSssssssssk..', '..kSsskssskssk..', '..ksskWksskWksk.', '.ksssskssssksssk', '.ksssssssssssssk', 'ksssssskkssssssk', 'kssssssssssssssk', '.kssssssssssssk.', '..kkkkkkkkkkkk..', '................'],
    ogre: ['................', '....kkkkkkkk....', '...kqqqqqqqqk...', '..kqqqqqqqqqqk..', '..kqQkkqqkkQqk..', '..kqqeYqqeYqqk..', '.kqqqqqkkqqqqqk.', '.kqqqqqqqqqqqqk.', '.kqqkWkqqkWkqqk.', '.kqqkWkkkkWkqqk.', '..kqqqqqqqqqqk..', '...kkqqqqqqkk...', '..kbbkkkkkkbbk..', '.kbBbbbbbbbbBbk.', 'kbbBbbbbbbbbBbbk', 'kbbbbbbbbbbbbbbk'],
  };
  const SPRITE_ROWS = {
    potion: ['....kkkk....', '....kwwk....', '.....kk.....', '....kRRk....', '...kRRRRk...', '..kRrRRRRk..', '.kRrRRRRRRk.', '.kRRRRRRRRk.', '.kRRRRRRRRk.', '..kRRRRRRk..', '...kkkkkk...', '............'],
    salve:  ['....kkkk....', '...kwwwwk...', '...kkkkkk...', '..kRRRRRRk..', '.kRrRRRRRRk.', '.kRrRRRRRRk.', '.kRRRRRRRRk.', '.kRRWWWWRRk.', '.kRRWRRWRRk.', '.kRRRRRRRRk.', '..kkkkkkkk..', '............'],
    die:    ['.kkkkkkkkkk.', 'kWWWWWWWWWWk', 'kWkkWWWWkkWk', 'kWkkWWWWkkWk', 'kWWWWWWWWWWk', 'kWWWWkkWWWWk', 'kWWWWkkWWWWk', 'kWWWWWWWWWWk', 'kWkkWWWWkkWk', 'kWkkWWWWkkWk', 'kgWWWWWWWWgk', '.kkkkkkkkkk.'],
    scroll: ['.kkkkkkkkkk.', 'kpPpppppppPk', '.kkppppppkk.', '..kpBBBBpk..', '..kppppppk..', '..kpBBBppk..', '..kppppppk..', '..kpBBBBpk..', '..kppppppk..', '.kkppppppkk.', 'kpPpppppppPk', '.kkkkkkkkkk.'],
    bag:    ['....kkkk....', '...kbbbbk...', '....kyyk....', '...kbbbbk...', '..kbbbbbbk..', '.kbbbBbbbbk.', 'kbbbbbbbbbbk', 'kbbbbyybbbbk', 'kbbbbyybbbbk', 'kbbbbbbbbbbk', '.kbbbbbbbbk.', '..kkkkkkkk..'],
    swords: ['k..........k', 'yk........ky', '.Wk......kW.', '..Wk....kW..', '...Wk..kW...', '....WkkW....', '....kWWk....', '...kW..Wk...', '.bkW....Wkb.', '..bk....kb..', '.b.b....b.b.', 'b..........b'],
    skull:  ['...kkkkkk...', '..kWWWWWWk..', '.kWWWWWWWWk.', 'kWWWWWWWWWWk', 'kWkkWWWWkkWk', 'kWkkWWWWkkWk', 'kWWWWkkWWWWk', '.kWWWWWWWWk.', '..kWkWkWkWk.', '..kWWWWWWk..', '...kkkkkk...', '............'],
    fire:   ['.....o......', '....oo......', '....ooo..o..', '...oyoo.oo..', '..ooyyoooo..', '..oyyyyyoo..', '.ooyYYyyoo..', '.ooyYYYyyoo.', '..oyyyyyyo..', '.bBbbBbbBb..', 'BbbBBbbBbbB.', '.BB.BB..BB..'],
    boot:   ['.....kk.....', '....kyyk....', '...kyyyyk...', '..kkkyykkk..', '.k..kyyk..k.', 'kyk.kyyk.kyk', 'kyyyyyyyyyyk', 'kyk.kyyk.kyk', '.k..kyyk..k.', '..kkkyykkk..', '...kyyyyk...', '....kkkk....'],
    question: ['...kkkkkk...', '..kyyyyyyk..', '.kyykkkkyyk.', '.kyk....kyk.', '.kkk...kyyk.', '......kyyk..', '.....kyyk...', '.....kyk....', '.....kkk....', '............', '.....kkk....', '.....kyk....'],
    people: ['...kk...kk..', '..kppk.kppk.', '..kppk.kppk.', '...kk...kk..', '..kRRk.kuuk.', '.kRRRRkuuuuk', '.kRRRRkuuuuk', '.kRRRRkuuuuk', '.kRRRRkuuuuk', '..kkk...kkk.', '............', '............'],
    book:   ['............', '.kkkkkkkkkk.', 'kRRRRkkRRRRk', 'kRppRkkRppRk', 'kRRRRkkRRRRk', 'kRppRkkRppRk', 'kRRRRkkRRRRk', 'kRRRRkkRRRRk', 'kRRRRkkRRRRk', '.kkkkkkkkkk.', '............', '............'],
    gear:   ['....kkkk....', '..kkggggkk..', '..kggggggk..', '.kgggkkgggk.', 'kgggk..kgggk', 'kggk....kggk', 'kggk....kggk', 'kgggk..kgggk', '.kgggkkgggk.', '..kggggggk..', '..kkggggkk..', '....kkkk....'],
    play:   ['..kk........', '..kYkk......', '..kyYYkk....', '..kyyyYYkk..', '..kyyyyyyYk.', '..kyyyyyyyyk', '..kyyyyyyyyk', '..kyyyyyyYk.', '..kyyyYYkk..', '..kyYYkk....', '..kYkk......', '..kk........'],
    helm:   ['............', '...kkkkkk...', '..kggggggk..', '.kgWggggggk.', '.kgWgggggGk.', '.kggggggggk.', '.kgkkkkkkgk.', '.kgk....kgk.', '.kgk....kgk.', '.kGk....kGk.', '.kk......kk.', '............'],
    buckler:['...kkkkkk...', '..kbbbbbbk..', '.kbBbbbbBbk.', 'kbbbkkkkbbbk', 'kbbkyyyykbbk', 'kbbkyYyykbbk', 'kbbkyyyykbbk', 'kbbbkkkkbbbk', '.kbBbbbbBbk.', '..kbbbbbbk..', '...kkkkkk...', '............'],
    tower:  ['.kkkkkkkkkk.', '.kggggggggk.', '.kgWgRRgggk.', '.kgWRRRRggk.', '.kggRRRRggk.', '.kgggRRgggk.', '.kggggggggk.', '.kggggggggk.', '..kggggggk..', '...kggggk...', '....kggk....', '.....kk.....'],
    ring:   ['............', '.....kk.....', '....kuuk....', '...kuSSuk...', '....kuuk....', '...kyyyyk...', '..ky....yk..', '.ky......yk.', '.ky......yk.', '..ky....yk..', '...kyyyyk...', '............'],
    heart:  ['............', '.kkk....kkk.', 'kRRRk..kRRRk', 'kRrRRkkRRRRk', 'kRrRRRRRRRRk', 'kRRRRRRRRRRk', '.kRRRRRRRRk.', '..kRRRRRRk..', '...kRRRRk...', '....kRRk....', '.....kk.....', '............'],
    axe:    ['....kkk.....', '...kWWgk....', '..kWWggkk...', '..kWgggbk...', '...kggkbk...', '....kkbk....', '.....kbk....', '....kbk.....', '...kbk......', '..kbk.......', '.kbk........', '.kk.........'],
    knives: ['k.........k.', 'Wk.......kW.', '.Wk.....kW..', '..Wk...kW...', '...Wk.kW....', '....bkb.....', '...kb.bk....', '..kb...bk...', '.kb.....bk..', '.k.......k..', '............', '............'],
    fang:   ['..........kk', '.........kWk', '........kWk.', '.......kWk..', '......kWk...', '.....kWk....', '..k.kWk.....', '..kkWk......', '...kyk......', '..kykk......', '.kyk........', 'kk..........'],
    coin:   ['....kkkk....', '..kkyyyykk..', '.kyyYYYYyyk.', '.kyYyyyyByk.', 'kyYyykkyyByk', 'kyYykyyyyByk', 'kyYyykkyyByk', 'kyYyyyykyByk', 'kyYykkkyyByk', '.kyByyyyBBk.', '..kkBBBBkk..', '....kkkk....'],
    crown:  ['............', 'k....k....k.', 'kyk.kyk.kyk.', 'kyykyyykyyk.', 'kyyyyRyyyyk.', 'kyyyRrRyyyk.', 'kyyyyRyyyyk.', 'kYYYYYYYYYk.', 'kyyyyyyyyyk.', 'kBBBBBBBBBk.', '.kkkkkkkkk..', '............'],
    eye:    ['............', '....kkkk....', '..kkWWWWkk..', '.kWWWuuWWWk.', 'kWWWuukuWWWk', 'kWWuukkkuWWk', 'kWWWuukuWWWk', '.kWWWuuWWWk.', '..kkWWWWkk..', '....kkkk....', '............', '............'],
    bread:  ['............', '............', '...kkkkkk...', '..kbyybyyk..', '.kbyyyyyybk.', 'kbybyyybyybk', 'kbyyyyyyyybk', 'kBbbbbbbbbBk', '.kBBBBBBBBk.', '..kkkkkkkk..', '............', '............'],
    lint:   ['............', '............', '....k.k.....', '...kgkgk.k..', '..kgggggkgk.', '.kgGgggGggk.', '.kggggGgggk.', '..kgGggggk..', '...kggkgk...', '....kk.k....', '............', '............'],
    feather:['..........kk', '........kkok', '.......kooyk', '......kooyk.', '.....kRoyk..', '....kRRok...', '...kRRok....', '..kRRok.....', '..kRok......', '.kBkk.......', 'kBk.........', 'k...........'],
    camp:   ['.....o......', '....oyo.....', '...oyYyo....', '...oyYyo....', '....oyo.....', 'bB.bBbb.bBb.', '.bbBb.bBbb..', '..bBbbbBb...', '.bb.....bb..', '............', '............', '............'],
  };
  function sprite(rows) {
    const N = rows.length;
    let rects = '';
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (PAL[ch]) rects += `<rect x='${x}' y='${y}' width='1.02' height='1.02' fill='${PAL[ch]}'/>`; }));
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${N} ${N}' shape-rendering='crispEdges'>${rects}</svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
  // Humanoid stand-ins for the LadTown cast (until real art arrives): one template, recoloured per character.
  // A = outfit, a = outfit shade, s = skin, h = hair/hat, x = accent (weapon, trim), e = eyes.
  const FOLK = {
    hood: ['................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...khhkkkkhhk...', '...khkssssskhk..', '...khkesseskhk..', '...khksssssk.k..', '....kkksssskk...', '...kAAAkkkAAAk..', '..kAAAAxxAAAAAk.', '..kAaAAxxAAAaAk.', '..kAaAAAAAAAaAk.', '..kskAAAAAAAksk.', '...kkAaaaaaAkk..', '....kkkkkkkkk...'],
    cap:  ['................', '................', '....kkkkkkkk....', '...khhhhhhhhk...', '..khhhhhhhhhhk..', '...kkssssssk....', '...kseesseesk...', '...kssssssssk...', '....ksskkssk....', '.....kssssk.....', '...kkAAxxAAkk...', '..kAAAAxxAAAAk..', '..kAaAAxxAAaAk..', '..kskAAAAAAksk..', '...kkAaaaaAkk...', '....kkkkkkkk....'],
    helm: ['................', '.....kkkkkk.....', '....kxxxxxxk....', '...kxhhhhhhxk...', '...khhkkkkhhk...', '...khkesseskhk..', '...khksssssk.k..', '...kxhkkkkhxk...', '....kxxxxxxk....', '..kkAAAxxAAAkk..', '.kAAAAAxxAAAAAk.', '.kAaAAAxxAAAaAk.', '.kAaAAAAAAAAaAk.', '.kxkAAAAAAAAkxk.', '..kkAaaaaaaAkk..', '...kkkkkkkkkk...'],
    long: ['................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '..khhssssssshk..', '..khseesseeshk..', '..khsssssssshk..', '..khhsskkssshk..', '..khhkssssk.hk..', '..khkAAxxAAkhk..', '..kkAAAxxAAAkk..', '..kAAaAxxAaAAk..', '..kAaAAAAAAaAk..', '..kskAAAAAAksk..', '...kkAaaaaAkk...', '....kkkkkkkk....'],
  };
  // Build a sprite with its own colours (so we don't need palette letters for every character).
  function folkSprite(shape, c) {
    const pal = { A: c[0], a: c[1], s: c[2] || '#d8a070', h: c[3], x: c[4] || '#c8c8d0', e: c[5] || '#1a0f08', k: '#1a0f08' };
    const rows = FOLK[shape];
    let rects = '';
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) rects += `<rect x='${x}' y='${y}' width='1.02' height='1.02' fill='${pal[ch]}'/>`; }));
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' shape-rendering='crispEdges'>${rects}</svg>`)}`;
  }
  const CAST = {
    'criminal (ranger)':    ['hood', ['#4a5a3a', '#2e3a24', null, '#3a3226', '#a07a3a']],
    'criminal (knight)':    ['helm', ['#5a5a62', '#3a3a42', null, '#2a2a30', '#8a8a96', '#e03a2a']],
    'criminal (caster)':    ['hood', ['#5a3a6a', '#3a2446', null, '#2e1e3a', '#b07ad8', '#e8b84a']],
    'corrupted guard':      ['helm', ['#2e5a8a', '#1e3a5a', null, '#1e2a3a', '#d6a23f', '#e03a2a']],
    'thief':                ['cap',  ['#3a3226', '#241e16', null, '#1a1a1a', '#c8c8d0']],
    'luke simitar':         ['long', ['#8a2a2a', '#5a1a1a', null, '#2a1a10', '#e8e8f0']],
    'jet set':              ['cap',  ['#1a1a2a', '#0e0e18', null, '#e8e8f0', '#e8b84a']],
    'penumbra':             ['hood', ['#2a2232', '#16121c', '#9a8aa8', '#0e0a12', '#7a5ab8', '#b07ad8']],
    'aelita braum':         ['long', ['#7a2a5a', '#4a1a3a', null, '#e8c060', '#e8b84a']],
    'aelita braum grunt 1': ['helm', ['#7a2a5a', '#4a1a3a', null, '#3a2a30', '#a0a0aa']],
    'aelita braum grunt 2': ['cap',  ['#7a2a5a', '#4a1a3a', null, '#3a2a30', '#a0a0aa']],
    'geopolitical':         ['helm', ['#2a6a4a', '#1a4a32', null, '#1a2a22', '#e8b84a', '#e03a2a']],
    'stratosphere':         ['long', ['#3a7ac0', '#24508a', null, '#e8f0ff', '#e8f0ff', '#3a7ac0']],
    'rogues':               ['cap',  ['#5a4a3a', '#3a2e24', null, '#2a2a2a', '#c8c8d0']],
    'infinite':             ['hood', ['#1a1a1a', '#0a0a0a', '#c8c0d8', '#e8b84a', '#e8b84a', '#4fc0e0']],
    'regicide':             ['helm', ['#6a1a1a', '#3a0a0a', null, '#1a0a0a', '#e8b84a', '#ff3b2a']],
    'stentor dog':          ['cap',  ['#8a6a3a', '#5a4424', '#b08a5a', '#5a4424', '#3a2a1a']],
    'catastrophe':          ['cap',  ['#4a2a2a', '#2a1414', '#8a5a4a', '#1a0a0a', '#ff3b2a']],
    'transmogar':           ['helm', ['#2a2a32', '#121218', '#d8d8e0', '#08080a', '#a01a2a']],
    'ogre 2':               ['cap',  ['#5a7a3a', '#3a5a24', '#8aa86a', '#2a3a1a', '#e8b84a']],
    'vampire man 1':        ['long', ['#2a1a2a', '#140a14', '#e0d8e8', '#1a0a12', '#c81a2a', '#ff3b2a']],
    'zaza':                 ['long', ['#3a8a3a', '#245a24', null, '#1a1a1a', '#e8e040']],
    'zaza goon':            ['cap',  ['#3a8a3a', '#245a24', null, '#1a1a1a', '#e8e040']],
  };
  window.NPC_ART = {
    sena:   folkSprite('long', ['#2c4a8c', '#1e3466', null, '#e8c060', '#ffffff']),
    snoopo: folkSprite('cap',  ['#d6a23f', '#a07a2a', null, '#3a2a1a', '#8a2a1a']),
    euler:  folkSprite('long', ['#1f5a32', '#123a20', null, '#8a8a8a', '#e8b84a']),
    wuscas: folkSprite('cap',  ['#6a2a2a', '#3a1a1a', null, '#1a1a1a', '#e8b84a']),
    lucia:  folkSprite('long', ['#a04a8a', '#6a2a5a', null, '#c8642a', '#f0e0f0']),
  };
  window.SPRITES = Object.fromEntries(Object.entries(SPRITE_ROWS).map(([k, rows]) => [k, sprite(rows)]));
  window.MONSTER_ART = Object.fromEntries(Object.entries(MONSTER_ROWS).map(([k, rows]) => [k, sprite(rows.map(r => r.padEnd(16, '.').slice(0, 16)))]));
  for (const [k, [shape, c]] of Object.entries(CAST)) MONSTER_ART[k] = folkSprite(shape, c);
  // The Divination Horse gets its own head.
  NPC_ART.horse = sprite(['................', '.......kk.......', '......kffk......', '.....kffffkk....', '....kfffffffk...', '...kffeYffffFk..', '...kffffffffFFk.', '..kfffffffffFFk.', '..kffffkkfffFk..', '..kfffk..kffFk..', '...kkk...kfFFk..', '.........kfFFk..', '.........kfFk...', '........kffFk...', '........kfFFk...', '........kkkkk...']);
  // Icons from the Retro Dice kit (art/icons) win over the drawn sprites.
  const KIT_ICONS = { heart: 'heart', swords: 'double_sword', sword: 'sword', shield: 'steel_shield', bow: 'bow', recruit: 'recruit', star: 'gold_star', leaf: 'autumn_leaf' };
  const kit = name => KIT_ICONS[name] && typeof art === 'function' ? art(`art/icons/${KIT_ICONS[name]}.png`) : null;
  window.icon = (name, cls = '') => `<img class="px ${cls}" src="${kit(name) || SPRITES[name] || SPRITES.question}" alt="">`;

  // ---------- painted-in-code pixel scenes ----------
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  const px = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

  // Dungeon wall behind the monsters: big stone blocks, mortar, moss.
  function stoneWall() {
    const [c, g] = canvas(96, 96);
    px(g, 0, 0, 96, 96, '#1b1a1f');
    for (let row = 0; row < 8; row++) {
      const off = row % 2 ? 8 : 0;
      for (let col = -1; col < 6; col++) {
        const x = col * 16 + off + 1, y = row * 12 + 1;
        const v = Math.floor(rnd(52, 72));
        px(g, x, y, 14, 10, `rgb(${v},${v - 2},${v + 6})`);
        px(g, x, y, 14, 1, `rgba(255,255,255,0.08)`);
        px(g, x, y + 9, 14, 1, `rgba(0,0,0,0.35)`);
        for (let n = 0; n < 6; n++) px(g, x + Math.floor(rnd(0, 13)), y + Math.floor(rnd(1, 9)), 1, 1, `rgba(0,0,0,${rnd(0.1, 0.3)})`);
        if (Math.random() < 0.15) px(g, x + Math.floor(rnd(0, 10)), y + 8, Math.floor(rnd(2, 5)), 2, '#3d5a2a');
      }
    }
    return c.toDataURL();
  }

  // The arena painted inside the dice tray: green hall, pillars, two red banners, rubble, grass.
  function arena() {
    const [c, g] = canvas(200, 70);
    px(g, 0, 0, 200, 70, '#1f3a2c');
    for (let y = 0; y < 56; y += 6) for (let x = (y / 6) % 2 ? 0 : 6; x < 200; x += 12) {
      px(g, x, y, 11, 5, `rgb(${Math.floor(rnd(30, 40))},${Math.floor(rnd(58, 70))},${Math.floor(rnd(44, 52))})`);
    }
    px(g, 0, 0, 200, 4, '#5a3a22'); px(g, 0, 3, 200, 1, '#2a1a0e');
    for (const x of [66, 133]) { px(g, x, 4, 3, 52, '#16291f'); px(g, x + 3, 4, 1, 52, '#2c4a38'); }
    for (const x of [26, 160]) {
      px(g, x - 3, 7, 20, 2, '#3a2412');
      px(g, x, 9, 14, 22, '#a8302a'); px(g, x, 9, 2, 22, '#7a1f1a');
      for (let k = 0; k < 14; k += 3) px(g, x + k, 31, 2, 2 + (k % 2) * 2, '#a8302a');
      for (let k = 0; k < 8; k++) { px(g, x + 3 + k, 14 + k, 2, 1, '#e07a5a'); px(g, x + 10 - k, 14 + k, 2, 1, '#e07a5a'); }
    }
    for (const [x, w] of [[4, 20], [20, 12], [168, 16], [182, 14]]) {
      const h = Math.floor(rnd(6, 12));
      px(g, x, 56 - h, w, h, '#5a5a66'); px(g, x, 56 - h, w, 1, '#8a8a96'); px(g, x + w - 2, 56 - h, 2, h, '#3a3a44');
    }
    px(g, 0, 56, 200, 14, '#3a5a24');
    for (let x = 0; x < 200; x += 2) px(g, x, 55 - Math.floor(rnd(0, 3)), 1, 3, Math.random() < 0.5 ? '#5a8a34' : '#4a7a2a');
    for (let n = 0; n < 120; n++) px(g, Math.floor(rnd(0, 200)), Math.floor(rnd(57, 70)), 1, 1, Math.random() < 0.5 ? '#2e4a1c' : '#6a9a3a');
    return c.toDataURL();
  }

  // Title screen: sunset, mountains, a castle on a hill, pines.
  function castleScene() {
    const [c, g] = canvas(120, 170);
    const sky = ['#2a1e4a', '#3a2656', '#55305e', '#7a3a5e', '#a24a52', '#c8643e', '#e0903e'];
    sky.forEach((col, i) => px(g, 0, i * 14, 120, 14, col));
    for (let i = 1; i < sky.length; i++) for (let x = 0; x < 120; x += 2) px(g, x + (i % 2), i * 14 - 1, 1, 1, sky[i]); // dither the bands
    for (let n = 0; n < 30; n++) px(g, Math.floor(rnd(0, 120)), Math.floor(rnd(0, 40)), 1, 1, '#e8dcff');
    g.fillStyle = '#f0b060'; g.beginPath(); g.arc(92, 88, 9, 0, 6.3); g.fill();
    const ridge = (base, amp, col, seed) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 170); for (let x = 0; x <= 120; x += 4) g.lineTo(x, base - Math.abs(Math.sin(x * 0.05 + seed)) * amp - Math.sin(x * 0.17 + seed) * amp * 0.3); g.lineTo(120, 170); g.fill(); };
    ridge(104, 18, '#3a2448', 1); ridge(116, 12, '#2a1c38', 3);
    g.fillStyle = '#1e1628'; g.beginPath(); g.moveTo(10, 170); g.quadraticCurveTo(50, 104, 95, 130); g.lineTo(120, 170); g.fill();
    // castle
    const K = '#151020';
    px(g, 34, 86, 40, 30, K);
    for (const [x, w, h] of [[30, 8, 44], [46, 10, 52], [62, 8, 46], [72, 7, 36]]) {
      px(g, x, 116 - h, w, h, K);
      for (let b = 0; b < w; b += 2) px(g, x + b, 115 - h, 1, 2, K);
      g.fillStyle = K; g.beginPath(); g.moveTo(x - 1, 117 - h); g.lineTo(x + w / 2, 104 - h); g.lineTo(x + w + 1, 117 - h); g.fill();
    }
    for (const [x, y] of [[33, 80], [50, 72], [50, 84], [65, 80], [40, 98], [56, 98], [74, 92]]) px(g, x, y, 2, 3, '#f8c060');
    for (let n = 0; n < 40; n++) { const x = Math.floor(rnd(0, 120)), y = Math.floor(rnd(132, 168)), h = Math.floor(rnd(8, 16)); g.fillStyle = Math.random() < 0.5 ? '#122018' : '#0e1812'; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + 4, y); g.lineTo(x - 4, y); g.fill(); }
    return c.toDataURL();
  }

  // Act map: grass, trees, a cliff edge at the bottom.
  function mapScene() {
    const [c, g] = canvas(120, 100);
    px(g, 0, 0, 120, 100, '#3f6a2c');
    for (let n = 0; n < 500; n++) px(g, Math.floor(rnd(0, 120)), Math.floor(rnd(0, 100)), 1, 1, ['#4a7a34', '#355e24', '#58883c'][n % 3]);
    for (let n = 0; n < 30; n++) {
      const x = rnd(0, 120), y = rnd(0, 70), r = rnd(3, 6);
      g.fillStyle = '#1e3a1a'; g.beginPath(); g.arc(x, y + 1, r, 0, 6.3); g.fill();
      g.fillStyle = '#2a4e22'; g.beginPath(); g.arc(x, y, r - 1, 0, 6.3); g.fill();
      px(g, Math.floor(x - 1), Math.floor(y - r + 2), 2, 1, '#4a7a34');
    }
    g.fillStyle = '#5a4a3e'; g.beginPath(); g.moveTo(0, 100); for (let x = 0; x <= 120; x += 6) g.lineTo(x, 84 + Math.sin(x * 0.2) * 3 + rnd(-1, 1)); g.lineTo(120, 100); g.fill();
    for (let n = 0; n < 60; n++) px(g, Math.floor(rnd(0, 120)), Math.floor(rnd(88, 100)), Math.floor(rnd(1, 4)), 1, Math.random() < 0.5 ? '#3a2e26' : '#7a6a5a');
    return c.toDataURL();
  }

  // LadTown: dusk over a street of houses with green roofs (the Green Tops), lit windows, cobbles.
  function townWall() {
    const [c, g] = canvas(240, 120);
    const sky = ['#1e1a3a', '#2a2048', '#3a2a56', '#563058', '#7a3a52', '#a04a46'];
    sky.forEach((col, i) => px(g, 0, i * 10, 240, 10, col));
    for (let i = 1; i < sky.length; i++) for (let x = 0; x < 240; x += 2) px(g, x + (i % 2), i * 10 - 1, 1, 1, sky[i]);
    for (let n = 0; n < 40; n++) px(g, Math.floor(rnd(0, 240)), Math.floor(rnd(0, 30)), 1, 1, '#e8dcff');
    // far rooftops
    g.fillStyle = '#241a30';
    for (let x = 0; x < 240; x += 14) { const h = rnd(18, 34); g.fillRect(x, 70 - h, 13, h + 50); g.beginPath(); g.moveTo(x - 1, 70 - h); g.lineTo(x + 6.5, 62 - h); g.lineTo(x + 14, 70 - h); g.fill(); }
    // near houses with green tops
    const walls = ['#8a6a4a', '#9a7a52', '#7a5a3e', '#a08060'];
    for (let x = -6, i = 0; x < 240; x += 40, i++) {
      const w = 36, top = 58 + (i % 2) * 6;
      px(g, x, top, w, 120 - top, walls[i % walls.length]);
      for (let y = top + 4; y < 120; y += 5) px(g, x, y, w, 1, 'rgba(0,0,0,0.12)');
      px(g, x + w - 3, top, 3, 120 - top, 'rgba(0,0,0,0.25)');
      g.fillStyle = '#1f6a32'; g.beginPath(); g.moveTo(x - 4, top + 1); g.lineTo(x + w / 2, top - 20); g.lineTo(x + w + 4, top + 1); g.fill();
      g.fillStyle = '#2f8a44'; g.beginPath(); g.moveTo(x - 2, top - 1); g.lineTo(x + w / 2, top - 18); g.lineTo(x + w / 2, top - 1); g.fill();
      for (let k = 0; k < 6; k++) px(g, x + 2 + k * 6, top - 2 - (k < 3 ? k * 5 : (5 - k) * 5), 5, 1, '#123a1c');
      for (const wx of [6, 22]) { px(g, x + wx, top + 12, 8, 9, '#2a1a0e'); px(g, x + wx + 1, top + 13, 6, 7, Math.random() < 0.7 ? '#f8c060' : '#3a2a1a'); px(g, x + wx + 4, top + 13, 1, 7, '#2a1a0e'); }
      px(g, x + 14, 102, 9, 18, '#3a2414');
    }
    // street
    px(g, 0, 112, 240, 8, '#4a4450');
    for (let x = 0; x < 240; x += 6) px(g, x + (x % 12 ? 0 : 3), 114, 4, 2, '#5e5866');
    return c.toDataURL();
  }
  // LadTown map: cobbled streets between green-roofed blocks.
  function townMap() {
    const [c, g] = canvas(120, 100);
    px(g, 0, 0, 120, 100, '#5a5560');
    for (let n = 0; n < 700; n++) px(g, Math.floor(rnd(0, 120)), Math.floor(rnd(0, 100)), 1, 1, ['#646070', '#4e4a56', '#6e6a78'][n % 3]);
    for (let n = 0; n < 22; n++) {
      const x = Math.floor(rnd(0, 112)), y = Math.floor(rnd(0, 92)), w = Math.floor(rnd(8, 14)), h = Math.floor(rnd(6, 10));
      px(g, x + 1, y + 1, w, h, 'rgba(0,0,0,0.35)');
      px(g, x, y, w, h, '#2f7a40'); px(g, x, y, w, 1, '#4aa060'); px(g, x, y + Math.floor(h / 2), w, 1, '#1f5a2c');
    }
    for (let n = 0; n < 14; n++) { const x = rnd(0, 120), y = rnd(0, 100); g.fillStyle = '#2a4e22'; g.beginPath(); g.arc(x, y, 2.5, 0, 6.3); g.fill(); }
    return c.toDataURL();
  }

  try {
    const root = document.documentElement.style;
    root.setProperty('--wood', `url(${wood()})`);
    root.setProperty('--felt-img', `url(${felt()})`);
    root.setProperty('--heart-full', heart('#ff3b3b', '#ffffff', '#14060a', '#b0141e'));
    root.setProperty('--heart-empty', heart('#3b2a2e', null, '#0a0305', '#2a1c20'));
    root.setProperty('--heart-threat', heart('#ffa035', '#fff3c0', '#2a1004', '#d0601a'));
    root.setProperty('--heart-burn', heart('#ff6a14', '#fff27a', '#2a0800', '#c42a08'));
    root.setProperty('--heart-poison', heart('#7ad04a', '#e8ffc0', '#0a1a04', '#3a8020'));
    root.setProperty('--shield-full', heart('#5a9ae8', '#e8f4ff', '#08142a', '#2a5aa0', SHIELD_ROWS));
    root.setProperty('--shield-warded', heart('#b070f0', '#f4e8ff', '#160828', '#6a30a8', SHIELD_ROWS));
    root.setProperty('--shield-threat', heart('#ffa035', '#fff3c0', '#2a1004', '#d0601a', SHIELD_ROWS));
    root.setProperty('--stone', `url(${stoneWall()})`);
    root.setProperty('--arena', `url(${arena()})`);
    root.setProperty('--castle', `url(${castleScene()})`);
    root.setProperty('--mapbg', `url(${mapScene()})`);
    root.setProperty('--town', `url(${townWall()})`);
    root.setProperty('--townmap', `url(${townMap()})`);
    for (const [k, v] of Object.entries(SPRITES)) root.setProperty(`--sp-${k}`, `url("${v}")`);
  } catch (e) { /* plain colors are the fallback */ }
})();
