import type { LinkProps } from 'react-router'

import { LocaleLink } from '@/components/ui/LocaleLink'
import { usePrefetch } from '@/services/projectsApi'
import { loadProjectDetail } from '@/utils/loadProjectDetail'

interface ProjectLinkProps extends Omit<LinkProps, 'to'> {
  slug: string
}

/**
 * Link to a project's page that gets the page and its data ready as soon as
 * the reader aims at it: it opens at once, and the cover can morph from the
 * card (CoverTransition), which needs both ends in the same update.
 */
export const ProjectLink = ({ slug, ...props }: ProjectLinkProps) => {
  const prefetchProject = usePrefetch('getProjectBySlug')
  const prepare = () => {
    prefetchProject(slug)
    // A failed chunk is handled when the page really opens.
    loadProjectDetail().catch(() => undefined)
  }

  return (
    <LocaleLink
      to={`/projects/${slug}`}
      onPointerEnter={prepare}
      onFocus={prepare}
      {...props}
    />
  )
}
