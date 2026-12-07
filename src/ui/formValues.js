// Turns the text typed into the birth form into a birth object the Dosha engine understands.

// Converts typed text to a number. An empty box becomes "not a number" instead of zero.
function toNumber(text) {
  const trimmed = String(text ?? '').trim()
  return trimmed === '' ? Number.NaN : Number(trimmed)
}

// values holds the text of each box: date ("1990-05-15"), time ("10:30"),
// timezone, latitude and longitude. Returns { birth } or { error }.
export function parseFormValues(values) {
  if (!values.date) return { error: 'Please choose the date of birth.' }
  if (!values.time) return { error: 'Please enter the time of birth.' }

  const [year, month, day] = values.date.split('-').map(Number)
  const [hour, minute] = values.time.split(':').map(Number)

  return {
    birth: {
      year,
      month,
      day,
      hour,
      minute,
      timezone: toNumber(values.timezone),
      latitude: toNumber(values.latitude),
      longitude: toNumber(values.longitude),
    },
  }
}
