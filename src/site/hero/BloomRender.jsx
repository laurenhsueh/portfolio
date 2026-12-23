import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { lerp } from './math'
import { createAfterimage } from './afterimage'

// Bloom's whole picture in one full-screen shader: the poster (a warped multi-point gradient, the
// orchid screened on as a ghost that takes the field's colour, a gradient map, levels, static grain)
// with the butterfly composited in, and the dot-matrix reveal applied to all of it.
//
// Timeline, driven by the shared `clock` (ready once the butterfly has loaded):
//   intro   plain field (`startBg`) with the butterfly as glowing dots (and a few digits)
//   reveal  an organic edge sweeps down the screen; each cell goes glowing dots → dots swell → sharp
//   after   hover turns the area around the pointer back into dots
// All colours are raw sRGB (no colour management), so the panel's hex values are what you see.
// Every look value is read each frame from `tune.current` (see look.js).

export const T_DOTS = 1.1 // the dots appear (was 1.6)
export const T_HOLD = 0.5 // they hold before the reveal (was 0.9)
export const T_REVEAL = 2.2 // the screen resolves into the poster (was 2.8)
const SWEEP = 1.35 // the reveal value runs 0 → SWEEP; each block takes 0.32 of it to finish
const ORCHID = '/home/orchid.webp'
const ORCHID_SIZE = [1600, 1470]
// the poster (gradient field + blurred orchid) is all soft light, so it's drawn at half the screen's
// resolution and scaled up: it looks the same and costs a quarter as much
const POSTER_SCALE = 0.5

// the hover's flow field, at low res: the cursor pushes velocity in, it drifts along itself (so a
// fast stroke smears onward like wet paint), spreads a little and fades back to still
const flowFrag = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tPrev;
  uniform vec2 uTexel, uPos, uVel, uAspect;
  uniform float uRadius, uDecay, uDt, uOn, uTap;
  void main() {
    vec4 c = texture2D(tPrev, vUv);
    vec4 p = texture2D(tPrev, vUv - c.xy * uDt * 0.9);
    vec4 avg = 0.25 * (texture2D(tPrev, vUv + vec2(uTexel.x, 0.0)) + texture2D(tPrev, vUv - vec2(uTexel.x, 0.0))
      + texture2D(tPrev, vUv + vec2(0.0, uTexel.y)) + texture2D(tPrev, vUv - vec2(0.0, uTexel.y)));
    p = mix(p, avg, 0.35) * uDecay;
    vec2 d = (vUv - uPos) * uAspect;
    float g = exp(-dot(d, d) / (uRadius * uRadius)) * uOn;
    p.xy += uVel * g;
    p.z = min(p.z + length(uVel) * g * 0.5, 1.5);
    // a tap: a drop landing, pushing everything outward
    float r = length(d);
    float drop = exp(-r * r / 0.012) * uTap;
    p.xy += (r > 1e-4 ? d / r : vec2(0.0)) * smoothstep(0.0, 0.05, r) * drop;
    p.z = min(p.z + drop * 0.6, 1.5);
    gl_FragColor = p;
  }`

const vert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

const HEAD = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tScene, tFx, tOrchid;
  uniform vec2 uRes, uMouse, uOTexel;
  uniform float uTime, uCell, uIntro, uReveal, uHover, uHoverR, uLight, uDpr, uOReady;
  uniform vec3 uStart, uTint;
  uniform float uDotGain, uHaze, uNum, uDotHalo;
  // hover: the flow field (xy: where the image is being pushed, z: how stirred it is)
  uniform sampler2D tFlow;
  uniform vec2 uFrom; // where the reveal starts: the butterfly (uv)
  uniform float uDust, uDustR; // dust around the butterfly: amount, and how far it reaches (screen heights)
  uniform float uSmear, uRipple, uDither, uDitherR;
  // field
  uniform vec3 uC[5];
  uniform vec2 uP[5];
  uniform float uSpread, uWarp, uVignette;
  // orchid
  uniform vec4 uORect; // device px, origin bottom-left: x, y, w, h
  uniform float uOInvert, uOGmap, uOSparkle, uORipple, uORipSpeed, uOLod, uOGlowLod, uOOpacity, uOPrism, uOTint, uOGlow, uOContrast, uOBreathe, uORim;
  // grade
  uniform float uBright, uContrast, uSat, uBlack, uWhite, uGmap, uNoise, uSpecks;
  uniform vec3 uG[4];
  // butterfly
  uniform float uGain, uFlyWhite, uFlySat, uFlySoft, uGlow, uIri;
  uniform vec3 uGlowIn, uFlyTint;
  uniform float uFlyWarm;

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  // for grain and specks: no lattice patterns at integer inputs
  float hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  vec3 screen(vec3 a, vec3 b) { return 1.0 - (1.0 - a) * (1.0 - clamp(b, 0.0, 1.0)); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

`

