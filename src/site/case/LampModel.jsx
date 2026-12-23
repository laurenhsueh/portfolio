import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { useReducedMotion } from '../hooks/useReducedMotion'

const IMG = '/case-studies/record-player-lamp/'
const START = { yaw: -0.5, pitch: 0.12 }

/** The four records. `slot` is where each one is stored under the turntable (0 is the lowest). */
export const RECORDS = [
  { id: 'butterflies', name: 'Butterflies', color: '#e62cf5', slot: 3 },
  { id: 'fish', name: 'Fish', color: '#12d9ac', slot: 2 },
  { id: 'sun', name: 'Sun', color: '#ffb30f', slot: 1 },
  { id: 'flowers', name: 'Flowers', color: '#ff4f97', slot: 0 },
]

const std = (color, more) => new THREE.MeshLambertMaterial({ color, ...more })
const acrylic = (opacity) =>
  new THREE.MeshLambertMaterial({
    color: '#dfe6f2',
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  })

/** The site's current theme, so the clear acrylic can be drawn dark on light and light on dark. */
function useDark() {
  const read = () => document.documentElement.dataset.theme !== 'light'
  const [dark, setDark] = useState(read)
  useEffect(() => {
    const mo = new MutationObserver(() => setDark(read()))
    mo.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])
  return dark
}

function Lamp({ pick, view, still, dark }) {
  const { scene } = useGLTF(`${IMG}lamp.glb`)
  const art = useTexture(RECORDS.map((r) => `${IMG}records/${r.id}.webp`))
  const turn = useRef()
  const tint = useRef(new THREE.Color(RECORDS[pick].color))
  const now = useRef({ ...START })

  const m = useMemo(() => {
    const edges = []
    const root = scene.clone(true)
    const get = (n) => root.getObjectByName(n)
    const paint = (n, mat) => (get(n).material = mat)
    const record = new THREE.MeshBasicMaterial({ toneMapped: false })
    const cup = std('#ffffff')
    paint('front', acrylic(0.08))
    paint('case', acrylic(0.1))
    paint('cup', cup)
    paint('white', std('#e9e9ec'))
    paint('metal', std('#c3c3cc'))
    paint('glow', new THREE.MeshBasicMaterial({ color: '#fff' }))
    paint('platter', std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 }))
    paint('record', record)
    paint('feet', std('#141418'))
    paint('dark', std('#22222a'))
    paint('green', std('#28a050'))
    paint('wirered', std('#d21e1e'))
    paint('wireblack', std('#1b1b20'))
    RECORDS.forEach((r) =>
      paint(
        `stored${r.slot}`,
        std(r.color, { transparent: true, opacity: 0.8, emissive: r.color, emissiveIntensity: 0.25 }),
      ),
    )
    // cut acrylic catches the light along its edges, which is what makes the box readable in the dark
    for (const n of ['front', 'case']) {
      const o = get(n)
      const line = new THREE.LineBasicMaterial({
        transparent: true,
      })
      edges.push([line, n])
      o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 40), line))
    }
    return { root, get, record, cup, edges }
  }, [scene])

  useMemo(() => art.forEach((t) => (t.anisotropy = 8)), [art])

  useEffect(() => {
    for (const [line, n] of m.edges) {
      line.color.set(dark ? '#f1f4ff' : '#4a4152')
      line.opacity = (n === 'front' ? 0.75 : 0.35) * (dark ? 1 : 0.8)
    }
    for (const n of ['front', 'case']) m.get(n).material.color.set(dark ? '#dfe6f2' : '#b9aec6')
  }, [m, dark])

  const face = useRef()
  const lines = useRef()
  const bulb = useRef()
  const target = useMemo(() => new THREE.Color(RECORDS[pick].color), [pick])

  useEffect(() => {
    // the record that's playing isn't in its slot
    RECORDS.forEach((r, i) => (m.get(`stored${r.slot}`).visible = i !== pick))
  }, [m, pick])

  useFrame((_, dt) => {
    const k = still ? 1 : 1 - Math.exp(-dt * 24)
    now.current.yaw += (view.current.yaw - now.current.yaw) * k
    now.current.pitch += (view.current.pitch - now.current.pitch) * k
    turn.current.rotation.set(now.current.pitch, now.current.yaw, 0)
    tint.current.lerp(target, still ? 1 : 1 - Math.exp(-dt * 6))
    m.record.color.copy(tint.current)
    bulb.current.color.copy(tint.current)
    m.cup.emissive.copy(tint.current).multiplyScalar(0.4)
    // the motor turns 10 times a minute
    if (!still) {
      const a = (dt * Math.PI) / 3
      m.get('record').rotation.z -= a
      face.current.rotation.z -= a
    }
  })

  return (
    <group ref={turn}>
      <group position={[0, -17, 0]}>
        <primitive object={m.root} />
        <group ref={face} position={[0, 22.487, 10.8]}>
          <mesh>
            <circleGeometry args={[8.85, 96]} />
            <meshBasicMaterial
              ref={lines}
              map={art[pick]}
              transparent
              opacity={0.92}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0, 0.01]}>
            <circleGeometry args={[2, 64]} />
            <meshBasicMaterial color="#17121a" />
          </mesh>
        </group>
        {/* the record's color falls on the parts around it */}
        <pointLight ref={bulb} position={[0, 16, 14]} intensity={1100} distance={60} />
      </group>
    </group>
  )
}

