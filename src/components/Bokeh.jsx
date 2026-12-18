import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { bokehVertex, bokehFragment } from '../shaders/bokehShader.js'

const COUNT = 220
const TINTS = ['#ff8fb0', '#ff4d7a', '#ffb28a', '#ffd3df'].map((c) => new THREE.Color(c))
const clamp01 = (x) => Math.min(Math.max(x, 0), 1)
const smooth = (x) => x * x * (3 - 2 * x)

// Floating dust and soft out-of-focus lights, at many different distances.
// Near ones are big and blurry, far ones are tiny and sharp: that is what makes the room feel deep.
export default function Bokeh({ clock }) {
  const material = useRef()

  const data = useMemo(() => {
    const positions = new Float32Array(COUNT * 3)
    const sizes = new Float32Array(COUNT)
    const seeds = new Float32Array(COUNT)
    const tints = new Float32Array(COUNT * 3)
    for (let i = 0; i < COUNT; i++) {
      positions.set(
        [(Math.random() - 0.5) * 18, (Math.random() - 0.5) * 10, Math.random() * 12 - 7],
        i * 3,
      )
      const roll = Math.random()
      // most are tiny specks, some are medium, a few are big blurry lights
      sizes[i] = roll < 0.7 ? 0.015 + Math.random() * 0.025 : roll < 0.93 ? 0.05 + Math.random() * 0.05 : 0.2 + Math.random() * 0.25
      seeds[i] = Math.random()
      tints.set(TINTS[Math.floor(Math.random() * TINTS.length)].toArray(), i * 3)
    }
    return { positions, sizes, seeds, tints }
  }, [])

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uScale: { value: 1 }, uOpacity: { value: 0 } }),
    [],
  )

  useFrame(({ camera, size, viewport }) => {
    if (!material.current) return
    const u = material.current.uniforms
    u.uTime.value = clock.current
    // how many pixels one world unit covers at distance 1
    u.uScale.value = (size.height * viewport.dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360))
    u.uOpacity.value = 0.9 * smooth(clamp01((clock.current - 1) / 4))
  })

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[data.sizes, 1]} />
        <bufferAttribute attach="attributes-aSeed" args={[data.seeds, 1]} />
        <bufferAttribute attach="attributes-aTint" args={[data.tints, 3]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        vertexShader={bokehVertex}
        fragmentShader={bokehFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}
