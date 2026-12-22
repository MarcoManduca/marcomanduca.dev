import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Tag } from '@/components/ui/Tag'
import { useLanguage } from '@/hooks/useLanguage'
import type { ProjectSummary } from '@/types'

import { AreaChips } from './AreaChips'
import { CoverTransition } from './CoverTransition'
import { ProjectCover } from './ProjectCover'
import { ProjectLink } from './ProjectLink'

interface ProjectCardProps {
  project: ProjectSummary
}

/** A project of the list. The title's link stretches over the whole card. */
export const ProjectCard = ({ project }: ProjectCardProps) => {
  const { localize } = useLanguage()

  return (
    <Card className="group relative flex h-full flex-col gap-3">
      <CoverTransition slug={project.slug}>
        <div className="mb-1 h-40 overflow-hidden rounded-xl border border-edge bg-background">
          <ProjectCover project={project} lazy />
        </div>
      </CoverTransition>
      <AreaChips areas={project.areas} />
      {/* Only a signed-in admin is served unpublished projects: flag them. */}
      {project.status !== 'published' && (
        <StatusBadge status={project.status} className="self-start" />
      )}
      <h2 className="text-lg font-semibold text-heading">
        <ProjectLink
          slug={project.slug}
          className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-hidden focus-visible:after:outline-4 focus-visible:after:outline-offset-4 focus-visible:after:outline-highlight group-hover:text-accent-hover"
        >
          {localize(project.title)}
        </ProjectLink>
      </h2>
      <p className="flex-1 text-sm text-body">
        {localize(project.description)}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {project.technologies.map((tech) => (
          <Tag key={tech} label={tech} />
        ))}
      </div>
    </Card>
  )
}
