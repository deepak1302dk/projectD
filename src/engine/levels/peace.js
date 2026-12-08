// The peace chamber: shown when no Dosha is active. It keeps the original calm temple look.
// position is [x, z] on the floor.
export const peace = {
  id: 'peace',
  title: 'Peace Chamber',
  theme: {
    background: '#111827',
    skyLight: ['#ffffff', '#394150', 2],
    sunLight: ['#ffffff', 2],
    floorColors: ['#b9a989', '#9d8c6b'],
    crackedTile: null,
    wallColor: '#806b50',
    slowZones: [],
    slowZoneColor: '#000000',
  },
  samagri: [
    { id: 'lotus', name: 'lotus flower', shape: 'sphere', size: [0.25], height: 0.5, color: '#f9a8d4', position: [3, -2.5] },
  ],
}
