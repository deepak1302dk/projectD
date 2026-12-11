import { describe, it, expect } from 'vitest'
import { getPlayerId, saveProgress, loadProgress } from './awsSync.js'

// A pretend browser storage, so tests don't depend on a real browser.
function makeFakeStorage() {
  const data = new Map()
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
}

describe('getPlayerId', () => {
  it('makes up an id and remembers it in storage', () => {
    const storage = makeFakeStorage()
    const id = getPlayerId(storage)
    expect(typeof id).toBe('string')
    expect(id.length > 0).toBe(true)
    expect(storage.getItem('ajaDoshaPlayerId')).toBe(id)
  })

  it('returns the same id on a later call with the same storage', () => {
    const storage = makeFakeStorage()
    const first = getPlayerId(storage)
    const second = getPlayerId(storage)
    expect(first).toBe(second)
  })

  it('gives a different player a different storage a different id', () => {
    const first = getPlayerId(makeFakeStorage())
    const second = getPlayerId(makeFakeStorage())
    expect(first === second).toBe(false)
  })
})

describe('saveProgress', () => {
  it('posts the player id and cleared chambers to the progress endpoint', async () => {
    const storage = makeFakeStorage()
    const id = getPlayerId(storage)
    const calls = []
    const fakeFetch = async (url, options) => {
      calls.push({ url, options })
      return { ok: true }
    }
    const saved = await saveProgress(['mangal', 'shani'], fakeFetch, storage)
    expect(saved).toBe(true)
    expect(calls.length).toBe(1)
    expect(calls[0].url.endsWith('/progress')).toBe(true)
    expect(calls[0].options.method).toBe('POST')
    expect(JSON.parse(calls[0].options.body)).toEqual({ playerId: id, clearedChambers: ['mangal', 'shani'] })
  })

  it('returns false, without throwing, when the service answers with a failure', async () => {
    const failing = async () => ({ ok: false })
    const saved = await saveProgress(['mangal'], failing, makeFakeStorage())
    expect(saved).toBe(false)
  })

  it('returns false, without throwing, when the service cannot be reached', async () => {
    const broken = async () => {
      throw new Error('offline')
    }
    const saved = await saveProgress(['mangal'], broken, makeFakeStorage())
    expect(saved).toBe(false)
  })
})

describe('loadProgress', () => {
  it('asks the progress endpoint for this player\'s saved chambers', async () => {
    const storage = makeFakeStorage()
    const id = getPlayerId(storage)
    const calls = []
    const fakeFetch = async (url) => {
      calls.push(url)
      return { ok: true, json: async () => ({ playerId: id, clearedChambers: ['kaalsarp'] }) }
    }
    const chambers = await loadProgress(fakeFetch, storage)
    expect(chambers).toEqual(['kaalsarp'])
    expect(calls[0].includes(`playerId=${id}`)).toBe(true)
  })

  it('returns an empty list when there is nothing saved yet', async () => {
    const noSave = async () => ({ ok: true, json: async () => ({}) })
    const chambers = await loadProgress(noSave, makeFakeStorage())
    expect(chambers).toEqual([])
  })

  it('returns an empty list, without throwing, when the service fails', async () => {
    const failing = async () => ({ ok: false })
    const chambers = await loadProgress(failing, makeFakeStorage())
    expect(chambers).toEqual([])
  })

  it('returns an empty list, without throwing, when the service cannot be reached', async () => {
    const broken = async () => {
      throw new Error('offline')
    }
    const chambers = await loadProgress(broken, makeFakeStorage())
    expect(chambers).toEqual([])
  })
})
