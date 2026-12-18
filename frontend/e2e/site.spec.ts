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
