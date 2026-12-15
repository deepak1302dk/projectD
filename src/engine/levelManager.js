import { LEVELS } from './levels/index.js'
import { buildRoom } from './room.js'
import { createRitual } from './ritual.js'
import { movePlayer, resetPlayer } from './player.js'

const NEXT_CHAMBER_DELAY = 1.5 // seconds to wait after clearing a chamber before the next one opens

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
  let finished = false
  let countdown = null // seconds until the next chamber opens, or null

  // Builds chamber number i (starting at 0), after removing the previous one.
  function load(i) {
    if (ritual) ritual.dispose()
    if (room) room.dispose()

    index = i
    level = LEVELS[queue[i]]
    room = buildRoom(scene, level.theme)
    ritual = createRitual(scene, hud, level, onChamberComplete)
    resetPlayer(player)
    hud.setChamber(
      ritual.deityName
        ? `Chamber ${i + 1} of ${queue.length}: ${level.title} — Blessing of ${ritual.deityName}`
        : `Chamber ${i + 1} of ${queue.length}: ${level.title}`,
    )
    onChamberStart?.()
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
    hud.setPrompt(finished ? '' : ritual.getPrompt(player.position))
    ritual.update(delta)
  }

  load(0)

  return { interact, update }
}
