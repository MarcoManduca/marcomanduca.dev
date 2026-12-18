/**
 * Public API reads for the build-time pre-render.
 *
 * The API is called through CloudFront (which injects the origin-verify
 * header) and returns only published content, so drafts never leak into
 * the sitemap or the pre-rendered pages.
 */

/** A hung API must not stall the build. */
export const FETCH_TIMEOUT_MS = 10_000

/**
 * Read a JSON resource and check its shape.
 *
 * Lenient by default: any failure is logged and yields `fallback`, so local
 * and CI builds work without the API. With `strict` (deploys) a failure
 * throws instead of publishing a site without its dynamic pages.
 */
const read = async (
  apiUrl,
  path,
  { isValid, expected, fallback },
  { fetchImpl = fetch, timeoutMs = FETCH_TIMEOUT_MS, strict = false } = {},
) => {
  try {
    const response = await fetchImpl(`${apiUrl}${path}`, {
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const body = await response.json()
    if (!isValid(body)) throw new Error(`not a JSON ${expected}`)
    return body
  } catch (error) {
    if (strict) {
      throw new Error(`Pre-render: could not fetch ${path} (${error.message})`)
    }
    console.warn(
      `Pre-render: could not fetch ${path} (${error.message}); skipping it.`,
    )
    return fallback
  }
}

/**
 * Fetch a public collection (a JSON array); `[]` when it can't be read.
 *
 * @param {string} apiUrl API base URL, e.g. https://marcomanduca.dev/api/v1
 * @param {string} path Collection path, e.g. /projects
 * @param {{ fetchImpl?: typeof fetch, timeoutMs?: number, strict?: boolean }} [options]
 * @returns {Promise<unknown[]>}
 */
export const fetchCollection = (apiUrl, path, options) =>
  read(
    apiUrl,
    path,
    { isValid: Array.isArray, expected: 'array', fallback: [] },
    options,
  )

/**
 * Fetch the full items behind a collection, one at a time: the API runs on
 * few concurrent Lambda instances, and a build is in no hurry. Items that
 * can't be read are left out.
 *
 * @param {string} apiUrl API base URL
 * @param {string} path Collection path, e.g. /projects
 * @param {{ slug: string }[]} summaries Items of the collection
 * @param {{ fetchImpl?: typeof fetch, timeoutMs?: number, strict?: boolean }} [options]
 * @returns {Promise<any[]>}
 */
export const fetchDetails = async (apiUrl, path, summaries, options) => {
  const items = []
  for (const { slug } of summaries) {
    const item = await read(
      apiUrl,
      `${path}/${encodeURIComponent(slug)}`,
      {
        isValid: (body) => typeof body?.slug === 'string',
        expected: 'item',
        fallback: null,
      },
      options,
    )
    if (item) items.push(item)
  }
  return items
}
