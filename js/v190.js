// v190. Presentation only. Frames are horizontal 64px cells at 20 fps.
// Load with ?combatFx=off or ?combatFx=ice,shock to compare families.
const combatFx = (() => {
  const filter = new URLSearchParams(location.search).get('combatFx')?.split(',');
  const families = {
    shock: ['charge', 'link', 'contact'],
    ice: ['fissure', 'steam', 'ignition', 'shards'],
    doom: ['seal', 'skull', 'verdict'],
    bleed: ['cut', 'ruby'],
  };
  const speed = () => Math.sqrt(Tray.speed || 1);
  const sprites = new Map(), ready = new Set(), pending = new Map();
  const url = key => art('art/fx/ladian/' + key + '.png');
  for (const [family, parts] of Object.entries(families)) {
    if (filter && !filter.includes(family)) continue;
    const sheets = [...parts, 'apply', 'idle', 'badge'].map(part => {
      const key = family + '-' + part, image = new Image();
      image.src = url(key);
      sprites.set(key, image);
      return image.decode().then(() => {
        if (part !== 'badge' && (image.naturalHeight !== 64 || image.naturalWidth % 64)) throw Error(key);
      });
    });
    Promise.all(sheets).then(() => ready.add(family)).catch(() => console.warn('Using default FX for', family));
  }
  const enabled = type => ready.has(type) && fxOn() && !document.hidden;
  const replaceIdle = key => (key === 'bleed' || key === 'shock') && enabled(key);
  const familyOf = k => k === 'freeze' ? 'ice' : k;
  const badge = k => ready.has(familyOf(k)) ?
    '<img class="combat-badge" alt="" src="' + url(familyOf(k) + '-badge') + '">' : '';

  // One persistent edge detail per slab. Keep the existing status labels and counters.
  function idle(keys, phase) {
    const k = ['doom', 'freeze', 'shock', 'bleed'].find(key => keys.has(key) && enabled(familyOf(key)));
    if (!k) return '';
    const src = url(familyOf(k) + '-idle');
    return '<i aria-hidden="true" class="sx combat-idle" style="' + phase + ';background-image:url(' + src + ')"></i>';
  }

  const delayed = new Set();
  let active = [], raf = 0, last = -Infinity;
  function rect(id) {
    const el = slabOf(id);
    return el && el.offsetWidth ? pageRect(el) : null;
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    for (const part of active) part.canvas.remove();
    active = [];
    for (const timer of delayed) clearTimeout(timer);
    delayed.clear();
    pending.clear();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  function animate(now) {
    if (!fxOn() || ['won', 'lost', 'reward', 'formation', 'victory'].includes(state.phase)) return stop();
    if (now - last < 30) { raf = requestAnimationFrame(animate); return; }
    last = now;
    const bounds = new Map();
    function box(id) {
      if (!bounds.has(id)) bounds.set(id, rect(id));
      return bounds.get(id);
    }
    active = active.filter(part => {
      const { canvas, image, id, to, start } = part;
      const frame = Math.floor((now - start) / part.frameMs);
      if (frame < 0) return true;
      if (frame >= image.naturalWidth / 64) { canvas.remove(); return false; }
      // Hold the final geometry if a KO removes the unit during playback.
      const a = part.a = box(id) || part.a;
      if (!a) return true;
      const b = to != null ? (part.b = box(to) || part.b) : null;
      if (to != null && !b) return true;
      const x = a.left + a.width / 2, y = a.top + a.height / 2;
      const size = Math.min(128, Math.min(a.width, a.height) * 1.14);
      const dx = b ? b.left + b.width / 2 - x : size, dy = b ? b.top + b.height / 2 - y : 0;
      const w = Math.hypot(dx, dy);
      canvas.style.transform = 'translate(' + (x + (b ? dx / 2 : 0) - 32) + 'px,' +
        (y + (b ? dy / 2 : 0) - 32) + 'px) rotate(' + Math.atan2(dy, dx) +
        'rad) scale(' + w / 64 + ',' + size / 64 + ')';
      if (part.frame !== frame) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, 64, 64);
        ctx.drawImage(image, 64 * frame, 0, 64, 64, 0, 0, 64, 64);
        part.frame = frame;
      }
      return true;
    });
    raf = active.length ? requestAnimationFrame(animate) : 0;
  }
  function play(key, id, delay = 0, to = null) {
    // AoE can apply Thunder to the same neighbor several times in one render.
    const now = performance.now();
    if (active.some(p => p.key === key && p.id === id && p.to === to && now - p.start < 45)) return;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    canvas.className = 'fx combat-strip';
    canvas.dataset.strip = key;
    canvas.setAttribute('aria-hidden', 'true');
    fxLayer().appendChild(canvas);
    active.push({ canvas, key, id, to, start: now + delay / speed(), frameMs: 50 / speed(), image: sprites.get(key), a: rect(id), b: to != null && rect(to) });
    if (!raf) raf = requestAnimationFrame(animate);
  }
  function apply(type, id) {
    if (!enabled(type)) return false;
    play(type + '-apply', id);
    return true;
  }
  function spread(source, ids) {
    if (!enabled('shock') || !ids.length) return;
    play('shock-charge', source);
    ids.forEach((id, i) => {
      play('shock-link', source, 50 * i, id);
      play('shock-contact', id, 100 + 50 * i);
    });
  }
  // Pair the visual cue with the next HP diff. Never infer an expiry from doom === 0.
  const timings = { ice: [0, 300, 300, 200], doom: [0, 50, 500], bleed: [0, 100] };
  function trigger(type, id) {
    if (!enabled(type)) return false;
    families[type].forEach((part, i) => play(type + '-' + part, id, timings[type][i]));
    pending.set(id, type);
    return true;
  }
  function impact(id, loss, shield, ko) {
    const type = pending.get(id);
    if (!type) return false;
    const r = rect(id) || active.find(p => p.id === id)?.a;
    if (!r) return false;
    const color = { ice: '#ffcb72', doom: '#efacff', bleed: '#ff7183' }[type];
    const show = () => fxNumber(rect(id) || r, '-' + loss, {
      color, glow: '#240f27', big: type === 'doom', small: type === 'bleed',
    });
    const delay = { ice: 300, bleed: 90, doom: 500 }[type];
    if (ko) show();
    else {
      const timer = setTimeout(() => {
        delayed.delete(timer);
        if (enabled(type)) show();
      }, delay / speed());
      delayed.add(timer);
    }
    if (shield > 0) fxNumber(r, '⛨-' + shield, { color: '#c8d4e6', glow: '#6a7a90', small: true, dx: -26, dy: 14 });
    if (ko) fxKO(r, color);
    Sfx.impact?.(type === 'ice' ? 'fire' : type, loss);
    return true;
  }
  return { apply, trigger, spread, impact, idle, badge, enabled, replaceIdle, stop, rendered: () => pending.clear() };
})();
