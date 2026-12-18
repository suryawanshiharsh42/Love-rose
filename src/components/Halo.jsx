import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { haloVertex, haloFragment } from '../shaders/haloShader.js'
import { HEAD } from '../utils/stage.js'

const toward = new THREE.Vector3()
const clamp01 = (x) => Math.min(Math.max(x, 0), 1)
const smooth = (x) => x * x * (3 - 2 * x)

// A soft rose-coloured glow that always hangs behind the bloom, wherever the camera is
export default function Halo({ clock }) {
  const mesh = useRef()
  const material = useRef()
  const uniforms = useMemo(() => ({ uOpacity: { value: 0 } }), [])

  useFrame(({ camera }) => {
    if (!mesh.current || !material.current) return
    // stand just behind the bloom, as the camera sees it, and face the camera
    toward.copy(HEAD).sub(camera.position).normalize()
    mesh.current.position.copy(HEAD).addScaledVector(toward, 1.8)
    mesh.current.quaternion.copy(camera.quaternion)
    // it fades in while the rose blooms
    material.current.uniforms.uOpacity.value = 0.45 * smooth(clamp01((clock.current - 9) / 9))
  })

  return (
    <mesh ref={mesh} scale={7} renderOrder={-1}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={material}
        vertexShader={haloVertex}
        fragmentShader={haloFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  )
}
