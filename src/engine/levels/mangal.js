// The Mangal chamber: red volcanic lighting and cracked tiles.
// position is [x, z] on the floor. These Samagri items are placeholders you can rename.
export const mangal = {
  id: 'mangal',
  title: 'Mangal Chamber',
  kundColor: '#b4472d',
  theme: {
    background: '#2a0d0a',
    skyLight: ['#ff6a3d', '#3b1410', 1.8],
    sunLight: ['#ff8a5c', 2],
    floorColors: ['#7a3b2a', '#6a3224'],
    crackedTile: { color: '#2b0f0a', emissive: '#ff4500' },
    wallColor: '#5a2a1f',
    slowZones: [],
    slowZoneColor: '#000000',
  },
  samagri: [
    { id: 'cloth', name: 'red cloth', shape: 'box', size: [0.5, 0.08, 0.5], height: 0.08, color: '#dc2626', position: [3, -2.5] },
    { id: 'lentils', name: 'red lentils', shape: 'sphere', size: [0.2], height: 0.4, color: '#9f1239', position: [-3, 2.5] },
    { id: 'lamp', name: 'copper lamp', shape: 'cylinder', size: [0.22, 0.26, 0.5], height: 0.5, color: '#b45309', position: [3, 0.5] },
  ],
}
