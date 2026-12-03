import * as THREE from 'three'

// Builds the camera, lights, renderer, tiled floor and walls.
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

  scene.add(new THREE.HemisphereLight(0xffffff, 0x394150, 2))

  const sunlight = new THREE.DirectionalLight(0xffffff, 2)
  sunlight.position.set(5, 10, 5)
  scene.add(sunlight)

  // Build a 9-by-9 tiled floor.
  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      const tile = new THREE.Mesh(
        new THREE.BoxGeometry(0.98, 0.15, 0.98),
        new THREE.MeshStandardMaterial({
          color: (x + z) % 2 === 0 ? '#b9a989' : '#9d8c6b',
        }),
      )
      tile.position.set(x, -0.075, z)
      scene.add(tile)
    }
  }

  const wallMaterial = new THREE.MeshStandardMaterial({ color: '#806b50' })

  const walls = [
    { size: [9.3, 1.2, 0.3], position: [0, 0.6, -4.5] },
    { size: [9.3, 1.2, 0.3], position: [0, 0.6, 4.5] },
    { size: [0.3, 1.2, 9], position: [-4.5, 0.6, 0] },
    { size: [0.3, 1.2, 9], position: [4.5, 0.6, 0] },
  ]

  for (const wall of walls) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(...wall.size),
      wallMaterial,
    )
    mesh.position.set(...wall.position)
    scene.add(mesh)
  }

  // Keeps the picture the right shape when the window size changes.
  function resize() {
    const width = container.clientWidth
    const height = container.clientHeight
    const aspect = width / height
    const viewHeight = 12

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