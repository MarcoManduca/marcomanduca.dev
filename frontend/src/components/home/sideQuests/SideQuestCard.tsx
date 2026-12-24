import { useTranslation } from 'react-i18next'

import { AreaChips } from '@/components/projects/AreaChips'
import { CoverTransition } from '@/components/projects/CoverTransition'
import { ProjectCover } from '@/components/projects/ProjectCover'
import { ProjectLink } from '@/components/projects/ProjectLink'
import { Tag } from '@/components/ui/Tag'
import { useLanguage } from '@/hooks/useLanguage'
import type { ProjectSummary } from '@/types'
import { safeExternalUrl } from '@/utils/safeUrl'

import { SourceCodeLink } from './SourceCodeLink'

/** Technologies that fit on the card; the project page lists them all. */
const TECH_SHOWN = 5

interface SideQuestCardProps {
  project: ProjectSummary
  /** "SQ: 01/02": the project's place among the published ones. */
  number: string
  /** Only the top card of the deck takes focus. */
  interactive: boolean
}

/** A project as a card of the side quests deck. */
export const SideQuestCard = ({
  project,
  number,
  interactive,
}: SideQuestCardProps) => {
  const { t } = useTranslation()
  const { localize } = useLanguage()
  const github = safeExternalUrl(project.repo_url)
  const tabIndex = interactive ? undefined : -1

  return (
    <div className="flex h-full flex-col gap-2.5 overflow-hidden rounded-[17px] bg-surface p-4">
      <div className="flex shrink-0 items-start justify-between gap-2">
        <AreaChips areas={project.areas} />
        <span className="shrink-0 pt-1 font-display text-[13px] font-bold tracking-[0.08em] text-muted">
          {number}
        </span>
      </div>
      <h3 className="line-clamp-2 shrink-0 text-[26px] font-extrabold uppercase leading-none text-heading lg:text-[30px]">
        {localize(project.title)}
      </h3>
      <CoverTransition slug={project.slug}>
        <div className="h-[120px] shrink-0 overflow-hidden rounded-xl border border-edge bg-background max-[359px]:h-24 lg:h-[150px]">
          <ProjectCover project={project} lazy draggable={false} />
        </div>
      </CoverTransition>
      <p className="line-clamp-3 shrink-0 text-sm max-[389px]:line-clamp-5 leading-relaxed text-body">
        {localize(project.description)}
      </p>
      <div className="flex shrink-0 flex-wrap gap-1.5">
        {project.technologies.slice(0, TECH_SHOWN).map((tech) => (
          <Tag key={tech} label={tech} />
        ))}
      </div>
      <div className="mt-auto flex shrink-0 items-center justify-between gap-3">
        <ProjectLink
          slug={project.slug}
          tabIndex={tabIndex}
          draggable={false}
          className="flex min-h-11 items-center font-display text-base font-bold uppercase tracking-wider text-highlight hover:text-heading"
        >
          {t('home.sideQuests.open')} →
        </ProjectLink>
        {github && <SourceCodeLink href={github} tabIndex={tabIndex} />}
      </div>
    </div>
  )
}
