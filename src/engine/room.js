import * as THREE from 'three'
import { getModel } from './models.js'

// A fixed pattern of "cracked" tiles, so the room looks the same every time.
function isCrackedTile(x, z) {
  return ((x + 4) * 31 + (z + 4) * 17) % 7 === 0
}

// Frees the memory used by everything inside a group.
function disposeGroup(group) {
  group.traverse((object) => {
    if (object.geometry) object.geometry.dispose()
    if (object.material) object.material.dispose()
  })
}

// Builds one chamber's room (lighting, floor, walls and slow zones) from a theme.
// Returns the slow zones and a dispose() function that removes the room again.
export function buildRoom(scene, theme) {
  const group = new THREE.Group()
  scene.background = new THREE.Color(theme.background)

  group.add(new THREE.HemisphereLight(theme.skyLight[0], theme.skyLight[1], theme.skyLight[2]))

  const sunlight = new THREE.DirectionalLight(theme.sunLight[0], theme.sunLight[1])
  sunlight.position.set(5, 10, 5)
  sunlight.castShadow = true
  sunlight.shadow.mapSize.set(1024, 1024)
  // The room is about 9x9, centered on the origin, so the shadow camera only
  // needs to cover that area for sharp, well-used shadow detail.
  sunlight.shadow.camera.left = -6
  sunlight.shadow.camera.right = 6
  sunlight.shadow.camera.top = 6
  sunlight.shadow.camera.bottom = -6
  sunlight.shadow.camera.near = 1
  sunlight.shadow.camera.far = 25
  sunlight.shadow.bias = -0.0015
  group.add(sunlight)

  // Build a 9-by-9 tiled floor. Some tiles are cracked if the theme has cracks.
  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      const cracked = theme.crackedTile && isCrackedTile(x, z)
      const material = cracked
        ? new THREE.MeshStandardMaterial({
            color: theme.crackedTile.color,
            emissive: theme.crackedTile.emissive,
            emissiveIntensity: 0.6,
          })
        : new THREE.MeshStandardMaterial({
            color: (x + z) % 2 === 0 ? theme.floorColors[0] : theme.floorColors[1],
          })

      const tile = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.15, 0.98), material)
      tile.position.set(x, -0.075, z)
      tile.receiveShadow = true
      group.add(tile)
    }
  }

  const wallMaterial = new THREE.MeshStandardMaterial({ color: theme.wallColor })

  // Each wall is described by its length and which side of the room it's on.
  // Front/back walls run along X; side walls run along Z (so the wall model,
  // whose own length runs along its local X, gets turned 90 degrees for those).
  const walls = [
    { length: 9.3, position: [0, -4.5], side: false },
    { length: 9.3, position: [0, 4.5], side: false },
    { length: 9, position: [-4.5, 0], side: true },
    { length: 9, position: [4.5, 0], side: true },
  ]

  for (const wall of walls) {
    const model = getModel('wall')
    if (model) {
      // Stretch the wall model's length to fit this side; height and thickness
      // already match because wall.glb was built at those exact proportions.
      model.scale.x = wall.length
      model.rotation.y = wall.side ? Math.PI / 2 : 0
      model.position.set(wall.position[0], 0.6, wall.position[1])
      model.traverse((object) => {
        if (object.isMesh) {
          object.material.color.set(theme.wallColor)
          object.castShadow = true
          object.receiveShadow = true
        }
      })
      group.add(model)
    } else {
      const size = wall.side ? [0.3, 1.2, wall.length] : [wall.length, 1.2, 0.3]
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), wallMaterial)
      mesh.position.set(wall.position[0], 0.6, wall.position[1])
      mesh.castShadow = true
      mesh.receiveShadow = true
      group.add(mesh)
    }
  }

  // Pillars at the room's four corners, just inside the walls. These are a new
  // detail - if pillar.glb hasn't been provided yet, the room simply has none.
  const pillarCorners = [
    [-4.3, -4.3],
    [4.3, -4.3],
    [-4.3, 4.3],
    [4.3, 4.3],
  ]
  for (const [x, z] of pillarCorners) {
    const pillar = getModel('pillar')
    if (!pillar) continue
    pillar.position.set(x, 0.9, z)
    pillar.traverse((object) => {
      if (object.isMesh) {
        object.material.color.set(theme.wallColor)
        object.castShadow = true
        object.receiveShadow = true
      }
    })
    group.add(pillar)
  }

  // Slow zones are drawn as dark discs on the floor.
  for (const zone of theme.slowZones) {
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(zone.radius, 32),
      new THREE.MeshBasicMaterial({ color: theme.slowZoneColor, transparent: true, opacity: 0.55 }),
    )
    disc.rotation.x = -Math.PI / 2
    disc.position.set(zone.x, 0.02, zone.z)
    group.add(disc)
  }

  scene.add(group)

  return {
    slowZones: theme.slowZones,
    // Removes this room from the scene and frees its memory.
    dispose() {
      scene.remove(group)
      disposeGroup(group)
    },
  }
}
