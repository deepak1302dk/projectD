import { parseFormValues } from './formValues.js'
import { searchPlaces } from './placeSearch.js'

// Major towns to pick from if the place search is not available, grouped by state so the
// dropdown stays easy to scan. Each group becomes its own <optgroup>.
const TOWN_GROUPS = [
  {
    state: 'Telangana',
    towns: [
      { name: 'Hyderabad', latitude: 17.385, longitude: 78.4867 },
      { name: 'Warangal', latitude: 17.9689, longitude: 79.5941 },
      { name: 'Karimnagar', latitude: 18.4386, longitude: 79.1288 },
      { name: 'Nizamabad', latitude: 18.6725, longitude: 78.0941 },
      { name: 'Khammam', latitude: 17.2473, longitude: 80.1514 },
      { name: 'Nalgonda', latitude: 17.0575, longitude: 79.269 },
      { name: 'Mahabubnagar', latitude: 16.7488, longitude: 77.9855 },
      { name: 'Adilabad', latitude: 19.6641, longitude: 78.532 },
      { name: 'Godavarikhani', latitude: 18.7519, longitude: 79.5133 },
    ],
  },
  {
    state: 'Andhra Pradesh',
    towns: [
      { name: 'Visakhapatnam', latitude: 17.6868, longitude: 83.2185 },
      { name: 'Vijayawada', latitude: 16.5062, longitude: 80.648 },
      { name: 'Guntur', latitude: 16.3067, longitude: 80.4365 },
      { name: 'Tirupati', latitude: 13.6288, longitude: 79.4192 },
      { name: 'Nellore', latitude: 14.4426, longitude: 79.9865 },
      { name: 'Kurnool', latitude: 15.8281, longitude: 78.0373 },
      { name: 'Rajahmundry', latitude: 17.0005, longitude: 81.804 },
      { name: 'Kakinada', latitude: 16.9891, longitude: 82.2475 },
      { name: 'Anantapur', latitude: 14.6819, longitude: 77.6006 },
      { name: 'Kadapa', latitude: 14.4673, longitude: 78.8242 },
      { name: 'Ongole', latitude: 15.5057, longitude: 80.0499 },
      { name: 'Eluru', latitude: 16.7107, longitude: 81.0952 },
      { name: 'Machilipatnam', latitude: 16.1875, longitude: 81.1389 },
      { name: 'Srikakulam', latitude: 18.2949, longitude: 83.8938 },
      { name: 'Vizianagaram', latitude: 18.1067, longitude: 83.3956 },
    ],
  },
  {
    state: 'Other states',
    towns: [
      { name: 'Itanagar (Arunachal Pradesh)', latitude: 27.0844, longitude: 93.6053 },
      { name: 'Guwahati (Assam)', latitude: 26.1445, longitude: 91.7362 },
      { name: 'Patna (Bihar)', latitude: 25.5941, longitude: 85.1376 },
      { name: 'Raipur (Chhattisgarh)', latitude: 21.2514, longitude: 81.6296 },
      { name: 'Panaji (Goa)', latitude: 15.4909, longitude: 73.8278 },
      { name: 'Ahmedabad (Gujarat)', latitude: 23.0225, longitude: 72.5714 },
      { name: 'Chandigarh (Haryana)', latitude: 30.7333, longitude: 76.7794 },
      { name: 'Shimla (Himachal Pradesh)', latitude: 31.1048, longitude: 77.1734 },
      { name: 'Srinagar (Jammu and Kashmir)', latitude: 34.0837, longitude: 74.7973 },
      { name: 'Ranchi (Jharkhand)', latitude: 23.3441, longitude: 85.3096 },
      { name: 'Bengaluru (Karnataka)', latitude: 12.9716, longitude: 77.5946 },
      { name: 'Thiruvananthapuram (Kerala)', latitude: 8.5241, longitude: 76.9366 },
      { name: 'Bhopal (Madhya Pradesh)', latitude: 23.2599, longitude: 77.4126 },
      { name: 'Mumbai (Maharashtra)', latitude: 19.076, longitude: 72.8777 },
      { name: 'Imphal (Manipur)', latitude: 24.817, longitude: 93.9368 },
      { name: 'Shillong (Meghalaya)', latitude: 25.5788, longitude: 91.8933 },
      { name: 'Aizawl (Mizoram)', latitude: 23.7271, longitude: 92.7176 },
      { name: 'Kohima (Nagaland)', latitude: 25.6751, longitude: 94.1086 },
      { name: 'Bhubaneswar (Odisha)', latitude: 20.2961, longitude: 85.8245 },
      { name: 'Ludhiana (Punjab)', latitude: 30.901, longitude: 75.8573 },
      { name: 'Jaipur (Rajasthan)', latitude: 26.9124, longitude: 75.7873 },
      { name: 'Gangtok (Sikkim)', latitude: 27.3389, longitude: 88.6065 },
      { name: 'Chennai (Tamil Nadu)', latitude: 13.0827, longitude: 80.2707 },
      { name: 'Agartala (Tripura)', latitude: 23.8315, longitude: 91.2868 },
      { name: 'Lucknow (Uttar Pradesh)', latitude: 26.8467, longitude: 80.9462 },
      { name: 'Dehradun (Uttarakhand)', latitude: 30.3165, longitude: 78.0322 },
      { name: 'Kolkata (West Bengal)', latitude: 22.5726, longitude: 88.3639 },
    ],
  },
]

