import { use } from 'react'

import { loadProjectDetail } from '@/utils/loadProjectDetail'

/**
 * The code-split project page. Not `lazy()`, which shows the fallback for a
 * moment even when the chunk is already there: the spinner would take the
 * place of the cover the view transition morphs into (CoverTransition).
 */
export const ProjectDetailRoute = () => {
  const { ProjectDetail } = use(loadProjectDetail())

  return <ProjectDetail />
}
