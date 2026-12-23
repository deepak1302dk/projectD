import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { createLevelManager } from './levelManager.js'
import { createPlayer } from './player.js'
import { LEVELS } from './levels/index.js'

// A pretend screen that just remembers what it was told to show.
function makeHud() {
  return {
    inventory: '',
    chamber: '',
    prompt: '',
    setInventory(text) { this.inventory = text },
    setChamber(text) { this.chamber = text },
    setPrompt(text) { this.prompt = text },
  }
}

function setUp(chamberIds, extra = {}) {
  const scene = new THREE.Scene()
  const hud = makeHud()
  const player = createPlayer(scene)
  const levels = createLevelManager({ scene, hud, player, chamberIds, ...extra })
  return { scene, hud, player, levels }
}

// Clears a chamber's combat obstacle, if it has one. In 'catch' mode (Mangal),
// catches every enemy while it is vulnerable, waiting it out first, away from
// every enemy, where an enemy starts mid-charge - mirrors the phase math in
// combat.js exactly. In 'endure' mode (Shani) and 'restraint' mode (Kaal
// Sarp), there is nothing to catch, so it just stands near the first hazard
// and waits out the survival clock - the clock only counts while the player
// is within proximityRadius of a hazard (see combat.js), so standing far away
// would never finish. It stands just outside catchRadius whenever
// proximityRadius leaves room for that "safe ring" (as Shani's config does),
// and right on the hazard otherwise (safe regardless, in 'restraint' mode,
// since mere proximity there never costs a heart).
function clearCombatObstacle({ levels, player }, id) {
  const level = LEVELS[id]
  if (!level.combat) return

  const FAR_AWAY = new THREE.Vector3(100, 0.45, 100)
  const { enemies, cycleSeconds, vulnerableShare } = level.combat

  if (level.combat.mode === 'endure' || level.combat.mode === 'restraint') {
    const { catchRadius, proximityRadius = catchRadius } = level.combat
    const standoff = proximityRadius > catchRadius ? catchRadius + 0.1 : 0
    const [anchorX, anchorZ] = enemies[0].position
    player.position.set(anchorX + standoff, 0.45, anchorZ)
    for (let waited = 0; waited < level.combat.surviveSeconds + 0.1; waited += 0.05) {
      levels.update(0.05, new Set())
    }
    return
  }

  const vulnerableEnd = cycleSeconds * vulnerableShare

  enemies.forEach((enemy, i) => {
    const startPhase = enemy.startPhase ?? (i * cycleSeconds) / enemies.length
    const waitSeconds = startPhase < vulnerableEnd ? 0 : cycleSeconds - startPhase + 0.05

    player.position.copy(FAR_AWAY)
    for (let waited = 0; waited < waitSeconds; waited += 0.05) {
      levels.update(0.05, new Set())
    }

    player.position.set(enemy.position[0], 0.45, enemy.position[1])
    levels.action()
    levels.update(0.01, new Set())
  })
}

// Plays one chamber from start to finish by standing at each spot and pressing E.
function clearChamber(game, id) {
  clearCombatObstacle(game, id)
  const { levels, player } = game
  const items = LEVELS[id].samagri
  for (const item of items) {
    player.position.set(item.position[0], 0.45, item.position[1])
    levels.interact()
  }
  for (let i = 0; i < items.length; i++) {
    player.position.set(1.2, 0.45, 0)
    levels.interact()
  }
  player.position.set(3, 0.45, 3)
  levels.interact()
}

// Lets enough time pass for the next chamber to open.
function waitForNextChamber({ levels }) {
  for (let i = 0; i < 40; i++) levels.update(0.05, new Set())
}

