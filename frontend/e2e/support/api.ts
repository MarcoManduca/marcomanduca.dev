import type { Page, Route } from '@playwright/test'

import {
  projectsFixture,
  technologiesFixture,
  toSummaries,
} from '../../src/test/mocks/fixtures'

const notFound = (route: Route) =>
  route.fulfill({ status: 404, json: { detail: 'Not found' } })

/** What each public GET answers; any other request is a 404. */
const RESPONSES: Record<string, unknown> = {
  '/projects': toSummaries(projectsFixture),
  '/technologies': technologiesFixture,
  '/learning': [],
  ...Object.fromEntries(
    projectsFixture.map((project) => [`/projects/${project.slug}`, project]),
  ),
}

/**
 * Answer the API from the unit tests' fixtures, and the external images
 * they point at with nothing.
 */
export const mockApi = async (page: Page) => {
  await page.route('https://cdn.example.com/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg"/>',
    }),
  )
  await page.route('**/api/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', '')
    return path in RESPONSES
      ? route.fulfill({ json: RESPONSES[path] })
      : notFound(route)
  })
}
