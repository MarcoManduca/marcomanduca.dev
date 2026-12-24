import { useTranslation } from 'react-i18next'

import { LABEL, PANEL } from '@/components/ui/styles'
import { cn } from '@/utils/cn'

interface IndexLink {
  /** Id of the section or CV entry it jumps to. */
  id: string
  label: string
}

export interface IndexGroup extends IndexLink {
  entries?: IndexLink[]
}

interface AboutIndexProps {
  groups: IndexGroup[]
  /** Anchor of the CV entry the reader is looking at. */
  activeAnchor: string | null
}

/**
 * The sections of the page and their CV entries, beside the timelines from
 * `lg` up. It follows the reader and lights up the entry on screen.
 */
export const AboutIndex = ({ groups, activeAnchor }: AboutIndexProps) => {
  const { t } = useTranslation()

  return (
    <nav
      aria-label={t('common.onThisPage')}
      className={cn(PANEL, 'sticky top-24 hidden self-start lg:flex')}
    >
      <h2 className={LABEL}>{t('common.onThisPage')}</h2>
      <ul className="flex flex-col gap-3">
        {groups.map(({ id, label, entries = [] }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className="font-display text-lg font-bold uppercase leading-tight text-heading hover:text-highlight"
            >
              {label}
            </a>
            <ul className="mt-1 flex flex-col">
              {entries.map((entry) => (
                <li key={entry.id}>
                  <a
                    href={`#${entry.id}`}
                    aria-current={
                      entry.id === activeAnchor ? 'location' : undefined
                    }
                    className="block border-l-2 border-edge py-1.5 pl-3 text-sm leading-snug text-body transition-colors hover:text-highlight aria-[current]:border-warm aria-[current]:font-semibold aria-[current]:text-heading"
                  >
                    {entry.label}
                  </a>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </nav>
  )
}
