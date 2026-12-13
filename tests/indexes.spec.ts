import { readFileSync } from 'node:fs'
import { expect, test, type APIRequestContext } from '@playwright/test'
import { randomUUID } from 'node:crypto'

test('Пагинация, фильтр, прямая ссылка и следующее видео', async ({ page }) => {
  await page.goto('/')
  const cards = page.locator('.factor-card-link')
  await expect(cards.first()).toBeVisible()
  await expect.poll(async () => (await page.context().cookies()).some(c => c.name === 'feed_id')).toBe(true)

  const first = await cards.evaluateAll(links => links.map(link => link.getAttribute('href')))
  await page.getByText('Далее', { exact: true }).click()
  await expect(cards.first()).not.toHaveAttribute('href', first[0]!)
  const second = await cards.evaluateAll(links => links.map(link => link.getAttribute('href')))
  expect(second.every(link => !first.includes(link))).toBe(true)

  await page.getByRole('slider').fill('1.9')
  await expect(page.getByText('Стр. 1', { exact: true })).toBeVisible()
  await expect(page.locator('.card-footer').first()).toContainText('Вес 1.91')
  await expect(page.getByText('Назад', { exact: true })).toBeDisabled()

  const href = await cards.first().getAttribute('href')
  await cards.first().click()
  await expect(page).toHaveURL(new RegExp(href + '$'))
  await page.getByLabel('Следующий фактор').click()
  await expect(page).not.toHaveURL(new RegExp(href + '$'))
  await expect(page.locator('.factor-title')).toBeVisible()
})

async function batch(request: APIRequestContext) {
  const ids = new Set<number>()
  let id: number | undefined

  for (let i = 0; i <= 100; i++) {
    const query: string = id ? '?risk_factor_id=' + id + '&next=true' : ''
    const response = await request.get('/api/factors/reels' + query)
    expect(response.status()).toBe(200)
    const card = await response.json()
    id = Number(card.id)

    if (i < 100) ids.add(id)
    else expect((await (await request.get('/api/factors/reels')).json()).id).toBe(id)
  }

  expect(ids.size).toBe(100)
  return [...ids]
}

test('Лимит API и лента гостя', async ({ request }) => {
  const legacy = await (await request.get('/api/factors')).json()
  expect(legacy.length).toBe(12)
  expect((await request.get('/api/factors?page=0')).status()).toBe(422)
  const empty = await request.get('/api/factors?page=1&risk_factor_weight=2')
  expect(await empty.json()).toEqual({ items: [], has_more: false })

  await batch(request)
})

test('Лента пользователя, черновик, публикация, лайки и удаление', async ({ request }) => {
  test.skip(!process.env.FRAX_DEMO_TEST, 'Требуется отдельная демонстрационная БД')
  const data = { username: randomUUID(), password: randomUUID() }
  expect((await request.post('/api/users/register', { data })).status()).toBe(201)
  expect((await request.post('/api/users/login', { data })).status()).toBe(204)
  await batch(request)

  const draft = await request.post('/api/factors/draft', {
    multipart: {
      name: 'FRAX test',
      image: { name: 'test.png', mimeType: 'image/png', buffer: readFileSync('public/default.png') },
      video: { name: 'test.mp4', mimeType: 'video/mp4', buffer: readFileSync('public/default.mp4') },
    },
  })
  expect(draft.status()).toBe(201)
  const { id } = await draft.json()
  expect((await (await request.get('/api/factors/draft')).json()).id).toBe(id)
  const publish = await request.put('/api/factors/draft/' + id, { form: { description: 'Test', weight: 2, prevalence: 5 } })
  expect(publish.status()).toBe(200)

  const reel = '/api/factors/reels?risk_factor_id=' + id
  for (const liked of [true, false]) {
    const like = await request.post('/api/factors/like?risk_factor_id=' + id + '&add_like=' + liked)
    expect(like.status()).toBe(204)
    expect(await (await request.get(reel)).json()).toMatchObject({ is_liked: liked, likes: Number(liked) })
  }

  expect((await request.delete('/api/factors/' + id)).status()).toBe(204)
  expect((await request.get(reel)).status()).toBe(404)
  expect((await request.post('/api/users/logout')).status()).toBe(204)
  expect((await request.get('/api/factors/draft')).status()).toBe(401)
})