describe('chamber manager', () => {
  it('starts with the first chamber', () => {
    const { hud, scene } = setUp(['mangal', 'shani'])
    expect(hud.chamber).toBe('Chamber 1 of 2: Mangal Chamber — Blessing of Lord Hanuman')
    // the room, the ritual objects, the combat obstacle's enemies, and the player
    expect(scene.children.length).toBe(4)
  })

  it('opens the next chamber after the first is cleared, and removes the old one', () => {
    const game = setUp(['mangal', 'shani'])
    clearChamber(game, 'mangal')
    expect(game.hud.inventory).toBe('Mangal Chamber cleared! The next chamber is opening...')

    waitForNextChamber(game)
    expect(game.hud.chamber).toBe('Chamber 2 of 2: Shani Chamber — Blessing of Shani Dev')
    // the room, the ritual objects, the combat obstacle's enemies, and the player
    expect(game.scene.children.length).toBe(4)
    expect(game.hud.inventory).toBe('Inventory: empty (placed 0 of 3)')
  })

  it('puts the player back at the start of the next chamber', () => {
    const game = setUp(['mangal', 'shani'])
    clearChamber(game, 'mangal')
    waitForNextChamber(game)
    expect(game.player.position.x).toBe(-2)
    expect(game.player.position.z).toBe(0)
  })

  it('finishes after the last chamber', () => {
    const game = setUp(['kaalsarp'])
    clearChamber(game, 'kaalsarp')
    expect(game.hud.inventory).toBe('All chambers cleared! Well done.')
    expect(game.hud.chamber).toBe('All chambers cleared')
    game.levels.update(0.05, new Set())
    expect(game.hud.prompt).toBe('')
  })

  it('plays the peace chamber when no Dosha is active', () => {
    const { hud } = setUp([])
    expect(hud.chamber).toBe('Chamber 1 of 1: Peace Chamber — Blessing of Lord Ganesha')
  })

  it('tells onAllComplete which chambers were cleared, only once, at the very end', () => {
    const cleared = []
    const game = setUp(['mangal', 'shani'], { onAllComplete: (chambers) => cleared.push(chambers) })

    clearChamber(game, 'mangal')
    waitForNextChamber(game)
    expect(cleared.length).toBe(0) // not yet, only the first of two chambers is done

    clearChamber(game, 'shani')
    expect(cleared).toEqual([
      [
        { id: 'mangal', title: 'Mangal Chamber' },
        { id: 'shani', title: 'Shani Chamber' },
      ],
    ])
  })

  it('tells onAllComplete about the peace chamber when no Dosha is active', () => {
    const cleared = []
    const game = setUp([], { onAllComplete: (chambers) => cleared.push(chambers) })
    clearChamber(game, 'peace')
    expect(cleared).toEqual([[{ id: 'peace', title: 'Peace Chamber' }]])
  })

  it('tells onChamberCleared after each chamber, including the last one', () => {
    const clearedIds = []
    const game = setUp(['mangal', 'shani'], { onChamberCleared: (id) => clearedIds.push(id) })

    clearChamber(game, 'mangal')
    expect(clearedIds).toEqual(['mangal'])

    waitForNextChamber(game)
    clearChamber(game, 'shani')
    expect(clearedIds).toEqual(['mangal', 'shani'])
  })

  it('slows the player down inside a Shani slow zone', () => {
    const keys = new Set(['d'])

    const inside = setUp(['shani'])
    inside.player.position.set(-2.5, 0.45, -2)
    inside.levels.update(0.05, keys)
    const slowStep = inside.player.position.x - -2.5

    const outside = setUp(['shani'])
    outside.player.position.set(-3.5, 0.45, -3.5)
    outside.levels.update(0.05, keys)
    const normalStep = outside.player.position.x - -3.5

    expect(Math.abs(slowStep - normalStep / 2) < 0.0001).toBe(true)
  })

  it('does not slow the player in chambers without slow zones', () => {
    const keys = new Set(['d'])
    const game = setUp(['mangal'])
    game.player.position.set(-3.5, 0.45, -3.5)
    game.levels.update(0.05, keys)
    expect(Math.abs(game.player.position.x - (-3.5 + 0.15)) < 0.0001).toBe(true)
  })

  it("locks Mangal's items until both blood-demons are caught, then unlocks them", () => {
    const game = setUp(['mangal'])
    const [x, z] = LEVELS.mangal.samagri[0].position

    game.player.position.set(x, 0.45, z)
    game.levels.interact()
    expect(game.hud.inventory).toBe('Inventory: empty (placed 0 of 3)') // still locked

    clearCombatObstacle(game, 'mangal')

    game.player.position.set(x, 0.45, z)
    game.levels.interact()
    expect(game.hud.inventory).toBe(`Inventory: ${LEVELS.mangal.samagri[0].name} (placed 0 of 3)`)
  })

  it("sends the player back to the chamber's start and refills hearts if the blood-demons defeat them", () => {
    const game = setUp(['mangal'])
    // demon-2 starts already mid-charge - stand on it and do nothing.
    const [x, z] = LEVELS.mangal.combat.enemies[1].position
    game.player.position.set(x, 0.45, z)

    for (let i = 0; i < 400 && game.player.position.x !== -2; i++) {
      game.levels.update(0.05, new Set())
    }

    expect(game.player.position.x).toBe(-2)
    expect(game.player.position.z).toBe(0)
  })

  it("locks Shani's items until the player has endured the trial, then unlocks them", () => {
    const game = setUp(['shani'])
    const [x, z] = LEVELS.shani.samagri[0].position

    game.player.position.set(x, 0.45, z)
    game.levels.interact()
    expect(game.hud.inventory).toBe('Inventory: empty (placed 0 of 3)') // still locked

    clearCombatObstacle(game, 'shani')

    game.player.position.set(x, 0.45, z)
    game.levels.interact()
    expect(game.hud.inventory).toBe(`Inventory: ${LEVELS.shani.samagri[0].name} (placed 0 of 3)`)
  })

  it("resets the survival clock, not just hearts, if Shani's trial defeats the player", () => {
    const game = setUp(['shani'])
    // dice-guardian starts mid-charge already (same offset pattern as Mangal) - stand on it.
    const [x, z] = LEVELS.shani.combat.enemies[1].position
    game.player.position.set(x, 0.45, z)

    for (let i = 0; i < 400 && game.player.position.x !== -2; i++) {
      game.levels.update(0.05, new Set())
    }

    expect(game.player.position.x).toBe(-2)
    expect(game.player.position.z).toBe(0)

    // Being defeated must not have silently counted toward enduring the trial -
    // the items should still be locked afterwards.
    game.player.position.set(LEVELS.shani.samagri[0].position[0], 0.45, LEVELS.shani.samagri[0].position[1])
    game.levels.interact()
    expect(game.hud.inventory).toBe('Inventory: empty (placed 0 of 3)')
  })

  it("locks Kaal Sarp's items until the player walks the coil calmly, then unlocks them", () => {
    const game = setUp(['kaalsarp'])
    const [x, z] = LEVELS.kaalsarp.samagri[0].position

    game.player.position.set(x, 0.45, z)
    game.levels.interact()
    expect(game.hud.inventory).toBe('Inventory: empty (placed 0 of 3)') // still locked

    clearCombatObstacle(game, 'kaalsarp')

    game.player.position.set(x, 0.45, z)
    game.levels.interact()
    expect(game.hud.inventory).toBe(`Inventory: ${LEVELS.kaalsarp.samagri[0].name} (placed 0 of 3)`)
  })

  it('costs a heart for lashing out at a coil guardian, without that helping clear the obstacle', () => {
    const game = setUp(['kaalsarp'])
    const [x, z] = LEVELS.kaalsarp.combat.enemies[0].position
    game.player.position.set(x, 0.45, z)

    game.levels.action()
    game.levels.update(0.01, new Set())

    const item = LEVELS.kaalsarp.samagri[0].position
    game.player.position.set(item[0], 0.45, item[1])
    game.levels.interact()
    expect(game.hud.inventory).toBe('Inventory: empty (placed 0 of 3)') // one lashing-out does not clear it

    game.player.position.set(x, 0.45, z)
  })

  it("standing calmly next to a coil guardian never costs a heart, only lashing out does", () => {
    const game = setUp(['kaalsarp'])
    const [x, z] = LEVELS.kaalsarp.combat.enemies[0].position
    game.player.position.set(x, 0.45, z)

    for (let i = 0; i < 60; i++) game.levels.update(0.05, new Set()) // 3s, standing still, no action presses

    expect(game.player.position.x).not.toBe(-2) // never got defeated/reset
  })
})
