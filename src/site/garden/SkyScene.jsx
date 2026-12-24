import { PHONE } from '../hooks/connection'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { addAfterEffect, Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import Butterflies from './Butterflies'
import Fireflies from './Fireflies'
import { CAM_Z, FOV, HALF, deepOf } from './windows'

/**
 * A garden in the sky. The sky is a wall: each project is a rectangle cut into it, with the picture at
 * the back and walls around it that you see more of as you move past. Clouds drift in front, dry grass
 * and orchids run along the bottom, and small butterflies
 * rest on the flowers. The pointer is the wind: it leans the grass, ripples the flowers, carries the
 * fireflies and nudges the clouds along. Used by the Garden and the homepage preview.
 *
 * `view` (a ref the page owns) steers it every frame:
 *   x, y    where the camera is looking from
 *   mx, my  the pointer, -1..1 from the middle (a little extra parallax)
 *   show    0..1, how far the clouds have rolled in (the preview ties it to scrolling)
 * `spots` (a ref) is filled in every frame with where each opening is on screen, so the page can keep
 * real links and text on top.
 */

const LOOK = {
  light: {
    top: '#cdb6e0',
    mid: '#e9c1d9',
    low: '#ebb4ca',
    cloud: '#fff7fa',
    shade: '#e6c9de',
    mist: '#f3cbdb',
    grass: '#ffdcea',
    haze: '#f3d4d0',
    fill: 1,
  },
  dark: {
    top: '#0e0910',
    mid: '#221623',
    low: '#4d3145',
    cloud: '#6d5669',
    shade: '#33232f',
    mist: '#7c6279',
    grass: '#c795bd',
    haze: '#3a2638',
    fill: 0.92,
  },
}

// the same liquid the hero's orchids have: a slow ripple all the time (`liquid`), and a push along the
// cursor's stroke with rings around it (`push`). Only the flowers get the push.
const LIQUID = /* glsl */ `
  uniform float uTime, uAspect, uStir;
  uniform vec2 uRes, uMouse, uVel;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  vec2 liquid(vec2 s) {
    vec2 a = s * vec2(uAspect, 1.0);
    vec2 d = (vec2(vnoise(a * 3.0 + vec2(uTime * 0.22, 0.0)), vnoise(a * 3.0 + vec2(5.2, uTime * 0.18))) - 0.5) * 0.012;
    d += 0.0016 * vec2(sin(a.y * 17.0 + uTime * 1.1), sin(a.x * 15.0 - uTime * 0.9));
    return d;
  }
  vec2 push(vec2 s) {
    vec2 m = (s - uMouse) * vec2(uAspect, 1.0);
    float r = length(m);
    vec2 d = -uVel * exp(-r * r * 22.0);
    d += (r > 1e-4 ? m / r : vec2(0.0)) * sin(r * 60.0 - uTime * 7.0) * exp(-r * 6.0) * uStir * 0.007;
    return d;
  }`

// the sky's colour at a point on screen
const SKY = /* glsl */ `
  uniform vec3 uTop, uMid, uLow;
  uniform vec2 uCam;
  vec3 skyColor(vec2 uv, vec2 w) {
    float h = uv.y + uCam.y * 0.04 + (vnoise(w * 1.4 + uTime * 0.02) - 0.5) * 0.28;
    return h < 0.45 ? mix(uLow, uMid, smoothstep(0.0, 0.45, h)) : mix(uMid, uTop, smoothstep(0.45, 1.05, h));
  }`

const skyVert = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`
const skyFrag = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform vec3 uCloud, uShade;
  ${LIQUID}
  ${SKY}
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
  void main() {
    vec2 uv = vUv + liquid(vUv) * 1.6;
    vec2 w = vec2(uv.x * uAspect, uv.y) + uCam * vec2(0.022, 0.03);
    vec3 c = skyColor(uv, w);
    // thin high cloud, far behind everything
    float n = fbm(w * vec2(1.5, 3.2) + vec2(uTime * 0.012, 0.0) + fbm(w * 2.0) * 0.9);
    c = mix(c, mix(uShade, uCloud, 0.75), smoothstep(0.46, 0.82, n) * 0.55);
    gl_FragColor = vec4(c, 1.0);
  }`

// a flat picture in the scene (a cloud, a strip of grass), pulled by the same liquid
const flatVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const cloudFrag = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D map;
  uniform vec3 uCloud, uShade;
  uniform float uAlpha, uSoft, uSeed, uThin;
  ${LIQUID}
  void main() {
    vec2 s = gl_FragCoord.xy / uRes;
    vec2 q = vUv + liquid(s) * 1.4;
    q += (vec2(vnoise(vUv * 4.0 + uTime * 0.07 + uSeed), vnoise(vUv * 4.0 - uTime * 0.06 + uSeed + 9.0)) - 0.5) * 0.045;
    vec4 t = texture2D(map, q, uSoft);
    // a very blurred copy says how deep inside the cloud this is: thin at the rim, full in the middle,
    // so it fades into the sky all the way round and never ends at an edge
    float deep = texture2D(map, q, 5.0).a * 0.6 + texture2D(map, q, 6.2).a * 0.4;
    float body = smoothstep(0.08, 0.95, deep);
    float puffs = vnoise(vUv * vec2(9.0, 6.0) + uSeed + uTime * 0.03) * 0.6 + vnoise(vUv * vec2(21.0, 13.0) + uSeed) * 0.4;
    float fade = mix(body, 0.55, uThin) * (0.68 + 0.5 * puffs);
    fade *= mix(smoothstep(0.02, 0.62, vUv.y), 1.0, uThin); // full ones dissolve underneath
    float e = smoothstep(0.0, 0.06, q.x) * smoothstep(1.0, 0.94, q.x) * smoothstep(0.0, 0.1, q.y) * smoothstep(1.0, 0.94, q.y);
    float l = dot(t.rgb, vec3(0.333)) ;
    // low contrast on purpose: the shaded side is barely darker, and thin parts melt into the sky
    gl_FragColor = vec4(mix(uShade, uCloud, smoothstep(0.3, 0.86, l) * (0.45 + 0.55 * smoothstep(0.15, 0.7, vUv.y + (puffs - 0.5) * 0.3))), t.a * min(fade * mix(1.75, 1.35, uThin), 1.0) * e * uAlpha);
  }`
// the grass and its flowers, treated like the homepage's orchids (BloomRender.jsx): softened, turned into
// light by contrast, red and blue pulled apart at the edges, tinted by the sky behind, with a wide halo,
// then screened on. So they glow pinkish white and you can see the sky through them.
const grassFrag = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D map;
  uniform vec3 uTint;
  uniform float uHazeAmt, uSoft, uTiles, uShift, uFlip, uWind, uDark;
  ${LIQUID}
  // premultiplied, so what's soft fades to nothing
  vec3 tap(vec2 q, float lod) {
    vec2 r = exp2(lod) * 0.7 / vec2(3072.0, 768.0);
    lod -= ${PHONE ? '1.0' : '0.0'}; // the half-size copy is already one step softer
    return 0.25 * (textureLod(map, q + vec2(r.x, r.y * 0.4), lod).rgb + textureLod(map, q - vec2(r.x, r.y * 0.4), lod).rgb
      + textureLod(map, q + vec2(-r.x * 0.4, r.y), lod).rgb + textureLod(map, q + vec2(r.x * 0.4, -r.y), lod).rgb);
  }
  float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  void main() {
    vec2 s = gl_FragCoord.xy / uRes;
    float bend = vUv.y * vUv.y;
    float x = vUv.x * uTiles;
    // a breeze that moves along the field, so the tips lean one after another
    float gust = sin(x * 5.0 - uTime * 0.9 + uShift) * 0.6 + sin(x * 11.0 - uTime * 1.7) * 0.25 + sin(uTime * 0.37) * 0.5;
    vec2 q = vec2(x * uFlip + uShift + gust * bend * 0.012 * uWind, vUv.y) + liquid(s) * vec2(0.35, 0.8) * (0.2 + vUv.y);
    // the pointer's wind: everything near it leans the way it's going, tips the most, roots not at all
    vec2 m = (s - uMouse) * vec2(uAspect, 1.0);
    q.x -= uVel.x * uFlip * exp(-dot(m, m) * 9.0) * bend * 0.8;
    // and the flowers, which stand above the grass, ripple like the ones on the homepage
    q += push(s) * vec2(uFlip * 0.45, 0.9) * smoothstep(0.32, 0.46, vUv.y);
    q.y = clamp(q.y, 0.004, 0.99);
    float lod = 1.2 + uSoft;
    vec2 pd = vec2(0.0011, -0.0022);
    vec3 g = vec3(lum(tap(q + pd, lod)), lum(tap(q, lod)), lum(tap(q - pd, lod)));
    float wide = lum(tap(q, 5.0));
    float petal = smoothstep(0.62, 0.8, g.g) * smoothstep(0.3, 0.5, vUv.y); // the flowers stand above the grass
    g = max(g + (g - wide) * 0.3, 0.0);
    g = pow(g, vec3(mix(1.9, 2.6, uDark))) * mix(0.85, 0.72, uDark);
    // pale where it's brightest, the sky's own pink where it isn't
    vec3 tint = mix(uTint, vec3(1.0), smoothstep(0.35, 0.95, g.g) * 0.7);
    vec3 c = g * tint * (1.0 + 0.35 * petal) + wide * uTint * mix(0.12, 0.3, uDark);
    gl_FragColor = vec4(clamp(c, 0.0, 1.0) * (1.0 - uHazeAmt), 1.0);
  }`

// a bank of ground fog: thick at the bottom, torn along the top, always drifting
const mistFrag = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform vec3 uMist;
  uniform float uAlpha, uSeed, uWide;
  ${LIQUID}
  void main() {
    vec2 s = gl_FragCoord.xy / uRes;
    vec2 q = vec2(vUv.x * uWide, vUv.y) + liquid(s) * 1.6;
    float n = vnoise(vec2(q.x * 0.55 - uTime * 0.045 + uSeed, q.y * 1.6 + uTime * 0.012)) * 0.6
      + vnoise(vec2(q.x * 1.3 + uTime * 0.03 + uSeed, q.y * 3.4)) * 0.28
      + vnoise(vec2(q.x * 3.1 - uTime * 0.05, q.y * 6.0 + uSeed)) * 0.12;
    float top = smoothstep(0.95, 0.25, vUv.y + (n - 0.5) * 0.7);
    gl_FragColor = vec4(uMist, top * smoothstep(0.0, 0.18, vUv.y) * (0.45 + 0.75 * n) * uAlpha);
  }`

// The light comes from the picture at the back: brightest there, fading along the walls to the opening's
// edge, and carrying on out into the haze at the same strength, so there's never a bright line around it.
// GLOW turns all of it up or down: 1 is the soft glow, 0 is none (the walls keep their own shading).
const GLOW = 0
// true: the walls inside an opening are dark, with just enough light to tell them apart. false: they're made of the sky, with soft shading.
const DARK_INSIDE = true
const LIGHT = /* glsl */ `
  float edgeLight() { return mix(0.5, 0.26, uDark); } // how much is left by the time it reaches the edge
  vec3 lightColor() { return mix(mix(uFill, vec3(1.0, 0.985, 0.97), 0.84), mix(uFill, vec3(1.0, 0.86, 0.92), 0.45), uDark); }`

// the light an opening gives off, spilling into the haze around it
const glowFrag = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform vec3 uFill;
  uniform vec2 uHalf;
  uniform float uPad, uLit, uDark, uFade, uSeed;
  ${LIQUID}
  ${LIGHT}
  void main() {
    vec2 s = gl_FragCoord.xy / uRes;
    vec2 p = (vUv - 0.5) * 2.0 * (uHalf + uPad);
    float d = length(max(abs(p) - uHalf + 0.05, 0.0)) / uPad;
    float breath = 0.93 + 0.07 * sin(uTime * 0.6 + uSeed);
    float haze = 0.82 + 0.36 * vnoise(p * 0.9 + vec2(uTime * 0.05, uSeed));
    float g = ${GLOW.toFixed(2)} * edgeLight() * exp(-d * 2.6) * smoothstep(1.0, 0.3, d) * breath * mix(1.0, haze, smoothstep(0.0, 0.3, d));
    gl_FragColor = vec4(lightColor(), g * uFade);
  }`

// an opening in the sky, drawn on one flat rectangle: for each pixel, follow the line of sight through
// it to whatever it hits first, a side wall or the picture at the back. The walls run straight away
// from you, so they all point at one vanishing point, wherever you're looking from.
const holeVert = /* glsl */ `
  varying vec2 vPos;
  varying vec3 vRay;
  void main() {
    vPos = position.xy;
    vec4 at = modelMatrix * vec4(position, 1.0);
    vRay = at.xyz - cameraPosition;
    gl_Position = projectionMatrix * viewMatrix * at;
  }`
const holeFrag = /* glsl */ `
  precision highp float;
  varying vec2 vPos;
  varying vec3 vRay;
  uniform sampler2D map, map2;
  uniform float uMix; // one picture turning into the next
  uniform vec3 uFill, uCloud, uShade, uHaze;
  uniform vec2 uHalf;
  uniform float uHas, uDeep, uFar, uLit, uDark;
  ${LIQUID}
  ${SKY}
  ${LIGHT}
  void main() {
    if (any(greaterThan(abs(vPos), uHalf + 0.002))) discard; // it can be smaller than what it's drawn on
    vec2 s = gl_FragCoord.xy / uRes;
    vec3 d = vRay / -vRay.z; // one step per unit of depth
    vec2 dir = vec2(d.x < 0.0 ? -1.0 : 1.0, d.y < 0.0 ? -1.0 : 1.0);
    vec2 reach = (dir * uHalf - vPos) / (dir * max(abs(d.xy), 1e-4)); // depth where each wall is hit
    reach = min(reach, vec2(40.0)); // looking straight along a wall, it's never hit
    float side = min(reach.x, reach.y);
    float z = min(side, uDeep);

    // the picture at the back, under a soft shadow from the opening's edge
    vec2 q = (vPos + d.xy * uDeep) / (uHalf * 2.0) + 0.5;
    vec3 back = uFill;
    vec2 at = clamp(q + liquid(s) * 0.35, 0.002, 0.998);
    if (uHas > 0.5) back = texture2D(map, at).rgb;
    if (uMix > 0.0) back = mix(back, texture2D(map2, at).rgb, uMix);
    back *= uLit;
    float under = (1.0 - q.y) * uHalf.y * 2.0;
    float left = q.x * uHalf.x * 2.0;
    back *= 1.0 - 0.05 * exp(-under * 2.2) - 0.03 * exp(-left * 2.6);
    if (uHas < 0.5) back = mix(back, vec3(1.0, 0.95, 0.96), 0.1 + 0.3 * smoothstep(0.9, 0.0, q.y)); // lit from below

    // the walls are the sky itself, turned: light comes from the upper left
    vec3 wall = skyColor(s, vec2(s.x * uAspect, s.y) + uCam * vec2(0.022, 0.03));
    float pane = smoothstep(-1.0, 1.0, (reach.x - reach.y) / max(fwidth(reach.x - reach.y), 1e-5));
    vec3 across = dir.x > 0.0 ? mix(wall, uCloud, 0.38) : mix(wall, uShade, 0.62) * mix(0.97, 0.93, uDark);
    vec3 upright = dir.y > 0.0 ? mix(wall, uShade, 0.8) * mix(0.93, 0.84, uDark) : mix(wall, uCloud, 0.62);
    wall = mix(across, upright, pane);
    float k = clamp(z / uDeep, 0.0, 1.0); // smoothing can overshoot at the rim, which drew a dark line there
    wall *= 1.0 - 0.13 * k;
    wall = mix(wall, wall * 0.5 + (uFill * 0.6 + 0.4) * uLit * 0.56, 0.75 * k); // colour bouncing off the back

    wall = mix(wall, lightColor() * mix(1.0, 0.92, uDark), ${GLOW.toFixed(2)} * mix(edgeLight(), mix(0.62, 0.8, uDark), pow(k, 1.4)));

    // dark walls, with the least bit of skylight scattered in: the floor catches the most, the ceiling
    // almost none, and it thins out toward the back. The corners stay darkest, so each wall reads.
    if (${DARK_INSIDE}) {
      vec3 dark = mix(vec3(0.15, 0.08, 0.137), vec3(0.05, 0.031, 0.055), uDark);
      vec3 scatter = mix(vec3(0.62, 0.42, 0.58), vec3(0.68, 0.46, 0.64), uDark);
      float catches = mix(dir.x > 0.0 ? 0.3 : 0.2, dir.y > 0.0 ? 0.04 : 0.42, pane);
      float corner = 1.0 - 0.45 * exp(-abs(reach.x - reach.y) * 3.5);
      wall = dark + scatter * catches * mix(1.0, 0.6, k) * corner;
    }

    float isBack = smoothstep(-1.0, 1.0, (side - uDeep) / max(fwidth(side), 1e-5));
    vec3 c = mix(wall, back, isBack);
    gl_FragColor = vec4(mix(c, uHaze, uFar), 1.0);
  }`

/** Uniforms every material shares, updated once a frame. */
function useShared() {
  return useMemo(
    () => ({
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uStir: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uVel: { value: new THREE.Vector2() },
      uTop: { value: new THREE.Color() },
      uMid: { value: new THREE.Color() },
      uLow: { value: new THREE.Color() },
      uCloud: { value: new THREE.Color() },
      uShade: { value: new THREE.Color() },
      uTint: { value: new THREE.Color() },
      uHaze: { value: new THREE.Color() },
      uMist: { value: new THREE.Color() },
      uDark: { value: 0 },
      uCam: { value: new THREE.Vector2() },
      uLit: { value: 1 },
    }),
    [],
  )
}
// colours are used exactly as written (no colour management), like the hero
const raw = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace)

