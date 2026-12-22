import './style.css'
import { calculateDoshas } from './astro/index.js'
import { showBirthForm } from './ui/birthForm.js'
import { showDoshaResult } from './ui/doshaResult.js'
import { createHud } from './ui/hud.js'
import { createScene } from './engine/scene.js'
import { createPlayer, createInput } from './engine/player.js'
import { createLevelManager } from './engine/levelManager.js'
import { LEVELS } from './engine/levels/index.js'
import { showCompletionModal } from './ui/completionModal.js'
import { saveProgress } from './services/awsSync.js'
import { preloadModels } from './engine/models.js'
import { wireTouchControls } from './ui/touchControls.js'

const app = document.querySelector('#app')

// Starts the game with the chambers the Dosha engine found.
async function startGame(chambers) {
  const hud = createHud()
  await preloadModels()
  const { scene, camera, renderer, cameraRig } = createScene(hud.sceneContainer)
  const player = createPlayer(scene)
  const clearedSoFar = []
  const levels = createLevelManager({
    scene,
    hud,
    player,
    chamberIds: chambers,
    onChamberCleared: (id) => {
      clearedSoFar.push(id)
      saveProgress(clearedSoFar) // saves silently in the background; a failure here is not shown to the player
    },
    onAllComplete: (cleared) => showCompletionModal(cleared),
    onChamberStart: () => cameraRig.playIntro(),
  })
  const keys = createInput(() => levels.interact(), () => levels.action())
  wireTouchControls(keys, () => levels.interact(), () => levels.action())
  hud.hideLoading()

  let previousTime = 0

  // Runs about 60 times a second: move the player, update the prompt, draw the picture.
  function animate(time) {
    requestAnimationFrame(animate)

    const delta = Math.min((time - previousTime) / 1000, 0.05)
    previousTime = time

    levels.update(delta, keys)
    cameraRig.update(delta)
    renderer.render(scene, camera)
  }

  requestAnimationFrame(animate)
}

// Testing shortcut: open the game with ?dosha=mangal,shani to skip the form.
// Use ?dosha=none to see the peace chamber. Returns null when the shortcut is not used.
function chambersFromAddress() {
  const params = new URLSearchParams(window.location.search)
  if (!params.has('dosha')) return null
  return params.get('dosha').split(',').filter((id) => id in LEVELS)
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

const shortcut = chambersFromAddress()
if (shortcut === null) {
  showForm()
} else {
  startGame(shortcut)
}
