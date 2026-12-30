// Listens to music in real time and turns it into numbers the visuals can use. Nothing is recorded or sent anywhere.
// bars: 24 loudness bands from low to high, 0 to 1. level, bass, mid, high: 0 to 1. hit: true on the frame a beat lands.

const LOW = 40, TOP = 12000, BANDS = 24;
export const SILENCE = { bars: new Array(BANDS).fill(0), level: 0, bass: 0, mid: 0, high: 0, hit: false };

/** The math, kept apart from the microphone so it can be tested. db: loudness of each frequency slot, in decibels. */
export class Hearing {
  constructor(rate, size) {
    const slot = rate / size, edge = (i) => LOW * (TOP / LOW) ** (i / BANDS);
    this.edges = Array.from({ length: BANDS }, (_, i) => { const a = Math.max(1, Math.round(edge(i) / slot)); return [a, Math.max(a + 1, Math.round(edge(i + 1) / slot))]; });
    this.low = [Math.max(1, Math.round(35 / slot)), Math.max(3, Math.round(150 / slot))];
    this.peaks = new Array(BANDS).fill(0); this.bars = new Array(BANDS).fill(0); this.before = null; this.usual = 0; this.sinceHit = 9; this.t = 0;
  }
  update(db, dt) {
    this.t += dt; const amp = (d) => 10 ** (Math.max(-100, d) / 20);
    const raw = this.edges.map(([a, b]) => { let s = 0; for (let i = a; i < b; i++) s += amp(db[i]) ** 2; return Math.sqrt(s); });
    // Room noise stays at zero. Louder or quieter songs are evened out against the last few seconds.
    const loudest = Math.max(...raw); this.loud = loudest; this.top = Math.max(loudest, (this.top ?? 0) * Math.exp(-dt / 6), 0.004);
    raw.forEach((r, i) => {
      this.peaks[i] = Math.max(r, this.peaks[i] * Math.exp(-dt / 5), this.top * 0.12);
      const now = loudest < 0.0015 ? 0 : Math.max(0, r / this.peaks[i] - 0.12) / 0.88, quick = now > this.bars[i] ? 0.03 : 0.16;
      this.bars[i] += (now - this.bars[i]) * (1 - Math.exp(-dt / quick));
    });
    const mean = (a, b) => this.bars.slice(a, b).reduce((s, x) => s + x) / (b - a);
    // A beat is a sudden jump in the low notes, compared with how much they usually jump.
    let jump = 0; const lows = []; for (let i = this.low[0]; i < this.low[1]; i++) { const x = Math.log1p(1000 * amp(db[i])); jump += Math.max(0, x - (this.before?.[i - this.low[0]] ?? x)); lows.push(x); }
    jump /= lows.length; this.before = lows; this.sinceHit += dt;
    const hit = this.t > 0.3 && loudest > 0.003 && jump > 0.15 && jump > this.usual * 2.5 && this.sinceHit > 0.24; if (hit) this.sinceHit = 0;
    this.usual += (jump - this.usual) * (1 - Math.exp(-dt / 0.8));
    return { bars: this.bars, level: mean(0, BANDS), bass: mean(0, 6), mid: mean(6, 15), high: mean(15, BANDS), hit };
  }
}