function Flat({ frag, shared, uniforms, size, order, light, ...rest }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: flatVert,
        fragmentShader: frag,
        uniforms: { ...shared, ...uniforms },
        transparent: true,
        depthWrite: false,
        // screened on, like light: 1 - (1 - below) * (1 - this)
        ...(light && {
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcColorFactor,
        }),
      }),
    // the uniforms are set once; anything that changes is in `shared`
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [frag, shared, light],
  )
  useEffect(() => () => mat.dispose(), [mat])
  return (
    <mesh material={mat} renderOrder={order} {...rest}>
      <planeGeometry args={size} />
    </mesh>
  )
}

/** A rectangle cut into the sky. */
/** A silent looping video as a texture. `run(on)` every frame plays or pauses it; `ready` once it has a frame to show. */
function makeFilm(src) {
  const video = document.createElement('video')
  // attributes too, not only properties: iPhones look for them before letting a video play by itself
  for (const k of ['muted', 'playsinline', 'loop']) video.setAttribute(k, '')
  Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto', src })
  // in the page, but not visible: Safari can stop drawing a video that isn't
  video.className = 'sky-film'
  video.setAttribute('aria-hidden', 'true')
  document.body.append(video)
  const map = new THREE.VideoTexture(video)
  map.colorSpace = THREE.NoColorSpace
  let seen = 0
  let asked = 0
  const film = {
    map,
    ready: false,
    run(on) {
      seen = performance.now()
      if (!on) return video.paused || video.pause()
      // if the phone says no (low power mode), ask again now and then: it's allowed after a tap
      if (video.paused && seen - asked > 400) {
        asked = seen
        video.play().catch(() => {})
      }
    },
    rest: () => !video.paused && performance.now() - seen > 800 && video.pause(),
    stop() {
      video.pause()
      video.removeAttribute('src')
      video.load()
      video.remove()
      map.dispose()
    },
  }
  // not before its first frame has been drawn, which would be a black window
  const show = () => (film.ready = true)
  if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(show)
  else video.addEventListener('timeupdate', show, { once: true })
  return film
}

