import { useMemo, useState } from 'react'

import { useTranslation } from 'react-i18next'

import { ProjectCard } from '@/components/projects/ProjectCard'
import { ProjectFilters } from '@/components/projects/ProjectFilters'
import { Seo } from '@/components/seo/Seo'
import { ErrorState } from '@/components/ui/ErrorState'
import { Spinner } from '@/components/ui/Spinner'
import { useLanguage } from '@/hooks/useLanguage'
import { useGetProjectsQuery } from '@/services/projectsApi'
import { useGetTechnologiesQuery } from '@/services/technologiesApi'
import { byDeckOrder } from '@/utils/deckOrder'
import { EMPTY_PROJECT_FILTERS, filterProjects } from '@/utils/filterProjects'

/** Below this many projects, search and filters are more chrome than help. */
const MIN_PROJECTS_FOR_FILTERS = 6

export const Projects = () => {
  const { t } = useTranslation()
  const { localize } = useLanguage()
  const { data, isLoading, isError, refetch } = useGetProjectsQuery()
  const showFilters = (data?.length ?? 0) >= MIN_PROJECTS_FOR_FILTERS
  const { data: technologies = [] } = useGetTechnologiesQuery(undefined, {
    skip: !showFilters,
  })
  const [filters, setFilters] = useState(EMPTY_PROJECT_FILTERS)

  const filtered = useMemo(
    () =>
      filterProjects([...(data ?? [])].sort(byDeckOrder), filters, localize),
    [data, filters, localize],
  )

  return (
    <>
      <Seo title={t('projects.title')} description={t('projects.subtitle')} />
      <h1 className="text-3xl font-bold text-heading">{t('projects.title')}</h1>
      <p className="mt-2 text-muted">{t('projects.subtitle')}</p>
      {showFilters && (
        <div className="mt-8">
          <ProjectFilters
            value={filters}
            technologies={technologies}
            onChange={setFilters}
          />
        </div>
      )}
      {isLoading && <Spinner className="min-h-screen" />}
      {isError && !data && <ErrorState onRetry={() => void refetch()} />}
      {data && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {/* An odd count: the first takes a row, so none is left alone. */}
          {filtered.map((project, index) => (
            <ProjectCard
              key={project.slug}
              project={project}
              wide={index === 0 && filtered.length % 2 === 1}
            />
          ))}
        </div>
      )}
      {data && filtered.length === 0 && (
        <p className="mt-8 text-muted">{t('projects.empty')}</p>
      )}
    </>
  )
}
