import { useId, useState } from 'react'

import { useTranslation } from 'react-i18next'

import { StrokeIcon } from '@/components/ui/StrokeIcon'
import { LABEL, PANEL } from '@/components/ui/styles'
import { cn } from '@/utils/cn'
import type { Heading } from '@/utils/markdownHeadings'

import { GALLERY_ID, LAB_ID } from './styles'

const CHEVRON = ['m6 9 6 6 6-6']

interface ProjectTocProps {
  headings: Heading[]
  hasLab: boolean
  hasGallery: boolean
  className?: string
}

/**
 * Links to the sections of the long read, the gallery and the lab. Folded
 * away under its title where it comes before the text (below `lg`).
 */
export const ProjectToc = ({
  headings,
  hasLab,
  hasGallery,
  className,
}: ProjectTocProps) => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const listId = useId()
  const title = t('common.onThisPage')
  // In page order: the long read, the gallery, then the lab.
  const entries = [
    ...headings,
    ...(hasGallery ? [{ id: GALLERY_ID, text: t('projects.gallery') }] : []),
    ...(hasLab ? [{ id: LAB_ID, text: t('projects.lab.title') }] : []),
  ]

  if (entries.length < 2) return null

  return (
    <nav
      aria-label={title}
      className={cn(PANEL, 'max-lg:gap-1 max-lg:py-2', className)}
    >
      <h2 className={cn(LABEL, 'hidden lg:block')}>{title}</h2>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(!open)}
        className={cn(
          LABEL,
          'flex min-h-11 items-center justify-between lg:hidden',
        )}
      >
        {title}
        <StrokeIcon
          paths={CHEVRON}
          className={cn(
            'h-5 w-5 transition-transform motion-reduce:transition-none',
            open && 'rotate-180',
          )}
        />
      </button>
      <ul
        id={listId}
        className={cn('flex-col lg:-my-1 lg:flex', open ? 'flex' : 'hidden')}
      >
        {entries.map((entry) => (
          <li key={entry.id}>
            <a
              href={`#${entry.id}`}
              className="flex min-h-11 items-center text-body hover:text-highlight lg:min-h-9"
            >
              {entry.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
