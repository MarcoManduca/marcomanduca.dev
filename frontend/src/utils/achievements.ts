import type { AchievementId } from '@/types'

import { stepsByScroll } from './stepsByScroll'

/** Distinct projects to open for the explorer achievement. */
export const EXPLORER_GOAL = 3

/**
 * Footprints to leave for the Level Up achievement: prints on the background
 * with the mouse, or scrolled steps on touch screens (see `stepsByScroll`).
 */
export const FOOTPRINT_GOAL = 1000

/** Achievements earned by reaching a count, with the count to reach. */
export const ACHIEVEMENT_GOALS: Partial<Record<AchievementId, number>> = {
  explorer: EXPLORER_GOAL,
  levelUp: FOOTPRINT_GOAL,
}

/**
 * Translation key of an achievement's hint. Level Up names the walk this
 * device can take: footprints with the mouse, or steps by scrolling.
 */
export const achievementHintKey = (id: AchievementId): 'hint' | 'hintScroll' =>
  id === 'levelUp' && stepsByScroll() ? 'hintScroll' : 'hint'
