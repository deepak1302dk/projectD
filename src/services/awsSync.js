// Saves and loads a player's cleared-chamber progress, using the AWS API built in Part 5
// (API Gateway -> Lambda -> DynamoDB). Only a random player ID and the list of cleared
// chamber ids ever leave the browser — never birth details.

const API_BASE = 'https://1777urgzsc.execute-api.us-east-1.amazonaws.com'
const PLAYER_ID_KEY = 'ajaDoshaPlayerId'

// A random, made-up ID with no personal information in it, used to find this browser's save.
// Pass a storage object in tests; real code should just call getPlayerId().
export function getPlayerId(storage = safeStorage()) {
  try {
    let id = storage.getItem(PLAYER_ID_KEY)
    if (!id) {
      id = randomId()
      storage.setItem(PLAYER_ID_KEY, id)
    }
    return id
  } catch {
    // Storage might be unavailable (e.g. private browsing) — fall back to a one-time ID.
    return randomId()
  }
}

// Sends the list of cleared chamber ids to AWS. Returns true on success, false otherwise —
// saving progress is a bonus, so a failure here should never interrupt the game.
export async function saveProgress(clearedChambers, fetchFunction = (...args) => fetch(...args), storage) {
  try {
    const response = await fetchFunction(`${API_BASE}/progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: getPlayerId(storage), clearedChambers }),
    })
    return response.ok
  } catch {
    return false
  }
}

// Fetches the saved cleared-chamber list for this browser.
// Returns [] if there is none, or if the service can't be reached.
export async function loadProgress(fetchFunction = (...args) => fetch(...args), storage) {
  try {
    const response = await fetchFunction(`${API_BASE}/progress?playerId=${encodeURIComponent(getPlayerId(storage))}`)
    if (!response.ok) return []
    const data = await response.json()
    return Array.isArray(data.clearedChambers) ? data.clearedChambers : []
  } catch {
    return []
  }
}

function safeStorage() {
  if (typeof localStorage !== 'undefined') return localStorage
  // No browser storage in this environment — a tiny stand-in keeps things working the same way.
  const memory = new Map()
  return { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) }
}

function randomId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `player-${Date.now()}-${Math.random().toString(16).slice(2)}`
}
