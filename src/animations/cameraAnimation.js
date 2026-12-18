import { HEAD } from '../utils/stage.js'

const rad = (degrees) => (degrees * Math.PI) / 180
const clamp01 = (x) => Math.min(Math.max(x, 0), 1)
const smooth = (x) => x * x * (3 - 2 * x)
const lerp = (a, b, k) => a + (b - a) * k

// The camera's journey. Every shot says, in plain terms:
//   t     - the second it arrives
//   az    - how far round the flower it stands (0 = in front, + = to the right)
//   el    - how high it floats above the flower (degrees)
//   dist  - how far away it is
//   focus - the spot it looks at, measured from the middle of the bloom
//   lift  - where that spot sits on screen (0 = centre, 0.2 = a bit higher)
export const SHOTS = [
  { t: 0, az: 0, el: 6, dist: 11.5, focus: [0, -0.9, 0], lift: 0 },
  { t: 11, az: 12, el: 10, dist: 8.6, focus: [0, -0.5, 0], lift: 0.1 },
  { t: 18, az: 38, el: 20, dist: 6.2, focus: [0, -0.15, 0], lift: 0.12 },
  { t: 25, az: 12, el: 36, dist: 3.9, focus: [0.3, 0.1, 0.4], lift: 0.02 }, // look into the bloom
  { t: 32, az: -38, el: 16, dist: 3.1, focus: [-0.3, 0.05, 0.5], lift: 0.02 }, // read the petals
  { t: 40, az: -8, el: 16, dist: 5.4, focus: [0, -0.45, 0], lift: 0 }, // final view
]
const LAST = SHOTS[SHOTS.length - 1]

// Blend between the two shots we are currently between
function sample(time) {
  if (time >= LAST.t) return { ...LAST, focus: [...LAST.focus] }
  let i = 0
  while (time >= SHOTS[i + 1].t) i++
  const a = SHOTS[i]
  const b = SHOTS[i + 1]
  const k = smooth(clamp01((time - a.t) / (b.t - a.t)))
  return {
    az: lerp(a.az, b.az, k),
    el: lerp(a.el, b.el, k),
    dist: lerp(a.dist, b.dist, k),
    lift: lerp(a.lift, b.lift, k),
    focus: a.focus.map((v, n) => lerp(v, b.focus[n], k)),
  }
}

// Puts the camera where the script says it should be at this moment.
// `target` is the point OrbitControls looks at.
export function placeCamera(time, camera, target, { aspect, motion = true }) {
  const s = sample(time)

  // after the last shot, drift very gently so the picture never freezes
  if (motion && time > LAST.t) {
    const idle = time - LAST.t
    const calm = smooth(clamp01(idle / 4)) // ease the drift in
    s.az += 6 * calm * Math.sin(idle * 0.17)
    s.el += 1.5 * calm * Math.sin(idle * 0.13 + 1)
    s.dist += 0.15 * calm * Math.sin(idle * 0.11)
  }

  // narrow screens (phones) need more distance to fit the flower
  const dist = s.dist * Math.max(1, 1.5 / aspect)
  const az = rad(s.az)
  const el = rad(s.el)
  const fx = HEAD.x + s.focus[0]
  const fy = HEAD.y + s.focus[1]
  const fz = HEAD.z + s.focus[2]

  // the camera sits on a ball around the focus point
  let cx = fx + dist * Math.cos(el) * Math.sin(az)
  let cy = fy + dist * Math.sin(el)
  let cz = fz + dist * Math.cos(el) * Math.cos(az)

  // work out which way is "up" on screen, so we can slide the focus point there
  const fwd = [(fx - cx) / dist, (fy - cy) / dist, (fz - cz) / dist]
  const rLen = Math.hypot(fwd[2], fwd[0])
  const right = [-fwd[2] / rLen, 0, fwd[0] / rLen]
  const up = [
    right[1] * fwd[2] - right[2] * fwd[1],
    right[2] * fwd[0] - right[0] * fwd[2],
    right[0] * fwd[1] - right[1] * fwd[0],
  ]
  const half = Math.tan(rad(camera.fov / 2)) * dist
  target.set(fx - up[0] * s.lift * half, fy - up[1] * s.lift * half, fz - up[2] * s.lift * half)

  // a tiny hand-held sway
  if (motion) {
    cx += 0.025 * Math.sin(time * 0.7)
    cy += 0.02 * Math.sin(time * 0.53 + 1)
  }
  camera.position.set(cx, cy, cz)
}
