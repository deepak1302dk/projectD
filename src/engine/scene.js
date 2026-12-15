import * as THREE from 'three'

// Builds the camera and the renderer (the "stage"). Each chamber's room is built separately in room.js.
// Returns the pieces other files need to draw the game.
export function createScene(container) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#111827')

  const camera = new THREE.OrthographicCamera(-8, 8, 8, -8, 0.1, 100)
  camera.position.set(9, 11, 9)
  camera.lookAt(0, 0, 0)

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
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

  return { scene, camera, renderer }
}
