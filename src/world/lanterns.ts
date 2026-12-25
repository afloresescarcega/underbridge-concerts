import {
  AdditiveBlending, BufferGeometry, CylinderGeometry, Float32BufferAttribute,
  Group, InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial, TorusGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Light } from './light'
import { vaultHeight } from './masonry'

function fixture() {
  const pieces: BufferGeometry[] = []

  function add(part: BufferGeometry, luster: number) {
    const values = new Float32Array(part.getAttribute('position').count).fill(luster)
    part.setAttribute('luster', new Float32BufferAttribute(values, 1))
    pieces.push(part)
  }
  function ring(y: number, top: number, bottom: number, height: number, luster: number) {
    add(new CylinderGeometry(top, bottom, height, 8).translate(0, y, 0), luster)
  }
  // Bevelled bronze cap, frosted glass, gallery, finial.
  ring(0, 0.196, 0.156, 0.43, 2)
  ring(0.23, 0.23, 0.23, 0.043, 0.38)
  ring(0.26, 0.244, 0.23, 0.02, 0.94)
  ring(0.32, 0.074, 0.241, 0.109, 0.42)
  ring(0.385, 0.055, 0.074, 0.046, 0.8)
  ring(0.416, 0.039, 0.038, 0.064, 0.49)
  ring(-0.226, 0.188, 0.188, 0.038, 0.55)
  ring(-0.25, 0.193, 0.158, 0.021, 1.1)
  ring(-0.289, 0.165, 0.076, 0.075, 0.51)
  ring(-0.366, 0.047, 0.008, 0.089, 0.79)
  for (let i = 0; i < 8; i++) {
    const support = new CylinderGeometry(0.013, 0.013, 0.44, 5)
    add(support.rotateX(0.093).translate(0, 0, 0.178).rotateY(i * Math.PI / 4), 0.48)
  }
  for (let i = 0; i < 24; i++) {
    const link = new TorusGeometry(0.028, 0.007, 4, 8)
    add(link.scale(1, 1.67, 1).rotateY(0.42 + i * Math.PI / 2).translate(0, 0.47 + 0.075 * i, 0), 0.48)
  }
  const merged = mergeGeometries(pieces)
  pieces.forEach(piece => piece.dispose())
  return merged
}

export function makeLanterns(light: Light) {
  const positions: Matrix4[] = []
  for (const sign of [-1, 1]) {
    for (const z of [-10.7, 10.7, 18, 27, 38, 51, 65]) {
      positions.push(new Matrix4().makeTranslation(6.62 * sign, 3.22, z))
    }
    for (const z of [-7.1, 0, 7.1]) {
      const x = 7.7 * sign
      positions.push(new Matrix4().makeTranslation(x, vaultHeight(x) - 1.86, z))
    }
  }

  const metal = new ShaderMaterial({
    uniforms: light,
    vertexShader: `
      attribute float luster;
      varying float vMetal;
      varying vec3 vNormal;
      varying vec3 vLocal;
      void main() {
        vMetal = luster;
        vLocal = position;
        vNormal = normal;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uLight;
      uniform float uTime;
      uniform float uEnergy;
      varying float vMetal;
      varying vec3 vNormal;
      varying vec3 vLocal;
      void main() {
        float edge = abs(dot(normalize(vNormal), vec3(0.65,-0.38,0.65)));
        vec3 brass = (vec3(0.06,0.035,0.029) + uLight * pow(edge, 8.0) * 0.33) * vMetal;
        float power = 0.72 + 0.018 * sin(3.6 * uTime) + uEnergy * 0.1;
        vec3 glass = uLight * 1.22 + vec3(0.65,0.32,0.16) * power * (1.0-abs(vLocal.y)*4.0);
        gl_FragColor = vec4(vMetal > 1.3 ? glass : brass, 1.0);
      }`,
  })
  const bloom = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: light,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv - 0.5;
        vec4 center = modelViewMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0);
        center.xy += position.xy;
        center.z += 0.28;
        gl_Position = projectionMatrix * center;
      }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uEnergy;
      uniform float uTime;
      void main() {
        float r = length(vUv);
        float halo = pow(max(0.0, 1.0 - 2.0 * r), 4.0);
        float hot = exp(-r * 24.0);
        float flicker = 0.87 + 0.039 * sin(uTime * 3.6) + 0.19 * uEnergy;
        gl_FragColor = vec4(vec3(1.0,0.44,0.12), (halo * 0.69 + hot * 0.83) * flicker);
      }`,
  })
  const lamp = new InstancedMesh(fixture(), metal, positions.length)
  const halos = new InstancedMesh(new PlaneGeometry(3.56, 3.56), bloom, positions.length)
  positions.forEach((matrix, i) => {
    lamp.setMatrixAt(i, matrix)
    halos.setMatrixAt(i, matrix)
  })
  return new Group().add(lamp, halos)
}
