import { type RefObject, useRef } from 'react'

import { useSegmentFill } from '@/hooks/useSegmentFill'
import { cn } from '@/utils/cn'
import { supportsScrollTimeline } from '@/utils/supportsScrollTimeline'

interface TimelineSegmentProps {
  /** The entry the segment leaves from. */
  entry: RefObject<HTMLElement | null>
  /** Whether the entry sits above the active one. */
  passed: boolean
}

const FILL = 'block h-full origin-top bg-linear-to-b from-highlight to-warm'

interface ScriptedFillProps extends TimelineSegmentProps {
  segment: RefObject<HTMLElement | null>
}

/** The fill where CSS cannot follow the scroll: re-rendered as it moves. */
const ScriptedFill = ({ entry, segment, passed }: ScriptedFillProps) => {
  const fill = useSegmentFill(entry, segment, passed)

  return <span className={FILL} style={{ transform: `scaleY(${fill})` }} />
}

/**
 * Stretch of the timeline rail from an entry's dot to the next entry's dot,
 * lit from the top as the reader scrolls from one card to the next. It
 * reaches past the list gap (`gap-6`) to the next dot, 34px into its entry.
 * A CSS scroll-driven animation (index.css) moves the light, off the main
 * thread; older browsers get the same from a scroll listener.
 */
export const TimelineSegment = ({ entry, passed }: TimelineSegmentProps) => {
  const segment = useRef<HTMLSpanElement>(null)

  return (
    <span
      ref={segment}
      aria-hidden="true"
      className="timeline-segment absolute bottom-[-58px] left-[4px] top-[34px] w-0.5 overflow-hidden rounded-full bg-edge"
    >
      {supportsScrollTimeline() ? (
        <span className={cn(FILL, !passed && 'timeline-fill')} />
      ) : (
        <ScriptedFill entry={entry} segment={segment} passed={passed} />
      )}
    </span>
  )
}
