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

  describe("'endure' mode (Shani-style: nothing to catch, just survive)", () => {
    function makeEndureConfig(overrides = {}) {
      return makeConfig({
        mode: 'endure',
        surviveSeconds: 5,
        enemies: [{ id: 'golem', position: [0, 0], startPhase: 0 }],
        ...overrides,
      })
    }

    it('ignores the catch key entirely - it never catches anything', () => {
      const scene = new THREE.Scene()
      const combat = createCombatEncounter(scene, makeEndureConfig())
      const player = new THREE.Vector3(0, 0.45, 0)

      combat.update(0.05, player, true)

      expect(combat.caughtCount).toBe(0)
      expect(combat.cleared).toBe(false)
    })

    it('still costs a heart for standing next to it while it charges', () => {
      const scene = new THREE.Scene()
      const combat = createCombatEncounter(scene, makeEndureConfig())
      const player = new THREE.Vector3(0, 0.45, 0)

      combat.update(1.2, player, false) // past the vulnerable half, into charging

      expect(combat.health).toBe(2)
    })

    it('clears once the survival time has passed, standing in the safe ring just outside hitting range', () => {
      const scene = new THREE.Scene()
      let cleared = 0
      // proximityRadius wider than catchRadius gives a ring where time counts
      // but the hazard can't actually reach the player - the real Shani config
      // uses this same trick (see levels/shani.js).
      const combat = createCombatEncounter(scene, makeEndureConfig({ proximityRadius: 3 }), {
        onCleared: () => { cleared += 1 },
      })
      const ring = new THREE.Vector3(2, 0.45, 0) // outside catchRadius (1.1), inside proximityRadius (3)

      for (let t = 0; t < 5.2; t += 0.1) combat.update(0.1, ring, false)

      expect(combat.cleared).toBe(true)
      expect(cleared).toBe(1)
      expect(combat.health).toBe(3) // in proximity, but outside hitting range, so never hurt
    })

    it('does not progress the survival clock while out of range of every hazard', () => {
      const scene = new THREE.Scene()
      const combat = createCombatEncounter(scene, makeEndureConfig())
      const farAway = new THREE.Vector3(50, 0.45, 50)

      for (let t = 0; t < 10; t += 0.1) combat.update(0.1, farAway, false)

      // 10s is twice the 5s survival time, but none of it counts from here.
      expect(combat.cleared).toBe(false)
      expect(combat.health).toBe(3)
    })

    it("reset() restarts the survival clock from zero, so a defeat doesn't bank partial progress", () => {
      const scene = new THREE.Scene()
      const combat = createCombatEncounter(
        scene,
        makeEndureConfig({ hitCooldownSeconds: 0, surviveSeconds: 1, proximityRadius: 3 }),
      )
      const ring = new THREE.Vector3(2, 0.45, 0) // in proximity, out of hitting range

      combat.update(1.2, ring, false) // well past 1s of survival
      combat.reset()

      // Survived long enough to have cleared before the reset, but reset must
      // put the clock back to zero - update() again proves it, below.
      combat.update(0.5, ring, false) // only half of the 1s needed
      expect(combat.cleared).toBe(false)
    })
  })

  describe("'restraint' mode (Kaal Sarp-style: only lashing out hurts)", () => {
    function makeRestraintConfig(overrides = {}) {
      return makeConfig({
        mode: 'restraint',
        surviveSeconds: 5,
        enemies: [{ id: 'coil-guardian', position: [0, 0], startPhase: 0 }],
        ...overrides,
      })
    }

    it('never costs a heart just for standing next to a guardian', () => {
      const scene = new THREE.Scene()
      const combat = createCombatEncounter(scene, makeRestraintConfig())
      const player = new THREE.Vector3(0, 0.45, 0)

      for (let t = 0; t < 2; t += 0.1) combat.update(0.1, player, false)

      expect(combat.health).toBe(3)
    })

    it('costs a heart for pressing the catch key next to a guardian', () => {
      const scene = new THREE.Scene()
      const combat = createCombatEncounter(scene, makeRestraintConfig())
      const player = new THREE.Vector3(0, 0.45, 0)

      combat.update(0.05, player, true)

      expect(combat.health).toBe(2)
    })

    it('never catches or removes a guardian, however often the catch key is pressed', () => {
      const scene = new THREE.Scene()
      const combat = createCombatEncounter(scene, makeRestraintConfig({ hitCooldownSeconds: 0 }))
      const player = new THREE.Vector3(0, 0.45, 0)

      combat.update(0.05, player, true)
      combat.update(0.05, player, true)

      expect(combat.caughtCount).toBe(0)
      expect(combat.enemyCount).toBe(1)
    })

    it('clears once the survival time has passed, same as endure mode', () => {
      const scene = new THREE.Scene()
      let cleared = 0
      const combat = createCombatEncounter(scene, makeRestraintConfig(), { onCleared: () => { cleared += 1 } })
      const player = new THREE.Vector3(0, 0.45, 0) // standing right next to it the whole time, calmly

      for (let t = 0; t < 5.2; t += 0.1) combat.update(0.1, player, false)

      expect(combat.cleared).toBe(true)
      expect(cleared).toBe(1)
      expect(combat.health).toBe(3) // never lashed out, so never hurt
    })

    it('does not progress the survival clock while out of range of every guardian', () => {
      const scene = new THREE.Scene()
      const combat = createCombatEncounter(scene, makeRestraintConfig())
      const farAway = new THREE.Vector3(50, 0.45, 50)

      for (let t = 0; t < 10; t += 0.1) combat.update(0.1, farAway, false)

      expect(combat.cleared).toBe(false)
      expect(combat.health).toBe(3)
    })
  })
})