/** Lauren's Fusion model of the lamp. Drag or use the arrow keys to turn it; pick a record to change the light. */
export default function LampModel() {
  const reduced = useReducedMotion()
  const dark = useDark()
  const [pick, setPick] = useState(0)
  const [seen, setSeen] = useState(false)
  const box = useRef(null)
  const view = useRef({ ...START })
  const drag = useRef(null)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting))
    io.observe(box.current)
    return () => io.disconnect()
  }, [])

  const move = (x, y) => {
    view.current.yaw += x
    view.current.pitch = Math.min(Math.max(view.current.pitch + y, -0.35), 0.9)
  }
  const onMove = (e) => {
    if (!drag.current) return
    move((e.clientX - drag.current[0]) * 0.009, (e.clientY - drag.current[1]) * 0.006)
    drag.current = [e.clientX, e.clientY]
  }
  const onKey = (e) => {
    const step = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key]
    if (!step) return
    e.preventDefault()
    move(...step)
  }
  const drop = () => (drag.current = null)

  return (
    <figure className="lamp-model">
      <div
        className="lamp-stage"
        data-grab
        ref={box}
        tabIndex={0}
        role="application"
        aria-label="3D model of the lamp. Drag it, or use the arrow keys, to turn it around."
        onPointerDown={(e) => {
          drag.current = [e.clientX, e.clientY]
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={onMove}
        onPointerUp={drop}
        onPointerCancel={drop}
        onKeyDown={onKey}
      >
        <Canvas dpr={[1, 1.5]} frameloop={seen ? 'always' : 'never'} camera={{ position: [0, 0.6, 101], fov: 24 }}>
          <Suspense fallback={null}>
            <Lamp pick={pick} view={view} still={reduced} dark={dark} />
            <ambientLight intensity={1.1} />
            <directionalLight position={[-20, 40, 40]} intensity={1.8} />
          </Suspense>
        </Canvas>
      </div>
      <div className="lamp-picks" role="group" aria-label="Choose a record">
        {RECORDS.map((r, i) => (
          <button key={r.id} type="button" aria-pressed={i === pick} onClick={() => setPick(i)}>
            <span className="lamp-disc" style={{ '--disc': r.color }}>
              <img src={`${IMG}records/${r.id}.webp`} alt="" width="1024" height="1024" />
            </span>
            {r.name}
          </button>
        ))}
      </div>
    </figure>
  )
}
