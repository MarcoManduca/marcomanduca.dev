import { useEffect } from 'react'

import { useLocation } from 'react-router'

import { holdPosition } from '@/utils/holdPosition'
import { onReaderAction } from '@/utils/onReaderAction'
import { whenElementAppears } from '@/utils/whenElementAppears'

/** How long the target may take to render, then the page to settle. */
const SETTLE_MS = 5000

/**
 * After a jump to a `#section`, from a link of the page or from the URL, keep
 * the section on screen while images above it load and push it down. It lets
 * go as soon as the reader does something.
 */
export const useHoldHashTarget = () => {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) return
    let release = () => {}
    const cancel = whenElementAppears(
      hash.slice(1),
      (target) => {
        release = holdPosition(target, SETTLE_MS)
      },
      SETTLE_MS,
    )
    const stop = () => {
      cancel()
      release()
    }
    const cleanUp = onReaderAction(stop)
    return () => {
      stop()
      cleanUp()
    }
  }, [pathname, hash])
}
