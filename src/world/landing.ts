import {
  BufferGeometry, CylinderGeometry, Float32BufferAttribute, Mesh, RingGeometry,
  ShaderMaterial, Texture, TorusGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Light } from './light'
import fragmentShader from './oak.frag?raw'

const height = 0.22
const radius = 1.335
const halfCount = 8
const course = radius / (halfCount + 0.5)

// Sweep each board across the circular platform, with a bevel and a narrow
// expansion gap. Vary the cut into the grain so adjacent boards are distinct.
function plank(index: number) {
  const pos: number[] = []
  const uv: number[] = []
  const indices: number[] = []
  const half = 0.5 * course - 0.0025
  const offsets = [-half, -half + 0.0045, 0, half - 0.0045, half]
  for (const [i, offset] of offsets.entries()) {
    const z = index * course + offset
    const x = Math.sqrt(radius ** 2 - z ** 2)
    const edge = i === 0 || i === offsets.length - 1
    const y = edge ? height - 0.004 : height
    for (const side of [-1, 1]) {
      pos.push(x * side, y, z)
      uv.push(side * x / 2.71 + 0.5, 0.5 + offset / 1.35 + index * 0.179)
    }
    const k = i * 2
    if (k) indices.push(k - 2, k, k - 1, k - 1, k, k + 1)
  }
  const board = new BufferGeometry()
  board.setIndex(indices)
  board.setAttribute('position', new Float32BufferAttribute(pos, 3))
  board.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  board.computeVertexNormals()
  return board
}

export function makeLanding(light: Light, oak: Texture) {
  const pieces: BufferGeometry[] = []
  function add(geo: BufferGeometry, brass = 0, shade = 1) {
    const count = geo.getAttribute('position').count
    geo.setAttribute('brass', new Float32BufferAttribute(new Float32Array(count).fill(brass), 1))
    geo.setAttribute('shade', new Float32BufferAttribute(new Float32Array(count).fill(shade), 1))
    pieces.push(geo)
  }
  function band(inner: number, outer: number, h: number, brass: number) {
    const ring = new RingGeometry(inner, outer, 192).rotateX(-Math.PI / 2)
    add(ring.translate(0, h, 0), brass)
  }
  function rim(r: number, thickness: number) {
    const line = new TorusGeometry(r, thickness, 8, 160).rotateX(-Math.PI / 2)
    add(line.translate(0, height + 0.002, 0), 0.94)
  }
  add(new CylinderGeometry(1.396, 1.385, height, 160).translate(0, height / 2 - 0.014, 0), 0, 0.28)
  for (let i = -halfCount; i <= halfCount; i++) add(plank(i), 0, 0.936 + Math.sin(i * 6.93) * 0.087)
  band(1.294, 1.393, height + 0.002, 0.42)
  rim(1.388, 0.009)
  rim(1.294, 0.005)
  band(1.222, 1.227, height + 0.001, 1)
  for (let i = 0; i < 48; i++) {
    const angle = i * Math.PI / 24
    const rivet = new CylinderGeometry(0.01, 0.014, 0.007, 10)
    add(rivet.translate(1.345 * Math.cos(angle), height + 0.005, 1.345 * Math.sin(angle)), 1)
  }

  // A small brass inlay repeats the shape of the arch and its reflection.
  band(0.268, 0.273, height + 0.001, 1)
  band(0.286, 0.289, height + 0.001, 0.8)
  for (const r of [0.172, 0.133, 0.094]) {
    const arc = new RingGeometry(r - 0.005, r + 0.005, 60, 1, 0, Math.PI)
    add(arc.rotateX(-Math.PI / 2).translate(0, height + 0.001, 0.03), 1)
  }
  for (const [x, z, length] of [[0, 0.03, 0.38], [-0.1, 0.07, 0.14], [0.085, 0.07, 0.17],
    [-0.054, 0.11, 0.16], [0.094, 0.11, 0.078], [0, 0.15, 0.124]]) {
    const line = new CylinderGeometry(0.005, 0.005, length, 8).rotateZ(Math.PI / 2)
    add(line.translate(x, height + 0.001, z), 1)
  }
  const geometry = mergeGeometries(pieces)
  pieces.forEach(piece => piece.dispose())
  oak.anisotropy = 4
  return new Mesh(geometry, new ShaderMaterial({
    uniforms: { ...light, uWood: { value: oak } },
    vertexShader: `
      attribute float brass;
      attribute float shade;
      varying vec2 vUv;
      varying vec3 vPosition;
      varying vec3 vNormal;
      varying vec2 vFinish;
      void main() {
        vFinish = vec2(brass,shade);
        vUv = uv;
        vPosition = position;
        vNormal = normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader,
  }))
}
