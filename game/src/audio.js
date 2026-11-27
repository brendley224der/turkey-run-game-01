// All sound is synthesised with the Web Audio API — no audio files, no
// network. One job: turn game events into little sounds.
export function createSoundBank() {
  let context = null;
  let muted = false;

  function audio() {
    if (context === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ctx = audio();
    if (ctx === null) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  function noise(dur, vol, low) {
    if (muted) return;
    const ctx = audio();
    if (ctx === null) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    unlock() {
      audio();
    },
    jump() {
      tone(320, 0.16, 'sine', 0.16, 620);
    },
    slide() {
      noise(0.12, 0.08, 900);
    },
    corn() {
      tone(880, 0.09, 'triangle', 0.14, 1320);
    },
    feather() {
      tone(660, 0.1, 'triangle', 0.14, 990);
      setTimeout(() => tone(990, 0.14, 'triangle', 0.12, 1480), 80);
    },
    pie() {
      tone(523, 0.12, 'triangle', 0.14);
      setTimeout(() => tone(659, 0.12, 'triangle', 0.14), 100);
      setTimeout(() => tone(784, 0.2, 'triangle', 0.14), 200);
    },
    thud() {
      noise(0.18, 0.2, 500);
      tone(140, 0.2, 'sawtooth', 0.12, 70);
    },
    gobble() {
      // Three quick descending clucks, the turkey's hello.
      [520, 430, 340].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.09, 'square', 0.07, freq * 0.7), i * 95);
      });
    },
    spotted() {
      tone(196, 0.3, 'sawtooth', 0.16, 392);
    },
    caught() {
      [392, 330, 262, 196].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.22, 'sawtooth', 0.14), i * 160);
      });
    },
    escaped() {
      [523, 659, 784, 1047].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.25, 'triangle', 0.15), i * 140);
      });
    },
  };
}
