import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// Poly Haven plant scans (CC0, polyhaven.com): realistic but light, 3k–17k triangles each, with
// 1k textures. Files live in public/concepts/plants/<id>/.
export const PLANT_IDS = [
  'fern_02',
  'anthurium_botany_01',
  'calathea_orbifolia_01',
  'shrub_03',
  'shrub_sorrel_01',
  'weed_plant_02',
]
export const plantUrl = (id) => `/concepts/plants/${id}/${id}_1k.gltf`
export { GLTFLoader }

/** Height of a loaded plant scene (model units) and its footprint centre, for placing it. */
export function measure(scene) {
  const box = new THREE.Box3().setFromObject(scene)
  const c = box.getCenter(new THREE.Vector3())
  return { h: box.max.y - box.min.y, minY: box.min.y, cx: c.x, cz: c.z }
}
