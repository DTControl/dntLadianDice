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
  // a held tone with a soft attack (pads, stings). type: sine | triangle | square | sawtooth
  function tone(freq, dur, vol, type = 'triangle', glideTo, delay = 0) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.08, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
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
    // ---- intro cinematics (book burst, act comic) ----
    voidDrone() { tone(41, 4.5, 0.32, 'sine', 39); tone(61.5, 4.5, 0.12, 'sawtooth', 58); tone(82, 4, 0.05, 'triangle', 92, 1.2); noise(4, 180, 0.7, 0.08, 'lowpass', 90); },
    heartbeat() { thump(70, 35, 0.22, 0.6); setTimeout(() => thump(60, 30, 0.28, 0.45), 230); buzz([40, 180, 50]); },
    rumble() { noise(1.1, 120, 0.6, 0.35, 'lowpass', 400); tone(46, 1.1, 0.25, 'sawtooth', 92); noise(1.1, 900, 1.5, 0.12, 'bandpass', 4200); },
    typeBlip() { tone(520 + Math.random() * 60, 0.035, 0.05, 'square'); },
    bookRise() { noise(1.4, 400, 1.2, 0.16, 'bandpass', 4200); tone(110, 1.6, 0.12, 'sawtooth', 220); tone(165, 1.6, 0.06, 'triangle', 330); },
    bookShake() { for (let i = 0; i < 6; i++) setTimeout(() => thump(90 + i * 20, 50, 0.08, 0.15 + i * 0.04), i * 90); },
    bookBurst() { thump(120, 28, 1.1, 0.8); noise(1.2, 1800, 0.5, 0.45, 'lowpass', 200); noise(1.6, 3500, 2.5, 0.22, 'bandpass', 1500); buzz([80, 40, 140]); },
    paper() { for (let i = 0; i < 7; i++) setTimeout(() => noise(0.12, 2500 + Math.random() * 2500, 3, 0.1), i * 70 + Math.random() * 40); },
    huh() { tone(392, 0.16, 0.12, 'square', 520); tone(523, 0.3, 0.12, 'square', 300, 0.16); }, // the "what?!" blip
    panel() { noise(0.25, 700, 0.8, 0.28, 'bandpass', 3000); thump(180, 60, 0.15, 0.35); },
    shock() { tone(880, 0.5, 0.1, 'sawtooth', 1320); tone(1320, 0.5, 0.06, 'square', 1760); noise(0.4, 5000, 4, 0.12); },
    begins() { tone(55, 2.2, 0.35, 'sawtooth', 52); tone(82, 2.2, 0.18, 'triangle'); thump(70, 30, 0.8, 0.6); },
    whiteout() { noise(1.0, 2000, 1, 0.12, 'highpass'); [523, 659, 784, 1047].forEach((f, i) => tone(f, 1.6, 0.09, 'triangle', null, i * 0.12)); },
    actTitle() { thump(100, 40, 0.6, 0.5); [262, 392, 523].forEach(f => tone(f, 1.8, 0.1, 'sawtooth')); },
    // summon: a rising shimmer, then a bright chime on the reveal (higher and longer for a special)
    summon() { noise(1.2, 900, 1.5, 0.18, 'bandpass', 5200); [523, 659, 784].forEach((f, i) => setTimeout(() => thump(f, f * 1.01, 0.5, 0.12), i * 180)); },
    reveal(special) { const fs = special ? [784, 988, 1175, 1568] : [659, 988]; fs.forEach((f, i) => setTimeout(() => thump(f, f, special ? 0.9 : 0.6, 0.18), i * 90)); thump(110, 40, 0.4, 0.5); buzz(special ? [40, 50, 40, 50, 120] : [30, 40, 60]); },
  };
})();
