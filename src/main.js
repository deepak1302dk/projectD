import './style.css'
import { createHud } from './ui/hud.js'
import { createScene } from './engine/scene.js'
import { createPlayer, createInput, movePlayer } from './engine/player.js'
import { createRitual } from './engine/ritual.js'

// Set everything up.
const hud = createHud()
const { scene, camera, renderer } = createScene(hud.sceneContainer)
const ritual = createRitual(scene, hud)
const player = createPlayer(scene)
const keys = createInput(() => ritual.interact(player.position))

let previousTime = 0

// Runs about 60 times a second: move the player, update the prompt, draw the picture.
function animate(time) {
  requestAnimationFrame(animate)

  const delta = Math.min((time - previousTime) / 1000, 0.05)
  previousTime = time

  movePlayer(player, keys, delta, ritual.havanKund)
  hud.setPrompt(ritual.getPrompt(player.position))
  renderer.render(scene, camera)
}

requestAnimationFrame(animate)