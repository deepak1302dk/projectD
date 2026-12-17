import * as THREE from 'three'

// Builds the camera and the renderer (the "stage"). Each chamber's room is built separately in room.js.
// Returns the pieces other files need to draw the game.
export function createScene(container) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#111827')

  const camera = new THREE.OrthographicCamera(-8, 8, 8, -8, 0.1, 100)
  const basePosition = new THREE.Vector3(9, 11, 9)
  camera.position.copy(basePosition)
  camera.lookAt(0, 0, 0)

  // A short "arrival" swoop: whenever a chamber opens, the camera starts pulled back
  // further and eases in to its normal framing, instead of just snapping into place.
  const INTRO_DURATION = 0.9 // seconds
  const INTRO_PULLBACK = 1.6 // how much further out the camera starts, as a multiple of its normal distance
  const introStartPosition = basePosition.clone().multiplyScalar(INTRO_PULLBACK)
  let introTime = INTRO_DURATION // counts up from 0 to INTRO_DURATION; already finished once it reaches it

  const cameraRig = {
    // Call this each time a new chamber loads, to play the swoop-in again.
    playIntro() {
      introTime = 0
      camera.position.copy(introStartPosition) // jump to the pulled-back start right away, no flash
      camera.lookAt(0, 0, 0)
    },
    // Call this once a frame (with the frame's delta time) to advance the swoop.
    update(delta) {
      if (introTime >= INTRO_DURATION) return
      introTime = Math.min(INTRO_DURATION, introTime + delta)
      const t = introTime / INTRO_DURATION
      const eased = 1 - Math.pow(1 - t, 3) // ease-out cubic: fast start, gentle finish
      camera.position.lerpVectors(introStartPosition, basePosition, eased)
      camera.lookAt(0, 0, 0)
    },
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  // Soft shadows give the room real depth (the pillars, walls and idol all now
  // cast a shadow), and filmic tone mapping gives the colors a bit more punch
  // and contrast, all without needing any new textures or models.
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.appendChild(renderer.domElement)

  // Keeps the picture the right shape when the window size changes.
  function resize() {
    const width = container.clientWidth
    const height = container.clientHeight
    const aspect = width / height
    // Widened from 12 so the pillars (taller than any wall) fit fully in view.
    const viewHeight = 15

    camera.left = (-viewHeight * aspect) / 2
    camera.right = (viewHeight * aspect) / 2
    camera.top = viewHeight / 2
    camera.bottom = -viewHeight / 2
    camera.updateProjectionMatrix()

    renderer.setSize(width, height)
  }

  window.addEventListener('resize', resize)
  resize()

  cameraRig.playIntro() // the very first chamber gets the swoop-in too

  return { scene, camera, renderer, cameraRig }
}
