import type { Concert } from '../music/player'
import type { Stage } from '../world/stage'
import { byId, notify, openPanel } from './dom'
import { SpatialPanel } from './spatial-panel'
import type { View } from './view'

export class Immersion {
  private readonly button = byId<HTMLButtonElement>('enter')
  private readonly stage: Stage
  private readonly view: View
  private readonly concert: Concert
  private readonly panel: SpatialPanel
  private session?: XRSession
  private supported?: boolean

  constructor(stage: Stage, view: View, concert: Concert) {
    this.stage = stage
    this.view = view
    this.concert = concert
    this.panel = new SpatialPanel(stage, view, concert)
  }

  connect() {
    this.button.onclick = () => void this.enter()
    const xr = navigator.xr
    if (xr) {
      const probe = async () => {
        try {
          const available = await xr.isSessionSupported('immersive-vr')
          this.supported = available
          this.button.classList.toggle('supported', available)
          this.button.title = available ? 'Enter VR and pinch to show controls' : 'How to listen in VR'
        } catch {
          this.button.classList.remove('supported')
        }
      }
      void probe()
      xr.addEventListener('devicechange', probe)
    }
  }

  private async enter() {
    const xr = navigator.xr
    if (!xr || this.supported === false) {
      openPanel('headset', 'enter')
      return
    }
    this.button.disabled = true
    const startedHere = !this.concert.running
    try {
      // Both calls require the original user activation in Safari.
      void this.concert.play()
      const session = await xr.requestSession('immersive-vr', { requiredFeatures: ['local'] })
      this.session = session
      this.panel.connect(session)
      session.addEventListener('end', () => this.end(), { once: true })
      session.addEventListener('visibilitychange', () => {
        if (session.visibilityState === 'hidden') this.concert.pause()
      })
      await this.stage.renderer.xr.setSession(session)
      if (this.session === session) byId('concert').classList.add('immersive')
    } catch (error) {
      if (this.session) await this.session.end().catch(() => this.end())
      if (startedHere) this.concert.pause()
      if (error instanceof DOMException && error.name === 'NotSupportedError') {
        openPanel('headset', 'enter')
      } else {
        notify('Could not enter VR. Allow immersive access in Safari and try again.')
      }
    } finally {
      this.button.disabled = false
    }
  }

  private end() {
    this.session = undefined
    this.concert.pause()
    byId('concert').classList.remove('immersive')
    this.view.wake()
  }

  frame() {
    if (this.session) this.panel.update()
  }
}
