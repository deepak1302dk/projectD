import * as THREE from 'three'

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
      group.add(tile)
    }
  }

  const wallMaterial = new THREE.MeshStandardMaterial({ color: theme.wallColor })

  const walls = [
    { size: [9.3, 1.2, 0.3], position: [0, 0.6, -4.5] },
    { size: [9.3, 1.2, 0.3], position: [0, 0.6, 4.5] },
    { size: [0.3, 1.2, 9], position: [-4.5, 0.6, 0] },
    { size: [0.3, 1.2, 9], position: [4.5, 0.6, 0] },
  ]

  for (const wall of walls) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...wall.size), wallMaterial)
    mesh.position.set(...wall.position)
    group.add(mesh)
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
