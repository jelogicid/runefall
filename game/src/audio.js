// Zero-dependency Web Audio API procedural SFX synthesizer for RUNEFALL.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.08, endFreq = freq) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  return {
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      return muted;
    },
    play(kind) {
      if (muted) return;
      if (kind === 'click') tone(520, 0.05, 'triangle', 0.05, 680);
      else if (kind === 'block') tone(260, 0.12, 'triangle', 0.08, 420);
      else if (kind === 'hit') tone(190, 0.12, 'sawtooth', 0.08, 75);
      else if (kind === 'ember') tone(240, 0.18, 'sawtooth', 0.08, 90);
      else if (kind === 'storm') tone(660, 0.14, 'square', 0.05, 220);
      else if (kind === 'void') tone(150, 0.22, 'sine', 0.09, 65);
      else if (kind === 'hurt') tone(110, 0.2, 'sawtooth', 0.09, 55);
      else if (kind === 'charge') {
        tone(440, 0.18, 'triangle', 0.09, 880);
        setTimeout(() => tone(660, 0.22, 'sine', 0.08, 1320), 60);
      } else if (kind === 'victory') {
        tone(440, 0.14, 'triangle', 0.08, 440);
        setTimeout(() => tone(554, 0.14, 'triangle', 0.08, 554), 90);
        setTimeout(() => tone(659, 0.28, 'triangle', 0.09, 880), 180);
      } else if (kind === 'coin') {
        tone(980, 0.08, 'sine', 0.06, 1480);
      }
    },
  };
}
