import { useMemo } from 'react'

import { useGetProjectsQuery } from '@/services/projectsApi'
import { byDeckOrder } from '@/utils/deckOrder'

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
