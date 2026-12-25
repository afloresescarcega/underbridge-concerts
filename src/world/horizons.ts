import { Texture, TextureLoader } from 'three'
import { sceneImage, scenes } from '../scenes'
import { illuminate, type Light } from './light'

type Skyline = { index: number, front: Texture, back: Texture }
type Transition = { sky: Skyline, seconds: number }

const loader = new TextureLoader()

export class Horizons {
  private readonly skies = new Map<number, Promise<Skyline>>()
  private readonly light: Light
  private from!: Skyline
  private to!: Skyline
  private pending?: Transition
  private requested = 0
  private blend = 1
  private duration = 1

  constructor(light: Light) {
    this.light = light
  }

  private skyline(index: number) {
    const found = this.skies.get(index)
    if (found) return found
    const request = Promise.all([
      loader.loadAsync(sceneImage(index)),
      loader.loadAsync(sceneImage(index, true)),
    ]).then(([front, back]) => ({ index, front, back })).catch(error => {
      this.skies.delete(index)
      throw error
    })
    this.skies.set(index, request)
    return request
  }

  async ready() {
    const opening = await this.skyline(0)
    this.bind(opening, opening)
    for (let i = 1; i < scenes.length; i++) {
      // A failed speculative fetch is retried when the scene is selected.
      void this.skyline(i).catch(() => {})
    }
  }

  private bind(from: Skyline, to: Skyline) {
    this.from = from
    this.to = to
    this.light.uFrom.value = from.front
    this.light.uBackFrom.value = from.back
    this.light.uTo.value = to.front
    this.light.uBackTo.value = to.back
  }

  private start({ sky, seconds }: Transition) {
    this.bind(this.to, sky)
    this.blend = 0
    this.duration = seconds
  }

  async show(index: number, seconds: number) {
    const change = ++this.requested
    this.pending = undefined
    const sky = await this.skyline(index)
    if (change !== this.requested || this.to === sky) return
    if (this.blend === 1) {
      this.start({ sky, seconds })
      return
    }

    // Reverse an in-progress dissolve without jumping. When skipping again,
    // ease to the nearer endpoint before bringing in the next pair of textures.
    if (this.from === sky || this.blend < 0.5) {
      this.bind(this.to, this.from)
      this.blend = 1 - this.blend
    }
    if (this.to === sky) this.duration = seconds
    else {
      this.duration = Math.min(0.46, this.duration)
      this.pending = { sky, seconds }
    }
  }

  update(dt: number) {
    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt / this.duration)
      illuminate(this.light, this.from.index, this.to.index, this.blend)
      if (this.blend < 1) return
    }
    if (this.from !== this.to) {
      this.bind(this.to, this.to)
      illuminate(this.light, this.to.index, this.to.index, 0)
    }
    if (this.pending) {
      this.start(this.pending)
      this.pending = undefined
    }
  }
}
