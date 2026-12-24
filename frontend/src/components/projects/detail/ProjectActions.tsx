import { useTranslation } from 'react-i18next'

import { buttonStyles } from '@/components/ui/buttonStyles'
import { StrokeIcon } from '@/components/ui/StrokeIcon'
import type { Project } from '@/types'
import { leadLinks } from '@/utils/safeLinks'

import { LINK_ICONS, PLAY_ICON } from './icons'
import { LAB_ID, LAB_TRY_ID } from './styles'

/**
 * Links shown as buttons, one fewer beside the lab's, so the row stays on
 * one line; the side column lists them all.
 */
const LEAD_LINKS = 2

const ICON = 'h-[18px] w-[18px]'

interface ProjectActionsProps {
  project: Pick<Project, 'lab' | 'links'>
}

/**
 * The page's calls to action: the lab first when there is one (straight to
 * the visitor's own photo if its model runs here), then the main links.
 * Without a lab the first link takes the lead colour.
 */
export const ProjectActions = ({ project }: ProjectActionsProps) => {
  const { t } = useTranslation()
  const { lab } = project
  const links = leadLinks(project.links, lab ? LEAD_LINKS - 1 : LEAD_LINKS)

  return (
    <div className="flex flex-wrap gap-3">
      {lab && (
        <a
          href={`#${lab.inference ? LAB_TRY_ID : LAB_ID}`}
          className={buttonStyles({ size: 'lg' })}
        >
          <StrokeIcon paths={PLAY_ICON} className={ICON} />
          {t(
            lab.inference
              ? 'projects.detail.tryModel'
              : 'projects.detail.openLab',
          )}
        </a>
      )}
      {links.map((link, index) => (
        <a
          key={link.url}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonStyles({
            variant: !lab && index === 0 ? 'primary' : 'secondary',
            size: 'lg',
          })}
        >
          <StrokeIcon paths={LINK_ICONS[link.kind]} className={ICON} />
          {t(`projectLinks.${link.kind}`)} ↗
        </a>
      ))}
    </div>
  )
}
