// Turns the details typed into the birth form into a real moment in time, and checks them.

// Converts local birth time and time zone (hours from UTC, for example 5.5) into a UTC Date.
export function toUtcDate(birth) {
  const localAsUtc = Date.UTC(birth.year, birth.month - 1, birth.day, birth.hour, birth.minute)
  return new Date(localAsUtc - birth.timezone * 3600000)
}

// Returns a friendly error message, or null when everything is fine.
export function validateBirth(birth) {
  const numbers = ['year', 'month', 'day', 'hour', 'minute', 'timezone', 'latitude', 'longitude']
  for (const name of numbers) {
    if (typeof birth[name] !== 'number' || Number.isNaN(birth[name])) {
      return `Please enter a number for ${name}.`
    }
  }

  if (birth.year < 1900 || birth.year > 2100) return 'Year must be between 1900 and 2100.'
  if (birth.month < 1 || birth.month > 12) return 'Month must be between 1 and 12.'

  const check = new Date(Date.UTC(birth.year, birth.month - 1, birth.day))
  if (birth.day < 1 || check.getUTCDate() !== birth.day) return 'That day does not exist in that month.'

  if (birth.hour < 0 || birth.hour > 23) return 'Hour must be between 0 and 23.'
  if (birth.minute < 0 || birth.minute > 59) return 'Minute must be between 0 and 59.'
  if (birth.timezone < -12 || birth.timezone > 14) return 'Time zone must be between -12 and 14 (India is 5.5).'
  if (birth.latitude < -66 || birth.latitude > 66) return 'Latitude must be between -66 and 66.'
  if (birth.longitude < -180 || birth.longitude > 180) return 'Longitude must be between -180 and 180.'
  return null
}
