// Each file preserves a complete phrase or group of phrases, including the player's breaths.
const lengths = {
  viaduct: 7, waterline: 7, arch: 9, current: 7, flight: 6, nocturne: 3,
  undertow: 3, ripples: 6, solstice: 8, return: 8, drift: 8,
  lantern: 8, reed: 6, haze: 7, currentlight: 3, rose: 7, ember: 8,
}

// When leaving a take, favor a similar recorded tone so the instrument's
// shift from veiled and airy to bright and reedy can happen gradually.
const tones = [
  ['viaduct', 'waterline', 'lantern', 'reed', 'haze', 'ember', 'currentlight'],
  ['current', 'return', 'undertow', 'ripples', 'drift'],
  ['flight', 'nocturne', 'solstice', 'arch', 'rose'],
]

export const passages = Object.entries(lengths).flatMap(([take, length]) =>
  Array.from({ length }, (_, index) => `${take}-${index}`),
)

const openings = ['viaduct-0', 'viaduct-4', 'waterline-0', 'reed-0', 'viaduct-5', 'lantern-0', 'ember-0']
const takeOf = (id: string) => id.split('-')[0]

export class Program {
  private remaining: string[] = []
  private readonly recent: string[] = []
  private readonly random: () => number

  constructor(random = Math.random) {
    this.random = random
  }

  next() {
    if (this.remaining.length === 0) this.remaining = [...passages]
    const last = this.recent.at(-1)
    const candidates = last ? this.choices(last) : openings
    const id = candidates[Math.floor(this.random() * candidates.length)]
    this.remaining.splice(this.remaining.indexOf(id), 1)
    this.recent.push(id)
    if (this.recent.length > passages.length / 2) this.recent.shift()
    return id
  }

  private choices(last: string) {
    const available = this.remaining.filter(id => !this.recent.includes(id))
    const take = takeOf(last)
    const follow = `${take}-${Number(last.split('-')[1]) + 1}`
    if (available.includes(follow) && this.random() < 0.48) return [follow]
    const otherTakes = available.filter(id => takeOf(id) !== take)
    const related = tones.find(group => group.includes(take))
    if (related && this.random() < 0.55) {
      const matching = otherTakes.filter(id => related.includes(takeOf(id)))
      if (matching.length) return matching
    }
    return otherTakes.length ? otherTakes : available
  }
}
