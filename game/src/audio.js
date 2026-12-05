// Sound, synthesized live with WebAudio — no audio files, nothing fetched. A short blip
// for a scan, a two-note chime for a discovery, a low sweep for a slingshot, a thud for a
// rock hit. The context is created on the first user gesture, so it never blocks the
// title screen or the screenshot scenes.

export function createAudio() {
  let context = null;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const ctx = ensure();
    if (ctx === null) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  return {
    unlock() { ensure(); },
    scan() { tone(880, 0.12, 'sine', 0.08); },
    discover() { tone(523, 0.14, 'sine', 0.09); setTimeout(() => tone(784, 0.2, 'sine', 0.09), 90); },
    slingshot() { tone(180, 0.45, 'sawtooth', 0.05, 720); },
    dock() { tone(392, 0.12, 'triangle', 0.09); setTimeout(() => tone(523, 0.18, 'triangle', 0.09), 80); },
    hit() { tone(120, 0.18, 'square', 0.07, 60); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'sine', 0.09), i * 110)); },
  };
}
