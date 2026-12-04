import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { Flyer, CAMERA } from '../site/butterflies/StageButterfly'
import { useReducedMotion } from '../site/hooks/useReducedMotion'
import { lerp, smooth, easeInOut } from '../site/butterflies/math'
import { GLTFLoader, PLANT_IDS, plantUrl, measure } from './plants'

// Concept 1 · the portal. A pill-shaped window looks into another world (a dusk garden of real
// plant scans, haze, pollen, light shafts); two of Lauren's ghost butterflies fly out of it.
//
// How the window works: the pill is a stencil mask at z = 0 (the window plane). Everything is
// drawn in two halves split at that plane: the part behind it (z < 0) only shows through the
// pill (stencil), the part in front (z ≥ 0) shows everywhere (a clipping plane). So a fern can
// spill out over the rim and a butterfly can fly out of the window without popping.

const CAM_Z = CAMERA.position[2]
const VIEW_H = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(CAMERA.fov / 2))
const BEHIND = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0) // keeps z ≤ 0
const FRONT = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0) // keeps z ≥ 0
const depthScale = (z) => (CAM_Z - z) / CAM_Z // how much bigger the view is at depth z than at the window

const PALETTE = {
  dark: {
    skyTop: '#140b1f',
    skyMid: '#3b1d45',
    horizon: '#c77aa4',
    sun: '#ffd1e6',
    fog: '#2a1533',
    hemiSky: '#e6b3d6',
    hemiGround: '#0f1a12',
    key: '#ffc9e2',
    rim: '#ffe6f2',
    shade: '#07040a',
    spill: '#c26a9c',
    pollen: '#ffe3f1',
  },
  light: {
    skyTop: '#cdb6e6',
    skyMid: '#ecd3e6',
    horizon: '#fff1f6',
    sun: '#ffffff',
    fog: '#ead7e6',
    hemiSky: '#fff2f8',
    hemiGround: '#5a6b52',
    key: '#fff4f8',
    rim: '#ffffff',
    shade: '#5c3550',
    spill: '#f6b5d3',
    pollen: '#ffffff',
  },
}

// the plants, in window-relative units: x across the window (−1 … 1 of its half-width at that
// depth), z depth behind the window, hf height × the window's height at that depth, r turn
const LAYOUT = [
  { id: 'shrub_03', x: -0.52, z: -12, hf: 0.72, r: 0.4 },
  { id: 'fern_02', x: 0.42, z: -13, hf: 0.34, r: 2.0 },
  { id: 'calathea_orbifolia_01', x: 0.12, z: -8, hf: 0.3, r: 1.2 },
  { id: 'calathea_orbifolia_01', x: -0.92, z: -5, hf: 0.42, r: 0.2 },
  { id: 'anthurium_botany_01', x: 0.82, z: -4, hf: 0.58, r: -0.6 },
  { id: 'fern_02', x: -0.6, z: -3, hf: 0.36, r: 0.9 },
  { id: 'weed_plant_02', x: 0.32, z: -2.2, hf: 0.2, r: 0 },
  { id: 'shrub_sorrel_01', x: -0.14, z: -1.4, hf: 0.15, r: 0.5 },
  // these two sit just behind the window, so their leaves spill out over the rim
  { id: 'fern_02', x: -0.74, z: -0.35, hf: 0.24, r: 0.3 },
  { id: 'anthurium_botany_01', x: 0.72, z: -0.4, hf: 0.3, r: 2.6 },
]

// the butterflies' flights out of the window: cubic Béziers in window fractions (u across, v
// down, measured on the screen) and depth z. They end where Lauren's Figma frame has them.
const FLIGHTS = [
  { p: [[0.45, 0.55, -11], [0.36, 0.3, -6], [0.22, 0.55, -0.6], [0.17, 0.3, 1.0]], delay: 0.5, dur: 6.5, span: 0.34, rot: [0.3, 0.2, -0.22] },
  { p: [[0.6, 0.5, -12], [0.72, 0.3, -7], [0.82, 0.52, -0.8], [0.8, 0.72, 0.6]], delay: 1.9, dur: 6.5, span: 0.22, rot: [0.35, -0.25, 0.35] },
]
const bez = (p, t) => {
  const u = 1 - t
  return [0, 1, 2].map((i) => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i])
}