function Opening({ win, tex, shared, reduced }) {
  const { w, h, fill, at, clip, turning, frames } = win
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: holeVert,
        fragmentShader: holeFrag,
        uniforms: {
          ...shared,
          map: { value: tex },
          map2: { value: tex },
          uMix: { value: 0 },
          uHas: { value: tex ? 1 : 0 },
          uFill: { value: raw(fill) },
          uHalf: { value: new THREE.Vector2(w / 2, h / 2) },
          uDeep: { value: deepOf(at[2]) },
          uFar: { value: THREE.MathUtils.clamp((-at[2] - 2) * 0.022, 0, 0.32) }, // distance softens it a little
        },
        transparent: true,
        depthWrite: false,
        // marks where the work is, so the grain leaves it alone
        stencilWrite: true,
        stencilRef: 1,
        stencilZPass: THREE.ReplaceStencilOp,
      }),
    [shared, tex, w, h, fill, at],
  )
  useEffect(() => () => mat.dispose(), [mat])

  // motion pieces move in their opening too: they load when you get near, and rest when you're not. The
  // phone preview's one opening has a film for each project that moves (`frames`).
  const films = useRef(new Map())
  useEffect(() => {
    const all = films.current
    return () => {
      all.forEach((f) => f.stop())
      all.clear()
    }
  }, [])
  useFrame(({ camera, viewport }) => {
    const reel = frames ?? [win]
    if (!reduced && reel.some((f) => f.clip)) {
      const near = Math.abs(camera.position.x - at[0]) < (viewport.width * (CAM_Z - at[2])) / CAM_Z / 2 + w
      const here = turning ? frames.indexOf(turning.to) : 0
      reel.forEach((f, i) => {
        if (!f.clip) return
        // showing, or fading out as the next one comes in
        const on = near && (i === here || (turning && turning.k < 1 && f === turning.from))
        // the one after this gets ready ahead of time, so it's moving by the time you see it
        const soon = near && turning && i === (here + 1) % reel.length
        if ((on || soon) && !films.current.has(f)) films.current.set(f, makeFilm(f.clip))
        films.current.get(f)?.run(on)
      })
    }
    const picture = (f) => {
      const film = films.current.get(f)
      return film?.ready ? film.map : f.tex
    }
    if (turning) {
      const { from, to, k } = turning
      mat.uniforms.map.value = picture(from)
      mat.uniforms.map2.value = picture(to)
      mat.uniforms.uMix.value = k
      mat.uniforms.uHalf.value.set(turning.w / 2, turning.h / 2)
    } else if (clip) mat.uniforms.map.value = picture(win)
  })
  // nothing is being drawn (scrolled away, another tab): the films stop as well
  const moves = !!clip || !!frames?.some((f) => f.clip)
  useEffect(() => {
    if (!moves) return
    const id = setInterval(() => films.current.forEach((f) => f.rest()), 800)
    return () => clearInterval(id)
  }, [moves])

  const pad = Math.max(w, h) * 0.62
  // distant ones sit in front of the big clouds at the back, so they're never lost behind them
  const order = Math.max(at[2], -4.4) - (at[2] < -10 ? 0.4 : 0)
  return (
    <>
      {GLOW > 0 && (
        <Flat
          key={`${w}x${h}`}
          frag={glowFrag}
          shared={shared}
          uniforms={{
            uFill: { value: raw(fill) },
            uHalf: { value: new THREE.Vector2(w / 2, h / 2) },
            uPad: { value: pad },
            uFade: { value: at[2] < -10 ? 0.75 : 1 },
            uSeed: { value: at[0] },
          }}
          size={[w + pad * 2, h + pad * 2]}
          order={order - 0.05}
        />
      )}
      <mesh material={mat} renderOrder={order}>
        <planeGeometry args={[w, h]} />
      </mesh>
    </>
  )
}

