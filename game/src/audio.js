// Synthesized sound effects — no audio files, every sound is built live.
//
// The collect blip climbs a pentatonic ladder with the combo multiplier, so
// a hot streak literally sounds higher. The context is created lazily on the
// first user gesture (browser autoplay rules); until then every call is a
// silent no-op, and M toggles mute.

const COMBO_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export function makeAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freqStart, freqEnd, seconds, type, gainValue, delay = 0) {
    if (!ensureContext() || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), t0 + seconds);
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise(seconds, filterFreqStart, filterFreqEnd, gainValue, delay = 0) {
    if (!ensureContext() || muted) return;
    const t0 = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreqStart, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(filterFreqEnd, 10), t0 + seconds);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  return {
    unlock() {
      if (ensureContext() && ctx.state === 'suspended') ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    collect(combo) {
      const note = COMBO_NOTES[Math.min(Math.max(combo - 1, 0), COMBO_NOTES.length - 1)];
      tone(note, note * 1.5, 0.12, 'triangle', 0.5);
    },
    nearMiss() {
      noise(0.18, 2400, 500, 0.35);
    },
    dash() {
      noise(0.22, 400, 2600, 0.3);
    },
    hit() {
      tone(180, 38, 0.38, 'sawtooth', 0.6);
      noise(0.3, 900, 120, 0.5);
    },
    waveClear() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.4, i * 0.07));
    },
    extraLife() {
      tone(880, 880, 0.12, 'sine', 0.45);
      tone(1318.51, 1318.51, 0.2, 'sine', 0.45, 0.09);
    },
    gameOver() {
      [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, f * 0.94, 0.3, 'triangle', 0.45, i * 0.16));
    },
    launch() {
      tone(261.63, 523.25, 0.22, 'triangle', 0.4);
      noise(0.25, 300, 1800, 0.2);
    },
  };
}
