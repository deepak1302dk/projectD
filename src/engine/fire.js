import * as THREE from 'three'

// A small flickering fire above the Havan Kund: a handful of glowing particles
// drifting upward and a soft point light, all generated in code (no image files needed).

const PARTICLE_COUNT = 28
const FLAME_HEIGHT = 0.6
const FLAME_RADIUS = 0.16
const PARTICLE_SIZE = 0.3

let sharedTexture = null

// Draws a soft round glow once and reuses it for every flame in the game.
// (Returns null in environments with no document/canvas, such as the test suite;
// the particles still work fine without it, just as plain glowing dots.)
function getGlowTexture() {
  if (sharedTexture !== null) return sharedTexture
  if (typeof document === 'undefined') return null

  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.4, 'rgba(255,200,80,0.8)')
  gradient.addColorStop(1, 'rgba(255,120,20,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)

  sharedTexture = new THREE.CanvasTexture(canvas)
  return sharedTexture
}

// Creates one fire above `position` (the top of a Havan Kund) and adds it to group.
// Returns { update(delta), dispose() }.
export function createFire(group, position) {
  const particleGroup = new THREE.Group()
  particleGroup.position.copy(position)
  // Lift the flame a hair above the surface it sits on (the Havan Kund's top face is
  // exactly this height). Sitting flush with it caused "z-fighting" - the flame and
  // the solid kund surface are at the exact same depth, so some phones/GPUs would
  // render a sliver of the kund in front of the flame instead of behind it, making
  // the flame look like it was peeking out underneath. A small gap plus always
  // drawing the flame last (below) fixes it everywhere, not just on the devices
  // we happened to test.
  particleGroup.position.y += 0.02
  group.add(particleGroup)

  const positions = new Float32Array(PARTICLE_COUNT * 3)
  const seeds = new Float32Array(PARTICLE_COUNT) // each particle's own rise speed/offset

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    seeds[i] = Math.random()
    positions[i * 3] = 0
    positions[i * 3 + 1] = seeds[i] * FLAME_HEIGHT
    positions[i * 3 + 2] = 0
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

  const material = new THREE.PointsMaterial({
    map: getGlowTexture(),
    size: PARTICLE_SIZE,
    transparent: true,
    opacity: 0.9,
    color: '#ffb347',
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    sizeAttenuation: true,
  })

  const points = new THREE.Points(geometry, material)
  // Always draw the flame after (on top of) the kund and idol, instead of relying on
  // depth-buffer comparisons that can go either way when two surfaces sit this close.
  points.renderOrder = 999
  particleGroup.add(points)

  // A bigger, brighter glow at the base of the flame, so it reads clearly from the
  // game's distant isometric camera, with the rising particles above giving it life.
  const glowTexture = getGlowTexture()
  const coreMaterial = new THREE.SpriteMaterial({
    map: glowTexture,
    color: '#ff9d3f',
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  })
  const core = new THREE.Sprite(coreMaterial)
  core.renderOrder = 999
  core.scale.set(0.75, 0.75, 1)
  core.position.set(0, 0.1, 0)
  particleGroup.add(core)

  const flameLight = new THREE.PointLight('#ff8c3a', 1.8, 3.6, 2)
  flameLight.position.set(0, 0.25, 0)
  particleGroup.add(flameLight)

  let age = 0

  function update(delta) {
    age += delta
    const positionAttribute = geometry.attributes.position

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // Each particle rises from 0 to FLAME_HEIGHT, at its own pace, then loops back to the base.
      const t = (age * (0.6 + seeds[i] * 0.5) + seeds[i]) % 1
      const wobble = Math.sin(age * 4 + i) * FLAME_RADIUS * (1 - t) * 0.5
      positionAttribute.setX(i, wobble)
      positionAttribute.setY(i, t * FLAME_HEIGHT)
      positionAttribute.setZ(i, Math.cos(age * 3 + i) * FLAME_RADIUS * (1 - t) * 0.5)
    }
    positionAttribute.needsUpdate = true

    // Flicker the light, the core glow and the particles a little each frame.
    const flicker = 0.85 + Math.sin(age * 17) * 0.1 + Math.sin(age * 29) * 0.05
    flameLight.intensity = 1.8 * flicker
    material.opacity = 0.75 + flicker * 0.2
    coreMaterial.opacity = 0.8 + flicker * 0.15
    const coreScale = 0.68 + flicker * 0.14
    core.scale.set(coreScale, coreScale, 1)
  }

  function dispose() {
    group.remove(particleGroup)
    geometry.dispose()
    material.dispose()
    coreMaterial.dispose()
  }

  return { update, dispose }
}
