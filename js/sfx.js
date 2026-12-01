// LadianDice — little synthesized sounds (no audio files) and phone buzzes.
// Everything is made with WebAudio on the fly. Sound can be turned off in Settings.
const Sfx = (() => {
  let ctx = null;
  let on = true;
  try { on = localStorage.getItem('ld-sound') !== 'off'; } catch (e) {}
  const ac = () => {
    if (!on) return null;
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  // a burst of filtered noise: dice rattle, whoosh, scratch
  function noise(dur, freq, q, vol, type = 'bandpass', sweepTo) {
    const c = ac(); if (!c) return;
    const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, c.currentTime + dur);
    const g = c.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(c.destination); src.start();
  }
  // a pitched thump that drops: impacts
  function thump(from, to, dur, vol) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(from, c.currentTime); o.frequency.exponentialRampToValueAtTime(to, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
  }
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  return {
    get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem('ld-sound', on ? 'on' : 'off'); } catch (e) {} },
    roll() { thump(140, 45, 0.25, 0.5); noise(0.45, 2200, 0.8, 0.35); buzz([30, 40, 20]); },  // pressing Roll
    knock(v) { thump(220 + Math.random() * 80, 90, 0.07, 0.12 + v * 0.3); noise(0.05, 3500, 1.2, 0.08 + v * 0.15); },
    whoosh() { noise(0.28, 600, 0.7, 0.25, 'bandpass', 2600); },
    hit() { thump(160, 50, 0.18, 0.55); noise(0.12, 1200, 0.9, 0.3); buzz(25); },
    claw() { noise(0.22, 3000, 2, 0.35, 'bandpass', 900); thump(120, 40, 0.2, 0.45); buzz(40); },
    block() { thump(600, 300, 0.12, 0.25); },
    final() { thump(90, 30, 0.9, 0.6); noise(0.9, 300, 0.6, 0.25, 'lowpass', 80); buzz([60, 60, 120]); },
    select() { thump(520, 700, 0.06, 0.12); },
    cancel() { thump(400, 200, 0.12, 0.2); },
    // summon: a rising shimmer, then a bright chime on the reveal (higher and longer for a special)
    summon() { noise(1.2, 900, 1.5, 0.18, 'bandpass', 5200); [523, 659, 784].forEach((f, i) => setTimeout(() => thump(f, f * 1.01, 0.5, 0.12), i * 180)); },
    reveal(special) { const fs = special ? [784, 988, 1175, 1568] : [659, 988]; fs.forEach((f, i) => setTimeout(() => thump(f, f, special ? 0.9 : 0.6, 0.18), i * 90)); thump(110, 40, 0.4, 0.5); buzz(special ? [40, 50, 40, 50, 120] : [30, 40, 60]); },
  };
})();
