import { describe, it, expect } from 'vitest'
import { toUtcDate, validateBirth } from './birth.js'

const goodBirth = {
  year: 1990, month: 5, day: 15, hour: 10, minute: 30,
  timezone: 5.5, latitude: 19.076, longitude: 72.8777,
}

describe('birth details', () => {
  it('converts Indian time to UTC', () => {
    const utc = toUtcDate(goodBirth)
    expect(utc.toISOString()).toBe('1990-05-15T05:00:00.000Z')
  })

  it('accepts good details', () => {
    expect(validateBirth(goodBirth)).toBeNull()
  })

  it('rejects impossible details with a friendly message', () => {
    expect(validateBirth({ ...goodBirth, month: 13 })).toBe('Month must be between 1 and 12.')
    expect(validateBirth({ ...goodBirth, month: 2, day: 30 })).toBe('That day does not exist in that month.')
    expect(validateBirth({ ...goodBirth, hour: 24 })).toBe('Hour must be between 0 and 23.')
    expect(validateBirth({ ...goodBirth, latitude: 95 })).toBe('Latitude must be between -66 and 66.')
    expect(validateBirth({ ...goodBirth, year: Number.NaN })).toBe('Please enter a number for year.')
  })
})
