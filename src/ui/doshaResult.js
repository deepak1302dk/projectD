const DOSHA_NAMES = {
  mangal: 'Mangal Dosha',
  shani: 'Shani Dosha',
  kaalsarp: 'Kaal Sarp Dosha',
}

// Shows which Doshas were found and which chambers the player must clear.
// onEnter starts the game. onBack returns to the birth form.
export function showDoshaResult(app, result, onEnter, onBack) {
  app.innerHTML = `
    <main class="screen">
      <h1>Your chambers</h1>
      <p id="summary"></p>
      <ul id="doshaList" class="dosha-list"></ul>
      <details class="chart-details">
        <summary>Show my birth chart</summary>
        <pre id="chartText"></pre>
      </details>
      <div class="buttons">
        <button id="backButton" type="button" class="secondary">Change details</button>
        <button id="enterButton" type="button">Enter the temple</button>
      </div>
    </main>
  `

  const count = result.chambers.length
  app.querySelector('#summary').textContent =
    count > 0
      ? `You must clear ${count} ${count === 1 ? 'chamber' : 'chambers'}.`
      : 'No active Doshas were found. Your chart is peaceful.'

  const list = app.querySelector('#doshaList')
  for (const dosha of result.details) {
    const item = document.createElement('li')
    item.className = dosha.active ? 'active' : 'inactive'

    const name = document.createElement('strong')
    name.textContent = `${DOSHA_NAMES[dosha.id]}: ${dosha.active ? 'active' : 'not active'}`

    const reason = document.createElement('span')
    reason.textContent = dosha.reason

    item.append(name, reason)
    list.append(item)
  }

  app.querySelector('#chartText').textContent = Object.entries(result.chartSummary)
    .map(([name, text]) => `${name}: ${text}`)
    .join('\n')

  app.querySelector('#backButton').addEventListener('click', onBack)
  app.querySelector('#enterButton').addEventListener('click', onEnter)
}
