import { BridgeMix, initialMix, setLevel, type Mix } from './mix'
import { Program } from './program'

export type Playback = 'idle' | 'loading' | 'playing' | 'paused' | 'error'

const root = './audio/'
const waitForAudio = 18000

async function decode(file: string, context: AudioContext) {
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), waitForAudio)
  try {
    const response = await fetch(root + file, { signal: abort.signal })
    if (!response.ok) throw new Error(`Audio ${file} returned ${response.status}`)
    return await context.decodeAudioData(await response.arrayBuffer())
  } finally {
    clearTimeout(timer)
  }
}

export class Concert {
  mix = { ...initialMix }
  state: Playback = 'idle'
  onChange: (state: Playback) => void = () => {}
  private readonly program = new Program()
  private context?: AudioContext
  private bus?: BridgeMix
  private queueEnd = 0
  private queued = 0
  private filling = false
  private hasAir = false
  private hasVault = false
  private failures = 0
  private suspendTimer?: ReturnType<typeof setTimeout>

  get running() {
    return this.state === 'playing' || this.state === 'loading'
  }

  private change(state: Playback) {
    this.state = state
    this.onChange(state)
  }

  private setup() {
    const context = new AudioContext({ latencyHint: 'interactive' })
    const bus = new BridgeMix(context)
    this.context = context
    this.bus = bus
    bus.configure(this.mix)
    context.addEventListener('statechange', () => {
      if (this.state === 'playing' && context.state !== 'running') this.pause()
    })
    return context
  }

  private loadSpace(context: AudioContext) {
    const bus = this.bus
    if (!bus) return
    if (!this.hasVault) {
      this.hasVault = true
      void decode('vault.wav', context).then(buffer => {
        bus.impulse = buffer
      }).catch(() => {
        this.hasVault = false
        console.warn('Long reflections unavailable')
      })
    }
    if (!this.hasAir) {
      this.hasAir = true
      void decode('air.mp3', context).then(buffer => {
        const source = context.createBufferSource()
        source.buffer = buffer
        source.loop = true
        source.connect(bus.air)
        source.start(0, Math.random() * buffer.duration)
      }).catch(() => {
        this.hasAir = false
        console.warn('Ambient recording unavailable')
      })
    }
  }

  toggle() {
    if (this.running) this.pause()
    else void this.play()
  }

  async play() {
    if (this.running) return
    clearTimeout(this.suspendTimer)
    this.change('loading')
    try {
      // This must happen in the same gesture as entering XR, before any awaits.
      const context = this.context ?? this.setup()
      const resume = context.resume()
      this.loadSpace(context)
      await resume
      if (!this.running) return
      if (this.queued) this.fadeIn()
      this.failures = 0
      await this.fill()
    } catch {
      this.halt('error')
    }
  }

  private fadeIn() {
    if (!this.bus || !this.context) return
    const now = this.context.currentTime
    this.bus.output.gain.cancelScheduledValues(now)
    setLevel(this.bus.output.gain, 1, now, 0.04)
    this.change('playing')
  }

  private async fill() {
    const context = this.context
    const bus = this.bus
    if (!context || !bus || this.filling) return
    this.filling = true
    try {
      // Keep just a few decoded clips ahead. AudioContext's clock, not render FPS or
      // a setInterval, owns the boundaries, including while the tab is in the background.
      while (this.running && this.queued < 3 && this.failures < 3) {
        try {
          const buffer = await decode(this.program.next() + '.mp3', context)
          this.schedule(context, bus, buffer)
          this.failures = 0
          if (this.state === 'loading') this.fadeIn()
        } catch {
          this.failures++
        }
      }
      if (this.running && !this.queued) this.halt('error')
    } finally {
      this.filling = false
    }
  }

  private schedule(context: AudioContext, bus: BridgeMix, buffer: AudioBuffer) {
    const start = Math.max(context.currentTime + 0.045, this.queueEnd)
    const source = context.createBufferSource()
    source.buffer = buffer
    const level = context.createGain()
    level.gain.value = 0.95 + Math.random() * 0.09
    source.connect(level).connect(bus.input)
    this.queued++
    source.onended = () => {
      source.disconnect()
      level.disconnect()
      this.queued--
      if (!this.queued && this.state === 'playing') this.change('loading')
      void this.fill()
    }
    source.start(start)
    this.queueEnd = start + buffer.duration + 0.12 + Math.random() * 0.58
  }

  private halt(state: Playback) {
    this.change(state)
    const context = this.context
    if (!context || !this.bus) return
    const now = context.currentTime
    this.bus.output.gain.cancelScheduledValues(now)
    setLevel(this.bus.output.gain, 0, now, 0.022)
    this.suspendTimer = setTimeout(() => void context.suspend().catch(() => {}), 155)
  }

  pause() {
    if (this.running) this.halt('paused')
  }

  configure(values: Partial<Mix>) {
    Object.assign(this.mix, values)
    this.bus?.configure(this.mix)
  }

  orient(side: number, facing: number) {
    this.bus?.orient(side, facing)
  }

  sample() {
    if (this.bus && this.state === 'playing') return this.bus.sample()
    return { energy: 0, color: 0 }
  }
}