function pillShape(hw, hh) {
  const r = hh
  const s = new THREE.Shape()
  s.moveTo(-hw + r, -hh)
  s.lineTo(hw - r, -hh)
  s.absarc(hw - r, 0, r, -Math.PI / 2, Math.PI / 2, false)
  s.lineTo(-hw + r, hh)
  s.absarc(-hw + r, 0, r, Math.PI / 2, Math.PI * 1.5, false)
  return s
}

const inside = (m) => {
  m.stencilWrite = true
  m.stencilRef = 1
  m.stencilFunc = THREE.EqualStencilFunc
  m.stencilFail = m.stencilZFail = m.stencilZPass = THREE.KeepStencilOp
  m.clippingPlanes = [BEHIND]
  m.needsUpdate = true
}
const outside = (m) => {
  m.stencilWrite = false
  m.clippingPlanes = [FRONT]
  m.needsUpdate = true
}

/** The window: stencil mask, inner shade + lit rim, and the light spilling out onto the page. */
function Window({ g, pal }) {
  const { mask, frame } = useMemo(() => {
    const mask = new THREE.Mesh(
      new THREE.ShapeGeometry(pillShape(g.hw, g.hh), 48),
      new THREE.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: false,
        depthTest: false,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.AlwaysStencilFunc,
        stencilZPass: THREE.ReplaceStencilOp,
      }),
    )
    mask.renderOrder = -100
    const frame = new THREE.Mesh(
      new THREE.PlaneGeometry(g.hw * 2 + g.hh * 2.4, g.hh * 4.4),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uHalf: { value: new THREE.Vector2(g.hw, g.hh) },
          uPx: { value: g.k },
          uShade: { value: new THREE.Color() },
          uRim: { value: new THREE.Color() },
          uSpill: { value: new THREE.Color() },
          uSpillAmt: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vP;
          void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          varying vec2 vP;
          uniform vec2 uHalf; uniform float uPx;
          uniform vec3 uShade, uRim, uSpill; uniform float uSpillAmt;
          float sdPill(vec2 p, vec2 h) { p.x = max(abs(p.x) - (h.x - h.y), 0.0); return length(p) - h.y; }
          void main() {
            float d = sdPill(vP, uHalf);
            float dpx = d / uPx;
            float inner = 1.0 - smoothstep(-0.75, 0.75, dpx);
            // depth: the window's inside edge is in shadow, deepest at the bottom
            float edge = pow(1.0 - clamp(-d / (uHalf.y * 0.6), 0.0, 1.0), 2.2);
            float below = 0.65 + 0.35 * smoothstep(0.6, -1.0, vP.y / uHalf.y);
            float shade = inner * edge * 0.8 * below;
            // a hairline lip that catches light from above
            float lip = 1.0 - smoothstep(0.0, 1.1, abs(dpx + 0.9));
            float lit = mix(0.18, 0.85, smoothstep(-0.6, 0.9, vP.y / uHalf.y));
            float rim = lip * lit;
            // light from the other world spilling onto the page around the window
            float spill = (1.0 - inner) * exp(-max(d, 0.0) / (uHalf.y * 0.35)) * uSpillAmt;
            vec3 col = uShade * shade + uRim * rim + uSpill * spill;
            float a = clamp(shade + rim + spill, 0.0, 1.0);
            gl_FragColor = vec4(col / max(a, 1e-3), a);
          }`,
      }),
    )
    frame.renderOrder = -5
    return { mask, frame }
  }, [g.hw, g.hh, g.k])
  useEffect(() => {
    const u = frame.material.uniforms
    u.uShade.value.set(pal.shade)
    u.uRim.value.set(pal.rim)
    u.uSpill.value.set(pal.spill)
    u.uSpillAmt.value = pal === PALETTE.dark ? 0.32 : 0.55
  }, [frame, pal])
  useEffect(
    () => () => {
      mask.geometry.dispose()
      mask.material.dispose()
      frame.geometry.dispose()
      frame.material.dispose()
    },
    [mask, frame],
  )
  return (
    <group position={[g.cx, g.cy, 0]}>
      <primitive object={mask} />
      <primitive object={frame} />
    </group>
  )
}

/** The sky behind the garden: a dusk gradient, a soft sun low on the horizon and drifting haze. */
function Sky({ g, pal }) {
  const z = -18
  const f = depthScale(z)
  const mat = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color() },
        uMid: { value: new THREE.Color() },
        uHor: { value: new THREE.Color() },
        uSun: { value: new THREE.Color() },
        uY0: { value: 0 },
        uY1: { value: 1 },
        uSunAt: { value: new THREE.Vector2() },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vW;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `
        varying vec3 vW;
        uniform vec3 uTop, uMid, uHor, uSun; uniform float uY0, uY1, uTime; uniform vec2 uSunAt;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * n(p); p *= 2.03; a *= 0.5; } return s; }
        void main() {
          float t = clamp((vW.y - uY0) / (uY1 - uY0), 0.0, 1.0); // 0 bottom of the window → 1 top
          vec3 c = mix(uHor, uMid, smoothstep(0.25, 0.6, t));
          c = mix(c, uTop, smoothstep(0.55, 1.0, t));
          float sd = length((vW.xy - uSunAt) * vec2(0.55, 1.0));
          c += uSun * (exp(-sd * 0.55) * 0.55 + exp(-sd * 2.2) * 0.5);
          float haze = fbm(vW.xy * 0.18 + vec2(uTime * 0.02, 0.0));
          c += uSun * 0.08 * smoothstep(0.45, 0.8, haze) * (1.0 - t);
          gl_FragColor = vec4(c, 1.0);
        }`,
    })
    inside(m)
    return m
  }, [])
  useEffect(() => {
    const u = mat.uniforms
    u.uTop.value.set(pal.skyTop)
    u.uMid.value.set(pal.skyMid)
    u.uHor.value.set(pal.horizon)
    u.uSun.value.set(pal.sun)
  }, [mat, pal])
  useEffect(() => () => mat.dispose(), [mat])
  useFrame((_, dt) => {
    const u = mat.uniforms
    u.uY0.value = (g.cy - g.hh) * f
    u.uY1.value = (g.cy + g.hh) * f
    u.uSunAt.value.set((g.cx + g.hw * 0.25) * f, (g.cy - g.hh * 0.05) * f)
    u.uTime.value += dt
  })
  return (
    <mesh position={[0, 0, z]} material={mat}>
      <planeGeometry args={[g.hw * 2 * f * 1.4 + 10, g.hh * 2 * f * 1.6 + 6]} />
    </mesh>
  )
}

/** Light shafts falling into the garden from the upper left. */
function Shafts({ g, pal }) {
  const mat = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uCol: { value: new THREE.Color() }, uTime: { value: 0 }, uAmt: { value: 0.12 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform vec3 uCol; uniform float uTime, uAmt;
        void main() {
          float across = sin(vUv.x * 3.14159);
          float bands = 0.6 + 0.4 * sin(vUv.x * 23.0 + uTime * 0.3) * sin(vUv.x * 7.0 - uTime * 0.17);
          float fall = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
          gl_FragColor = vec4(uCol * across * across * bands * fall * uAmt, 1.0);
        }`,
    })
    inside(m)
    return m
  }, [])
  useEffect(() => {
    mat.uniforms.uCol.value.set(pal.sun)
    mat.uniforms.uAmt.value = pal === PALETTE.dark ? 0.14 : 0.22
  }, [mat, pal])
  useEffect(() => () => mat.dispose(), [mat])
  useFrame((_, dt) => (mat.uniforms.uTime.value += dt))
  const z = -6
  const f = depthScale(z)
  return (
    <mesh position={[(g.cx - g.hw * 0.35) * f, (g.cy + g.hh * 0.2) * f, z]} rotation={[0, 0, -0.55]} material={mat} renderOrder={-10}>
      <planeGeometry args={[g.hw * f * 0.9, g.hh * f * 4.2]} />
    </mesh>
  )
}

