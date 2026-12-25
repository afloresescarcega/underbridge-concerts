import {
  AdditiveBlending, DataTexture, DoubleSide, Float32BufferAttribute, Group,
  InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Mesh,
  PlaneGeometry, ShaderMaterial,
} from 'three'
import type { Light } from './light'
import moteShader from './motes.vert?raw'
import weatherShader from './weather.vert?raw'
import flightShader from './flight.vert?raw'

const historyLength = 128

function billboards(count: number) {
  const quad = new PlaneGeometry()
  const geo = new InstancedBufferGeometry()
  geo.setIndex(quad.index)
  geo.setAttribute('position', quad.attributes.position)
  geo.setAttribute('uv', quad.attributes.uv)
  const seeds = new Float32Array(count * 4)
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random()
  geo.setAttribute('seed', new InstancedBufferAttribute(seeds, 4))
  geo.instanceCount = count
  return geo
}

function motes(light: Light, history: DataTexture, trails: { value: number }) {
  const material = new ShaderMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    uniforms: { ...light, uHistory: { value: history }, uTrails: trails },
    vertexShader: moteShader,
    fragmentShader: `
      varying vec4 vTint;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float glow = 0.26 * pow(max(0.0, 1.0-d), 3.6) + exp(-d*d*54.0);
        gl_FragColor = vec4(vTint.rgb, vTint.a * glow);
      }`,
  })
  const mesh = new Mesh(billboards(9200), material)
  mesh.frustumCulled = false
  return mesh
}

function precipitation(light: Light) {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: light,
    vertexShader: weatherShader,
    fragmentShader: `
      varying vec4 vTint;
      varying vec2 vUv;
      varying float vPetal;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        p.x *= 1.0 + p.y * vPetal * 0.2;
        float dist = dot(p, p) + vPetal * 0.32 * exp(-p.x*p.x*45.0) * max(0.0,p.y);
        float alpha = 1.0 - smoothstep(0.48,1.0,dist);
        vec3 tint = vTint.rgb - vPetal * vec3(0.03,0.21,0.12) * (p.y+0.7);
        gl_FragColor = vec4(tint, alpha * vTint.a);
      }`,
  })
  const mesh = new Mesh(billboards(5400), material)
  mesh.frustumCulled = false
  return mesh
}

// A line of light carries the recent dynamics of the horn out over the water.
export class Air {
  readonly group = new Group()
  private readonly samples = new Uint8Array(historyLength * 4)
  private readonly history = new DataTexture(this.samples, historyLength, 1)
  private readonly weather: Mesh
  private readonly flock: Mesh
  private readonly light: Light
  private readonly trails = { value: 1 }
  private elapsed = 0
  enabled = true

  constructor(light: Light) {
    this.light = light
    this.history.magFilter = this.history.minFilter = LinearFilter
    this.history.needsUpdate = true
    this.weather = precipitation(light)
    this.flock = wildfowl(light)
    this.group.add(this.weather, this.flock, motes(light, this.history, this.trails))
  }

  update(dt: number) {
    const season = this.light.uSeason.value
    this.weather.visible = season.x < 1
    this.flock.visible = season.x + season.w > 0
    this.trails.value += ((this.enabled ? 1 : 0) - this.trails.value) * Math.min(1, dt * 3)
    this.elapsed += dt
    if (this.elapsed < 1 / 30) return
    this.elapsed %= 1 / 30
    this.samples.copyWithin(4, 0, -4)
    this.samples[0] = Math.round(this.light.uEnergy.value * 255)
    this.samples[1] = Math.round(this.light.uColor.value * 255)
    this.history.needsUpdate = true
  }
}

function wildfowl(light: Light) {
  const shape = new InstancedBufferGeometry()
  shape.setAttribute('position', new Float32BufferAttribute([
    -0.05,0.0,-0.08, -0.045,0.025,0.15, 0.22,0.12,0.053, 0.49,0.17,0.007, 0.86,0.02,-0.17, 0.41,0.11,-0.1,
    0.05,0.0,-0.08, 0.045,0.025,0.15, -0.22,0.12,0.053, -0.49,0.17,0.007, -0.86,0.02,-0.17, -0.41,0.11,-0.1,
    0,0.05,0.28, 0,0.02,-0.27, 0,-0.054,-0.04,
  ], 3))
  shape.setIndex([0,1,2,0,2,5,2,3,5,3,4,5,6,7,8,6,8,11,8,9,11,9,10,11,1,7,12,0,6,13,1,7,14,0,6,14,0,1,14,6,7,14,1,12,14,7,12,14])
  shape.instanceCount = 7
  const material = new ShaderMaterial({
    uniforms: { ...light, uSeed: { value: Math.random() } },
    side: DoubleSide, transparent: true, depthWrite: false,
    vertexShader: flightShader,
    fragmentShader: `
      uniform vec3 uSky;
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(uSky * 0.36 + vec3(0.056, 0.018, 0.034), vAlpha);
      }`,
  })
  const mesh = new Mesh(shape, material)
  mesh.frustumCulled = false
  return mesh
}
