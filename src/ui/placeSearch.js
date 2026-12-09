// Searches for towns and villages anywhere in India using the free Open-Meteo place search
// (place data from GeoNames). Used by the birth form to fill in latitude and longitude.

const SEARCH_URL = 'https://geocoding-api.open-meteo.com/v1/search'

// The place service sometimes spells names with accent marks (e.g. "Bhīmavaram", "Godāvari").
// This removes them so the label reads with plain letters.
function stripAccents(text) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '')
}

// A readable name such as "Bhimavaram, West Godavari, Andhra Pradesh".
export function placeLabel(result) {
  const parts = [result.name, result.admin3, result.admin2, result.admin1].map((part) =>
    part ? stripAccents(part) : part,
  )
  return parts.filter((part, index) => part && parts.indexOf(part) === index).join(', ')
}

// Asks the service for places matching the text, anywhere in India.
async function fetchPlaces(name, fetchFunction) {
  const url = `${SEARCH_URL}?name=${encodeURIComponent(name)}&count=100&language=en&format=json&countryCode=IN`
  const response = await fetchFunction(url)
  if (!response.ok) throw new Error(`Place search failed with status ${response.status}`)
  const data = await response.json()
  return data.results ?? []
}

// Returns { places } (possibly empty) or { error }. Each place has label, latitude, longitude.
// fetchFunction can be replaced in tests.
export async function searchPlaces(text, fetchFunction = (...args) => fetch(...args)) {
  // Commas have a special meaning for the service, so remove any the player typed.
  const query = text.replace(/,/g, ' ').replace(/\s+/g, ' ').trim()
  if (query.length < 3) return { places: [], tooShort: true }

  try {
    const results = await fetchPlaces(query, fetchFunction)

    const seen = new Set()
    const places = results
      .filter((result) => (seen.has(result.id) ? false : seen.add(result.id)))
      .sort((a, b) => (b.population ?? 0) - (a.population ?? 0) || a.name.localeCompare(b.name))
      .map((result) => ({
        label: placeLabel(result),
        latitude: result.latitude,
        longitude: result.longitude,
      }))

    return { places }
  } catch {
    return {
      error:
        'The place search is not available right now. Pick a major town from the list, or type the latitude and longitude yourself.',
    }
  }
}
