import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'

// Periodic height field. Red and green hold its derivatives, blue the height itself.
export function makeNoise() {
  const size = 512
  const heights = new Float32Array(size * size)
  const noise = new ImprovedNoise()
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      let height = 0
      for (let octave = 0; octave < 6; octave++) {
        const scale = 6 * 2 ** octave
        const a = noise.noise(u * scale, v * scale, 0.24) * (1 - u)
                + noise.noise((u - 1) * scale, v * scale, 0.24) * u
        const b = noise.noise(u * scale, (v - 1) * scale, 0.24) * (1 - u)
                + noise.noise((u - 1) * scale, (v - 1) * scale, 0.24) * u
        height += (a * (1 - v) + b * v) * 0.57 ** octave
      }
      heights[x + y * size] = height
    }
  }
  const sample = (x: number, y: number) => heights[(x + size) % size + ((y + size) % size) * size]
  const encode = (f: number) => Math.min(255, Math.max(0, 128 + f * 127))
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = (x + y * size) * 4
      data[index] = encode((sample(x + 1, y) - sample(x - 1, y)) * 6)
      data[index + 1] = encode((sample(x, y + 1) - sample(x, y - 1)) * 6)
      data[index + 2] = encode(sample(x, y) * 1.48)
      data[index + 3] = 255
    }
  }
  const map = new DataTexture(data, size, size)
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.wrapS = map.wrapT = RepeatWrapping
  map.needsUpdate = true
  return map
}
