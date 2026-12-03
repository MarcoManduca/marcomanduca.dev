import { useTranslation } from 'react-i18next'

import { useAchievements } from '@/hooks/useAchievements'
import { ACHIEVEMENT_IDS } from '@/types'

import { AchievementTile } from './AchievementTile'

/** The achievement shelf: achievements unlocked by exploring the site. */
export const AchievementShelf = () => {
  const { t } = useTranslation()
  const { unlocked, count, total } = useAchievements()

  return (
    <section
      aria-labelledby="achievements-title"
      className="flex flex-col gap-4"
    >
      <div className="flex items-baseline gap-3">
        <h2
          id="achievements-title"
          className="text-2xl font-extrabold uppercase text-heading"
        >
          {t('game.title')}
        </h2>
        <span className="font-display text-lg font-bold text-highlight">
          {count}/{total}
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {ACHIEVEMENT_IDS.map((id) => (
          <AchievementTile key={id} id={id} unlocked={unlocked.includes(id)} />
        ))}
      </ul>
    </section>
  )
}
