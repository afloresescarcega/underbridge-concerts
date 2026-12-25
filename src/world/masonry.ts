import { BoxGeometry, BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial, Texture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Light } from './light'
import fragmentShader from './stone.frag?raw'

const radius = 8.9
const spring = 2.44
const rise = 4.48
const steps = 96

export function vaultHeight(x: number) {
  return spring + rise * Math.sqrt(Math.max(0, 1 - (x / radius) ** 2))
}

function shade(geo: BufferGeometry, amount: number) {
  const strength = new Float32Array(geo.getAttribute('position').count).fill(amount)
  geo.setAttribute('tone', new Float32BufferAttribute(strength, 1))
  return geo
}

class Masonry {
  private readonly pieces: BufferGeometry[] = []

  box(x: number, y: number, z: number, w: number, h: number, d: number, tone: number) {
    const box = new BoxGeometry(w, h, d)
    const uv = box.attributes.uv
    const normals = box.attributes.normal
    const position = box.attributes.position
    for (let i = 0; i < uv.count; i++) {
      const horizontal = normals.getX(i) ? position.getZ(i) + z : position.getX(i) + x
      const vertical = normals.getY(i) ? position.getZ(i) + z : position.getY(i) + y
      uv.setXY(i, horizontal / 3.7, vertical / 3.7)
    }
    box.translate(x, y, z)
    this.pieces.push(shade(box, tone))
  }

  // A profile swept along an elliptical arch. Use arc length for even mortar spacing.
  band(z0: number, z1: number, r0: number, r1: number, tone: number) {
    const position: number[] = []
    const uv: number[] = []
    const indices: number[] = []
    let length = 0
    const width = Math.hypot(z1 - z0, r1 - r0)
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps - 0.5) * Math.PI
      const s = Math.sin(theta)
      const c = Math.cos(theta)
      const x = radius * s
      const y = spring + rise * c
      if (i) length += Math.hypot(radius * c, rise * s) * Math.PI / steps
      position.push(x + r0 * s, y + r0 * c, z0, x + r1 * s, y + r1 * c, z1)
      uv.push(length / 3.7, z0 / 3.7, length / 3.7, (z0 + width) / 3.7)
      const j = 2 * i
      if (i) indices.push(j - 2, j, j - 1, j - 1, j, j + 1)
    }
    const geometry = new BufferGeometry()
    geometry.setIndex(indices)
    geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    geometry.computeVertexNormals()
    this.pieces.push(shade(geometry, tone))
  }

  rib(z: number) {
    this.band(z - 0.55, z - 0.43, 0, -0.11, 0.63)
    this.band(z - 0.43, z - 0.35, -0.11, -0.31, 1.04)
    this.band(z - 0.35, z + 0.35, -0.31, -0.31, 0.84)
    this.band(z + 0.35, z + 0.43, -0.31, -0.11, 1.1)
    this.band(z + 0.43, z + 0.55, -0.11, 0, 0.55)
    for (const sign of [-1, 1]) {
      const x = (radius + 0.38) * sign
      this.box(x, spring / 2, z, 1.37, spring, 1.12, 0.95)
      this.box(x, spring - 0.09, z, 1.62, 0.15, 1.42, 1.35)
      this.box(x, spring - 0.24, z, 1.5, 0.15, 1.29, 0.75)
      this.box(x, 0.36, z, 1.74, 0.72, 1.52, 0.74)
      this.box(x, 0.77, z, 1.84, 0.12, 1.64, 1.3)
    }
  }

  build() {
    this.band(-12.45, 80.56, 0, 0, 1)
    for (const z of [-11.88, -7.1, -2.35, 2.35, 7.1, 11.88]) this.rib(z)
    for (const sign of [-1, 1]) {
      this.box(9.22 * sign, spring - 0.085, 34.05, 1.04, 0.17, 93.01, 1.27)
      this.box(9.1 * sign, 0.21, 0, 1.22, 0.42, 25.08, 0.76)
      this.box(9.1 * sign, 0.46, 0, 1.33, 0.09, 25.2, 1.08)
    }
    // The arcade continues behind the listener and recedes into the mist.
    for (const z of [18, 27, 38, 51, 65, 80]) this.rib(z)
    const geometry = mergeGeometries(this.pieces)
    this.pieces.forEach(piece => piece.dispose())
    return geometry
  }
}

export function makeBridge(light: Light, stone: Texture, noise: Texture) {
  stone.anisotropy = 4
  return new Mesh(new Masonry().build(), new ShaderMaterial({
    uniforms: { ...light, uBlocks: { value: stone }, uNoise: { value: noise } },
    side: DoubleSide,
    vertexShader: `
      attribute float tone;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vTone;
      void main() {
        vUv = uv;
        vWorld = position;
        vTone = tone;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader,
  }))
}
