import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
// three's own loader (not drei's useGLTF), so the home page doesn't pull in three-stdlib
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { precompute, evaluateWings, NODE_DEFAULTS, SCENE } from '../../three/wingMath'
import { createApparitionMaterial } from '../../three/apparitionMaterial'
import { createHaloTexture } from '../../three/wingMaterial'
import { SmokeSystem, findEmitters } from '../../three/Smoke'
import { lerp } from './math'

// The hero's ghost "apparition" butterfly (the same model, material, halo and smoke as the butterfly lab).
// Bloom.jsx moves it every frame.
const GLB = '/butterflybaked.glb'
// flying: it flaps harder, pitches forward, and its path bobs on each
// wingbeat and weaves a little, the way butterflies fly, rather than gliding on rails
const FLIGHT_FLAP = 1.3 // extra flap rate at full speed
const FLIGHT_BOB = 0.05 // bob per wingbeat, × the span
const FLIGHT_WEAVE = 0.03 // slow side-to-side weave, × the span
const FLIGHT_PITCH = 0.3
const FOV = 30
const CAM_Z = 10
export const CAMERA = { fov: FOV, position: [0, 0, CAM_Z], near: 0.1, far: 50 } // for the canvas hosting Flyers
const LOOK = { glow: 0.3, halo: 1, smoke: 0.1 }
const VIEW_H = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2))
const KEY_LIGHT = new THREE.Vector3(3, 5, 6).normalize()
const HALO_TEX = typeof document !== 'undefined' ? createHaloTexture() : null
const _v = new THREE.Vector3()
const FIELD_CACHE = new WeakMap() // gltf → precomputed wing field

/**
 * One butterfly, placed every frame by `drive(t, dt)` → { at ([x, y] canvas fractions), span
 * (wingspan × min(w, 1.3 h)), rot (resting rotation; head = +Y), flying (0..1, how fast it's travelling),
 * haloGain (overrides the prop for this frame) }.
 * `theme` 'light' switches to the iridescent pink-glass look.
 */
