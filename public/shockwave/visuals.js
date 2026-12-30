// Ten visuals, one per dance style. Each is a filter on a real person and their real room, and reacts to the music.
// draw(g, B, dt, v, A, F): canvas, body, seconds passed, slider values, music (see music.js), camera frame (see filters.js)
// Joints: 0 nose, 5/6 shoulders, 7/8 elbows, 9/10 wrists, 11/12 hips, 13/14 knees, 15/16 ankles (left/right).
import { look, cover, water, Pool, liquid, glass, chromework } from './filters.js?v=11';

export let W = 400;                                       // wider on the live stage
export const setWidth = (w) => { W = w; };
export const H = 500;
export const COLOR = { ink: '#18181a', coal: '#26262a', gray: '#8b8a86', bone: '#eee9de', amber: '#e79a3f', pink: '#d99a92', red: '#c6362c', slate: '#8fa3ab' };
const rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Steady randomness, so rough edges don't boil every frame.
const noise = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

// MediaPipe's 33 points to the 17 used here, placed where they are in the picture.
const FROM = [0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
export function place(marks, sw, sh, flip) {
  const [x, y, w, h] = cover(sw, sh, W, H);
  return FROM.map((i) => { const q = marks[i], a = q.x ?? q[0], b = q.y ?? q[1]; return [((flip ? 1 - a : a) - x) / w * W, (b - y) / h * H]; });
}

/** Turns joint positions into things a visual can react to: speed, hits, steps and poses. u is one torso length. */
export class Body {
  constructor() { this.t = 0; this.P = null; this.log = []; this.speed = new Array(17).fill(0); this.energy = 0; this.u = 0; this.k = 1; }
  // The clip started over: forget where the joints were, so the jump isn't read as movement.
  jump() { this.P = null; this.log = []; this.speed.fill(0); this.hipRest = null; }
  update(P, dt) {
    if (dt <= 0) return;
    this.t += dt; const mid = (a, b) => [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2], hip = mid(11, 12), neck = mid(5, 6), now = Math.max(8, dist(hip, neck));
    this.u = this.u ? this.u + (now - this.u) * (1 - Math.exp(-dt / (now > this.u ? 0.25 : 2.5))) : now; this.k = this.u / 100;   // bending forward shouldn't make the dancer shrink
    const low = Math.max(P[15][1], P[16][1]) + this.u * 0.12, ease = (key, goal, time) => { this[key] = this[key] == null || !this.P ? goal : this[key] + (goal - this[key]) * (1 - Math.exp(-dt / time)); };
    ease('floor', low, low > (this.floor ?? 0) ? 0.06 : 0.6);                    // jumps don't lift the floor
    ease('x', hip[0], 0.12); ease('y', (hip[1] + neck[1]) / 2, 0.12);
    if (this.P) P.forEach((p, j) => { this.speed[j] += (dist(p, this.P[j]) / this.u / dt - this.speed[j]) * (1 - Math.exp(-dt / 0.04)); });
    this.energy = [...this.speed].sort((a, b) => b - a).slice(0, 3).reduce((a, v) => a + v) / 3;
    this.hipRest = this.hipRest == null ? hip[1] : this.hipRest + (hip[1] - this.hipRest) * (1 - Math.exp(-dt / 0.8));
    this.bounce = (hip[1] - this.hipRest) / this.u;       // above 0 when sinking into the groove
    this.P = P; this.log.push({ t: this.t, P });
    while (this.log[0].t < this.t - 4) this.log.shift();
  }
  past(ago) {
    const t = this.t - ago; let i = this.log.length - 1;
    while (i > 0 && this.log[i].t > t) i--;
    return this.log[i].P;
  }
}

/** Fires when movement is fast, then suddenly slows. level: how fast it has to be. drop: how far it has to slow.
    Both were set by measuring how real dancers of each style hit and stop. */
class Stop {
  constructor(gap = 0.4, drop = 0.5) { this.gap = gap; this.drop = drop; this.peak = 0; this.last = -9; }
  check(t, v, level, dt) {
    this.peak = Math.max(v, this.peak * Math.exp(-dt / 0.3));
    if (this.peak > level && v < this.peak * this.drop && t - this.last > this.gap) { const p = this.peak; this.last = t; this.peak = v; return p; }
    return 0;
  }
}

const layer = (res) => { const c = document.createElement('canvas'); c.width = Math.round(W * res); c.height = Math.round(H * res); const g = c.getContext('2d'); g.scale(res, res); return g; };
const wipe = (g) => { g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H); };
/** The real room and the real person, each through a filter. */
const room = (g, F, kind, o) => { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; look(g, F.scene, kind, { scale: F.res, ...o }, 0, 0, W, H); };
const person = (g, F, kind, o) => look(g, F.body, kind, { scale: F.res, ...o }, 0, 0, W, H);
/** Darkens the room away from the dancer, like a stage light. */
function dusk(g, B, color, strength, reach = 3.6) { const R = Math.max(B.u * reach, W * 0.72), q = g.createRadialGradient(B.x, B.y, 0, B.x, B.y, R); for (let i = 0; i <= 8; i++) { const f = i / 8; q.addColorStop(f, color + Math.round(f * f * (3 - 2 * f) * 165).toString(16).padStart(2, '0')); } g.globalAlpha = clamp(strength, 0, 1); g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
/** Darkens the corners and sides, like an old lens. */
function vignette(g, color, strength) { const q = g.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.3, W / 2, H * 0.52, Math.hypot(W, H) * 0.56); q.addColorStop(0, color + '00'); q.addColorStop(0.45, color + '55'); q.addColorStop(1, color + 'ff'); g.globalAlpha = clamp(strength, 0, 1); g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
/** A round, soft picture of light or dust. stops: [position, opacity in hex]. */
function puff(color, stops) { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), r = q.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [at, a] of stops) r.addColorStop(at, color + a); q.fillStyle = r; q.fillRect(0, 0, 128, 128); return c; }
/** Breaks a round area the way glass breaks: cracks run out from the hit, and rings join them. Pieces are small in the middle. */
function fracture(R, rays, rings) {
  const turn = rand(0, 6.28), a = Array.from({ length: rays }, (_, i) => turn + (i + rand(-0.46, 0.46)) / rays * 6.2832);
  const at = Array.from({ length: rings + 1 }, (_, k) => a.map((e) => { const r = k ? R * (k / rings) ** 1.45 * rand(0.58, 1.3) : 0, q = e + (k ? rand(-0.16, 0.16) : 0); return [Math.cos(q) * r, Math.sin(q) * r]; })), out = [];
  for (let k = 0; k < rings; k++) for (let i = 0; i < rays; i++) { const n = (i + 1) % rays, A = at[k][i], D = at[k][n], P = at[k + 1][i], Q = at[k + 1][n]; if (!k) out.push({ ring: 0, pts: [[0, 0], P, Q] }); else if (Math.random() < 0.55) out.push({ ring: k, pts: [A, P, Q] }, { ring: k, pts: [A, Q, D] }); else out.push({ ring: k, pts: [A, P, Q, D] }); }
  return out;
}
const trace = (g, pts, dx = 0, dy = 0) => { g.beginPath(); pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0] + dx, q[1] + dy)); g.closePath(); };
/** A 12 inch record seen from above: fine grooves, gaps between songs, a paper label, and the light that catches the grooves. */
function record(color) {
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = 1000; const q = c.getContext('2d'); q.translate(500, 500); return q; }, d = make(), l = make(), circle = (q, r) => { q.beginPath(); q.arc(0, 0, r, 0, 7); };
  circle(d, 499); d.fillStyle = '#0b0b0d'; d.fill(); for (let r = 196; r < 484; r += 1.5) { const gap = [262, 318, 371, 430].some((q) => Math.abs(r - q) < 4), loud = 0.5 + noise(Math.floor(r / 9)) * 0.5; circle(d, r); d.lineWidth = 0.9; d.strokeStyle = gap ? '#1b1b1f' : `rgba(150,150,160,${(0.05 + noise(r) * 0.17) * loud})`; d.stroke(); }
  circle(d, 494); d.lineWidth = 5; d.strokeStyle = '#26262b'; d.stroke(); circle(d, 184); d.fillStyle = '#101013'; d.fill(); circle(d, 168); d.fillStyle = color; d.fill();
  for (let i = 0; i < 5000; i++) { const a = noise(i) * 6.2832, r = Math.sqrt(noise(i + 9000)) * 168; d.fillStyle = i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(60,20,0,0.08)'; d.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2.2, 2.2); }
  d.strokeStyle = '#1b1410'; d.lineWidth = 2; circle(d, 158); d.stroke(); d.fillStyle = '#1b1410'; d.textAlign = 'center'; d.font = '900 58px Impact, "Arial Narrow", sans-serif'; d.fillText('SIDE A', 0, -62); d.font = '700 19px Helvetica, Arial, sans-serif'; d.fillText('33 1/3 RPM', 0, 74); for (const [y, w] of [[98, 150], [112, 118], [126, 84]]) d.fillRect(-w / 2, y, w, 3.5);
  circle(d, 11); d.fillStyle = '#d8d2c6'; d.fill(); circle(d, 11); d.strokeStyle = '#00000088'; d.lineWidth = 3; d.stroke();
  const w = l.createConicGradient(-0.5, 0, 0), beams = [[0.06, 0.05, 0.5], [0.3, 0.035, 0.22], [0.56, 0.05, 0.62], [0.8, 0.035, 0.2]]; for (let i = 0; i <= 120; i++) { const t = i / 120, a = beams.reduce((m, [c, s, k]) => { const e = Math.min(Math.abs(t - c), 1 - Math.abs(t - c)); return m + k * Math.exp(-((e / s) ** 2)); }, 0); w.addColorStop(t, `rgba(214,222,236,${Math.min(0.75, a)})`); }
  l.fillStyle = w; l.beginPath(); l.arc(0, 0, 486, 0, 7); l.arc(0, 0, 190, 0, 7, true); l.fill(); l.globalCompositeOperation = 'destination-out'; for (let r = 192; r < 486; r += 2.4) { l.beginPath(); l.arc(0, 0, r, 0, 7); l.lineWidth = 1.3; l.strokeStyle = `rgba(0,0,0,${0.25 + noise(r + 50) * 0.6})`; l.stroke(); }
  return { disc: d.canvas, shine: l.canvas };
}
/** A boombox drawn from scratch, the same size as the photo it stands in for, so the speakers and the tuner line up. */
function boombox() {
  const c = document.createElement('canvas'); c.width = 1100; c.height = 688; const q = c.getContext('2d'), box = (x, y, w, h, r, f) => { q.beginPath(); q.moveTo(x + r, y); q.arcTo(x + w, y, x + w, y + h, r); q.arcTo(x + w, y + h, x, y + h, r); q.arcTo(x, y + h, x, y, r); q.arcTo(x, y, x + w, y, r); q.closePath(); q.fillStyle = f; q.fill(); }, disc = (x, y, r, f) => { q.beginPath(); q.arc(x, y, r, 0, 7); q.fillStyle = f; q.fill(); }, down = (y0, y1, ...cs) => { const g = q.createLinearGradient(0, y0, 0, y1); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g; };
  q.lineWidth = 34; q.strokeStyle = '#23231f'; q.lineJoin = 'round'; q.beginPath(); q.moveTo(150, 130); q.lineTo(180, 26); q.lineTo(920, 26); q.lineTo(950, 130); q.stroke(); q.lineWidth = 6; q.strokeStyle = '#5b5a50'; q.beginPath(); q.moveTo(192, 18); q.lineTo(908, 18); q.stroke();
  for (let i = 0; i < 6; i++) box(392 + i * 54, 92, 44, 34, 6, down(92, 126, '#eee6cf', '#a49c84'));
  box(8, 116, 1084, 566, 30, '#17170f'); box(14, 118, 1072, 556, 28, down(118, 674, '#e6dcc0', '#c9bd9b', '#a5997a')); box(30, 134, 1040, 524, 18, '#2b2a24'); box(36, 140, 1028, 512, 14, down(140, 652, '#4a483d', '#35342c'));
  box(70, 158, 850, 84, 8, '#0c0f0c'); box(78, 165, 834, 70, 5, down(165, 235, '#12201a', '#1d3027')); q.fillStyle = '#d9cfa9'; q.font = '700 15px Helvetica, Arial, sans-serif'; for (let i = 0; i <= 40; i++) q.fillRect(92 + i * 20, 170, 2, i % 5 ? 5 : 10);
  for (const x of [968, 1026]) { disc(x, 200, 27, '#14140f'); disc(x, 197, 23, down(174, 220, '#efe6cb', '#8f866c')); q.fillStyle = '#2b2a24'; q.fillRect(x - 2, 176, 4, 18); }
  for (const x of [204, 896]) { disc(x, 465, 180, '#d8cdab'); disc(x, 465, 173, '#1a1a15'); disc(x, 465, 156, '#24241e'); const g = q.createRadialGradient(x - 30, 430, 10, x, 465, 140); g.addColorStop(0, '#4b4a41'); g.addColorStop(1, '#121210'); disc(x, 465, 138, g); q.strokeStyle = 'rgba(255,248,220,.09)'; q.lineWidth = 2; for (let r = 62; r < 136; r += 9) { q.beginPath(); q.arc(x, 465, r, 0, 7); q.stroke(); } const d = q.createRadialGradient(x - 14, 448, 2, x, 465, 52); d.addColorStop(0, '#f3ead0'); d.addColorStop(1, '#8d846a'); disc(x, 465, 50, d); for (let i = 0; i < 8; i++) disc(x + Math.cos(i * 0.785 + 0.39) * 164.5, 465 + Math.sin(i * 0.785 + 0.39) * 164.5, 6, '#8d846a'); }
  box(396, 300, 308, 210, 12, '#12120e'); box(406, 310, 288, 190, 8, down(310, 500, '#5d5a4c', '#3b392f')); box(436, 336, 228, 138, 8, '#ece3c8'); box(436, 336, 228, 34, 8, '#d8703a'); box(476, 388, 148, 52, 26, '#1b1b16'); for (const x of [506, 594]) { disc(x, 414, 20, '#ece3c8'); disc(x, 414, 9, '#1b1b16'); }
  for (let i = 0; i < 6; i++) box(400 + i * 51, 532, 46, 44, 5, down(532, 576, i ? '#efe6cb' : '#e07a42', i ? '#9d947a' : '#9c4a22')); for (let i = 0; i < 5; i++) { box(420 + i * 58, 598, 8, 44, 4, '#12120e'); box(411 + i * 58, 604 + [16, 6, 20, 10, 14][i], 26, 12, 3, '#ece3c8'); }
  return c;
}
/** The person as one flat color. */
function shade(b, F, color) { wipe(b); b.drawImage(F.body, 0, 0, W, H); b.globalCompositeOperation = 'source-in'; b.fillStyle = color; b.fillRect(0, 0, W, H); b.globalCompositeOperation = 'source-over'; return b.canvas; }
const ring = (g, pic, r) => { for (let i = 0; i < 12; i++) g.drawImage(pic, Math.cos(i * 0.5236) * r, Math.sin(i * 0.5236) * r, W, H); };
/** Halftone: dots on a tilted grid. size(x, y) returns 0 to 1. */
function dots(g, color, gap, size, box = [0, 0, W, H]) {
  g.fillStyle = color; g.beginPath(); let row = 0;
  for (let y = box[1]; y < box[3]; y += gap * 0.7, row++) for (let x = box[0] + (row % 2) * gap / 2; x < box[2]; x += gap) {
    const r = clamp(size(x, y), 0, 1) * gap * 0.62; if (r > 0.4) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
  }
  g.fill();
}
const p = (key, label, min, max, value, step = (max - min) / 100) => ({ key, label, min, max, value, step });
const both = (you, back) => [p('you', 'Filter on the person', 0, 1, you), p('back', 'Filter on the background', 0, 1, back)];

// Photos used by some visuals. They load in the background, and each visual still works while it waits. Sources are in the build log.
const PICS = {}, SAFE = typeof document !== 'undefined' && 'drawn' in document.documentElement.dataset;   // the public version draws its own record and boombox
const pic = (name) => { if (SAFE && name === 'record') return null; if (SAFE && name === 'boombox') return PICS.drawn ??= boombox(); const i = PICS[name] ??= Object.assign(new Image(), { src: new URL(`./assets/${name}.webp`, import.meta.url).href }); return i.complete && i.naturalWidth ? i : null; };
['record', 'boombox', 'glass-shards', 'glass-crack-1', 'glass-crack-2', 'concrete'].forEach(pic);

