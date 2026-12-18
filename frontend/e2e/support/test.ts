import { test as base } from '@playwright/test'

import { mockApi } from './api'
import { mockCognito } from './cognito'

/** Playwright's `test` with the API and Cognito mocked on every page. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await mockApi(page)
    await mockCognito(page)
    await use(page)
  },
})

export { expect } from '@playwright/test'
