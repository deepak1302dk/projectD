import { lahiriAyanamsa, meanRahuTropical, tropicalAscendant, normalize } from './math.js'
import { PLANETS, tropicalLongitude } from './ephemeris.js'

export const SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
]

// Which sign (0 = Aries ... 11 = Pisces) a longitude falls in.
export function signIndex(longitude) {
  return Math.floor(normalize(longitude) / 30)
}

// Builds the birth chart for a UTC moment and place, using the Lahiri (sidereal) zodiac
// and whole-sign houses counted from the rising sign (Lagna).
// getLongitude can be replaced in tests with fake planet positions.
export function buildChart(date, latitude, longitude, getLongitude = tropicalLongitude) {
  const ayanamsa = lahiriAyanamsa(date)

  const lagnaLongitude = normalize(tropicalAscendant(date, latitude, longitude) - ayanamsa)
  const lagnaSign = signIndex(lagnaLongitude)

  const placeBody = (siderealLongitude) => {
    const sign = signIndex(siderealLongitude)
    return {
      longitude: siderealLongitude,
      sign,
      house: ((sign - lagnaSign + 12) % 12) + 1,
    }
  }

  const planets = {}
  for (const name of PLANETS) {
    planets[name] = placeBody(normalize(getLongitude(name, date) - ayanamsa))
  }

  const rahuLongitude = normalize(meanRahuTropical(date) - ayanamsa)
  planets.Rahu = placeBody(rahuLongitude)
  planets.Ketu = placeBody(normalize(rahuLongitude + 180))

  return {
    ayanamsa,
    lagna: { longitude: lagnaLongitude, sign: lagnaSign },
    planets,
  }
}

// The sign Saturn is in right now (sidereal). Used for the Shani Dosha rule.
export function saturnSignOn(date, getLongitude = tropicalLongitude) {
  return signIndex(getLongitude('Saturn', date) - lahiriAyanamsa(date))
}

// A readable version of the chart, for checking against a trusted astrology website.
export function summarizeChart(chart) {
  const describe = (longitude) => {
    const sign = signIndex(longitude)
    return `${SIGNS[sign]} ${(longitude - sign * 30).toFixed(2)} degrees`
  }

  const summary = { Lagna: describe(chart.lagna.longitude) }
  for (const [name, body] of Object.entries(chart.planets)) {
    summary[name] = `${describe(body.longitude)} (house ${body.house})`
  }
  return summary
}
