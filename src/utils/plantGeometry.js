import * as THREE from 'three'

const mix = THREE.MathUtils.lerp
const UP = new THREE.Vector3(0, 1, 0)

// Settings for the stem
export const stem = {
  length: 2.8,
  top: -0.15, // height where the stem meets the flower
  radiusTop: 0.08,
  radiusBottom: 0.12,
  bend: 0.15, // how far the stem curves sideways
}

// The middle line of the stem. v: 0 = top (under the flower), 1 = bottom.
export function stemCenter(v) {
  return new THREE.Vector3(stem.bend * Math.sin(v * 2.2), stem.top - stem.length * v, 0)
}

// A point on the stem's skin. u: -1 to 1 goes once around the stem.
export function stemPoint(u, v) {
  const angle = u * Math.PI
  const radius = mix(stem.radiusTop, stem.radiusBottom, v)
  return stemCenter(v).add(
    new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius),
  )
}

// Settings for every leaf. attach = how far down the stem it grows from.
export function createLeaves() {
  return [
    { attach: 0.36, azimuth: -0.5, length: 1.25, width: 0.32, rise: 0.75, droop: 1.6 },
    { attach: 0.6, azimuth: Math.PI + 0.45, length: 1.0, width: 0.27, rise: 0.6, droop: 1.5 },
  ]
}

// The surface of one leaf. u: -1 (left edge) to 1 (right edge). v: 0 (base) to 1 (tip).
export function leafPoint(u, v, leaf) {
  // Walk along the middle vein: it rises first, then arches downward
  let out = 0
  let up = 0
  const steps = 12
  for (let i = 0; i < steps; i++) {
    const angle = leaf.rise - (leaf.droop * (v * (i + 0.5))) / steps
    out += (Math.cos(angle) * leaf.length * v) / steps
    up += (Math.sin(angle) * leaf.length * v) / steps
  }
  // Pointed at both ends, widest in the middle
  const half = leaf.width * Math.sin(Math.PI * v ** 0.8) ** 0.9
  const side = u * half
  // The edges sag below the middle vein, like a shallow trough
  const sag = 0.3 * Math.abs(side)

  return new THREE.Vector3(out, up - sag, side)
    .applyAxisAngle(UP, leaf.azimuth)
    .add(stemCenter(leaf.attach))
}

// The see-through skin of the stem
export function createStemGeometry() {
  const geometry = new THREE.PlaneGeometry(1, 1, 24, 40)
  const position = geometry.attributes.position
  const uv = geometry.attributes.uv
  const colors = []
  const dark = new THREE.Color('#0a3d22')
  const light = new THREE.Color('#2fbf71')

  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) * 2 - 1
    const v = 1 - uv.getY(i)
    const point = stemPoint(u, v)
    position.setXYZ(i, point.x, point.y, point.z)
    const color = dark.clone().lerp(light, mix(0.2, 0.7, v))
    colors.push(color.r, color.g, color.b)
  }

  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

// The see-through skin of one leaf
export function createLeafGeometry(leaf) {
  const geometry = new THREE.PlaneGeometry(1, 1, 16, 24)
  const position = geometry.attributes.position
  const uv = geometry.attributes.uv
  const colors = []
  const base = new THREE.Color('#0d5a30')
  const tip = new THREE.Color('#34d17c')
  const edge = new THREE.Color('#b8ffd4')

  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) * 2 - 1
    const v = uv.getY(i)
    const point = leafPoint(u, v, leaf)
    position.setXYZ(i, point.x, point.y, point.z)
    const color = base.clone().lerp(tip, v)
    color.lerp(edge, Math.abs(u) ** 8 * 0.5)
    colors.push(color.r, color.g, color.b)
  }

  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}