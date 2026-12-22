import { describe, it, expect } from 'vitest'
import { LEVELS } from './index.js'

const HAVAN_KUND = [0, 0]
const PORTAL = [3, 3]
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

describe('chamber data', () => {
  it('has the four chambers', () => {
    expect(Object.keys(LEVELS).sort()).toEqual(['kaalsarp', 'mangal', 'peace', 'shani'])
  })

  for (const [id, level] of Object.entries(LEVELS)) {
    describe(id, () => {
      it('has a title, a matching id and a full theme', () => {
        expect(level.id).toBe(id)
        expect(level.title.length > 0).toBe(true)
        for (const key of ['background', 'skyLight', 'sunLight', 'floorColors', 'wallColor', 'slowZones', 'slowZoneColor']) {
          expect(level.theme[key] !== undefined).toBe(true)
        }
      })

      it('has at least one Samagri item, each with a name and a shape', () => {
        expect(level.samagri.length >= 1).toBe(true)
        for (const item of level.samagri) {
          expect(item.name.length > 0).toBe(true)
          expect(['box', 'sphere', 'cylinder', 'torus'].includes(item.shape)).toBe(true)
        }
      })

      it('keeps every item inside the room and away from the Havan Kund and the portal', () => {
        for (const item of level.samagri) {
          expect(Math.abs(item.position[0]) <= 3.6 && Math.abs(item.position[1]) <= 3.6).toBe(true)
          expect(distance(item.position, HAVAN_KUND) > 2).toBe(true)
          expect(distance(item.position, PORTAL) > 1.5).toBe(true)
        }
      })

      it('keeps items far enough apart that each can be picked up separately', () => {
        const items = level.samagri
        for (let i = 0; i < items.length; i++) {
          for (let j = i + 1; j < items.length; j++) {
            expect(distance(items[i].position, items[j].position) > 2).toBe(true)
          }
        }
      })

      it('keeps slow zones inside the room and away from where the player starts', () => {
        for (const zone of level.theme.slowZones) {
          expect(Math.abs(zone.x) + zone.radius <= 4.2 && Math.abs(zone.z) + zone.radius <= 4.2).toBe(true)
          expect(distance([zone.x, zone.z], [-2, 0]) > zone.radius + 0.5).toBe(true)
        }
      })

      if (level.combat) {
        it('keeps combat enemies inside the room and away from where the player starts', () => {
          expect(level.combat.enemies.length >= 1).toBe(true)
          for (const enemy of level.combat.enemies) {
            expect(Math.abs(enemy.position[0]) <= 3.6 && Math.abs(enemy.position[1]) <= 3.6).toBe(true)
            expect(distance(enemy.position, [-2, 0]) > 1).toBe(true)
          }
        })
      }
    })
  }
})
