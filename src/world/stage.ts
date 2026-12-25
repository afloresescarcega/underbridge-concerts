import {
  Group, MathUtils, PerspectiveCamera, RepeatWrapping, Scene, TextureLoader, WebGLRenderer,
} from 'three'
import { Horizons } from './horizons'
import { makeLight } from './light'
import { makeSky } from './sky'
import { Water } from './water'
import { makeLanterns } from './lanterns'
import { makeBridge } from './masonry'
import { makeLanding } from './landing'
import { Air } from './air'
import { makeNoise } from './noise'

const loader = new TextureLoader()

export class Stage {
  readonly renderer: WebGLRenderer
  readonly camera = new PerspectiveCamera(54, 1, 0.045, 520)
  readonly rig = new Group()
  readonly world = new Scene()
  readonly light = makeLight()
  readonly air = new Air(this.light)
  readonly water: Water
  private readonly horizons = new Horizons(this.light)
  private yaw = 0
  private tilt = -0.026
  private last = 0
  private readonly noise = makeNoise()
  private width = 1
  private height = 1

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    })
    const xr = this.renderer.xr
    xr.enabled = true
    xr.setReferenceSpaceType('local')
    xr.setFramebufferScaleFactor(0.85)
    xr.cameraAutoUpdate = false
    this.rig.position.y = 1.75
    this.rig.add(this.camera)
    this.world.add(this.rig)
    this.water = new Water(this.light, this.noise)
    this.world.add(this.air.group, this.water.surface, makeSky(this.light, this.noise))
    this.restoreView()
    this.resize()
    globalThis.addEventListener('resize', () => this.resize())
    xr.addEventListener('sessionstart', () => this.resize())
    xr.addEventListener('sessionend', () => {
      this.restoreView()
      this.resize()
    })
  }

  async ready() {
    const [stone, oak] = await Promise.all([
      loader.loadAsync('./stone.webp'), loader.loadAsync('./oak.webp'), this.horizons.ready(),
    ])
    oak.wrapS = oak.wrapT = RepeatWrapping
    stone.wrapS = stone.wrapT = RepeatWrapping
    this.world.add(makeBridge(this.light, stone, this.noise), makeLanterns(this.light), makeLanding(this.light, oak))
    this.render(0, { energy: 0, color: 0 })
  }

  show(index: number, seconds = 1.6) {
    return this.horizons.show(index, seconds)
  }

  private resize() {
    if (this.renderer.xr.isPresenting) {
      this.water.resize(1, 1, true)
      return
    }
    this.width = Math.max(1, globalThis.innerWidth)
    this.height = Math.max(1, globalThis.innerHeight)
    const aspect = this.width / this.height
    this.camera.aspect = aspect
    this.camera.fov = MathUtils.clamp(56.5 * (1.72 / aspect) ** 0.45, 50, 82)
    this.camera.updateProjectionMatrix()
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(3_600_000 / (this.width * this.height)))
    this.renderer.setPixelRatio(scale)
    this.renderer.setSize(this.width, this.height, false)
    this.water.resize(this.width * scale, this.height * scale, false)
  }

  private restoreView() {
    this.camera.position.set(0, 0, 0)
    this.camera.rotation.set(this.tilt, this.yaw, 0, 'YXZ')
    this.camera.scale.setScalar(1)
    this.rig.updateMatrixWorld()
  }

  look(dx: number, dy: number) {
    if (this.renderer.xr.isPresenting) return
    const radians = MathUtils.degToRad(this.camera.fov) / this.height
    this.yaw += dx * radians
    this.tilt = MathUtils.clamp(this.tilt + dy * radians, -1.47, 1.47)
    this.restoreView()
  }

  reset() {
    this.yaw = 0
    this.tilt = -0.026
    this.restoreView()
  }

  render(ms: number, music: { energy: number, color: number }, beforeXR?: () => void) {
    const dt = MathUtils.clamp((ms - this.last) / 1000, 0, 0.08)
    this.last = ms
    const light = this.light
    light.uTime.value += dt
    light.uEnergy.value = MathUtils.damp(light.uEnergy.value, music.energy, 6.2, dt)
    light.uColor.value = MathUtils.damp(light.uColor.value, music.color, 5.4, dt)
    this.horizons.update(dt)

    const xr = this.renderer.xr
    this.air.update(dt)
    if (xr.isPresenting) {
      xr.updateCamera(this.camera)
      beforeXR?.()
    }
    this.water.reflect(this.renderer, this.world, this.camera)
    this.renderer.render(this.world, this.camera)
    return dt
  }
}