// Film grain, one kind per look. Overlay blending keeps it in the midtones, so whites and blacks stay clean.
const TILES = {}, GRAINS = { digital: [0.62, 24], film: [1.15, 14], dust: [1, 7], print: [0.9, 0], silver: [0.5, 24] };
function grain(g, kind, strength, t) {
  if (strength < 0.01) return; const [size, rate] = GRAINS[kind];
  const tile = TILES[kind] ??= (() => { const n = 320, c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'), d = q.createImageData(n, n), raw = Float32Array.from({ length: n * n }, () => Math.random() + Math.random() - 1), at = (x, y) => raw[((y + n) % n) * n + (x + n) % n];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let e = at(x, y); if (kind === 'film') e = (at(x, y) * 2 + at(x + 1, y) + at(x, y + 1) + at(x - 1, y) + at(x, y - 1)) / 3.4; if (kind === 'dust') { const s = at(x >> 1, y >> 1); e = Math.abs(s) > 0.86 ? s * 1.5 : e * 0.45; } if (kind === 'print') { const s = at(x, y); e = s > 0.8 ? 1.4 : s * 0.55; } const k = (y * n + x) * 4, z = clamp(128 + e * 118, 0, 255); d.data[k] = d.data[k + 1] = d.data[k + 2] = z; d.data[k + 3] = 255; } q.putImageData(d, 0, 0); return c; })();
  const k = Math.floor(t * rate); g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = clamp(strength, 0, 1); g.translate(-noise(k) * 300 * size, -noise(k + 0.5) * 300 * size); g.scale(size, size); g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, W / size + 320, H / size + 320); g.restore();
}
/** Real glow: smaller and smaller copies of the light, added together while they are still small, then stretched over the picture once. */
const GLOW = [];
function bloom(g, source, strength, levels = 4) {
  let from = source; const base = Math.min(1, 640 / source.width);
  for (let i = 0; i < levels; i++) { const q = GLOW[i] ??= document.createElement('canvas').getContext('2d'), c = q.canvas, w = Math.max(4, Math.round(source.width * base / 2 ** (i + 0.5))), h = Math.max(4, Math.round(source.height * base / 2 ** (i + 0.5))); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } q.globalCompositeOperation = 'copy'; q.imageSmoothingQuality = 'high'; q.drawImage(from, 0, 0, w, h); from = c; }
  for (let i = levels - 2; i >= 0; i--) { const q = GLOW[i]; q.globalCompositeOperation = 'lighter'; q.drawImage(GLOW[i + 1].canvas, 0, 0, q.canvas.width, q.canvas.height); }
  g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.globalAlpha = clamp(strength * 0.57, 0, 1); g.drawImage(GLOW[0].canvas, 0, 0, W, H); g.restore();
}
/** A smooth band through points, with its own width at each one. The same line is often drawn many times, so which way is sideways at each point is worked out once and kept. */
const ACROSS = new WeakMap(); let RIM = new Float64Array(2048);
function band(g, pts, wide, join) {   // join: add to the current path instead of filling right away
  const n = pts.length, m = n * 2; let side = ACROSS.get(pts); if (RIM.length < m * 2) RIM = new Float64Array(m * 4); const L = RIM;
  if (!side) { side = new Float64Array(m); for (let i = 0; i < n; i++) { const a = pts[i ? i - 1 : 0], b = pts[i < n - 1 ? i + 1 : n - 1], x = b[0] - a[0], y = b[1] - a[1], d = Math.sqrt(x * x + y * y) || 1; side[i * 2] = -y / d; side[i * 2 + 1] = x / d; } ACROSS.set(pts, side); }
  for (let i = 0; i < n; i++) { const q = pts[i], w = wide(i / (n - 1), i), x = side[i * 2] * w, y = side[i * 2 + 1] * w, r = (m - 1 - i) * 2; L[i * 2] = q[0] + x; L[i * 2 + 1] = q[1] + y; L[r] = q[0] - x; L[r + 1] = q[1] - y; }
  if (!join) g.beginPath(); g.moveTo(L[0], L[1]); for (let i = 1; i < m; i++) { const k = i * 2, o = i < m - 1 ? k + 2 : 0; g.quadraticCurveTo(L[k], L[k + 1], (L[k] + L[o]) / 2, (L[k + 1] + L[o + 1]) / 2); } g.closePath(); if (!join) g.fill();
}
/** Thousands of soft glowing grains at once, drawn by the graphics chip in one go. Same grains as drawing them one by one, much less work. */
class Grains {
  constructor(res) {
    this.res = res; this.n = 0; this.data = new Float32Array(8 * 4096); const c = this.canvas = document.createElement('canvas'); c.width = Math.round(W * res); c.height = Math.round(H * res);
    const gl = this.gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) return; c.addEventListener('webglcontextlost', () => { this.gl = null; });
    const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; }, prog = gl.createProgram();
    gl.attachShader(prog, make(gl.VERTEX_SHADER, 'attribute vec4 a;attribute vec4 c;uniform vec2 size;varying vec4 v;varying float kind;varying float px;void main(){float s=max(a.z,2.);px=s;gl_Position=vec4(a.x/size.x*2.-1.,1.-a.y/size.y*2.,0.,1.);gl_PointSize=s;v=vec4(c.rgb,c.a*(a.z/s)*(a.z/s));kind=a.w;}'));
    // The two fades below are the same ones the painted grains use: a crisp one for powder and a hazy one for wisps.
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec4 v;varying float kind;varying float px;float ramp(float r,float p,float q,float a,float b){return r<p?mix(1.,a,r/p):r<q?mix(a,b,(r-p)/(q-p)):r<1.?mix(b,0.,(r-q)/(1.-q)):0.;}void main(){float r=length(gl_PointCoord-.5)*2.;float a=(kind<.5?ramp(r,.3,.62,.902,.333):ramp(r,.35,.7,.4,.086))*v.a;gl_FragColor=vec4(v.rgb*a,a);}'));
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { this.gl = null; return; } gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    for (const [name, at] of [['a', 0], ['c', 16]]) { const k = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, at); }
    gl.uniform2f(gl.getUniformLocation(prog, 'size'), c.width, c.height); gl.viewport(0, 0, c.width, c.height); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
  }
  /** x, y: middle. d: width. rgb: 0 to 1 each. kind: 0 powder, 1 wisp. */
  add(x, y, d, a, rgb, kind) { if (this.n * 8 + 8 > this.data.length) { const more = new Float32Array(this.data.length * 2); more.set(this.data); this.data = more; } const D = this.data, k = this.n++ * 8, r = this.res; D[k] = x * r; D[k + 1] = y * r; D[k + 2] = d * r; D[k + 3] = kind; D[k + 4] = rgb[0]; D[k + 5] = rgb[1]; D[k + 6] = rgb[2]; D[k + 7] = a; }
  flush(g) { const gl = this.gl, n = this.n; this.n = 0; if (!gl || !n) return; gl.clear(gl.COLOR_BUFFER_BIT); gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, n * 8), gl.STREAM_DRAW); gl.drawArrays(gl.POINTS, 0, n); g.globalAlpha = 1; g.drawImage(this.canvas, 0, 0, W, H); }
}
let GRAINS_GL = null; const powder = (res) => { const w = Math.round(W * res), h = Math.round(H * res); if (!GRAINS_GL?.gl || GRAINS_GL.canvas.width !== w || GRAINS_GL.canvas.height !== h) { GRAINS_GL?.gl?.getExtension('WEBGL_lose_context')?.loseContext(); GRAINS_GL = new Grains(res); } return GRAINS_GL; };
const rgbOf = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
// Real pieces of glass, traced around each shard in the photo (numbers are places in a 1300 wide copy of it).
const OUTLINES = ['371,128 440,132 545,150 583,166 582,232 440,237 398,232 383,195', '362,660 420,628 520,596 580,606 584,690 591,775 578,788 487,793 440,750 370,712', '1050,532 1186,566 1160,625 1112,698 1050,702 1028,655 1036,590', '1112,350 1150,358 1298,313 1296,335 1230,415 1140,480 1118,482 1108,420 1092,385', '742,566 784,637 622,632 690,590', '546,448 568,490 600,560 621,615 616,647 580,600 545,530 520,458', '632,358 674,408 655,425 590,447 568,432 558,386', '985,315 1066,352 1062,395 1045,409 1000,375 970,345', '735,265 765,265 804,300 798,322 762,332 745,310 728,280', '660,198 698,222 640,260 590,290 570,280 575,255 620,220', '710,378 777,402 776,458 735,450 680,430 690,395', '105,263 150,285 210,345 195,370 125,402 100,350 93,295', '148,152 200,245 150,255 115,222 118,180', '18,100 58,145 52,200 20,222 0,220 0,140', '700,64 733,75 705,122 680,112 640,88', '202,388 300,386 292,420 205,462 186,455', '308,290 340,320 422,375 415,385 278,370 290,320', '740,458 806,520 765,515 716,490'];
let SHARDS = null;
function shards() {
  const photo = SHARDS ? null : pic('glass-shards'); if (photo) { const s = photo.naturalWidth / 1300; SHARDS = OUTLINES.map((o) => { const P = o.split(' ').map((q) => q.split(',').map((n) => n * s)), x = Math.min(...P.map((q) => q[0])), y = Math.min(...P.map((q) => q[1])), w = Math.max(...P.map((q) => q[0])) - x, h = Math.max(...P.map((q) => q[1])) - y, c = document.createElement('canvas'); c.width = Math.ceil(w * 1.6); c.height = Math.ceil(h * 1.6); const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.scale(1.6, 1.6); trace(q, P, -x, -y); q.clip(); q.fillStyle = '#000'; q.fillRect(0, 0, w, h); q.drawImage(photo, -x, -y); return { c, w, h, big: Math.max(w, h) }; }); }
  return SHARDS;
}
/** The windshield crack as dark ink, for cracks in the floor. */
let INK = null;
function crackInk() { const photo = INK ? null : pic('glass-crack-2'); if (photo) { INK = document.createElement('canvas'); INK.width = INK.height = 512; const q = INK.getContext('2d', { willReadFrequently: true }); q.drawImage(photo, 0, 0, 512, 512); const d = q.getImageData(0, 0, 512, 512); for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = Math.min(255, d.data[i] * 1.5); d.data[i] = 14; d.data[i + 1] = 13; d.data[i + 2] = 12; } q.putImageData(d, 0, 0); } return INK; }
/** One can of spray paint, the way a Photoshop spray brush is built: a soft core, broken into fine specks (Dissolve), with overspray around it. */
function spray(color) {
  const n = 170, [R, G, U] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return [0, 1, 2, 3].map(() => { const c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'), d = q.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2, y - n / 2) / (n / 2), core = Math.exp(-((r / 0.36) ** 2)), mist = Math.exp(-((r / 0.62) ** 2)) * (r < 1 ? 1 : 0); let a = core * 0.16; if (Math.random() < core * 0.55) a = 0.55 + Math.random() * 0.45; else if (Math.random() < mist * 0.05) a = 0.5 + Math.random() * 0.5; const k = (y * n + x) * 4; d.data[k] = R; d.data[k + 1] = G; d.data[k + 2] = U; d.data[k + 3] = a * 255; }
    q.putImageData(d, 0, 0); q.fillStyle = color; for (let i = 0; i < 26; i++) { const a = rand(0, 6.283), r = n / 2 * rand(0.35, 0.97); q.globalAlpha = rand(0.5, 1); q.beginPath(); q.arc(n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r, rand(0.5, 1.5), 0, 7); q.fill(); } return c; });
}
/** Concrete laid flat on the floor, in perspective, fading out where the floor meets the wall. */
function pave(g, top) {
  const photo = pic('concrete'); wipe(g); if (!photo) return false; const n = photo.naturalWidth, sky = top - 26, deep = H - sky, step = 1.5;
  for (let y = top; y < H; y += step) { const z = deep / (y - sky), s = 330 / z, wrap = (z * 0.62) % 2, row = (wrap < 1 ? wrap : 2 - wrap) * n, tall = Math.max(1, Math.min(n * 0.12, n * z * z / deep * step * 0.62));   // the photo flips at each repeat, so there is no seam
    for (let x = W / 2 - Math.ceil(W / 2 / s + 0.5) * s - s * 0.2; x < W; x += s) g.drawImage(photo, 0, Math.min(n - tall, row), n, tall, x, y, s + 0.5, step + 0.4); }
  g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, top, 0, top + 34); q.addColorStop(0, '#0000'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; return true;
}
/** A spinning gold star, folded into bright and dark faces like the ones in the BeatMap film. */
const STARS = {}; function goldStar(colors) { const key = colors[0]; if (STARS[key]) return STARS[key]; const c = STARS[key] = document.createElement('canvas'); c.width = c.height = 120; const q = c.getContext('2d'), at = (i) => { const r = i % 2 ? 24 : 56, a = i * 0.62832 - 1.5708; return [60 + Math.cos(a) * r, 60 + Math.sin(a) * r]; }; for (let i = 0; i < 10; i++) { q.fillStyle = q.strokeStyle = colors[i]; q.beginPath(); q.moveTo(60, 60); q.lineTo(...at(i)); q.lineTo(...at(i + 1)); q.closePath(); q.fill(); q.stroke(); } return c; }
/** A thin four-pointed glint. */
function glint(g, x, y, L) { g.beginPath(); for (let i = 0; i < 8; i++) { const e = i * 0.7854, r = i % 2 ? L * 0.08 : i % 4 ? L * 0.6 : L; g[i ? 'lineTo' : 'moveTo'](x + Math.sin(e) * r, y + Math.cos(e) * r); } g.fill(); }
const speck = (key, value) => p(key, 'Grain', 0, 1, value);

/** One photographic shine: center, four long rays, four short ones, and a halo. Worked out pixel by pixel so it fades like light. */
let FLARE = null;
function flare() {
  if (FLARE) return FLARE; const n = 256, c = FLARE = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'), d = q.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = (x + 0.5 - n / 2) / (n / 2), Y = (y + 0.5 - n / 2) / (n / 2), r = Math.hypot(X, Y), ray = (a, b, thin, long) => Math.exp(-Math.abs(a) / (thin * (1.05 - Math.min(1, Math.abs(b))))) * Math.exp(-Math.abs(b) * long), D = 0.7071, end = clamp((1 - r) * 3, 0, 1);
    const white = Math.exp(-((r / 0.045) ** 2)) * 1.5 + ray(Y, X, 0.011, 3.6) + ray(X, Y, 0.011, 4.6) * 0.9 + (ray((X + Y) * D, (X - Y) * D, 0.009, 11) + ray((X - Y) * D, (X + Y) * D, 0.009, 11)) * 0.5, halo = Math.exp(-r * 8) * 0.55 + Math.exp(-r * 3.6) * 0.13, k = (y * n + x) * 4, a = clamp((white + halo) * end, 0, 1), w = clamp(white / (white + halo + 1e-6), 0, 1);
    d.data[k] = 150 + 105 * w; d.data[k + 1] = 178 + 77 * w; d.data[k + 2] = 255; d.data[k + 3] = a * 255; }
  q.putImageData(d, 0, 0); return c;
}
/** Cuts the corners off a line, twice, so it flows. */
const round = (l) => { for (let k = 0; k < 2; k++) { const o = [l[0]]; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(l[l.length - 1]); l = o; } return l; };
const METAL = [[1.15, '#303030'], [0.95, '#5a5a5a'], [0.76, '#848484'], [0.56, '#adadad'], [0.36, '#d2d2d2'], [0.16, '#f4f4f4']];   // rounded metal: each layer is narrower and brighter
/** A smooth curve through every point (a Catmull-Rom spline). Each point also carries a third number along. */
const bend = (l, n) => { const o = []; for (let i = 0; i < l.length - 1; i++) { const a = l[Math.max(0, i - 1)], b = l[i], c = l[i + 1], d = l[Math.min(l.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, f = (x) => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t * t * t); o.push([f(0), f(1), b[2] + (c[2] - b[2]) * t]); } } o.push(l.at(-1)); return o; };
/** Strands that let go of the hand and hang in the air. A strong move leaves one behind. It dissolves from both ends toward the
 *  middle, and curved thorns grow just ahead of the melting, as if the metal drains into them. The thorns go last. */
class Sigils {
  constructor() { this.list = []; this.now = {}; }
  /** Watches one hand. When a strong move slows down or has gone on long enough, its path is cut loose. */
  watch(j, mark, u, v) {
    const m = this.now[j] ??= { path: [], peak: 0, rest: 0 }, q = mark[j]; if (q[2] > 0.3) { if (!m.path.length) m.start = mark.t; m.path.push([...q]); m.peak = Math.max(m.peak, q[2]); } if (!m.path.length || (q[2] > Math.max(0.3, m.peak * 0.45) && mark.t - m.start < 0.75)) return;
    const raw = m.path, ready = mark.t > m.rest; m.path = []; const peak = m.peak; m.peak = 0; if (!ready || v.stay < 1 || v.air < 0.1) return; const spots = []; let long = 0; for (let i = 0; i < raw.length; i++) { const a = raw[Math.max(0, i - 1)], b = raw[i], c = raw[Math.min(raw.length - 1, i + 1)], z = [(a[0] + b[0] * 2 + c[0]) / 4, (a[1] + b[1] * 2 + c[1]) / 4, 1], last = spots.at(-1); if (last && dist(last, z) < u * 0.12) continue; if (last) long += dist(last, z); spots.push(z); } if (spots.length < 3 || long < u * 0.7) return;
    const path = bend(spots, 6), seed = mark.t * 7.3 + j, thorns = [], many = Math.min(12, Math.round(long / u * 3.4)); for (let i = 0; i < many; i++) { const at = (i + 0.5 + (noise(seed + i) - 0.5) * 0.7) / many; thorns.push({ at, side: (i % 2 ? 1 : -1) * (noise(seed + i * 3) > 0.15 ? 1 : -1), long: 0.17 + noise(seed + i * 5) ** 2 * 0.5, curl: 0.5 + noise(seed + i * 7) * 0.8, lean: 0.25 + noise(seed + i * 9) * 0.35 }); }
    // Each end splits into two long hooks, the way a cyber sigil finishes a line.
    for (const at of [0.015, 0.985]) thorns.push({ at, side: noise(seed + at) > 0.5 ? 1 : -1, long: 0.78, curl: 1.05, lean: 0.04 }, { at, side: noise(seed + at) > 0.5 ? -1 : 1, long: 0.42, curl: 1.5, lean: 0.1 });
    this.list.push({ t: mark.t, path, thorns, seed, u, w: 0.6 + peak * 0.4 }); m.rest = mark.t + 0.35;
  }
  draw(B, v, shapes, threads, lights) {
    this.list = this.list.filter((o) => B.t >= o.t && B.t - o.t < v.air && !(o.out && B.t - o.out > 0.5)); const extra = this.list.filter((o) => !o.out).length - v.stay; this.list.filter((o) => !o.out).slice(0, Math.max(0, extra)).forEach((o) => { o.out = B.t; });
    for (const o of this.list) {
      const f = (B.t - o.t) / v.air, u = o.u, M = o.path.length - 1, gone = o.out ? 1 - (B.t - o.out) / 0.5 : 1, rise = f * f * u * 0.1, smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
      const line = o.path.map(([x, y], i) => [x + Math.sin(B.t * 0.7 + o.seed + i * 0.05) * u * 0.025 * f, y - rise + Math.cos(B.t * 0.6 + o.seed + i * 0.04) * u * 0.025 * f]), front = clamp((f - 0.22) / 0.5, 0, 1) * 1.2, W0 = u * 0.05 * v.thick * Math.max(0.35, v.liquid) * o.w * gone;
      const left = (t) => smooth((Math.min(t, 1 - t) * 2 - front) / 0.2 + 1) * Math.min(1, Math.min(t, 1 - t) * 9 + 0.15); if (front < 1.19) { shapes.push([line, (t) => W0 * left(t) * (0.75 + 0.25 * Math.sin(t * 8 + o.seed))]); threads.push([line.map(([x, y], i) => [x + Math.sin(i / M * 3.14) * u * 0.05, y - Math.sin(i / M * 3.14) * u * 0.04]), 0.7 * B.k, 0.7 * gone, 1, left]); }
      if (v.thorn > 0.02) o.thorns.forEach((h, n) => {
        const deep = Math.min(h.at, 1 - h.at) * 2, born = 0.1 + deep * 0.36, grow = smooth((f - born) / 0.24), die = smooth((f - born - 0.34) / (0.66 - deep * 0.36)); if (grow < 0.02 || die > 0.98) return;
        // Thorns sweep toward the nearest end of the strand, then hook away from it.
        const i = Math.round(h.at * M), a = line[Math.max(0, i - 3)], b = line[Math.min(M, i + 3)], way = h.at < 0.5 ? -1 : 1, L = u * h.long * v.thorn * grow, K = 12; let ang = Math.atan2((b[1] - a[1]) * way, (b[0] - a[0]) * way) + h.side * h.lean, [x, y] = line[i]; const path = [[x, y]]; for (let k = 0; k < K; k++) { ang += h.side * h.curl / K * (0.3 + k / K * 1.4); x += Math.cos(ang) * L / K; y += Math.sin(ang) * L / K; path.push([x, y]); }
        const w = u * 0.036 * v.thick * (0.6 + h.long) * o.w * gone * Math.min(1, grow * 2) * (1 - die) ** 0.7; shapes.push([path, (t) => w * (1 - t) ** 1.15 * smooth((t - die * 0.8) / 0.12 + 1) + 0.15 * B.k * (1 - die)]); if (h.long > 0.3) { threads.push([path, 0.8 * B.k, (1 - die) * gone * 0.9, 1, (t) => 1 - t * 0.7]); if (n % 2 === 0) lights.push({ x, y, seed: o.seed + n * 3, a: grow * (1 - die) * gone }); }
      });
    }
  }
}
/** A trail of liquid metal behind each hand. It stays exactly where the hand went, so nothing grows, swings, or branches off. Fast
 *  parts of the move leave more metal than slow ones, and the oldest part melts first. This only draws how THICK the metal is. */
