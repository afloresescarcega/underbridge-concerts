import './style.css'
import { Vector3 } from 'three'
import { Concert } from './music/player'
import { byId, notify, openPanel } from './ui/dom'
import { View } from './ui/view'
import { Immersion } from './ui/xr'
import { Stage } from './world/stage'

const concert = new Concert()
const view = new View(concert)
const enter = byId<HTMLButtonElement>('enter')
const canvas = byId<HTMLCanvasElement>('world')
let stage: Stage | undefined
let immersion: Immersion | undefined

// Listening works as soon as the controls mount, even on a slow connection.
try {
  stage = new Stage(canvas)
  await stage.ready()
  view.attach(stage)
  immersion = new Immersion(stage, view, concert)
  immersion.connect()
  byId('concert').classList.add('ready')
} catch (error) {
  console.error('Unable to load the 3D world', error)
  stage?.renderer.dispose()
  stage = undefined
  enter.onclick = () => openPanel('headset', 'enter')
  notify('3D scenery is unavailable. You can still listen and choose a landscape.', 8000)
}
enter.disabled = false

const facing = new Vector3()
let orientationAt = 0
let lastTime = 0
function orient(ms: number, stage: Stage) {
  if (!concert.running || ms - orientationAt < 32) return
  orientationAt = ms
  facing.set(0, 0, -1).applyQuaternion(stage.camera.quaternion)
  concert.orient(-facing.x, -facing.z)
}

function updatePanel() {
  immersion?.frame()
}

function animate(ms: number) {
  const sound = concert.sample()
  if (stage) {
    stage.air.enabled = view.settings.values.trails
    stage.render(ms, sound, updatePanel)
    orient(ms, stage)
  } else {
    requestAnimationFrame(animate)
  }
  const dt = Math.max(0, Math.min(0.25, (ms - lastTime) / 1000))
  lastTime = ms
  if (concert.state === 'playing' && view.settings.values.auto) view.scenes.advance(dt, sound.energy)
}
if (stage) stage.renderer.setAnimationLoop(animate)
else requestAnimationFrame(animate)
if (import.meta.env.DEV) Object.assign(globalThis, { stage, player: concert, view, immersion })
