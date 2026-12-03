import { useFootprints } from '@/hooks/useFootprints'
import { useScrollSteps } from '@/hooks/useScrollSteps'

import { FootprintMark } from './FootprintMark'

/**
 * Footprints trailing the mouse across the empty background, drawn behind
 * the page content (above the contour lines) so cards and text cover them.
 * On touch screens the walk towards Level Up is scrolling instead, with no
 * prints drawn.
 */
export const Footprints = () => {
  const { layerRef, prints, remove } = useFootprints()
  useScrollSteps()

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      {prints.map((print) => (
        <FootprintMark
          key={print.id}
          print={print}
          onFaded={() => remove(print.id)}
        />
      ))}
    </div>
  )
}