const PICS = PHONE ? '/garden/phone/' : '/garden/' // phones get half-size copies
// full: two round ones. Thin: a long streamer, slim bands, a low flat bank. Barely there:
// a loose scatter of puffs, high cirrus streaks, and a torn veil
const CLOUD_PICS = ['puff', 'full', 'loose', 'cirrus', 'veil', 'long', 'bands', 'low'].map(
  (n) => `${PICS}cloud-${n}.webp`,
)
const GRASS_AT = CLOUD_PICS.length
const [PUFF, FULL, LOOSE, CIRRUS, VEIL, LONG, BANDS, LOW] = [0, 1, 2, 3, 4, 5, 6, 7]
// x, y, z, width, which cloud, softness, alpha, mirrored (-1)
const CLOUDS = [
  // high and thin
  [-7, 9.5, -10, 22, CIRRUS, 0, 0.75],
  [12, 8.4, -10, 20, CIRRUS, 0, 0.7, -1],
  [2, 6.2, -9.5, 24, VEIL, 1, 0.55],
  [-17, 5.4, -9, 20, VEIL, 1, 0.5, -1],
  // the middle: long thin ones, with a couple of full ones well back
  [-10.5, 5.4, -9, 13, LONG, 0.6, 0.8],
  [7.4, 7.2, -9, 12, BANDS, 0.6, 0.75],
  [-2.6, 3.4, -8.6, 11, BANDS, 0.6, 0.7, -1],
  [10.4, 2.6, -8.4, 13, LOW, 0.8, 0.75],
  [16, 6, -9, 11, FULL, 1, 0.75],
  [24.5, 7.4, -9, 13, LONG, 0.6, 0.8, -1],
  [23, 1.8, -8.6, 10, PUFF, 1, 0.8, -1],
  [-23, 2.6, -8.6, 12, BANDS, 0.6, 0.75],
  [-8.4, 1.8, -8.8, 10, PUFF, 1, 0.85],
  [2.4, 0.9, -8, 12, LONG, 0.6, 0.8, -1],
  [-14, 0.4, -5, 11, LOW, 1, 0.7, -1],
  [13.4, -0.2, -5, 9, FULL, 1, 0.75, -1],
  // near and low, sinking into the mist
  [-6, -0.7, -1.6, 8.4, LONG, 0.8, 0.8, -1],
  [5.4, -0.6, -2.9, 9, LOW, 0.8, 0.75],
  [0.2, -1.5, 1, 5.6, VEIL, 1.2, 0.6],
  [9.6, -1.5, 0.6, 6.4, BANDS, 0.8, 0.75, -1],
  [-10.4, -0.9, -1.5, 6, FULL, 1, 0.75],
  [1.6, -2.1, -1.2, 4.6, LOOSE, 1, 0.65],
]
// z, how big one tile is, softness, how much haze, picture, tiles, offset, flipped, wind
const GRASS = [
  [-7, 1.9, 0.3, 0.72, 1, 6, 0.2, 1, 0.6],
  [-3.4, 1.35, 0.2, 0.5, 0, 6, 0.55, -1, 0.9],
  [0.6, 1.05, 0.2, 0.3, 1, 6, 0.1, 1, 1],
  [3.4, 0.9, 0.7, 0.05, 0, 6, 0.3, 1, 1.1],
]
const ground = (z) => -(CAM_Z - z) * HALF - 0.12 // on the bottom edge of the screen when you're at the bottom
const sway = (x, t, shift) =>
  Math.sin(x * 5 - t * 0.9 + shift) * 0.6 + Math.sin(x * 11 - t * 1.7) * 0.25 + Math.sin(t * 0.37) * 0.5

