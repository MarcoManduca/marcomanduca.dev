import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Tag } from '@/components/ui/Tag'
import { useLanguage } from '@/hooks/useLanguage'
import type { ProjectSummary } from '@/types'
import { cn } from '@/utils/cn'

import { AreaChips } from './AreaChips'
import { CoverTransition } from './CoverTransition'
import { ProjectCover } from './ProjectCover'
import { ProjectLink } from './ProjectLink'

interface ProjectCardProps {
  project: ProjectSummary
  /** Takes a full row from `sm` up, its text beside the cover. */
  wide?: boolean
}

/** A project of the list. The title's link stretches over the whole card. */
export const ProjectCard = ({ project, wide = false }: ProjectCardProps) => {
  const { localize } = useLanguage()

  return (
    <Card
      className={cn(
        'group relative flex h-full flex-col gap-4',
        wide && 'sm:col-span-2 sm:flex-row sm:gap-6 lg:gap-10',
      )}
    >
      <CoverTransition slug={project.slug}>
        <div
          className={cn(
            'aspect-4/3 shrink-0 overflow-hidden rounded-xl border border-edge bg-background',
            wide && 'sm:w-1/2',
          )}
        >
          <ProjectCover project={project} lazy />
        </div>
      </CoverTransition>
      <div
        className={cn('flex flex-1 flex-col gap-3', wide && 'sm:self-center')}
      >
        <AreaChips areas={project.areas} />
        {/* Only a signed-in admin is served unpublished projects: flag them. */}
        {project.status !== 'published' && (
          <StatusBadge status={project.status} className="self-start" />
        )}
        <h2
          className={cn(
            'text-2xl font-bold leading-tight text-heading',
            wide && 'lg:text-4xl',
          )}
        >
          <ProjectLink
            slug={project.slug}
            className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-hidden focus-visible:after:outline-4 focus-visible:after:outline-offset-4 focus-visible:after:outline-highlight group-hover:text-accent-hover"
          >
            {localize(project.title)}
          </ProjectLink>
        </h2>
        <p className={cn('text-body', wide && 'lg:text-lg')}>
          {localize(project.description)}
        </p>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
          {project.technologies.map((tech) => (
            <Tag key={tech} label={tech} />
          ))}
        </div>
      </div>
    </Card>
  )
}
