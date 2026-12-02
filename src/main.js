import './style.css'
import * as THREE from 'three'

document.querySelector('#app').innerHTML = `
  <main class="game">
    <h1>Aja Doshanirvarana</h1>
    <p>Move with WASD or the arrow keys</p>
    <p id="inventory">Inventory: empty</p>
    <p id="interactionPrompt"></p>
    <div id="scene"></div>
  </main>
`

const container = document.querySelector('#scene')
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

// Add a simple altar in the middle of the room.
const altar = new THREE.Mesh(
  new THREE.BoxGeometry(1.5, 0.5, 1.5),
  new THREE.MeshStandardMaterial({ color: '#9b4d2e' }),
)
altar.position.set(0, 0.25, 0)
scene.add(altar)

const portal = new THREE.Mesh(
  new THREE.TorusGeometry(0.7, 0.12, 12, 32),
  new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0c4a6e',
    emissiveIntensity: 1.5,
  }),
)
portal.position.set(3, 0.9, 3)
portal.visible = false
scene.add(portal)

// The player is a placeholder for now.
const player = new THREE.Mesh(
  new THREE.BoxGeometry(0.65, 0.9, 0.65),
  new THREE.MeshStandardMaterial({ color: '#45c486' }),
)
player.position.set(-2, 0.45, 0)
scene.add(player)

const samagri = new THREE.Mesh(
  new THREE.SphereGeometry(0.35, 16, 16),
  new THREE.MeshStandardMaterial({ color: '#facc15' }),
)
samagri.position.set(2, 0.35, 0)
scene.add(samagri)

let hasSamagri = false
let samagriCollected = false
let altarCleared = false
let roomCompleted = false
const inventory = document.querySelector('#inventory')
const interactionPrompt = document.querySelector('#interactionPrompt')

const keys = new Set()

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase()
   if (key === 'e') {
  const itemDistance = hasSamagri
  ? Infinity
  : player.position.distanceTo(samagri.position)

  const altarDistance = player.position.distanceTo(altar.position)
  const portalDistance = player.position.distanceTo(portal.position)

  if (!samagriCollected && itemDistance < 1.3) {
    hasSamagri = true
    samagriCollected = true
    scene.remove(samagri)
    inventory.textContent = 'Inventory: 1 samagri'
    return
  } else if (hasSamagri && !altarCleared && altarDistance < 1.6) {
    hasSamagri = false
    altarCleared = true
    altar.material.color.set('#22c55e')
    portal.visible = true
    inventory.textContent = 'Altar cleared! Exit portal unlocked.'
  } else if (altarCleared && !roomCompleted && portalDistance < 1.5) {
    roomCompleted = true
    inventory.textContent = 'Room complete!'
  }
}
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
    event.preventDefault()
    keys.add(key)
  }
})

window.addEventListener('keyup', (event) => {
  keys.delete(event.key.toLowerCase())
})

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

let previousTime = 0

function animate(time) {
  requestAnimationFrame(animate)

  const delta = Math.min((time - previousTime) / 1000, 0.05)
  previousTime = time

const speed = 3 * delta
const moveX =
  (keys.has('d') || keys.has('arrowright') ? 1 : 0) -
  (keys.has('a') || keys.has('arrowleft') ? 1 : 0)
const moveZ =
  (keys.has('s') || keys.has('arrowdown') ? 1 : 0) -
  (keys.has('w') || keys.has('arrowup') ? 1 : 0)

const collisionHalfSize = 1.1

const nextX = THREE.MathUtils.clamp(
  player.position.x + moveX * speed,
  -3.8,
  3.8,
)

const blocksX =
  Math.abs(nextX - altar.position.x) < collisionHalfSize &&
  Math.abs(player.position.z - altar.position.z) < collisionHalfSize

if (!blocksX) {
  player.position.x = nextX
}

const nextZ = THREE.MathUtils.clamp(
  player.position.z + moveZ * speed,
  -3.8,
  3.8,
)

const blocksZ =
  Math.abs(player.position.x - altar.position.x) < collisionHalfSize &&
  Math.abs(nextZ - altar.position.z) < collisionHalfSize

if (!blocksZ) {
  player.position.z = nextZ
}

  const itemDistance = hasSamagri
    ? Infinity
    : player.position.distanceTo(samagri.position)

  const altarDistance = player.position.distanceTo(altar.position)
  const portalDistance = player.position.distanceTo(portal.position)

  if (!samagriCollected && itemDistance < 1.3) {
    interactionPrompt.textContent = 'Press E to pick up the samagri'
  } else if (hasSamagri && !altarCleared && altarDistance < 1.6) {
    interactionPrompt.textContent = 'Press E to place the samagri at the altar'
  } else if (altarCleared && !roomCompleted && portalDistance < 1.5) {
    interactionPrompt.textContent = 'Press E to complete the room'
  } else {
    interactionPrompt.textContent = ''
  }

  renderer.render(scene, camera)
}

requestAnimationFrame(animate)