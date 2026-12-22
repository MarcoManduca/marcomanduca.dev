import { useMemo } from 'react'

import { useGetProjectsQuery } from '@/services/projectsApi'
import type { ProjectSummary } from '@/types'

/** The project that opens the deck, whatever its age. */
export const FEATURED_SLUG = 'deep-layers'

/** The featured project first, then oldest first. */
const byDeckOrder = (a: ProjectSummary, b: ProjectSummary) =>
  Number(b.slug === FEATURED_SLUG) - Number(a.slug === FEATURED_SLUG) ||
  a.created_at.localeCompare(b.created_at)

/**
 * Published projects as side quests, in deck order: "SQ: 01" is the featured
 * project. Admins also get drafts from the API: they stay off the Home.
 */
export const useSideQuests = () => {
  const { data, isLoading, isError, refetch } = useGetProjectsQuery()

  const projects = useMemo(
    () =>
      (data ?? [])
        .filter(({ status }) => status === 'published')
        .sort(byDeckOrder),
    [data],
  )

  return { projects, isLoading, isError: isError && !data, refetch }
}