// where the flowers are in grass-near.webp (across, and up to the top petals), measured from the picture
const HEADS = [
  [0.0907, 0.475],
  [0.2324, 0.674],
  [0.3872, 0.551],
  [0.5853, 0.583],
  [0.7572, 0.435],
  [0.9393, 0.716],
]
/** Every flower in the garden: `put(out, t)` says where its top petals are, leaning with the breeze like the shader's. */
const FLOWERS = GRASS.filter(([, , , , pic]) => pic === 0).flatMap(([z, tile, , , , tiles, shift, flip, wind]) => {
  const out = []
  for (let m = -tiles - 1; m <= tiles + 1; m++)
    for (const [u, up] of HEADS) {
      const x = (u + m - shift) / flip
      if (x < 0.05 || x > tiles - 0.05) continue
      const lean = up * up * 0.012 * wind * flip
      const put = (at, t, still) =>
        at.set(
          (x - tiles / 2 - (still ? 0 : sway(x, t, shift) * lean)) * 12 * tile,
          ground(z) + up * 3 * tile,
          z + 0.02,
        )
      out.push({ z, put })
    }
  return out
})

// fog lying between the rows of grass: z, height, alpha, how far below the ground line it starts
const MIST = [
  [-6.9, 7, 0.75, 0.6],
  [-3.3, 4.4, 0.5, 0.5],
  [0.7, 2.6, 0.34, 0.4],
  [3.5, 1.4, 0.2, 0.3],
]

