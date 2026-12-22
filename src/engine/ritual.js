import * as THREE from 'three'
import { getModel, tintModel, fitModelHeight } from './models.js'
import { createFire } from './fire.js'

// Makes the 3D shape for one item (used as a fallback if its real model isn't loaded).
function makeGeometry(item) {
  if (item.shape === 'box') return new THREE.BoxGeometry(...item.size)
  if (item.shape === 'sphere') return new THREE.SphereGeometry(item.size[0], 16, 16)
  if (item.shape === 'torus') return new THREE.TorusGeometry(item.size[0], item.size[1], 12, 24)
  return new THREE.CylinderGeometry(item.size[0], item.size[1], item.size[2], 20)
}

// Each item's placeholder "shape" tells us which real model to use for it.
const SHAPE_TO_MODEL = {
  box: 'cloth',
  sphere: 'grainMound',
  cylinder: 'vessel',
  torus: 'snakeRing',
}

// Which deity watches over each chamber, which model/color brings them to life,
// and the name shown in the HUD and in the chamber's "prayers answered" message.
const CHAMBER_IDOLS = {
  peace: { modelKey: 'ganesha', color: '#f4b942', name: 'Lord Ganesha' },
  mangal: { modelKey: 'hanuman', color: '#ff6b35', name: 'Lord Hanuman' },
  shani: { modelKey: 'shaniDev', color: '#1a1a2e', name: 'Shani Dev' },
  kaalsarp: { modelKey: 'shiva', color: '#cbd5e1', name: 'Lord Shiva' },
}

// Every idol stands this tall on the altar, whatever its natural size in Blender was.
const IDOL_HEIGHT = 1.1

// Builds the Havan Kund (fire altar), the exit portal and the Samagri items for one chamber,
// and runs the ritual: pick up every item, place each one at the Havan Kund, then step into the portal.
// level describes the chamber. onChamberComplete is called when the player finishes it.
export function createRitual(scene, hud, level, onChamberComplete, { canPickup } = {}) {
  const group = new THREE.Group()
  scene.add(group)

  // The Havan Kund in the middle of the room.
  const havanKundModel = getModel('havanKund')
  const havanKund = havanKundModel
    ? havanKundModel
    : new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 1.5), new THREE.MeshStandardMaterial({ color: '#9b4d2e' }))
  // The game already expects the Havan Kund to be 0.5 tall (items get placed on top
  // at y = 0.5), so scale the real model to match that height exactly, whatever its
  // own natural size turned out to be in Blender.
  if (havanKundModel) fitModelHeight(havanKund, 0.5)
  havanKund.position.set(0, 0.25, 0)
  tintModel(havanKund, level.kundColor ?? '#9b4d2e')
  havanKund.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true
      object.receiveShadow = true
    }
  })
  group.add(havanKund)

  // The deity watching over this chamber, standing on the altar. Collected
  // items are placed at the kund's center (z = 0); the idol stands just
  // behind them (z = -0.3) so the items read as resting at its feet.
  const idolInfo = CHAMBER_IDOLS[level.id]
  let idol = null
  if (idolInfo) {
    idol = getModel(idolInfo.modelKey)
    if (idol) {
      fitModelHeight(idol, IDOL_HEIGHT)
      tintModel(idol, idolInfo.color, idolInfo.color, 0.2)
      idol.position.set(0, 0.5 + IDOL_HEIGHT / 2, -0.3)
      idol.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = true
          object.receiveShadow = true
        }
      })
      group.add(idol)
    }
  }
  const deityName = idolInfo?.name ?? null

  // A small fire flickering on the altar, in front of the idol.
  const fire = createFire(group, new THREE.Vector3(0, 0.5, 0.35))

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
    const loadedModel = getModel(SHAPE_TO_MODEL[definition.shape])
    let mesh
    if (loadedModel) {
      fitModelHeight(loadedModel, definition.height)
      tintModel(loadedModel, definition.color, definition.color, 0.35)
      mesh = loadedModel
    } else {
      mesh = new THREE.Mesh(
        makeGeometry(definition),
        new THREE.MeshStandardMaterial({
          color: definition.color,
          emissive: definition.color,
          emissiveIntensity: 0.35,
        }),
      )
    }
    mesh.position.set(definition.position[0], definition.height / 2, definition.position[1])
    mesh.traverse((object) => {
      if (object.isMesh) object.castShadow = true
    })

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
    // 1. An item on the floor within reach? (locked until any combat obstacle is cleared)
    if (!canPickup || canPickup()) {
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
    }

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
      // A very thin item (like a flat cloth, barely taller than a sheet of paper) is
      // almost impossible to see once it's up on the altar next to the idol and fire.
      // Give any item shorter than this a one-time visual size boost when it's placed
      // (this only changes how big it looks here, not its height while on the floor).
      const MIN_PLACED_HEIGHT = 0.25
      const visualHeight = Math.max(item.height, MIN_PLACED_HEIGHT)
      if (visualHeight > item.height) {
        const boost = visualHeight / item.height
        item.mesh.scale.multiplyScalar(boost)
      }
      // Rest the item on top of the Havan Kund, next to the ones already placed.
      const spread = (placedCount - (items.length - 1) / 2) * 0.45
      item.mesh.position.set(spread, 0.5 + visualHeight / 2, 0)
      // Keep the floor halo hidden once placed - just the item itself, made brighter below.
      item.mesh.traverse((object) => {
        if (object.isMesh && object.material && 'emissiveIntensity' in object.material) {
          object.material.emissiveIntensity = 0.7
        }
      })
      group.add(item.mesh)
      placedCount += 1

      if (placedCount === items.length) {
        tintModel(havanKund, '#22c55e')
        portal.visible = true
        hud.setInventory(
          deityName
            ? `${deityName}'s blessing is received! Exit portal unlocked.`
            : 'Havan Kund complete! Exit portal unlocked.',
        )
      } else {
        showInventory()
      }
    } else if (action.type === 'complete') {
      roomCompleted = true
      hud.setInventory(
        deityName ? `${level.title} cleared! ${deityName} has answered your prayers.` : `${level.title} cleared!`,
      )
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
  // Walks every object the group contains (a loaded model can be several meshes
  // deep, not just one), disposing whatever geometry and materials it finds.
  // Called every frame so the fire can flicker and drift.
  function update(delta) {
    fire.update(delta)
  }

  function dispose() {
    fire.dispose()
    scene.remove(group)
    group.traverse((object) => {
      if (object.geometry) object.geometry.dispose()
      if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose())
      else if (object.material) object.material.dispose()
    })
  }

  showInventory()

  return { havanKund, interact, getPrompt, update, dispose, deityName }
}
