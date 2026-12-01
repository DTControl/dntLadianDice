// LadianDice — table textures, drawn once at startup (no image files needed).
// Wood planks for the table, fine fibre noise for the tray felt. Both tile seamlessly.

(() => {
  const rnd = (a, b) => a + Math.random() * (b - a);

  function wood() {
    const W = 512, H = 512, planks = 4, ph = H / planks;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const tones = [[86, 54, 31], [76, 47, 27], [94, 60, 35], [70, 43, 25]];
    for (let p = 0; p < planks; p++) {
      const [r, gr, b] = tones[p];
      const y = p * ph;
      const grad = g.createLinearGradient(0, y, 0, y + ph);
      grad.addColorStop(0, `rgb(${r + 8},${gr + 5},${b + 3})`);
      grad.addColorStop(1, `rgb(${r - 8},${gr - 6},${b - 4})`);
      g.fillStyle = grad;
      g.fillRect(0, y, W, ph);
      // grain: wavy lines whose period divides the width, so the tile wraps without a seam
      for (let i = 0; i < 90; i++) {
        const y0 = y + rnd(0, ph), amp = rnd(0.5, 3.5), k = 1 + Math.floor(rnd(0, 3)), off = rnd(0, 6.28);
        const dark = Math.random() < 0.6;
        g.strokeStyle = dark ? `rgba(30,16,6,${rnd(0.08, 0.22)})` : `rgba(170,120,70,${rnd(0.05, 0.14)})`;
        g.lineWidth = rnd(0.4, 1.8);
        g.beginPath();
        for (let x = 0; x <= W; x += 4) {
          const yy = Math.min(y + ph - 1, Math.max(y + 1, y0 + Math.sin((x / W) * 6.283 * k + off) * amp));
          x ? g.lineTo(x, yy) : g.moveTo(x, yy);
        }
        g.stroke();
      }
      // a knot now and then
      if (Math.random() < 0.6) {
        const kx = rnd(40, W - 40), ky = y + rnd(ph * 0.3, ph * 0.7);
        for (let rr = 14; rr > 1; rr -= 2.5) {
          g.strokeStyle = `rgba(35,18,8,${0.12 + (14 - rr) * 0.02})`;
          g.lineWidth = 1.2;
          g.beginPath(); g.ellipse(kx, ky, rr * 1.8, rr * 0.7, 0, 0, 6.283); g.stroke();
        }
      }
      // plank seams
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, y, W, 2);
      g.fillStyle = 'rgba(255,220,170,0.07)'; g.fillRect(0, y + 2, W, 1);
      const jx = Math.floor(rnd(30, W - 30));
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(jx, y, 2, ph);
    }
    noise(g, W, H, 12);
    return c.toDataURL('image/jpeg', 0.82);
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
  } catch (e) { /* plain colors are the fallback */ }
})();
