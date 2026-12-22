import { lazy, Suspense } from 'react'

import { Route, Routes } from 'react-router'

import { PublicLayout } from '@/components/layout/PublicLayout'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { Spinner } from '@/components/ui/Spinner'
import { AboutMe } from '@/pages/AboutMe'
import { Contacts } from '@/pages/Contacts'
import { Home } from '@/pages/Home'
import { Learning } from '@/pages/Learning'
import { NotFound } from '@/pages/NotFound'
import { Projects } from '@/pages/Projects'
import { IT_PREFIX } from '@/utils/localePath'

import { LanguageScope } from './LanguageScope'
import { LearningGate } from './LearningGate'
import { ProjectDetailRoute } from './ProjectDetailRoute'

// Public detail pages pull in the markdown renderer and are rarely the entry
// point, so they are split out too. PublicLayout wraps its outlet in a
// Suspense boundary with a Spinner fallback. The project page has its own
// route component, which can also be loaded ahead of a click.
const LearningDetail = lazy(() =>
  import('@/pages/LearningDetail').then((m) => ({
    default: m.LearningDetail,
  })),
)
const PrivacyPolicy = lazy(() =>
  import('@/pages/PrivacyPolicy').then((m) => ({ default: m.PrivacyPolicy })),
)

// The admin area, with its auth context and the OIDC libraries, is only
// reached by the owner: it is code-split out of the public bundle.
const AdminRoutes = lazy(() =>
  import('./AdminRoutes').then((m) => ({ default: m.AdminRoutes })),
)

// The public pages, with paths relative to their language's root: mounted
// once at `/` (English) and once at `/it` (Italian), see LanguageScope.
const publicPages = (
  <Route element={<PublicLayout />}>
    <Route index element={<Home />} />
    <Route path="about-me" element={<AboutMe />} />
    <Route path="projects" element={<Projects />} />
    <Route path="projects/:slug" element={<ProjectDetailRoute />} />
    <Route element={<LearningGate />}>
      <Route path="learning" element={<Learning />} />
      <Route path="learning/:slug" element={<LearningDetail />} />
    </Route>
    <Route path="contacts" element={<Contacts />} />
    <Route path="privacy-policy" element={<PrivacyPolicy />} />
    <Route path="*" element={<NotFound />} />
  </Route>
)

// Pages sit behind their layout's error boundary; this outer one is the last
// resort for the layouts themselves (e.g. the admin chunk failing to load).
export const AppRoutes = () => (
  <ErrorBoundary>
    <Routes>
      <Route path={IT_PREFIX} element={<LanguageScope language="it" />}>
        {publicPages}
      </Route>
      <Route path="/" element={<LanguageScope language="en" />}>
        {publicPages}
      </Route>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<Spinner className="min-h-screen" />}>
            <AdminRoutes />
          </Suspense>
        }
      />
    </Routes>
  </ErrorBoundary>
)
