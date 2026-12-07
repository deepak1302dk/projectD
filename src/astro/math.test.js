import { describe, it, expect } from 'vitest'
import {
  normalize,
  julianDay,
  lahiriAyanamsa,
  meanRahuTropical,
  greenwichSiderealDegrees,
  ascendantFromSiderealTime,
} from './math.js'

const J2000 = new Date(Date.UTC(2000, 0, 1, 12, 0, 0))

describe('basic maths', () => {
  it('wraps angles into 0 to 360', () => {
    expect(normalize(370)).toBeCloseTo(10, 6)
    expect(normalize(-10)).toBeCloseTo(350, 6)
  })

  it('finds the Julian day of the year 2000 reference moment', () => {
    expect(julianDay(J2000)).toBeCloseTo(2451545.0, 6)
  })

  it('gives the known sidereal time at the year 2000 reference moment', () => {
    expect(greenwichSiderealDegrees(J2000)).toBeCloseTo(280.46061837, 3)
  })

  it('gives the known Lahiri ayanamsa values', () => {
    expect(lahiriAyanamsa(J2000)).toBeCloseTo(23.853, 2)
    expect(lahiriAyanamsa(new Date(Date.UTC(2026, 0, 1)))).toBeCloseTo(24.216, 1)
  })

  it('gives the known mean Rahu position at the year 2000 reference moment', () => {
    expect(meanRahuTropical(J2000)).toBeCloseTo(125.0445, 3)
  })
})

describe('ascendant', () => {
  it('matches simple known cases', () => {
    // On the equator, with the zodiac start (0 degrees) on the meridian, 90 degrees is rising.
    expect(ascendantFromSiderealTime(0, 0, 23.44)).toBeCloseTo(90, 6)
    expect(ascendantFromSiderealTime(90, 0, 23.44)).toBeCloseTo(180, 6)
  })

  it('agrees with a slow brute-force search for the rising point', () => {
    const toRad = (d) => (d * Math.PI) / 180
    const epsilon = 23.44
    const places = [0, 19, 28.6, 40, -33, 51]

    // Altitude of the ecliptic point at longitude lon, seen at the given sidereal time and latitude.
    const altitude = (lon, theta, latitude) => {
      const l = toRad(lon)
      const e = toRad(epsilon)
      const sinDec = Math.sin(e) * Math.sin(l)
      const dec = Math.asin(sinDec)
      const ra = Math.atan2(Math.sin(l) * Math.cos(e), Math.cos(l))
      const hourAngle = toRad(theta) - ra
      const phi = toRad(latitude)
      const sinAlt =
        Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(hourAngle)
      return { sinAlt, east: Math.sin(hourAngle) < 0 }
    }

    for (const latitude of places) {
      for (let theta = 5; theta < 360; theta += 37) {
        // Find the point on the ecliptic that is on the horizon and in the east.
        let best = null
        for (let lon = 0; lon < 360; lon += 0.01) {
          const { sinAlt, east } = altitude(lon, theta, latitude)
          if (east && (best === null || Math.abs(sinAlt) < best.error)) {
            best = { lon, error: Math.abs(sinAlt) }
          }
        }
        const found = ascendantFromSiderealTime(theta, latitude, epsilon)
        const difference = Math.abs(((found - best.lon + 540) % 360) - 180)
        expect(difference).toBeLessThan(0.05)
      }
    }
  })
})
