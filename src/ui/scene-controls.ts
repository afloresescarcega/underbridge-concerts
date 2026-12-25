import { scenes, sceneImage, wrapIndex } from '../scenes'
import type { Stage } from '../world/stage'
import { byId, notify, openPanel } from './dom'
import { icon } from './icons'

export class SceneControls {
  index = 0
  private readonly buttons: HTMLButtonElement[] = []
  private stage?: Stage
  private elapsed = 0
  private interval = 100 + Math.random() * 45
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')

  constructor() {
    byId('prev').onclick = () => this.step(-1)
    byId('next').onclick = () => this.step(1)
    byId('gallery').onclick = () => openPanel('scenes', 'gallery')
    scenes.forEach((scene, i) => {
      const button = document.createElement('button')
      button.className = 'choice'
      button.ariaPressed = String(i === 0)
      button.style.backgroundImage = `linear-gradient(transparent 24%, #100c19ce), url("${sceneImage(i)}")`
      button.innerHTML = `${icon('check')}<span>${scene.name}</span><small>${scene.location}</small>`
      button.onclick = () => {
        this.select(i)
        byId<HTMLDialogElement>('scenes').close()
      }
      byId('choices').append(button)
      this.buttons.push(button)
    })
  }

  attach(stage: Stage) {
    this.stage = stage
    if (this.index) this.show(this.index, 0, 0.34)
  }

  step(direction: number) {
    this.select(wrapIndex(this.index + direction))
  }

  private render() {
    const scene = scenes[this.index]
    byId('scene-count').textContent = 'Scene ' + String(this.index + 1).padStart(2, '0')
    byId('location').textContent = scene.location
    byId('scene-name').textContent = scene.name
    this.buttons.forEach((button, i) => { button.ariaPressed = String(i === this.index) })
    const details = byId('scene-name').parentElement!
    details.classList.remove('changed')
    requestAnimationFrame(() => details.classList.add('changed'))
    if (!this.stage) byId('poster').style.backgroundImage = `url("${sceneImage(this.index)}")`
  }

  private select(index: number, automatic = false) {
    this.elapsed = 0
    this.interval = 100 + Math.random() * 45
    if (index === this.index) return
    const previous = this.index
    this.index = index
    this.render()
    const duration = automatic ? 14 : 1.6
    this.show(index, previous, this.reduced.matches ? 0.34 : duration)
  }

  private show(index: number, previous: number, duration: number) {
    this.stage?.show(index, duration).catch(() => {
      if (this.index !== index) return
      this.index = previous
      this.render()
      notify('The next landscape could not load. Check your connection and try again.')
    })
  }

  advance(dt: number, energy: number) {
    this.elapsed += dt
    if (this.elapsed >= this.interval && (energy < 0.16 || this.elapsed > this.interval + 8)) {
      this.select(wrapIndex(this.index + 1), true)
    }
  }
}