// the poster, drawn once per frame into its own buffer at 1× (it barely changes, and it's the expensive part)
const posterFrag =
  HEAD +
  /* glsl */ `  // a soft multi-point gradient ("mesh gradient"), domain-warped by slow value noise
  vec3 field(vec2 uv) {
    vec2 asp = vec2(uRes.x / uRes.y, 1.0);
    vec2 w = vec2(vnoise(uv * 2.2 + uTime * 0.02), vnoise(uv * 2.2 + 7.3 - uTime * 0.017)) - 0.5;
    vec2 q = (uv + w * uWarp) * asp;
    vec3 acc = vec3(0.0);
    float tot = 0.0;
    for (int i = 0; i < 5; i++) {
      vec2 d = q - uP[i] * asp;
      float k = exp(-dot(d, d) / (uSpread * uSpread));
      acc += uC[i] * k;
      tot += k;
    }
    vec3 c = acc / max(tot, 1e-5);
    return c * (1.0 - uVignette * smoothstep(0.3, 0.95, length(uv - 0.5) * 1.25));
  }

  // the orchid, premultiplied (a ghost of light on black), blurred by mip level + 4 rotated taps
  vec4 orchidTap(vec2 o, float lod) {
    vec2 r = uOTexel * exp2(lod) * 0.7;
    vec4 c = textureLod(tOrchid, o + vec2(r.x, r.y * 0.4), lod) + textureLod(tOrchid, o - vec2(r.x, r.y * 0.4), lod)
           + textureLod(tOrchid, o + vec2(-r.x * 0.4, r.y), lod) + textureLod(tOrchid, o + vec2(r.x * 0.4, -r.y), lod);
    c *= 0.25;
    vec2 e = smoothstep(vec2(0.0), vec2(0.03), o) * smoothstep(vec2(1.0), vec2(0.97), o);
    return vec4(c.rgb * c.a, c.a) * e.x * e.y;
  }
  vec2 orchidUv(vec2 uv) {
    vec2 px = uv * uRes;
    vec2 piv = uORect.xy + uORect.zw * vec2(0.4, 0.5);
    px = piv + (px - piv) / uOBreathe;
    return (px - uORect.xy) / uORect.zw;
  }

  vec3 gmap(float l) {
    l = clamp(l, 0.0, 1.0) * 3.0;
    return l < 1.0 ? mix(uG[0], uG[1], l) : l < 2.0 ? mix(uG[1], uG[2], l - 1.0) : mix(uG[2], uG[3], l - 2.0);
  }

  vec3 poster(vec2 uv) {
    vec3 f = field(uv);
    vec3 hue = f / max(lum(f), 0.04); // the field's colour at unit brightness
    if (uOReady > 0.5) {
      vec2 o = orchidUv(uv);
      // a slow, liquid ripple: soft noise currents plus faint travelling waves, like seeing the
      // flowers through moving water (in screen space, so the waves don't scale with the flower)
      if (uORipple > 0.0) {
        vec2 rp = uv * vec2(uRes.x / uRes.y, 1.0);
        float rt = uTime * uORipSpeed;
        vec2 d = vec2(vnoise(rp * 3.0 + vec2(rt * 0.22, 0.0)), vnoise(rp * 3.0 + vec2(5.2, rt * 0.18))) - 0.5;
        d += 0.3 * vec2(sin(rp.y * 17.0 + rt * 1.1), sin(rp.x * 15.0 - rt * 0.9));
        o += d * uORipple * 0.008;
      }
      // prism: red and blue pulled apart, the double-exposure fringes in the poster
      vec2 pd = vec2(uOPrism, -uOPrism * 0.6) / uORect.zw;
      vec4 tr = orchidTap(o + pd, uOLod), tg = orchidTap(o, uOLod), tb = orchidTap(o - pd, uOLod);
      vec3 g = vec3(tr.r, tg.g, tb.b);
      vec4 tw = orchidTap(o, uOGlowLod);
      vec3 wide = tw.rgb;
      // invert: a photo negative inside the flower's silhouette (premultiplied: a·(1 − c) = a − a·c),
      // so the white petal bodies go clear and their shading, veins and edges carry the light
      vec3 gi = vec3(tr.a - tr.r, tg.a - tg.g, tb.a - tb.b) * 2.2;
      g = mix(g, gi, uOInvert);
      wide = mix(wide, (vec3(tw.a) - tw.rgb) * 2.2, uOInvert);
      // clarity: local contrast against the wide blur, which lights the petals' edges and folds
      g = max(g + (g - wide) * uORim, 0.0);
      g = pow(g, vec3(uOContrast * mix(1.0, 0.55, uOInvert))) * uOOpacity * mix(1.0, 1.6, uOInvert);
      // inverted, the soft halo would fog the clear petals over: no glow at all
      float halo = lum(wide) * uOGlow * (1.0 - uOInvert);
      // the flower's own gradient map (the poster's palette, dark → light), so it sits in the field
      // ghostly: screened on, tinted toward the field's own colour (so it reads as part of the light)
      vec3 tint = mix(vec3(1.0), hue, uOTint);
      g = mix(g, gmap(clamp(lum(g) * 1.15, 0.0, 1.0)) * smoothstep(0.0, 0.08, lum(g)), uOGmap);
      // glassy: tiny glints scattered over the brightest, wettest parts of the petals, twinkling
      if (uOSparkle > 0.0) {
        vec2 sp = floor(uv * uRes / 1.5);
        float hs = hash2(sp + 17.0);
        float tw = 0.5 + 0.5 * sin(uTime * (1.2 + hs * 3.0) + hs * 60.0);
        float glint = step(0.985, hs) * smoothstep(0.35, 0.85, lum(g)) * tw;
        g += vec3(glint * uOSparkle * 1.4);
      }
      f = screen(f, g * mix(tint, vec3(1.0), uOGmap * 0.6));
      f = screen(f, halo * tint);
    }
    // gradient map on luminance, mixed over
    f = mix(f, gmap(lum(f)), uGmap);
    // levels, brightness, contrast, saturation
    f = (f - uBlack) / max(uWhite - uBlack, 1e-3);
    f *= uBright;
    f = (f - 0.5) * uContrast + 0.5;
    f = mix(vec3(lum(f)), f, uSat);
    return clamp(f, 0.0, 1.0);
  }

  void main() { gl_FragColor = vec4(poster(vUv), 1.0); }`

