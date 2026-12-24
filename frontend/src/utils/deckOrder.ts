import type { ProjectSummary } from '@/types'

/** The project that comes first, whatever its age. */
export const FEATURED_SLUG = 'deep-layers'

/**
 * The one order of the projects on the site, from the Home deck to
 * `llms.txt`: the featured project first, then oldest first.
 */
export const byDeckOrder = (
  a: Pick<ProjectSummary, 'slug' | 'created_at'>,
  b: Pick<ProjectSummary, 'slug' | 'created_at'>,
) =>
  Number(b.slug === FEATURED_SLUG) - Number(a.slug === FEATURED_SLUG) ||
  a.created_at.localeCompare(b.created_at)
