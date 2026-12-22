// Wires up the on-screen D-pad and "E" button (see hud.js) so the game is playable
// on a phone or tablet, which has no keyboard. The buttons feed the exact same
// `keys` set the keyboard uses, so none of the movement or interaction code needs
// to know or care whether a key came from a real keyboard or a tapped button.
// The buttons themselves are only shown on touch devices - see the
// "(hover: none) and (pointer: coarse)" rule in style.css - so this never affects
// anything on desktop.
const DIRECTION_KEYS = {
  touchUp: 'arrowup',
  touchDown: 'arrowdown',
  touchLeft: 'arrowleft',
  touchRight: 'arrowright',
}

export function wireTouchControls(keys, onInteract, onAction) {
  Object.entries(DIRECTION_KEYS).forEach(([buttonId, key]) => {
    const button = document.getElementById(buttonId)
    if (!button) return

    const press = (event) => {
      event.preventDefault()
      keys.add(key)
    }
    const release = (event) => {
      event.preventDefault()
      keys.delete(key)
    }

    // Pointer events cover touch, mouse and pen with one set of listeners.
    // "leave"/"cancel" make sure a finger sliding off the button still releases it,
    // instead of leaving the player stuck walking in one direction.
    button.addEventListener('pointerdown', press)
    button.addEventListener('pointerup', release)
    button.addEventListener('pointerleave', release)
    button.addEventListener('pointercancel', release)
  })

  const interactButton = document.getElementById('touchInteract')
  if (interactButton) {
    interactButton.addEventListener('pointerdown', (event) => {
      event.preventDefault()
      onInteract()
    })
  }

  // The catch/attack button, used by chambers that have a combat obstacle
  // (see src/engine/combat.js). Harmless to leave wired on chambers without one.
  const catchButton = document.getElementById('touchCatch')
  if (catchButton) {
    catchButton.addEventListener('pointerdown', (event) => {
      event.preventDefault()
      onAction?.()
    })
  }
}
