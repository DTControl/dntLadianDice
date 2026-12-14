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
  // a deep cinematic hit: sine that falls in pitch plus a short click on top
  function boom(freq, dur, vol) {
    const c = ac(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq * 2.2, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.08); o.frequency.exponentialRampToValueAtTime(freq * 0.55, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
    thump(240, 80, 0.05, vol * 0.25);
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
    // ---- intro cinematics: low, heavy, serious ----
    voidDrone() { tone(36, 6, 0.4, 'sine', 33); tone(54, 6, 0.14, 'sawtooth', 51); noise(6, 140, 0.7, 0.1, 'lowpass', 70); },
    heartbeat() { boom(62, 0.5, 0.95); setTimeout(() => boom(52, 0.6, 0.75), 260); buzz([50, 200, 60]); },
    rumble() { noise(1.8, 110, 0.6, 0.45, 'lowpass', 260); tone(38, 1.8, 0.35, 'sawtooth', 70); },
    typeBlip() { tone(180 + Math.random() * 20, 0.05, 0.07, 'triangle'); thump(120, 70, 0.04, 0.08); },
    bookBurst() { boom(80, 2.2, 1); noise(2.2, 900, 0.5, 0.5, 'lowpass', 90); noise(1.5, 2600, 1.5, 0.12, 'bandpass', 700); buzz([100, 50, 180]); },
    paper() { for (let i = 0; i < 6; i++) setTimeout(() => noise(0.18, 1400 + Math.random() * 1200, 2, 0.08), i * 110 + Math.random() * 60); },
    panel() { boom(90, 0.7, 0.75); noise(0.35, 300, 0.8, 0.22, 'lowpass', 100); },
    shock() { boom(70, 0.9, 0.8); tone(73, 1.4, 0.18, 'sawtooth', 69); tone(110, 1.4, 0.1, 'sawtooth', 104); },
    begins() { boom(48, 3, 1); tone(41, 3.2, 0.3, 'sawtooth', 39); tone(61.7, 3.2, 0.14, 'triangle'); },
    whiteout() { noise(1.4, 700, 0.7, 0.14, 'lowpass', 4000); tone(98, 1.8, 0.12, 'triangle', 196); },
    actTitle() { boom(55, 2.2, 0.9); [131, 196, 247, 330].forEach((f, i) => tone(f, 3.2, 0.07, 'triangle', null, 0.15 + i * 0.12)); },
    ribbon() { noise(0.5, 900, 0.8, 0.12, 'bandpass', 2400); },
    // summon: a rising shimmer, then a bright chime on the reveal (higher and longer for a special)
    summon() { noise(1.2, 900, 1.5, 0.18, 'bandpass', 5200); [523, 659, 784].forEach((f, i) => setTimeout(() => thump(f, f * 1.01, 0.5, 0.12), i * 180)); },
    // board assembly: a bubbly pop that climbs a little with each layer
    pop(i = 0) { const f = 420 * Math.pow(1.122, i); tone(f, 0.13, 0.14, 'sine', f * 1.7); thump(f * 0.5, f * 0.3, 0.06, 0.12); noise(0.05, 2600, 2, 0.05); },
    poison() { noise(0.12, 4200, 6, 0.12); for (let i = 0; i < 5; i++) tone(220 + Math.random() * 180, 0.09, 0.06, 'sine', 520 + Math.random() * 200, 0.08 + i * 0.07); noise(0.7, 500, 0.7, 0.12, 'lowpass', 160); },
    chomp() { thump(180, 60, 0.12, 0.6); noise(0.08, 1800, 1.5, 0.3); setTimeout(() => { thump(150, 50, 0.1, 0.5); noise(0.06, 1400, 1.5, 0.25); }, 110); buzz([30, 60, 40]); },
    // v162 (user, Dec 14): sounds for the new heal / shield / big-hit effects
    heal() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 0.07, 'sine', f * 1.01, i * 0.06)); },
    shield() { tone(880, 0.22, 0.06, 'triangle', 1320); thump(420, 260, 0.1, 0.18); noise(0.1, 5200, 4, 0.08); },
    shatter() { noise(0.25, 4200, 3, 0.25); [1760, 1320, 990].forEach((f, i) => tone(f, 0.12, 0.05, 'square', f * 0.7, i * 0.04)); },
    crit() { boom(70, 0.45, 0.6); noise(0.18, 900, 0.8, 0.35); buzz([20, 30, 60]); },
    reveal(special) { const fs = special ? [784, 988, 1175, 1568] : [659, 988]; fs.forEach((f, i) => setTimeout(() => thump(f, f, special ? 0.9 : 0.6, 0.18), i * 90)); thump(110, 40, 0.4, 0.5); buzz(special ? [40, 50, 40, 50, 120] : [30, 40, 60]); },
  };
})();
