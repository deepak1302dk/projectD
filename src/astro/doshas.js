import { SIGNS } from './chart.js'

// Mangal Dosha: Mars sits in house 1, 4, 7, 8 or 12 counted from the rising sign.
export function mangalDosha(chart) {
  const house = chart.planets.Mars.house
  const active = [1, 4, 7, 8, 12].includes(house)
  return {
    id: 'mangal',
    active,
    reason: active
      ? `Mars is in house ${house}`
      : `Mars is in house ${house}, not in 1, 4, 7, 8 or 12`,
  }
}

// Shani Dosha (Sade Sati): Saturn is now in the sign before, the same as, or the sign after the Moon sign.
export function shaniDosha(chart, saturnSign) {
  const moonSign = chart.planets.Moon.sign
  const gap = (saturnSign - moonSign + 12) % 12
  const active = gap === 11 || gap === 0 || gap === 1
  return {
    id: 'shani',
    active,
    reason: active
      ? `Saturn is in ${SIGNS[saturnSign]}, next to the Moon sign ${SIGNS[moonSign]}`
      : `Saturn is in ${SIGNS[saturnSign]}, away from the Moon sign ${SIGNS[moonSign]}`,
  }
}

// Kaal Sarp Dosha: all seven planets lie on one side of the Rahu-Ketu line.
export function kaalSarpDosha(chart) {
  const rahu = chart.planets.Rahu.longitude
  const names = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']
  const gaps = names.map((name) => (chart.planets[name].longitude - rahu + 360) % 360)

  const allOneSide = gaps.every((gap) => gap < 180) || gaps.every((gap) => gap > 180)
  return {
    id: 'kaalsarp',
    active: allOneSide,
    reason: allOneSide
      ? 'All seven planets lie on one side of the Rahu-Ketu line'
      : 'The planets lie on both sides of the Rahu-Ketu line',
  }
}

// Runs all three rules and returns the chambers the player must clear.
export function findDoshas(chart, saturnSign) {
  const details = [mangalDosha(chart), shaniDosha(chart, saturnSign), kaalSarpDosha(chart)]
  return {
    chambers: details.filter((dosha) => dosha.active).map((dosha) => dosha.id),
    details,
  }
}
