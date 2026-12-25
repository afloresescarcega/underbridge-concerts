export type Mix = {
  volume: number
  echo: number
  air: number
}

export const initialMix: Mix = { volume: 0.76, echo: 0.68, air: 0.35 }

export function setLevel(param: AudioParam, target: number, time: number, smoothing = 0.035) {
  param.setTargetAtTime(target, time, smoothing)
}

// All paths take recorded audio as input. The direct and reflected sound keep separate
// stereo images so turning away from the player never rotates the whole space with them.
export class BridgeMix {
  readonly input: GainNode
  readonly air: GainNode
  readonly meter: AnalyserNode
  readonly output: GainNode
  private readonly echo: GainNode
  private readonly reverb: ConvolverNode
  private readonly player: StereoPannerNode
  private readonly spatial: GainNode
  private readonly master: GainNode
  private readonly context: BaseAudioContext
  private readonly spectrum = new Uint8Array(512)

  constructor(context: BaseAudioContext) {
    this.context = context
    this.input = context.createGain()
    this.master = context.createGain()
    this.output = context.createGain()
    this.output.gain.value = 0
    this.air = context.createGain()
    this.meter = context.createAnalyser()
    this.meter.fftSize = this.spectrum.length * 2
    this.meter.smoothingTimeConstant = 0.64
    this.meter.maxDecibels = -24
    this.meter.minDecibels = -84
    this.player = context.createStereoPanner()
    this.spatial = context.createGain()
    this.input.connect(this.meter).connect(this.spatial).connect(this.player).connect(this.master)
    this.air.connect(this.master)

    this.echo = context.createGain()
    this.reverb = context.createConvolver()
    this.reverb.normalize = false
    this.input.connect(this.reverb).connect(this.echo)
    this.bounce(0.053, -0.66, 0.21)
    this.bounce(0.089, 0.74, 0.17)
    this.bounce(0.148, -0.32, 0.11)
    this.echo.connect(this.master)
    const safety = context.createDynamicsCompressor()
    safety.threshold.value = -18
    safety.knee.value = 13
    safety.ratio.value = 3.6
    safety.attack.value = 0.006
    safety.release.value = 0.28
    const trim = context.createGain()
    trim.gain.value = 0.57
    this.master.connect(safety).connect(trim).connect(this.output).connect(context.destination)
    this.configure(initialMix)
  }

  private bounce(time: number, pan: number, level: number) {
    const delay = this.context.createDelay(0.25)
    delay.delayTime.value = time
    const side = this.context.createStereoPanner()
    side.pan.value = pan
    const reflection = this.context.createGain()
    reflection.gain.value = level
    this.input.connect(delay).connect(side).connect(reflection).connect(this.echo)
  }

  set impulse(buffer: AudioBuffer) {
    this.reverb.buffer = buffer
  }

  configure(mix: Mix) {
    const now = this.context.currentTime
    setLevel(this.master.gain, mix.volume, now)
    setLevel(this.air.gain, mix.air * 0.91, now)
    setLevel(this.echo.gain, mix.echo * 1.27, now, 0.12)
  }

  orient(side: number, facing: number) {
    const now = this.context.currentTime
    setLevel(this.player.pan, 0.68 * side, now, 0.065)
    setLevel(this.spatial.gain, 0.89 + 0.11 * facing, now, 0.1)
  }

  sample() {
    this.meter.getByteFrequencyData(this.spectrum)
    const binHz = this.context.sampleRate / this.meter.fftSize
    let energy = 0
    let color = 0
    for (let i = 3; i < 98; i++) {
      const amplitude = (this.spectrum[i] / 255) ** 4
      energy += amplitude
      color += amplitude * i * binHz
    }
    return { energy: Math.min(1, Math.sqrt(energy / 4.3)), color: Math.min(1, color / (energy + 0.06) / 1600) }
  }
}
