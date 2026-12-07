import './style.css'
import { calculateDoshas } from './astro/index.js'
import { showBirthForm } from './ui/birthForm.js'
import { showDoshaResult } from './ui/doshaResult.js'
import { createHud } from './ui/hud.js'
import { createScene } from './engine/scene.js'
import { createPlayer, createInput, movePlayer } from './engine/player.js'
import { createRitual } from './engine/ritual.js'

const app = document.querySelector('#app')

// Starts the 3D room. The chambers list will choose which rooms to build in a later step.
function startGame(chambers) {
  console.log('Chambers to clear:', chambers)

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
}

// Shows the birth form, then the results, then the game.
function showForm() {
  showBirthForm(app, (birth) => {
    const result = calculateDoshas(birth)
    if (result.error) return result.error

    showDoshaResult(app, result, () => startGame(result.chambers), showForm)
    return null
  })
}

showForm()