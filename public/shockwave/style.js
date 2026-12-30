// Runs the trained dance style model in the browser. Mirrors train/experiment.py step for step.

// MediaPipe's numbers for the 13 joints the model knows, in training order:
// nose, shoulders, elbows, wrists, hips, knees, ankles (left then right).
export const JOINTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const FPS = 30, L_SHOULDER = 1, R_SHOULDER = 2, L_HIP = 7, R_HIP = 8;

export async function loadModel(name = 'live') {
  const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error('The trained model is missing. Run train/final.py all first.'); return r; };
  const info = await (await get(`models/${name}.bin.json`)).json();
  return buildModel(info, new Float32Array(await (await get(`models/${name}.bin`)).arrayBuffer()));
}

export function buildModel(info, numbers) {
  let at = 0;
  const take = (n) => numbers.subarray(at, at += n), n = info.styles.length;
  const nets = Array.from({ length: info.networks }, () => {
    const layers = info.layers.map((l) => ({ ...l, w: take(l.in * l.out * l.size), b: take(l.out) }));
    return { layers, w: take(2 * layers.at(-1).out * n), b: take(n) };
  });
  return { styles: info.styles, frames: info.frames, nets };
}

// joints: frames x 13 joints x (across, down), in pixels. Returns the model input.
export function toInput(p) {
  const J = JOINTS.length, FRAMES = p.length / J / 2, x = new Float32Array(J * 4 * FRAMES), sizes = [], q = new Float32Array(p.length);
  const get = (f, j, a) => p[(f * J + j) * 2 + a];
  for (let f = 0; f < FRAMES; f++) {
    const hip = [0, 1].map((a) => (get(f, L_HIP, a) + get(f, R_HIP, a)) / 2);
    sizes.push(Math.hypot(...[0, 1].map((a) => (get(f, L_SHOULDER, a) + get(f, R_SHOULDER, a)) / 2 - hip[a])));
    for (let j = 0; j < J; j++) for (let a = 0; a < 2; a++) q[(f * J + j) * 2 + a] = get(f, j, a) - hip[a];
  }
  const torso = Math.max(1e-6, sizes.sort((a, b) => a - b)[FRAMES / 2 - 1]);
  for (let j = 0; j < J; j++) for (let f = 0; f < FRAMES; f++) {
    for (const a of [0, 1]) {
      const i = (f * J + j) * 2 + a, pos = q[i] / torso, speed = f ? (pos - q[i - J * 2] / torso) * FPS : 0;
      x[(j * 4 + a) * FRAMES + f] = pos; x[(j * 4 + 2 + a) * FRAMES + f] = speed / 5;
    }
  }
  return { x };
}

// Adds up four weighted inputs per pass, over a padded copy, so the inner loop has no checks. About twice as fast than one at a time.
function slide({ in: I, out: O, size, stride, pad, gap, w, b }, x, time) {
  const T = Math.floor((time + 2 * pad - gap * (size - 1) - 1) / stride) + 1, y = new Float32Array(O * T), wide = time + 2 * pad, n = I * size;
  let q = x; if (pad) { q = new Float32Array(I * wide); for (let i = 0; i < I; i++) q.set(x.subarray(i * time, (i + 1) * time), i * wide + pad); }
  for (let o = 0; o < O; o++) {
    const at = o * T, W = o * n; y.fill(b[o], at, at + T); let k = 0; const spot = (m) => Math.floor(m / size) * wide + (m % size) * gap;
    for (; k + 3 < n; k += 4) {
      const w0 = w[W + k], w1 = w[W + k + 1], w2 = w[W + k + 2], w3 = w[W + k + 3]; let a = spot(k), c = spot(k + 1), d = spot(k + 2), e = spot(k + 3);
      for (let t = at; t < at + T; t++) { y[t] += w0 * q[a] + w1 * q[c] + w2 * q[d] + w3 * q[e]; a += stride; c += stride; d += stride; e += stride; }
    }
    for (; k < n; k++) { const v = w[W + k]; let a = spot(k); for (let t = at; t < at + T; t++) { y[t] += v * q[a]; a += stride; } }
  }
  return y;
}
const positive = (x) => { for (let i = 0; i < x.length; i++) if (x[i] < 0) x[i] = 0; return x; };

