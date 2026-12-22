import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { createCombatEncounter } from './combat.js'

function makeConfig(overrides = {}) {
  return {
    maxHealth: 3,
    catchRadius: 1.1,
    cycleSeconds: 2,
    vulnerableShare: 0.5, // first half of the cycle is vulnerable, second half is charging
    hitCooldownSeconds: 1,
    enemies: [
      { id: 'demon-1', position: [0, 0], startPhase: 0 },
      { id: 'demon-2', position: [10, 10], startPhase: 0 }, // far away, out of the way unless a test wants it
    ],
    ...overrides,
  }
}

describe('combat encounter', () => {
  it('starts with full health and nothing caught or cleared', () => {
    const scene = new THREE.Scene()
    const combat = createCombatEncounter(scene, makeConfig())
    expect(combat.health).toBe(3)
    expect(combat.caughtCount).toBe(0)
    expect(combat.cleared).toBe(false)
  })

  it('catches a vulnerable enemy when the player acts next to it', () => {
    const scene = new THREE.Scene()
    const combat = createCombatEncounter(scene, makeConfig())
    const player = new THREE.Vector3(0, 0.45, 0)

    combat.update(0.05, player, true) // still well inside the vulnerable half of the cycle

    expect(combat.caughtCount).toBe(1)
    expect(combat.health).toBe(3) // catching it right does not cost a heart
  })

  it('costs a heart for catching an enemy while it is charging', () => {
    const scene = new THREE.Scene()
    const combat = createCombatEncounter(scene, makeConfig())
    const player = new THREE.Vector3(0, 0.45, 0)

    combat.update(1.2, player, false) // advance past the vulnerable half into charging
    combat.update(0.01, player, true) // try to catch it anyway

    expect(combat.health).toBe(2)
    expect(combat.caughtCount).toBe(0)
  })

  it('costs a heart for standing next to a charging enemy, even without acting', () => {
    const scene = new THREE.Scene()
    const combat = createCombatEncounter(scene, makeConfig())
    const player = new THREE.Vector3(0, 0.45, 0)

    combat.update(1.2, player, false)

    expect(combat.health).toBe(2)
  })

  it('does not take a second hit during the cooldown right after one', () => {
    const scene = new THREE.Scene()
    const combat = createCombatEncounter(scene, makeConfig())
    const player = new THREE.Vector3(0, 0.45, 0)

    combat.update(1.2, player, false) // first hit
    combat.update(0.1, player, false) // still charging, but inside the cooldown

    expect(combat.health).toBe(2)
  })

  it('calls onDefeat once health reaches zero', () => {
    const scene = new THREE.Scene()
    let defeated = 0
    const combat = createCombatEncounter(scene, makeConfig({ hitCooldownSeconds: 0 }), {
      onDefeat: () => {
        defeated += 1
      },
    })
    const player = new THREE.Vector3(0, 0.45, 0)

    combat.update(1.2, player, false) // health 2
    combat.update(0.3, player, false) // still charging - cooldown is 0, so this hits again: health 1
    combat.update(0.3, player, false) // health 0 - defeated

    expect(combat.health).toBe(0)
    expect(defeated).toBe(1)
  })

  it('clears once every enemy has been caught, and ignores further input after that', () => {
    const scene = new THREE.Scene()
    let cleared = 0
    const combat = createCombatEncounter(
      scene,
      makeConfig({ enemies: [{ id: 'demon-1', position: [0, 0], startPhase: 0 }] }),
      { onCleared: () => { cleared += 1 } },
    )
    const player = new THREE.Vector3(0, 0.45, 0)

    combat.update(0.05, player, true)

    expect(combat.cleared).toBe(true)
    expect(cleared).toBe(1)

    combat.update(0.05, player, true) // nothing left to do; should not throw or re-clear
    expect(cleared).toBe(1)
  })

  it('reset() restores full health and un-catches every enemy', () => {
    const scene = new THREE.Scene()
    const combat = createCombatEncounter(scene, makeConfig({ hitCooldownSeconds: 0 }))
    const player = new THREE.Vector3(0, 0.45, 0)

    combat.update(0.05, player, true) // catch demon-1
    combat.update(1.2, new THREE.Vector3(10, 0.45, 10), false) // hurt by demon-2 while it charges

    expect(combat.caughtCount).toBe(1)
    expect(combat.health).toBe(2)

    combat.reset()

    expect(combat.health).toBe(3)
    expect(combat.caughtCount).toBe(0)
    expect(combat.cleared).toBe(false)
  })

  it('leaves an enemy out of reach alone', () => {
    const scene = new THREE.Scene()
    const combat = createCombatEncounter(scene, makeConfig())
    const farAway = new THREE.Vector3(50, 0.45, 50)

    combat.update(1.2, farAway, true)

    expect(combat.health).toBe(3)
    expect(combat.caughtCount).toBe(0)
  })
})
