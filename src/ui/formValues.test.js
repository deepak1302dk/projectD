import { describe, it, expect } from 'vitest'
import { parseFormValues } from './formValues.js'

const goodValues = {
  date: '1990-05-15',
  time: '10:30',
  timezone: '5.5',
  latitude: '19.076',
  longitude: '72.8777',
}

describe('birth form values', () => {
  it('turns the typed text into a birth object', () => {
    expect(parseFormValues(goodValues).birth).toEqual({
      year: 1990, month: 5, day: 15, hour: 10, minute: 30,
      timezone: 5.5, latitude: 19.076, longitude: 72.8777,
    })
  })

  it('asks for a missing date or time', () => {
    expect(parseFormValues({ ...goodValues, date: '' }).error).toBe('Please choose the date of birth.')
    expect(parseFormValues({ ...goodValues, time: '' }).error).toBe('Please enter the time of birth.')
  })

  it('treats an empty number box as missing, not as zero', () => {
    const { birth } = parseFormValues({ ...goodValues, latitude: '' })
    expect(Number.isNaN(birth.latitude)).toBe(true)
  })

  it('accepts negative numbers and a time zone with minutes', () => {
    const { birth } = parseFormValues({ ...goodValues, timezone: '-3.5', longitude: '-70.5' })
    expect(birth.timezone).toBe(-3.5)
    expect(birth.longitude).toBe(-70.5)
  })
})
