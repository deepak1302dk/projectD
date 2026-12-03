import * as THREE from 'three'

const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']

// Creates the green placeholder player and puts it in the room.
export function createPlayer(scene) {
  const player = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.9, 0.65),
    new THREE.MeshStandardMaterial({ color: '#45c486' }),
  )
  player.position.set(-2, 0.45, 0)
  scene.add(player)
  return player
}

// Listens to the keyboard. Movement keys are remembered in the returned set.
// Pressing E calls onInteract.
export function createInput(onInteract) {
  const keys = new Set()

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase()

    if (key === 'e') {
      onInteract()
      return
    }

    if (MOVE_KEYS.includes(key)) {
      event.preventDefault()
      keys.add(key)
    }
  })

  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase())
  })

  return keys
}

// Moves the player for one frame. Stays inside the walls and cannot walk through the blocker (the altar).
export function movePlayer(player, keys, delta, blocker) {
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
    Math.abs(nextX - blocker.position.x) < collisionHalfSize &&
    Math.abs(player.position.z - blocker.position.z) < collisionHalfSize

  if (!blocksX) {
    player.position.x = nextX
  }

  const nextZ = THREE.MathUtils.clamp(
    player.position.z + moveZ * speed,
    -3.8,
    3.8,
  )

  const blocksZ =
    Math.abs(player.position.x - blocker.position.x) < collisionHalfSize &&
    Math.abs(nextZ - blocker.position.z) < collisionHalfSize

  if (!blocksZ) {
    player.position.z = nextZ
  }
}