/** One step of an opening changing from one picture's shape to the next, while the pictures melt together. */
function grow(c, dt) {
  c.t = Math.min(1, (c.t ?? 1) + dt / 1.1)
  c.k = THREE.MathUtils.smootherstep(c.t, 0, 1)
  c.w = THREE.MathUtils.lerp(c.from.w, c.to.w, c.k)
  c.h = THREE.MathUtils.lerp(c.from.h, c.to.h, c.k)
}

function World({ theme, windows: given, view, spots, reduced, onFrame, butterflies, onReady }) {
  const { size, gl, scene, camera: eye } = useThree()
  const shared = useShared()
  const pics = [...given.map((w) => w.pic), ...(given[0].cycle ?? []).map((c) => c.pic)]
  const tex = useLoader(THREE.TextureLoader, [
    ...CLOUD_PICS,
    `${PICS}grass-near.webp`,
    `${PICS}grass-far.webp`,
    ...pics,
  ])
  useMemo(() => {
    tex.forEach((t, i) => {
      t.colorSpace = THREE.NoColorSpace
      t.anisotropy = 4
      if (i === GRASS_AT || i === GRASS_AT + 1) {
        t.wrapS = THREE.RepeatWrapping
        t.premultiplyAlpha = true
      }
      t.needsUpdate = true
    })
  }, [tex])
  // an opening is the shape of its picture
  const windows = useMemo(
    () =>
      given.map((w, i) => {
        const t = tex[GRASS_AT + 2 + i]
        const h = (w.w * t.image.height) / t.image.width
        if (!w.cycle) return { ...w, tex: t, h, size: { w: w.w, h } }
        // one opening for several projects: drawn big enough for any of them, and it changes size (`turning`)
        const frames = w.cycle.map((c, n) => ({
          w: c.w,
          h: c.h,
          clip: c.clip,
          tex: tex[GRASS_AT + 2 + given.length + n],
        }))
        const turning = { n: 0, from: frames[0], to: frames[0], k: 0, w: frames[0].w, h: frames[0].h }
        return {
          ...w,
          tex: t,
          frames,
          turning,
          size: turning,
          w: Math.max(...frames.map((f) => f.w)),
          h: Math.max(...frames.map((f) => f.h)),
        }
      }),
    [given, tex],
  )
  const sky = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVert,
        fragmentShader: skyFrag,
        uniforms: shared,
        depthWrite: false,
        depthTest: false,
      }),
    [shared],
  )

  useLayoutEffect(() => {
    const L = LOOK[theme]
    const set = (k, hex) => shared[k].value.copy(raw(hex))
    set('uTop', L.top)
    set('uMid', L.mid)
    set('uLow', L.low)
    set('uCloud', L.cloud)
    set('uShade', L.shade)
    set('uTint', L.grass)
    set('uHaze', L.haze)
    set('uMist', L.mist)
    shared.uDark.value = theme === 'dark' ? 1 : 0
    shared.uLit.value = L.fill
  }, [theme, shared])

  // Everything is prepared before any of it shows: the shaders at once, then a picture a frame, so the
  // first time you see the garden it's already moving smoothly. If it ever has to load again, it hides.
  const warm = useRef(0)
  useLayoutEffect(() => {
    warm.current = 0
    gl.compile(scene, eye)
    // a phone short on memory can take the drawing away: show the page's own sky until it's back
    const lost = () => {
      warm.current = -Infinity
      onReady(false)
    }
    const back = () => (warm.current = 0)
    const el = gl.domElement
    el.addEventListener('webglcontextlost', lost)
    el.addEventListener('webglcontextrestored', back)
    return () => {
      el.removeEventListener('webglcontextlost', lost)
      el.removeEventListener('webglcontextrestored', back)
      onReady(false)
    }
  }, [gl, scene, eye, onReady])
  useFrame(() => {
    const n = warm.current++
    if (n < tex.length) gl.initTexture(tex[n])
    else if (n === tex.length + 1) onReady(true)
  })

  const groups = useRef([])
  const clouds = useRef([])
  const lawn = useRef()
  const fog = useRef()
  const gusts = useRef(CLOUDS.map(() => ({ x: 0, v: 0 }))) // how far the wind has carried each cloud
  const now = useRef({ x: null, y: 0, mx: 0, my: 0, px: 0.5, py: 0.5 })
  const v = useMemo(() => new THREE.Vector3(), [])
  const back = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ camera, clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const t = reduced ? 8 : clock.elapsedTime
    const n = now.current
    const to = view.current
    // it arrives with a slow glide sideways, which shows there's more to see
    if (n.x === null) Object.assign(n, { x: to.x + (reduced ? 0 : (to.glide ?? 0)), y: to.y, since: 0 })
    n.since += dt
    const k = reduced ? 1 : 1 - Math.exp(-dt * (n.since < 3 && to.glide && !to.touched ? 1.5 : 9))
    n.x += (to.x - n.x) * k
    n.y += (to.y - n.y) * k
    const kk = 1 - Math.exp(-dt * 2.6)
    n.mx += ((reduced ? 0 : to.mx) - n.mx) * kk
    n.my += ((reduced ? 0 : to.my) - n.my) * kk
    camera.position.set(n.x + n.mx * 1.1, Math.max(0, n.y - n.my * 0.5), CAM_Z)
    camera.rotation.set(0, 0, 0) // always straight ahead, so there's one vanishing point
    camera.updateMatrixWorld()

    // the liquid follows the pointer, and settles when it stops
    const px = (to.mx + 1) / 2
    const py = 1 - (to.my + 1) / 2
    const kp = 1 - Math.exp(-dt * 12)
    // the middle means there's no pointer: don't let it blow in from there, or away to it
    const none = !to.mx && !to.my
    if (none || n.none) Object.assign(n, { px: none ? n.px : px, py: none ? n.py : py })
    n.none = none
    const ox = n.px
    const oy = n.py
    if (!none) {
      n.px += (px - n.px) * kp
      n.py += (py - n.py) * kp
    }
    const vx = reduced ? 0 : THREE.MathUtils.clamp((n.px - ox) / Math.max(dt, 0.004), -2.5, 2.5)
    const vy = reduced ? 0 : THREE.MathUtils.clamp((n.py - oy) / Math.max(dt, 0.004), -2.5, 2.5)
    const kv = 1 - Math.exp(-dt * 5)
    shared.uVel.value.x += (vx * 0.03 - shared.uVel.value.x) * kv
    shared.uVel.value.y += (vy * 0.03 - shared.uVel.value.y) * kv
    shared.uStir.value += (Math.min(1, Math.hypot(vx, vy)) - shared.uStir.value) * kv
    shared.uMouse.value.set(n.px, n.py)
    shared.uTime.value = t
    shared.uAspect.value = size.width / size.height
    gl.getDrawingBufferSize(shared.uRes.value)
    shared.uCam.value.set(camera.position.x, camera.position.y)

    const show = to.show ?? 1
    const tall = size.width / size.height < 1.15
    clouds.current.forEach((m, i) => {
      if (!m) return
      const [x, y, near] = CLOUDS[i]
      const z = tall ? Math.min(near, -1.7) : near // upright screens: no cloud drifts over the windows
      m.children[0].renderOrder = z
      // the pointer's wind slides the ones near it along, and they drift back
      const c = gusts.current[i]
      const high = (CAM_Z - z) * HALF
      const across = (x + c.x - camera.position.x) / high - (n.px * 2 - 1) * shared.uAspect.value
      const up = (y - camera.position.y) / high - (n.py * 2 - 1)
      c.v += (vx * Math.exp(-(across * across * 0.8 + up * up * 2)) * 5 - c.x * 0.35 - c.v * 1.3) * dt
      c.x = THREE.MathUtils.clamp(c.x + c.v * dt, -2.5, 2.5)
      m.position.set(x + Math.sin(t * 0.05 + i * 2) * 0.5 + c.x, y - (1 - show) * (4.5 + (i % 3) * 1.8), z)
    })
    if (lawn.current) lawn.current.position.y = -(1 - THREE.MathUtils.smoothstep(show, 0.25, 1)) * 4
    if (fog.current) fog.current.position.y = -(1 - THREE.MathUtils.smoothstep(show, 0.1, 0.8)) * 5
    const scale = size.height / (2 * HALF)
    windows.forEach(({ frames, turning: c }) => {
      if (!c) return
      const turn = to.turn ?? 0
      if (c.n !== turn && c.k !== 0 && c.k !== 1) return grow(c, dt) // let the last one finish
      if (c.n !== turn) Object.assign(c, { n: turn, from: c.to, to: frames[turn % frames.length], t: 0, k: 0 })
      grow(c, dt)
    })
    windows.forEach((w, i) => {
      const g = groups.current[i]
      if (!g) return
      const late = i / Math.max(1, windows.length - 1) // they rise one after another, and all of them finish
      const s = THREE.MathUtils.smoothstep(show, 0.3 + late * 0.25, 0.8 + late * 0.2)
      const bob = reduced ? 0 : Math.sin(t * 0.5 + i * 1.9) * 0.05 * Math.min(1, n.since / 3) // still at first, for a picture landing in it
      g.position.set(w.at[0], w.at[1] + bob - (1 - s) * 9, w.at[2])
      g.updateWorldMatrix(true, false)
      v.set(0, 0, 0).applyMatrix4(g.matrixWorld).project(camera)
      const d = CAM_Z - w.at[2]
      // the picture hangs at the back of the opening, so it's a little smaller and shifted
      const deep = deepOf(w.at[2])
      back.set(0, 0, -deep).applyMatrix4(g.matrixWorld).project(camera)
      spots.current[i] = {
        x: ((v.x + 1) / 2) * size.width,
        y: ((1 - v.y) / 2) * size.height,
        w: (w.size.w * scale) / d,
        h: (w.size.h * scale) / d,
        on: s,
        z: w.at[2],
        pic: {
          x: ((back.x + 1) / 2) * size.width,
          y: ((1 - back.y) / 2) * size.height,
          w: (w.size.w * scale) / (d + deep),
          h: (w.size.h * scale) / (d + deep),
        },
      }
    })
    onFrame?.(spots.current)
  })

  return (
    <>
      <mesh material={sky} renderOrder={-10} frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      {CLOUDS.map(([x, y, z, w, i, soft, a, flip], n) => (
        <group key={n} ref={(el) => (clouds.current[n] = el)} position={[x, y, z]}>
          <Flat
            frag={cloudFrag}
            shared={shared}
            uniforms={{
              map: { value: tex[i] },
              uAlpha: { value: a },
              uSoft: { value: soft },
              uSeed: { value: n * 3.7 },
              uThin: { value: i === PUFF || i === FULL ? 0 : 0.8 },
            }}
            size={[w * (flip ?? 1), w / 2]}
            order={z}
          />
        </group>
      ))}
      <group ref={lawn}>
        {GRASS.map(([z, tile, soft, haze, i, tiles, shift, flip, wind], n) => {
          const height = 3 * tile
          return (
            <Flat
              key={n}
              frag={grassFrag}
              light
              shared={shared}
              uniforms={{
                map: { value: tex[GRASS_AT + i] },
                uHazeAmt: { value: haze },
                uSoft: { value: soft },
                uTiles: { value: tiles },
                uShift: { value: shift },
                uFlip: { value: flip },
                uWind: { value: reduced ? 0 : wind },
              }}
              size={[12 * tile * tiles, height]}
              position={[0, ground(z) + height / 2, z]}
              order={z}
            />
          )
        })}
        <Fireflies {...{ shared, ground }} wind={LIQUID} order={3.6} />
      </group>
      <group ref={fog}>
        {MIST.map(([z, high, alpha, low], n) => {
          const wide = 80
          return (
            <Flat
              key={n}
              frag={mistFrag}
              shared={shared}
              uniforms={{ uAlpha: { value: alpha }, uSeed: { value: n * 5.3 }, uWide: { value: wide / 4 } }}
              size={[wide, high]}
              position={[0, -(CAM_Z - z) * HALF - low + high / 2, z]}
              order={z}
            />
          )
        })}
      </group>
      {windows.map((w, i) => (
        <group key={w.name} ref={(el) => (groups.current[i] = el)} position={w.at}>
          <Opening win={w} tex={w.tex} shared={shared} reduced={reduced} />
        </group>
      ))}
      <Butterflies {...{ flowers: FLOWERS, openings: windows, lawn, view, theme, reduced }} count={butterflies} />
    </>
  )
}

