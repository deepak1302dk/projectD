// Pure maths for the birth chart. No libraries needed here, so it is easy to test.

const toRadians = (degrees) => (degrees * Math.PI) / 180
const toDegrees = (radians) => (radians * 180) / Math.PI

// Wraps any angle into the range 0 to 360 degrees.
export function normalize(degrees) {
  return ((degrees % 360) + 360) % 360
}

// Julian day number for a JavaScript Date (the standard way astronomers count days).
export function julianDay(date) {
  return date.getTime() / 86400000 + 2440587.5
}

// Julian centuries since the year 2000.
function centuriesSince2000(date) {
  return (julianDay(date) - 2451545.0) / 36525
}

// Lahiri ayanamsa: the gap in degrees between the Western (tropical) zodiac
// and the Indian (sidereal) zodiac on a given date. It grows about 50 arcseconds a year.
export function lahiriAyanamsa(date) {
  const yearsSince2000 = (julianDay(date) - 2451545.0) / 365.25
  return 23.853 + 0.0139697 * yearsSince2000
}

// Tropical longitude of the mean lunar node. This is Rahu. (Ketu is exactly opposite.)
export function meanRahuTropical(date) {
  const T = centuriesSince2000(date)
  return normalize(
    125.0445479 -
      1934.1362891 * T +
      0.0020754 * T * T +
      (T * T * T) / 467441 -
      (T * T * T * T) / 60616000,
  )
}

// Greenwich mean sidereal time in degrees: how far the stars have turned at Greenwich.
export function greenwichSiderealDegrees(date) {
  const daysSince2000 = julianDay(date) - 2451545.0
  const T = daysSince2000 / 36525
  return normalize(
    280.46061837 +
      360.98564736629 * daysSince2000 +
      0.000387933 * T * T -
      (T * T * T) / 38710000,
  )
}

// The rising point of the zodiac (tropical longitude) for a given local sidereal time,
// latitude and tilt of the Earth's axis (epsilon). All angles in degrees.
export function ascendantFromSiderealTime(localSiderealDegrees, latitude, epsilonDegrees) {
  const theta = toRadians(localSiderealDegrees)
  const phi = toRadians(latitude)
  const epsilon = toRadians(epsilonDegrees)

  const y = Math.cos(theta)
  const x = -(Math.sin(theta) * Math.cos(epsilon) + Math.tan(phi) * Math.sin(epsilon))
  return normalize(toDegrees(Math.atan2(y, x)))
}

// Tropical ascendant for a birth moment and place. Longitude is positive towards the east.
export function tropicalAscendant(date, latitude, longitude) {
  const localSidereal = normalize(greenwichSiderealDegrees(date) + longitude)
  const epsilon = 23.439291 - 0.0130042 * centuriesSince2000(date)
  return ascendantFromSiderealTime(localSidereal, latitude, epsilon)
}
