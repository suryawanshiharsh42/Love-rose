// A soft glow that hangs behind the bloom
export const haloVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const haloFragment = `
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float glow = pow(smoothstep(1.0, 0.0, d), 2.4);
    gl_FragColor = vec4(vec3(0.9, 0.1, 0.3), glow * uOpacity);
    #include <colorspace_fragment>
  }
`
