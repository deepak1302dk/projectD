import * as THREE from 'three'

// A combat encounter for a chamber: a handful of enemies the player must defeat
// before the Samagri items can be picked up. Used by any level whose config has
// a `combat` block (see levels/mangal.js for the shape of that block).
//
// Each enemy cycles between two states on a timer, forever, until it is caught:
//   - 'vulnerable': dim and safe - press the catch key while standing next to it.
//   - 'charging': bright and dangerous - standing next to it, or pressing catch
//     at the wrong moment, costs the player a heart.
//
// This is deliberately not a strike-and-kill fight: the Mangal story is about
// catching the blood-demons (cupped hands), not attacking them directly, so the
// only input this encounter reacts to is "catch", never "attack".
//
// onCleared() is called once, the instant every enemy has been caught.
// onDefeat() is called every time the player's hearts reach zero.
export function createCombatEncounter(scene, config, { onCleared, onDefeat } = {}) {
  const group = new THREE.Group()
  scene.add(group)

  const maxHealth = config.maxHealth ?? 3
  const catchRadius = config.catchRadius ?? 1.1
  const cycleSeconds = config.cycleSeconds ?? 2.2
  const vulnerableShare = config.vulnerableShare ?? 0.45 // fraction of the cycle spent vulnerable
  const hitCooldownSeconds = config.hitCooldownSeconds ?? 1

  let health = maxHealth
  let caughtCount = 0
  let cleared = false
  let hitCooldown = 0 // brief invincibility right after a hit, so one charge can't drain several hearts at once

  const enemies = config.enemies.map((definition, i) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 16, 16),
      new THREE.MeshStandardMaterial({ color: '#7a1020', emissive: '#7a1020', emissiveIntensity: 0.3 }),
    )
    mesh.position.set(definition.position[0], 0.4, definition.position[1])
    mesh.castShadow = true
    group.add(mesh)
    // Enemies start at different points in the cycle so they are never all
    // vulnerable (or all charging) together.
    const startPhase = definition.startPhase ?? (i * cycleSeconds) / config.enemies.length
    return {
      id: definition.id ?? `enemy-${i}`,
      mesh,
      startPhase,
      phase: startPhase,
      caught: false,
    }
  })

  function stateOf(enemy) {
    const t = enemy.phase % cycleSeconds
    return t < cycleSeconds * vulnerableShare ? 'vulnerable' : 'charging'
  }

  function paint(enemy) {
    const vulnerable = stateOf(enemy) === 'vulnerable'
    enemy.mesh.material.color.set(vulnerable ? '#f97316' : '#ff0033')
    enemy.mesh.material.emissive.set(vulnerable ? '#f97316' : '#ff0033')
    enemy.mesh.material.emissiveIntensity = vulnerable ? 0.5 : 1
    enemy.mesh.scale.setScalar(vulnerable ? 0.85 : 1.1)
  }

  // The closest enemy still in play, if the player is within catching distance of it.
  function nearestEnemy(playerPosition) {
    let nearest = null
    let nearestDistance = catchRadius
    for (const enemy of enemies) {
      if (enemy.caught) continue
      const distance = playerPosition.distanceTo(enemy.mesh.position)
      if (distance < nearestDistance) {
        nearest = enemy
        nearestDistance = distance
      }
    }
    return nearest
  }

  function takeHit() {
    if (hitCooldown > 0 || cleared) return
    health -= 1
    hitCooldown = hitCooldownSeconds
    if (health <= 0) {
      onDefeat?.()
    }
  }

  // Called by the level manager every frame, after the player has moved.
  // actionPressed is true on the single frame the player pressed the catch key.
  function update(delta, playerPosition, actionPressed) {
    if (cleared) return
    if (hitCooldown > 0) hitCooldown -= delta

    for (const enemy of enemies) {
      if (enemy.caught) continue
      enemy.phase += delta
      paint(enemy)
    }

    const target = nearestEnemy(playerPosition)

    // Standing next to a charging demon costs a heart, whether or not the
    // player presses catch - that is what makes charging dangerous to linger near.
    if (target && stateOf(target) === 'charging') {
      takeHit()
    }

    if (actionPressed && target) {
      if (stateOf(target) === 'vulnerable') {
        target.caught = true
        caughtCount += 1
        group.remove(target.mesh)
        if (caughtCount === enemies.length) {
          cleared = true
          onCleared?.()
        }
      } else {
        // Caught it mid-charge by mistake - that is the "struck it directly" case.
        takeHit()
      }
    }
  }

  // The "Press ... " line to show for the player's current position.
  function getPrompt(playerPosition) {
    if (cleared) return ''
    const target = nearestEnemy(playerPosition)
    if (!target) return 'Catch the blood-demons to reveal the offerings'
    return stateOf(target) === 'vulnerable'
      ? 'Press SPACE to catch the blood-demon'
      : "It's charging - step back, or catching it now will cost you a heart"
  }

  // Puts every enemy back exactly as it started and refills hearts. Used when
  // the player runs out of hearts and the obstacle restarts from the top.
  function reset() {
    health = maxHealth
    hitCooldown = 0
    caughtCount = 0
    cleared = false
    for (const enemy of enemies) {
      if (enemy.caught) {
        enemy.caught = false
        group.add(enemy.mesh)
      }
      enemy.phase = enemy.startPhase
    }
  }

  function dispose() {
    scene.remove(group)
    group.traverse((object) => {
      if (object.geometry) object.geometry.dispose()
      if (object.material) object.material.dispose()
    })
  }

  return {
    get cleared() {
      return cleared
    },
    get health() {
      return health
    },
    get maxHealth() {
      return maxHealth
    },
    get caughtCount() {
      return caughtCount
    },
    get enemyCount() {
      return enemies.length
    },
    update,
    getPrompt,
    reset,
    dispose,
  }
}