/** Drifting pollen in the garden air. */
function Pollen({ g, pal, reduced }) {
  const N = 260
  const { geo, mat, seeds } = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const seeds = new Float32Array(N * 4)
    for (let i = 0; i < N * 4; i++) seeds[i] = Math.random()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds.slice(0, N), 1))
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uCol: { value: new THREE.Color() }, uTime: { value: 0 }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float aSeed; varying float vA; uniform float uTime, uScale;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          vA = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.8 + aSeed * 1.6) + aSeed * 40.0));
          gl_PointSize = uScale * (1.2 + aSeed * 2.6) * (10.0 / -mv.z);
        }`,
      fragmentShader: /* glsl */ `
        varying float vA; uniform vec3 uCol;
        void main() { float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(uCol * a * a * vA, 1.0); }`,
    })
    inside(mat)
    return { geo, mat, seeds }
  }, [])
  const { viewport } = useThree()
  useEffect(() => mat.uniforms.uCol.value.set(pal.pollen), [mat, pal])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  useFrame((_, dt) => {
    const t = (mat.uniforms.uTime.value += reduced ? 0 : dt)
    mat.uniforms.uScale.value = viewport.dpr * 1.6
    const pos = geo.attributes.position.array
    for (let i = 0; i < N; i++) {
      const z = -1 - seeds[N + i] * 11
      const f = depthScale(z)
      const sx = seeds[N * 2 + i] * 2 - 1
      const rise = (seeds[N * 3 + i] + t * (0.01 + seeds[i] * 0.02)) % 1
      pos[i * 3] = (g.cx + sx * g.hw * 1.1 + Math.sin(t * 0.4 + i) * 0.15) * f
      pos[i * 3 + 1] = (g.cy - g.hh + rise * g.hh * 2.2) * f
      pos[i * 3 + 2] = z
    }
    geo.attributes.position.needsUpdate = true
  })
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={-10} />
}

/** The garden: each plant drawn twice, split at the window plane. */
function Garden({ g, groundY }) {
  const gltfs = useLoader(GLTFLoader, PLANT_IDS.map(plantUrl))
  const byId = Object.fromEntries(PLANT_IDS.map((id, i) => [id, gltfs[i]]))
  const items = useMemo(() => {
    const variants = new Map() // material → { in, out }
    const variant = (m, side) => {
      let v = variants.get(m)
      if (!v) {
        const a = m.clone()
        const b = m.clone()
        for (const x of [a, b]) {
          x.side = THREE.DoubleSide
          x.alphaTest = Math.max(x.alphaTest, 0.5)
          x.envMapIntensity = 0.6
        }
        inside(a)
        outside(b)
        variants.set(m, (v = { in: a, out: b }))
      }
      return v[side]
    }
    return LAYOUT.map((it, i) => {
      const gl = byId[it.id]
      const box = measure(gl.scene)
      const f = depthScale(it.z)
      const scale = (it.hf * g.hh * 2 * f) / box.h
      const copies = ['in', 'out'].map((side) => {
        const o = gl.scene.clone(true)
        o.traverse((m) => {
          if (m.isMesh) m.material = variant(m.material, side)
        })
        return o
      })
      return {
        key: i,
        copies,
        pos: [(g.cx + it.x * g.hw) * f - box.cx * scale, groundY - box.minY * scale, it.z - box.cz * scale],
        scale,
        rot: it.r,
      }
    })
  }, [byId, g, groundY])
  return items.map((it) => (
    <group key={it.key} position={it.pos} rotation={[0, it.rot, 0]} scale={it.scale}>
      <primitive object={it.copies[0]} />
      <primitive object={it.copies[1]} />
    </group>
  ))
}

/**
 * Two copies of each butterfly: one only seen through the window (stencil), one seen everywhere.
 * They crossfade as it crosses the window plane, so it never pops out over the rim.
 */
function Pair({ flight, g, theme, reduced }) {
  const inRef = useRef(null)
  const done = useRef(false)
  const { size } = useThree()

  // Flyer's `t` is its own clock (both copies mount together, so they agree). Screen fractions
  // become Flyer's `at` (measured on the window plane) plus z; afterwards it hovers there.
  const drive = useMemo(() => {
    const place = (t) => {
      const raw = reduced ? 1 : (t - flight.delay) / flight.dur
      const k = easeInOut(Math.min(1, Math.max(0, raw)))
      const [u, v, z] = bez(flight.p, k)
      const sx = (g.px.x + u * g.px.w) / size.width
      const sy = (g.px.y + v * g.px.h) / size.height
      const f = depthScale(z)
      const flying = raw > 0 && raw < 1 ? Math.sin(Math.PI * Math.min(1, raw * 1.15)) : 0
      // pitched toward the viewer while it flies out, settling into its resting pose
      const settle = smooth(0.6, 1, raw)
      const rot = [lerp(1.0, flight.rot[0], settle), lerp(0, flight.rot[1], settle), lerp(0.1, flight.rot[2], settle)]
      return { at: [0.5 + (sx - 0.5) * f, 0.5 + (sy - 0.5) * f], z, flying, rot }
    }
    return (side) => (t) => {
      const p = place(t)
      const front = smooth(-0.5, 0.5, p.z)
      const appear = reduced ? 1 : Math.min(1, Math.max(0, (t - flight.delay) / 0.8))
      const share = side === 'out' ? front : 1 - front
      return { at: p.at, z: p.z, span: flight.span, rot: p.rot, flying: p.flying, fade: appear * share, haloGain: 1.4 }
    }
  }, [flight, g.px, size, reduced])

  useFrame(() => {
    const ex = inRef.current
    if (!ex || done.current) return
    ;[ex.mats.wing, ex.mats.body, ex.mats.haze, ex.halo.material].forEach((m) => {
      m.stencilWrite = true
      m.stencilRef = 1
      m.stencilFunc = THREE.EqualStencilFunc
      m.stencilFail = m.stencilZFail = m.stencilZPass = THREE.KeepStencilOp
    })
    done.current = true
  })

  return (
    <>
      <Flyer drive={drive('in')} expose={inRef} theme={theme} reduced={reduced} smokeAmount={0} />
      <Flyer drive={drive('out')} theme={theme} reduced={reduced} smokeAmount={0.12} />
    </>
  )
}

function Scene({ px, theme, reduced, pointer }) {
  const { size, gl, scene } = useThree()
  const pal = PALETTE[theme === 'light' ? 'light' : 'dark']
  const world = useRef()

  // the window in world units (on the z = 0 plane)
  const g = useMemo(() => {
    const k = VIEW_H / size.height
    return {
      k,
      px,
      cx: (px.x + px.w / 2 - size.width / 2) * k,
      cy: -(px.y + px.h / 2 - size.height / 2) * k,
      hw: (px.w / 2) * k,
      hh: (px.h / 2) * k,
    }
  }, [px, size])
  const groundY = g.cy - g.hh * 1.0

  useLayoutEffect(() => {
    gl.localClippingEnabled = true
    scene.fog = new THREE.Fog(pal.fog, 14, 30)
    scene.background = null
  }, [gl, scene, pal])

  useFrame((_, dt) => {
    // parallax: the world shifts a little against the pointer, so you seem to peer into it
    const w = world.current
    if (!w) return
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 3)
    const p = reduced ? { x: 0, y: 0 } : pointer.current
    w.position.x = lerp(w.position.x, -p.x * g.hw * 0.06, k)
    w.position.y = lerp(w.position.y, p.y * g.hh * 0.08, k)
  })

  return (
    <>
      <hemisphereLight args={[pal.hemiSky, pal.hemiGround, theme === 'light' ? 2.2 : 1.9]} />
      {/* backlight from the sun behind the garden: leaves glow at their edges */}
      <directionalLight position={[2, 4, -10]} intensity={theme === 'light' ? 2.4 : 3.4} color={pal.key} />
      <directionalLight position={[-3, 3, 8]} intensity={theme === 'light' ? 1.2 : 0.9} color={pal.hemiSky} />
      <Window g={g} pal={pal} />
      <group ref={world}>
        <Sky g={g} pal={pal} />
        <Shafts g={g} pal={pal} />
        <Suspense fallback={null}>
          <Garden g={g} groundY={groundY} />
        </Suspense>
        <Pollen g={g} pal={pal} reduced={reduced} />
      </group>
      <Suspense fallback={null}>
        {FLIGHTS.map((f, i) => (
          <Pair key={i} flight={f} g={g} theme={theme} reduced={reduced} />
        ))}
      </Suspense>
    </>
  )
}

export default function PortalConcept({ theme }) {
  const reduced = useReducedMotion()
  const stage = useRef(null)
  const win = useRef(null)
  const pointer = useRef({ x: 0, y: 0 })
  const [px, setPx] = useState(null)

  useLayoutEffect(() => {
    const measureWin = () => {
      const s = stage.current.getBoundingClientRect()
      const r = win.current.getBoundingClientRect()
      setPx({ x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height })
    }
    measureWin()
    const ro = new ResizeObserver(measureWin)
    ro.observe(stage.current)
    ro.observe(win.current)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const move = (e) => {
      pointer.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 }
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])

  return (
    <section className="portal" ref={stage}>
      <header className="cx-top">
        <span className="cx-mono">Portfolio 2026</span>
        <nav className="cx-nav">
          <a href="/work">Work</a>
          <a href="/garden">Garden</a>
          <a href="/about">About</a>
        </nav>
      </header>
      <h1 className="portal-name">Lauren Hsueh</h1>
      <div className="portal-window" ref={win} aria-hidden="true" />
      <p className="portal-tag cx-mono">A multidisciplinary designer making magic with art and technology.</p>
      {px && (
        <Canvas
          className="portal-canvas"
          camera={CAMERA}
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true, stencil: true }}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <Scene px={px} theme={theme} reduced={reduced} pointer={pointer} />
        </Canvas>
      )}
    </section>
  )
}
