import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { HEAD } from '../utils/stage.js'

// Each word flies from a scattered spot to its place on the flower.
// All of this runs on the graphics card, driven by one number: uTime.
const vertexShader = `
  uniform float uTime;
  attribute vec4 aRect;
  attribute vec3 aColor;
  attribute vec3 aScatter;
  attribute vec2 aTimes; // x: when it fades in, y: when it starts landing
  varying vec2 vUv;
  varying vec4 vRect;
  varying vec3 vColor;
  varying float vDepth;
  void main() {
    vUv = uv;
    vRect = aRect;

    vec3 home = instanceMatrix[3].xyz;                       // final position
    vec3 corner = (instanceMatrix * vec4(position, 1.0)).xyz - home;

    float visible = smoothstep(0.0, 1.5, uTime - aTimes.x);
    float t = clamp((uTime - aTimes.y) / 2.4, 0.0, 1.0);
    float e = 1.0 - pow(1.0 - t, 3.0);                       // starts fast, settles gently

    vec3 drift = 0.15 * vec3(sin(uTime * 0.8 + aTimes.x * 5.0),
                             cos(uTime * 0.7 + aTimes.y),
                             sin(uTime * 0.6 + aScatter.x));
    vec3 centre = mix(aScatter + drift, home, e);
    float size = visible * mix(0.8, 1.0, e);

    vec4 view = modelViewMatrix * vec4(centre + corner * size, 1.0);
    gl_Position = projectionMatrix * view;
    vDepth = -view.z; // distance from the camera

    // simple lighting: a key light, a glowing rim and a small glint
    vec3 n = normalize(normalMatrix * instanceMatrix[2].xyz);
    vec3 eye = normalize(-view.xyz);
    vec3 key = normalize(vec3(-0.45, 0.75, 0.5));
    float diffuse = abs(dot(n, key));
    float rim = pow(1.0 - abs(dot(n, eye)), 2.5);
    float glint = pow(abs(dot(n, normalize(key + eye))), 40.0);
    vColor = aColor * (0.6 + 0.7 * diffuse)
           + vec3(1.0, 0.5, 0.68) * rim * 0.35
           + vec3(1.0, 0.92, 0.96) * glint * 0.35;
  }
`
const fragmentShader = `
  uniform sampler2D atlas;
  uniform float uFocus;
  varying vec2 vUv;
  varying vec4 vRect;
  varying vec3 vColor;
  varying float vDepth;
  void main() {
    // mirror the letters when seen from behind, so they stay readable
    float x = gl_FrontFacing ? vUv.x : 1.0 - vUv.x;
    vec2 at = vec2(vRect.y + x * vRect.x, vRect.z + vUv.y * vRect.w);
    if (texture2D(atlas, at).a < 0.18) discard;
    // Depth: words behind the middle of the bloom sink into the dark,
    // words in front of it glow a little brighter
    float rel = clamp((vDepth - uFocus) / 2.2, -1.0, 1.0); // -1 = in front, +1 = far behind
    vec3 colour = vColor * mix(1.15, 0.42, rel * 0.5 + 0.5);
    colour = mix(colour, vec3(0.02, 0.002, 0.008), 0.35 * max(rel, 0.0)); // haze
    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
  }
`

export default function PetalText({ words, texture, clock }) {
  const mesh = useRef()
  const material = useRef()
  const uniforms = useMemo(() => ({ atlas: { value: texture }, uTime: { value: 0 }, uFocus: { value: 8 } }), [texture])
  const data = useMemo(
    () => ({
      rects: new Float32Array(words.flatMap((w) => w.rect.slice(0, 4))),
      colors: new Float32Array(words.flatMap((w) => w.color.toArray())),
      scatter: new Float32Array(words.flatMap((w) => w.scatter.toArray())),
      times: new Float32Array(words.flatMap((w) => [w.appear, w.land])),
    }),
    [words],
  )

  useLayoutEffect(() => {
    words.forEach((word, i) => mesh.current.setMatrixAt(i, word.matrix))
    mesh.current.instanceMatrix.needsUpdate = true
  }, [words])

  // Write the time straight into the material the graphics card is using
  useFrame(({ camera }) => {
    if (!material.current) return
    material.current.uniforms.uTime.value = clock.current
    material.current.uniforms.uFocus.value = camera.position.distanceTo(HEAD)
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, words.length]} frustumCulled={false}>
      <planeGeometry args={[1, 1]}>
        <instancedBufferAttribute attach="attributes-aRect" args={[data.rects, 4]} />
        <instancedBufferAttribute attach="attributes-aColor" args={[data.colors, 3]} />
        <instancedBufferAttribute attach="attributes-aScatter" args={[data.scatter, 3]} />
        <instancedBufferAttribute attach="attributes-aTimes" args={[data.times, 2]} />
      </planeGeometry>
      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  )
}
