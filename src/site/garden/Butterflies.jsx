import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useLoader } from '@react-three/fiber'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { createApparitionMaterial } from '../../three/apparitionMaterial'
import { createHaloTexture } from '../../three/wingMaterial'
import { LOOK } from '../hero/look'
import { NODE_DEFAULTS as N, SCENE } from '../../three/wingMath'

/**
 * The garden's butterflies: the homepage's own model with its own shaders (the smoky, iridescent ghost
 * in dark mode, pink glass in light mode) and a fainter, wider halo. In the air the wings run the
 * homepage's geometry nodes (three/wingMath.js) in the vertex shader, at the same unhurried speed: one
 * slow wave travels out from the body, so the tips arrive after the root. On a perch they fold.
 *
 * Each one is turned to face +x with its back up (+y), so it flies and sits side-on to you. They rest on
 * the flowers. Run the pointer over one and it leaves for another flower; left alone, it moves on every so often.
 */
const GLB = '/butterflybaked.glb'
const SCALE = 0.2
const GLOW = 0.62 // how bright the dark-mode ghost is
const SPAN = 2.485 * SCALE // how long one wing is, in scene units
const smooth = (x) => x * x * (3 - 2 * x)
const clamp = THREE.MathUtils.clamp
const damp = THREE.MathUtils.damp

const BEAT = SCENE.fps / N.frameDivisor // the wave's speed on the homepage, about one beat a second
const f = (x) => x.toFixed(4)
const LIGHT = new THREE.Vector3(3, 5, 6).normalize()
const HALO = createHaloTexture()

// the light mode finish the homepage gives its butterfly (BloomRender's withButterfly), with the same values:
// richer colour, pulled to a warm rose, a pearly film over the wings, and a touch of white
const L = LOOK.light
const rgb = (hex) => `vec3(${[1, 3, 5].map((i) => f(parseInt(hex.slice(i, i + 2), 16) / 255)).join(', ')})`
const HERO = `
  float heroLum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  vec3 hero(vec3 c, vec2 uv, float t) {
    vec3 tint = ${rgb(L.flyHue)};
    c = mix(vec3(heroLum(c)), c, ${f(L.iridescence)});
    c = mix(c, heroLum(c) * tint / heroLum(tint), ${f(L.flyWarm)});
    float l = heroLum(c);
    float x = (uv.x * 1.3 - uv.y * 0.9) * 2.2 + l * 1.6 + t * 0.05;
    vec3 film = mix(0.5 + 0.5 * cos(6.2831 * (x + vec3(0.0, 0.33, 0.67))), vec3(1.0, 0.85, 0.95), 0.7);
    c = mix(c, c * 0.7 + film * 0.35, ${f(L.filmIri * 0.5)});
    return 1.0 - (1.0 - clamp(c, 0.0, 1.0)) * ${f(1 - L.flyWhite)};
  }`

/** The homepage's butterfly material, with bending wings and this canvas's colours (no colour management). */
function wingMaterial(map, { layer = 0, body = 0 }) {
  const m = createApparitionMaterial(map, { layer, body })
  Object.assign(m.uniforms, {
    uWing: { value: 0 },
    uPhase: { value: 0 },
    uFly: { value: 0 },
    uDense: { value: layer ? 1 : 1.7 },
    uSolid: { value: layer ? 0 : 1 },
  })
  m.vertexShader = m.vertexShader
    .replace(
      'void main() {',
      `uniform float uWing, uPhase, uFly, uBody;
      void main() {
        vec3 p = position, n = normal;
        if (uBody < 0.5) {
          // the geometry nodes, in the model's own space (Blender's y is -z here)
          float d = length(vec3(p.x, -p.z * ${f(N.yStretch)} - ${f(N.centerY)}, p.y));
          float wave = sin(uPhase - d * ${f(N.distFalloff)});
          float fly = (wave - ${f(N.mapFromMin)}) / ${f(N.mapFromMax - N.mapFromMin)} * ${f(N.mapToMax - N.mapToMin)} + ${f(N.mapToMin)};
          float a = mix(uWing, fly, uFly) * (p.x > 0.0 ? 1.0 : -1.0);
          float c = cos(a), s = sin(a);
          p.xy = mat2(c, s, -s, c) * p.xy;
          n.xy = mat2(c, s, -s, c) * n.xy;
        }`,
    )
    .replace('vec4(position, 1.0)', 'vec4(p, 1.0)')
    .replace('normalMatrix * normal', 'normalMatrix * n')
  // in dark mode it's half light, half solid, so it still shows in front of a bright opening
  m.fragmentShader = m.fragmentShader
    .replace(
      'void main() {',
      `uniform float uDense, uSolid;
${HERO}
void main() {`,
    )
    .replace(
      '#include <colorspace_fragment>',
      `float al = min(gl_FragColor.a * uDense, 1.0);
    vec3 rgb = pow(max(gl_FragColor.rgb, 0.0), vec3(1.0 / 2.2));
    // at this size the smoke would eat the whole wing, so its shape and dark markings hold on a bit
    al = max(al, smoothstep(0.3, 0.75, tex.a) * alive * uSolid * mix(0.3, 0.86, uLight));
    if (uLight > 0.5) rgb = hero(rgb, vUv, uTime);
    gl_FragColor = vec4(rgb * al, al * mix(0.6, 1.0, uLight));`,
    )
  m.blending = THREE.CustomBlending
  m.blendSrc = THREE.OneFactor
  m.blendDst = THREE.OneMinusSrcAlphaFactor
  m.uniforms.uLightDir.value.copy(LIGHT)
  return m
}