/**
 * The hero's film grain, over the background but not the work in the openings: the same still speckle at the same strength (BloomRender.jsx
 * `grain`, amounts from hero/look.js `noise`). Light specks are added and dark ones taken away, so it's
 * two passes over the finished picture.
 */
const GRAIN = { light: 0.5, dark: 0.35 }
function Grain({ theme, clearFoot }) {
  const dpr = useThree((s) => s.viewport.dpr)
  const high = useThree((s) => s.size.height)
  const mats = useMemo(
    () =>
      [1, -1].map(
        (sign) =>
          new THREE.ShaderMaterial({
            vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
            fragmentShader: /* glsl */ `
              uniform float uAmount, uDpr, uSign, uFoot;
              float hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
              void main() {
                float n = (hash2(floor(gl_FragCoord.xy / max(uDpr, 1.0))) - 0.5) * uAmount * 0.16;
                if (uFoot > 0.0) n *= smoothstep(0.0, uFoot, gl_FragCoord.y);
                gl_FragColor = vec4(vec3(max(n * uSign, 0.0)), 1.0);
              }`,
            uniforms: { uAmount: { value: 0 }, uDpr: { value: 1 }, uSign: { value: sign }, uFoot: { value: 0 } },
            transparent: true,
            depthTest: false,
            depthWrite: false,
            stencilWrite: true,
            stencilRef: 1,
            stencilFunc: THREE.NotEqualStencilFunc,
            blending: THREE.CustomBlending,
            blendEquation: sign > 0 ? THREE.AddEquation : THREE.ReverseSubtractEquation,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneFactor,
            blendEquationAlpha: THREE.AddEquation,
            blendSrcAlpha: THREE.ZeroFactor,
            blendDstAlpha: THREE.OneFactor,
          }),
      ),
    [],
  )
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats])
  mats.forEach(({ uniforms: u }) => {
    u.uAmount.value = GRAIN[theme] ?? GRAIN.light
    u.uDpr.value = dpr
    u.uFoot.value = clearFoot ? high * dpr * 0.4 : 0 // no grain on the grass, building up into the sky
  })
  return mats.map((m, i) => (
    <mesh key={i} material={m} renderOrder={1000 + i} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  ))
}