// Flat list, kept for looking a town up by its dropdown index.
const MAJOR_TOWNS = TOWN_GROUPS.flatMap((group) => group.towns)

const STORAGE_KEY = 'ajaDoshaBirthForm'
const SEARCH_DELAY = 350 // milliseconds to wait after typing before searching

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
// search can be replaced in tests.
export function showBirthForm(app, onSubmit, search = searchPlaces) {
  const saved = loadSaved()
  let townIndex = 0
  const townOptions = TOWN_GROUPS.map(
    (group) =>
      `<optgroup label="${group.state}">${group.towns
        .map((town) => `<option value="${townIndex++}">${town.name}</option>`)
        .join('')}</optgroup>`,
  ).join('')

  app.innerHTML = `
    <main class="screen">
      <h1>Aja Doshanirvarana</h1>
      <p>Enter your birth details. The game finds your Doshas and builds a temple chamber for each one.</p>
      <form id="birthForm" class="birth-form" novalidate>
        <label>Birth place (search a town or village anywhere in India)
          <input id="placeSearch" type="search" placeholder="Start typing, for example Bhimavaram" autocomplete="off">
        </label>
        <ul id="placeResults" class="place-results"></ul>
        <p id="placeStatus" class="place-status"></p>
        <label>Or pick a major town
          <select id="town"><option value="">Choose a town...</option>${townOptions}</select>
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
        <label>Latitude (filled in when you choose a place)
          <input id="latitude" type="number" step="any">
        </label>
        <label>Longitude (east is positive)
          <input id="longitude" type="number" step="any">
        </label>
        <p id="formError" class="form-error" role="alert"></p>
        <button type="submit">Find my Doshas</button>
        <p class="note">For entertainment only. Your birth details stay in this browser. When you search for a place, only the place name you type is sent to the free Open-Meteo location service (place data from GeoNames).</p>
      </form>
    </main>
  `

  const form = app.querySelector('#birthForm')
  const field = (id) => app.querySelector(`#${id}`)
  const fieldNames = ['date', 'time', 'timezone', 'latitude', 'longitude']
  const status = field('placeStatus')
  const results = field('placeResults')

  for (const name of fieldNames) {
    if (saved[name] !== undefined && saved[name] !== '') field(name).value = saved[name]
  }

  let chosenPlace = saved.place ?? ''
  if (chosenPlace) field('placeSearch').value = chosenPlace

  // Fills in the coordinates for a chosen place, and shows its name in the search box itself.
  function choosePlace(label, latitude, longitude) {
    field('latitude').value = latitude
    field('longitude').value = longitude
    field('timezone').value = 5.5
    chosenPlace = label
    field('placeSearch').value = label
    status.textContent = ''
    results.replaceChildren()
  }

  // Typing in the search box: wait a moment, search, then show the matching places.
  let timer = null
  let latestSearch = 0

  field('placeSearch').addEventListener('input', (event) => {
    clearTimeout(timer)
    const text = event.target.value

    if (text.trim().length < 3) {
      results.replaceChildren()
      status.textContent = text.trim().length === 0 ? '' : 'Type at least 3 letters.'
      return
    }

    status.textContent = 'Searching...'
    timer = setTimeout(async () => {
      const thisSearch = (latestSearch += 1)
      const outcome = await search(text)
      if (thisSearch !== latestSearch) return // a newer search has started

      results.replaceChildren()
      if (outcome.error) {
        status.textContent = outcome.error
        return
      }
      if (outcome.places.length === 0) {
        status.textContent =
          'No place found. Try another spelling, pick a major town, or type the latitude and longitude yourself.'
        return
      }

      status.textContent = `${outcome.places.length} found. Choose your birth place:`
      for (const place of outcome.places) {
        const item = document.createElement('li')
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'place-option'
        button.textContent = place.label
        button.addEventListener('click', () => choosePlace(place.label, place.latitude, place.longitude))
        item.append(button)
        results.append(item)
      }
    }, SEARCH_DELAY)
  })

  // Picking a major town fills in latitude, longitude and the India time zone.
  field('town').addEventListener('change', (event) => {
    const town = MAJOR_TOWNS[event.target.value]
    if (!town) return
    choosePlace(`${town.name} (major town)`, town.latitude, town.longitude)
  })

  // Typing coordinates by hand replaces the chosen place.
  for (const name of ['latitude', 'longitude']) {
    field(name).addEventListener('input', () => {
      chosenPlace = ''
      status.textContent = ''
      field('placeSearch').value = ''
    })
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault()

    // Grab the error box first: a successful submit replaces the whole form with the results screen.
    const errorBox = field('formError')

    const values = { place: chosenPlace }
    for (const name of fieldNames) values[name] = field(name).value
    saveValues(values)

    const parsed = parseFormValues(values)
    const message = parsed.error ?? onSubmit(parsed.birth)
    errorBox.textContent = message ?? ''
  })
}
