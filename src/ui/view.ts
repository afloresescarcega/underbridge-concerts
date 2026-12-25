import type { Concert, Playback } from '../music/player'
import type { Stage } from '../world/stage'
import { byId, labelButton, notify, setupDialogs } from './dom'
import { paintIcons } from './icons'
import { SceneControls } from './scene-controls'
import { Settings } from './settings'

function playbackLabel(state: Playback) {
  if (state === 'loading') labelButton('play', 'loading', 'Cancel loading', 'Space')
  else if (state === 'playing') labelButton('play', 'pause', 'Pause concert', 'Space')
  else labelButton('play', 'play', 'Play concert', 'Space')
  if (state === 'error') notify('Audio could not load. Check your connection, then press play to retry.')
  if (state === 'playing') notify('')
}

function fullscreen() {
  const button = byId('fullscreen')
  button.hidden = !document.fullscreenEnabled
  button.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      notify('Full screen is unavailable in this window.')
    }
  }
  document.addEventListener('fullscreenchange', () => {
    const full = !!document.fullscreenElement
    labelButton('fullscreen', full ? 'shrink' : 'expand', full ? 'Exit full screen' : 'Full screen', 'F')
  })
}

function pan(stage: Stage) {
  const canvas = stage.renderer.domElement
  const center = byId('center')
  let start: { x: number, y: number } | undefined
  let dragging = false
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    canvas.setPointerCapture(event.pointerId)
    start = { x: event.clientX, y: event.clientY }
  })
  canvas.addEventListener('pointermove', event => {
    if (!event.isPrimary || !start) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!dragging && Math.hypot(dx, dy) < 5) return
    dragging = true
    stage.look(dx, dy)
    center.hidden = false
    start = { x: event.clientX, y: event.clientY }
  })
  canvas.addEventListener('lostpointercapture', () => {
    start = undefined
    dragging = false
  })
  center.onclick = () => {
    stage.reset()
    center.hidden = true
  }
}

export class View {
  readonly settings: Settings
  readonly scenes: SceneControls
  private readonly concert: Concert
  private hideTimer?: ReturnType<typeof setTimeout>

  constructor(concert: Concert) {
    this.concert = concert
    paintIcons()
    this.settings = new Settings(concert)
    this.scenes = new SceneControls()
    setupDialogs()
    fullscreen()
    byId('play').onclick = () => concert.toggle()
    concert.onChange = state => {
      playbackLabel(state)
      this.wake()
    }
    for (const event of ['pointerdown', 'pointermove', 'focusin', 'keyup']) {
      document.addEventListener(event, () => this.wake(), { passive: true })
    }
    for (const panel of document.querySelectorAll('dialog')) {
      panel.addEventListener('close', () => this.wake())
    }
    document.addEventListener('keydown', event => this.keyboard(event))
  }

  attach(stage: Stage) {
    pan(stage)
    this.scenes.attach(stage)
  }

  wake() {
    clearTimeout(this.hideTimer)
    byId('concert').classList.remove('quiet')
    if (this.concert.state !== 'playing') return
    this.hideTimer = setTimeout(() => {
      if (document.querySelector('dialog[open], :focus-visible, input:active')) return
      byId('concert').classList.add('quiet')
    }, 4750)
  }

  private keyboard(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return
    if (event.target instanceof HTMLInputElement) return
    const actions: Record<string, () => void> = {
      Space: () => this.concert.toggle(),
      ArrowRight: () => this.scenes.step(1),
      ArrowLeft: () => this.scenes.step(-1),
      KeyF: () => { if (document.fullscreenEnabled) byId('fullscreen').click() },
      KeyM: () => this.settings.mute(),
      KeyR: () => byId('center').click(),
    }
    if (event.code === 'Space' && event.target instanceof HTMLButtonElement && event.target.matches(':focus-visible')) return
    const action = actions[event.code]
    if (action) {
      event.preventDefault()
      if (!event.repeat) action()
    }
  }
}
