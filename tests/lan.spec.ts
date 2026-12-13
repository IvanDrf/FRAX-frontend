import {test, expect} from '@playwright/test'
import {randomUUID} from 'node:crypto'

test('HTTPS через Wi-Fi IP, вход, каталог, лента и добавление', async ({page}) => {
  await page.goto('/')
  await expect(page.locator('.factor-card')).toHaveCount(3)
  await expect.poll(() => page.locator('.card-image').first().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)

  await page.getByText('Вход', {exact: true}).click()
  await page.locator('.auth-toggle').click()
  await page.screenshot({path: `test-results/08-auth.png`})
  const password = randomUUID()
  await page.locator('#username').fill('lab7-' + randomUUID())
  await page.locator('#password').fill(password)
  await page.locator('#confirmPassword').fill(password)
  await page.getByRole('button', {name: 'Зарегистрироваться', exact: true}).click()
  await expect(page.getByText('Выход')).toBeVisible()
  await page.screenshot({path: `test-results/09-catalog.png`})

  await page.locator('.factor-card-link').first().click()
  await expect(page.locator('.factor-title')).toBeVisible()
  await expect.poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThan(1)
  await page.screenshot({path: 'test-results/10-reel.png'})
  await page.getByText('Добавление').click()
  await expect(page.locator('.minio-block')).toHaveCount(2)
  await page.screenshot({path: `test-results/12-form.png`})

  for (const width of [320, 430, 768, 1120]) {
    await page.setViewportSize({width, height: 860})
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }

  await page.getByText('Выход').click()
  await expect(page.getByRole('link', {name: 'Вход'})).toBeVisible()
})