export function Flyer({ drive, reduced, flapRate = 0.55, smokeAmount = LOOK.smoke, haloGain = 1, theme = 'dark' }) {
  const gltf = useLoader(GLTFLoader, GLB)
  const { size, gl } = useThree()

  const { root, wings, mats, smoke } = useMemo(() => {
    const root = gltf.scene.clone(true)
    let wings = null
    let body = null
    root.traverse((o) => {
      if (!o.isMesh) return
      if (o.name === 'wings') wings = o
      else if (o.name === 'butterfly') body = o
    })
    const map = (wings || body)?.material.map ?? null
    const mats = {
      wing: createApparitionMaterial(map, { layer: 0 }),
      body: createApparitionMaterial(map, { layer: 0, body: 1 }),
      haze: createApparitionMaterial(map, { layer: 1 }),
    }
    if (wings) {
      wings.geometry = wings.geometry.clone()
      wings.frustumCulled = false
      wings.material = mats.wing
      const haze = new THREE.Mesh(wings.geometry, mats.haze)
      haze.frustumCulled = false
      haze.renderOrder = -1
      wings.add(haze)
    }
    if (body) body.material = mats.body
    for (const [m, op] of [
      [mats.wing, 1],
      [mats.body, 1],
      [mats.haze, 0.8],
    ]) {
      m.uniforms.uIri.value = 1
      m.uniforms.uGlow.value = LOOK.glow * 1.15
      m.userData.op = op
    }
    const smoke = wings && map?.image ? new SmokeSystem(findEmitters(wings.geometry, map.image)) : null
    return { root, wings, mats, smoke }
  }, [gltf])

  const halo = useMemo(() => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: HALO_TEX, transparent: true, depthWrite: false, color: '#ffc4df' }),
    )
    sp.renderOrder = -2
    const hm = sp.material
    // pure additive light that leaves the canvas alpha alone
    hm.blending = THREE.CustomBlending
    hm.blendEquation = THREE.AddEquation
    hm.blendSrc = THREE.SrcAlphaFactor
    hm.blendDst = THREE.OneFactor
    hm.blendSrcAlpha = THREE.ZeroFactor
    hm.blendDstAlpha = THREE.OneFactor
    return sp
  }, [])

  // theme: additive ghost on dark, pink glass with normal blending on light
  useEffect(() => {
    const light = theme === 'light'
    for (const m of [mats.wing, mats.body, mats.haze]) {
      m.uniforms.uLight.value = light ? 1 : 0
      m.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending
      m.needsUpdate = true
    }
    smoke?.setLook('apparition', light ? 'light' : 'dark')
    const hm = halo.material
    if (light) hm.blending = THREE.NormalBlending
    else {
      hm.blending = THREE.CustomBlending
      hm.blendEquation = THREE.AddEquation
      hm.blendSrc = THREE.SrcAlphaFactor
      hm.blendDst = THREE.OneFactor
      hm.blendSrcAlpha = THREE.ZeroFactor
      hm.blendDstAlpha = THREE.OneFactor
    }
    hm.color.set(light ? '#f4a3ca' : '#ffc4df') // light: a deeper pink, so the glow reads on the pale page
    hm.userData.size = light ? 6 : 9
    hm.needsUpdate = true
  }, [theme, mats, smoke, halo])

  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => m.dispose())
      wings?.geometry.dispose()
      smoke?.dispose()
      halo.material.dispose()
    },
    [mats, wings, smoke, halo],
  )

  // the rest-pose field depends only on the model, so every butterfly shares one
  const field = useMemo(() => {
    if (!wings) return null
    let f = FIELD_CACHE.get(gltf)
    if (!f)
      FIELD_CACHE.set(
        gltf,
        (f = precompute(Float32Array.from(wings.geometry.attributes.position.array), NODE_DEFAULTS)),
      )
    return f
  }, [gltf, wings])
  const st = useMemo(
    () => ({
      t: 0,
      frame: SCENE.frameStart,
      params: { ...NODE_DEFAULTS },
      tick: 0,
      fly: 0,
      warm: false,
    }),
    [],
  )
  const mainRef = useRef() // position
  const poseRef = useRef() // the body's pose + scale
  useFrame(({ camera, scene }, rawDt) => {
    const g = mainRef.current
    if (!g || !wings || !field) return
    const dt = Math.min(rawDt, 1 / 20)
    const motion = reduced ? 0 : 1
    st.t += dt
    const t = st.t
    const drv = drive(t, dt)
    const rest = drv.rot
    st.fly = reduced ? 0 : lerp(st.fly, drv.flying, 1 - Math.exp(-dt * 5))
    const fly = st.fly

    const h = VIEW_H
    const w = h * (size.width / size.height)
    const spanPx = drv.span * Math.min(size.width, size.height * 1.3)
    const toWorld = (fx, fy) => [(fx - 0.5) * w, (0.5 - fy) * h]
    const scale = ((spanPx / size.height) * h) / 5 // the model is ~5 units wide

    // a slow hover
    const dx = (Math.sin(t * 0.496) * 0.015 * motion * spanPx) / size.width
    const dy = (Math.sin(t * 0.8) * 0.02 * motion * spanPx) / size.height
    // in flight: a lift on every downstroke (the flap's own phase) and a slow weave
    const beat = st.frame / NODE_DEFAULTS.frameDivisor
    const fdx = Math.sin(t * 2.3) * FLIGHT_WEAVE * fly * motion
    const fdy = -Math.cos(beat) * FLIGHT_BOB * fly * motion
    const [x, y] = toWorld(drv.at[0] + dx + (fdx * spanPx) / size.width, drv.at[1] + dy + (fdy * spanPx) / size.height)
    g.position.set(x, y, 0)
    poseRef.current.rotation.set(
      rest[0] + Math.sin(t * 0.31) * 0.03 * motion + FLIGHT_PITCH * fly,
      rest[1] + Math.sin(t * 0.23 + 1.7) * 0.07 * motion,
      rest[2] + Math.sin(t * 0.27 + 0.9) * 0.05 * motion,
    )
    poseRef.current.scale.setScalar(scale)
    // compile every shader once up front (wings, body, halo, smoke), while nothing is on screen,
    // so it doesn't hitch the first time this butterfly appears
    if (!st.warm) {
      st.warm = true
      gl.compile(scene, camera)
    }
    g.updateWorldMatrix(true, true)

    halo.position.set(x, y, -0.6)
    halo.scale.setScalar(scale * halo.material.userData.size)

    st.frame += dt * SCENE.fps * flapRate * motion * (1 + FLIGHT_FLAP * fly)
    const pos = wings.geometry.attributes.position
    evaluateWings(field, st.frame, st.params, pos.array)
    pos.needsUpdate = true
    if (st.tick++ % 2 === 0) wings.geometry.computeVertexNormals()
    smoke?.update(reduced ? 0 : dt, wings, {
      amount: smokeAmount,
      life: 3.2,
      burst: 0,
      pixelRatio: gl.getPixelRatio(),
    })

    _v.copy(KEY_LIGHT).transformDirection(camera.matrixWorldInverse)
    const pulse = 1 + 0.12 * Math.sin(t * 1.1) + 0.05 * Math.sin(t * 2.7 + 1)
    for (const m of [mats.wing, mats.body, mats.haze]) {
      const u = m.uniforms
      u.uLightDir.value.copy(_v)
      u.uTime.value = t
      u.uPulse.value = pulse
      u.uOpacity.value = m.userData.op
    }
    halo.material.opacity = LOOK.halo * 0.3 * pulse * (drv.haloGain ?? haloGain)
  })

  return (
    <>
      <primitive object={halo} />
      <group ref={mainRef}>
        <group ref={poseRef}>
          <primitive object={root} />
        </group>
      </group>
      {smoke && <primitive object={smoke.group} />}
    </>
  )
}

useLoader.preload(GLTFLoader, GLB)
