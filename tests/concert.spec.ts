import { expect, test, type Page } from '@playwright/test'

async function openConcert(page: Page) {
  const problems: string[] = []
  page.on('pageerror', e => problems.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error' && /WebGL|Shader|TypeError/.test(m.text())) problems.push(m.text())
  })
  await page.goto('./')
  await expect(page.locator('#concert')).toHaveClass(/ready/)
  return problems
}

test('audio starts on demand, buffers, goes quiet, pauses and resumes', async ({ page }) => {
  const requests: string[] = []
  page.on('response', response => {
    if (response.ok() && response.url().includes('/audio/')) requests.push(response.url().split('/').pop()!)
  })
  const problems = await openConcert(page)
  expect(requests).toHaveLength(0)
  await page.getByRole('button', { name: 'Play concert' }).click()
  await expect(page.locator('#play')).toHaveAccessibleName('Pause concert')
  await expect.poll(() => requests).toEqual(expect.arrayContaining(['air.mp3', 'vault.wav']))
  await expect.poll(() => requests.filter(name => /-\d+\.mp3$/.test(name)).length).toBeGreaterThanOrEqual(3)
  await expect(page.locator('#concert')).toHaveClass(/quiet/)
  await page.mouse.move(200, 70)
  await expect(page.locator('#concert')).not.toHaveClass(/quiet/)
  await page.locator('#play').click()
  await expect(page.locator('#play')).toHaveAccessibleName('Play concert')
  await page.mouse.click(434, 218)
  await page.keyboard.press('Space')
  await expect(page.locator('#play')).toHaveAccessibleName('Pause concert')
  await page.keyboard.press('Space')
  await expect(page.locator('#play')).toHaveAccessibleName('Play concert')
  expect(problems).toEqual([])
})

test('scene selection, panning, shortcuts and persistent preferences', async ({ page }) => {
  const problems = await openConcert(page)
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#scene-name')).toHaveText('First Bloom')
  await page.locator('#next').click()
  await expect(page.locator('#scene-name')).toHaveText('Afterglow')
  await page.locator('#gallery').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.locator('.choice')).toHaveCount(4)
  await page.getByRole('button', { name: /Northern Lights/ }).click()
  await expect(page.locator('#location')).toHaveText('Lofoten')
  await expect(page.locator('#scenes')).not.toBeVisible()
  await page.mouse.move(420, 330)
  await page.mouse.down()
  await page.mouse.move(118, 450, { steps: 12 })
  await page.mouse.up()
  await expect(page.locator('#center')).toBeVisible()
  await page.keyboard.press('r')
  await expect(page.locator('#center')).toBeHidden()
  await page.keyboard.press('m')
  await expect(page.locator('#volume')).toHaveValue('0')
  await page.locator('#mute').click()
  await expect(page.locator('#volume')).toHaveValue('76')
  await page.locator('#settings').click()
  await page.locator('#echo').fill('42')
  await page.locator('#level').fill('57')
  await page.locator('#auto').click()
  await page.keyboard.press('Escape')
  await expect(page.locator('#mix')).not.toBeVisible()
  await page.reload()
  await expect(page.locator('#volume')).toHaveValue('57')
  await page.locator('#settings').click()
  await expect(page.locator('#auto')).not.toBeChecked()
  await expect(page.locator('#echo')).toHaveValue('42')
  await page.locator('#restore').click()
  await expect(page.locator('#auto')).toBeChecked()
  await expect(page.locator('#echo')).toHaveValue('68')
  expect(problems).toEqual([])
})

test('compact screens retain controls and VR instructions without an XR device', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => Object.defineProperty(navigator, 'xr', { value: undefined }))
  const problems = await openConcert(page)
  for (const [width, height] of [[360, 740], [568, 320], [768, 1024], [1024, 720]]) {
    await page.setViewportSize({ width, height })
    await page.locator('#next').click()
    for (const id of ['enter', 'play', 'prev', 'next', 'settings', 'scene-name', 'gallery']) {
      await expect(page.locator('#' + id)).toBeInViewport({ ratio: 0.99 })
    }
    const positions = await page.locator('footer').evaluate(footer => {
      const area = (q: string) => footer.querySelector(q)!.getBoundingClientRect()
      const name = area('#scene-name')
      const prev = area('#prev')
      return name.bottom <= prev.top || name.right <= prev.left
    })
    expect(positions, 'Scene title clear of play controls at ' + width).toBe(true)
  }
  await page.locator('#enter').click()
  await expect(page.locator('#headset')).toBeVisible()
  await page.locator('#headset .close').click()
  await page.locator('#settings').click()
  await expect(page.locator('#trails')).not.toBeChecked()
  expect(problems).toEqual([])
})

test('failed downloads have an audible recovery path after reconnecting', async ({ page }) => {
  const problems = await openConcert(page)
  await page.route('**/audio/**', route => route.abort())
  await page.locator('#play').click()
  await expect(page.locator('#status')).toContainText('Audio could not load')
  await expect(page.locator('#play')).toHaveAccessibleName('Play concert')
  await page.unroute('**/audio/**')
  const vault = page.waitForResponse('**/audio/vault.wav')
  const air = page.waitForResponse('**/audio/air.mp3')
  await page.locator('#play').click()
  for (const result of await Promise.all([vault, air])) expect(result.ok()).toBe(true)
  await expect(page.locator('#play')).toHaveAccessibleName('Pause concert')
  await expect(page.locator('#status')).toBeEmpty()
  expect(problems).toEqual([])
})
