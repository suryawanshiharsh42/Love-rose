import * as THREE from 'three'

// Where the middle of the bloom sits in the world.
// (Measured from the flower's shape and the two groups in Scene.jsx.
//  If you move or tilt those groups, update this point too.)
export const HEAD = new THREE.Vector3(0, 0.81, 0)
