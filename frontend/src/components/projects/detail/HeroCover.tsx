import { areaStyle } from '@/components/projects/areaStyles'
import { CoverTransition } from '@/components/projects/CoverTransition'
import { ProjectCover } from '@/components/projects/ProjectCover'
import type { Project } from '@/types'
import { cn } from '@/utils/cn'

interface HeroCoverProps {
  project: Pick<Project, 'slug' | 'areas' | 'cover'>
}

/** The cover in the foil frame of the project's area, slightly tilted. */
export const HeroCover = ({ project }: HeroCoverProps) => {
  const area = project.areas[0]

  return (
    <div
      className={cn(
        'rounded-[22px] bg-linear-to-br p-1.5 shadow-2xl lg:rotate-[1.5deg]',
        areaStyle(area).frame,
      )}
    >
      <CoverTransition slug={project.slug}>
        <div className="aspect-4/3 overflow-hidden rounded-[17px] bg-surface">
          <ProjectCover project={project} />
        </div>
      </CoverTransition>
    </div>
  )
}
