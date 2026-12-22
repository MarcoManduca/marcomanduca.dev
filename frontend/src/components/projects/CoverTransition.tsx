import { type ReactNode, ViewTransition } from 'react'

interface CoverTransitionProps {
  slug: string
  children: ReactNode
}

/**
 * Pairs a project's cover on a card with the one on its page: opening the
 * project (or going back by a link) morphs one into the other. Nothing else
 * animates, and browsers without View Transitions just change page. Mount it
 * at most once per project in a page: the name must be unique.
 */
export const CoverTransition = ({ slug, children }: CoverTransitionProps) => (
  <ViewTransition
    name={`project-cover-${slug}`}
    default="none"
    share="project-cover"
  >
    {children}
  </ViewTransition>
)
