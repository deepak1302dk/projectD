import { describe, it, expect } from 'vitest'
import { searchPlaces, placeLabel } from './placeSearch.js'

// A pretend place search service that answers from a small list.
function makeFakeFetch(allResults) {
  const calls = []
  const fakeFetch = async (url) => {
    calls.push(url)
    const text = decodeURIComponent(new URL(url).searchParams.get('name'))
    const results = allResults.filter((result) => result.name.toLowerCase().startsWith(text.toLowerCase()))
    return { ok: true, json: async () => (results.length > 0 ? { results } : {}) }
  }
  return { fakeFetch, calls }
}

const SAMPLE = [
  { id: 1, name: 'Bhimavaram', latitude: 16.5449, longitude: 81.5212, admin1: 'Andhra Pradesh', admin2: 'West Godavari', population: 142000 },
  { id: 2, name: 'Bhimavaram', latitude: 18.1, longitude: 79.9, admin1: 'Telangana', admin2: 'Warangal', population: 3000 },
  { id: 3, name: 'Bhimavaram', latitude: 20.0, longitude: 85.0, admin1: 'Odisha', admin2: 'Somewhere', population: 500 },
  { id: 4, name: 'Bhimadole', latitude: 16.8, longitude: 81.2, admin1: 'Andhra Pradesh', admin2: 'West Godavari', admin3: 'Bhimadole Mandal' },
]

describe('place search', () => {
  it('does not search for fewer than 3 letters', async () => {
    const { fakeFetch, calls } = makeFakeFetch(SAMPLE)
    const result = await searchPlaces('Bh', fakeFetch)
    expect(result.places).toEqual([])
    expect(calls.length).toBe(0)
  })

  it('searches all of India in a single call', async () => {
    const { fakeFetch, calls } = makeFakeFetch(SAMPLE)
    await searchPlaces('Bhim', fakeFetch)
    expect(calls.length).toBe(1)
    expect(calls[0].includes('countryCode=IN')).toBe(true)
    expect(decodeURIComponent(calls[0])).toContain('name=Bhim')
  })

  it('returns places from any state, biggest first, with a readable label', async () => {
    const { fakeFetch } = makeFakeFetch(SAMPLE)
    const { places } = await searchPlaces('Bhim', fakeFetch)
    expect(places.map((place) => place.label)).toEqual([
      'Bhimavaram, West Godavari, Andhra Pradesh',
      'Bhimavaram, Warangal, Telangana',
      'Bhimavaram, Somewhere, Odisha',
      'Bhimadole, Bhimadole Mandal, West Godavari, Andhra Pradesh',
    ])
    expect(places[0].latitude).toBe(16.5449)
    expect(places[0].longitude).toBe(81.5212)
  })

  it('removes commas the player types and extra spaces', async () => {
    const { fakeFetch, calls } = makeFakeFetch(SAMPLE)
    await searchPlaces('  Bhim,  avaram ', fakeFetch)
    expect(decodeURIComponent(calls[0])).toContain('name=Bhim avaram')
  })

  it('does not list the same place twice', async () => {
    const duplicate = async () => ({ ok: true, json: async () => ({ results: [SAMPLE[0], SAMPLE[0]] }) })
    const { places } = await searchPlaces('Bhim', duplicate)
    expect(places.length).toBe(1)
  })

  it('returns an empty list when nothing matches', async () => {
    const { fakeFetch } = makeFakeFetch(SAMPLE)
    const result = await searchPlaces('Zzzzz', fakeFetch)
    expect(result.places).toEqual([])
    expect(result.error).toBe(undefined)
  })

  it('returns a friendly error when the service cannot be reached', async () => {
    const broken = async () => { throw new Error('offline') }
    const result = await searchPlaces('Bhim', broken)
    expect(result.error.startsWith('The place search is not available')).toBe(true)
  })

  it('returns a friendly error when the service answers with a failure', async () => {
    const failing = async () => ({ ok: false, status: 500, json: async () => ({}) })
    const result = await searchPlaces('Bhim', failing)
    expect(result.error.startsWith('The place search is not available')).toBe(true)
  })

  it('builds labels without repeating names', () => {
    expect(placeLabel({ name: 'Guntur', admin2: 'Guntur', admin1: 'Andhra Pradesh' })).toBe('Guntur, Andhra Pradesh')
  })

  it('removes accent marks from labels', () => {
    expect(placeLabel({ name: 'Bhīmavaram', admin2: 'West Godāvari', admin1: 'Andhra Pradesh' })).toBe(
      'Bhimavaram, West Godavari, Andhra Pradesh',
    )
  })
})
