import { toUtcDate, validateBirth } from './birth.js'
import { buildChart, saturnSignOn, summarizeChart } from './chart.js'
import { findDoshas } from './doshas.js'

// The one function the rest of the game calls.
// Give it the birth details; it returns either { error } or the Dosha result plus a readable chart.
export function calculateDoshas(birth, now = new Date()) {
  const error = validateBirth(birth)
  if (error) return { error }

  const chart = buildChart(toUtcDate(birth), birth.latitude, birth.longitude)
  const result = findDoshas(chart, saturnSignOn(now))
  return { ...result, chartSummary: summarizeChart(chart) }
}
