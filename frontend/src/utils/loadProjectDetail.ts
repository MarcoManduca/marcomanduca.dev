let page: Promise<typeof import('@/pages/ProjectDetail')> | undefined

/**
 * The project page's chunk, loaded by its route or ahead of a click. Always
 * the same promise, so React can read a loaded page without suspending; a
 * failed load is forgotten, so the next call tries again.
 */
export const loadProjectDetail = () => {
  page ??= import('@/pages/ProjectDetail').catch((error: unknown) => {
    page = undefined
    throw error
  })
  return page
}
