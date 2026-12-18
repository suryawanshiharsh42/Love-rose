import * as THREE from 'three'

const STEM_BOTTOM = -2.2
const STEM_TOP = -0.05
export const STEM_LENGTH = STEM_TOP - STEM_BOTTOM
const STEM_RADIUS = 0.07

// Stem: u wraps all the way round (-1 to 1), v runs from the bottom (0) to the top (1)
export function stemPoint(u, v) {
  const theta = u * Math.PI
  const x = 0.22 * Math.sin(v * Math.PI) // a gentle sideways bend
  return new THREE.Vector3(
    x + STEM_RADIUS * Math.cos(theta),
    STEM_BOTTOM + STEM_LENGTH * v,
    -STEM_RADIUS * Math.sin(theta),
  )
}

// Where each leaf joins the stem (v) and which way it points (angle)
export const LEAVES = [
  { v: 0.3, angle: 0.4, length: 0.95, width: 0.3 },
  { v: 0.5, angle: 0.4 + Math.PI + 0.5, length: 0.8, width: 0.26 },
]

// Leaf: u is across the leaf (-1 to 1), v runs from the stem (0) to the tip (1)
export function leafPoint(u, v, leaf) {
  const base = stemPoint(0, leaf.v)
  const half = leaf.width * Math.sin(Math.PI * v ** 0.8) ** 0.9 // pointed at both ends
  const across = u * half
  const reach = leaf.length * v
  const lift = leaf.length * (0.45 * v - 0.75 * v * v) // rises, then droops
  const fold = 0.5 * Math.abs(across) // edges curl up into a shallow V
  const wave = 0.02 * Math.sin(v * 14) * Math.abs(u)
  const out = new THREE.Vector3(Math.cos(leaf.angle), 0, Math.sin(leaf.angle))
  const side = new THREE.Vector3(-Math.sin(leaf.angle), 0, Math.cos(leaf.angle))
  return base
    .add(out.multiplyScalar(reach))
    .add(side.multiplyScalar(across))
    .add(new THREE.Vector3(0, lift + fold + wave, 0))
}

// Turns any surface function into triangles
export function createSurfaceGeometry(point, segments = [16, 24]) {
  const geometry = new THREE.PlaneGeometry(1, 1, ...segments)
  const position = geometry.attributes.position
  const uv = geometry.attributes.uv
  for (let i = 0; i < position.count; i++) {
    const p = point(uv.getX(i) * 2 - 1, uv.getY(i))
    position.setXYZ(i, p.x, p.y, p.z)
  }
  geometry.computeVertexNormals()
  return geometry
}