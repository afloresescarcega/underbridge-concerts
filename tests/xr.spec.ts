import { expect, test, type Page } from '@playwright/test'

// A minimal stereo device that feeds real frames to Three's WebXRManager.
// Only the XR runtime is replaced. The shaders, audio graph and spatial UI run normally.
function simulateHeadset() {
  const eyes = new Set<string>()
  const world = globalThis as typeof globalThis & { eyes: Set<string>, pinch(angle: number): void }
  world.eyes = eyes
  WebGL2RenderingContext.prototype.makeXRCompatible = async () => {}
  class Layer {
    framebuffer = null
    framebufferWidth = 2048
    framebufferHeight = 1024
    getViewport({ eye }: XRView) {
      eyes.add(eye)
      return { x: eye === 'left' ? 0 : 1024, y: 0, width: 1024, height: 1024 }
    }
  }
  Object.assign(world, { XRWebGLBinding: undefined, XRWebGLLayer: Layer })
  let angle = 0
  const views = [-1, 1].map(sign => ({
    eye: sign < 0 ? 'left' : 'right',
    transform: { matrix: [1,0,0,0, 0,1,0,0, 0,0,1,0, sign * 0.032,0,0,1] },
    projectionMatrix: [1,0,0,0, 0,1,0,0, 0,0,-1.000214,-1, 0,0,-0.1,0],
  }))
  const frame = {
    getViewerPose: () => ({ views }),
    getPose: () => ({ transform: { matrix: [1,0,0,0, 0,0.973,-0.232,0, angle,0.232,0.973,0, 0,0,0,1] } }),
  }
  const renderState = {}
  const session = Object.assign(new EventTarget(), {
    enabledFeatures: ['local'], inputSources: [], visibilityState: 'visible', renderState,
    requestAnimationFrame(callback: (time: number, pose: typeof frame) => void) {
      return requestAnimationFrame(time => callback(time, frame))
    },
    cancelAnimationFrame: (id: number) => cancelAnimationFrame(id),
    updateRenderState: (data: object) => Object.assign(renderState, data),
    requestReferenceSpace: async () => ({}),
    end: async () => { session.dispatchEvent(new Event('end')) },
  })
  world.pinch = target => {
    const inputSource = { targetRaySpace: {}, targetRayMode: 'transient-pointer' }
    angle = target
    session.dispatchEvent(Object.assign(new Event('selectstart'), { inputSource, frame }))
    // By release the hand has moved far enough to miss the panel.
    angle = 7
    session.dispatchEvent(Object.assign(new Event('select'), { inputSource, frame }))
  }
  const xr = Object.assign(new EventTarget(), {
    isSessionSupported: async () => true,
    requestSession: async (mode: string) => {
      if (mode !== 'immersive-vr') throw new Error('Expected a VR session')
      return session
    },
  })
  Object.defineProperty(navigator, 'xr', { value: xr, configurable: true })
}

async function pinch(page: Page, angle: number) {
  await page.evaluate(value => {
    const hand = globalThis as typeof globalThis & { pinch(angle: number): void }
    hand.pinch(value)
  }, angle)
}

test('both eyes render, a pinch targets the original gaze point and exit stops sound', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(simulateHeadset)
  await page.goto('./')
  await page.locator('#enter.supported').click()
  await expect(page.locator('#concert')).toHaveClass(/immersive/)
  await expect.poll(() => page.evaluate(() => [...Reflect.get(globalThis, 'eyes')])).toEqual(['left', 'right'])
  const play = page.locator('#play')
  await expect(play).toHaveAttribute('aria-label', 'Pause concert')
  await pinch(page, 0.06)
  await expect(page.locator('#scene-name')).toHaveText('Midnight Rain')
  await pinch(page, 0.31)
  await expect(page.locator('#scene-name')).toHaveText('Afterglow')
  await pinch(page, 0.17)
  await expect(play).toHaveAttribute('aria-label', 'Play concert')
  await pinch(page, -0.06)
  await expect(page.locator('#volume')).toHaveValue('66')
  await pinch(page, -0.16)
  await expect(page.locator('#volume')).toHaveValue('76')
  await pinch(page, 0.17)
  await expect(play).toHaveAttribute('aria-label', 'Pause concert')
  await pinch(page, 1) // Dismiss, then summon the panel again.
  await pinch(page, 1)
  await pinch(page, -0.32)
  await expect(page.locator('#concert')).not.toHaveClass(/immersive/)
  await expect(play).toHaveAccessibleName('Play concert')
  expect(errors).toEqual([])
})

test('declining immersive access keeps window controls and prior playback state', async ({ page }) => {
  await page.addInitScript(() => {
    const xr = Object.assign(new EventTarget(), {
      isSessionSupported: async () => true,
      requestSession: async () => { throw new DOMException('Access denied', 'NotAllowedError') },
    })
    Object.defineProperty(navigator, 'xr', { value: xr })
  })
  await page.goto('./')
  await page.locator('#enter.supported').click()
  await expect(page.locator('#status')).toContainText('Could not enter VR')
  await expect(page.locator('#play')).toHaveAccessibleName('Play concert')
  await page.locator('#play').click()
  await expect(page.locator('#play')).toHaveAccessibleName('Pause concert')
  await page.locator('#enter').click()
  await expect(page.locator('#status')).toContainText('Could not enter VR')
  await expect(page.locator('#play')).toHaveAccessibleName('Pause concert')
})
