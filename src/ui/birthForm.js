import { parseFormValues } from './formValues.js'

// A few big cities so the player does not have to look up latitude and longitude.
const CITIES = [
  { name: 'Delhi', latitude: 28.6139, longitude: 77.209 },
  { name: 'Mumbai', latitude: 19.076, longitude: 72.8777 },
  { name: 'Chennai', latitude: 13.0827, longitude: 80.2707 },
  { name: 'Kolkata', latitude: 22.5726, longitude: 88.3639 },
  { name: 'Bengaluru', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Hyderabad', latitude: 17.385, longitude: 78.4867 },
  { name: 'Ahmedabad', latitude: 23.0225, longitude: 72.5714 },
  { name: 'Pune', latitude: 18.5204, longitude: 73.8567 },
  { name: 'Jaipur', latitude: 26.9124, longitude: 75.7873 },
  { name: 'Lucknow', latitude: 26.8467, longitude: 80.9462 },
]

const STORAGE_KEY = 'ajaDoshaBirthForm'

// Reads the details saved in this browser last time (if any).
function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {}
  } catch {
    return {}
  }
}

// Saves the details in this browser only, so the player does not retype them while testing.
function saveValues(values) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(values))
  } catch {
    // Saving is optional. If the browser refuses, the form still works.
  }
}

// Shows the birth form. When the player submits, onSubmit(birth) is called.
// onSubmit returns an error message to show, or null when everything went fine.
export function showBirthForm(app, onSubmit) {
  const saved = loadSaved()
  const cityOptions = CITIES.map((city, index) => `<option value="${index}">${city.name}</option>`).join('')

  app.innerHTML = `
    <main class="screen">
      <h1>Aja Doshanirvarana</h1>
      <p>Enter your birth details. The game finds your Doshas and builds a temple chamber for each one.</p>
      <form id="birthForm" class="birth-form" novalidate>
        <label>Pick a city (optional)
          <select id="city"><option value="">Choose a city...</option>${cityOptions}</select>
        </label>
        <label>Date of birth
          <input id="date" type="date">
        </label>
        <label>Time of birth
          <input id="time" type="time">
        </label>
        <label>Time zone (hours from UTC, India is 5.5)
          <input id="timezone" type="number" step="0.25" value="5.5">
        </label>
        <label>Latitude
          <input id="latitude" type="number" step="any">
        </label>
        <label>Longitude (east is positive)
          <input id="longitude" type="number" step="any">
        </label>
        <p id="formError" class="form-error" role="alert"></p>
        <button type="submit">Find my Doshas</button>
        <p class="note">For entertainment only. Your details stay in this browser and are not sent anywhere.</p>
      </form>
    </main>
  `

  const form = app.querySelector('#birthForm')
  const field = (id) => app.querySelector(`#${id}`)
  const fieldNames = ['date', 'time', 'timezone', 'latitude', 'longitude']

  for (const name of fieldNames) {
    if (saved[name] !== undefined && saved[name] !== '') field(name).value = saved[name]
  }

  // Picking a city fills in latitude, longitude and the India time zone.
  field('city').addEventListener('change', (event) => {
    const city = CITIES[event.target.value]
    if (!city) return
    field('latitude').value = city.latitude
    field('longitude').value = city.longitude
    field('timezone').value = 5.5
  })

  form.addEventListener('submit', (event) => {
    event.preventDefault()

    // Grab the error box first: a successful submit replaces the whole form with the results screen.
    const errorBox = field('formError')

    const values = {}
    for (const name of fieldNames) values[name] = field(name).value
    saveValues(values)

    const parsed = parseFormValues(values)
    const message = parsed.error ?? onSubmit(parsed.birth)
    errorBox.textContent = message ?? ''
  })
}
