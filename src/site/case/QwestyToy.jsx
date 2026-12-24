import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { useReducedMotion } from '../hooks/useReducedMotion'

const IMG = '/case-studies/qwesty/'
const SCREENS = ['hello', 'story', 'tasks', 'photo', 'wish', 'ball'].map((n) => `${IMG}screen-${n}.webp`)
const UNIT = 20 // the model is 15 cm tall in meters; this makes it about 3 units

// One pose per caption in Qwesty.jsx. `look` is the spot on the toy (model units) that sits in the
// middle of the stage, so zooming in lands on the part being described.
const POSES = [
  { look: [0, 0.008], rot: [0.05, -0.35, -0.14], zoom: 0.86, screen: 0 },
  { look: [0, 0.018], rot: [0, 0.14, 0.04], zoom: 1.12, screen: 1 },
  { look: [0, 0.02], rot: [-0.04, -0.12, -0.03], zoom: 1.16, screen: 2 },
  { look: [0, 0.016], rot: [0.02, 0.1, 0.02], zoom: 1.16, screen: 3 },
  { look: [0, 0.016], rot: [0.06, 0.38, 0.12], zoom: 1.1, screen: 4 },
  { look: [0, 0.012], rot: [0, Math.PI * 2 - 0.15, -0.06], zoom: 1.05, screen: 5 },
  { look: [0, 0.008], rot: [0.05, Math.PI * 2 + 0.3, 0.12], zoom: 0.86, screen: 0 },
]
const PHOTO = 3 // the pose where the toy takes a picture
const ease = (t) => t * t * (3 - 2 * t)

/** The front of the screen part: its centre and tilt, read off the model so the picture sits right on it. */
function screenPlane(geometry) {
  const { position: p, normal: n } = geometry.attributes
  const at = new THREE.Vector3()
  const dir = new THREE.Vector3()
  let count = 0
  let r = 0
  for (let i = 0; i < p.count; i++) {
    if (n.getZ(i) < 0.9) continue
    at.add(new THREE.Vector3().fromBufferAttribute(p, i))
    dir.add(new THREE.Vector3().fromBufferAttribute(n, i))
    count++
  }
  at.divideScalar(count)
  dir.normalize()
  for (let i = 0; i < p.count; i++) if (n.getZ(i) >= 0.9) r = Math.max(r, Math.abs(p.getX(i) - at.x))
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox
  // vertices bunch up unevenly, so take the middle of the box for x and y
  const cx = (min.x + max.x) / 2
  const cy = (min.y + max.y) / 2
  at.z -= ((cx - at.x) * dir.x + (cy - at.y) * dir.y) / dir.z
  at.x = cx
  at.y = cy
  return {
    position: at.addScaledVector(dir, 0.0004),
    quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir),
    radius: r,
  }
}

function Toy({ progress, still }) {
  const { scene } = useGLTF(`${IMG}qwesty-toy.glb`)
  const maps = useTexture(SCREENS)
  const spin = useRef()
  const face = useRef()
  const now = useRef(null)
  const flash = useRef(0)
  const shotTaken = useRef(false)

  const { model, plane } = useMemo(() => {
    const m = scene.clone(true)
    let glass
    m.traverse((o) => {
      // the screen is the simplest of the four parts (369 points)
      if (o.isMesh && (!glass || o.geometry.attributes.position.count < glass.geometry.attributes.position.count))
        glass = o
    })
    // from behind you see this same part, so it gets the body's cream instead of a dark glass
    glass.material = new THREE.MeshStandardMaterial({ color: '#fbf6ec', roughness: 0.8 })
    return { model: m, plane: screenPlane(glass.geometry) }
  }, [scene])

  useMemo(() => {
    maps.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      t.needsUpdate = true
    })
  }, [maps])

  useFrame(({ viewport }, dt) => {
    const raw = Math.min(Math.max(progress.current, 0), POSES.length - 1)
    // hold each pose for a while, then move: the text gets read while the toy is still
    const i = Math.min(Math.floor(raw), POSES.length - 2)
    const t = still ? Math.round(raw - i) : ease(Math.min(Math.max((raw - i - 0.2) / 0.6, 0), 1))
    const [a, b] = [POSES[i], POSES[i + 1]]
    const mix = (x, y) => x + (y - x) * t
    const want = [
      mix(a.look[0], b.look[0]),
      mix(a.look[1], b.look[1]),
      ...a.rot.map((r, k) => mix(r, b.rot[k])),
      mix(a.zoom, b.zoom),
    ]
    if (!now.current || still) now.current = want
    else {
      const k = 1 - Math.exp(-dt * 9)
      now.current = now.current.map((v, j) => v + (want[j] - v) * k)
    }
    const [lx, ly, rx, ry, rz, zoom] = now.current
    const s = zoom * UNIT * Math.min(1, viewport.width / 2.6, viewport.height / 3.7)
    const g = spin.current
    g.rotation.set(rx, ry, rz)
    g.scale.setScalar(s)
    g.position.set(-lx, -ly, 0).applyEuler(g.rotation).multiplyScalar(s)
    const shot = maps[t < 0.5 ? a.screen : b.screen]
    if (face.current.map !== shot) {
      face.current.map = shot
      face.current.needsUpdate = true
    }
    // the camera goes off once as the pose settles: the picture blows out to white, then clears by itself
    const inShot = raw > PHOTO - 0.15 && raw < PHOTO + 0.5
    if (inShot && !shotTaken.current && !still) flash.current = 1
    shotTaken.current = inShot
    flash.current *= Math.exp(-dt * 6)
    face.current.color.setScalar(1 + flash.current * 6)
  })

  return (
    <group ref={spin}>
      <primitive object={model} />
      <mesh position={plane.position} quaternion={plane.quaternion}>
        <circleGeometry args={[plane.radius * 1.03, 72]} />
        <meshBasicMaterial ref={face} map={maps[0]} toneMapped={false} />
      </mesh>
    </group>
  )
}