const FADE = 800 // ms, the same as .sky-stage's in sky.css
/** Copies the bottom of the scene, upside down, into the 2D canvas `into` after every frame, so the grass
    carries on below its edge like a reflection (sky.css fades it out). */
function Flipped({ into, ready }) {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    if (!ready) return
    const began = performance.now()
    const ctx = into.current.getContext('2d')
    return addAfterEffect(() => {
      const from = gl.domElement
      const to = into.current
      if (!to || !from.clientWidth) return
      const w = from.width
      const h = Math.round((to.clientHeight * w) / from.clientWidth)
      if (to.width !== w || to.height !== h) Object.assign(to, { width: w, height: h })
      ctx.setTransform(1, 0, 0, -1, 0, h)
      ctx.clearRect(0, 0, w, h)
      ctx.globalAlpha = Math.min(1, (performance.now() - began) / FADE) // comes in with the rest
      ctx.drawImage(from, 0, from.height - h, w, h, 0, 0, w, h)
    })
  }, [gl, into, ready])
  return null
}

export default function SkyScene({
  theme,
  windows,
  view,
  spots,
  reduced,
  active = true,
  butterflies = 3,
  onFrame,
  onReady,
  flipped,
}) {
  const [ready, setReady] = useState(false)
  useEffect(() => onReady?.(ready), [ready, onReady])
  const loop = active || !ready ? 'always' : 'never' // off screen it still gets itself ready, then rests
  return (
    <div className={`sky-stage is-${theme} ${ready ? 'is-ready' : ''}`} aria-hidden="true">
      {/* see-through wherever nothing has been drawn yet, so the page's own sky shows and never black */}
      <Canvas
        className="sky-world"
        dpr={[1, 1.5]}
        frameloop={loop}
        flat
        linear
        camera={{ fov: FOV, position: [0, 0, CAM_Z], near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' }}
      >
        <Suspense fallback={null}>
          <World {...{ theme, windows, view, spots, reduced, onFrame, butterflies }} onReady={setReady} />
          <Grain theme={theme} clearFoot={!!flipped} />
          {flipped && <Flipped into={flipped} ready={ready} />}
        </Suspense>
      </Canvas>
    </div>
  )
}
