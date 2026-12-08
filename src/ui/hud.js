// Draws the page text (title, chamber name, inventory line, "Press E" prompt) and the box the 3D scene goes in.
export function createHud() {
  document.querySelector('#app').innerHTML = `
  <main class="game">
    <h1>Aja Doshanirvarana</h1>
    <p id="chamberName" class="chamber-name"></p>
    <p>Move with WASD or the arrow keys</p>
    <p id="inventory">Inventory: empty</p>
    <p id="interactionPrompt"></p>
    <div id="scene"></div>
  </main>
`

  const chamberName = document.querySelector('#chamberName')
  const inventory = document.querySelector('#inventory')
  const interactionPrompt = document.querySelector('#interactionPrompt')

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
  }
}
