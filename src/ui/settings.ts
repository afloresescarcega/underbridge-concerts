import { initialMix, type Mix } from '../music/mix'
import type { Concert } from '../music/player'
import { byId, labelButton, openPanel } from './dom'

const savedKey = 'underbridge-listening-v1'
const ranges = { volume: 'volume', level: 'volume', echo: 'echo', air: 'air' } as const

export type Preferences = Mix & { auto: boolean, trails: boolean }
const defaults = (): Preferences => ({
  ...initialMix, auto: true, trails: !matchMedia('(prefers-reduced-motion: reduce)').matches,
})

function preferences() {
  const result = defaults()
  try {
    const saved = JSON.parse(localStorage.getItem(savedKey) ?? '{}')
    for (const key of Object.keys(initialMix) as Array<keyof Mix>) {
      const v = saved[key]
      if (Number.isFinite(v) && v <= 1 && v >= 0) result[key] = v
    }
    if (typeof saved.auto === 'boolean') result.auto = saved.auto
    if (typeof saved.trails === 'boolean') result.trails = saved.trails
  } catch {
    return result
  }
  return result
}

export class Settings {
  readonly values = preferences()
  private readonly concert: Concert
  private previousVolume = initialMix.volume

  constructor(concert: Concert) {
    this.concert = concert
    for (const [id, property] of Object.entries(ranges)) {
      const field = byId<HTMLInputElement>(id)
      field.oninput = () => this.set({ [property]: field.valueAsNumber / 100 })
    }
    for (const id of ['auto', 'trails']) {
      const checkbox = byId<HTMLInputElement>(id)
      checkbox.onchange = () => this.set({ [id]: checkbox.checked })
    }
    byId('settings').onclick = () => openPanel('mix', 'settings')
    byId('mute').onclick = () => this.mute()
    byId('restore').onclick = () => this.set(defaults())
    this.render()
  }

  mute() {
    this.set({ volume: this.values.volume ? 0 : this.previousVolume })
  }

  set(changes: Partial<Preferences>) {
    Object.assign(this.values, changes)
    this.render()
    try {
      localStorage.setItem(savedKey, JSON.stringify(this.values))
    } catch {
      // Safari can deny local storage in an embedded or restricted context.
    }
  }

  private render() {
    const { volume, echo, air, auto, trails } = this.values
    if (volume > 0) this.previousVolume = volume
    this.concert.configure({ volume, echo, air })
    byId<HTMLInputElement>('auto').checked = auto
    byId<HTMLInputElement>('trails').checked = trails
    for (const [id, property] of Object.entries(ranges)) {
      const field = byId<HTMLInputElement>(id)
      const value = Math.round(this.values[property] * 100)
      field.valueAsNumber = value
      field.style.setProperty('--fill', value + '%')
      const out = document.querySelector<HTMLOutputElement>(`output[for="${id}"]`)
      if (out) out.value = value + '%'
    }
    labelButton('mute', volume ? 'volume' : 'muted', volume ? 'Mute' : 'Unmute', 'M')
  }
}
