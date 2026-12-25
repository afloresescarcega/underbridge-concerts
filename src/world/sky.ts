import { BackSide, Mesh, ShaderMaterial, SphereGeometry, Texture } from 'three'
import type { Light } from './light'
import fragmentShader from './sky.frag?raw'

export function makeSky(light: Light, noise: Texture) {
  const sky = new Mesh(new SphereGeometry(360, 48, 24), new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { ...light, uNoise: { value: noise } },
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
      }
    `,
    fragmentShader,
  }))
  sky.frustumCulled = false
  sky.renderOrder = 5
  return sky
}
