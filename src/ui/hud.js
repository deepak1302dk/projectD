// Draws the page text (title, chamber name, inventory line, "Press E" prompt) and the box the 3D scene goes in.
export function createHud() {
  document.querySelector('#app').innerHTML = `
  <main class="game">
    <h1>Aja Doshanirvarana</h1>
    <p id="chamberName" class="chamber-name"></p>
    <p>Move with WASD or the arrow keys</p>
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
      <button id="touchInteract" class="interact-btn" aria-label="Interact">E</button>
    </div>
  </main>
`

  const chamberName = document.querySelector('#chamberName')
  const inventory = document.querySelector('#inventory')
  const interactionPrompt = document.querySelector('#interactionPrompt')
  const loadingOverlay = document.querySelector('#loadingOverlay')

  return {
    sceneContainer: document.querySelector('#scene'),
    // Changes the chamber name on screen.
    setChamber(text) {
      chamberName.textContent = text
    },
    // Changes the inventory line on screen.
    setInventory(text) {
      inventory.textContent = text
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
