import { describe, it, expect } from 'vitest'
import { buildChart, signIndex, SIGNS } from './chart.js'
import { tropicalLongitude } from './ephemeris.js'
import { calculateDoshas } from './index.js'

// Fake planet positions so the chart building can be tested without the astronomy library.
const fakeLongitude = (name) => ({ Sun: 15, Moon: 95, Mars: 200, Mercury: 20, Jupiter: 300, Venus: 45, Saturn: 330 })[name]

const birthMoment = new Date(Date.UTC(1990, 4, 15, 5, 0, 0))

describe('chart building', () => {
  it('has twelve signs and finds the sign of a longitude', () => {
    expect(SIGNS.length).toBe(12)
    expect(signIndex(0)).toBe(0)
    expect(signIndex(29.99)).toBe(0)
    expect(signIndex(30)).toBe(1)
    expect(signIndex(359.9)).toBe(11)
  })

  it('places every planet in a sign and a house from 1 to 12', () => {
    const chart = buildChart(birthMoment, 19.076, 72.8777, fakeLongitude)
    for (const body of Object.values(chart.planets)) {
      expect(body.sign).toBeGreaterThanOrEqual(0)
      expect(body.sign).toBeLessThan(12)
      expect(body.house).toBeGreaterThanOrEqual(1)
      expect(body.house).toBeLessThanOrEqual(12)
    }
  })

  it('puts Ketu exactly opposite Rahu', () => {
    const chart = buildChart(birthMoment, 19.076, 72.8777, fakeLongitude)
    const gap = (chart.planets.Ketu.longitude - chart.planets.Rahu.longitude + 360) % 360
    expect(gap).toBeCloseTo(180, 6)
  })

  it('puts planets in the Lagna sign into house 1', () => {
    const chart = buildChart(birthMoment, 19.076, 72.8777, fakeLongitude)
    for (const body of Object.values(chart.planets)) {
      const expectedHouse = ((body.sign - chart.lagna.sign + 12) % 12) + 1
      expect(body.house).toBe(expectedHouse)
    }
  })
})

describe('the astronomy library', () => {
  it('puts the Sun where it should be at the year 2000 reference moment', () => {
    const sun = tropicalLongitude('Sun', new Date(Date.UTC(2000, 0, 1, 12, 0, 0)))
    expect(sun).toBeCloseTo(280.37, 0)
  })

  it('returns a full Dosha result for good birth details', () => {
    const result = calculateDoshas(
      { year: 1990, month: 5, day: 15, hour: 10, minute: 30, timezone: 5.5, latitude: 19.076, longitude: 72.8777 },
      new Date(Date.UTC(2026, 11, 7)),
    )
    expect(result.error).toBeUndefined()
    expect(result.details.length).toBe(3)
    expect(Object.keys(result.chartSummary)).toContain('Lagna')
  })

  it('returns a friendly error for bad birth details', () => {
    const result = calculateDoshas({ year: 1990, month: 13, day: 1, hour: 0, minute: 0, timezone: 5.5, latitude: 19, longitude: 72 })
    expect(result.error).toBe('Month must be between 1 and 12.')
  })
})