function runOne({ layers, w, b }, input, frames) {
  let x = positive(slide(layers[0], input, frames)); const C = layers[0].out, time = x.length / C;
  for (let i = 1; i < layers.length; i += 2) {      // each step adds a correction to what came before
    const change = slide(layers[i + 1], positive(slide(layers[i], x, time)), time);
    for (let k = 0; k < x.length; k++) x[k] += change[k];
    positive(x);
  }
  const feel = new Float32Array(C * 2);             // overall feel + strongest moment
  for (let c = 0; c < C; c++) {
    let sum = 0, top = 0;
    for (let t = 0; t < time; t++) { const v = x[c * time + t]; sum += v; if (v > top) top = v; }
    feel[c] = sum / time; feel[C + c] = top;
  }
  const out = Array.from(b, (v, s) => feel.reduce((a, f, c) => a + f * w[s * C * 2 + c], v));
  const top = Math.max(...out), e = out.map((v) => Math.exp(v - top)), sum = e.reduce((a, v) => a + v);
  return e.map((v) => v / sum);
}

// The networks vote. Returns one score per style, adding up to 1.
const tally = (votes) => votes[0].map((_, s) => votes.reduce((a, v) => a + v[s], 0) / votes.length);
export const run = (model, input) => tally(model.nets.map((n) => runOne(n, input, model.frames)));

