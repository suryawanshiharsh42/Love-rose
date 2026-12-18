// Floating dust and out-of-focus lights. Small ones are sharp points;
// big ones are soft discs, like lights blurred by a camera lens.
export const bokehVertex = `
  uniform float uTime;
  uniform float uScale;   // turns a size in the world into pixels
  attribute float aSize;
  attribute float aSeed;
  attribute vec3 aTint;
  varying float vSize;
  varying vec3 vTint;
  varying float vFade;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.11 + aSeed * 6.2831) * 0.6;
    p.z += cos(uTime * 0.09 + aSeed * 12.0) * 0.5;
    // drift slowly upward, then re-enter from below
    p.y = mod(position.y + 5.0 + uTime * (0.04 + 0.1 * aSeed), 10.0) - 5.0;
    float edge = min(p.y + 5.0, 5.0 - p.y);

    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = min(aSize * uScale / max(-view.z, 0.1), 420.0);

    vSize = aSize;
    vTint = aTint;
    // fade at the top and bottom of the box, and right in front of the lens
    vFade = smoothstep(0.0, 1.2, edge) * smoothstep(0.4, 1.8, -view.z);
  }
`

export const bokehFragment = `
  uniform float uOpacity;
  varying float vSize;
  varying vec3 vTint;
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0; // 0 in the middle, 1 at the edge
    if (d > 1.0) discard;
    float big = smoothstep(0.08, 0.3, vSize);
    float sharp = pow(1.0 - d, 2.0);                                   // tiny bright speck
    float disc = smoothstep(1.0, 0.9, d) * (0.4 + 0.6 * pow(d, 3.0));  // soft disc, brighter rim
    float alpha = mix(sharp, disc * 0.4, big) * vFade * uOpacity;
    gl_FragColor = vec4(vTint, alpha);
    #include <colorspace_fragment>
  }
`
