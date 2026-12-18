import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import phrases from '../data/languages.json'
import { createPetals, createPetalGeometry, petalPoint } from '../utils/petalGeometry.js'
import { stemPoint, leafPoint, LEAVES, createSurfaceGeometry } from '../utils/stemGeometry.js'
import { createAtlas, placeAllWords } from '../utils/textDistribution.js'
import PetalText from './PetalText.jsx'

const BLOOM_START = 11 // seconds: the petals start to open
const clamp01 = (x) => Math.min(Math.max(x, 0), 1)
const smooth = (x) => x * x * (3 - 2 * x)

export default function Flower({ clock }) {
  const petals = useMemo(() => createPetals(), [])
  const petalGeos = useMemo(() => petals.map(createPetalGeometry), [petals])
  const greenGeos = useMemo(
    () => [
      createSurfaceGeometry(stemPoint, [24, 40]),
      ...LEAVES.map((leaf) => createSurfaceGeometry((u, v) => leafPoint(u, v, leaf), [12, 20])),
    ],
    [],
  )
  const { texture, plan } = useMemo(() => {
    const atlas = createAtlas(phrases)
    return { texture: atlas.texture, plan: placeAllWords(atlas.rects) }
  }, [])

  // Each petal opens by turning around a hinge at its base
  const hinges = useMemo(() => petals.map((p) => petalPoint(0, 0, p)), [petals])
  const axes = useMemo(
    () => petals.map((p) => new THREE.Vector3(Math.cos(p.angle), 0, -Math.sin(p.angle))),
    [petals],
  )

  const hingeRefs = useRef([])
  const petalMats = useRef([])
  const greenMats = useRef([])

  useFrame(() => {
    const time = clock.current
    petals.forEach((p, i) => {
      // outer petals open first, inner ones follow
      const open = smooth(clamp01((time - BLOOM_START - (1 - p.t) * 2) / 5))
      const closed = THREE.MathUtils.lerp(0.05, 1.3, p.t ** 1.2)
      hingeRefs.current[i].quaternion.setFromAxisAngle(axes[i], -closed * (1 - open))
      petalMats.current[i].opacity = 0.34 * clamp01((time - (3 + p.t * 6)) / 2)
    })
    greenMats.current.forEach((m) => (m.opacity = 0.3 * clamp01((time - 7) / 3)))
  })

  // Free graphics memory when the flower is removed
  useEffect(
    () => () => {
      ;[...petalGeos, ...greenGeos].forEach((g) => g.dispose())
      texture.dispose()
    },
    [petalGeos, greenGeos, texture],
  )

  const surface = { side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false }

  return (
    <>
      {petalGeos.map((geometry, i) => (
        <group key={i} position={hinges[i]} ref={(el) => (hingeRefs.current[i] = el)}>
          <group position={hinges[i].clone().negate()}>
            <mesh geometry={geometry}>
              <meshPhysicalMaterial vertexColors sheen={1} sheenColor="#ff9db8" sheenRoughness={0.5} roughness={0.6} {...surface} ref={(el) => (petalMats.current[i] = el)} />
            </mesh>
            <PetalText words={plan.petals[i]} texture={texture} clock={clock} />
          </group>
        </group>
      ))}
      {greenGeos.map((geometry, i) => (
        <mesh key={`g${i}`} geometry={geometry}>
          <meshStandardMaterial color="#1b7a4a" {...surface} ref={(el) => (greenMats.current[i] = el)} />
        </mesh>
      ))}
      <PetalText words={plan.plant} texture={texture} clock={clock} />
    </>
  )
}