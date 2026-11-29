// audio.js — synth WebAudio, tanpa file suara.
// Semua bunyi dibuat dari osilator + noise buffer saat dibutuhkan.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = lowpass;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    hit(big) {
      noise(big ? 0.16 : 0.09, big ? 0.5 : 0.32, big ? 900 : 1400);
      tone(big ? 90 : 140, 0.12, 'sine', 0.4, 45);
    },
    block() { tone(1200, 0.06, 'square', 0.12, 700); noise(0.05, 0.15, 3000); },
    swing() { noise(0.08, 0.12, 2200); },
    throwBook() { tone(500, 0.14, 'sine', 0.18, 900); },
    jump() { tone(280, 0.12, 'sine', 0.12, 560); },
    ko() {
      noise(0.5, 0.5, 600);
      tone(70, 0.5, 'sine', 0.5, 30);
      tone(440, 0.4, 'triangle', 0.2, 110);
    },
    round() { tone(660, 0.09, 'square', 0.15); setTimeout(() => tone(880, 0.14, 'square', 0.15), 90); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.2), i * 110));
    },
    click() { tone(800, 0.05, 'square', 0.1); },
  };
}