// ways to sit: which way it faces, how far it's turned toward you (or away), and how steeply. No two that
// are out at once share one, so they never line up
const POSES = [
  { face: 1, yaw: -0.5, tilt: 0.16 },
  { face: -1, yaw: 0.15, tilt: 0.42 },
  { face: 1, yaw: 0.6, tilt: 0.38 },
  { face: -1, yaw: -0.62, tilt: 0.24 },
  { face: 1, yaw: 0.1, tilt: 0.44 },
  { face: -1, yaw: 0.55, tilt: 0.1 },
]
const NEAR = 64 // how close the pointer gets, in px, before it leaves
const EDGE = 0.92 // of the way to the side of the screen: past this it's out of view

export default function Butterflies({ flowers, openings, lawn, view, count, theme, reduced }) {
  const gltf = useLoader(GLTFLoader, GLB)
  const taken = useRef([]) // the flower each one is on, or heading to, so no two share
  const poses = useRef([]) // and how each one is sitting
  const model = useMemo(() => {
    const find = (name) => gltf.scene.getObjectByName(name)
    const wings = find('wings')
    return { wings: wings.geometry, body: find('butterfly').geometry, map: wings.material.map }
  }, [gltf])
  return Array.from({ length: count }, (_, i) => (
    <Butterfly key={i} id={i} {...{ flowers, openings, lawn, view, theme, reduced, taken, poses, model }} />
  ))
}