/** 0 to 1 as v goes from a to b. */
const ramp = (v, a, b) => ease(Math.min(Math.max((v - a) / (b - a), 0), 1))

/** The real Qwesty model. The scene stays put while the page scrolls through its track, and scrolling plays it. */
export default function QwestyToy({ trackRef }) {
  const reduced = useReducedMotion()
  const progress = useRef(0)
  const box = useRef(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const stage = box.current.closest('.qw-stage')
    const read = () => {
      const track = trackRef.current
      if (!track) return
      const last = POSES.length - 1
      const gone = parseFloat(getComputedStyle(stage).top) - track.getBoundingClientRect().top
      const done = Math.min(Math.max(gone / (track.offsetHeight - stage.offsetHeight), 0), 1)
      // a little extra at both ends: the toy sits alone first, and the summary can be read before the page moves on
      const p = done * (last + 1) - 0.6
      progress.current = p
      stage.dataset.step = Math.round(Math.min(Math.max(p, 0), last))
      stage.style.setProperty('--at', ramp(p, -0.6, last)) // how far through the story, for the scroll cue
      // the parent's message slides in, then goes into the toy; a notification comes back out (case-study.css)
      stage.style.setProperty('--come', ramp(p, -0.5, -0.1))
      stage.style.setProperty('--go', ramp(p, 0.2, 0.55))
      stage.style.setProperty('--back', ramp(p, last - 1.15, last - 0.85))
    }
    read()
    addEventListener('scroll', read, { passive: true })
    addEventListener('resize', read)
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting))
    io.observe(box.current)
    return () => {
      removeEventListener('scroll', read)
      removeEventListener('resize', read)
      io.disconnect()
    }
  }, [trackRef])

  return (
    <div
      className="qw-canvas"
      ref={box}
      role="img"
      aria-label="A 3D model of Qwesty, a blue and white magnifying glass toy with a round screen and orange buttons"
    >
      <Canvas flat dpr={[1, 2]} frameloop={seen ? 'always' : 'never'} camera={{ position: [0, 0, 9], fov: 24 }}>
        <Suspense fallback={null}>
          <Toy progress={progress} still={reduced} />
          {/* a window on the left and a warm bounce from below, like the product renders */}
          <Environment resolution={256} frames={1}>
            <color attach="background" args={['#dfd8cc']} />
            <Lightformer form="rect" intensity={5} position={[-4, 3, 4]} scale={[3, 5, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={3} position={[5, 1, 3]} scale={[2, 5, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={2.5} position={[0, 2, -6]} scale={[7, 5, 1]} target={[0, 0, 0]} />
            <Lightformer
              form="rect"
              color="#f0c25a"
              intensity={1.2}
              position={[0, -5, 1]}
              scale={[8, 6, 1]}
              target={[0, 0, 0]}
            />
          </Environment>
          <directionalLight position={[-3, 4, 5]} intensity={0.7} />
        </Suspense>
      </Canvas>
    </div>
  )
}
