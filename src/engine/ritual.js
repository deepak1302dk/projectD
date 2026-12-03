import * as THREE from 'three'

// Builds the altar, the exit portal and the samagri item, and runs the ritual steps:
// pick up the samagri, place it on the altar, step into the portal.
export function createRitual(scene, hud) {
  // The altar in the middle of the room.
  const altar = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.5, 1.5),
    new THREE.MeshStandardMaterial({ color: '#9b4d2e' }),
  )
  altar.position.set(0, 0.25, 0)
  scene.add(altar)

  // The exit portal. It stays hidden until the altar is cleared.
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

  // The samagri (ritual item) the player picks up.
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

  // Works out which action (if any) the player can do right now.
  function currentAction(playerPosition) {
    const itemDistance = hasSamagri
      ? Infinity
      : playerPosition.distanceTo(samagri.position)
    const altarDistance = playerPosition.distanceTo(altar.position)
    const portalDistance = playerPosition.distanceTo(portal.position)

    if (!samagriCollected && itemDistance < 1.3) return 'pickup'
    if (hasSamagri && !altarCleared && altarDistance < 1.6) return 'place'
    if (altarCleared && !roomCompleted && portalDistance < 1.5) return 'complete'
    return null
  }

  // Called when the player presses E.
  function interact(playerPosition) {
    const action = currentAction(playerPosition)

    if (action === 'pickup') {
      hasSamagri = true
      samagriCollected = true
      scene.remove(samagri)
      hud.setInventory('Inventory: 1 samagri')
    } else if (action === 'place') {
      hasSamagri = false
      altarCleared = true
      altar.material.color.set('#22c55e')
      portal.visible = true
      hud.setInventory('Altar cleared! Exit portal unlocked.')
    } else if (action === 'complete') {
      roomCompleted = true
      hud.setInventory('Room complete!')
    }
  }

  // The "Press E ..." message to show for the player's current position.
  function getPrompt(playerPosition) {
    const action = currentAction(playerPosition)

    if (action === 'pickup') return 'Press E to pick up the samagri'
    if (action === 'place') return 'Press E to place the samagri at the altar'
    if (action === 'complete') return 'Press E to complete the room'
    return ''
  }

  return { altar, interact, getPrompt }
}