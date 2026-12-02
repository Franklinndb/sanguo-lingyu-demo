/* ============================================================
   三国 · 领域 — WebAudio 合成音效（无外部音频文件）
   ============================================================ */

const Sfx = (() => {
  let ctx = null;
  let master = null;
  let enabled = true;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }

  function tone({ freq = 220, freq2 = null, dur = 0.3, type = 'sine', vol = 0.15, delay = 0 }) {
    if (!ctx || !enabled) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (freq2) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.06);
  }

  function noise({ dur = 0.25, vol = 0.15, type = 'bandpass', freq = 1200, q = 0.8, delay = 0 }) {
    if (!ctx || !enabled) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(master);
    src.start(t0);
  }

  return {
    ensure,
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    get enabled() {
      return enabled;
    },
    click() {
      tone({ freq: 540, dur: 0.06, type: 'triangle', vol: 0.07 });
    },
    slash() {
      noise({ dur: 0.17, vol: 0.16, freq: 2600, q: 1.2 });
      tone({ freq: 340, freq2: 110, dur: 0.16, type: 'sawtooth', vol: 0.07 });
    },
    hit(crit) {
      noise({ dur: 0.14, vol: 0.24, type: 'lowpass', freq: 620 });
      tone({ freq: 150, freq2: 48, dur: 0.3, type: 'sine', vol: 0.28 });
      if (crit) tone({ freq: 880, freq2: 1320, dur: 0.2, type: 'triangle', vol: 0.1 });
    },
    miss() {
      noise({ dur: 0.22, vol: 0.1, type: 'highpass', freq: 1900 });
    },
    heal() {
      [440, 554, 659].forEach((f, i) => tone({ freq: f, dur: 0.36, type: 'sine', vol: 0.09, delay: i * 0.07 }));
    },
    buff() {
      tone({ freq: 300, freq2: 920, dur: 0.42, type: 'triangle', vol: 0.09 });
    },
    block() {
      tone({ freq: 240, freq2: 110, dur: 0.24, type: 'square', vol: 0.1 });
      noise({ dur: 0.2, vol: 0.12, type: 'bandpass', freq: 800, q: 1.4 });
    },
    spirit() {
      tone({ freq: 720, dur: 0.14, type: 'sine', vol: 0.05 });
    },
    burn() {
      noise({ dur: 0.32, vol: 0.09, type: 'lowpass', freq: 900 });
    },
    domain() {
      tone({ freq: 55, dur: 2.3, type: 'sine', vol: 0.32 });
      tone({ freq: 82.4, dur: 2.3, type: 'sine', vol: 0.18 });
      tone({ freq: 110, dur: 2.1, type: 'sine', vol: 0.12 });
      tone({ freq: 220, dur: 1.6, type: 'triangle', vol: 0.05, delay: 0.25 });
      noise({ dur: 0.9, vol: 0.08, type: 'lowpass', freq: 320 });
    },
    clash() {
      noise({ dur: 0.55, vol: 0.36, type: 'lowpass', freq: 1100 });
      tone({ freq: 900, freq2: 55, dur: 0.65, type: 'sawtooth', vol: 0.22 });
      tone({ freq: 60, dur: 1.2, type: 'sine', vol: 0.22 });
    },
    gong() {
      tone({ freq: 98, dur: 2.6, type: 'sine', vol: 0.34 });
      tone({ freq: 147, dur: 2.3, type: 'sine', vol: 0.14 });
      tone({ freq: 196, dur: 1.9, type: 'sine', vol: 0.07 });
    },
    bell() {
      tone({ freq: 1046, dur: 1.2, type: 'sine', vol: 0.1 });
      tone({ freq: 1568, dur: 0.9, type: 'sine', vol: 0.05 });
    },
    win() {
      [262, 330, 392, 523].forEach((f, i) => tone({ freq: f, dur: 1.3, type: 'triangle', vol: 0.12, delay: i * 0.13 }));
      tone({ freq: 65, dur: 2.4, type: 'sine', vol: 0.2 });
    },
    lose() {
      [220, 196, 147, 110].forEach((f, i) => tone({ freq: f, dur: 1.5, type: 'sine', vol: 0.13, delay: i * 0.16 }));
    },
    error() {
      tone({ freq: 170, dur: 0.12, type: 'square', vol: 0.07 });
    },
  };
})();
