import type { SkillGroup } from '@/types'

/** Highest level on the stats radar. */
export const MAX_STAT_LEVEL = 5

/**
 * Level of each skill group on the stats radar, on a scale the Home spells
 * out (`home.stats.scale`): 1 tried, 2 personal or academic projects, 3 at
 * work, 4 at work regularly and autonomously, 5 main skill for years.
 */
export const STAT_LEVELS: Readonly<Record<SkillGroup, number>> = {
  programming: 4,
  aiMl: 3,
  cloudDevops: 4,
  databases: 4,
  biCrm: 5,
}
