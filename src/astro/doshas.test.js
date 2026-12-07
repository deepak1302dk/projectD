import { describe, it, expect } from 'vitest'
import { mangalDosha, shaniDosha, kaalSarpDosha, findDoshas } from './doshas.js'

// Makes a chart from simple numbers, so the rules can be tested without any astronomy.
function makeChart({ marsHouse = 2, moonSign = 0, longitudes = {}, rahu = 0 } = {}) {
  const defaults = { Sun: 10, Moon: 40, Mars: 70, Mercury: 100, Jupiter: 130, Venus: 150, Saturn: 170 }
  const planets = {}
  for (const [name, longitude] of Object.entries({ ...defaults, ...longitudes })) {
    planets[name] = { longitude, sign: Math.floor(longitude / 30), house: 1 }
  }
  planets.Mars.house = marsHouse
  planets.Moon.sign = moonSign
  planets.Rahu = { longitude: rahu, sign: Math.floor(rahu / 30), house: 1 }
  planets.Ketu = { longitude: (rahu + 180) % 360, sign: 0, house: 7 }
  return { planets }
}

describe('Mangal Dosha', () => {
  it('is active for Mars in houses 1, 4, 7, 8 and 12', () => {
    for (const house of [1, 4, 7, 8, 12]) {
      expect(mangalDosha(makeChart({ marsHouse: house })).active).toBe(true)
    }
  })

  it('is not active for Mars in the other houses', () => {
    for (const house of [2, 3, 5, 6, 9, 10, 11]) {
      expect(mangalDosha(makeChart({ marsHouse: house })).active).toBe(false)
    }
  })
})

describe('Shani Dosha (Sade Sati)', () => {
  it('is active when Saturn is in the Moon sign or the signs next to it', () => {
    expect(shaniDosha(makeChart({ moonSign: 4 }), 3).active).toBe(true)
    expect(shaniDosha(makeChart({ moonSign: 4 }), 4).active).toBe(true)
    expect(shaniDosha(makeChart({ moonSign: 4 }), 5).active).toBe(true)
  })

  it('works across the end of the zodiac', () => {
    expect(shaniDosha(makeChart({ moonSign: 0 }), 11).active).toBe(true)
    expect(shaniDosha(makeChart({ moonSign: 11 }), 0).active).toBe(true)
  })

  it('is not active when Saturn is further away', () => {
    expect(shaniDosha(makeChart({ moonSign: 4 }), 6).active).toBe(false)
    expect(shaniDosha(makeChart({ moonSign: 4 }), 2).active).toBe(false)
  })
})

describe('Kaal Sarp Dosha', () => {
  it('is active when all planets are on one side of Rahu and Ketu', () => {
    expect(kaalSarpDosha(makeChart({ rahu: 0 })).active).toBe(true)
  })

  it('is active when all planets are on the other side', () => {
    const chart = makeChart({
      rahu: 180,
      longitudes: { Sun: 10, Moon: 40, Mars: 70, Mercury: 100, Jupiter: 130, Venus: 150, Saturn: 170 },
    })
    expect(kaalSarpDosha(chart).active).toBe(true)
  })

  it('is not active when planets are on both sides', () => {
    expect(kaalSarpDosha(makeChart({ rahu: 0, longitudes: { Saturn: 200 } })).active).toBe(false)
  })
})

describe('findDoshas', () => {
  it('lists the chambers in a clean format', () => {
    const result = findDoshas(makeChart({ marsHouse: 7, moonSign: 4, rahu: 0 }), 9)
    expect(result.chambers).toEqual(['mangal', 'kaalsarp'])
    expect(result.details.length).toBe(3)
    expect(result.details[1].active).toBe(false)
  })
})