const frag =
  HEAD +
  /* glsl */ `
  uniform sampler2D tPoster;
  uniform vec2 uPar; // mouse parallax (uv)
  vec3 poster(vec2 uv) { return texture2D(tPoster, (uv - 0.5) * 0.97 + 0.5 + uPar).rgb; }

  // extra thin-film shimmer on the butterfly: a slow rainbow that shifts across the wings with
  // position, brightness and time (pastel, so it stays in the poster's palette)
  vec3 film(vec2 uv, float l) {
    float t = (uv.x * 1.3 - uv.y * 0.9) * 2.2 + l * 1.6 + uTime * 0.05;
    vec3 sp = 0.5 + 0.5 * cos(6.2831 * (t + vec3(0.0, 0.33, 0.67)));
    return mix(sp, vec3(1.0, 0.85, 0.95), 0.7); // mostly pearl-pink, just a hint of spectrum
  }

  vec3 withButterfly(vec3 col, vec2 uv) {
    uv += uPar * 0.45; // the butterfly sits nearer than the backdrop, so it drifts less
    if (uLight < 0.5) {
      // dark: the homepage's trail + bloom (already sRGB), added like light
      vec3 fx = max(texture2D(tFx, uv).rgb * uGain, 0.0);
      float fl = lum(fx);
      // iridescence: the brighter wing areas (not the faint bloom) pick up the thin film
      float hit = smoothstep(0.12, 0.6, fl) * (1.0 - smoothstep(0.9, 1.6, fl) * 0.6);
      fx = mix(fx, fl * film(uv, fl) * 1.1, clamp(hit * uIri, 0.0, 1.0) * 0.5);
      // its hue (the accent rose), so it separates from the lilac flowers
      fx = mix(fx, fl * uFlyTint / max(lum(uFlyTint), 0.05), uFlyWarm);
      return col + fx * (1.0 - min(col, 1.0));
    }
    // light: the same trail + bloom as dark, screened on as a (white-tinted) glow, then a soft,
    // blown-out white butterfly that keeps its iridescence on top
    vec4 s = mix(texture2D(tScene, uv), textureLod(tScene, uv, 1.0 + uFlySoft * 2.5), uFlySoft);
    vec3 c = s.a > 1e-4 ? s.rgb / s.a : vec3(0.0);
    c = pow(max(c, 0.0), vec3(1.0 / 2.2));
    c = mix(vec3(lum(c)), c, uFlySat);
    // warm it: the material's own pink leans lavender, so pull its hue toward a warm rose
    c = mix(c, lum(c) * uFlyTint / max(lum(uFlyTint), 0.05), uFlyWarm);
    // iridescence: a pastel thin film across the wings, strongest in the mid-tones
    float cl = lum(c);
    c = mix(c, c * 0.7 + film(uv, cl) * 0.35, clamp(uIri * s.a * (1.0 - smoothstep(0.85, 1.0, cl) * 0.5), 0.0, 1.0) * 0.5);
    c = 1.0 - (1.0 - clamp(c, 0.0, 1.0)) * (1.0 - uFlyWhite);
    vec3 fx = max(texture2D(tFx, uv).rgb, 0.0);
    col = screen(col, mix(fx, vec3(lum(fx)), 0.6) * uGlowIn * uGlow);
    return mix(col, c, clamp(s.a * uGain, 0.0, 1.0));
  }

  // the matrix's marks, after the reference: most cells are round dots, some are tiny 3×5 digits
  // whose shape follows the brightness (1 7 2 4 8 0, dim → bright), flickering now and then
  float digitCode(float i) {
    return i < 0.5 ? 11415.0 : i < 1.5 ? 29266.0 : i < 2.5 ? 29671.0 : i < 3.5 ? 23497.0 : i < 4.5 ? 31727.0 : 31599.0;
  }
  float digit(vec2 local, float idx) {
    vec2 q = local * 7.0 + vec2(1.5, 2.5); // glyph units: 3 × 5, a little inside the cell
    if (q.x < 0.0 || q.y < 0.0 || q.x >= 3.0 || q.y >= 5.0) return 0.0;
    float bit = 14.0 - ((4.0 - floor(q.y)) * 3.0 + floor(q.x));
    return mod(floor(digitCode(idx) / exp2(bit)), 2.0);
  }
  // coverage of one cell's mark (core) plus its own soft glow; level 0..1 sets the dot size / digit
  vec2 markN(vec2 cell, vec2 local, float d, float r, float level, float share) {
    float core;
    if (hash(cell + 9.1) > 1.0 - share) {
      float flick = hash(cell + floor(uTime * 2.5 + hash(cell) * 9.0)) - 0.5;
      core = digit(local, clamp(floor(level * 5.99 + flick * 1.2), 0.0, 5.0)) * step(0.04, level);
    } else {
      core = 1.0 - smoothstep(r - 0.12, r + 0.04, d);
    }
    float halo = exp(-max(d - r * 0.6, 0.0) * 7.0) * smoothstep(0.02, 0.3, level);
    return vec2(core, halo * uDotHalo);
  }
  vec2 mark(vec2 cell, vec2 local, float d, float r, float level) { return markN(cell, local, d, r, level, uNum); }

  vec3 grain(vec3 col, vec2 px) {
    vec2 g = floor(px / max(uDpr, 1.0));
    col += (hash2(g) - 0.5) * uNoise * 0.16;
    float sp = hash2(floor(px / (1.6 * uDpr)) + 31.7);
    float speck = step(1.0 - uSpecks * 0.003, sp);
    col = uLight > 0.5 ? col * (1.0 - speck * 0.45) : col + speck * 0.25;
    return col;
  }

  // the finished picture, reacting to the cursor: it smears along the stroke like wet paint, a soft
  // ripple rings out from it, the colours split a little, and the faster the stroke the more it dithers
  vec3 finished(vec2 uv, vec2 px) {
    vec4 fl = texture2D(tFlow, uv);
    float stir = clamp(fl.z, 0.0, 1.0);
    if (stir < 0.003 && dot(fl.xy, fl.xy) < 1e-6) return grain(withButterfly(poster(uv), uv), px);
    vec2 asp = vec2(uRes.x / uRes.y, 1.0);
    vec2 toM = (uv - uMouse / uRes) * asp;
    float r = length(toM);
    vec2 dir = r > 1e-4 ? toM / r : vec2(0.0);
    float ring = sin(r * 70.0 - uTime * 7.0) * exp(-r * 6.0) * stir * uRipple * 0.006;
    vec2 q = uv - fl.xy * uSmear + dir / asp * ring;
    // a slight colour split along the stroke
    vec2 split = fl.xy * uSmear * 0.07 + dir / asp * ring * 0.3;
    vec3 c = vec3(withButterfly(poster(q + split), q + split).r, withButterfly(poster(q), q).g,
      withButterfly(poster(q - split), q - split).b);
    c = grain(c, px);
    // the "dither": where it's stirred, the image breaks into the intro's matrix of glowing dots
    // and digits (each cell's colour read from the smeared picture at its centre)
    // kept local: only near the cursor (a soft disc, uDitherR in screen heights) and only where it's well
    // stirred, so the smear trail behind stays smooth paint
    float near = exp(-(r * r) / max(uDitherR * uDitherR, 1e-5));
    float amt = smoothstep(0.2, 0.9, stir) * near * uDither;
    if (amt > 0.001) {
      float hc = uCell * 1.6; // a slightly bigger grid in a stroke, so the digits read
      vec2 cl = floor(px / hc);
      vec2 ccp = (cl + 0.5) * hc;
      vec2 cu = ccp / uRes;
      vec2 qc = cu - texture2D(tFlow, cu).xy * uSmear;
      vec3 Pc = withButterfly(poster(qc), qc);
      float lp = lum(Pc);
      float dd = length(px - ccp) / hc;
      vec2 mk = uLight > 0.5
        ? markN(cl, (px - ccp) / hc, dd, 0.22 + 0.25 * (1.0 - lp), 1.0 - lp * 0.6, max(uNum, 0.6))
        : markN(cl, (px - ccp) / hc, dd, 0.14 + 0.32 * lp, lp, max(uNum, 0.6)); // more digits in a stroke
      float a = clamp(mk.x, 0.0, 1.0); // crisp marks, no glow
      vec3 dots = uLight > 0.5 ? mix(mix(uStart, c, 0.55), Pc, a) : c * 0.45 + Pc * 1.1 * a;
      c = mix(c, dots, amt);
    }
    return c;
  }

  // dust: a few dozen soft motes drifting around the butterfly. Each circles it slowly, rises as it
  // lives and fades out (then is reborn), and twinkles; tiny bright cores with a faint glow.
  // Where each mote is this frame is worked out once on the CPU (moteUpdate), not for every pixel.
  #define MOTES 42
  uniform vec4 uMote[MOTES];
  vec3 dust(vec3 col, vec2 px) {
    if (uDust < 0.001) return col;
    vec2 c = uFrom * uRes;
    float R = max(uDustR * uRes.y, 1.0);
    vec2 rel = px - c;
    if (dot(rel, rel) > R * R * 4.0) return col;
    float acc = 0.0;
    for (int i = 0; i < MOTES; i++) {
      vec4 m = uMote[i]; // xy: offset from the butterfly (device px), z: size, w: brightness
      if (m.w <= 0.0) continue;
      float dd = length(rel - m.xy);
      acc += (exp(-dd * dd / (m.z * m.z)) + exp(-dd / (m.z * 3.0)) * 0.25) * m.w;
    }
    acc *= uDust;
    if (uLight > 0.5) {
      // light: white would vanish on the pale field, so the motes are the butterfly's rose
      return mix(col, uFlyTint * 0.8, clamp(acc * 0.85, 0.0, 0.85));
    }
    return col + vec3(1.0, 0.9, 0.95) * acc * 0.9;
  }

  void main() {
    vec2 px = vUv * uRes;
    vec2 cell = floor(px / uCell);
    vec2 cc = (cell + 0.5) * uCell;
    vec2 cuv = cc / uRes;
    float h = hash(cell);
    float d = length(px - cc) / uCell;
    vec2 local = (px - cc) / uCell;

    // reveal: it blooms out from the butterfly in a soft ring; each cell goes intro → glowing dots of the picture → dots swell into it → sharp
    vec2 rasp = vec2(uRes.x / uRes.y, 1.0);
    vec2 fromB = (vUv - uFrom) * rasp;
    float far = max(max(length((vec2(0.0) - uFrom) * rasp), length((vec2(1.0, 0.0) - uFrom) * rasp)),
                    max(length((vec2(0.0, 1.0) - uFrom) * rasp), length((vec2(1.0) - uFrom) * rasp)));
    float out_ = clamp(length(fromB) / far, 0.0, 1.0);
    // a smooth, softly wavering ring (noise around its rim, not blotches across the screen),
    // with only a whisper of per-cell scatter so the edge still breaks into dots
    vec2 rdir = length(fromB) > 1e-4 ? normalize(fromB) : vec2(1.0, 0.0);
    float wob = vnoise(rdir * 2.2 + 7.0) * 0.7 + vnoise(rdir * 5.0 + 3.0) * 0.3;
    float th = out_ * 0.88 + wob * 0.08 + vnoise(cell * 0.03) * 0.03 + h * 0.025;
    float m = clamp((uReveal - th) / 0.32, 0.0, 1.0);
    vec3 col;
    if (m >= 0.999) {
      col = finished(vUv, px);
    } else {
      // intro: the butterfly itself as glowing marks on a plain field (its halo is off until the
      // reveal, so only the wings become dots); the glow is smooth haze that arrives with them
      vec4 soft = textureLod(tScene, cuv, 1.2);
      vec4 haze = textureLod(tScene, vUv, 4.5);
      float l = uLight > 0.5 ? soft.a : max(soft.r, max(soft.g, soft.b));
      float r = 0.46 * smoothstep(0.02, 0.5, l);
      vec2 mk = mark(cell, local, d, r, l);
      float dotA = mk.x;
      float appear = smoothstep(h * 0.75, h * 0.75 + 0.25, uIntro);
      float tw = 0.8 + 0.2 * sin(uTime * (1.5 + h * 2.0) + h * 40.0);
      vec3 intro;
      if (uLight > 0.5) {
        float a = clamp((dotA + mk.y * 0.6) * smoothstep(0.0, 0.4, l) * tw * uDotGain, 0.0, 1.0) * appear;
        vec3 dc = mix(uTint, pow(max(soft.rgb / max(soft.a, 1e-3), 0.0), vec3(1.0 / 2.2)), 0.25);
        intro = mix(uStart, dc, a);
        intro = mix(intro, uTint, clamp(haze.a * uHaze, 0.0, 1.0) * appear * 0.6);
      } else {
        vec3 hue = soft.rgb / max(l, 1e-3);
        intro = uStart + (mix(uTint, hue, 0.45) * (0.25 + 1.25 * l) * (dotA + mk.y) * tw + soft.rgb * 0.18) * appear * uDotGain;
        intro += haze.rgb * uHaze * appear;
      }
      col = intro;
      // the picture as glowing dots: each cell's colour as a round mark with its own glow, over a
      // dim, soft version of the picture (so the gaps glow instead of going blank)
      float k = m;
      if (k > 0.0) {
        vec3 P = withButterfly(poster(cuv), cuv);
        vec3 F = withButterfly(poster(vUv), vUv);
        float lp = lum(P);
        float grow = smoothstep(0.3, 0.8, k); // the dots swell until they merge
        float rd = mix(uLight > 0.5 ? 0.22 + 0.22 * (1.0 - lp) : 0.14 + 0.3 * lp, 0.62, grow); // stays round, never a full square
        vec2 mp = mark(cell, local, d, rd, mix(uLight > 0.5 ? 1.0 - lp * 0.6 : lp, 1.0, grow));
        float hov = 0.0;
        vec3 base = uLight > 0.5 ? mix(uStart, F, 0.35 + 0.4 * grow + 0.25 * hov) : F * (mix(0.18, 0.6, hov) + 0.5 * grow);
        vec3 lit = uLight > 0.5 ? screen(P, vec3(0.25 + 0.15 * hov)) : P * (1.35 + 0.35 * hov) + 0.04;
        vec3 dots = mix(base, lit, clamp(mp.x + mp.y * 0.8, 0.0, 1.0));
        col = mix(col, dots, smoothstep(0.0, 0.3, k));
        col = mix(col, grain(F, px), smoothstep(0.7, 1.0, k));
      }
    }
    col = dust(col, px);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }`

