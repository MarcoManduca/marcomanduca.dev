import { useAppSelector } from '@/store/hooks'
import { ACHIEVEMENT_IDS } from '@/types'

/**
 * Achievements unlocked so far, for the achievement shelf. Only the unlocked
 * list is selected: footprints change on every stride of the mouse, and the
 * shelf must not re-render for them (see useAchievementProgress).
 */
export const useAchievements = () => {
  const unlocked = useAppSelector((state) => state.game.unlocked)

  return {
    unlocked,
    count: unlocked.length,
    total: ACHIEVEMENT_IDS.length,
  }
}