function Butterfly({ id, flowers, openings, lawn, view, theme, reduced, taken, poses, model }) {
  const root = useRef()
  const halo = useRef()
  const mats = useMemo(
    () => [wingMaterial(model.map, { layer: 1 }), wingMaterial(model.map, {}), wingMaterial(model.map, { body: 1 })],
    [model],
  )
  const [haze, wings, body] = mats
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats])
  useEffect(() => {
    for (const m of mats) {
      m.uniforms.uLight.value = theme === 'light' ? 1 : 0
      m.uniforms.uGlow.value = GLOW
      m.uniforms.uTime.value = id * 7
    }
    haze.uniforms.uOpacity.value = 0.45
  }, [theme, mats, haze, id])

  const st = useRef(null)
  if (!st.current)
    st.current = {
      on: null, // the flower it's on
      pose: id % POSES.length,
      face: POSES[id % POSES.length].face,
      next: null,
      left: 7 + id * 5, // seconds until it moves to another flower on its own
      mouse: [0, 0],
      k: 0,
      turn: null,
      tilt: 0,
      beat: id * 1.7,
      wing: 1.42,
      fly: 0,
      rest: id * 3.1,
      pos: new THREE.Vector3(),
      last: new THREE.Vector3(),
      path: new THREE.CubicBezierCurve3(),
    }

  const tmp = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, clock, size }, raw) => {
    const s = st.current
    const g = root.current
    const dt = Math.min(raw, 1 / 20)
    const t = clock.elapsedTime
    const at = (i, out) => {
      flowers[i].put(out, reduced ? 8 : t, reduced)
      out.y += (lawn.current?.position.y ?? 0) - 0.14 // feet on the petals
      return out
    }
    const across = (i) => Math.abs(at(i, tmp).project(camera).x)
    const free = (i) => i !== s.on && !taken.current.some((f, n) => n !== id && f === i)
    // behind an opening nearer than it (with room for the wings above the flower)
    const hidden = (i, cam) => {
      const { x, y, z } = at(i, tmp)
      return openings.some(({ at: [wx, wy, wz], w, h }) => {
        if (z + 0.3 > wz) return false
        const k = (cam.z - wz) / (cam.z - z)
        const px = cam.x + (x - cam.x) * k - wx
        const py = cam.y + (y - cam.y) * k - wy
        return Math.abs(px) < w / 2 + 0.35 && py > -h / 2 - 0.8 && py < h / 2 + 0.1
      })
    }
    // a flower you can see that nobody's on, away from the pointer and the others if there's a choice
    const choose = () => {
      const seen = flowers.map((_, i) => i).filter((i) => free(i) && across(i) < EDGE && !hidden(i, camera.position))
      const [mx, my] = s.mouse
      const others = taken.current.filter((f, n) => n !== id && f != null).map((f) => at(f, tmp).project(camera).x)
      const calm = seen.filter((i) => {
        const { x, y } = at(i, tmp).project(camera)
        return Math.hypot(x - mx, y + my) > 0.5 && others.every((o) => (Math.abs(o - x) * size.width) / 2 > 110)
      })
      const from = calm.length ? calm : seen
      return from.length ? from[Math.floor(Math.random() * from.length)] : null
    }
    if (s.on === null) s.on = choose() ?? flowers.findIndex((_, i) => free(i))

    if (!reduced && !s.next) {
      // the pointer moving over it sends it off
      const { mx, my } = view.current
      const moved = Math.hypot(mx - s.mouse[0], my - s.mouse[1]) > 0.0005
      s.mouse = [mx, my]
      at(s.on, tmp).project(camera)
      const away = Math.abs(tmp.x) > 1.15
      const over = Math.hypot((tmp.x - mx) * size.width, (tmp.y + my) * size.height + 44) / 2 < NEAR // its wings, above its feet
      s.left -= dt
      if ((moved && over && s.rest > 0.5) || (away && s.rest > 0.6 + id * 0.5) || s.left < 0) {
        const next = choose()
        s.left = 10 + Math.random() * 14
        if (next !== null) {
          s.next = { on: next }
          s.k = 0
          const { v0, v1, v2, v3 } = s.path
          v0.copy(at(s.on, tmp))
          v3.copy(at(next, tmp))
          const dir = Math.sign(v3.x - v0.x) || 1
          // land a new way, the way it's already flying if it can
          const open = POSES.map((_, i) => i).filter(
            (i) => i !== s.pose && !poses.current.some((p, n) => n !== id && p === i),
          )
          const same = open.filter((i) => POSES[i].face === dir)
          const from = same.length ? same : open
          s.pose = from[Math.floor(Math.random() * from.length)]
          s.nextFace = POSES[s.pose].face
          const far = v0.distanceTo(v3)
          s.trip = 3 + far * 0.6 // floating, not darting
          // up off the flower, then in to land from above and behind
          v1.set(v0.x + dir * (0.4 + far * 0.16), v0.y + 1.4 + far * 0.14, v0.z + 0.6)
          v2.set(v3.x - dir * (0.9 + far * 0.16), v3.y + 0.9 + far * 0.1, v3.z + 0.5)
        }
      }
    }
    poses.current[id] = s.pose
    taken.current[id] = s.next?.on ?? s.on

    let air = 0
    let slope = 0
    if (s.next) {
      s.k = Math.min(1, s.k + dt / s.trip)
      // quick off the mark, slow on the way in
      const e = 1 - (1 - s.k) ** 1.4
      at(s.next.on, s.path.v3) // the flower sways: keep aiming at it
      s.path.getPoint(e, s.pos)
      air = smooth(clamp(s.k / 0.12, 0, 1)) * smooth(clamp((1 - s.k) / 0.2, 0, 1))
      // it floats: each slow downstroke lifts it a little, and it wanders on the air in between
      s.pos.y +=
        air * (Math.sin(s.beat + 2.2) * -0.09 + Math.sin(t * 1.3 + id) * 0.16 + Math.sin(t * 0.7 + id * 2) * 0.12)
      s.pos.x += air * Math.sin(t * 0.9 + id * 3) * 0.14
      const vx = (s.pos.x - s.last.x) / Math.max(dt, 0.004)
      const vy = (s.pos.y - s.last.y) / Math.max(dt, 0.004)
      if (s.k > 0.7) s.face = s.nextFace
      else if (Math.abs(vx) > 0.25) s.face = Math.sign(vx)
      slope = clamp(Math.atan2(vy, Math.abs(vx) + 0.6), -0.5, 0.6) * 0.6
      if (s.k >= 1) Object.assign(s, { on: s.next.on, next: null, rest: 0 })
    } else at(s.on, s.pos)
    s.last.copy(s.pos)

    // which way it faces, and how its body tips: along its path in the air, head up to land, then
    // nearly level on the flower
    const settle = s.next ? smooth(clamp((s.k - 0.84) / 0.16, 0, 1)) : 1
    const { yaw, tilt: sit } = POSES[s.pose]
    const flare = s.next ? smooth(clamp((s.k - 0.7) / 0.2, 0, 1)) * 0.45 : 0
    const tilt = THREE.MathUtils.lerp(slope + 0.18 + flare, sit, settle)
    const turn = s.face > 0 ? 0 : Math.PI
    s.turn = s.turn === null || reduced ? turn : damp(s.turn, turn, 4, dt)
    s.tilt = reduced ? sit : damp(s.tilt, tilt, 4.5, dt)
    // seen a little from above, so both wings show: less once it's folded up
    const open = 1 - settle
    g.position.copy(s.pos)
    g.rotation.set(0, 0, 0)
    g.rotateZ(s.tilt * Math.cos(s.turn))
    g.rotateX(0.42 * open + 0.1)
    g.rotateY(s.turn - (0.3 * open + 0.16) * Math.cos(s.turn) + yaw * settle)

    // wings: the homepage's slow wave in the air, a touch quicker to land. Then they close over its
    // back and open now and then, the way a resting butterfly does
    if (s.next) {
      s.beat += dt * BEAT * (0.92 + 0.35 * flare + 0.16 * Math.sin(t * 0.8 + id))
      s.wing = damp(s.wing, 1.1, 3, dt)
    } else {
      s.rest += dt
      const slow = Math.max(0, Math.sin(s.rest * 0.7 + id)) ** 3 * 0.75
      s.wing = reduced ? 1.3 : damp(s.wing, 1.42 - slow * Math.min(1, s.rest / 3), 4, dt)
    }
    s.fly = reduced ? 0 : damp(s.fly, s.next ? 1 - settle : 0, 6, dt)
    const pulse = reduced ? 1 : 1 + 0.12 * Math.sin(t * 1.1 + id)
    for (const { uniforms: u } of mats) {
      u.uWing.value = s.wing
      u.uPhase.value = s.beat
      u.uFly.value = s.fly
      u.uPulse.value = pulse
      if (!reduced) u.uTime.value = t + id * 7
    }

    // just in front of its own row of grass, and over every opening while it's up in the air
    const order = s.next && s.k > 0.06 && s.k < 0.94 ? Math.max(s.pos.z + 0.6, 1.5) : s.pos.z + 0.3
    halo.current.renderOrder = order - 0.02
    g.children[0].children.forEach((m, i) => (m.renderOrder = order + i * 0.001))
    const px = size.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - s.pos.z))
    // the same size on screen however near its flower is, and never too small to read
    g.scale.setScalar(Math.max((camera.position.z - s.pos.z) / 14, 34 / (px * SPAN)) * (0.95 + (id % 3) * 0.1))
  })

  return (
    <group ref={root}>
      {/* the model lies with its head along -z and its back up: turn the head to +x */}
      <group rotation={[0, -Math.PI / 2, 0]} scale={SCALE}>
        <mesh geometry={model.wings} material={haze} frustumCulled={false} />
        <mesh geometry={model.wings} material={wings} frustumCulled={false} />
        <mesh
          geometry={model.body}
          material={body}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={0.157}
          position={[0, 0.02, 0.41]}
          frustumCulled={false}
        />
      </group>
      <sprite ref={halo} scale={SCALE * 9} position={[0, 0.12, 0]}>
        <spriteMaterial
          map={HALO}
          color={theme === 'light' ? L.glowInner : '#ff9fcb'}
          opacity={theme === 'light' ? 0.4 : 0.16}
          // light: it brightens the sky around her, as the homepage's glow does, instead of tinting it
          blending={theme === 'light' ? THREE.AdditiveBlending : THREE.NormalBlending}
          transparent
          depthWrite={false}
        />
      </sprite>
    </group>
  )
}
