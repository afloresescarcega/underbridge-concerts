import { Color, MathUtils, Texture, Vector3, Vector4 } from 'three'
import { scenes } from '../scenes'

const palettes = scenes.map(scene => ({
  horizon: new Vector3(scene.shore, scene.span, scene.east),
  sky: new Color(scene.sky).convertLinearToSRGB(),
  water: new Color(scene.water).convertLinearToSRGB(),
  stone: new Color(scene.stone).convertLinearToSRGB(),
  light: new Color(scene.light).convertLinearToSRGB(),
}))

export function makeLight() {
  return {
    uTime: { value: 0 },
    uEnergy: { value: 0 },
    uColor: { value: 0 },
    uMix: { value: 0 },
    uSeason: { value: new Vector4(1, 0, 0, 0) },
    uSky: { value: palettes[0].sky.clone() },
    uStone: { value: palettes[0].stone.clone() },
    uWater: { value: palettes[0].water.clone() },
    uLight: { value: palettes[0].light.clone() },
    uStart: { value: palettes[0].horizon },
    uEnd: { value: palettes[0].horizon },
    uFrom: { value: null as Texture | null },
    uTo: { value: null as Texture | null },
    uBackFrom: { value: null as Texture | null },
    uBackTo: { value: null as Texture | null },
  }
}

export type Light = ReturnType<typeof makeLight>

export function illuminate(light: Light, from: number, to: number, t: number) {
  const a = palettes[from]
  const b = palettes[to]
  const fraction = MathUtils.smootherstep(t, 0, 1)
  light.uMix.value = fraction
  light.uSeason.value.set(0, 0, 0, 0).setComponent(from, 1 - fraction)
  light.uSeason.value.setComponent(to, from === to ? 1 : fraction)
  light.uSky.value.lerpColors(a.sky, b.sky, fraction)
  light.uWater.value.lerpColors(a.water, b.water, fraction)
  light.uStone.value.lerpColors(a.stone, b.stone, fraction)
  light.uLight.value.lerpColors(a.light, b.light, fraction)
  light.uStart.value = a.horizon
  light.uEnd.value = b.horizon
}