// How far the four busiest joints travel in one second, in torso lengths. Camera jitter shakes a joint in
// place, so it barely registers. Even subtle popping usually passes 0.3.
export function travel(p) {
  const J = JOINTS.length, F = p.length / J / 2, rel = [], sizes = [];
  for (let f = 0; f < F; f++) {
    const at = (j, a) => p[(f * J + j) * 2 + a], hip = [0, 1].map((a) => (at(L_HIP, a) + at(R_HIP, a)) / 2);
    sizes.push(Math.hypot(...[0, 1].map((a) => (at(L_SHOULDER, a) + at(R_SHOULDER, a)) / 2 - hip[a])));
    rel.push(Array.from({ length: J * 2 }, (_, k) => p[f * J * 2 + k] - hip[k % 2]));
  }
  const torso = Math.max(1e-6, sizes.sort((a, b) => a - b)[F >> 1]);
  const range = (k) => {
    let lo = Infinity, hi = -Infinity;
    for (let f = 4; f < F; f++) { let v = 0; for (let b = 0; b < 5; b++) v += rel[f - b][k] / 5; lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return hi - lo;
  };
  return JOINTS.map((_, j) => Math.hypot(range(j * 2), range(j * 2 + 1)) / torso).sort((a, b) => b - a).slice(0, 4).reduce((a, v) => a + v) / 4;
}

// Decides whether someone is dancing, then turns the last few seconds into a steady guess.
export class StyleReader {
  constructor(model, options = {}) {
    Object.assign(this, { model,
      begin: 0.25, end: 0.12, rest: 0.8,    // start above begin; stop after staying under end for rest seconds
      listen: 1.5,                          // seconds of dancing before naming anything
      sure: 0.5, hold: 0.3,                 // a style must score this high, for this many seconds, to be named
      memory: 0.7, every: 1 / 10,
      peek: 1.5, turn: 0.45, spot: 0.2,       // a second, quicker look at only the last `peek` seconds: this score, for this long, means a new dance
      idle: 0.4, strict: { 'Street jazz': 0.65 } }, options);   // street jazz was its favorite wrong answer, so it has to be surer                // "not dancing" at this score keeps it from naming anything
    this.none = model.styles.indexOf('Not dancing');
    this.reset();
  }
  reset() { this.seen = []; this.last = -Infinity; this.rested(); this.answer = { state: 'still' }; }
  rested() { this.since = null; this.quiet = null; this.scores = null; this.votes = []; this.go = 0; this.name = null; this.rival = null; this.fresh = null; this.shift = null; }

  // t: seconds. marks: MediaPipe's 33 points, or nothing when no body is found.
  update(t, marks, width, height) {
    const newest = this.seen.at(-1)?.t;
    if (newest != null && (t < newest || t - newest > 1)) this.reset();
    if (t === newest) return this.answer;
    const ok = (i) => (marks[i].visibility ?? 1) > 0.3 && marks[i].y < 1.02 && marks[i].y > -0.02;
    if (!marks || ![[11, 12], [23, 24], [25, 26], [27, 28]].every((pair) => pair.some(ok))) {
      // Allow a brief dropout, then start over.
      if (newest == null || t - newest > 0.8) { this.reset(); this.answer = { state: marks ? 'cropped' : 'nobody' }; }
      return this.answer;
    }
    this.seen.push({ t, p: JOINTS.flatMap((j) => [marks[j].x * width, marks[j].y * height]) });
    const oldest = t - (this.model.frames - 1) / FPS;
    while (this.seen.length > 2 && this.seen[1].t <= oldest) this.seen.shift();
    if (t - this.seen[0].t < 1 || t - this.last < this.every) return this.answer;
    const passed = Math.min(0.5, t - this.last); this.last = t;

    const moving = travel(this.sample(t, FPS, -Infinity));
    if (this.since == null) {
      if (moving < this.begin) return this.answer = { state: 'still', moving };
      this.since = t - 0.5;
    }
    this.quiet = moving < this.end ? this.quiet ?? t : null;
    if (this.quiet != null && t - this.quiet >= this.rest) { this.rested(); return this.answer = { state: 'still', moving }; }

    // Anything before the dance began is replaced by the starting pose, as if they stood there waiting.
    const { x } = toInput(this.sample(t, this.model.frames, this.since)), nets = this.model.nets;
    if (!this.votes.length) this.votes = nets.map((n) => runOne(n, x, this.model.frames));
    else { const n = this.go++ % nets.length; this.votes[n] = runOne(nets[n], x, this.model.frames); }   // one per turn keeps the video smooth
    const now = tally(this.votes), danced = t - this.since;
    if (danced < 1 || !this.scores) this.scores = now;          // the first second is too early to remember
    else { const blend = 1 - Math.exp(-passed / this.memory); this.scores = this.scores.map((s, i) => s + blend * (now[i] - s)); }

    // The long look still remembers the last dance for seconds after a change. The quick look doesn't, so it can say when to start over.
    if (danced > this.peek + 1) {
      const q = runOne(nets[this.go % nets.length], toInput(this.sample(t, this.model.frames, t - this.peek)).x, this.model.frames), k = 1 - Math.exp(-passed / 0.3);
      this.fresh = this.fresh ? this.fresh.map((v, i) => v + k * (q[i] - v)) : q;
      const f = this.fresh.indexOf(Math.max(...this.fresh)), lead = this.scores.indexOf(Math.max(...this.scores));
      if (f === lead || this.fresh[f] < this.turn) this.shift = null;
      else { if (this.shift?.f !== f) this.shift = { f, t }; if (t - this.shift.t >= this.spot) { this.since = t - this.peek; this.scores = this.fresh; this.votes = []; this.fresh = null; this.shift = null; } }
    }

    const best = this.scores.indexOf(Math.max(...this.scores)), top = this.scores[best], style = this.model.styles[best];
    if (danced < this.listen) return this.answer = { state: 'warming', scores: this.scores, moving };
    // Only change what is on screen once a new answer has held up for a moment.
    const idle = this.none >= 0 && this.scores[this.none] >= this.idle;
    const need = this.strict[style] ?? this.sure, wish = idle ? null : top >= need ? style : top < need - 0.1 || style !== this.name ? null : this.name;
    if (wish === this.name) this.rival = null;
    else {
      if (this.rival?.wish !== wish) this.rival = { wish, t };
      if (t - this.rival.t >= this.hold) { this.name = wish; this.rival = null; }
    }
    if (idle && !this.name) return this.answer = { state: 'still', scores: this.scores, moving };
    // No "maybe" until it has seen a full window of dancing.
    const early = danced < this.model.frames / FPS;
    return this.answer = { state: this.name ? 'sure' : early ? 'warming' : 'unsure', style: this.name ?? style, scores: this.scores, moving };
  }

  // Cameras vary in frame rate. This reads off evenly spaced frames, 30 per second, ending now.
  sample(now, frames, since) {
    const out = new Float32Array(frames * JOINTS.length * 2), first = Math.max(this.seen[0].t, since); let i = 0;
    for (let f = 0; f < frames; f++) {
      const t = Math.max(first, now - (frames - 1 - f) / FPS);
      while (i < this.seen.length - 2 && this.seen[i + 1].t < t) i++;
      const a = this.seen[i], b = this.seen[i + 1], m = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
      for (let k = 0; k < a.p.length; k++) out[f * a.p.length + k] = a.p[k] + m * (b.p[k] - a.p[k]);
    }
    return out;
  }
}
