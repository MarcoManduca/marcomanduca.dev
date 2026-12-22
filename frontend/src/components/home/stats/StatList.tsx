import { useTranslation } from 'react-i18next'

import { DotList } from '@/components/ui/DotList'
import type { Stat } from '@/types'
import { cn } from '@/utils/cn'

interface StatListProps {
  stats: Stat[]
  active: number | null
  onShow: (index: number) => void
  onHide: () => void
}

/**
 * Each stat, named as on its axis, with its level and main tools. Hovering a row
 * lights its point on the radar, whose tooltip lists all the group's tools.
 */
export const StatList = ({ stats, active, onShow, onHide }: StatListProps) => {
  const { t } = useTranslation()

  return (
    <ul className="grid gap-2.5 sm:grid-cols-2">
      {stats.map((stat, index) => (
        <li
          key={stat.group}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') onShow(index)
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') onHide()
          }}
          className={cn(
            // An odd last row takes the whole width.
            'flex min-w-0 flex-col gap-1 rounded-xl px-3.5 py-2.5 transition-colors sm:last:odd:col-span-2',
            active === index ? 'bg-raised' : 'bg-background/55',
          )}
        >
          <span className="flex items-baseline justify-between gap-2 font-display font-bold uppercase">
            <span className="text-[17px] text-heading">{stat.axis}</span>
            <span className="shrink-0 text-[15px] text-highlight">
              {t('home.stats.level', { level: stat.level })}
            </span>
          </span>
          <span className="text-[13px] leading-snug text-body">
            <DotList items={stat.mainTools} />
          </span>
        </li>
      ))}
    </ul>
  )
}
