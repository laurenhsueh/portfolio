import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/**
 * Fireflies coming up out of the grass, like the motes that come off the homepage's butterfly: each one
 * rises, wanders, blinks and fades, and the pointer's wind carries it. `wind` is the garden's shared
 * GLSL (SkyScene.jsx), and `ground(z)` says how high the grass's roots are at a depth.
 */
const COUNT = 135
const vert = (wind) => /* glsl */ `
  attribute vec4 aSeed; // where in its life, how fast, how big, which way it wanders
  varying float vOn;
  ${wind}
  void main() {
    float life = fract(uTime * (0.035 + 0.04 * aSeed.y) + aSeed.x);
    float k = aSeed.w * 6.2832;
    vec3 p = position;
    p.y += life * (1.2 + 1.9 * aSeed.y);
    p.x += sin(uTime * 0.5 + k) * 0.32 + sin(uTime * 0.23 + k * 3.0) * 0.4;
    vec4 at = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    vec2 s = at.xy / at.w * 0.5 + 0.5;
    vec2 m = (s - uMouse) * vec2(uAspect, 1.0);
    at.xy += uVel * exp(-dot(m, m) * 7.0) * (1.2 + aSeed.z) * 2.0 * at.w;
    gl_Position = at;
    float blink = 0.35 + 0.65 * smoothstep(-0.3, 0.8, sin(uTime * (0.9 + aSeed.z) + k * 5.0));
    vOn = smoothstep(0.0, 0.18, life) * smoothstep(1.0, 0.6, life) * blink;
    gl_PointSize = (17.0 + 21.0 * aSeed.z * aSeed.z) * uRes.y / 900.0 * 12.0 / at.w;
  }`
const frag = /* glsl */ `
  precision highp float;
  varying float vOn;
  uniform float uDark;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float core = smoothstep(0.26, 0.08, r);
    float halo = exp(-r * r * 5.0) * smoothstep(1.0, 0.7, r);
    // light: pure white. Dark: warm, with a bright middle
    vec3 c = mix(vec3(1.0), mix(vec3(1.0, 0.66, 0.55), vec3(1.0, 0.97, 0.86), core), uDark);
    float a = max(core, halo * mix(0.75, 0.6, uDark)) * vOn;
    gl_FragColor = vec4(c * a, a * mix(1.0, 0.25, uDark)); // solid enough to show on the pale sky, light on the dark one
  }`

export default function Fireflies({ shared, wind, ground, order }) {
  const geo = useMemo(() => {
    const at = new Float32Array(COUNT * 3)
    const seed = new Float32Array(COUNT * 4)
    const rnd = (n) => {
      const x = Math.sin(n * 127.1) * 43758.5453
      return x - Math.floor(x)
    }
    for (let i = 0; i < COUNT; i++) {
      const z = -4 + 7.6 * rnd(i + 0.1)
      at.set([(rnd(i + 0.2) - 0.5) * 58, ground(z) + 0.7, z], i * 3)
      seed.set([rnd(i + 0.3), rnd(i + 0.4), rnd(i + 0.5), rnd(i + 0.6)], i * 4)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(at, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4))
    return g
  }, [ground])
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vert(wind),
        fragmentShader: frag,
        uniforms: shared,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      }),
    [shared, wind],
  )
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat])
  return <points geometry={geo} material={mat} renderOrder={order} frustumCulled={false} />
}
