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

  // 7x6 pixel heart for HP.
  function heart(fill, shine) {
    const rows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
    let rects = '';
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') rects += `<rect x='${x}' y='${y}' width='1' height='1'/>`; }));
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 7 6' shape-rendering='crispEdges'><g fill='${fill}'>${rects}</g>${shine ? `<rect x='1' y='1' width='1' height='1' fill='${shine}'/>` : ''}</svg>`;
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

  try {
    const root = document.documentElement.style;
    root.setProperty('--wood', `url(${wood()})`);
    root.setProperty('--felt-img', `url(${felt()})`);
    root.setProperty('--heart-full', heart('#e0443a', '#ffb8a8'));
    root.setProperty('--heart-empty', heart('#3a2420'));
  } catch (e) { /* plain colors are the fallback */ }
})();
