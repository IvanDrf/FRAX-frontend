import {test, expect, chromium} from '@playwright/test'

test('Mock PWA, адаптивность, сохранение фильтра и видео без сети', async ({baseURL}) => {
  test.setTimeout(120000)
  const context = await chromium.launchPersistentContext('', {channel: 'chrome', headless: true})
  const page = context.pages()[0]
  const api: string[] = []
  page.on('request', req => {
    if (/\/(api|s3)\//.test(req.url())) api.push(req.url())
  })

  await page.goto(baseURL!)
  const nav = page.getByRole('navigation')
  await expect(nav.locator('.tab-button')).toHaveText(['Лента', 'Добавление', 'Каталог', 'Вход'])
  await expect(nav.getByRole('button', {name: 'Добавление'})).toBeDisabled()
  await expect(nav.getByRole('button', {name: 'Вход'})).toBeDisabled()
  await expect(nav.getByRole('link')).toHaveText(['Лента', 'Каталог'])

  const cards = page.locator('.factor-card')
  await expect(cards).toHaveCount(6)
  await page.screenshot({path: `test-results/01-catalog.png`})

  for (const [width, columns] of [[320, 1], [390, 2], [430, 2], [768, 2], [1120, 2]]) {
    await page.setViewportSize({width, height: 844})
    for (const selector of ['.phone-frame', '.tab-panel']) {
      const rect = await page.locator(selector).boundingBox()
      expect(rect?.width).toBe(Math.min(width, 430))
      expect(rect?.x).toBeCloseTo((width - Math.min(width, 430)) / 2)
    }

    const grid = page.locator('.factors-grid')
    expect(await grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(columns)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.screenshot({path: `test-results/07-grid-${width}.png`})
  }

  await page.setViewportSize({width: 390, height: 844})
  await page.getByRole('slider').fill('1.4')
  await expect(cards).toHaveCount(3)
  await page.screenshot({path: `test-results/04-filter.png`})
  await cards.first().click()
  await expect(page.locator('.factor-title')).toHaveText('Курение')
  await expect(page.getByLabel('Поставить лайк')).toBeDisabled()
  await expect(page.locator('.likes-count')).toBeVisible()
  await page.screenshot({path: `test-results/05-details.png`})
  await page.goBack()
  await expect(page.getByRole('slider')).toHaveValue('1.4')
  await page.screenshot({path: `test-results/06-return.png`})
  await expect(cards).toHaveCount(3)

  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  const cdp = await context.newCDPSession(page)
  const {installabilityErrors} = await cdp.send('Page.getInstallabilityErrors')
  expect(installabilityErrors).toEqual([])

  await context.setOffline(true)
  await page.reload()
  await page.screenshot({path: `test-results/03-offline.png`})
  await expect(cards).toHaveCount(6)
  await cards.first().click()
  await expect.poll(() => page.locator('video').evaluate((video: HTMLVideoElement) => video.readyState)).toBeGreaterThan(1)
  await page.getByLabel('Следующий фактор').click()
  await expect(page.locator('.factor-title')).not.toHaveText('Курение')
  expect(api).toEqual([])
  await context.close()
})
