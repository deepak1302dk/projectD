// The Mangal chamber: red volcanic lighting and cracked tiles.
// position is [x, z] on the floor. These Samagri items are placeholders you can rename.
// The light is a soft warm red (not pure red) and the items are bright colours, so they stand out from the floor.
export const mangal = {
  id: 'mangal',
  title: 'Mangal Chamber',
  kundColor: '#a35a1f',
  theme: {
    background: '#2a0d0a',
    skyLight: ['#ff9a75', '#3b1410', 1.6],
    sunLight: ['#ffc4a8', 2],
    floorColors: ['#6a3023', '#5a281e'],
    crackedTile: { color: '#2b0f0a', emissive: '#ff4500' },
    wallColor: '#4a211a',
    slowZones: [],
    slowZoneColor: '#000000',
  },
  samagri: [
    { id: 'cloth', name: 'red cloth', shape: 'box', size: [0.5, 0.08, 0.5], height: 0.08, color: '#ff3b3b', position: [3, -2.5] },
    { id: 'lentils', name: 'red lentils', shape: 'sphere', size: [0.2], height: 0.4, color: '#fb923c', position: [-3, 2.5] },
    { id: 'lamp', name: 'copper lamp', shape: 'cylinder', size: [0.22, 0.26, 0.5], height: 0.5, color: '#fbbf24', position: [3, 0.5] },
  ],
  // The obstacle: catch both blood-demons (don't strike them) before the Samagri
  // items can be collected. See src/engine/combat.js for how this is played.
  combat: {
    maxHealth: 3,
    catchRadius: 1.1,
    cycleSeconds: 2.2,
    vulnerableShare: 0.45,
    enemies: [
      { id: 'blood-demon-1', position: [-2.5, -1.5] },
      { id: 'blood-demon-2', position: [0.5, -3.3] },
    ],
  },
}
