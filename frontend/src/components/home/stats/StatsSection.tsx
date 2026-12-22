import { useState } from 'react'

import { useTranslation } from 'react-i18next'

import { DotList } from '@/components/ui/DotList'
import { useStats } from '@/hooks/useStats'

import { StatList } from './StatList'
import { StatsRadar } from './StatsRadar'

/**
 * Home "Stats": the CV skill groups on a radar, with their levels, main
 * tools and the meaning of the scale.
 */
export const StatsSection = () => {
  const { t } = useTranslation()
  const stats = useStats()
  const [active, setActive] = useState<number | null>(null)

  const hide = () => setActive(null)
  const toggle = (index: number) =>
    setActive((current) => (current === index ? null : index))

  return (
    <section
      aria-labelledby="stats-title"
      className="flex min-w-0 flex-col gap-4"
    >
      <h2
        id="stats-title"
        className="text-2xl font-extrabold uppercase text-heading sm:text-[28px] sm:leading-8"
      >
        {t('home.stats.title')}
      </h2>
      {/* From lg it fills the row, down to the deck's hint beside it. */}
      <div className="flex flex-col gap-4 rounded-[20px] bg-surface p-4 sm:p-6 lg:flex-1 lg:justify-between lg:gap-5">
        <StatsRadar
          stats={stats}
          active={active}
          onShow={setActive}
          onHide={hide}
          onToggle={toggle}
        />
        <StatList
          stats={stats}
          active={active}
          onShow={setActive}
          onHide={hide}
        />
        <p className="text-center text-[13px] leading-snug text-muted">
          <DotList
            items={t('home.stats.scale', { returnObjects: true }) as string[]}
          />
        </p>
      </div>
    </section>
  )
}
