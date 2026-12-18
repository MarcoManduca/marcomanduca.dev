import type { SkillGroup } from '@/types'

/** Highest level on the stats radar. */
export const MAX_STAT_LEVEL = 10

/** Level of each skill group on the stats radar. */
export const STAT_LEVELS: Readonly<Record<SkillGroup, number>> = {
  programming: 9,
  aiMl: 9,
  cloudDevops: 9,
  databases: 8,
  biCrm: 10,
}
