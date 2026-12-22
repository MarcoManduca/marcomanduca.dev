import { Suspense } from 'react'

import { Outlet, useLocation } from 'react-router'

import { AchievementToast } from '@/components/game/AchievementToast'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { Spinner } from '@/components/ui/Spinner'
import { useFocusOnNavigate } from '@/hooks/useFocusOnNavigate'
import { useUnlockOnMount } from '@/hooks/useUnlockOnMount'
import { splitLocale } from '@/utils/localePath'

import { BackgroundContours } from './BackgroundContours'
import { Footer } from './Footer'
import { Footprints } from './Footprints'
import { Header } from './Header'
import { ScrollToTop } from './ScrollToTop'
import { MAIN_CONTENT_ID, SkipLink } from './SkipLink'

export const PublicLayout = () => {
  const { path } = splitLocale(useLocation().pathname)
  useUnlockOnMount('firstStep')
  useFocusOnNavigate(MAIN_CONTENT_ID)

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip">
      <BackgroundContours />
      <Footprints />
      <ScrollToTop />
      <SkipLink />
      <Header />
      {/* Keyed by page, whatever its language, so the entrance animation
          replays on navigation (and the error boundary resets) but not on a
          language switch; a failing page keeps the header usable. */}
      <main
        key={path}
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 focus:outline-hidden motion-safe:animate-fade-in-up"
      >
        <ErrorBoundary>
          <Suspense fallback={<Spinner className="min-h-screen" />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <AchievementToast />
    </div>
  )
}
