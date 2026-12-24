import * as THREE from 'three'

// A combat encounter for a chamber: an obstacle the player must get past
// before the Samagri items can be picked up. Used by any level whose config
// has a `combat` block (see levels/mangal.js and levels/shani.js for the two
// shapes this takes).
//
// Every enemy cycles between two states on a timer, forever:
//   - 'vulnerable': dim and safe.
//   - 'charging': bright and dangerous - standing next to it costs a heart.
//
// Three modes, matched to the chamber's own story:
//   - mode: 'catch' (the default, used by Mangal) - press the catch key next
//     to a vulnerable enemy to catch it; catching one mid-charge, by mistake,
//     also costs a heart. Clears once every enemy is caught.
//   - mode: 'endure' (used by Shani) - there is nothing to catch; the catch
//     key does nothing here. The enemies are hazards to survive, not targets
//     to defeat - clears once the player has stayed near one of them for
//     config.surviveSeconds (the clock pauses while the player is out of
//     config.proximityRadius of every hazard, so the trial can't be won by
//     hiding in a safe corner).
//   - mode: 'restraint' (used by Kaal Sarp) - the coil guardians are never
//     dangerous just to be near; the only way to get hurt is to press the
//     catch key next to one, which "lashes out" and costs a heart, mirroring
//     the story's attacking-makes-it-worse idea. Clears the same way as
//     'endure' - by staying near a guardian for config.surviveSeconds - so
//     the only way to win is to walk up and stand there calmly, never reacting.
//
// onCleared() is called once, the instant the obstacle is beaten.
// onDefeat() is called every time the player's hearts reach zero.
export function createCombatEncounter(scene, config, { onCleared, onDefeat } = {}) {
  const group = new THREE.Group()
  scene.add(group)

  const mode = config.mode ?? 'catch'
  const maxHealth = config.maxHealth ?? 3
  const catchRadius = config.catchRadius ?? 1.1
  const cycleSeconds = config.cycleSeconds ?? 2.2
  const vulnerableShare = config.vulnerableShare ?? 0.45 // fraction of the cycle spent vulnerable
  const hitCooldownSeconds = config.hitCooldownSeconds ?? 1
  const surviveSeconds = config.surviveSeconds ?? 0 // used in 'endure' and 'restraint' modes
  const idleColor = config.idleColor ?? null // 'restraint' mode's calm color, e.g. Kaal Sarp's teal
  // How close the player must be to ANY hazard for survival time to count, in
  // 'endure' and 'restraint' modes - staying out past this radius pauses the
  // clock, so the obstacle can't be beaten by hiding in a safe corner. Can be
  // set wider than catchRadius to give the player a "safe ring" just outside
  // hitting distance (see shani.js) - or left equal to it, which is harmless
  // in 'restraint' mode since mere proximity there never costs a heart.
  const proximityRadius = config.proximityRadius ?? catchRadius

  let health = maxHealth
  let caughtCount = 0
  let cleared = false
  let elapsed = 0 // seconds survived so far in this attempt - only used in 'endure' mode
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
    if (mode === 'restraint') {
      // Calm, ever-present guardians - no danger color, just a gentle pulse.
      const pulse = 0.9 + 0.1 * Math.sin((enemy.phase / cycleSeconds) * Math.PI * 2)
      const color = idleColor ?? '#2dd4bf'
      enemy.mesh.material.color.set(color)
      enemy.mesh.material.emissive.set(color)
      enemy.mesh.material.emissiveIntensity = 0.4
      enemy.mesh.scale.setScalar(pulse)
      return
    }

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

  // Is the player within proximityRadius of any hazard that is still in play?
  // Used to gate the survival clock in 'endure' and 'restraint' modes - it is
  // deliberately a separate check from nearestEnemy/catchRadius above, which
  // only governs catching and hit detection.
  function nearAnyHazard(playerPosition) {
    for (const enemy of enemies) {
      if (enemy.caught) continue
      if (playerPosition.distanceTo(enemy.mesh.position) < proximityRadius) return true
    }
    return false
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
  // actionPressed is true on the single frame the player pressed the catch
  // key - ignored entirely in 'endure' mode, where there is nothing to catch.
  function update(delta, playerPosition, actionPressed) {
    if (cleared) return
    if (hitCooldown > 0) hitCooldown -= delta

    for (const enemy of enemies) {
      if (enemy.caught) continue
      enemy.phase += delta
      paint(enemy)
    }

    const target = nearestEnemy(playerPosition)

    if (mode === 'restraint') {
      // Standing near a coil guardian is always safe - only lashing out at it
      // (pressing catch) costs a heart. That is the whole point of this mode.
      if (actionPressed && target) {
        takeHit()
      }
      if (nearAnyHazard(playerPosition)) {
        elapsed += delta
        if (elapsed >= surviveSeconds) {
          cleared = true
          onCleared?.()
        }
      }
      return
    }

    // Standing next to a charging enemy costs a heart, whether or not the
    // player presses catch - that is what makes charging dangerous to linger near.
    if (target && stateOf(target) === 'charging') {
      takeHit()
    }

    if (mode === 'endure') {
      if (nearAnyHazard(playerPosition)) {
        elapsed += delta
        if (elapsed >= surviveSeconds) {
          cleared = true
          onCleared?.()
        }
      }
      return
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

    if (mode === 'endure') {
      const secondsLeft = Math.max(0, Math.ceil(surviveSeconds - elapsed))
      if (!nearAnyHazard(playerPosition)) {
        return `Get close to the trial - the clock only counts down nearby (${secondsLeft}s left)`
      }
      return `Endure the trial - ${secondsLeft}s left. Keep your distance when it charges`
    }

    if (mode === 'restraint') {
      const secondsLeft = Math.max(0, Math.ceil(surviveSeconds - elapsed))
      if (!nearAnyHazard(playerPosition)) {
        return `Walk up to the coil - the clock only counts down nearby (${secondsLeft}s left)`
      }
      return `Walk calmly - ${secondsLeft}s left. Don't press SPACE near the coil`
    }

    const target = nearestEnemy(playerPosition)
    if (!target) return 'Catch the blood-demons to reveal the offerings'
    return stateOf(target) === 'vulnerable'
      ? 'Press SPACE to catch the blood-demon'
      : "It's charging - step back, or catching it now will cost you a heart"
  }

  // Puts every enemy back exactly as it started, refills hearts, and restarts
  // the survival clock (in 'endure' mode). Used when the player runs out of
  // hearts and the obstacle restarts from the top.
  function reset() {
    health = maxHealth
    hitCooldown = 0
    caughtCount = 0
    cleared = false
    elapsed = 0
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
    get mode() {
      return mode
    },
    update,
    getPrompt,
    reset,
    dispose,
  }
}
