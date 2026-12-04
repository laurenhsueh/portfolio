import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { lerp } from '../site/butterflies/math'

// The dot-matrix reveal, shared by concepts 2 and 3. It takes over rendering: the scene (the
// butterfly) is drawn off-screen, then shown as glowing dots that resolve, top to bottom in
// ragged blocks, through square pixels into the real render. Hovering turns the area around the
// pointer back into dots.
//
// `clock` is shared with the butterfly's `drive`: drive sets clock.ready the first frame it runs
// (the GLB has loaded), and only then does the reveal start, so it never plays to an empty screen.
// `overlay`: draw on a transparent canvas over the page (light: premultiplied colour; dark: opaque
// black, for the page to screen-blend) instead of painting a background.

export const T_DOTS = 1.6 // dots twinkle in
export const T_HOLD = 0.9 // hold as dots
export const T_REVEAL = 2.8 // sweep to sharp
const CELL = 7 // css px per dot

const vert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

const frag = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tScene;
  uniform vec2 uRes, uMouse;
  uniform float uCell, uIntro, uReveal, uTime, uHover, uHoverR, uLight, uOverlay;
  uniform vec3 uBg, uTint, uInk;
  uniform float uGain;

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  // how much of the butterfly a sample holds: brightness on dark (additive), coverage on light
  float presence(vec4 c) { return uLight > 0.5 ? c.a : max(c.r, max(c.g, c.b)); }

  void main() {
    vec2 px = vUv * uRes;
    vec2 cell = floor(px / uCell);
    vec2 cc = (cell + 0.5) * uCell;
    vec2 cuv = cc / uRes;
    float h = hash(cell);

    vec4 soft = textureLod(tScene, cuv, 1.6);  // what each dot shows (a little blurred)
    vec4 block = textureLod(tScene, cuv, 0.0); // the square-pixel stage (plain: the bloom's faint spread would show as grey squares)
    block *= smoothstep(0.03, 0.12, presence(block)); // drop the halo's faint blocks
    vec4 sharp = texture2D(tScene, vUv);
    vec4 haze = textureLod(tScene, vUv, 4.5);  // bloom

    // dots: size and brightness follow the image, they twinkle in at random
    float l = presence(soft);
    float r = 0.5 * smoothstep(0.015, 0.55, l);
    float d = length(px - cc) / uCell;
    float dotA = 1.0 - smoothstep(r - 0.14, r + 0.04, d);
    float appear = smoothstep(h * 0.75, h * 0.75 + 0.25, uIntro);
    float tw = 0.8 + 0.2 * sin(uTime * (1.5 + h * 2.0) + h * 40.0);

    // reveal: a sweep from the top in ragged 4×4-dot blocks
    vec2 blk = floor(cell / 4.0);
    float bn = hash(blk + 17.0);
    float top = clamp((1.0 - vUv.y - 0.1) / 0.8, 0.0, 1.0);
    float th = top * 0.72 + bn * 0.28;
    float m = smoothstep(th - 0.05, th + 0.05, uReveal);
    // hover: back to dots around the pointer, with a ragged edge
    float md = length(px - uMouse) / uHoverR + (hash(blk + 3.0) - 0.5) * 0.35;
    m *= 1.0 - (1.0 - smoothstep(0.55, 1.0, md)) * uHover;

    vec3 col;
    float a;
    if (uLight < 0.5) {
      vec3 hue = soft.rgb / max(l, 1e-3);
      vec3 dots = mix(uTint, hue, 0.45) * (0.25 + 1.25 * l) * dotA * tw + soft.rgb * 0.18;
      dots *= appear;
      vec3 stage = m < 0.5 ? mix(dots, block.rgb * uGain, m * 2.0) : mix(block.rgb, sharp.rgb, m * 2.0 - 1.0) * uGain;
      col = uBg + stage + haze.rgb * 0.45 * appear;
      a = 1.0;
      gl_FragColor = vec4(col, a);
    } else {
      // light: ink dots on paper, the pink-glass butterfly once revealed (premultiplied colour)
      float dotsA = dotA * appear * smoothstep(0.0, 0.4, l) * tw;
      vec3 dotsC = mix(uInk, soft.rgb / max(soft.a, 1e-3), 0.35);
      vec4 dots = vec4(dotsC * dotsA, dotsA);
      vec4 stage = m < 0.5 ? mix(dots, block, m * 2.0) : mix(block, sharp, m * 2.0 - 1.0);
      vec4 glow = vec4(uTint, 1.0) * haze.a * 0.25 * appear;
      if (uOverlay > 0.5) {
        gl_FragColor = clamp(stage + glow * (1.0 - stage.a), 0.0, 1.0);
      } else {
        col = uBg * (1.0 - stage.a) + stage.rgb + glow.rgb;
        gl_FragColor = vec4(col, 1.0);
      }
    }
  }`

export default function DotMatrix({ theme, reduced, pointer, clock, overlay = false, bg, ink, gain = 1 }) {
  const { gl, scene, camera, size, viewport } = useThree()
  const light = theme === 'light'
  const st = useRef({ t: 0, hover: 0, hoverOn: false })

  const rt = useMemo(() => {
    const t = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType })
    t.texture.generateMipmaps = true
    t.texture.minFilter = THREE.LinearMipmapLinearFilter
    return t
  }, [])
  const post = useMemo(() => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: rt.texture },
        uRes: { value: new THREE.Vector2() },
        uMouse: { value: new THREE.Vector2(-1e4, -1e4) },
        uCell: { value: CELL },
        uIntro: { value: 0 },
        uReveal: { value: 0 },
        uTime: { value: 0 },
        uHover: { value: 0 },
        uHoverR: { value: 120 },
        uLight: { value: 0 },
        uOverlay: { value: 0 },
        uGain: { value: 1 },
        uBg: { value: new THREE.Color() },
        uTint: { value: new THREE.Color() },
        uInk: { value: new THREE.Color() },
      },
    })
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)
    quad.frustumCulled = false
    const s = new THREE.Scene()
    s.add(quad)
    return { scene: s, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mat, quad }
  }, [rt])

  useEffect(() => {
    const w = Math.round(size.width * viewport.dpr)
    const h = Math.round(size.height * viewport.dpr)
    rt.setSize(w, h)
    const u = post.mat.uniforms
    u.uRes.value.set(w, h)
    u.uCell.value = CELL * viewport.dpr
    u.uHoverR.value = Math.min(size.width, size.height) * 0.16 * viewport.dpr
  }, [rt, post, size, viewport.dpr])

  useEffect(() => {
    const u = post.mat.uniforms
    u.uLight.value = light ? 1 : 0
    u.uOverlay.value = overlay ? 1 : 0
    u.uBg.value.set(overlay ? '#000000' : (bg ?? (light ? '#f3e8ee' : '#050407')))
    u.uGain.value = gain
    u.uTint.value.set(light ? '#e7a3c6' : '#ffe1f0')
    u.uInk.value.set(ink ?? '#7a2f58')
  }, [post, light, overlay, bg, ink, gain])

  useEffect(
    () => () => {
      rt.dispose()
      post.mat.dispose()
      post.quad.geometry.dispose()
    },
    [rt, post],
  )

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const s = st.current
    if (clock && !clock.ready) {
      // nothing loaded yet: keep the canvas clear
      gl.setRenderTarget(null)
      gl.setClearColor('#000000', overlay && light ? 0 : 1)
      gl.clear()
      return
    }
    s.t += dt
    const u = post.mat.uniforms
    const t = reduced ? 99 : s.t
    u.uTime.value = s.t
    u.uIntro.value = Math.min(1, t / T_DOTS)
    u.uReveal.value = Math.min(1.12, Math.max(0, (t - T_DOTS - T_HOLD) / T_REVEAL) * 1.12)
    const p = pointer.current
    u.uMouse.value.set(p.x * viewport.dpr, (size.height - p.y) * viewport.dpr)
    // hover only once it's revealed
    const want = p.inside && u.uReveal.value >= 1.1 ? 1 : 0
    s.hover = lerp(s.hover, want, 1 - Math.exp(-dt * (want ? 6 : 2.5)))
    u.uHover.value = s.hover

    gl.setRenderTarget(rt)
    gl.setClearColor('#000000', 0)
    gl.clear()
    gl.render(scene, camera)
    gl.setRenderTarget(null)
    gl.setClearColor('#000000', overlay && light ? 0 : 1)
    gl.clear()
    gl.render(post.scene, post.cam)
  }, 1)

  return null
}

