// The Shani chamber: dark blue lighting and slow-movement zones.
// position is [x, z] on the floor. These Samagri items are placeholders you can rename.
export const shani = {
  id: 'shani',
  title: 'Shani Chamber',
  slowFactor: 0.5, // the player moves at half speed inside a slow zone
  theme: {
    background: '#050a1c',
    skyLight: ['#4f6bff', '#0b1030', 1.6],
    sunLight: ['#7a96ff', 1.8],
    floorColors: ['#3a4468', '#2f3858'],
    crackedTile: null,
    wallColor: '#252f52',
    slowZones: [
      { x: -2, z: -2, radius: 1.3 },
      { x: 1.8, z: 2.2, radius: 1.3 },
    ],
    slowZoneColor: '#1e3a8a',
  },
  samagri: [
    { id: 'sesame', name: 'black sesame', shape: 'sphere', size: [0.2], height: 0.4, color: '#1c1917', position: [-2.6, -2.6] },
    { id: 'lamp', name: 'iron lamp', shape: 'cylinder', size: [0.22, 0.26, 0.5], height: 0.5, color: '#6b7280', position: [3, -2.5] },
    { id: 'oil', name: 'mustard oil', shape: 'cylinder', size: [0.2, 0.2, 0.45], height: 0.45, color: '#ca8a04', position: [3, 0.5] },
  ],
}
