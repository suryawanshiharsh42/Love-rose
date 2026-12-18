import * as THREE from 'three'
import { createPetals, petalPoint } from './petalGeometry.js'
import { stemPoint, leafPoint, LEAVES, STEM_LENGTH } from './stemGeometry.js'

const ROW = 72 // height of one phrase in the atlas, in pixels
const CELL = 640 // width of one phrase cell
const MAX_HEIGHT = 4096 // some phones cannot handle a taller texture

// Draw every phrase once onto one hidden canvas (a "texture atlas").
// Too tall for one column? Then phrases continue in extra columns.
export function createAtlas(phrases) {
  const columns = Math.ceil((phrases.length * ROW) / MAX_HEIGHT)
  const rows = Math.ceil(phrases.length / columns)
  const canvas = document.createElement('canvas')
  canvas.width = CELL * columns
  canvas.height = ROW * rows
  const ctx = canvas.getContext('2d')
  ctx.font = '48px Georgia, "Nirmala UI", serif'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = 'white'

  const rects = phrases.map(({ text }, i) => {
    const x = (i % columns) * CELL
    const row = Math.floor(i / columns)
    const width = Math.min(ctx.measureText(text).width + 16, CELL)
    ctx.fillText(text, x + 8, row * ROW + ROW / 2, CELL - 16)
    // [width, left, bottom, height] as fractions of the image, then the aspect ratio
    return [width / canvas.width, x / canvas.width, 1 - (row + 1) / rows, 1 / rows, width / ROW]
  })

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8 // keeps slanted text sharp
  return { texture, rects }
}

// Fills one surface with words, row by row.
// point(u, v) gives a 3D position; length is the surface's real size along v.
function fillSurface(point, rects, counter, { length, height, v0, colors, delay, shade = () => 1 }) {
  const words = []
  for (let v = v0; v < 0.99; v += height / length) {
    let u = -1
    while (u < 1) {
      const rect = rects[counter.next % rects.length]
      const width = height * rect[4]
      // how much distance one unit of u covers on this row
      const scale = point(u + 0.05, v).distanceTo(point(u - 0.05, v)) / 0.1
      const du = width / Math.max(scale, 0.05)
      if (u + du > 1.05) break

      const mid = u + du / 2
      const right = point(mid + 0.02, v).sub(point(mid - 0.02, v)).normalize()
      const up = point(mid, v + 0.01).sub(point(mid, v - 0.01))
      const normal = right.clone().cross(up).normalize()
      up.crossVectors(normal, right)

      const matrix = new THREE.Matrix4()
        .makeBasis(right, up, normal)
        .scale(new THREE.Vector3(width, height, 1))
        .setPosition(point(mid, v))

      const color = colors[0].clone().lerp(colors[1], (counter.next % 5) / 4).multiplyScalar(shade(mid, v))
      // when this word appears, where it flies in from, and when it lands
      const scatter = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
        .normalize()
        .multiplyScalar(3 + Math.random() * 4)
      words.push({
        matrix, rect, color, scatter,
        appear: Math.random() * 3,
        land: delay(v) + Math.random(),
      })
      counter.next++
      u += du
    }
    counter.next += 7 // so neighbouring rows don't line up
  }
  return words
}

// Every word on the plant. Petals are kept separate so each can open on its own.
export function placeAllWords(rects, height = 0.045) {
  const counter = { next: 0 }
  const pink = [new THREE.Color('#ff6f97'), new THREE.Color('#ffd3df')]
  const mix = THREE.MathUtils.lerp
  const green = [new THREE.Color('#3fd186'), new THREE.Color('#c4ffdc')]

  // Petals assemble from the centre outward, between 3 and 9 seconds
  const petals = createPetals().map((p) =>
    fillSurface((u, v) => petalPoint(u, v, p), rects, counter, {
      length: p.length, height, v0: 0.1, colors: pink, delay: (v) => 3 + p.t * 6 + v,
      // darker deep inside the flower and near the base: fake shadow
      shade: (u, v) => mix(0.6, 1, v ** 0.6) * mix(0.75, 1, p.t ** 0.5),
    }),
  )

  // The stem grows upward from 6 s, the leaves follow from 9 s
  const plant = fillSurface(stemPoint, rects, counter, {
    length: STEM_LENGTH, height: 0.04, v0: 0.02, colors: green, delay: (v) => 6 + v * 4,
  })
  LEAVES.forEach((leaf) => {
    plant.push(
      ...fillSurface((u, v) => leafPoint(u, v, leaf), rects, counter, {
        length: leaf.length, height: 0.04, v0: 0.12, colors: green, delay: (v) => 9 + v * 1.5,
      }),
    )
  })
  return { petals, plant }
}
