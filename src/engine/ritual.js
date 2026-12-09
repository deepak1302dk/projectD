import * as THREE from 'three'

// Makes the 3D shape for one item.
function makeGeometry(item) {
  if (item.shape === 'box') return new THREE.BoxGeometry(...item.size)
  if (item.shape === 'sphere') return new THREE.SphereGeometry(item.size[0], 16, 16)
  if (item.shape === 'torus') return new THREE.TorusGeometry(item.size[0], item.size[1], 12, 24)
  return new THREE.CylinderGeometry(item.size[0], item.size[1], item.size[2], 20)
}

// Builds the Havan Kund (fire altar), the exit portal and the Samagri items for one chamber,
// and runs the ritual: pick up every item, place each one at the Havan Kund, then step into the portal.
// level describes the chamber. onChamberComplete is called when the player finishes it.
export function createRitual(scene, hud, level, onChamberComplete) {
  const group = new THREE.Group()
  scene.add(group)

  // The Havan Kund in the middle of the room.
  const havanKund = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.5, 1.5),
    new THREE.MeshStandardMaterial({ color: level.kundColor ?? '#9b4d2e' }),
  )
  havanKund.position.set(0, 0.25, 0)
  group.add(havanKund)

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
  group.add(portal)

  // Create one 3D object for each item in the chamber's list and put it on the floor.
  // Each item glows a little and has a bright ring on the floor under it, so it is easy to spot in any lighting.
  const items = level.samagri.map((definition) => {
    const mesh = new THREE.Mesh(
      makeGeometry(definition),
      new THREE.MeshStandardMaterial({
        color: definition.color,
        emissive: definition.color,
        emissiveIntensity: 0.35,
      }),
    )
    mesh.position.set(definition.position[0], definition.height / 2, definition.position[1])

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 32),
      new THREE.MeshBasicMaterial({
        color: '#fde68a',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    )
    halo.rotation.x = -Math.PI / 2
    halo.position.y = -definition.height / 2 + 0.03
    mesh.add(halo)

    group.add(mesh)
    return { ...definition, mesh, halo, state: 'floor' } // state: 'floor', 'carried' or 'placed'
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
      action.item.halo.visible = false
      carried.push(action.item)
      group.remove(action.item.mesh)
      showInventory()
    } else if (action.type === 'place') {
      const item = carried.shift()
      item.state = 'placed'
      // Rest the item on top of the Havan Kund, next to the ones already placed.
      const spread = (placedCount - (items.length - 1) / 2) * 0.45
      item.mesh.position.set(spread, 0.5 + item.height / 2, 0)
      group.add(item.mesh)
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
      hud.setInventory(`${level.title} cleared!`)
      onChamberComplete()
    }
  }

  // The "Press E ..." message to show for the player's current position.
  function getPrompt(playerPosition) {
    const action = currentAction(playerPosition)
    if (!action) return ''

    if (action.type === 'pickup') return `Press E to pick up the ${action.item.name}`
    if (action.type === 'place') return `Press E to place the ${action.item.name} at the Havan Kund`
    return 'Press E to complete the chamber'
  }

  // Removes everything this ritual added to the scene and frees its memory.
  function dispose() {
    scene.remove(group)
    for (const object of [havanKund, portal, ...items.map((item) => item.mesh), ...items.map((item) => item.halo)]) {
      object.geometry.dispose()
      object.material.dispose()
    }
  }

  showInventory()

  return { havanKund, interact, getPrompt, dispose }
}
