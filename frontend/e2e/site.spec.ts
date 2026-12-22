import { expect, test } from './support/test'

const PAGES = [
  '/',
  '/about-me',
  '/projects',
  '/projects/data-pipeline',
  '/contacts',
  '/privacy-policy',
]

for (const language of ['en', 'it']) {
  for (const path of PAGES) {
    const url = language === 'en' ? path : `/it${path === '/' ? '' : path}`

    test(`${url} renders without errors and fits the screen`, async ({
      page,
    }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })

      await page.goto(url)

      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('lang', language)
      await page.waitForLoadState('networkidle')
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      )
      expect(overflow).toBe(0)
      expect(errors).toEqual([])
    })
  }
}

test('the menu leads to a page in the same language', async ({
  page,
  isMobile,
}) => {
  await page.goto('/it')
  if (isMobile) await page.getByRole('button', { name: 'Apri menu' }).click()

  await page
    .getByRole('navigation', { name: isMobile ? 'Menu mobile' : 'Principale' })
    .getByRole('link', { name: 'Chi sono' })
    .click()

  await expect(page).toHaveURL('/it/about-me')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Chi sono' }),
  ).toBeVisible()
})

test('the language switch moves to the same page in the other language', async ({
  page,
  isMobile,
}) => {
  await page.goto('/contacts')
  if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click()

  await page
    .getByRole('button', { name: 'Italiano' })
    .filter({ visible: true })
    .click()

  await expect(page).toHaveURL('/it/contacts')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Contatti' }),
  ).toBeVisible()
})

test('switching language keeps the place on the page', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'On phones the switch sits in the menu')
  await page.goto('/about-me')
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => window.scrollTo(0, 800))

  await page.getByRole('button', { name: 'Italiano' }).click()

  await expect(page).toHaveURL('/it/about-me')
  await expect(page.getByRole('heading', { name: 'Esperienza' })).toBeVisible()
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(700)
})

test('the side quests deck flips with its buttons', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'Next card' }).click()
  await expect(page.getByText('Card 2 of 3: Portfolio site')).toBeAttached()

  await page.getByRole('button', { name: 'Previous card' }).click()
  await expect(page.getByText('Card 1 of 3: Data pipeline')).toBeAttached()
})

test('a project card opens its page from anywhere on it', async ({ page }) => {
  await page.goto('/projects')

  // The stretched link receives the click, not the text under it.
  await page.getByText('A serverless ETL pipeline.').click({ force: true })

  await expect(page).toHaveURL('/projects/data-pipeline')
})

test('the theme choice survives a reload', async ({ page, isMobile }) => {
  await page.goto('/')
  if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click()

  await page
    .getByRole('button', { name: 'Switch to dark theme' })
    .filter({ visible: true })
    .click()
  await page.reload()

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('an unknown path shows the not-found page', async ({ page }) => {
  await page.goto('/it/nope')

  await expect(page.getByText('La pagina che cerchi non esiste.')).toBeVisible()
})

test('opening a project morphs its cover from the card to the page', async ({
  page,
}) => {
  // A project without a photo: mocking requests turns the browser cache off,
  // and Chromium 161 then skips the morph of a photo.
  await page.goto('/projects')
  const link = page.getByRole('link', { name: 'Portfolio site' })
  await link.hover()
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => {
    const start = document.startViewTransition.bind(document)
    document.startViewTransition = (update) => {
      const transition = start(update)
      void transition.ready.then(() => {
        document.body.dataset.morphed = document
          .getAnimations()
          .map(({ effect }) => (effect as KeyframeEffect).pseudoElement)
          .join(' ')
      })
      return transition
    }
  })

  await link.click({ force: true })

  await expect(page).toHaveURL('/projects/portfolio-site')
  await expect(page.locator('body')).toHaveAttribute(
    'data-morphed',
    /::view-transition-group\(project-cover-portfolio-site\)/,
  )
})