class Trails {
  constructor() { this.heat = {}; this.marks = []; this.sigils = new Sigils(); }
  draw(g, B, dt, v) {
    const P = B.P, u = B.u, shapes = [], lights = [], threads = [], ease = (q) => 1 - Math.exp(-dt / q), joints = { 9: 1, 10: 1, 15: 0.85, 16: 0.85 }; wipe(g); let most = 0.6;
    for (const j in joints) { const now = B.speed[j] * joints[j], was = this.heat[j] ?? 0; this.heat[j] = was + (now - was) * ease(now > was ? 0.05 : 0.16); most = Math.max(most, this.heat[j]); }
    // Remember where each hand and foot is, and how much metal it leaves there.
    const mark = { t: B.t }; for (const j in joints) { const q = P[j], e = P[j - 2], hand = j < 11 ? 0.22 : 0; mark[j] = [q[0] + (q[0] - e[0]) * hand, q[1] + (q[1] - e[1]) * hand, clamp((this.heat[j] - 0.7) / 3 * v.grow, 0, 1) * (this.heat[j] / most) ** (v.focus * 3)]; }
    if (this.marks.length && B.t < this.marks.at(-1).t) { this.marks = []; this.sigils = new Sigils(); } for (const j of [9, 10]) this.sigils.watch(j, mark, u, v); this.sigils.draw(B, v, shapes, threads, lights); this.marks.push(mark); while (this.marks.length && this.marks[0].t < B.t - v.trail) this.marks.shift(); const past = this.marks, N = past.length; if (N > 4) for (const j in joints) {
      const leg = j > 12, much = leg ? Math.min(1, v.legs) : 1; if (much < 0.02) continue; const spots = [], step = Math.max(1, Math.floor(N / 30)); let peak = 0;
      for (let i = N - 1; i >= 0; i -= step) { let x = 0, y = 0, w = 0, k = 0; const reach = Math.min(3, N - 1 - i, i); for (let d = -reach; d <= reach; d++) { const q = past[i + d][j], z = 4 - Math.abs(d); x += q[0] * z; y += q[1] * z; w += q[2] * z; k += z; } const age = (B.t - past[i].t) / v.trail, fade = clamp(1 - age, 0, 1) ** 1.2; peak = Math.max(peak, w / k * fade); const q = [x / k, y / k + age * age * u * 0.06, w / k * fade], last = spots.at(-1); if (!last || dist(last, q) > u * 0.09) spots.push(q); else last[2] = Math.max(last[2], q[2] * 0.98); }
      if (peak < 0.04 || spots.length < 3) continue; while (spots.length > 3 && spots.at(-1)[2] < 0.01) spots.pop();
      // A fast hand jumps a long way between camera frames, so run a smooth curve through the spots instead of straight lines.
      const path = bend(spots, 6), M = path.length - 1, metal = (t) => { const a = clamp(t, 0, 1) * M, i = Math.floor(a), f = a - i; return path[i][2] * (1 - f) + path[Math.min(M, i + 1)][2] * f; };
      const across = path.map((q, i) => { const a = path[Math.max(0, i - 4)], b = path[Math.min(M, i + 4)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) + u * 0.02; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
      // Every strand follows the same path side by side. The ribbon closes at both ends, so it never fans out.
      const strand = (off, seed) => (path.map((q, i) => { const t = i / M, o = off * u * v.ribbon * Math.sin(Math.min(1, t * 1.15 + 0.06) * 3.1416) ** 0.7 * Math.min(1, q[2] * 2.5) * (0.75 + 0.25 * Math.sin(t * 3 - B.t * 0.7 + seed)); return [q[0] + across[i][0] * o, q[1] + across[i][1] * o]; }));
      const seed = j * 17, body = (t) => u * 0.05 * v.thick * v.liquid * much * metal(t) ** 0.8 * (0.8 + 0.2 * Math.sin(t * 9 - B.t * 1.6 + seed));
      if (v.liquid > 0.02) { shapes.push([strand(0, seed), body]); if (!leg) shapes.push([strand(0.28, seed + 2), (t) => body(t) * 0.45]); }
      const many = Math.round(v.strings * (leg ? 0.4 : 1)); for (let n = 0; n < many; n++) { const off = many < 2 ? 0 : (n / (many - 1) - 0.5) + (noise(seed + n * 5) - 0.5) * 0.12; threads.push([strand(off, seed + 1), (0.55 + noise(seed + n * 3) * 0.5) * B.k, much * (0.35 + noise(seed + n * 7) * 0.6), n, (t) => Math.min(1, metal(t) * 1.8)]); }
      if (peak > 0.3) { const q = path[Math.min(M, 14)]; lights.push({ x: q[0], y: q[1], seed: seed + 3, a: peak * much }); }
    }
    for (const s of shapes) s.push(s[0].map((q, i, l) => s[1](i / (l.length - 1), i)));
    for (const [f, c] of METAL) { g.fillStyle = c; for (const [path, , wide] of shapes) band(g, path, (t, i) => Math.max(0.05, wide[i] * f)); }
    return { lights, threads };
  }
}
/** Floating loops of liquid metal that open out of the upper back and close back into it, like the field lines around a magnet. No
 *  gravity and no whip: every point drifts slowly toward its place. The side whose arm is moving opens most, and only the part of a
 *  loop near a moving joint gets pulled. When the dancer stops, the metal thins, sags, and melts away. */
class BackLoops {
  constructor() {
    this.side = [1, -1]; this.size = [0, 0]; this.heat = [0, 0]; this.loops = [];
    // [first root: across from the spine, down the back; second root; direction; height]
    [[[0.6, 0.06, 0.3, 0.44, -0.42, 1.25], [0.5, 0.02, 0.35, 0.24, -0.8, 0.72], [0.55, 0.2, 0.3, 0.6, 0.12, 0.85]], [[0.6, 0.1, 0.3, 0.5, -0.12, 1.12], [0.5, 0.02, 0.3, 0.34, -0.62, 0.98], [0.5, 0.26, 0.35, 0.62, 0.3, 0.62]]].forEach((rows, half) => rows.forEach(([a, b, c, d, dir, tall], n) => this.loops.push({ half, a, b, c, d, dir, tall, n, seed: half * 31 + n * 5.9 + 1, q: null, gate: 0 })));
  }
  draw(g, B, dt, v, A, strike, out) {
    if (v.long < 0.02) return; const P = B.P, u = B.u, N = 26, shapes = [], balls = [], ease = (q) => 1 - Math.exp(-dt / q), old = B.past(0.08), mid = (a, b) => [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2], neck = mid(5, 6), hip = mid(11, 12), down = [hip[0] - neck[0], hip[1] - neck[1]], fade = [0, 0];
    [[5, 7, 9], [6, 8, 10]].forEach(([sh, el, wr], h) => { const now = Math.max(B.speed[el] * 1.3, B.speed[wr], B.speed[sh] * 1.6); this.heat[h] += (now - this.heat[h]) * ease(now > this.heat[h] ? 0.1 : 0.45); const w = clamp((P[sh][0] - neck[0]) / (u * 0.3), -1, 1); this.side[h] += ((Math.abs(w) < 0.3 ? Math.sign(this.side[h]) * 0.4 : w) - this.side[h]) * ease(0.25); });
    const most = Math.max(0.6, ...this.heat); for (const h of [0, 1]) { const go = clamp(v.rest + Math.max(0, this.heat[h] - 0.7) / 4 * v.grow * (this.heat[h] / most) ** (v.focus * 5) + strike * 0.1, 0, 1), is = this.size[h]; this.size[h] = is + (go - is) * ease(go > is ? 0.3 : 0.2 + v.melt); fade[h] = go < is ? 1 : 0; }
    const pulls = [7, 8, 9, 10].map((j) => ({ x: P[j][0], y: P[j][1], vx: (P[j][0] - old[j][0]) / 0.08, vy: (P[j][1] - old[j][1]) / 0.08 })).filter((z) => Math.hypot(z.vx, z.vy) > u * 0.5), wide = (0.15 + v.reach * 0.75) * u;
    const rank = (o) => this.size[o.half] - o.n * 0.12 + (o.pick ? 0.1 : 0), top = [...this.loops].sort((a, b) => rank(b) - rank(a)).slice(0, v.most);
    for (const o of this.loops) {
      o.pick = top.includes(o); o.gate += ((o.pick ? 1 : 0) - o.gate) * ease(0.35); const live = o.gate * clamp((this.size[o.half] - 0.1) * 1.15, 0, 1); if (live < 0.012) { o.q = null; o.sag = 0; continue; }
      const S = P[5 + o.half], side = this.side[o.half], at = (x, y) => [neck[0] + (S[0] - neck[0]) * x + down[0] * y, neck[1] + (S[1] - neck[1]) * x + down[1] * y], R0 = at(o.a, o.b), R1 = at(o.c, o.d), mx = (R0[0] + R1[0]) / 2, my = (R0[1] + R1[1]) / 2; o.sag = (o.sag ?? 0) + ((fade[o.half] ? 1 - live : 0) - (o.sag ?? 0)) * ease(0.3);
      // Resting shape: an uneven petal that breathes. The music opens it a little wider.
      const beat = A.bars[Math.floor(noise(o.seed) * 20) + 2] * v.music, dir = o.dir + Math.sin(B.t * 0.55 + o.seed) * 0.16 * v.float, nx = Math.cos(dir) * side, ny = Math.sin(dir), tx = -Math.sin(dir) * side, ty = Math.cos(dir), tall = u * v.long * o.tall * (0.85 + noise(o.seed + 9) * 0.3) * live ** 0.6 * (1 + beat * 0.14 + Math.sin(B.t * 0.8 + o.seed * 2) * 0.06 * v.float), rx = tall * (0.1 + v.open * (0.2 + noise(o.seed + 4) * 0.16)), face = tx * (R1[0] - R0[0]) + ty * (R1[1] - R0[1]) >= 0 ? 1 : -1, goal = [];
      for (let i = 0; i < N; i++) { const t = i / (N - 1), a = 0.42 + t * (6.2832 - 0.84), hump = Math.sin(t * 3.1416), up = (1 - Math.cos(a)) * tall * 0.5, X = -Math.sin(a) * rx * face * (0.55 + 0.75 * hump ** 2 + 0.2 * Math.sin(B.t * 0.5 + o.seed + t * 6)) + (Math.sin(o.seed * 2.1 + B.t * 0.3) * 0.25 + (noise(o.seed + 6) < 0.5 ? -0.34 : 0.34)) * up * up / (tall || 1) + Math.sin(t * 7 + B.t * 0.45 + o.seed) * tall * 0.09 * hump; goal.push([mx + tx * X + nx * up, my + ty * X + ny * up + o.sag * v.melt * u * 0.45 * hump ** 2]); }
      const e0 = [R0[0] - goal[0][0], R0[1] - goal[0][1]], e1 = [R1[0] - goal[N - 1][0], R1[1] - goal[N - 1][1]]; goal.forEach((q, i) => { const t = i / (N - 1), a = (1 - t) ** 4, b = t ** 4; q[0] += e0[0] * a + e1[0] * b; q[1] += e0[1] * a + e1[1] * b; });
      if (!o.q || dist(o.at, [mx, my]) > u * 1.2) { o.q = goal.map((q) => [...q]); o.r0 = R0; o.r1 = R1; }
      o.q.forEach((q, i) => {
        // Carried with the body, minus a little drift, then it floats into place. The far end of the loop is the slowest.
        const t = i / (N - 1), hump = Math.sin(t * 3.1416), keep = 1 - v.drag * 0.45 * hump; q[0] += ((R0[0] - o.r0[0]) * (1 - t) + (R1[0] - o.r1[0]) * t) * keep; q[1] += ((R0[1] - o.r0[1]) * (1 - t) + (R1[1] - o.r1[1]) * t) * keep;
        let gx = goal[i][0], gy = goal[i][1]; for (const z of pulls) { const w = Math.exp(-(((q[0] - z.x) ** 2 + (q[1] - z.y) ** 2) / (wide * wide))) * v.local * 0.085 * hump; gx -= clamp(z.vx * w, -u * 0.5, u * 0.5); gy -= clamp(z.vy * w, -u * 0.5, u * 0.5); }
        const k = i === 0 || i === N - 1 ? 1 : ease(0.04 + v.float * 0.34 * hump); q[0] += (gx - q[0]) * k; q[1] += (gy - q[1]) * k;
      }); o.at = [mx, my]; o.r0 = R0; o.r1 = R1;
      const copy = (k, wob, z, turn) => o.q.map((q, i) => { const t = i / (N - 1), bx = R0[0] + (R1[0] - R0[0]) * t, by = R0[1] + (R1[1] - R0[1]) * t, a = (Math.sin(B.t * 0.6 + z) * wob + turn) * Math.sin(t * 3.1416), X = (q[0] - bx) * k, Y = (q[1] - by) * k; return [bx + X * Math.cos(a) - Y * Math.sin(a), by + X * Math.sin(a) + Y * Math.cos(a)]; });
      const w = u * 0.078 * v.thick * Math.min(1, live * 1.3) ** 1.4; shapes.push([round(o.q), (t) => w * (0.09 + 0.95 * Math.abs(t * 2 - 1) ** 2.6 + 0.42 * Math.exp(-(((t - 0.36 - 0.1 * Math.sin(B.t * 0.35 + o.seed)) / 0.1) ** 2))) + 0.3 * B.k]); balls.push([...R0, w * 1.1], [...R1, w * 1.1]);
      for (let k = 0; k < v.halo; k++) { const z = o.seed * 3 + k * 4.7; out.threads.push([copy(0.6 + noise(z) * 0.75, 0.12 + noise(z + 1) * 0.14, z, (noise(z + 5) - 0.5) * 0.9), (0.35 + noise(z + 2) * 0.5) * B.k, Math.min(1, live * 1.5) * (0.25 + noise(z + 3) * 0.6), 1]); }
      if (live > 0.25) out.lights.push({ x: o.q[9][0], y: o.q[9][1], seed: o.seed + 60, a: live });
    }
    g.globalCompositeOperation = 'lighten'; for (const [f, c] of METAL) { g.fillStyle = c; for (const [path, w] of shapes) band(g, path, (t, i) => Math.max(0.1, w(t, i) * f)); g.beginPath(); for (const [x, y, q] of balls) { g.moveTo(x + q * f, y); g.arc(x, y, q * f, 0, 7); } g.fill(); } g.globalCompositeOperation = 'source-over';
  }
}
/** Settings for a visual: what was saved, or the defaults. A reworked visual can keep a few values from its last version. */
export function settings(saved, v) {
  const d = { ...Object.fromEntries(v.params.map((q) => [q.key, q.value])), accent: v.accent }, mine = saved[v.id], was = v.keep && saved[v.keep.id];
  for (const k in d) { const x = mine ? mine[k] : was && v.keep.keys.includes(k) ? was[k] : undefined; if (typeof x === typeof d[k]) d[k] = x; } return d;
}

/** What the stage shows before it knows the style: the plain camera picture and a quiet line of sound. */
export const WAITING = { style: '', name: 'Waiting', dark: true, accent: COLOR.gray, params: [], mask: 'powder',
  make() { return (g, B, dt, v, A, F) => {
    room(g, F, 'grade', { mixing: 0.25, dim: 0.88, dark: '#141416', light: '#f3efe6' }); if (!B.P) return;
    g.strokeStyle = COLOR.bone; g.lineWidth = 1.4; g.globalAlpha = 0.55; g.beginPath();
    for (let i = 0; i <= 48; i++) { const n = A.bars[i < 24 ? 23 - i : Math.min(23, i - 24)]; g.lineTo(i / 48 * W, B.floor - n * 46 * (0.6 + 0.4 * Math.sin(i * 1.7))); }
    g.stroke(); g.globalAlpha = 1; g.drawImage(F.body, 0, 0, W, H);
  }; } };

// ---- color sets. Picking a color swaps every color that belongs to it, not just one part. ----
const toHsl = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), a = Math.max(r, g, b), z = Math.min(r, g, b), d = a - z, l = (a + z) / 2; return [d ? 60 * (a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
const toHex = (h, s, l) => '#' + [0, 8, 4].map((n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
/** Moves a color, or a whole set of them, around the color wheel. How light and how strong they are stays the same. */
const turn = (c, deg) => typeof c === 'string' ? (([h, q, l]) => toHex((h + deg + 720) % 360, q, l))(toHsl(c)) : Array.isArray(c) ? c.map((x) => turn(x, deg)) : Object.fromEntries(Object.entries(c).map(([k, x]) => [k, turn(x, deg)]));
const blendHex = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
/** The original colors of each visual. */
const TONE = {
  Locking: { wall: '#ff8c8c', bars: '#ff4f86', paper: '#fff5ee' },
  Waacking: { dark: '#1d0820', light: '#f0a0cc', spots: ['#ffe2b0', '#ffb45a', '#ff9fb0'], beam: '#ffe0b0', wires: ['#ff7a3c', '#ffb23e', '#ffd98a', '#ff9f5a', '#ff6f91', '#ffe7bd'], mid: '#ffc24a', core: '#fff3d6', side: '#ffe9bd', pd: '#2a0c26', pl: '#ffdcae', edge: '#0b0410', glint: '#fff8e2', star: ['#d98a1c', '#fff3c4', '#a85c10', '#ffd873', '#8a480c', '#f2b03a', '#b96b14', '#ffe59a', '#e89c2a', '#fff0b8'] },
  Krump: { wall: '#cfcbc2', line: '#eee9de', skin: '#f6f3ea', stone: '#d8d5cf', chip: '#eef4f3', glass: null },
  House: { dark: '#0d0b2c', light: '#a9c4ff', arcs: ['#5a7bff', '#33d6ff', '#7dffb0', '#b98bff', '#ff8ad8', '#ff4f8f'], pd: '#191042', pl: '#fff0f6', drop: '#2a6f9c' },
  Breaking: { paint: [null, '#2fb6b0', '#26262a', '#f7c948'] },
  'Middle hip-hop': { dark: '#0f2c21', light: '#a9c9a4', dusk: '#0f2a20', bar: '#ff7a3c' },
  'LA hip-hop': { dark: '#0a0c18', light: '#b3bff2', dusk: '#070912', thread: '#e6ebff', hair: '#dfe6ff' },
  'Street jazz': { inks: ['#f5b41f', '#12a59c'], music: '#3f68d8', paper: '#fbf3e4' },
  'Ballet jazz': { dark: '#2a0f24', light: '#ffb8da', dusk: '#1c0817', g2: '#ffe6f3', g3: '#cdbdf0', pl: '#f3b6d6', pd: '#2b0c22' },
};
const toned = (style, v) => v.tones ?? TONE[style];
const around = (style, from, list) => list.map(([name, accent, own]) => ({ name, accent, show: [accent], tones: accent === from ? TONE[style] : { ...turn(TONE[style], toHsl(accent)[0] - toHsl(from)[0]), ...own } }));   // own: colors that shouldn't just be turned. Dark orange and dark yellow look brown, so those get a plum or deep blue room.
const room4 = (h) => ({ dark: toHex(h, 0.6, 0.075), light: toHex(h, 0.72, 0.78), pd: toHex(h, 0.55, 0.105), edge: toHex(h, 0.6, 0.03) }), PLUM = { dark: '#200b24', light: '#e9a6dc', dusk: '#140718' };
const smash = (name, c) => ({ name, accent: c, show: [c], tones: { wall: blendHex(c, '#ffffff', 0.12), line: c, skin: blendHex(c, '#ffffff', 0.72), stone: blendHex(c, '#d8d5cf', 0.45), chip: blendHex(c, '#ffffff', 0.4), glass: c } });
/** The choices people see. The first one is always the original. */
export const SCHEMES = {
  Popping: [['Lime', '#b6ff2e'], ['Cyan', '#3fd8ff'], ['Hot pink', '#ff5fa2', '#dc8fd0'], ['Coral', '#ff6f52', '#b98fd6'], ['Violet', '#9a5cff']].map(([name, accent, wall], i) => ({ name, accent, show: [accent], tones: i ? { wall: wall ?? blendHex(accent, '#c9cdc2', 0.35) } : undefined })),
  // Bright candy print colors: a light wall and a strong opposite, so nothing turns muddy.
  Locking: [['Coral and aqua', '#0fb5b0', '#ff8c8c', '#ff4f86'], ['Pink and cobalt', '#3a5bff', '#ff9ecb', '#ff5aa5'], ['Sky and cherry', '#ff3f6c', '#7cc8ff', '#3f8fff'], ['Mint and magenta', '#f0459c', '#7fe3c0', '#1fb8a2'], ['Lilac and tangerine', '#ff7a3c', '#b9a2ff', '#7d5cff']].map(([name, accent, wall, bars]) => ({ name, accent, show: [wall, accent], tones: { ...TONE.Locking, wall, bars } })),
  Waacking: around('Waacking', '#ff9410', [['Gold', '#ff9410'], ['Rose', '#ff3f86', room4(315)], ['Violet', '#a04dff', room4(268)], ['Ice blue', '#1fa2ff', room4(212)], ['Emerald', '#17d884', room4(165)]]),
  Krump: [{ name: 'Black and white', accent: '#eee9de', show: ['#eee9de'], tones: TONE.Krump }, smash('Red', '#ff2f4f'), smash('Hot pink', '#ff4fa3'), smash('Cobalt', '#3d7bff'), smash('Violet', '#a15cff')],
  House: [['Blue', '#429cf0', 0], ['Aqua', '#25cfc4', 24], ['Emerald', '#22c07a', 24], ['Violet', '#8f6bff', 28], ['Pink', '#ff6fb8', 26]].map(([name, accent, wide]) => ({ name, accent, show: [accent], tones: wide ? { ...turn(TONE.House, toHsl(accent)[0] - toHsl('#429cf0')[0]), pl: blendHex(accent, '#ffffff', 0.86), arcs: [-1, -0.6, -0.2, 0.2, 0.6, 1].map((k, i) => blendHex(turn(accent, k * wide), '#ffffff', i % 2 ? 0.25 : 0)) } : TONE.House })),
  Breaking: [['Orange, teal, yellow', '#ef7a2c', '#2fb6b0', '#26262a', '#f7c948'], ['Pink, cobalt, sky', '#ff4f95', '#2f5bd8', '#1d2140', '#7fd0f2'], ['Red, cream, forest', '#d93a2b', '#f1e4c8', '#1f4a38', '#f29a7a'], ['Violet, mint, coral', '#8a55e6', '#63d6a8', '#2a1f3d', '#ff8268'], ['Lime, magenta, blue', '#a8d92c', '#d436a0', '#20242c', '#3f9ff2']].map(([name, ...paint]) => ({ name, accent: paint[0], show: [paint[0], paint[1], paint[3]], tones: { paint } })),
  'Middle hip-hop': [['Green and yellow', '#ffd23f', '#0f2c21', '#a9c9a4', '#0f2a20', '#ff7a3c', '#2f6b4c'], ['Navy and pink', '#ff8fb8', '#101c3c', '#a3b6e6', '#0e1836', '#7fd0ff', '#2f4c96'], ['Wine and peach', '#ffa873', '#3a0f1c', '#e0a6a6', '#300c18', '#ffd0b0', '#8a2c44'], ['Purple and sky', '#7fcdf5', '#26143f', '#c0a8e8', '#1f1036', '#ff8fd0', '#5c3a94'], ['Teal and coral', '#ff7560', '#08302f', '#9ccfca', '#072827', '#ffc0a0', '#1c7470']].map(([name, accent, dark, light, dusk, bar, wall]) => ({ name, accent, show: [wall, accent], tones: { dark, light, dusk, bar } })),
  'LA hip-hop': around('LA hip-hop', '#a7b9ff', [['Ice', '#a7b9ff'], ['Rose metal', '#ff9fc4', { dark: '#230b2a', light: '#f0a6d8', dusk: '#15071a' }], ['Sunset', '#ff8f7a', PLUM], ['Acid', '#c9f24a', { dark: '#06151c', light: '#a6dfe8', dusk: '#040e13' }], ['Violet', '#c58bff']]).map((o, i) => i ? { ...o, tones: { ...o.tones, metal: o.accent } } : o),
  'Street jazz': [['Pink, teal, yellow', '#f0628c', '#f5b41f', '#12a59c', '#3f68d8', '#fbf3e4'], ['Red, blue, peach', '#e2402f', '#f7a98a', '#3c62d6', '#1f2f6b', '#faf1e6'], ['Violet, green, orange', '#8b5bd6', '#f58a3c', '#3fae6a', '#c43f8e', '#f6f0ea'], ['Cobalt, pink, mint', '#2f5be0', '#ff9cc2', '#5cc9a8', '#e2553f', '#f4f2ee'], ['Forest, coral, lilac', '#1f7a55', '#ff7f66', '#a58be6', '#ff8fb8', '#f8f4ee']].map(([name, accent, a, b, music, paper]) => ({ name, accent, show: [accent, a, b], tones: { inks: [a, b], music, paper } })),
  'Ballet jazz': around('Ballet jazz', '#ee9bc9', [['Pink', '#ee9bc9'], ['Lilac', '#b99bee'], ['Sky', '#8fc6f2'], ['Mint', '#8fe6c4'], ['Coral', '#ff9a94', { dark: '#2a0f2a', light: '#ffb8da', dusk: '#1a081c', pd: '#2b0c2a' }]]),
};

export const VISUALS = [
  { style: 'Popping', mask: 'fluid', id: 'Popping 5', name: 'Ferrofluid', accent: '#b6ff2e', dark: true, from: 'Your lime liquid network reference',
    what: 'A pop pulls a web of liquid out of that spot. The strands thin out, snap into drops, and some of the liquid stays behind and drips. The music raises spikes in a pool along the bottom.',
    params: [p('level', 'Pop needed', 0.4, 4, 0.796), p('reach', 'Size of the web', 0.2, 1.8, 0.76), p('thick', 'Liquid thickness', 0.4, 2.5, 0.4), p('stick', 'Stickiness', 1.5, 9, 2.175), p('hold', 'Time before it dissolves', 0, 1, 0.16), p('melt', 'Dissolve time', 0.1, 1.5, 0.254), p('left', 'Leftover drops', 0, 1, 0), p('gloss', 'Shine', 0, 1, 0.36), p('music', 'Music spikes', 0, 2, 1.22), p('ripple', 'Dark ripples', 0, 1, 0.42), speck('grain', 0.34), ...both(0.43, 0.8)],
    make(res) {
      const stop = new Stop(0.26, 0.75), peak = new Array(17).fill(0), NEXT = { 0: [5, 6], 5: [7, 11], 6: [8, 12], 7: [5, 9], 8: [6, 10], 9: [7], 10: [8], 11: [13, 5], 12: [14, 6], 13: [11, 15], 14: [12, 16], 15: [13], 16: [14] }, fine = Math.min(res, 1.5); let webs = [], loose = [], bands = null;
      // Dark, stretched ripples for the wall, like the backdrop of the reference.
      const ripples = () => { const w = 480, h = 600, c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'), d = q.createImageData(w, h), val = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), n = (u, v) => noise(u * 13.1 + v * 57.7); return (n(i, j) * (1 - s) + n(i + 1, j) * s) * (1 - t) + (n(i, j + 1) * (1 - s) + n(i + 1, j + 1) * s) * t; }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x / w * 250, Y = y / h * 312, e = Math.sin(Y * 0.17 + val(X * 0.018, Y * 0.034) * 21 + val(X * 0.05 + 9, Y * 0.07) * 3.4); d.data[(y * w + x) * 4 + 3] = clamp((e - 0.12) * 3.2, 0, 1) * 255; } q.putImageData(d, 0, 0); return c; };
      return (g, B, dt, v, A, F) => {
        const k = B.k; room(g, F, 'grade', { mixing: v.back, dim: 1 - v.back * 0.46, dark: '#0a0b09', light: v.tones?.wall ?? '#c9cdc2', contrast: 1.12 }); dusk(g, B, '#070806', v.back * 1.05);
        bands ??= ripples(); g.globalAlpha = v.ripple; g.imageSmoothingQuality = 'high'; g.drawImage(bands, -20 + Math.sin(B.t * 0.13) * 18, -10 + Math.sin(B.t * 0.17) * 9, W + 40, H + 20); g.globalAlpha = 1;
        // Music: a pool of ferrofluid. Each band pulls up a spike, the way a magnet does.
        const n = 26, gap = W / n, pool = [[-10, H + 5, W + 10, H + 5, 10, 10, 0]]; for (let i = 0; i < n; i++) { const m = A.bars[Math.min(23, Math.abs(i - (n - 1) / 2) * 2 | 0)] * v.music; pool.push([(i + 0.5) * gap, H + 8, (i + 0.5) * gap + Math.sin(B.t * 1.3 + i) * 1.5, H - 3 - m * 78, gap * 0.46, 0.5, gap * 0.1]); }
        liquid(g, pool, { ink: v.accent, k: 3, gloss: v.gloss }, W, H, fine); person(g, F, 'grade', { mixing: v.you, contrast: 1.1 + v.you * 0.3, dark: '#0a0c07', light: '#f1f4e6' });
        B.speed.forEach((q, j) => { peak[j] = Math.max(q, peak[j] * Math.exp(-dt / 0.18)); });
        if (stop.check(B.t, B.energy, v.level, dt)) {
          const j = [0, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].reduce((a, c) => peak[c] > peak[a] ? c : a), R = v.reach * B.u, m = 5 + (Math.random() * 3 | 0), turn = rand(0, 6.28), long = Math.random() * m | 0, free = [];
          for (let i = 0; i < m; i++) { const e = turn + (i + rand(-0.32, 0.32)) / m * 6.2832, r = R * (i === long ? rand(1.25, 1.6) : rand(0.42, 0.95)); free.push({ x: Math.cos(e) * r, y: Math.sin(e) * r * 0.9, r: rand(1.6, 5.4) * k, s: rand(0, 6.28), late: rand(0, 0.05) }); }
          webs.push({ t: B.t, j, free, ring: free.map(() => Math.random() < 0.62), x: B.P[j][0], y: B.P[j][1], r: rand(5, 7.5) * k }); webs = webs.slice(-2);
        }
        const parts = [], strand = (x1, y1, x2, y2, a, b, thin) => { const mean = (a + b) / 2; parts.push([x1, y1, x2, y2, a, b, Math.max(0, mean - 1.25 * k * v.thick) + thin * (mean + 2.5 * k)]); };
        webs = webs.filter((q) => {
          const age = B.t - q.t, gone = clamp((age - 0.12 - v.hold) / v.melt, 0, 1), pull = 1 - Math.exp(-dt / 0.04), T = v.thick, fat = (1 - gone) ** 0.6; q.x += (B.P[q.j][0] - q.x) * pull; q.y += (B.P[q.j][1] - q.y) * pull;
          const at = q.free.map((f) => { const e = clamp((age - f.late) / 0.13, 0, 1), out = 1 + 1.9 * (e - 1) ** 3 + 0.9 * (e - 1) ** 2, sag = gone * gone * 26 * k; return [q.x + f.x * out + Math.sin(B.t * 3 + f.s) * 1.6, q.y + f.y * out + Math.cos(B.t * 2.6 + f.s) * 1.6 + sag]; });
          at.forEach((o, i) => { const f = q.free[i], b = (i + 1) % at.length; strand(q.x, q.y, o[0], o[1], q.r * T * fat, f.r * T * fat, gone * 1.1); if (q.ring[i]) strand(o[0], o[1], at[b][0], at[b][1], f.r * T * fat * 0.8, q.free[b].r * T * fat * 0.8, gone * 1.5); });
          for (const c of NEXT[q.j]) { const o = B.P[c], e = Math.min(1, age / 0.1) * 0.6; strand(q.x, q.y, q.x + (o[0] - q.x) * e, q.y + (o[1] - q.y) * e, q.r * T * fat * 0.9, 2.6 * k * T * fat, gone * 0.8); }
          if (gone > 0.42 && !q.shed) { q.shed = true; at.forEach((o, i) => { if (Math.random() < v.left) loose.push({ x: o[0], y: o[1], r: (q.free[i].r * 0.75 + 1.3 * k) * T, vy: 0, wait: rand(0.1, 1.4), tail: 0 }); }); }
          return gone < 1;
        });
        // What is left behind hangs for a moment, then runs down into the pool.
        loose = loose.filter((d) => { d.wait -= dt; if (d.wait < 0) { d.vy += (150 * k - d.vy) * (1 - Math.exp(-dt / 0.5)); d.y += d.vy * dt; d.tail += (d.vy * 0.16 - d.tail) * (1 - Math.exp(-dt / 0.2)); } d.r *= Math.exp(-dt / 7); return d.y < H + 4 && d.r > 0.7; }).slice(-22);
        for (const d of loose) parts.push([d.x, d.y - d.tail, d.x, d.y, d.r * (d.tail > 2 ? 0.35 : 0.9), d.r, 0]);
        liquid(g, parts, { ink: v.accent, k: v.stick * k, gloss: v.gloss }, W, H, fine); grain(g, 'digital', v.grain, B.t);
      };
    } },
  { style: 'Locking', mask: 'dots', id: 'Locking 4', name: 'Flash photo stamps', accent: '#0fb5b0', from: 'Soul Cal Freestyle story, and your halftone reference',
    what: 'The dancer looks like a saturated flash photo from an old digital camera, torn out and pasted down. Every freeze prints the pose again. The whole wall is one tight halftone grid.',
    params: [p('level', 'Freeze needed', 0.3, 5, 0.8), p('keep', 'Stamps kept', 1, 6, 2, 1), p('dot', 'Dot spacing', 2.4, 12, 4.2), p('burst', 'Burst size', 40, 260, 150), p('spread', 'Scatter', 0, 160, 84), p('edge', 'Paper edge', 0, 12, 3.6), p('sat', 'Color saturation', 1, 3, 1.85), p('light', 'Flash brightness', 0, 1, 0.42), p('music', 'Music dots', 0, 2, 1), ...both(1, 0.8)],
    make(res) {
      const stop = new Stop(0.6, 0.78), b = layer(res); let stamps = [];
      return (g, B, dt, v, A, F) => {
        const photo = (o) => ({ dark: '#2a1c18', light: '#fff6e2', amount: v.edge, sat: v.sat, lift: v.light, contrast: 1.12, time: B.t, shift: [B.x * F.res, B.y * F.res], ...o });
        if (stop.check(B.t, B.energy, v.level, dt)) { const old = stamps.length >= v.keep ? stamps.shift() : null, s = old ?? { g: layer(res) }; wipe(s.g); person(s.g, F, 'paper', photo({})); const side = stamps.length && stamps.at(-1).x > 0 ? -1 : 1; Object.assign(s, { t: B.t, x: side * rand(0.8, 1.15), y: rand(-0.22, 0), r: rand(-0.07, 0.07), cx: B.x, cy: B.y }); stamps.push(s); }
        stamps = stamps.slice(-v.keep); const grid = { amount: v.dot, square: 1 };
        const C = toned('Locking', v); room(g, F, 'halftone', { mixing: v.back, dark: C.wall, light: C.paper, contrast: 1.15, ...grid });
        // Every other color prints on the same grid, so the dots line up instead of clashing.
        const print = (color, paint) => { wipe(b); b.fillStyle = '#fff'; b.fillRect(0, 0, W, H); paint(b); for (const [mix, dark, light] of [['multiply', '#000000', '#ffffff'], ['lighter', color, '#000000']]) { g.globalCompositeOperation = mix; look(g, b.canvas, 'halftone', { scale: res, dark, light, ...grid }, 0, 0, W, H); } g.globalCompositeOperation = 'source-over'; };   // clear the dots first, then fill them, so colors stay pure and never mix into brown
        print(C.bars, (q) => { const w = W / 24; for (let i = 0; i < 24; i++) { const h = 14 + A.bars[i] * 190 * v.music, s = q.createLinearGradient(0, H, 0, H - h); s.addColorStop(0, '#222'); s.addColorStop(1, '#fff'); q.fillStyle = s; q.fillRect(i * w, H - h, w + 0.5, h); } });   // music: dots swell from the bottom
        if (stamps.length) print(v.accent, (q) => { q.globalCompositeOperation = 'multiply'; stamps.forEach((s, i) => { const grow = 1 - Math.exp(-(B.t - s.t) / 0.07), left = (i + 1) / stamps.length, cx = s.cx + s.x * v.spread * grow, cy = s.cy + s.y * v.spread * grow, R = v.burst * grow + 1, e = q.createRadialGradient(cx, cy, 0, cx, cy, R), z = Math.round(255 - 235 * left).toString(16).padStart(2, '0'); e.addColorStop(0, `#${z}${z}${z}`); e.addColorStop(0.35, `#${z}${z}${z}`); e.addColorStop(1, '#fff'); q.fillStyle = e; q.fillRect(cx - R, cy - R, R * 2, R * 2); }); q.globalCompositeOperation = 'source-over'; });
        stamps.forEach((s, i) => { const grow = 1 - Math.exp(-(B.t - s.t) / 0.07), left = (i + 1) / stamps.length; g.save(); g.globalAlpha = 0.5 + left * 0.45; g.translate(s.cx + s.x * v.spread * grow, s.cy + s.y * v.spread * grow); g.rotate(s.r * grow); g.translate(-s.cx, -s.cy); g.drawImage(s.g.canvas, 0, 0, W, H); g.restore(); });
        g.globalAlpha = 0.13; const dark = shade(b, F, '#3a2415'); for (const o of [2, 4, 6]) g.drawImage(dark, o, o * 1.2, W, H); g.globalAlpha = 1;   // the cutout sits a little above the page
        person(g, F, 'paper', photo({ mixing: v.you }));
      };
    } },
  { style: 'Waacking', mask: 'light', id: 'Waacking 5', name: 'Mirror ball and gold', accent: '#ff9410', dark: true, from: 'The pink streams and stars in your BeatMap film',
    what: 'A mirror ball sweeps soft light over the real room and dancer. Wrists pull glowing gold streams that throw off spinning stars. The music runs through lines of light behind them.',
    params: [p('time', 'Stream length', 0.2, 2.5, 1.074), p('width', 'Stream width', 2, 40, 6.18), p('glow', 'Glow', 0, 1, 0.46), p('strands', 'Side trails', 0, 5, 3, 1), p('coil', 'Coil', 0, 30, 6), p('gap', 'Side trail spread', 0, 20, 10), p('glitch', 'Pixel gaps', 0, 1, 0), p('stars', 'Stars', 0, 2, 0.28), p('lines', 'Music lines', 0, 1, 0.17), p('disco', 'Disco lights', 0, 1, 0.48), p('edge', 'Dark edges', 0, 1, 1), ...both(0.4, 0.78)],
    make(res) {
      const tape = layer(Math.min(res, 1.6)), wires = layer(res * 0.6), lit = layer(res * 0.6), lamps = (C) => [C.spots.map((c) => puff(c, [[0, 'ff'], [0.38, 'e0'], [0.56, '78'], [0.76, '1e'], [1, '00']])), puff(C.beam, [[0, '66'], [0.4, '26'], [1, '00']])]; let flying = [], spots, beam, hue = null;
      return (g, B, dt, v, A, F) => {
        const C = toned('Waacking', v); if (hue !== C) { hue = C; [spots, beam] = lamps(C); }
        room(g, F, 'grade', { mixing: v.back, dim: 1 - v.back * 0.74, dark: C.dark, light: C.light, contrast: 1.05 });
        // Each mirror on the ball throws one soft spot. Rows of them sweep across together as the ball turns. They stretch
        // toward the sides, where light lands at an angle, and lie flat on the floor. Each row follows its own band of the music.
        const throwLight = (picture, power) => {
          wipe(lit); lit.fillStyle = '#000'; lit.fillRect(0, 0, W, H); lit.globalCompositeOperation = 'lighter'; const wall = B.floor - B.u * 0.35;
          for (let row = 0; row < 11; row++) {
            const tilt = -1.0 + row * 0.2, id0 = row * 31, n = 15 + row % 3; for (let i = 0; i < n; i++) {
              const a = (i / n + (noise(id0 + i) - 0.5) * 0.045 + row * 0.137 + B.t * 0.028) % 1 * 3.1416 - 1.5708, near = 1 / Math.max(0.3, Math.cos(a)), x = W / 2 + Math.tan(a) * W * 0.34, id = row * 31 + i, y0 = H * 0.36 + (tilt + (noise(id + 7) - 0.5) * 0.17) * H * 0.42 * (0.7 + near * 0.3); if (x < -60 || x > W + 60) continue;
              const floor = y0 > wall, y = floor ? wall + (y0 - wall) * 0.8 : y0, size = (8 + noise(id) * 7) * (0.8 + near * 0.35), blur = 1 + noise(id + 4) * 0.9, beat = 0.35 + A.bars[(row * 2 + i) % 24] * 1.1, shimmer = 0.75 + 0.25 * Math.sin(B.t * 2.2 + id);
              lit.globalAlpha = clamp(power * beat * shimmer / blur ** 1.4, 0, 1); lit.save(); lit.translate(x, y); lit.rotate(floor ? 0 : a * 0.35); const w = size * blur * near ** 0.5, h = size * blur * (floor ? 0.42 : 0.86); lit.drawImage(spots[id % 7 === 0 ? 2 : id % 2], -w, -h, w * 2, h * 2); lit.restore();
            }
          }
          lit.globalCompositeOperation = 'multiply'; lit.globalAlpha = 1; picture(lit);   // light only shows what it lands on
        };
        if (v.disco > 0.01) {
          throwLight((q) => q.drawImage(F.scene, 0, 0, W, H), v.disco); g.globalCompositeOperation = 'lighter'; g.drawImage(lit.canvas, 0, 0, W, H);
          g.save(); g.translate(W / 2, -30); for (let i = 0; i < 7; i++) { const a = Math.sin(B.t * 0.13 + i * 0.9) * 1.05; g.save(); g.rotate(a); g.globalAlpha = v.disco * (0.1 + A.bars[i * 3] * 0.2); g.drawImage(beam, 64, 64, 64, 64, -7, 0, 14, H * 1.2); g.drawImage(beam, 0, 64, 64, 64, -16, 0, 16, H * 1.2); g.drawImage(beam, 64, 64, 64, 64, 0, 0, 16, H * 1.2); g.restore(); } g.restore();
          g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        }
        // Music: thin lines of light across the back. Each follows its own part of the sound, and all of them glow.
        if (v.lines > 0.01) { wipe(wires); wires.globalCompositeOperation = 'lighter'; for (let n = 0; n < 6; n++) { const m = A.bars[n * 4] * 0.65 + A.bars[n * 4 + 2] * 0.35; wires.strokeStyle = C.wires[n]; wires.lineWidth = 1 + m * 1.5; wires.globalAlpha = 0.25 + m * 0.75; wires.beginPath(); for (let x = 0; x <= W; x += 6) { const e = Math.sin(Math.PI * x / W) ** 1.4, y = H * 0.36 + (n - 2.5) * 7 + e * (Math.sin(x * 0.011 + B.t * (0.7 + n * 0.09) + n * 0.7) * (12 + m * 62) + Math.sin(x * 0.027 - B.t * 1.3 + n * 1.9) * m * 34); wires[x ? 'lineTo' : 'moveTo'](x, y); } wires.stroke(); } bloom(g, wires.canvas, v.lines * 1.1, 4); g.globalCompositeOperation = 'lighter'; g.globalAlpha = v.lines; g.drawImage(wires.canvas, 0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
        person(g, F, 'grade', { mixing: v.you, dim: 0.9, contrast: 1.12, dark: C.pd, light: C.pl }); vignette(g, C.edge, v.edge);
        // Streams, built like the pink ones in the BeatMap film: a white-hot core, a gold haze around it, thin side trails that
        // coil, and patches that break into pixels. Each is one smooth shape, thin at both ends.
        const L = B.log.filter((e) => e.t > B.t - v.time), k = B.k, frame = Math.floor(B.t * 14); wipe(tape); tape.lineJoin = tape.lineCap = 'round';
        if (L.length > 6) for (const [j, side] of [[9, 1], [10, -1]]) {
          const N = L.length, raw = L.map((e) => e.P[j]), mid = raw.map((q, i) => { let x = 0, y = 0, w = 0; for (let d = -3; d <= 3; d++) { const z = raw[clamp(i + d, 0, N - 1)], m = 4 - Math.abs(d); x += z[0] * m; y += z[1] * m; w += m; } return [x / w, y / w]; }), fast = mid.map((q, i) => clamp(dist(mid[Math.max(0, i - 3)], mid[Math.min(N - 1, i + 3)]) / B.u / Math.max(0.02, L[Math.min(N - 1, i + 3)].t - L[Math.max(0, i - 3)].t) / 6, 0, 1));
          const path = (coil, turns, phase, far = 0) => mid.map((q, i) => { const old = 1 - i / (N - 1), a = mid[Math.max(0, i - 2)], b = mid[Math.min(N - 1, i + 2)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = (Math.sin(L[i].t * turns + phase) * coil + far) * k * (0.25 + old) * side; return [q[0] - (b[1] - a[1]) / d * o, q[1] + (b[0] - a[0]) / d * o - old * old * 6 * k]; });
          const wide = (m) => (s, i) => v.width * k * m * Math.max(0, Math.sin(Math.PI * clamp(s * 0.94 + 0.03, 0, 1))) ** 0.7 * (0.12 + fast[i] * 0.88) * (0.45 + 0.55 * s);
          const main = path(v.coil, 3.2, 0); tape.globalAlpha = 1; tape.fillStyle = v.accent; band(tape, main, wide(0.5)); tape.fillStyle = C.mid; band(tape, main, wide(0.33)); tape.fillStyle = C.core; band(tape, main, wide(0.13));
          for (let s = 1; s <= v.strands; s++) { const q = path(v.coil * (1.1 + s * 0.35), 4.2 + s, s * 2.1, (s % 2 ? 1 : -1) * v.gap * s * 0.6); tape.fillStyle = s % 2 ? C.side : v.accent; band(tape, q, wide(0.075)); }
          // Pixel gaps: small blocks drop out of a few patches along the stream.
          tape.globalCompositeOperation = 'destination-out'; const s = 2.6; for (let i = 2; i < N; i += 1) { const patch = noise(Math.floor(L[i].t * 5) + j * 9); if (patch > v.glitch) continue; for (let n = 0; n < 7; n++) { const x = main[i][0] + (noise(i * 7 + n + frame) - 0.5) * v.width * k * 1.5, y = main[i][1] + (noise(i * 3 + n * 5 + frame) - 0.5) * v.width * k * 1.5; tape.fillRect(Math.round(x / s) * s, Math.round(y / s) * s, s, s); } } tape.globalCompositeOperation = 'source-over';
          // Gold stars peel off as the stream goes past.
          const f = fast[N - 2]; if (Math.random() < v.stars * dt * 13 * Math.max(0, f - 0.22)) { const a = mid[N - 4], b = mid[N - 1]; flying.push({ x: b[0], y: b[1], vx: (b[0] - a[0]) * 4 + rand(-34, 34) * k, vy: (b[1] - a[1]) * 4 + rand(-50, 10) * k, r: rand(5, 13) * k * (Math.random() < 0.2 ? 1.5 : 1), a: rand(0, 6), va: rand(-2.4, 2.4), flip: rand(0, 6), vf: rand(3, 7), life: 1, thin: Math.random() < 0.38 }); }
        }
        if (v.glow > 0.01) bloom(g, tape.canvas, v.glow * 0.8, 4); g.drawImage(tape.canvas, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
        flying = flying.filter((s) => (s.life -= dt / 1.5) > 0).slice(-50); const star = goldStar(C.star);
        for (const s of flying) { s.vx *= Math.exp(-dt * 1.6); s.vy += 34 * k * dt; s.vy *= Math.exp(-dt * 1.1); s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt; s.flip += s.vf * dt; const seen = Math.min(1, s.life * 2.2) * Math.min(1, (1 - s.life) * 12), R = s.r * (0.6 + 0.4 * seen);
          g.globalCompositeOperation = 'lighter'; g.globalAlpha = seen * 0.45 * v.glow; g.drawImage(spots[1], s.x - R * 2.2, s.y - R * 2.2, R * 4.4, R * 4.4); g.globalCompositeOperation = 'source-over'; g.globalAlpha = seen;
          if (s.thin) { g.fillStyle = C.glint; glint(g, s.x, s.y, R * 1.25 * (0.75 + 0.25 * Math.sin(s.flip * 3))); } else { g.save(); g.translate(s.x, s.y); g.rotate(s.a); const c = Math.cos(s.flip); g.scale(Math.sign(c || 1) * Math.max(0.16, Math.abs(c)), 1); g.drawImage(star, -R, -R, R * 2, R * 2); g.restore(); } }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      };
    } },
  { style: 'Krump', mask: 'shards', id: 'Krump 5', name: 'Shattered glass', accent: '#c6362c', dark: true, from: 'Krump workshop poster',
    what: 'A hard hit cracks a pane of glass, and real photographed shards fall out of it, each bending the picture behind it. Stomps break up a concrete floor.',
    params: [p('level', 'Force needed', 1, 7, 1.9), p('size', 'Glass size', 20, 170, 54.5), p('count', 'Pieces', 3, 18, 11, 1), p('bend', 'How much the glass bends', 0, 60, 11.4), p('hold', 'Pause before it falls', 0, 0.3, 0.045), p('fall', 'Gravity', 500, 5000, 2700), p('push', 'Push from the hit', 0, 1, 0.46), p('gone', 'Seconds on the floor', 0.05, 1.5, 0.2), p('crack', 'Floor damage', 0, 200, 88), p('stone', 'Concrete', 0, 1, 0.95), speck('grain', 0.12), ...both(1, 0.82)],
    make(res) {
      const stop = new Stop(0.5, 0.65), feet = [new Stop(0.4), new Stop(0.4)], shot = layer(res), b = layer(res), slab = layer(res), smoke = puff('#b9b4aa', [[0, '70'], [0.5, '30'], [1, '00']]); let bits = [], slabs = [], dust = [], cracks = [], base = null, paved = false, order = [], led = -1;
      const piece = (o, pts, more) => { const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cy = pts.reduce((a, q) => a + q[1], 0) / pts.length, own = pts.map((q) => [q[0] - cx, q[1] - cy]), r = Math.max(...own.map((q) => Math.hypot(...q))); return { x: o[0] + cx, y: o[1] + cy, ox: o[0] + cx, oy: o[1] + cy, pts: own, r, a: 0, flip: 0, rest: 0, ...more }; };
      return (g, B, dt, v, A, F) => {
        const C = toned('Krump', v), grit = { mixing: v.you, dark: '#0c0c0e', light: C.skin, time: B.t, contrast: 1.3, amount: 0.35 }, k = B.k;
        room(b, F, 'grit', { ...grit, mixing: v.back, dim: 1 - v.back * (C.glass ? 0.4 : 0.5), light: C.wall, contrast: 1.15 }); 
        // Real concrete, laid over the floor in perspective. It stays put unless the camera view really changes.
        if (base == null || Math.abs(B.floor - base) > 16 || !paved) { base = B.floor; paved = pave(slab, clamp(base - B.u * 0.62, H * 0.45, H - 60)); }
        if (paved && v.stone > 0.01) { b.globalAlpha = v.stone; b.drawImage(slab.canvas, 0, 0, W, H); b.globalCompositeOperation = 'multiply'; b.globalAlpha = 0.6; const q = b.createLinearGradient(0, base - B.u * 0.6, 0, H); q.addColorStop(0, C.glass ? blendHex(C.stone, '#000000', 0.35) : '#8d8a85'); q.addColorStop(0.35, C.stone); q.addColorStop(1, C.glass ? blendHex(C.stone, '#000000', 0.45) : '#7a7772'); b.fillStyle = q; b.fillRect(0, base - B.u * 0.6, W, H); b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1; for (const j of [15, 16]) { const near = clamp(1 - (B.floor - B.P[j][1]) / (B.u * 0.7), 0, 1), w = B.u * 0.42, x = B.P[j][0], y = B.floor + 2; const e = b.createRadialGradient(0, 0, 0, 0, 0, w); e.addColorStop(0, '#000b'); e.addColorStop(1, '#0000'); b.save(); b.translate(x, y); b.scale(1, 0.24); b.globalAlpha = near * 0.8; b.fillStyle = e; b.fillRect(-w, -w, w * 2, w * 2); b.restore(); } }
        dusk(b, B, '#0c0c0e', v.back * 0.45);
        // Stomp: the floor under the foot breaks into plates that tip and settle.
        [15, 16].forEach((j, i) => { if (v.crack > 4 && B.P[j][1] > B.floor - B.u * 0.3 && feet[i].check(B.t, B.speed[j], v.level, dt)) {
          const o = [B.P[j][0], B.floor]; for (const f of fracture(v.crack * k, 11, 4)) { const lean = 1 - f.ring / 4.5; if (f.ring > 1 && Math.random() < 0.3 * (f.ring - 1)) continue; slabs.push({ t: B.t, o, pts: f.pts.map((q) => [o[0] + q[0], o[1] + q[1] * 0.27]), dx: rand(-5, 5) * lean * k, dy: rand(-4, 2.5) * lean * k, light: rand(-1, 1) * lean, wait: f.ring * 0.018 }); }
          for (let n = 0; n < 7; n++) dust.push({ x: o[0] + rand(-14, 14) * k, y: o[1], vx: rand(-70, 70) * k, vy: rand(-34, -8) * k, r: rand(10, 24) * k, life: 1 });
          for (let n = 0; n < 9; n++) { const r = rand(1, 3.4) * k; bits.push({ stone: true, x: o[0] + rand(-10, 10), y: o[1] - 2, pts: [[-r, 0], [0, -r], [r, r * 0.4]], r, a: 0, va: rand(-9, 9), flip: 0, vf: 0, vx: rand(-130, 130) * k, vy: rand(-330, -90) * k, floor: o[1] + rand(-3, 16) * k, wait: 0, rest: 0 }); }
        } });
        for (const q of slabs) if (q.lead == null) q.lead = q.t !== led ? (led = q.t, q.turn = rand(0, 6.28), true) : false;
        slabs = slabs.filter((q) => B.t - q.t < 1.7).slice(-130); g.drawImage(b.canvas, 0, 0, W, H);
        // Music: a hairline fracture across the back that jumps with the sound.
        g.globalAlpha = 0.18 + A.level * 0.35; g.strokeStyle = C.line; g.lineWidth = 0.9; g.beginPath(); for (let i = 0; i <= 48; i++) { const n = A.bars[i < 24 ? 23 - i : Math.min(23, i - 24)]; g.lineTo(i / 48 * W, B.y + (i % 2 ? -1 : 1) * n * 80 + (noise(i) - 0.5) * 14); } g.stroke(); g.globalAlpha = 1;
        g.lineJoin = 'round';
        for (const q of slabs) {
          const age = B.t - q.t - q.wait; if (age < 0) continue; const seen = clamp((1.7 - q.wait - age) / 0.6, 0, 1), sink = (1 - Math.exp(-age / 0.03)) * seen, dx = q.dx * sink, dy = q.dy * sink;
          g.save(); trace(g, q.pts); g.globalAlpha = seen; g.fillStyle = '#0c0b0a'; g.fill(); trace(g, q.pts, dx * 0.4, dy); g.clip(); g.drawImage(b.canvas, dx, dy, W, H); g.globalAlpha = Math.abs(q.light) * 0.3 * sink; g.fillStyle = q.light > 0 ? '#f2eee4' : '#000'; g.fillRect(q.o[0] - 300, q.o[1] - 100, 600, 200); g.restore();
        }
        // Real crack lines, flattened onto the floor under each stomp.
        for (const q of slabs) { if (!q.lead) continue; const ink = crackInk(), age = B.t - q.t; if (!ink) break; const D = v.crack * k * 2.7 * (1 - Math.exp(-age / 0.04)); g.save(); g.globalAlpha = clamp((1.7 - age) / 0.6, 0, 1) * 0.85; g.translate(q.o[0], q.o[1]); g.scale(1, 0.27); g.rotate(q.turn); g.drawImage(ink, -D / 2, -D / 2, D, D); g.restore(); }
        g.globalAlpha = 1; person(g, F, 'grit', grit);
        const real = shards(); if (stop.check(B.t, B.energy, v.level, dt)) {
          const old = B.past(0.12), j = [9, 10, 7, 8, 5, 6].sort((x, y) => dist(old[y], B.P[y]) - dist(old[x], B.P[x]))[0], o = [B.P[j][0], B.P[j][1]], hit = [(o[0] - old[j][0]) * 6 * v.push, (o[1] - old[j][1]) * 3 * v.push], R = v.size * k; wipe(shot); shot.drawImage(g.canvas, 0, 0, W, H);
          cracks.push({ t: B.t, x: o[0], y: o[1], a: rand(0, 6.28), flip: pick([-1, 1]), grow: rand(1.15, 1.6), name: pick(['glass-crack-1', 'glass-crack-2']) });
          // Every hit deals out a different handful of shards, at different sizes, angles, and places.
          if (real) for (let n = 0, first = true; n < v.count; n++) {
            if (!order.length) order = real.map((q, i) => [Math.random(), i]).sort((x, y) => x[0] - y[0]).map((q) => q[1]); const q = real[order.pop()], big = R * rand(0.34, 0.95) * (n < 2 ? 1.25 : 1), z = big / q.big, w = q.w * z, h = q.h * z, e = rand(0, 6.283), far = Math.sqrt(Math.random()) * R * 0.85, x = o[0] + Math.cos(e) * far, y = o[1] + Math.sin(e) * far, a = rand(0, 6.283), c = document.createElement('canvas'); c.width = Math.max(4, Math.round(w * res * 1.15)); c.height = Math.max(4, Math.round(h * res * 1.15));
            glass(c.getContext('2d'), shot.canvas, q.c, { first, size: [W, H], spot: [x, y], box: [w, h], turn: a, bend: v.bend * k * rand(0.7, 1.5) }, c.width, c.height); if (C.glass) { const q = c.getContext('2d'); q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.38; q.fillStyle = C.glass; q.fillRect(0, 0, c.width, c.height); q.restore(); } first = false;
            bits.push({ c, w, h, x, y, a, r: Math.max(w, h) / 2, flip: rand(-0.5, 0.5), vf: rand(-9, 9), va: rand(-4, 4), vx: hit[0] + Math.cos(e) * rand(20, 105) * k, vy: hit[1] + Math.sin(e) * rand(5, 60) * k, wait: v.hold + Math.random() * v.hold, floor: B.floor + rand(-10, 34) * k, rest: 0 });
          }
          for (let n = 0; n < 26; n++) { const r = rand(0.5, 2.3) * k; bits.push({ chip: true, x: o[0] + rand(-R, R) * 0.4, y: o[1] + rand(-R, R) * 0.4, pts: [[-r, r * 0.3], [0, -r], [r, r * 0.6]], r, a: rand(0, 6), va: rand(-14, 14), flip: rand(0, 6), vf: rand(-16, 16), vx: hit[0] + rand(-200, 200) * k, vy: hit[1] + rand(-220, 60) * k, floor: B.floor + rand(-8, 34) * k, wait: v.hold, rest: 0 }); }
        }
        cracks = cracks.filter((q) => B.t - q.t < v.hold + 0.16); g.globalCompositeOperation = 'screen';
        for (const q of cracks) { const photo = pic(q.name), age = B.t - q.t, D = v.size * k * 2.1 * q.grow * (0.72 + 0.28 * Math.min(1, age / 0.035)); if (!photo) continue; g.save(); g.globalAlpha = clamp(1 - (age - v.hold) / 0.16, 0, 1) * 0.95; g.translate(q.x, q.y); g.rotate(q.a); g.scale(q.flip, 1); g.drawImage(photo, -D / 2, -D / 2, D, D); g.restore(); } g.globalCompositeOperation = 'source-over';
        const next = [];
        for (const q of bits) {
          if (q.wait > 0) q.wait -= dt; else if (!q.rest) {
            q.vy += v.fall * k * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; q.flip += q.vf * dt;
            if (q.y > q.floor && q.vy > 0) {
              q.y = q.floor;
              if (q.c && !q.small && q.r > 7 * k) { for (let n = 0; n < 3; n++) { const z = rand(0.28, 0.52); next.push({ ...q, small: true, w: q.w * z, h: q.h * z, r: q.r * z, x: q.x + rand(-0.5, 0.5) * q.w, a: rand(0, 6.28), vx: q.vx * 0.4 + rand(-170, 170) * k, vy: -q.vy * rand(0.05, 0.17), va: rand(-9, 9), vf: rand(-12, 12), floor: q.floor + rand(-3, 6) * k }); } for (let n = 0; n < 4; n++) { const r = rand(0.5, 1.8) * k; next.push({ chip: true, x: q.x, y: q.y, pts: [[-r, r * 0.3], [0, -r], [r, r * 0.6]], r, a: 0, va: rand(-14, 14), flip: 0, vf: rand(-16, 16), vx: rand(-190, 190) * k, vy: rand(-230, -40) * k, floor: q.floor + rand(-4, 8) * k, wait: 0, rest: 0 }); } continue; }
              q.vy *= -0.16; q.vx *= 0.4; q.va *= 0.35; q.vf *= 0.35; if (Math.abs(q.vy) < 60 * k) { q.rest = 0.001; q.flat = Math.max(0.2, Math.abs(Math.cos(q.flip)) * 0.36); }
            }
          } else q.rest += dt;
          if (q.rest < v.gone + 0.15 && q.y < H + 80) next.push(q);
        }
        bits = next.slice(-190);
        for (const q of bits) {
          const seen = q.rest ? clamp((v.gone + 0.15 - q.rest) / 0.15, 0, 1) : 1, turn = Math.cos(q.flip), wide = q.rest ? 1 : Math.max(0.12, Math.abs(turn)), flash = q.wait > 0 ? 0 : Math.max(0, Math.sin(q.flip * 1.3 + q.a)) ** 8;
          g.save(); g.translate(q.x, q.y); if (q.rest) g.scale(1, q.flat); g.rotate(q.a); g.scale(wide, 1);
          if (!q.c) { trace(g, q.pts); g.globalAlpha = seen * (q.stone ? 0.95 : 0.6 + flash * 0.4); g.fillStyle = q.stone ? '#55524d' : C.chip; g.fill(); g.restore(); continue; }
          g.globalAlpha = seen; g.drawImage(q.c, -q.w / 2, -q.h / 2, q.w, q.h); if (flash > 0.05) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = seen * flash * 0.8; g.drawImage(q.c, -q.w / 2, -q.h / 2, q.w, q.h); } g.restore();
        }
        dust = dust.filter((d) => (d.life -= dt / 0.9) > 0); for (const d of dust) { d.vx *= Math.exp(-dt * 3); d.vy *= Math.exp(-dt * 2.4); d.x += d.vx * dt; d.y += d.vy * dt; const r = d.r * (2 - d.life); g.globalAlpha = d.life * 0.5; g.drawImage(smoke, d.x - r * 1.5, d.y - r * 0.8, r * 3, r * 1.6); }
        g.globalAlpha = 1; vignette(g, '#060607', v.back * 0.5); grain(g, 'film', v.grain, B.t);
      };
    } },
  { style: 'House', mask: 'water', id: 'House 5', name: 'Neon tide', accent: '#429cf0', dark: true, from: 'Your green water album cover, and the Starlight pen you sent',
    what: 'The floor turns to water that mirrors the real room and dancer. Steps push on a simulated surface, so ripples spread, cross, and bend the reflection, and quick steps throw up a splash. A rainbow of light behind the dancer follows the music and shines in the water.',
    params: [p('level', 'Step needed', 0.4, 5, 0.814), p('force', 'Ripple strength', 0, 2, 1.24), p('life', 'Ripple life', 0.2, 4, 1.15), p('splash', 'Splash', 0, 3, 1.92), p('chop', 'Small waves', 0, 1, 0.18), p('clear', 'Reflection strength', 0, 1, 0.85), p('back2', 'How far back the water goes', 0.3, 3, 1.623), p('fun', 'Rainbow', 0, 1, 0), p('sky', 'Music light', 0, 1, 0.46), ...both(0.45, 0.76)],
    make(res) {
      const feet = [new Stop(0.16, 0.6), new Stop(0.16, 0.6)], b = layer(res), y = layer(res), arc = layer(res * 0.8); let pool = null, drops = [], lift = 0, born = null, was = null;
      return (g, B, dt, v, A, F) => {
        pool ??= new Pool(W); const k = B.k, head = Math.min(...B.P.map((q) => q[1])) - B.u * 0.45, want = B.leaving || B.t - (born ??= B.t) < 1.2 ? 0 : clamp(B.floor - H * 0.76, 0, Math.max(0, head)); lift += (want - lift) * (1 - Math.exp(-dt / (B.leaving ? 0.12 : 0.5)));   // after the entrance, raise the picture to leave room for the reflection
        const line = B.floor - lift, far = Math.max(H * 0.3, line - B.u * v.back2);
        [15, 16].forEach((j, i) => {
          const q = B.P[j], low = q[1] > B.floor - B.u * 0.3; if (low && was) { const moved = dist(q, was[j]); if (moved > 0.6) pool.drop(q[0], (q[1] + B.u * 0.12 - B.floor), 3.2, -Math.min(0.5, moved * 0.05) * v.force); }   // feet dragging through the water
          const hit = q[1] > B.floor - B.u * 0.45 && feet[i].check(B.t, B.speed[j], v.level, dt); if (!hit) return;
          const power = clamp(hit / 6, 0.35, 1.5), x = q[0]; pool.drop(x, 0, 4.5, -4.2 * power * v.force); pool.drop(x, 0, 8, 1.3 * power * v.force);
          for (let n = Math.round(46 * v.splash * power); n > 0; n--) { const a = rand(0, 6.283), out = rand(20, 105) * k * power; drops.push({ x: x + Math.cos(a) * 7 * k, y: line + Math.sin(a) * 2.5 * k, z: 0, vx: Math.cos(a) * out, vy: Math.sin(a) * out * 0.26, vz: rand(110, 330) * k * power ** 0.5 * (Math.random() < 0.3 ? 1.3 : 0.75), r: (0.7 + Math.random() ** 2.5 * 3) * Math.max(0.7, k) }); }
        }); was = B.P;
        // Music: sound drips onto the water. Low notes land close, high notes land far away.
        for (let i = 0; i < 24; i++) if (Math.random() < A.bars[i] * dt * 5) pool.drop(rand(0, W), (23 - i) / 23 * -B.u * v.back2 * 0.9 + i / 23 * 0 + (1 - i / 23) * (H - line) * 0.8, 2.4, -0.5 * A.bars[i]);
        pool.step(dt, v.life);
        const C = toned('House', v); room(b, F, 'grade', { mixing: v.back, dim: 1 - v.back * 0.68, dark: C.dark, light: C.light, contrast: 1.1 });
        // Music: a rainbow of light stands behind the dancer, one color for each part of the sound. The water mirrors it.
        if (v.sky > 0.01) { wipe(arc); arc.globalCompositeOperation = 'lighter'; arc.lineCap = 'round'; const cy = B.floor + B.u * 0.1; C.arcs.forEach((c, n) => { const m = A.bars[n * 4] * 0.6 + A.bars[n * 4 + 2] * 0.4; arc.strokeStyle = c; arc.lineWidth = 2.5 + m * 6; arc.globalAlpha = 0.14 + m * 0.6; arc.beginPath(); for (let i = 0; i <= 44; i++) { const e = Math.PI * (1 + i / 44), R = B.u * (2.15 + n * 0.17) * (1 + m * 0.12) + Math.sin(e * 5 + B.t * 1.2 + n) * 5 * m; arc[i ? 'lineTo' : 'moveTo'](B.x + Math.cos(e) * R * 0.86, cy + Math.sin(e) * R * 1.12); } arc.stroke(); }); b.globalAlpha = 1; bloom(b, arc.canvas, v.sky, 4); b.globalCompositeOperation = 'lighter'; b.globalAlpha = v.sky * 0.5; b.drawImage(arc.canvas, 0, 0, W, H); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; }
        wipe(y); person(y, F, 'grade', { mixing: v.you, contrast: 1.1, dim: 0.97, dark: C.pd, light: C.pl });
        g.fillStyle = C.dark; g.fillRect(0, 0, W, H); g.drawImage(b.canvas, 0, -lift, W, H);
        water(g, b.canvas, y.canvas, pool, { line, far, lift, tint: v.accent, chop: v.chop + A.bass * 0.12, clear: v.clear, fun: v.fun, loud: A.level, time: B.t }, W, H);
        g.save(); g.beginPath(); g.rect(0, 0, W, line + B.u * 0.05); g.clip(); g.drawImage(y.canvas, 0, -lift, W, H); g.restore();
        // Splashes: drops fly up, fall, and make their own small ripples where they land.
        drops = drops.filter((d) => { d.vz -= 980 * k * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.z >= 0) return true; if (d.r > 0.9) pool.drop(d.x, d.y - line, 1.8, -0.16 * d.r * v.force); return false; }).slice(-260); g.lineCap = 'round';
        for (const d of drops) { const sx = d.x, sy = d.y - d.z, tx = d.vx * 0.014, ty = (d.vy - d.vz) * 0.014; g.globalAlpha = 0.72; g.strokeStyle = C.drop; g.lineWidth = d.r * 1.8; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - tx, sy - ty); g.stroke(); g.globalAlpha = 0.9; g.strokeStyle = '#f4fbff'; g.lineWidth = d.r * 0.75; g.beginPath(); g.moveTo(sx - d.r * 0.3, sy - d.r * 0.3); g.lineTo(sx - d.r * 0.3 - tx * 0.6, sy - d.r * 0.3 - ty * 0.6); g.stroke(); }
        g.globalAlpha = 1;
      };
    } },
  { style: 'Breaking', mask: 'spray', id: 'Breaking 5', name: 'Spray and vinyl', accent: '#ef7a2c', from: 'Graffiti lettering, and the records on Music Mayhem',
    what: 'Fast hands and feet spray paint the real room. The floor is your record photo, spinning. Touching it scratches the grooves, and the music stands up around its rim.',
    params: [p('level', 'Speed to spray', 0.5, 10, 2.4), p('spread', 'Spray width', 3, 60, 21), p('flow', 'Paint amount', 0.1, 1, 0.85), p('drip', 'Drips', 0, 1, 0.45), p('fade', 'Seconds until it fades', 1, 30, 9), p('disc', 'Record size', 0, 320, 160), p('spin', 'Record speed', 0, 3, 1), p('scratch', 'Scratch marks', 0, 1, 0.5), p('ring', 'Music around the rim', 0, 1, 0.8), speck('grain', 0), ...both(0.5, 0.5)],
    make(res) {
      const wall = layer(res); let drips = [], owed = 0, turn = 0, rate = 1, marks = [], CX = null, CY = null, size = null, print = null, ink = '', cans = {};
      return (g, B, dt, v, A, F) => {
        // The record lies on the floor and stays put. It only slides over if the dancer walks right off it.
        size ??= B.k; size += (B.k - size) * (1 - Math.exp(-dt / 6)); const RX = Math.max(1, v.disc * size * 1.15), RY = RX * 0.25; CX ??= B.x; CY ??= B.floor - RY * 0.1; const off = B.x - CX, gone = Math.abs(off) - RX * 0.85; if (gone > 0) CX += Math.sign(off) * gone * (1 - Math.exp(-dt / 0.8)); CY += (B.floor - RY * 0.1 - CY) * (1 - Math.exp(-dt / 5));
        const [, two, dark, three] = toned('Breaking', v).paint; if (ink !== v.accent) { ink = v.accent; print = record(ink); }
        owed += dt; if (owed > 0.1) { wall.globalCompositeOperation = 'destination-out'; wall.globalAlpha = 1 - Math.exp(-owed * 3 / v.fade); wall.fillRect(0, 0, W, H); owed = 0; }
        wall.globalCompositeOperation = 'source-over'; const before = B.past(dt * 1.01), wide = v.spread * Math.max(0.5, B.k);
        [[9, v.accent], [10, two], [15, dark], [16, three]].forEach(([j, c]) => {
          const a = before[j], q = B.P[j];
          if (B.speed[j] > v.level) {
            // A spray brush: soft, speckled stamps laid close together, so slow passes build up solid paint.
            const can = cans[c] ??= spray(c), R = wide * 2.3, gapless = dist(a, q), n = Math.max(1, Math.ceil(gapless / (R * 0.3)));
            for (let i = 0; i < n; i++) { const f = (i + Math.random()) / n, r = R * rand(0.88, 1.12); wall.save(); wall.globalAlpha = clamp(v.flow * rand(0.7, 1), 0, 1); wall.translate(a[0] + (q[0] - a[0]) * f, a[1] + (q[1] - a[1]) * f); wall.rotate(rand(0, 6.283)); wall.drawImage(pick(can), -r, -r, r * 2, r * 2); wall.restore(); }
            if (Math.random() < v.drip * dt * 9) { const l = rand(24, 130); drips.push({ x: q[0] + rand(-0.3, 0.3) * wide, y: q[1] + wide * 0.3, c, left: l, all: l, w: rand(1.1, 2.7) * Math.max(0.7, B.k), s: rand(0, 6) }); }
          }
          if (v.scratch > 0.02 && q[1] > B.floor - B.u * 0.35 && B.speed[j] > 0.6) { const x = (q[0] - CX) / RX, y = (q[1] - B.floor) / RY * 0.6, R = Math.hypot(x, y); if (R < 0.97 && R > 0.12) marks.push({ r: R, a: Math.atan2(y, x) - turn, w: clamp(B.speed[j] * 0.05, 0.05, 0.4), t: B.t, c: j === 9 || j === 16 ? v.accent : COLOR.bone }); }
        });
        drips = drips.filter((d) => d.left > 0).slice(-40); marks = marks.filter((m) => B.t - m.t < 4).slice(-140);
        for (const d of drips) { const f = d.left / d.all, s = (22 + 75 * f) * dt; wall.globalAlpha = 0.9; wall.fillStyle = d.c; for (let e = 0; e <= s; e += 0.7) { wall.beginPath(); wall.arc(d.x + Math.sin((d.y + e) * 0.05 + d.s) * 0.7, d.y + e, d.w * (0.42 + 0.58 * f) * (d.left < 5 ? 1.5 : 1) * 0.6, 0, 7); wall.fill(); } d.y += s; d.left -= s; }
        room(g, F, 'grade', { mixing: v.back, dim: 0.92, contrast: 1.12, dark: '#2b2a2c', light: '#efe3cf' }); g.drawImage(wall.canvas, 0, 0, W, H);
        rate += (0.5 + B.energy * 0.55 - rate) * (1 - Math.exp(-dt / 0.5)); turn += rate * v.spin * dt * 1.4;
        const ring = (r, a0 = 0, a1 = 6.2832, wave = 0) => { g.beginPath(); const n = Math.max(3, Math.ceil((a1 - a0) * 12)); for (let i = 0; i <= n; i++) { const e = a0 + (a1 - a0) * i / n, R = r * (1 + Math.sin(e * 16 + turn * 4) * wave); g[i ? 'lineTo' : 'moveTo'](CX + Math.cos(e) * RX * R, CY + Math.sin(e) * RY * R); } };
        if (v.disc > 20) {
          const flat = (draw) => { g.save(); g.translate(CX, CY); g.scale(RX / 500, RY / 500); draw(); g.restore(); };
          for (const [grow, a] of [[1.09, 0.1], [1.06, 0.14], [1.03, 0.22]]) { g.globalAlpha = a; g.fillStyle = '#000'; g.beginPath(); g.ellipse(CX + 3, CY + 5, RX * grow, RY * grow, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
          g.fillStyle = '#050506'; g.beginPath(); g.ellipse(CX, CY + 2.2 * size, RX, RY, 0, 0, 7); g.fill();   // the edge of the disc has thickness
          const photo = pic('record'); flat(() => { g.rotate(turn); g.imageSmoothingQuality = 'high'; g.drawImage(photo ?? print.disc, -500, -500, 1000, 1000); }); flat(() => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = photo ? 0.5 : 0.85; g.drawImage(print.shine, -500, -500, 1000, 1000); });   // grooves spin, but the light on them stays still
          for (let i = 0; i < 12; i++) { const n = A.bars[i * 2]; if (n < 0.05) continue; ring(0.42 + i * 0.047, 0, 6.2832, n * 0.012); g.strokeStyle = `rgba(255,240,215,${n * 0.3})`; g.lineWidth = 0.7; g.stroke(); }   // music: each groove shakes with its own band
          for (const m of marks) { g.globalAlpha = v.scratch * (1 - (B.t - m.t) / 4); ring(m.r, m.a + turn, m.a + turn + m.w); g.strokeStyle = m.c; g.lineWidth = 1.2; g.stroke(); }
          // Music: short strokes of color stand up around the back of the rim, one for each band.
          if (v.ring > 0.01) { g.lineCap = 'round'; for (let i = 0; i < 72; i++) { const e = i / 72 * 6.2832 + turn * 0.25, m = A.bars[Math.abs(i % 48 - 24) % 24], x = CX + Math.cos(e) * RX * 1.05, y = CY + Math.sin(e) * RY * 1.05, h = m * 30 * size * (0.7 - Math.sin(e) * 0.3); if (h < 1) continue; g.globalAlpha = v.ring * (0.45 + m * 0.5); g.strokeStyle = [v.accent, two, three][i % 3]; g.lineWidth = 1.7 * size; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke(); } }
          g.globalAlpha = 1;
        }
        person(g, F, 'grade', { mixing: v.you * 0.6, contrast: 1 + v.you * 0.7, dark: '#1c1a22', light: '#ffe9cb' }); grain(g, 'dust', v.grain, B.t);
      };
    } },
  { style: 'Middle hip-hop', mask: 'paper', id: 'Middle hip-hop 5', name: 'Boombox and paper', accent: '#ffd23f', dark: true, from: 'Torn stars and paper edges on the board posters',
    what: 'The dancer is torn out of a photo, white paper edge and all, in front of your boombox and a star. Both speakers pump with the groove and the bass, and the tuner window shows the music.',
    params: [p('pulse', 'Bounce strength', 0, 4, 1.7), p('bass', 'Bass strength', 0, 2, 1), p('speaker', 'Boombox size', 0, 640, 372), p('solid', 'Boombox strength', 0, 1, 1), p('star', 'Star size', 0, 220, 104), p('rough', 'Torn edge', 0, 14, 5.5), p('waves', 'Sound waves', 0, 1, 0.13), speck('grain', 0.26), ...both(0.6, 1)],
    make(res) {
      const b = layer(res); let pump = 0, waves = [], armed = true, cx = null, cy = null, shadow = null;
      const starPath = (g, R, x, y, rough, seed) => { g.beginPath(); for (let i = 0; i < 100; i++) { const side = i / 10, k = side % 1, tip = Math.floor(side) % 2 === 0, r0 = tip ? 1 : 0.42, r1 = tip ? 0.42 : 1, e0 = Math.floor(side) * 0.6283 - 1.72, e1 = e0 + 0.6283, px = r0 * Math.cos(e0) * (1 - k) + r1 * Math.cos(e1) * k, py = r0 * Math.sin(e0) * (1 - k) + r1 * Math.sin(e1) * k, m = 1 + (noise(i + seed) - 0.5) * rough / R; g[i ? 'lineTo' : 'moveTo'](x + px * R * m, y + py * R * m); } g.closePath(); };
      return (g, B, dt, v, A, F) => {
        const sink = Math.max(0, B.bounce); if (sink > 0.05 && armed) { waves.push(B.t); armed = false; } if (sink < 0.02) armed = true; if (A.hit) waves.push(B.t);
        pump += (sink * v.pulse + A.bass * 0.09 * v.bass - pump) * (1 - Math.exp(-dt / 0.05)); waves = waves.filter((t) => B.t - t < 1.6).slice(-6);
        const e = 1 - Math.exp(-dt / 0.8), size = Math.max(0.75, B.k * 1.25); cx = cx == null ? B.x : cx + (B.x - cx) * e; cy = cy == null ? B.y : cy + (B.y - cy) * e;
        const C = toned('Middle hip-hop', v); room(g, F, 'grade', { mixing: Math.min(1, v.back * 1.5), dim: 0.72, dark: C.dark, light: C.light }); dusk(g, B, C.dusk, v.back, 5);
        const wide = v.speaker * size, tall = wide * 688 / 1100, z = wide / 1100, mx = wide < W - 8 ? clamp(cx, wide / 2 + 4, W - wide / 2 - 4) : W / 2, left = mx - wide / 2, top = clamp(cy - tall * 0.52, 8, H), hop = 1 + pump * 0.1, ears = [[204, 465, 169], [896, 466, 170]].map(([x, y, r]) => [left + x * z, top + y * z, r * z]);
        for (const t of waves) { const age = (B.t - t) / 1.6; g.globalAlpha = v.waves * (1 - age) * 0.65; g.strokeStyle = '#f4ecd8'; g.lineWidth = 5 * (1 - age) + 0.8; for (const [x, y, r] of ears) { g.beginPath(); g.arc(x, y, r * (1.05 + age * 1.5), 0, 7); g.stroke(); } } g.globalAlpha = 1;
        const photo = pic('boombox'); if (photo && wide > 40 && v.solid > 0.02) {
          g.save(); g.globalAlpha = v.solid; g.translate(mx, top + tall); g.rotate(Math.sin(B.t * 1.1) * 0.012); g.scale(hop, 1 + pump * 0.06); g.translate(-mx, -top - tall); g.imageSmoothingQuality = 'high';
if (!shadow) { shadow = document.createElement('canvas'); shadow.width = 275; shadow.height = 172; const q = shadow.getContext('2d'); q.drawImage(photo, 0, 0, 275, 172); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#06140e'; q.fillRect(0, 0, 275, 172); }
          g.globalAlpha = v.solid * 0.17; for (const o of [3, 6, 9]) g.drawImage(shadow, left + o, top + o * 1.3, wide, tall); g.globalAlpha = v.solid; g.drawImage(photo, left, top, wide, tall);
          // The two speakers push out on their own: the left one follows the bass, the right one the mids.
          ears.forEach(([x, y, r], i) => { const push = 1 + clamp(pump * 0.55 + (i ? A.mid : A.bass) * 0.13 * v.bass, 0, 0.3), q = [204, 896][i], c = 465, n = 169; g.save(); g.beginPath(); g.arc(x, y, r * 0.97, 0, 7); g.clip(); g.drawImage(photo, q - n, c - n, n * 2, n * 2, x - r * push, y - r * push, r * 2 * push, r * 2 * push); const e = g.createRadialGradient(x, y, r * 0.1, x, y, r); e.addColorStop(0, `rgba(255,236,190,${clamp((push - 1) * 1.6, 0, 0.4)})`); e.addColorStop(0.55, '#0000'); e.addColorStop(1, `rgba(0,0,0,${clamp((push - 1) * 3, 0, 0.6)})`); g.fillStyle = e; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); });
          // Music: level bars light up inside the tuner window.
          g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 24; i++) { const x = left + (92 + i * 33.6) * z, h = A.bars[i] * 52 * z; g.globalAlpha = v.solid * 0.85; g.fillStyle = i > 18 ? C.bar : v.accent; g.fillRect(x, top + 225 * z - h, 24 * z, h); } g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        }
        if (v.star > 5) { const s = v.star * size * (1 + pump * 0.9); starPath(g, s + 7, cx, cy, v.rough * 1.6, 300); g.fillStyle = '#fbf6ea'; g.fill(); starPath(g, s, cx, cy, v.rough, 10); g.fillStyle = v.accent; g.fill(); }
        g.globalAlpha = 0.35; g.drawImage(shade(b, F, '#000'), 5, 6, W, H); g.globalAlpha = 1;
        person(g, F, 'paper', { mixing: v.you, amount: v.rough, lift: 0.4, contrast: 1.12, dark: '#2a241f', light: '#f6e6c4', shift: [B.x * F.res, B.y * F.res] }); grain(g, 'print', v.grain, B.t);
      };
    } },
  { style: 'LA hip-hop', mask: 'blades', id: 'LA hip-hop 9', name: 'Liquid metal sigils', accent: '#a7b9ff', dark: true, from: 'Your silver hair and Visions in Chrome references',
    what: 'Loops of liquid metal float open from the upper back, and a ribbon of silver marks the path the hands just took. After a strong move, some of that metal stays in the air, melts from its ends, and drains into cyber sigilism thorns. The side that moves most gets the most metal. When the dancer stops, it all melts away.',
    params: [p('long', 'Back loop size', 0, 2, 0.82), p('most', 'Back loops at once', 0, 6, 1, 1), p('open', 'Loop roundness', 0, 1.5, 0.54), p('halo', 'Fine loops on the back', 0, 10, 4, 1), p('float', 'Floating', 0, 2, 1.72), p('drag', 'Drift behind the move', 0, 1, 0.81), p('local', 'Pull from nearby movement', 0, 2, 0.54), p('reach', 'How far the pull spreads', 0, 1, 0.7), p('strings', 'Trail strands', 0, 24, 7, 1), p('trail', 'Trail length', 0.2, 2, 0.9), p('ribbon', 'Trail width', 0, 1, 0.24), p('liquid', 'Liquid metal in the trail', 0, 2, 0.8), p('melt', 'Back loop melt time', 0, 3, 0.45), p('grow', 'Growth from movement', 0, 2, 0.98), p('focus', 'Only where they move most', 0, 1, 0.7), p('rest', 'Size when still', 0, 1, 0), p('thick', 'Metal thickness', 0.3, 2.5, 1), p('soft', 'Softness', 0, 1, 0.76), p('mist', 'Dreamy haze', 0, 1, 0.5), p('stay', 'Strands left in the air', 0, 8, 3, 1), p('air', 'Time in the air', 0.5, 6, 1.71), p('thorn', 'Thorn size', 0, 2, 0.66), p('legs', 'Trails on the feet', 0, 2, 0.6), p('music', 'Music in the loops', 0, 2, 1), p('glow', 'Metal glow', 0, 1, 0.5), p('glint', 'Sparkle size', 0, 80, 15), p('sparkle', 'Sparkles on the metal', 0, 1, 0.45), p('level', 'Hit needed', 0.4, 6, 1.3), p('sweep', 'Sweep time', 0.15, 1.5, 0.474), p('width', 'Sweep width', 6, 120, 34), p('shine', 'Sweep strength', 0, 1, 0.8), p('flow', 'Fold detail', 0, 1, 0.45), p('face', 'Keep the face clear', 0, 2, 1), speck('grain', 0.42), ...both(0.62, 0.92)],
    make(res) {
      const stop = new Stop(0.3, 0.74), b = layer(res), tilts = [0.5, -0.6, 1.2, -1.1, 0.1]; let n = 0, sweeps = [], glints = [], strike = 0; const m = layer(res), map = layer(1), mist = Object.assign(document.createElement('canvas'), { width: Math.round(W / 4), height: Math.round(H / 4) }).getContext('2d'), trails = new Trails(), loops = new BackLoops();
      return (g, B, dt, v, A, F) => {
        const P = B.P;
        if (stop.check(B.t, B.energy, v.level, dt)) { strike = 1; sweeps.push({ t: B.t, a: tilts[n++ % tilts.length] }); const j = [9, 10, 15, 16, 7, 8].sort((x, y) => dist(B.past(0.15)[y], P[y]) - dist(B.past(0.15)[x], P[x]))[0]; glints.push({ j, t: B.t }); }
        sweeps = sweeps.filter((s) => B.t - s.t < v.sweep); glints = glints.filter((s) => B.t - s.t < 0.5);
        const C = toned('LA hip-hop', v); room(g, F, 'grade', { mixing: v.back, dim: 1 - v.back * 0.7, dark: C.dark, light: C.light, contrast: 1.15 }); dusk(g, B, C.dusk, v.back * 1.25);
        strike *= Math.exp(-dt / 0.24); const { lights, threads } = trails.draw(map, B, dt, v); loops.draw(map, B, dt, v, A, strike, { lights, threads });
        wipe(m); chromework(m, map.canvas, { light: v.accent, time: B.t, soft: v.soft, k: B.k }, W, H, Math.min(res, 1.5));
        if (C.metal) { m.globalCompositeOperation = 'source-atop'; m.globalAlpha = 0.34; m.fillStyle = C.metal; m.fillRect(0, 0, W, H); m.globalAlpha = 1; m.globalCompositeOperation = 'source-over'; } m.fillStyle = C.thread; for (let n = 1; n <= 6; n++) { m.globalAlpha = n / 6 * 0.95; m.beginPath(); for (const [line, w, a, , e] of threads) if (Math.ceil(clamp(a, 0.01, 1) * 6) === n) band(m, line, (t) => e ? w * e(t) * 0.6 + 0.02 : w * (0.3 + 0.7 * Math.sin(Math.min(1, t * 1.1 + 0.08) * 3.1416)) * 0.6 + 0.08, true); m.fill(); } m.globalAlpha = 1;
        // Haze: a small, blurry memory of the metal that fades like breath on glass.
        const q0 = mist.canvas; mist.globalCompositeOperation = 'destination-out'; mist.globalAlpha = 1 - Math.exp(-dt / 0.45); mist.fillRect(0, 0, q0.width, q0.height); mist.globalCompositeOperation = 'source-over'; mist.globalAlpha = Math.min(1, dt * 9); mist.drawImage(m.canvas, 0, 0, q0.width, q0.height);
        const lit = v.mist * 0.65 + v.glow * (0.12 + A.level * 0.15 + strike * 0.25); if (lit > 0.01) bloom(g, q0, lit, 3); g.drawImage(m.canvas, 0, 0, W, H);
        wipe(b); person(b, F, 'chrome', { mixing: v.you, light: v.accent, amount: v.flow, time: B.t, shift: [B.x * F.res, B.y * F.res], scale: F.res * clamp(B.k, 0.7, 1.6), face: v.face > 0.02 ? [P[0][0] * F.res, (P[0][1] - B.u * 0.02) * F.res, B.u * 0.3 * v.face * F.res] : undefined }); b.globalCompositeOperation = 'source-atop'; const far = B.u * 3;
        for (const s of sweeps) { const f = (B.t - s.t) / v.sweep, at = far * (1 - 2 * (1 - f) ** 2), w = v.width * Math.max(0.6, B.k); b.save(); if (v.face > 0.02) { const n = P[0], z = B.u * 0.45 * Math.min(1.5, Math.max(0.5, v.face)); b.beginPath(); b.rect(-W, -H, W * 3, H * 3); b.moveTo(n[0] + z, n[1]); b.arc(n[0], n[1], z, 0, 7); b.clip('evenodd'); } b.translate(B.x, B.y); b.rotate(s.a); const q = b.createLinearGradient(at - w, 0, at + w, 0); q.addColorStop(0, '#ffffff00'); q.addColorStop(0.42, v.accent + 'cc'); q.addColorStop(0.5, '#ffffff'); q.addColorStop(0.58, v.accent + 'cc'); q.addColorStop(1, '#ffffff00'); b.globalAlpha = v.shine * 0.7; b.fillStyle = q; b.fillRect(at - w, -900, w * 2, 1800); b.restore(); }
        b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1;
        g.save(); g.globalAlpha = 0.22; g.translate(0, B.floor * 2); g.scale(1, -1); g.drawImage(b.canvas, 0, 0, W, H); g.restore(); g.drawImage(b.canvas, 0, 0, W, H);   // a soft mirror on the floor
        // Shines: light catching the metal. A white-hot center, long soft rays, and a halo that spills onto whatever is near it.
        g.globalCompositeOperation = 'lighter'; const flash = (x, y, L, a, turn) => { if (L < 1 || a < 0.02) return; g.save(); g.translate(x, y); g.rotate(turn); g.globalAlpha = clamp(a, 0, 1); g.drawImage(flare(), -L * 2.4, -L * 2.4, L * 4.8, L * 4.8); g.restore(); }, near = Math.max(0.7, B.k);
        for (const q of lights) { const tw = Math.max(0, Math.sin(B.t * (1.1 + noise(q.seed) * 1.4) + q.seed * 2.3)) ** 14 * q.a + strike * 0.3 * noise(q.seed + 5); flash(q.x, q.y, v.glint * near * (0.45 + noise(q.seed + 2) * 0.55) * (0.6 + 0.4 * tw), tw * v.sparkle * 1.3, 0.62); }
        for (const s of glints) { const f = (B.t - s.t) / 0.5, e = Math.min(1, f * 7) * (1 - f) ** 1.6; flash(P[s.j][0], P[s.j][1], v.glint * near * (0.9 + 0.6 * e), e * 1.25, 0.62 + f * 0.25); }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        // A few hairs pass in front, so the dancer sits inside the metal and not on top of it.
        g.globalCompositeOperation = 'lighter'; g.fillStyle = C.hair; for (const [line, w, a, n, e] of threads) if (n % 4 === 2) { g.globalAlpha = a * 0.4; band(g, line, (t) => w * 0.4 * (e ? e(t) : Math.sin(Math.min(1, t + 0.08) * 3.1416)) + (e ? 0.02 : 0.06)); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; grain(g, 'silver', v.grain, B.t);
      };
    } },
  { style: 'Street jazz', mask: 'hatch', id: 'Street jazz real', name: 'Colored shadows', accent: '#f0628c', from: 'Your charcoal and pencil drawings',
    what: 'The dancer becomes a live pencil drawing. Pink, teal, and yellow shadows of their real outline strut behind them, each a moment later than the last.',
    params: [p('shadow', 'Shadow strength', 0, 1, 0.9), p('fan', 'Shadow spread', 0, 1.6, 0.6), p('tall', 'Shadow height', 0.8, 1.9, 1.22), p('late', 'Shadow delay', 0, 0.4, 0.13), p('tone', 'Pencil color', 0, 1, 0.8), ...both(0.8, 0.75)],
    make(res) {
      const b = layer(res), S = 0.6; let past = [], paper = [], hue = '';
      // Sheets of loose pencil strokes, one per color. Two versions of each, so the drawing seems to be redrawn.
      const sheet = (color, turn, seed) => { const q = layer(1); q.strokeStyle = color; q.lineCap = 'round'; const L = W + H; q.translate(W / 2, H / 2); q.rotate(turn); for (let y = -L / 2, i = seed; y < L / 2; y += 3.3) for (let x = -L / 2; x < L / 2; i++) { const l = 14 + noise(i) * 30; q.globalAlpha = 0.45 + noise(i + 7) * 0.55; q.lineWidth = 1.2 + noise(i + 3) * 1.6; q.beginPath(); q.moveTo(x, y + noise(i + 5) * 2.4); q.lineTo(x + l, y + noise(i + 6) * 2.4); q.stroke(); x += l + noise(i + 9) * 5; } return q.canvas; };
      return (g, B, dt, v, A, F) => {
        const C = toned('Street jazz', v); if (hue !== v.accent) { hue = v.accent; paper = [...[...C.inks, hue].map((c, n) => [0, 1].map((k) => sheet(c, [-0.6, 0.7, -1.1][n], n * 5000 + k * 900))), [0, 1].map((k) => sheet(C.music, 1.2, 20000 + k * 900))]; }
        if (!past.length || B.t - past.at(-1).t > 1 / 32) { const old = past.length && past[0].t < B.t - v.late * 3 - 0.1 ? past.shift() : null, c = old ?? { g: document.createElement('canvas').getContext('2d') }; if (!old) { c.g.canvas.width = W * S; c.g.canvas.height = H * S; } c.g.clearRect(0, 0, W, H); c.g.drawImage(F.body, 0, 0, W * S, H * S); Object.assign(c, { t: B.t, floor: B.floor }); past.push(c); while (past.length > 45) past.shift(); }
        room(g, F, 'sketch', { mixing: v.back, amount: v.tone * 0.35, dark: '#6b6470', light: C.paper, time: B.t }); const boil = Math.floor(B.t * 5) % 2, sway = Math.sin(B.t * 0.35) * 0.08;
        [[0.02, v.tall * 1.1, 3], [-0.46, v.tall * 0.95, 2], [0.42, v.tall, 1]].forEach(([lean, tall, n], i) => {
          let s = past[0]; for (const q of past) if (q.t <= B.t - v.late * n) s = q; const c = lean * v.fan + sway;
          wipe(b); b.save(); b.transform(1, 0, -c, tall, c * s.floor, s.floor - s.floor * tall); b.drawImage(s.g.canvas, 0, 0, W, H); b.restore(); b.globalCompositeOperation = 'source-in'; b.drawImage(paper[i][boil], 0, 0, W, H); b.globalCompositeOperation = 'source-over';
          g.globalCompositeOperation = 'multiply'; g.globalAlpha = v.shadow; g.drawImage(b.canvas, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
        }); g.globalAlpha = 1;
        // Music: a low skyline of blue pencil along the floor.
        wipe(b); b.fillStyle = '#000'; b.beginPath(); b.moveTo(0, H); for (let i = 0; i < 24; i++) { const y = Math.min(H - 5, B.floor + 14) - A.bars[i] * 95; b.lineTo(i / 24 * W, y); b.lineTo((i + 1) / 24 * W, y); } b.lineTo(W, H); b.fill(); b.globalCompositeOperation = 'source-in'; b.drawImage(paper[3][boil], 0, 0, W, H); b.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.6; g.drawImage(b.canvas, 0, 0, W, H); g.globalAlpha = 1;
        ring(g, shade(b, F, '#fffaf0'), 2.2); person(g, F, 'sketch', { mixing: v.you, amount: v.tone, contrast: 1.2, dark: '#221d22', light: '#fff6e6', time: B.t });
      };
    } },
  { style: 'Ballet jazz', mask: 'powder', id: 'Ballet jazz 4', name: 'Powder', accent: '#ee9bc9', dark: true, from: 'Your butterfly',
    what: 'The dancer glows in soft pink and breaks into fine powder at the edges. Every move leaves a wispy trail of it behind.',
    params: [p('size', 'Body powder size', 0.15, 3, 0.35, 0.05), p('dense', 'Body powder density', 0.2, 6, 4.3, 0.1), p('airsize', 'Music powder size', 0.15, 3, 1, 0.05), p('air', 'Music powder density', 0, 8, 2.3, 0.1), p('count', 'Most powder at once', 100, 5000, 1300, 100), p('melt', 'How much they dissolve', 0, 1, 0.2), p('shed', 'How easily it drifts', 0, 1, 0.2), p('linger', 'Wisp time', 0.3, 4, 1.7), p('swirl', 'Swirl', 0, 90, 46.8), p('rise', 'Rise', -50, 70, 14), p('glow', 'Glow', 0, 1, 0.75), p('dark', 'Darken everything', 0, 1, 0.8), ...both(0.75, 0.8)],
    make() {
      const dot = (c) => { const k = document.createElement('canvas'); k.width = k.height = 32; const q = k.getContext('2d'), r = q.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, c + 'ff'); r.addColorStop(0.3, c + 'e6'); r.addColorStop(0.62, c + '55'); r.addColorStop(1, c + '00'); q.fillStyle = r; q.fillRect(0, 0, 32, 32); return k; }, blob = (c) => { const k = document.createElement('canvas'); k.width = k.height = 64; const q = k.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, c + 'ff'); r.addColorStop(0.35, c + '66'); r.addColorStop(0.7, c + '16'); r.addColorStop(1, c + '00'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return k; };
      const N = Math.round(W / 5), M = H / 5, tiny = document.createElement('canvas'); tiny.width = N; tiny.height = M; const tg = tiny.getContext('2d', { willReadFrequently: true });
      let bits = [], haze = null, grains = [], tints = [], fog = null, hue = '', was = null, waited = 1; const mist = [4, 4, 8].map((n) => { const c = document.createElement('canvas'); c.width = Math.round(W / n); c.height = Math.round(H / n); return c.getContext('2d'); }); const air = Array.from({ length: Math.round(W * 0.32 * 8) }, () => [Math.random(), rand(-1, 1) * rand(0, 1), rand(0.6, 1.8), rand(0, 6.283)]);
      return (g, B, dt, v, A, F) => {
        const C = toned('Ballet jazz', v); if (hue !== v.accent) { hue = v.accent; haze = blob(hue); grains = [hue, C.g2, C.g3].map(dot); tints = [hue, C.g2, C.g3].map(rgbOf); fog = rgbOf(hue); } const G = powder(F.res), gpu = !!G.gl; G.n = 0;
        // Where the body is now, and which spots it just left. Powder comes off those spots.
        // Reading the picture back is slow, so this happens about 30 times a second, as often as the camera sends one.
        const left = [], edge = []; waited += dt; const since = waited; if (waited > 1 / 34) { waited = 0;
        let now = F.covers?.(N, M); if (!now) { tg.clearRect(0, 0, N, M); tg.drawImage(F.body, 0, 0, N, M); const D = tg.getImageData(0, 0, N, M).data; now = new Uint8Array(N * M); for (let i = 0; i < now.length; i++) now[i] = D[i * 4 + 3] > 120 ? 1 : 0; }
        for (let i = 0; i < now.length; i++) { if (was && was[i] && !now[i]) left.push(i); else if (now[i] && (!now[i - 1] || !now[i + 1] || !now[i - N])) edge.push(i); } was = now; }
        const add = (i, push) => { const x = (i % N + Math.random()) * 5, y = ((i / N | 0) + Math.random()) * 5; bits.push({ x, y, vx: rand(-9, 9) + push * (B.x - x) * -0.12, vy: rand(-9, 9), life: 1, s: 0.55 + Math.random() ** 4 * 1.9, c: Math.random(), slow: rand(0.6, 1.3) }); };
        for (const i of left) for (let k = 7 * v.shed * v.dense; k > 0; k--) if (Math.random() < Math.min(1, k) * 0.8) add(i, 0); for (let k = edge.length * v.shed * Math.min(0.1, since) * 7 * v.dense; k > 0; k--) if (edge.length && Math.random() < Math.min(1, k)) add(pick(edge), 1); const most = Math.round(v.count * v.dense), solid = (z) => Math.min(1.5, z ** -0.55), wisp = Math.max(1, Math.round(11 * v.dense)); if (bits.length > most) bits = bits.slice(-most);   // smaller grains shine a little harder, so fine powder still shows
        room(g, F, 'grade', { mixing: v.back, dim: (1 - v.back * 0.52) * (1 - v.dark * 0.6), dark: C.dark, light: C.light }); dusk(g, B, C.dusk, v.back * 1.1, 4); g.globalCompositeOperation = 'lighter'; const T = B.t, big = B.u * 3;
        if (v.glow > 0.01) { g.globalAlpha = v.glow * 0.22; g.drawImage(haze, B.x - big, B.y - big, big * 2, big * 2);
          // A halo in the shape of the body. It fades slowly instead of being redrawn each frame, so it glides and never flickers.
          const [m, q] = mist, fade = 1 - Math.exp(-dt / 0.22); m.globalCompositeOperation = 'destination-out'; m.globalAlpha = fade; m.fillStyle = '#000'; m.fillRect(0, 0, m.canvas.width, m.canvas.height); m.globalCompositeOperation = 'source-over'; m.imageSmoothingQuality = 'high'; m.drawImage(F.body, 0, 0, m.canvas.width, m.canvas.height);
          q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, q.canvas.width, q.canvas.height); q.drawImage(m.canvas, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = hue; q.fillRect(0, 0, q.canvas.width, q.canvas.height); bloom(g, q.canvas, v.glow * 0.8, 4); g.globalCompositeOperation = 'lighter'; }
        // Music: a low drift of loose powder that swells with each band.
        const loose = solid(v.airsize), many = Math.min(air.length, Math.round(W * 0.32 * v.air)); for (let i = 0; i < many; i++) { const [f, o, s, q] = air[i], n = A.bars[Math.min(23, Math.floor(f * 24))], z = s * 2.2 * v.airsize, a = Math.min(1, (0.2 + n * 0.55) * loose), x = ((f + T * 0.006) % 1) * W, y = B.floor - 20 + Math.sin(f * 9 + T * 0.5) * 16 + o * (26 + n * 130) + Math.sin(T * 0.7 + q) * 5; if (gpu) G.add(x + z / 2, y + z / 2, z, a, tints[q > 4 ? 1 : 0], 0); else { g.globalAlpha = a; g.drawImage(grains[q > 4 ? 1 : 0], x, y, z, z); } }
        const kept = [], fine = solid(v.size), drift = 1 - Math.exp(-dt / 0.35), flow = (front) => bits.forEach((d, i) => {
          if ((i % 3 === 0) !== front) return; d.life -= dt / (v.linger * d.slow); if (d.life <= 0) return; kept.push(d);
          // Slow, layered currents, so neighbors drift together as smoke and never as lines.
          const fx = Math.sin(d.y * 0.021 + T * 0.7) + Math.sin(d.y * 0.047 - T * 0.5 + d.x * 0.013) * 0.7, fy = Math.cos(d.x * 0.023 - T * 0.6) + Math.sin(d.x * 0.041 + d.y * 0.017 + T * 0.4) * 0.7;
          d.vx += (fx * v.swirl - d.vx) * drift; d.vy += (fy * v.swirl * 0.7 - v.rise - d.vy) * drift; d.x += d.vx * dt; d.y += d.vy * dt;
          const z = d.s * (1.5 + (1 - d.life) * 0.8) * v.size, a = Math.min(1, Math.min(1, (1 - d.life) * 9) * d.life ** 1.3 * 0.62 * fine), c = d.c < 0.6 ? 0 : d.c < 0.85 ? 1 : 2; if (gpu) G.add(d.x, d.y, z * 2, a, tints[c], 0); else { g.globalAlpha = a; g.drawImage(grains[c], d.x - z, d.y - z, z * 2, z * 2); }
          if (i % wisp === 0 && v.glow > 0.01) { const q = 12 + (1 - d.life) * 34, h = v.glow * d.life * 0.22; if (gpu) G.add(d.x, d.y, q * 2, h, fog, 1); else { g.globalAlpha = h; g.drawImage(haze, d.x - q, d.y - q, q * 2, q * 2); } }
        });
        flow(false); G.flush(g); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; person(g, F, 'powder', { mixing: v.you, amount: v.melt, light: C.pl, dark: C.pd, dim: 1 - v.dark * 0.55, contrast: 1.1, time: T, shift: [B.x * F.res, B.y * F.res] });
        g.globalCompositeOperation = 'lighter'; flow(true); G.flush(g); bits = kept; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      };
    } },
];

// Entrances. Each draws, in white, the part of the new visual that is showing when f goes from 0 to 1.
const grow = (f, wait, spread = 0.6) => { const t = clamp((f - wait * spread) / (1 - spread), 0, 1); return 1 - (1 - t) ** 3; };
const middle = (x, y) => Math.min(1, Math.hypot((x - W / 2) / (W / 2 + 60), (y - 285) / 330) * 0.85);
const soft = (() => { let c; return () => { if (!c) { c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.45, '#ffffffb0'); r.addColorStop(1, '#fff0'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); } return c; }; })();
const MASKS = {
  tiles(g, f) { const s = 400 / 7; for (let y = 0, i = 0; y < H; y += s) for (let x = 0; x < W; x += s, i++) { const k = grow(f, noise(i) * 0.6 + middle(x + s / 2, y + s / 2) * 0.4), h = s * k + (k > 0 ? 0.6 : 0); g.fillRect(x + (s - h) / 2, y + (s - h) / 2, h, h); } },
  dots(g, f) { const s = 16; g.beginPath(); for (let y = 0, r = 0; y < H + s; y += s * 0.7, r++) for (let x = (r % 2) * s / 2; x < W + s; x += s) { const k = grow(f, (x / W + y / H) / 2.1) * s * 0.72; if (k > 0.2) { g.moveTo(x + k, y); g.arc(x, y, k, 0, 7); } } g.fill(); },
  light(g, f) { const R = f ** 1.25 * (W + 620) * 1.2, q = soft(); for (let i = 0; i < 4; i++) g.drawImage(q, W / 2 - R, 260 - R, R * 2, R * 2); },
  shards(g, f) { const s = 56, at = (i, j) => [i * s + (noise(i * 31 + j * 17) - 0.5) * s * 0.7, j * s + (noise(i * 13 + j * 37 + 5) - 0.5) * s * 0.7]; g.lineJoin = 'round'; g.lineWidth = 1.5;
    for (let j = -1; j < H / s + 1; j++) for (let i = -1; i < W / s + 1; i++) for (const t of [[at(i, j), at(i + 1, j), at(i, j + 1)], [at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]]) { const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3, k = grow(f, middle(cx, cy)), e = (1 - k) * (noise(cx + cy) - 0.5) * 3; if (k <= 0) continue; g.beginPath(); t.forEach(([x, y], n) => { const dx = (x - cx) * k, dy = (y - cy) * k; g[n ? 'lineTo' : 'moveTo'](cx + dx * Math.cos(e) - dy * Math.sin(e), cy + dx * Math.sin(e) + dy * Math.cos(e)); }); g.closePath(); g.fill(); g.stroke(); } },
  water(g, f) { const k = 1 - (1 - f) ** 2.2, y0 = H + 40 - k * (H + 90); for (let n = 0; n < 5; n++) { g.globalAlpha = n < 4 ? 0.34 : 1; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 10; x += 10) g.lineTo(x, y0 + n * 7 + Math.sin(x * 0.022 + f * 7 + n) * 13 * (1 - k * 0.6) + Math.sin(x * 0.05 - f * 5) * 5); g.lineTo(W + 10, H); g.fill(); } g.globalAlpha = 1; },
  spray(g, f) { const q = soft(), n = Math.round(W * 0.75); for (let i = 0; i < n; i++) { const u = i / n, k = grow(f, u, 0.75); if (k <= 0) continue; const row = Math.floor(u * 6), a = u * 6 - row, x = (row % 2 ? 1 - a : a) * W + (noise(i) - 0.5) * 60, y = (row + 0.5) / 6 * H + (noise(i + 400) - 0.5) * 110, r = 34 + noise(i + 90) * 44; g.globalAlpha = k; g.drawImage(q, x - r, y - r, r * 2, r * 2); } g.globalAlpha = 1; },
  paper(g, f) { [0, 1, 2, 3].forEach((n) => { const k = grow(f, n / 3, 0.5), h = H / 4, y = n * h, left = n % 2 === 0, e = k * (W + 40); if (k <= 0) return; g.beginPath(); g.moveTo(left ? 0 : W, y - 7); for (let i = 0; i <= 16; i++) { const x = e + (noise(i + n * 50) - 0.5) * 22; g.lineTo(left ? x : W - x, y - 7 + (h + 14) * i / 16); } g.lineTo(left ? 0 : W, y + h + 7); g.closePath(); g.fill(); }); },
  blades(g, f) { g.save(); g.translate(W / 2, H / 2); g.rotate(-0.5); const L = W + H, s = 46, n = Math.ceil(L / s); for (let i = 0; i < n; i++) { const k = grow(f, i / n, 0.65); g.fillRect(-L / 2 + i * s, -L / 2, (s + 0.8) * k, L); } g.restore(); },
  // Liquid wells up from the bottom while drops land and merge.
  fluid(g, f) { const top = H * (1.12 - f * 1.35); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, top + Math.sin(x * 0.045 + f * 7) * 16 + Math.sin(x * 0.11 - f * 9) * 7 - Math.max(0, Math.sin(x * 0.07 + 1)) ** 6 * 60 * Math.sin(Math.PI * Math.min(1, f))); g.lineTo(W, H); g.fill(); for (let i = 0; i < 26; i++) { const e = clamp(f * 1.7 - noise(i * 3.1) * 0.7, 0, 1), q = e * e * (3 - 2 * e) * (40 + noise(i + 7) * 95); if (q < 0.5) continue; g.beginPath(); g.ellipse(noise(i * 1.7) * W, noise(i * 2.3 + 4) * H, q, q * (1.1 - 0.2 * noise(i)), 0, 0, 7); g.fill(); } },
  hatch(g, f) { g.save(); g.translate(W / 2, H / 2); g.rotate(-0.75); g.strokeStyle = '#fff'; const L = W + H, s = 13, n = Math.ceil(L / s); for (let i = 0; i < n; i++) { const k = grow(f, i / n * 0.8 + noise(i) * 0.2, 0.7); if (k <= 0) continue; const y = -L / 2 + i * s, d = i % 2 ? 1 : -1; g.lineWidth = 7 + k * 10; g.beginPath(); g.moveTo(-d * L / 2, y); g.lineTo(-d * L / 2 + d * L * k, y + (noise(i + 9) - 0.5) * 8 * (1 - k)); g.stroke(); } g.restore(); },
  powder(g, f) { const q = soft(), s = 30; for (let y = 0, i = 0; y < H + s; y += s) for (let x = 0; x < W + s; x += s, i++) { const k = grow(f, noise(i) * 0.55 + middle(x, y) * 0.45, 0.55), r = 12 + k * 40; if (k <= 0) continue; g.globalAlpha = k; g.drawImage(q, x + (noise(i + 50) - 0.5) * 30 - r, y + (noise(i + 80) - 0.5) * 30 - r, r * 2, r * 2); } g.globalAlpha = 1; },
};

/** Shows one visual at a time and animates each new one in over the old one, which keeps moving underneath. */
export class Show {
  constructor(res, first = WAITING, values = {}) { this.res = res; this.out = layer(res); this.mask = layer(res); this.now = this.open(first, values); this.next = null; this.queue = null; this.time = 1.3; }
  open(visual, values) { return { visual, values, g: layer(this.res), draw: visual.make(this.res) }; }
  get visual() { return (this.next ?? this.now).visual; }
  set(visual, values) {
    if ((this.queue ?? this.next ?? this.now).visual === visual) return;
    if (this.next) this.queue = { visual, values }; else { this.next = this.open(visual, values); this.f = 0; }
  }
  frame(B, dt, A, F) {
    const paint = (s) => { s.g.save(); s.draw(s.g, B, dt || 1 / 60, s.values, A, F); s.g.restore(); };
    const g = this.out; B.leaving = !!this.next; paint(this.now); B.leaving = false; wipe(g); g.drawImage(this.now.g.canvas, 0, 0, W, H);
    if (!this.next) return g.canvas;
    paint(this.next); this.f = Math.min(1, this.f + dt / this.time);
    const m = this.mask; wipe(m); m.fillStyle = m.strokeStyle = '#fff'; MASKS[this.next.visual.mask](m, this.f);
    if (this.f > 0.86) { m.globalAlpha = (this.f - 0.86) / 0.14; m.fillRect(0, 0, W, H); m.globalAlpha = 1; }   // always ends fully covered
    m.globalCompositeOperation = 'source-in'; m.drawImage(this.next.g.canvas, 0, 0, W, H); g.drawImage(m.canvas, 0, 0, W, H);
    if (this.f >= 1) { this.now = this.next; this.next = null; if (this.queue) { const q = this.queue; this.queue = null; this.set(q.visual, q.values); } }
    return g.canvas;
  }
}
