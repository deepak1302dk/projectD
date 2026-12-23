// Draws the page text (title, chamber name, inventory line, "Press E" prompt) and the box the 3D scene goes in.
export function createHud() {
  document.querySelector('#app').innerHTML = `
  <main class="game">
    <h1>Aja Doshanirvarana</h1>
    <p id="chamberName" class="chamber-name"></p>
    <p id="instructions">Move with WASD or the arrow keys.</p>
    <p id="health" class="health-line"></p>
    <p id="inventory">Inventory: empty</p>
    <p id="interactionPrompt"></p>
    <div id="scene">
      <div id="loadingOverlay" class="loading-overlay">
        <div class="spinner"></div>
        <p>Preparing the chambers...</p>
      </div>
    </div>
    <div class="touch-controls">
      <div class="dpad">
        <button id="touchUp" class="dpad-btn dpad-up" aria-label="Move up">&#9650;</button>
        <button id="touchLeft" class="dpad-btn dpad-left" aria-label="Move left">&#9664;</button>
        <button id="touchRight" class="dpad-btn dpad-right" aria-label="Move right">&#9654;</button>
        <button id="touchDown" class="dpad-btn dpad-down" aria-label="Move down">&#9660;</button>
      </div>
      <div class="action-buttons">
        <button id="touchCatch" class="catch-btn" aria-label="Catch" style="visibility: hidden">&#9995;</button>
        <button id="touchInteract" class="interact-btn" aria-label="Interact">E</button>
      </div>
    </div>
  </main>
`

  const chamberName = document.querySelector('#chamberName')
  const instructions = document.querySelector('#instructions')
  const health = document.querySelector('#health')
  const inventory = document.querySelector('#inventory')
  const interactionPrompt = document.querySelector('#interactionPrompt')
  const loadingOverlay = document.querySelector('#loadingOverlay')
  const touchCatch = document.querySelector('#touchCatch')

  return {
    sceneContainer: document.querySelector('#scene'),
    // Changes the chamber name on screen.
    setChamber(text) {
      chamberName.textContent = text
    },
    // Changes the "Move with WASD..." line - different chambers need a
    // different second sentence here (catch / endure / nothing at all).
    setInstructions(text) {
      instructions.textContent = text
    },
    // Shows or hides the on-screen catch button - there is no point showing
    // it (or mentioning SPACE) in a chamber that has nothing to catch.
    setCatchButtonVisible(visible) {
      if (!touchCatch) return
      touchCatch.style.visibility = visible ? 'visible' : 'hidden'
    },
    // Changes the inventory line on screen.
    setInventory(text) {
      inventory.textContent = text
    },
    // Shows the player's hearts for a chamber with a combat obstacle, or clears
    // the line (pass null) for a chamber without one.
    setHealth(state) {
      if (!state) {
        health.textContent = ''
        return
      }
      const current = Math.max(state.current, 0)
      health.textContent = '❤️'.repeat(current) + '🖤'.repeat(Math.max(state.max - current, 0))
    },
    // Changes the "Press E ..." line on screen.
    setPrompt(text) {
      interactionPrompt.textContent = text
    },
    // Fades out and removes the "Preparing the chambers..." overlay, once the 3D
    // models have finished loading and the scene is ready to show.
    hideLoading() {
      if (!loadingOverlay) return
      loadingOverlay.classList.add('loading-overlay-hidden')
      loadingOverlay.addEventListener(
        'transitionend',
        () => loadingOverlay.remove(),
        { once: true },
      )
    },
  }
}
