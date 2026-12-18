import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import Flower from './Flower.jsx'
import Halo from './Halo.jsx'
import Bokeh from './Bokeh.jsx'
import { placeCamera } from '../animations/cameraAnimation.js'

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
// Add ?t=40 to the address to start the animation at 40 seconds (handy for testing)
const startAt = Number(new URLSearchParams(window.location.search).get('t')) || (reducedMotion ? 60 : 0)

const FINISH_TIME = 36 // seconds: the closing quote appears

export default function Scene({ playing, runId, onFinish }) {
  const rose = useRef()
  const controls = useRef()
  // The animation clock, in seconds. Everything reads it; nothing else keeps time.
  const clock = useRef(startAt)
  const userTookOver = useRef(false) // true once the person drags or zooms
  const finished = useRef(false)

  // Replay: wind the clock back to zero and give the camera back to the script
  useEffect(() => {
    if (runId > 0) {
      clock.current = 0
      if (rose.current) rose.current.rotation.y = 0
      userTookOver.current = false
      finished.current = false
      onFinish(false)
    }
  }, [runId, onFinish])

  useFrame((state, delta) => {
    // Time only moves while playing, but the camera and the finish check run
    // either way, so a paused or reduced-motion start still gets framed properly.
    if (playing) {
      const step = Math.min(delta, 0.1) // cap, so a lag spike can't make a jump
      clock.current += step
      if (clock.current > 18) rose.current.rotation.y += step * 0.2
    }

    if (!userTookOver.current && controls.current) {
      placeCamera(clock.current, state.camera, controls.current.target, {
        aspect: state.size.width / state.size.height,
        motion: !reducedMotion,
      })
    }
    if (!finished.current && clock.current > FINISH_TIME) {
      finished.current = true
      onFinish(true)
    }
  })

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[-3, 5, 4]} intensity={2.4} color="#ffd6e2" />
      <directionalLight position={[3, 2, -4]} intensity={2.5} color="#ff3d6e" /> {/* rim light */}
      <pointLight position={[0, -2, 3]} intensity={6} color="#7a1030" />

      <Halo clock={clock} />

      {/* If you move or tilt these groups, update HEAD in src/utils/stage.js too */}
      <group position={[0, 0.9, 0]} rotation={[0.3, 0, 0]}>
        <group ref={rose} position={[0, -0.4, 0]}>
          <Flower clock={clock} />
        </group>
      </group>

      <Bokeh clock={clock} />
      <OrbitControls
        ref={controls}
        enablePan={false}
        enableDamping={false}
        minDistance={2.5}
        maxDistance={30}
        onStart={() => (userTookOver.current = true)}
      />
    </>
  )
}
