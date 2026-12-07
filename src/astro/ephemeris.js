import * as Astronomy from 'astronomy-engine'

// The seven classical planets used for the Dosha rules (Rahu and Ketu are added in chart.js).
export const PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']

// Tropical (Western zodiac) longitude of a body as seen from the Earth, in degrees 0 to 360.
// This is the only file that talks to the astronomy-engine library.
export function tropicalLongitude(bodyName, date) {
  const vector = Astronomy.GeoVector(Astronomy.Body[bodyName], date, true)
  return Astronomy.Ecliptic(vector).elon
}
