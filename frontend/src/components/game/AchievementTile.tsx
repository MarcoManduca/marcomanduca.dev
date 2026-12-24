import { useTranslation } from 'react-i18next'

import { useAchievementProgress } from '@/hooks/useAchievementProgress'
import { useLanguage } from '@/hooks/useLanguage'
import type { AchievementId } from '@/types'
import { ACHIEVEMENT_GOALS, achievementHintKey } from '@/utils/achievements'
import { cn } from '@/utils/cn'
import { formatCount } from '@/utils/formatCount'

interface AchievementTileProps {
  id: AchievementId
  unlocked: boolean
}

export const AchievementTile = ({ id, unlocked }: AchievementTileProps) => {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const progress = useAchievementProgress(id)
  const goal = ACHIEVEMENT_GOALS[id]
  const showProgress = goal !== undefined && progress !== undefined && !unlocked
  const count = (value: number) => formatCount(value, language)

  return (
    <li
      className={cn(
        'flex min-h-20 flex-col justify-center gap-0.5 rounded-xl px-3 py-2 text-center',
        unlocked
          ? 'bg-linear-to-br from-brand-yellow to-brand-orange text-brand-ink'
          : 'border-2 border-dashed border-edge text-muted',
      )}
    >
      <span className="font-display text-base font-bold uppercase leading-tight tracking-wide">
        {t(`game.achievements.${id}.name`)}
        {showProgress && ` ${count(Math.min(progress, goal))}/${count(goal)}`}
      </span>
      <span className={cn('text-xs', unlocked ? 'opacity-80' : 'text-muted')}>
        {t(`game.achievements.${id}.${achievementHintKey(id)}`, {
          goal: goal && count(goal),
        })}
      </span>
      <span className="sr-only">
        {t(unlocked ? 'game.unlocked' : 'game.locked')}
      </span>
    </li>
  )
}
