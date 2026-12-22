import { COGNITO, signInAsAdmin } from './support/cognito'
import { expect, test } from './support/test'

test('the admin area sends a visitor to the Cognito sign-in page', async ({
  page,
  baseURL,
}) => {
  await page.goto('/admin/projects')

  await page.waitForURL(`${COGNITO.domain}/**`)
  const { pathname, searchParams } = new URL(page.url())
  expect(pathname).toBe('/oauth2/authorize')
  expect(searchParams.get('client_id')).toBe(COGNITO.clientId)
  expect(searchParams.get('redirect_uri')).toBe(`${baseURL}/admin/callback`)
  // Authorization code flow with PKCE: the client has no secret.
  expect(searchParams.get('response_type')).toBe('code')
  expect(searchParams.get('code_challenge_method')).toBe('S256')
})

test('the sign-in page is in English, whatever the site language', async ({
  page,
}) => {
  await page.goto('/it/projects')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'it')

  await page.goto('/admin')

  await page.waitForURL(`${COGNITO.domain}/**`)
  expect(new URL(page.url()).searchParams.get('lang')).toBe('en')
})

test('an administrator reaches the panel, and the API gets the token', async ({
  page,
}) => {
  await signInAsAdmin(page)
  const request = page.waitForRequest('**/api/v1/projects')

  await page.goto('/admin/projects')

  await expect(
    page.getByRole('heading', { level: 1, name: 'Manage projects' }),
  ).toBeVisible()
  await expect(page.getByText('Data pipeline')).toBeVisible()
  expect((await request).headers().authorization).toBe('Bearer e2e-token')
})