export class Music {
  constructor() { this.source = 'off'; this.run = 0; }
  async open() {
    this.audio ??= new (window.AudioContext ?? window.webkitAudioContext)(); await Promise.race([this.wake(), new Promise((r) => setTimeout(r, 1000))]);   // phones can leave this waiting for a tap, so don't hold everything else up
    if (!this.ear) { this.ear = new AnalyserNode(this.audio, { fftSize: 2048, smoothingTimeConstant: 0, minDecibels: -100 }); this.db = new Float32Array(this.ear.frequencyBinCount); }
    this.hearing = new Hearing(this.audio.sampleRate, this.ear.fftSize);
  }
  /** Whatever the visuals are hearing, as a sound track for recordings. It keeps working if the music source changes. */
  async track() { await this.audio?.resume(); if (!this.ear) await this.open(); if (!this.tape) { this.tape = this.audio.createMediaStreamDestination(); this.ear.connect(this.tape); } return this.tape.stream.getAudioTracks()[0]; }
  wake() { return this.audio && this.audio.state !== 'running' ? this.audio.resume().catch(() => {}) : Promise.resolve(); }
  /** iPhones need to be told when a page is listening, and told again when it stops, or clips play back very quietly. */
  mode(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {} }
  stop() { if (this.source === 'mic') this.mode('auto'); this.run++; this.close?.(); this.close = null; this.source = 'off'; }
  /** given: a microphone that is already open, so people aren't asked twice. */
  async microphone(given) {
    this.stop(); const mine = this.run; this.mode('play-and-record'); await this.open();
    // Phone call clean-up would strip the music out, so it is all switched off.
    const s = given ?? await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (mine !== this.run) { s.getTracks().forEach((t) => t.stop()); return; }
    const node = this.audio.createMediaStreamSource(s); node.connect(this.ear); this.source = 'mic'; s.getAudioTracks()[0].onended = () => { if (mine === this.run) { this.stop(); this.lost?.(); } };
    this.close = () => { node.disconnect(); s.getTracks().forEach((t) => t.stop()); };
  }
  async file(f) {
    this.stop(); const mine = this.run; await this.open(); if (mine !== this.run) return;
    const url = URL.createObjectURL(f), el = new Audio(url); el.loop = true; const node = this.audio.createMediaElementSource(el); node.connect(this.ear); node.connect(this.audio.destination);
    this.close = () => { el.pause(); node.disconnect(); URL.revokeObjectURL(url); };
    try { await el.play(); this.source = 'file'; } catch (e) { this.stop(); throw e; }
  }
  /** A simple beat made in code, for trying things out. No one else's song. */
  async demo(bpm = 100, volume = 0.35) {
    this.stop(); const mine = this.run; await this.open(); if (mine !== this.run) return;
    const a = this.audio, out = new GainNode(a), speaker = new GainNode(a, { gain: volume }); out.connect(this.ear); out.connect(speaker).connect(a.destination);
    const noise = a.createBuffer(1, a.sampleRate / 2, a.sampleRate), n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    const tone = (t, f0, f1, len, vol, type = 'sine') => { const o = new OscillatorNode(a, { type, frequency: f0 }), g = new GainNode(a, { gain: 0 }); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.5); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); };
    const hiss = (t, freq, len, vol) => { const s = new AudioBufferSourceNode(a, { buffer: noise }), f = new BiquadFilterNode(a, { type: 'highpass', frequency: freq }), g = new GainNode(a); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len); };
    const step = 15 / bpm, notes = [220, 261.6, 329.6, 392]; let k = 0, next = a.currentTime + 0.08;
    const plan = () => { while (next < a.currentTime + 0.35) { const s = k % 16; if (s % 4 === 0) tone(next, 140, 46, 0.24, 0.75); if (s === 4 || s === 12) hiss(next, 1500, 0.16, 0.3); if (s % 2 === 0) hiss(next, 7000, 0.05, 0.14); if (s % 3 === 0) tone(next, notes[(k * 5 >> 1) % 4], notes[(k * 5 >> 1) % 4] * 0.999, 0.3, 0.13, 'triangle'); next += step; k++; } };
    plan(); const timer = setInterval(plan, 100); this.source = 'demo'; this.close = () => { clearInterval(timer); out.disconnect(); };
  }
  /** strength: how strongly the music shows, 0 to 2. */
  update(dt, strength = 1) {
    if (this.source === 'off' || !this.ear || !dt) return this.last = this.source === 'off' || !this.ear ? SILENCE : { ...(this.last ?? SILENCE), hit: false };
    this.ear.getFloatFrequencyData(this.db); const h = this.hearing.update(this.db, dt), k = (x) => Math.min(1, x * strength);
    return this.last = { bars: h.bars.map(k), level: k(h.level), bass: k(h.bass), mid: k(h.mid), high: k(h.high), hit: h.hit && strength > 0 };
  }
}
