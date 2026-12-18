import * as THREE from 'three'

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5)) // about 137.5 degrees
const mix = THREE.MathUtils.lerp
const UP = new THREE.Vector3(0, 1, 0)

// A repeatable "random" number between 0 and 1 for any input number
const hash = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453
  return x - Math.floor(x)
}

// Settings for every petal. t goes from 0 (centre) to 1 (outside).
// The first petals are small and lean inward: together they form the tight bud.
export function createPetals(count = 44) {
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1)
    return {
      angle: i * GOLDEN_ANGLE,
      t,
      length: mix(0.6, 1.75, t ** 0.85),
      width: mix(0.5, 1.0, t ** 0.7),
      baseRadius: mix(0.02, 0.2, t),
      lean: mix(-0.4, 0.85, t ** 1.5), // how far the petal opens
      curl: mix(0, 0.65, t ** 1.3), // how far the tip bends back
    }
  })
}

// The surface of one petal. u: -1 (left) to 1 (right). v: 0 (base) to 1 (tip).
export function petalPoint(u, v, p) {
  const reach = v * (1 - 0.16 * u ** 4) // rounds off the tip
  // Walk up the middle line in small steps, bending as we go
  let r = p.baseRadius
  let y = -0.25 * p.t
  const steps = 16
  for (let i = 0; i < steps; i++) {
    const s = (reach * (i + 0.5)) / steps
    const tilt = mix(1.3, p.lean, Math.min(s * 2.5, 1)) + p.curl * s ** 4
    r += (Math.sin(tilt) * p.length * reach) / steps
    y += (Math.cos(tilt) * p.length * reach) / steps
  }
  // Wrap the width around a cylinder so the petal is cupped
  const half = p.width * Math.sin(Math.PI * (0.08 + 0.72 * reach)) ** 0.8
  const bend = r + 0.3
  const phi = (u * half) / bend
  // The wavy edge: stronger on the outer petals, none near the base
  const wave = Math.sin(u * 7 + p.angle) + 0.5 * Math.sin(u * 13 + p.angle * 2)
  const ruffle = (0.015 + 0.04 * p.t) * wave * v ** 3
  // The side edges roll outward, like a real petal drying at the rim
  const roll = 0.12 * p.t * Math.abs(u) ** 6 * v ** 2
  return new THREE.Vector3(
    bend * Math.sin(phi),
    y + ruffle,
    r + bend * (Math.cos(phi) - 1) + roll,
  ).applyAxisAngle(UP, p.angle)
}

// Turns the surface into triangles the graphics card can draw
export function createPetalGeometry(p) {
  // A flat 1 x 1 grid that we then move into the petal shape
  const geometry = new THREE.PlaneGeometry(1, 1, 20, 20)
  const position = geometry.attributes.position
  const uv = geometry.attributes.uv
  const colors = []
  const inner = new THREE.Color('#6e0a24')
  const outer = new THREE.Color('#e0567f')
  const edge = new THREE.Color('#ffc2d4')
  const tint = 0.9 + 0.2 * hash(p.angle) // every petal is slightly different

  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) * 2 - 1
    const v = uv.getY(i)
    const point = petalPoint(u, v, p)
    position.setXYZ(i, point.x, point.y, point.z)

    const color = inner.clone().lerp(outer, p.t)
    color.multiplyScalar(mix(0.45, 1, v) * tint) // darker at the base
    color.lerp(edge, Math.max(v ** 8, Math.abs(u) ** 10) * 0.6)
    colors.push(color.r, color.g, color.b)
  }

  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals() // needed for lighting
  return geometry
}