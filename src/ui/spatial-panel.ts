import {
  CanvasTexture, Euler, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry,
  Raycaster, SRGBColorSpace, Vector3,
} from 'three'
import type { Concert } from '../music/player'
import { scenes } from '../scenes'
import type { Stage } from '../world/stage'
import type { View } from './view'

const width = 1344
const height = 402
const inset = 36
const cell = (width - inset * 2) / 6
const layer = 3

export function panelTarget(u: number, v: number) {
  const x = u * width - inset
  const y = (1 - v) * height
  if (x < 0 || x >= width - inset * 2 || y < 117 || y > 396) return -1
  return Math.floor(x / cell)
}

function capsule(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, Math.min(64, h / 2))
  ctx.fillStyle = color
  ctx.fill()
}

const glyphs = {
  previous: 'M13 -24 L-12 0 13 24',
  pause: 'M-12 -24 V24 M12 -24 V24',
  play: 'M-15 -24 L23 0 -15 24 Z',
  next: 'M-13 -24 L12 0 -13 24',
  minus: 'M-23 0 H23',
  plus: 'M-23 0 H23 M0 -23 V23',
  exit: 'M-18 -18 L18 18 M18 -18 L-18 18',
}

function drawButton(ctx: CanvasRenderingContext2D, label: string, symbol: keyof typeof glyphs, i: number) {
  const x = inset + (i + 0.5) * cell
  const primary = i === 1
  capsule(ctx, x - 81, 149, 162, 133, primary ? '#fff5e7' : '#ffffff1d')
  ctx.textAlign = 'center'
  ctx.save()
  ctx.translate(x, 215)
  ctx.lineWidth = primary ? 11 : 8
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = ctx.fillStyle = primary ? '#211721' : '#fff5e7'
  const glyph = new Path2D(glyphs[symbol])
  ctx.stroke(glyph)
  if (symbol === 'play') ctx.fill(glyph)
  ctx.restore()
  ctx.font = '500 36px "DM Sans Variable", sans-serif'
  ctx.fillStyle = '#fff5ea'
  ctx.fillText(label, x, 327)
}

export class SpatialPanel {
  private readonly stage: Stage
  private readonly view: View
  private readonly concert: Concert
  private readonly context: CanvasRenderingContext2D
  private readonly texture: CanvasTexture
  private readonly mesh: Mesh
  private readonly pointer = new Raycaster()
  private readonly transform = new Matrix4()
  private readonly starts = new WeakMap<XRInputSource, number>()
  private readonly forward = new Vector3()
  private readonly rotation = new Euler(0, 0, 0, 'YXZ')
  private hideAt = 0
  private previous = ''
  private firstFrame = false

  constructor(stage: Stage, view: View, concert: Concert) {
    this.stage = stage
    this.view = view
    this.concert = concert
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    this.context = canvas.getContext('2d')!
    this.texture = new CanvasTexture(canvas)
    this.texture.colorSpace = SRGBColorSpace
    this.texture.minFilter = LinearFilter
    this.texture.generateMipmaps = false
    this.mesh = new Mesh(new PlaneGeometry(1.32, 1.32 * height / width), new MeshBasicMaterial({
      transparent: true, depthTest: false, depthWrite: false, map: this.texture, toneMapped: false,
    }))
    this.mesh.renderOrder = 100
    this.mesh.visible = false
    this.mesh.layers.set(layer)
    this.pointer.layers.set(layer)
    stage.camera.layers.enable(layer)
    stage.rig.add(this.mesh)
  }