// the dust motes (see dust() in the shader): the same drift, life and twinkle, per mote per frame
const fract = (x) => x - Math.floor(x)
const hashJS = (x, y) => {
  let px = fract(x * 123.34),
    py = fract(y * 456.21)
  const d = px * (px + 45.32) + py * (py + 45.32)
  px += d
  py += d
  return fract(px * py)
}
const MOTES = 42
const MOTE_SEEDS = Array.from({ length: MOTES }, (_, i) => [
  hashJS(i, 1.7),
  hashJS(i, 8.3),
  hashJS(i, 4.1),
  hashJS(i, 6.9),
])
function moteUpdate(out, t, R, dpr) {
  for (let i = 0; i < MOTES; i++) {
    const [h1, h2, h3, h4] = MOTE_SEEDS[i]
    const life = fract(h4 + t * (0.018 + 0.03 * h3))
    const ang = h1 * 6.2832 + t * (0.05 + 0.08 * h2) * (h3 > 0.5 ? 1 : -1)
    const rad = R * (0.25 + 0.85 * Math.sqrt(h2))
    const x = Math.cos(ang) * 1.25 * rad + Math.sin(t * 0.4 + h1 * 20) * R * 0.04
    const y = Math.sin(ang) * rad + (life - 0.5) * R * 0.7
    const tw = 0.55 + 0.45 * Math.sin(t * (1.2 + 2.5 * h1) + h2 * 40)
    out[i].set(x, y, (1.1 + 2.2 * h3 * h3) * dpr, tw * Math.sin(Math.PI * life) * (0.5 + 0.5 * h4))
  }
}

