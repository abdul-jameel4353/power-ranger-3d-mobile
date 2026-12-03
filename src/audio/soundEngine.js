class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.8;
    this.muted = false;
    this.bgmPlaying = false;
    this.bgmAudio = typeof Audio !== 'undefined' ? new Audio('/samurai-theme.flac') : null;
    if (this.bgmAudio) {
      this.bgmAudio.preload = 'none';
      this.bgmAudio.loop = true;
      this.bgmAudio.playsInline = true;
      this.bgmAudio.addEventListener('play', () => { this.bgmPlaying = true; });
      this.bgmAudio.addEventListener('pause', () => { this.bgmPlaying = false; });
    }
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && !this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setVolume(value) {
    const next = Math.max(0, Math.min(1, Number(value) || 0));
    this.volume = next;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(next, this.ctx.currentTime, 0.04);
    }
    if (this.bgmAudio) this.bgmAudio.volume = next;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.bgmAudio) this.bgmAudio.muted = this.muted;
    if (this.muted) {
      this.stopBgm();
    } else {
      this.startBgm();
    }
    return this.muted;
  }

  startBgm() {
    if (this.muted || this.bgmPlaying || !this.bgmAudio) return;
    this.init();
    this.bgmAudio.volume = this.volume;
    this.bgmAudio.muted = false;
    try {
      const playback = this.bgmAudio.play();
      this.bgmPlaying = true;
      playback?.catch?.(() => {
        if (this.bgmAudio?.paused) this.bgmPlaying = false;
      });
    } catch (error) {
      this.bgmPlaying = false;
    }
  }

  stopBgm() {
    this.bgmPlaying = false;
    this.bgmAudio?.pause();
  }

  _taikoBeat(freq, vol) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.16);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain || this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playSwordSlash(comboStep = 1) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // White noise swoosh
    const bufferSize = this.ctx.sampleRate * 0.18;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseFreq = 700 + comboStep * 250;
    filter.frequency.setValueAtTime(baseFreq, now);
    filter.frequency.exponentialRampToValueAtTime(baseFreq * 2.2, now + 0.15);
    filter.Q.value = 2.0;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.17);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain || this.ctx.destination);
    noise.start(now);

    // Metallic katana ring
    const ring = this.ctx.createOscillator();
    const ringGain = this.ctx.createGain();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(1400 + comboStep * 220, now);
    ring.frequency.exponentialRampToValueAtTime(600, now + 0.14);
    ringGain.gain.setValueAtTime(0.12, now);
    ringGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    ring.connect(ringGain);
    ringGain.connect(this.masterGain || this.ctx.destination);
    ring.start(now);
    ring.stop(now + 0.16);
  }

  playHitConfirm(isCrit = false) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isCrit ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(isCrit ? 320 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);
    gain.gain.setValueAtTime(isCrit ? 0.25 : 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.masterGain || this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playDiskSpin() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Rapid mechanical clicks + rising turbine tone
    for (let i = 0; i < 8; i++) {
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600 + i * 140, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.005, t + 0.04);
      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.042);
    }
  }

  playElementalSpecial(element = 'Fire') {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    this.playDiskSpin();
    const now = this.ctx.currentTime + 0.18;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    const freqMap = {
      Fire: [220, 680],
      Water: [340, 880],
      Sky: [520, 1240],
      Forest: [280, 740],
      Earth: [140, 70],
      Light: [780, 1760]
    };
    const [startF, endF] = freqMap[element] || [300, 800];
    osc.type = element === 'Earth' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(endF, now + 0.45);

    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(gain);
    gain.connect(this.masterGain || this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  playKanjiStroke(stepIndex = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.5];
    const freq = notes[stepIndex % notes.length];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.14);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain || this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playMorphFanfare() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // "Go Go Samurai!" heroic brass/synth chord progression
    const chords = [
      { t: 0.0, f: 293.66, d: 0.16 }, // D4
      { t: 0.18, f: 293.66, d: 0.16 }, // D4
      { t: 0.36, f: 349.23, d: 0.22 }, // F4
      { t: 0.60, f: 392.00, d: 0.22 }, // G4
      { t: 0.85, f: 440.00, d: 0.45 }, // A4
      { t: 0.85, f: 587.33, d: 0.55 }  // D5 harmony
    ];
    chords.forEach((n) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      gain.gain.setValueAtTime(0.18, now + n.t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    });
    this._taikoBeat(90, 0.3);
  }

  playMegazordSummon() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [196.0, 246.94, 293.66, 392.0, 493.88, 587.33];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.11;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.37);
    });
  }
}

export const sound = new SoundEngine();
