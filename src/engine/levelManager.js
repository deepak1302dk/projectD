import { LEVELS } from './levels/index.js'
import { buildRoom } from './room.js'
import { createRitual } from './ritual.js'
import { createCombatEncounter } from './combat.js'
import { movePlayer, resetPlayer } from './player.js'

const NEXT_CHAMBER_DELAY = 1.5 // seconds to wait after clearing a chamber before the next one opens

// The second line of the HUD's instructions - different per chamber, so it
// never tells the player to press a key that does nothing here.
function instructionsFor(combat) {
  const move = 'Move with WASD or the arrow keys.'
  if (!combat) return move
  if (combat.mode === 'endure') return `${move} There's nothing to catch here - just survive the trial.`
  if (combat.mode === 'restraint') return `${move} Don't press SPACE near the coil - that only makes it worse.`
  return `${move} Press SPACE to catch an enemy while it's vulnerable.`
}

// Runs the chambers one after another. chamberIds is the list from the Dosha engine
// (for example ['mangal', 'kaalsarp']). An empty list plays the peace chamber.
// onAllComplete(clearedChambers), if given, is called once, after the last chamber is cleared,
// with the list of chambers played: [{ id, title }, ...].
// onChamberCleared(id), if given, is called after each chamber (including the last one) is
// cleared, with just that chamber's id — used to save progress as the player goes.
export function createLevelManager({ scene, hud, player, chamberIds, onAllComplete, onChamberCleared, onChamberStart }) {
  const queue = chamberIds.length > 0 ? chamberIds : ['peace']

  let index = 0
  let level = null
  let room = null
  let ritual = null
  let combat = null
  let finished = false
  let countdown = null // seconds until the next chamber opens, or null
  let pendingAction = false // set by action(), consumed by the next update()

  // Builds chamber number i (starting at 0), after removing the previous one.
  function load(i) {
    if (combat) combat.dispose()
    if (ritual) ritual.dispose()
    if (room) room.dispose()

    index = i
    level = LEVELS[queue[i]]
    room = buildRoom(scene, level.theme)
    combat = level.combat
      ? createCombatEncounter(scene, level.combat, { onDefeat: onPlayerDefeated })
      : null
    ritual = createRitual(scene, hud, level, onChamberComplete, {
      canPickup: combat ? () => combat.cleared : undefined,
    })
    resetPlayer(player)
    hud.setChamber(
      ritual.deityName
        ? `Chamber ${i + 1} of ${queue.length}: ${level.title} — Blessing of ${ritual.deityName}`
        : `Chamber ${i + 1} of ${queue.length}: ${level.title}`,
    )
    hud.setHealth?.(combat ? { current: combat.health, max: combat.maxHealth } : null)
    hud.setInstructions?.(instructionsFor(combat))
    hud.setCatchButtonVisible?.(Boolean(combat && combat.mode === 'catch'))
    onChamberStart?.()
  }

  // Called when the player's hearts run out during a chamber's obstacle: sends
  // them back to the chamber's start and restarts the obstacle from scratch.
  function onPlayerDefeated() {
    resetPlayer(player)
    combat.reset()
    hud.setHealth?.({ current: combat.health, max: combat.maxHealth })
  }

  // Called by the ritual when the player steps through the portal.
  function onChamberComplete() {
    onChamberCleared?.(queue[index])
    if (index + 1 < queue.length) {
      hud.setInventory(`${level.title} cleared! The next chamber is opening...`)
      countdown = NEXT_CHAMBER_DELAY
    } else {
      finished = true
      hud.setInventory('All chambers cleared! Well done.')
      hud.setChamber('All chambers cleared')
      onAllComplete?.(queue.map((id) => ({ id, title: LEVELS[id].title })))
    }
  }

  // How fast the player moves at the current spot: 1 normally, slower inside a slow zone.
  function speedFactorAt(position) {
    for (const zone of room.slowZones) {
      if (Math.hypot(position.x - zone.x, position.z - zone.z) <= zone.radius) {
        return level.slowFactor ?? 0.5
      }
    }
    return 1
  }

  // Called when the player presses E.
  function interact() {
    if (!finished) ritual.interact(player.position)
  }

  // Called when the player presses the catch/attack key (SPACE, or the on-screen
  // catch button). Only chambers with a combat obstacle do anything with this.
  function action() {
    pendingAction = true
  }

  // Called every frame.
  function update(delta, keys) {
    if (countdown !== null) {
      countdown -= delta
      if (countdown <= 0) {
        countdown = null
        load(index + 1)
      }
    }

    movePlayer(player, keys, delta, ritual.havanKund, speedFactorAt(player.position))

    if (combat && !combat.cleared && !finished) {
      combat.update(delta, player.position, pendingAction)
      hud.setHealth?.({ current: combat.health, max: combat.maxHealth })
    }
    pendingAction = false

    const combatActive = combat && !combat.cleared
    hud.setPrompt(
      finished ? '' : combatActive ? combat.getPrompt(player.position) : ritual.getPrompt(player.position),
    )
    ritual.update(delta)
  }

  load(0)

  return { interact, action, update }
}
