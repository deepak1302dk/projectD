// The Kaal Sarp chamber: a green, snake-themed look. The roadmap gave no details for this one,
// so the look and the Samagri items are placeholders you can change.
// position is [x, z] on the floor.
export const kaalsarp = {
  id: 'kaalsarp',
  title: 'Kaal Sarp Chamber',
  theme: {
    background: '#06180f',
    skyLight: ['#5be39a', '#0e2a1c', 1.6],
    sunLight: ['#9af2c0', 1.8],
    floorColors: ['#355c46', '#2c4f3c'],
    crackedTile: null,
    wallColor: '#1f3f2e',
    slowZones: [],
    slowZoneColor: '#000000',
  },
  samagri: [
    { id: 'milk', name: 'milk bowl', shape: 'cylinder', size: [0.28, 0.2, 0.25], height: 0.25, color: '#f8fafc', position: [3, -2.5] },
    { id: 'snake', name: 'silver snake', shape: 'torus', size: [0.22, 0.07], height: 0.14, color: '#cbd5e1', position: [-3, 2.5] },
    { id: 'turmeric', name: 'turmeric', shape: 'sphere', size: [0.2], height: 0.4, color: '#eab308', position: [3, 0.5] },
  ],
  // The obstacle: the opposite of a fight. The coil guardians are never
  // dangerous on their own - lashing out at one (pressing the catch key) is
  // the only way to get hurt. Walk calmly past them for the full survival
  // time and the Samagri items unlock. The survival clock only counts while
  // the player is within catchRadius of a guardian (no proximityRadius
  // override needed here - unlike Shani, simply being that close is always
  // safe in this mode, so there's no need for a wider "safe ring").
  combat: {
    mode: 'restraint',
    maxHealth: 3,
    catchRadius: 1.2,
    cycleSeconds: 3,
    surviveSeconds: 12,
    idleColor: '#2dd4bf',
    enemies: [
      { id: 'coil-guardian-1', position: [2.2, -1.8] },
      { id: 'coil-guardian-2', position: [-2.2, 1.8] },
      { id: 'coil-guardian-3', position: [2.2, -0.2] },
    ],
  },
}
