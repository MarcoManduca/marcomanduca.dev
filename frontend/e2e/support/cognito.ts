import type { Page } from '@playwright/test'

/** A made-up user pool: the tests intercept every request to it. */
export const COGNITO = {
  authority: 'https://idp.example.test/pool',
  clientId: 'e2e-client',
  domain: 'https://login.example.test',
} as const

const AUTHORIZE_URL = `${COGNITO.domain}/oauth2/authorize`

/** Serve the OIDC discovery document and a stand-in sign-in page. */
export const mockCognito = async (page: Page) => {
  await page.route(`${COGNITO.authority}/**`, (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: {
        issuer: COGNITO.authority,
        authorization_endpoint: AUTHORIZE_URL,
        token_endpoint: `${COGNITO.domain}/oauth2/token`,
        jwks_uri: `${COGNITO.authority}/jwks.json`,
      },
    }),
  )
  await page.route(`${COGNITO.domain}/**`, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Sign in</h1>' }),
  )
}

/** Start the page with the session a signed-in administrator has. */
export const signInAsAdmin = (page: Page) =>
  page.addInitScript(
    ([key, user]) => sessionStorage.setItem(key, user),
    [
      `oidc.user:${COGNITO.authority}:${COGNITO.clientId}`,
      JSON.stringify({
        access_token: 'e2e-token',
        token_type: 'Bearer',
        scope: 'openid email profile',
        profile: {
          sub: 'e2e-admin',
          email: 'admin@example.com',
          'cognito:groups': ['Administrators'],
        },
        expires_at: Math.floor(Date.now() / 1000) + 3600,
      }),
    ],
  )
