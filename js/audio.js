// Procedural Web Audio for Syberyjski Drwal: snow steps, axe chop, chainsaw, tree crash, shovel scrape, truck diesel & horn, cabin stove
window.TaigaAudio = (function () {
  let ctx = null;
  let masterGain = null;
  let windGain = null;
  let stoveGain = null;
  let truckGain = null;
  let truckOsc = null;
  let noiseBuffer = null;
  let initialized = false;
  let muted = false;
  let stoveProx = 0;
  let crackleTimer = 0;

  function createNoiseBuffer(audioCtx) {
    const len = audioCtx.sampleRate * 2;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.95 * b2 + w * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.2) * 1.4));
    }
    return buf;
  }

  function init() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      ctx = new AudioCtx();
      noiseBuffer = createNoiseBuffer(ctx);

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.72;
      masterGain.connect(ctx.destination);

      // Siberian taiga wind
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuffer;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 310;
      windFilter.Q.value = 1.9;
      const windLfo = ctx.createOscillator();
      windLfo.frequency.value = 0.09;
      const windLfoG = ctx.createGain();
      windLfoG.gain.value = 110;
      windLfo.connect(windLfoG);
      windLfoG.connect(windFilter.frequency);
      windLfo.start();
      windGain = ctx.createGain();
      windGain.gain.value = 0.065;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(masterGain);
      windSrc.start();

      // Cabin stove rumble
      const stoveSrc = ctx.createBufferSource();
      stoveSrc.buffer = noiseBuffer;
      stoveSrc.loop = true;
      const stoveFilter = ctx.createBiquadFilter();
      stoveFilter.type = 'lowpass';
      stoveFilter.frequency.value = 190;
      stoveGain = ctx.createGain();
      stoveGain.gain.value = 0.0;
      stoveSrc.connect(stoveFilter);
      stoveFilter.connect(stoveGain);
      stoveGain.connect(masterGain);
      stoveSrc.start();

      // Truck diesel idle hum
      truckOsc = ctx.createOscillator();
      truckOsc.type = 'sawtooth';
      truckOsc.frequency.value = 44;
      const truckFilter = ctx.createBiquadFilter();
      truckFilter.type = 'lowpass';
      truckFilter.frequency.value = 140;
      truckGain = ctx.createGain();
      truckGain.gain.value = 0.0;
      truckOsc.connect(truckFilter);
      truckFilter.connect(truckGain);
      truckGain.connect(masterGain);
      truckOsc.start();

      initialized = true;
    } catch (e) {}
  }

  function setMuted(val) {
    muted = val;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, ctx.currentTime, 0.05);
    }
    return muted;
  }

  function playStep(isLeft, onClearedPath) {
    if (!initialized || muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime((onClearedPath ? 950 : 1420) + (isLeft ? 0 : 120) + Math.random() * 180, now);
    f.frequency.exponentialRampToValueAtTime(420, now + 0.1);
    f.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(onClearedPath ? 0.09 : 0.13, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(f);
    f.connect(g);
    g.connect(masterGain);
    src.start(now, Math.random() * 1.4, 0.14);
  }

  function playChop(isChainsaw) {
    if (!initialized || muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (isChainsaw) {
      // Snappy chainsaw rev buzz
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.linearRampToValueAtTime(165, now + 0.08);
      osc.frequency.linearRampToValueAtTime(95, now + 0.24);
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 520;
      filt.Q.value = 1.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(filt);
      filt.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.27);
      return;
    }

    // Crisp hollow wooden axe THWACK
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210 + Math.random() * 45, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.12);

    const n = ctx.createBufferSource();
    n.buffer = noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1100 + Math.random() * 300;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.16, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    n.connect(f);
    f.connect(ng);
    ng.connect(masterGain);
    n.start(now, Math.random() * 1.2, 0.08);
  }

  function playTreeFall() {
    if (!initialized || muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    // Wood creak + heavy snow thud
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(900, now + 0.35);
    f.frequency.exponentialRampToValueAtTime(160, now + 0.95);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.06, now + 0.2);
    g.gain.linearRampToValueAtTime(0.28, now + 0.55);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    src.connect(f);
    f.connect(g);
    g.connect(masterGain);
    src.start(now, 0.2, 1.1);

    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(92, now + 0.52);
    thud.frequency.exponentialRampToValueAtTime(30, now + 0.85);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.001, now + 0.5);
    tg.gain.linearRampToValueAtTime(0.26, now + 0.54);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    thud.connect(tg);
    tg.connect(masterGain);
    thud.start(now + 0.5);
    thud.stop(now + 0.92);
  }

  function playShovel() {
    if (!initialized || muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(680, now);
    f.frequency.linearRampToValueAtTime(1550, now + 0.14);
    f.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(f);
    f.connect(g);
    g.connect(masterGain);
    src.start(now, Math.random() * 1.1, 0.25);
  }

  function playLogClack() {
    if (!initialized || muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(290 + Math.random() * 60, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.07);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  function playTruckHorn() {
    if (!initialized || muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    [0, 0.34].forEach((delay, idx) => {
      const dur = idx === 0 ? 0.22 : 0.42;
      [185, 233].forEach((freq) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = 620;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + delay);
        g.gain.linearRampToValueAtTime(0.09, now + delay + 0.03);
        g.gain.setValueAtTime(0.085, now + delay + dur - 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
        osc.connect(filt);
        filt.connect(g);
        g.connect(masterGain);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.02);
      });
    });
  }

  function playCoins() {
    if (!initialized || muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    [784, 1046.5, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + i * 0.07);
      g.gain.linearRampToValueAtTime(0.08, now + i * 0.07 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.32);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.35);
    });
  }

  function update(dt, distToStove, stoveLit, distToTruck, truckRunning, truckMoving, isNight) {
    if (!initialized || !ctx) return;

    stoveProx = stoveLit ? Math.max(0, 1 - distToStove / 14) : 0;
    stoveProx *= stoveProx;
    if (stoveGain) {
      stoveGain.gain.setTargetAtTime(0.16 * stoveProx, ctx.currentTime, 0.15);
    }

    const tProx = truckRunning ? Math.max(0, 1 - distToTruck / 36) : 0;
    if (truckGain && truckOsc) {
      truckGain.gain.setTargetAtTime(tProx * tProx * (truckMoving ? 0.16 : 0.09), ctx.currentTime, 0.18);
      truckOsc.frequency.setTargetAtTime(truckMoving ? 58 : 42, ctx.currentTime, 0.2);
    }

    if (windGain) {
      windGain.gain.setTargetAtTime(isNight ? 0.095 : 0.055, ctx.currentTime, 0.4);
    }

    crackleTimer -= dt;
    if (crackleTimer <= 0 && stoveProx > 0.04 && !muted && ctx.state === 'running') {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 2600 + Math.random() * 2200;
      f.Q.value = 2.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.065 * stoveProx, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      src.connect(f);
      f.connect(g);
      g.connect(masterGain);
      src.start(now, Math.random() * 1.4, 0.05);
      crackleTimer = 0.16 + Math.random() * 0.45;
    }
  }

  return {
    init,
    setMuted,
    isMuted: () => muted,
    playStep,
    playChop,
    playTreeFall,
    playShovel,
    playLogClack,
    playTruckHorn,
    playCoins,
    update,
  };
})();
