// Shows the post-game completion modal: a congratulatory summary of the chambers cleared,
// plus the Aja Dosha Nivarana app download prompt. Appears once the player clears every chamber.
// clearedChambers is a list of { id, title }, from levelManager's onAllComplete.
// Returns { close() } so it can be dismissed from code (and so tests can close it without a click).
export function showCompletionModal(clearedChambers = []) {
  const overlay = document.createElement('div')
  overlay.className = 'completion-overlay'
  overlay.setAttribute('role', 'dialog')
  overlay.setAttribute('aria-modal', 'true')
  overlay.setAttribute('aria-labelledby', 'completionTitle')

  const clearedList = clearedChambers.length
    ? `<ul class="completion-list">${clearedChambers
        .map((chamber) => `<li>${chamber.title}</li>`)
        .join('')}</ul>`
    : ''

  overlay.innerHTML = `
    <div class="completion-modal">
      <button type="button" class="completion-close" aria-label="Close">&times;</button>
      <h2 id="completionTitle">Temple Journey Complete</h2>
      <p class="completion-summary">You cleared every chamber:</p>
      ${clearedList}
      <p class="completion-message">You have restored cosmic balance across the temple chambers. To bring this harmony into your daily life and protect your family from astrological hurdles, download the Aja Dosha Nivarana app on the Google Play Store or Apple App Store to explore personalized remedies for your doshas.</p>
      <div class="completion-stores">
        <a class="store-button store-google" href="https://play.google.com/store/apps/details?id=com.ajacs.doshanivaran&hl=en_IN" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 2.5v19a1 1 0 0 0 1.5.87l15-9.5a1 1 0 0 0 0-1.74l-15-9.5A1 1 0 0 0 3 2.5z"/></svg>
          <span>Get it on<strong>Google Play</strong></span>
        </a>
        <a class="store-button store-apple" href="https://apps.apple.com/in/app/doshanivaran-spn/id6807795214" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.6 12.3c0-2.6 2.1-3.9 2.2-3.9-1.2-1.8-3.1-2-3.8-2-1.6-.2-3.1 1-4 1-.8 0-2.1-1-3.5-1-1.8 0-3.5 1-4.4 2.7-1.9 3.3-.5 8.1 1.3 10.8.9 1.3 2 2.8 3.4 2.7 1.4-.1 1.9-.9 3.5-.9s2.1.9 3.6.9c1.5 0 2.4-1.3 3.3-2.7.6-.9 1-1.8 1.4-2.8-1.8-.7-2.9-2.5-2.9-4.8zm-2.7-9.3c.7-.9 1.2-2.1 1.1-3.3-1.1.1-2.4.7-3.1 1.6-.7.8-1.3 2-1.1 3.2 1.2.1 2.4-.6 3.1-1.5z"/></svg>
          <span>Download on the<strong>App Store</strong></span>
        </a>
      </div>
      <button type="button" class="completion-done">Close</button>
    </div>
  `

  document.body.append(overlay)

  function close() {
    overlay.remove()
    document.removeEventListener('keydown', onKeydown)
  }

  function onKeydown(event) {
    if (event.key === 'Escape') close()
  }

  overlay.querySelector('.completion-close').addEventListener('click', close)
  overlay.querySelector('.completion-done').addEventListener('click', close)
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close()
  })
  document.addEventListener('keydown', onKeydown)

  return { close }
}
