// soundEngine.js — every sound is synthesized live with WebAudio: engine pitch follows
// speed and load (a heavy kart sounds heavier), crates thump onto the stack, a drop is
// a wooden clatter into a boost whoosh, and the tower creaks as tip risk climbs.
// No audio files, nothing to load, muted until the first key or click.

export function createSound() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 720;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function blip(freq, seconds, type = 'square', gain = 0.12, slideTo = null) {
    if (muted || !ensure()) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  return {
    unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    get muted() { return muted; },
    engine(speedRatio, load, racing) {
      if (!ctx || muted) return;
      const target = racing ? 0.028 + speedRatio * 0.03 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.09);
      engineOsc.frequency.setTargetAtTime(52 + speedRatio * 138 - load * 2.2, ctx.currentTime, 0.07);
    },
    pickup(load) { blip(190 + load * 26, 0.14, 'triangle', 0.2, 120); blip(660 + load * 40, 0.1, 'square', 0.07); },
    gyro() { blip(880, 0.22, 'sine', 0.14, 1320); },
    drop() { blip(320, 0.3, 'sawtooth', 0.13, 980); blip(140, 0.16, 'triangle', 0.18, 80); },
    pad() { blip(520, 0.26, 'sawtooth', 0.1, 1240); },
    driftReady() { blip(1175, 0.12, 'square', 0.08); },
    creak(risk) { if (risk > 78) blip(96 + Math.random() * 40, 0.09, 'triangle', 0.06); },
    tip() { blip(420, 0.5, 'sawtooth', 0.16, 70); },
    hit() { blip(150, 0.24, 'square', 0.18, 60); },
    count(final) { blip(final ? 880 : 440, final ? 0.42 : 0.18, 'square', 0.14); },
    finish(win) {
      const notes = win ? [523, 659, 784, 1047] : [392, 370, 349, 311];
      notes.forEach((n, i) => setTimeout(() => blip(n, 0.3, 'triangle', 0.15), i * 150));
    },
    click() { blip(700, 0.06, 'square', 0.06); },
  };
}
