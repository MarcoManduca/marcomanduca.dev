import type { Page } from '@playwright/test'

import { expect, test } from './support/test'

const fillForm = async (page: Page) => {
  await page.goto('/contacts')
  await page.getByLabel('Name').fill('Alice')
  await page.getByLabel('Email').fill('alice@example.com')
  await page.getByLabel('Message').fill('Hello Marco!')
}

test('a message goes out once the privacy policy is accepted', async ({
  page,
}) => {
  await page.route('**/api/v1/contact', (route) =>
    route.fulfill({ status: 202, json: { detail: 'Message received.' } }),
  )
  await fillForm(page)
  const submit = page.getByRole('button', { name: 'Send message' })
  await expect(submit).toBeDisabled()

  await page.getByRole('checkbox').check()
  const request = page.waitForRequest('**/api/v1/contact')
  await submit.click()

  expect((await request).postDataJSON()).toEqual({
    name: 'Alice',
    email: 'alice@example.com',
    message: 'Hello Marco!',
    website: '',
  })
  await expect(page.getByText('Your message has been sent.')).toBeVisible()
})

test('a failed send keeps the message and says so', async ({ page }) => {
  await page.route('**/api/v1/contact', (route) =>
    route.fulfill({ status: 503, json: { detail: 'Unavailable' } }),
  )
  await fillForm(page)
  await page.getByRole('checkbox').check()

  await page.getByRole('button', { name: 'Send message' }).click()

  await expect(page.getByRole('alert')).toContainText(
    'Could not send the message',
  )
  await expect(page.getByLabel('Message')).toHaveValue('Hello Marco!')
})
