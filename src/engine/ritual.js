import * as THREE from 'three'

// The Samagri (ritual items) for this room. Each item is described here as data.
// Later, every room can have its own list like this one.
// position is [x, z] on the floor. height is used to rest the item on the floor or on the Havan Kund.
const SAMAGRI_LIST = [
  { id: 'cloth', name: 'red cloth', shape: 'box', size: [0.5, 0.08, 0.5], height: 0.08, color: '#dc2626', position: [3, -2.5] },
  { id: 'sesame', name: 'black sesame', shape: 'sphere', size: [0.2], height: 0.4, color: '#1c1917', position: [-3, 2.5] },
  { id: 'lamp', name: 'iron lamp', shape: 'cylinder', size: [0.22, 0.26, 0.5], height: 0.5, color: '#6b7280', position: [3, 0.5] },
]

// Makes the 3D shape for one item.
function makeGeometry(item) {
  if (item.shape === 'box') return new THREE.BoxGeometry(...item.size)
  if (item.shape === 'sphere') return new THREE.SphereGeometry(item.size[0], 16, 16)
  return new THREE.CylinderGeometry(item.size[0], item.size[1], item.size[2], 20)
}

// Builds the Havan Kund (fire altar), the exit portal and the Samagri items, and runs the ritual:
// pick up every item, place each one at the Havan Kund, then step into the portal.
export function createRitual(scene, hud) {
  // The Havan Kund in the middle of the room.
  const havanKund = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.5, 1.5),
    new THREE.MeshStandardMaterial({ color: '#9b4d2e' }),
  )
  havanKund.position.set(0, 0.25, 0)
  scene.add(havanKund)

  // The exit portal. It stays hidden until every item is placed.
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

  // Create one 3D object for each item in the list and put it on the floor.
  const items = SAMAGRI_LIST.map((definition) => {
    const mesh = new THREE.Mesh(
      makeGeometry(definition),
      new THREE.MeshStandardMaterial({ color: definition.color }),
    )
    mesh.position.set(definition.position[0], definition.height / 2, definition.position[1])
    scene.add(mesh)
    return { ...definition, mesh, state: 'floor' } // state: 'floor', 'carried' or 'placed'
  })

  const carried = [] // items the player is holding, in the order they were picked up
  let placedCount = 0
  let roomCompleted = false

  // Updates the inventory line on screen.
  function showInventory() {
    const names = carried.map((item) => item.name)
    const holding = names.length > 0 ? names.join(', ') : 'empty'
    hud.setInventory(`Inventory: ${holding} (placed ${placedCount} of ${items.length})`)
  }

  // Works out which action (if any) the player can do right now.
  function currentAction(playerPosition) {
    // 1. An item on the floor within reach?
    let nearestItem = null
    let nearestDistance = 1.3
    for (const item of items) {
      if (item.state !== 'floor') continue
      const distance = playerPosition.distanceTo(item.mesh.position)
      if (distance < nearestDistance) {
        nearestItem = item
        nearestDistance = distance
      }
    }
    if (nearestItem) return { type: 'pickup', item: nearestItem }

    // 2. Carrying something and standing next to the Havan Kund?
    if (carried.length > 0 && playerPosition.distanceTo(havanKund.position) < 1.6) {
      return { type: 'place', item: carried[0] }
    }

    // 3. Everything placed and standing at the portal?
    const allPlaced = placedCount === items.length
    if (allPlaced && !roomCompleted && playerPosition.distanceTo(portal.position) < 1.5) {
      return { type: 'complete' }
    }

    return null
  }

  // Called when the player presses E.
  function interact(playerPosition) {
    const action = currentAction(playerPosition)
    if (!action) return

    if (action.type === 'pickup') {
      action.item.state = 'carried'
      carried.push(action.item)
      scene.remove(action.item.mesh)
      showInventory()
    } else if (action.type === 'place') {
      const item = carried.shift()
      item.state = 'placed'
      // Rest the item on top of the Havan Kund, next to the ones already placed.
      const spread = (placedCount - (items.length - 1) / 2) * 0.45
      item.mesh.position.set(spread, 0.5 + item.height / 2, 0)
      scene.add(item.mesh)
      placedCount += 1

      if (placedCount === items.length) {
        havanKund.material.color.set('#22c55e')
        portal.visible = true
        hud.setInventory('Havan Kund complete! Exit portal unlocked.')
      } else {
        showInventory()
      }
    } else if (action.type === 'complete') {
      roomCompleted = true
      hud.setInventory('Room complete!')
    }
  }

  // The "Press E ..." message to show for the player's current position.
  function getPrompt(playerPosition) {
    const action = currentAction(playerPosition)
    if (!action) return ''

    if (action.type === 'pickup') return `Press E to pick up the ${action.item.name}`
    if (action.type === 'place') return `Press E to place the ${action.item.name} at the Havan Kund`
    return 'Press E to complete the room'
  }

  return { havanKund, interact, getPrompt }
}