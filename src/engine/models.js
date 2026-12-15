import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// Where each real 3D model lives (inside public/models/), and the short name the
// rest of the game uses for it.
const MODEL_FILES = {
  wall: 'wall.glb',
  pillar: 'pillar.glb',
  havanKund: 'havan-kund.glb',
  cloth: 'cloth.glb',
  grainMound: 'grain-mound.glb',
  vessel: 'vessel.glb',
  snakeRing: 'snake-ring.glb',
  ganesha: 'ganesha.glb',
  hanuman: 'hanuman.glb',
  shaniDev: 'shani-dev.glb',
  shiva: 'shiva.glb',
}

const loader = new GLTFLoader()
const cache = {}

// Shifts a loaded model so its bounding box is centered on the origin in all 3 axes,
// the same way Three.js's own Box/Sphere/Cylinder/Torus geometries are centered.
// This means a model doesn't need to be built perfectly centered in Blender - whatever
// comes out of the export, the game lines it up correctly on its own.
function centerModel(object) {
  const box = new THREE.Box3().setFromObject(object)
  const center = box.getCenter(new THREE.Vector3())
  object.position.sub(center)
  return object
}

function loadOne(key, path) {
  return new Promise((resolve) => {
    loader.load(
      path,
      (gltf) => {
        cache[key] = centerModel(gltf.scene)
        resolve()
      },
      undefined,
      () => {
        // Missing or broken file: just leave it out of the cache. getModel() will
        // return null for it, and callers fall back to their placeholder shape.
        resolve()
      },
    )
  })
}

// Loads every known model up front. Call this once before building any room or
// chamber, and wait for it to finish. Any model that fails to load is simply left
// out, so the game never breaks - it just keeps using today's placeholder shape
// for whichever model didn't load.
// basePath defaults to Vite's BASE_URL, so this finds the files correctly both in
// local dev and once deployed to GitHub Pages under /projectD/.
export function preloadModels(basePath = `${import.meta.env.BASE_URL}models/`) {
  return Promise.all(Object.entries(MODEL_FILES).map(([key, file]) => loadOne(key, basePath + file)))
}

// Returns a fresh, independent copy of a loaded model, or null if it wasn't available.
// Each copy gets its own materials, so tinting one instance never affects another.
export function getModel(key) {
  const template = cache[key]
  if (!template) return null
  const clone = template.clone(true)
  clone.traverse((object) => {
    if (object.isMesh && object.material) {
      object.material = object.material.clone()
    }
  })
  return clone
}

// Applies a flat color (and optional glow) to every mesh in a model, the same way
// the game already tints its placeholder shapes.
export function tintModel(model, color, emissive, emissiveIntensity = 0.35) {
  model.traverse((object) => {
    if (object.isMesh && object.material) {
      object.material.color.set(color)
      if (emissive !== undefined) {
        object.material.emissive = new THREE.Color(emissive)
        object.material.emissiveIntensity = emissiveIntensity
      }
    }
  })
}

// Scales a model's HEIGHT ONLY so it matches targetHeight, leaving its footprint
// (X/Z size) exactly as built in Blender. Scaling every axis together would blow up
// a model's width and depth whenever its natural height is much smaller than the
// target (e.g. a short, wide Havan Kund stretched to a taller target height would
// otherwise also get much wider), making it visually bigger than its actual
// collision box or footprint on the floor.
export function fitModelHeight(model, targetHeight) {
  if (!targetHeight) return
  const box = new THREE.Box3().setFromObject(model)
  const naturalHeight = box.max.y - box.min.y
  if (naturalHeight > 0) {
    model.scale.y *= targetHeight / naturalHeight
  }
}