const v3 = (h) => {
  const n = parseInt(h.slice(1, 7), 16)
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}
const setV3 = (target, hex) => target.copy(v3(hex))

export default function BloomRender({ theme, reduced, skip, pointer, clock, tune }) {
  const { gl, scene, camera, size, viewport } = useThree()
  const light = theme === 'light'
  const st = useRef({ t: 0, hover: 0 })

  const rt = useMemo(() => {
    const t = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType })
    t.texture.generateMipmaps = true
    t.texture.minFilter = THREE.LinearMipmapLinearFilter
    return t
  }, [])
  // the homepage's afterimage trail + bloom, off-screen (both themes, so the glow looks the same)
  const fx = useMemo(
    () =>
      createAfterimage(gl, scene, camera, { toTexture: true, bloom: { strength: 0.5, radius: 0.55, threshold: 0.6 } }),
    [gl, scene, camera],
  )

  const posterRT = useMemo(() => new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false }), [])
  const post = useMemo(() => {
    const vec3s = (n) => Array.from({ length: n }, () => new THREE.Vector3())
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: rt.texture },
        tPoster: { value: posterRT.texture },
        tFx: { value: null },
        tOrchid: { value: null },
        uOReady: { value: 0 },
        uOTexel: { value: new THREE.Vector2(1 / ORCHID_SIZE[0], 1 / ORCHID_SIZE[1]) },
        uRes: { value: new THREE.Vector2() },
        uMouse: { value: new THREE.Vector2(-1e4, -1e4) },
        uDpr: { value: 1 },
        uTime: { value: 0 },
        uCell: { value: 7 },
        uIntro: { value: 0 },
        uReveal: { value: 0 },
        uHover: { value: 0 },
        uHoverR: { value: 120 },
        uLight: { value: 0 },
        uStart: { value: new THREE.Vector3() },
        uTint: { value: new THREE.Vector3() },
        uDotGain: { value: 1 },
        uNum: { value: 0.35 },
        uDotHalo: { value: 0.6 },
        tFlow: { value: null },
        uSmear: { value: 0.05 },
        uPar: { value: new THREE.Vector2() },
        uFrom: { value: new THREE.Vector2(0.5, 0.54) },
        uDust: { value: 0 },
        uDustR: { value: 0.2 },
        uMote: { value: Array.from({ length: MOTES }, () => new THREE.Vector4()) },
        uRipple: { value: 1 },
        uDither: { value: 1 },
        uDitherR: { value: 0.09 },
        uHaze: { value: 0.5 },
        uC: { value: vec3s(5) },
        uP: { value: Array.from({ length: 5 }, () => new THREE.Vector2()) },
        uSpread: { value: 0.4 },
        uWarp: { value: 0.2 },
        uVignette: { value: 0 },
        uORect: { value: new THREE.Vector4() },
        uOLod: { value: 3 },
        uOGlowLod: { value: 6 },
        uOOpacity: { value: 1 },
        uOInvert: { value: 0 },
        uOGmap: { value: 0 },
        uOSparkle: { value: 0 },
        uORipple: { value: 0 },
        uORipSpeed: { value: 1 },
        uOPrism: { value: 0 },
        uOTint: { value: 0.5 },
        uOGlow: { value: 0.3 },
        uOContrast: { value: 1 },
        uOBreathe: { value: 1 },
        uORim: { value: 0 },
        uBright: { value: 1 },
        uContrast: { value: 1 },
        uSat: { value: 1 },
        uBlack: { value: 0 },
        uWhite: { value: 1 },
        uGmap: { value: 0 },
        uG: { value: vec3s(4) },
        uNoise: { value: 0.3 },
        uSpecks: { value: 0 },
        uGain: { value: 1 },
        uFlyWhite: { value: 0.5 },
        uFlySat: { value: 1.4 },
        uFlySoft: { value: 0.3 },
        uGlow: { value: 1 },
        uIri: { value: 0 },
        uFlyTint: { value: v3('#f2a4b2') },
        uFlyWarm: { value: 0 },
        uGlowIn: { value: new THREE.Vector3(1, 1, 1) },
      },
    })
    // same uniforms object: one set of values drives both passes
    const posterMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: posterFrag,
      depthTest: false,
      depthWrite: false,
      uniforms: mat.uniforms,
    })
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)
    quad.frustumCulled = false
    const s = new THREE.Scene()
    s.add(quad)
    return { scene: s, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mat, posterMat, quad }
  }, [rt, posterRT])

  // the hover's flow field: two small float buffers, ping-ponged
  const flow = useMemo(() => {
    const mk = () =>
      new THREE.WebGLRenderTarget(64, 64, {
        type: THREE.HalfFloatType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: false,
      })
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: flowFrag,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tPrev: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uPos: { value: new THREE.Vector2(-9, -9) },
        uVel: { value: new THREE.Vector2() },
        uAspect: { value: new THREE.Vector2(1, 1) },
        uRadius: { value: 0.08 },
        uDecay: { value: 0.97 },
        uDt: { value: 0.016 },
        uOn: { value: 0 },
        uTap: { value: 0 },
      },
    })
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)
    quad.frustumCulled = false
    const sc = new THREE.Scene()
    sc.add(quad)
    return { a: mk(), b: mk(), mat, quad, scene: sc, last: null, vel: new THREE.Vector2() }
  }, [])
  useEffect(
    () => () => {
      flow.a.dispose()
      flow.b.dispose()
      flow.mat.dispose()
      flow.quad.geometry.dispose()
    },
    [flow],
  )

  // the orchid: raw sRGB (no colour management, like every colour here), mipmapped for the blur
  useEffect(() => {
    let tex
    new THREE.TextureLoader().load(ORCHID, (t) => {
      t.generateMipmaps = true
      t.minFilter = THREE.LinearMipmapLinearFilter
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
      tex = t
      post.mat.uniforms.tOrchid.value = t
      post.mat.uniforms.uOReady.value = 1
    })
    return () => tex?.dispose()
  }, [post])

  useEffect(() => {
    const w = Math.round(size.width * viewport.dpr)
    const h = Math.round(size.height * viewport.dpr)
    rt.setSize(w, h)
    posterRT.setSize(
      Math.max(2, Math.round(size.width * POSTER_SCALE)),
      Math.max(2, Math.round(size.height * POSTER_SCALE)),
    )
    fx.setSize(size.width, size.height, viewport.dpr)
    const u = post.mat.uniforms
    u.uRes.value.set(w, h)
    u.uDpr.value = viewport.dpr
    u.uHoverR.value = Math.min(size.width, size.height) * 0.16 * viewport.dpr
    const fw = Math.max(16, Math.round(size.width / 8))
    const fh = Math.max(16, Math.round(size.height / 8))
    flow.a.setSize(fw, fh)
    flow.b.setSize(fw, fh)
    flow.mat.uniforms.uTexel.value.set(1 / fw, 1 / fh)
    flow.mat.uniforms.uAspect.value.set(size.width / size.height, 1)
  }, [rt, posterRT, fx, post, flow, size, viewport.dpr])

  useEffect(() => {
    post.mat.uniforms.uLight.value = light ? 1 : 0
  }, [post, light])

  useEffect(() => () => fx.dispose(), [fx])
  useEffect(
    () => () => {
      rt.dispose()
      posterRT.dispose()
      post.mat.dispose()
      post.posterMat.dispose()
      post.quad.geometry.dispose()
    },
    [rt, posterRT, post],
  )

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const s = st.current
    const k = tune.current
    const u = post.mat.uniforms
    u.uLight.value = light ? 1 : 0 // every frame, so a theme switch never draws one frame in the old mode
    if (!clock.ready) {
      // nothing loaded yet: just the plain field
      gl.setRenderTarget(null)
      gl.setClearColor(k.startBg, 1)
      gl.clear()
      return
    }
    s.t += dt
    const t = reduced || skip ? 99 : s.t // skip: the intro already played this visit
    u.uTime.value = s.t
    u.uIntro.value = Math.min(1, t / T_DOTS)
    u.uReveal.value = Math.min(SWEEP, Math.max(0, (t - T_DOTS - T_HOLD) / T_REVEAL) * SWEEP)
    // the reveal grows out of the butterfly, following it as it flies aside (uv, y up)
    if (clock.at) u.uFrom.value.set(clock.at[0], 1 - clock.at[1])
    // dust: fades in as the butterfly settles, reaching about its wingspan out
    u.uDust.value = (k.flyDust ?? 0.15) * (clock.settle ?? 1)
    u.uDustR.value = (0.5 * (clock.span ?? 0.45) * Math.min(size.width, size.height * 1.3)) / size.height
    if (u.uDust.value > 0.001)
      moteUpdate(u.uMote.value, s.t, Math.max(1, u.uDustR.value * size.height * viewport.dpr), viewport.dpr)
    const p = pointer.current
    u.uMouse.value.set(p.x * viewport.dpr, (size.height - p.y) * viewport.dpr)
    const want = p.inside && u.uReveal.value >= SWEEP ? 1 : 0
    s.hover = lerp(s.hover, want, 1 - Math.exp(-dt * (want ? 6 : 2.5)))
    u.uHover.value = s.hover

    // look
    const dpr = viewport.dpr
    u.uCell.value = (k.dotCell ?? 5) * dpr
    setV3(u.uStart.value, k.startBg)
    setV3(u.uTint.value, k.tint)
    u.uDotGain.value = k.dotGain
    u.uHaze.value = k.dotGlow
    u.uNum.value = k.numbers ?? 0.35
    u.uDotHalo.value = k.dotHalo ?? 0.6
    ;[k.c1, k.c2, k.c3, k.c4, k.c5].forEach((c, i) => setV3(u.uC.value[i], c))
    k.points.forEach((pt, i) => u.uP.value[i].set(pt[0], pt[1]))
    u.uSpread.value = k.spread
    u.uWarp.value = k.warp
    u.uVignette.value = k.vignette
    // the orchid's box (the old CSS layout: huge, off the left edge), in device px from the bottom
    const W = size.width
    const H = size.height
    // by the screen's shape, not its width: landscape keeps the tuned layout (a big cluster off the
    // left edge); portrait (phones, upright tablets) hangs a smaller cluster from the top, so the
    // butterfly sits over it and the name has the lower half. In between, the two blend.
    const land = Math.min(1, Math.max(0, (W / H - 0.85) / 0.3))
    const owBase = lerp(Math.min(1.3 * W, 0.68 * H), Math.min(0.78 * W, 1.2 * H), land)
    const ow = owBase * k.orchidScale
    const oh = (ow * ORCHID_SIZE[1]) / ORCHID_SIZE[0]
    const ox = lerp(-0.25 * W, -0.08 * W, land) + k.orchidX * W - (ow - ow / k.orchidScale) * 0.4
    const oy = lerp(0.07 * H, 0.02 * H, land) + k.orchidY * H - (oh - oh / k.orchidScale) * 0.5
    u.uORect.value.set(ox * dpr, (H - oy - oh) * dpr, ow * dpr, oh * dpr)
    const texPerPx = ORCHID_SIZE[0] / (ow * dpr)
    u.uOLod.value = Math.log2(Math.max(1, k.orchidBlur * dpr * texPerPx))
    u.uOGlowLod.value = Math.log2(Math.max(1, (k.orchidBlur + 40) * dpr * texPerPx))
    u.uOOpacity.value = k.orchidOpacity
    u.uOInvert.value = k.orchidInvert ?? 0
    u.uOGmap.value = k.orchidGmap ?? 0
    u.uOSparkle.value = k.orchidSparkle ?? 0
    u.uORipple.value = reduced ? 0 : (k.flowerRipple ?? 1.6)
    u.uORipSpeed.value = k.flowerRippleSpeed ?? 1
    u.uOPrism.value = k.orchidPrism // css px: only the 1× poster pass reads it
    u.uOTint.value = k.orchidTint
    u.uOGlow.value = k.orchidGlow
    u.uOContrast.value = k.orchidContrast
    u.uORim.value = k.orchidClarity
    u.uOBreathe.value = reduced ? 1 : 1 + 0.0125 * (1 - Math.cos((s.t / 16) * Math.PI * 2))
    u.uBright.value = k.brightness
    u.uContrast.value = k.contrast
    u.uSat.value = k.saturation
    u.uBlack.value = k.black
    u.uWhite.value = k.white
    u.uGmap.value = k.gradMap
    ;[k.g1, k.g2, k.g3, k.g4].forEach((c, i) => setV3(u.uG.value[i], c))
    u.uNoise.value = k.noise
    u.uSpecks.value = k.dust ?? 0
    u.uGain.value = k.gain
    u.uIri.value = k.filmIri ?? 0.25
    setV3(u.uFlyTint.value, k.flyHue ?? '#f2a4b2')
    u.uFlyWarm.value = k.flyWarm ?? 0
    if (light) {
      u.uFlyWhite.value = k.flyWhite
      u.uFlySat.value = k.iridescence
      u.uFlySoft.value = k.softness
      u.uGlow.value = k.flyGlow ?? 1
      setV3(u.uGlowIn.value, k.glowInner)
    }

    // the butterfly, plain (dots + the light composite read it, mipmapped)
    gl.setRenderTarget(rt)
    gl.setClearColor('#000000', 0)
    gl.clear()
    gl.render(scene, camera)
    const b = fx.bloomPass
    b.strength = lerp(k.bloomIntro, k.bloom, clock.settle ?? 1)
    b.radius = k.bloomRadius
    b.threshold = k.bloomThreshold
    gl.setClearColor('#000000', 1)
    fx.trail.step(dt, { on: !reduced, life: k.trailLife, blur: k.trailBlur }, reduced ? 0 : 0.8)
    fx.render(dt)
    u.tFx.value = fx.texture
    // the poster at 1× (uRes is the full-res size: the shader only uses it for aspect and px maths, so
    // swap in the buffer's own size while it draws)
    const full = u.uRes.value.clone()
    u.uRes.value.set(posterRT.width, posterRT.height)
    u.uORect.value.multiplyScalar(POSTER_SCALE / dpr)
    const prism = u.uOPrism.value
    u.uOPrism.value = prism * POSTER_SCALE
    post.quad.material = post.posterMat
    gl.setRenderTarget(posterRT)
    gl.render(post.scene, post.cam)
    u.uRes.value.copy(full)
    u.uORect.value.multiplyScalar(dpr / POSTER_SCALE)
    u.uOPrism.value = prism
    post.quad.material = post.mat

    // the hover's flow: the cursor's velocity (uv / s, smoothed), pushed in while it moves over the
    // finished page; everything drifts and fades back to still
    const fu = flow.mat.uniforms
    const here = p.inside ? { x: p.x / W, y: 1 - p.y / H } : null
    const raw =
      here && flow.last
        ? new THREE.Vector2((here.x - flow.last.x) / dt, (here.y - flow.last.y) / dt)
        : new THREE.Vector2()
    if (raw.length() > 4) raw.setLength(4)
    flow.vel.lerp(raw, 1 - Math.exp(-dt * 20))
    flow.last = here
    const live = !reduced && here && u.uReveal.value >= SWEEP
    fu.uOn.value = live ? 1 : 0
    // fingers tap instead: the push lasts a fifth of a second, then settles like a stroke does
    const since = p.tap ? s.t - (p.tap.at ??= s.t) : 9
    fu.uTap.value = !reduced && since < 0.2 && u.uReveal.value >= SWEEP ? 14 * dt * (1 - since / 0.2) : 0
    if (here) fu.uPos.value.set(here.x, here.y)
    else if (since < 0.2) fu.uPos.value.set(p.x / W, 1 - p.y / H)
    fu.uVel.value.copy(flow.vel).multiplyScalar(0.35)
    fu.uRadius.value = (0.018 + Math.min(0.025, flow.vel.length() * 0.01)) * (k.brushSize ?? 1.8) // faster strokes paint a little wider
    fu.uDecay.value = Math.exp(-dt / Math.max(0.1, k.hoverLife ?? 0.9))
    fu.uDt.value = dt
    fu.tPrev.value = flow.a.texture
    gl.setRenderTarget(flow.b)
    gl.render(flow.scene, post.cam)
    ;[flow.a, flow.b] = [flow.b, flow.a]
    u.tFlow.value = flow.a.texture
    u.uSmear.value = k.smearAmt ?? 0.07
    u.uRipple.value = k.hoverRipple ?? 1
    u.uDither.value = k.hoverDither ?? 1
    u.uDitherR.value = k.ditherSize ?? 0.09
    // parallax: the backdrop drifts against the (smoothed) cursor, faded in once the page has resolved
    s.par = lerp(s.par ?? 0, u.uReveal.value >= SWEEP && !reduced ? 1 : 0, 1 - Math.exp(-dt * 1.5))
    const pa = (k.parallax ?? 1) * 0.012 * s.par
    u.uPar.value.set(-(p.nx ?? 0) * pa, (p.ny ?? 0) * pa)

    gl.setRenderTarget(null)
    gl.render(post.scene, post.cam)
  }, 1)

  return null
}