  private paint() {
    const scene = scenes[this.view.scenes.index]
    const volume = Math.round(this.view.settings.values.volume * 100)
    const state = this.concert.state
    const key = [scene.id, volume, state].join('-')
    if (key === this.previous) return
    this.previous = key
    const ctx = this.context
    ctx.clearRect(0, 0, width, height)
    capsule(ctx, 0, 0, width, height, '#16121bf0')
    ctx.strokeStyle = '#ffffff52'
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.font = '54px "Instrument Serif", Georgia, serif'
    ctx.fillStyle = '#fff6ec'
    ctx.fillText(scene.name, 61, 78)
    ctx.textAlign = 'right'
    ctx.font = '36px "DM Sans Variable", sans-serif'
    ctx.fillStyle = '#ffdbad'
    let status = `Volume ${volume}%`
    if (state === 'error') status = 'Audio unavailable · Press play to retry'
    if (state === 'loading') status = 'Loading audio…'
    ctx.fillText(status, width - 61, 78)
    drawButton(ctx, 'Previous', 'previous', 0)
    drawButton(ctx, this.concert.running ? 'Pause' : 'Play', this.concert.running ? 'pause' : 'play', 1)
    drawButton(ctx, 'Next', 'next', 2)
    drawButton(ctx, 'Softer', 'minus', 3)
    drawButton(ctx, 'Louder', 'plus', 4)
    drawButton(ctx, 'Exit VR', 'exit', 5)
    this.texture.needsUpdate = true
  }

  private show(seconds: number) {
    const camera = this.stage.camera
    this.rotation.setFromQuaternion(camera.quaternion)
    this.rotation.x = Math.max(-0.55, Math.min(0.22, this.rotation.x - 0.235))
    this.rotation.z = 0
    this.mesh.quaternion.setFromEuler(this.rotation)
    this.forward.set(0, 0, -1).applyQuaternion(this.mesh.quaternion)
    this.mesh.position.copy(camera.position).addScaledVector(this.forward, 1.68)
    this.mesh.updateMatrixWorld()
    this.mesh.visible = true
    this.hideAt = performance.now() + seconds * 1000
  }

  private target(event: XRInputSourceEvent) {
    if (!this.mesh.visible) return -2
    const space = this.stage.renderer.xr.getReferenceSpace()
    if (!space) return -1
    const pose = event.frame.getPose(event.inputSource.targetRaySpace, space)
    if (!pose) return -1
    this.transform.fromArray(pose.transform.matrix).premultiply(this.stage.rig.matrixWorld)
    this.pointer.ray.origin.setFromMatrixPosition(this.transform)
    this.pointer.ray.direction.set(0, 0, -1).transformDirection(this.transform)
    const contact = this.pointer.intersectObject(this.mesh, false)[0]?.uv
    return contact ? panelTarget(contact.x, contact.y) : -1
  }

  private activate(index: number, session: XRSession) {
    if (index === -2) {
      this.show(8)
      return
    }
    this.hideAt = performance.now() + 6500
    switch (index) {
      case 0: this.view.scenes.step(-1); break
      case 1: this.concert.toggle(); break
      case 2: this.view.scenes.step(1); break
      case 3:
      case 4: {
        const change = index === 3 ? -0.1 : 0.1
        const level = this.view.settings.values.volume + change
        this.view.settings.set({ volume: Math.min(1, Math.max(0, level)) })
        break
      }
      case 5: void session.end(); break
      default: this.mesh.visible = false
    }
  }

  connect(session: XRSession) {
    this.firstFrame = true
    // The transient ray originates at the gaze target at pinch start. By select it
    // may already have moved with the hand, so use the earlier intersection.
    session.addEventListener('selectstart', event => {
      this.starts.set(event.inputSource, this.target(event))
    })
    session.addEventListener('select', event => {
      const hit = this.starts.get(event.inputSource) ?? this.target(event)
      this.starts.delete(event.inputSource)
      this.activate(hit, session)
    })
    session.addEventListener('end', () => {
      this.mesh.visible = false
      this.firstFrame = false
    }, { once: true })
  }

  update() {
    if (this.firstFrame) {
      this.show(5.5)
      this.firstFrame = false
    }
    if (!this.mesh.visible && this.concert.state === 'error') this.show(8)
    if (!this.mesh.visible) return
    if (this.concert.state === 'playing' && performance.now() > this.hideAt) this.mesh.visible = false
    else this.paint()
  }
}
