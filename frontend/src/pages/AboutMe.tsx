import { useTranslation } from 'react-i18next'

import { AboutPortrait } from '@/components/about/AboutPortrait'
import { DownloadCvButton } from '@/components/about/DownloadCvButton'
import {
  EducationTimeline,
  type EducationEntry,
} from '@/components/about/EducationTimeline'
import {
  ExperienceTimeline,
  type ExperienceEntry,
} from '@/components/about/ExperienceTimeline'
import { Seo } from '@/components/seo/Seo'
import { Card } from '@/components/ui/Card'
import { Prose } from '@/components/ui/Prose'
import { Tag } from '@/components/ui/Tag'
import { useScrollSpy } from '@/hooks/useScrollSpy'
import { SKILL_GROUPS } from '@/types'
import { timelineAnchor } from '@/utils/timelineAnchor'
import { yearsSince } from '@/utils/yearsSince'

export const AboutMe = () => {
  const { t } = useTranslation()
  const experience = t('about.experience', {
    returnObjects: true,
  }) as ExperienceEntry[]
  const education = t('about.education', {
    returnObjects: true,
  }) as EducationEntry[]
  const activeAnchor = useScrollSpy([
    ...experience.map(({ start }) => timelineAnchor('work', start)),
    ...education.map(({ start }) => timelineAnchor('study', start)),
  ])

  return (
    <>
      <Seo title={t('about.title')} description={t('about.subtitle')} />
      {/* One photo, three placements. Phones: a row of its own, full width
          like the Home card, between the title and the bio. From sm: floated
          into the bio, the text wrapping around it. From lg: its own column,
          a portrait beside both the title and the bio. */}
      <div className="flex flex-col gap-6 sm:flow-root lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:grid-rows-[auto_1fr] lg:gap-x-7 lg:[grid-template-areas:'title_photo'_'bio_photo'] xl:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="[grid-area:title]">
          <h1 className="text-3xl font-bold text-heading">
            {t('about.title')}
          </h1>
          <p className="mt-2 text-muted">{t('about.subtitle')}</p>
        </div>
        <AboutPortrait className="w-full max-w-105 self-center [grid-area:photo] sm:float-right sm:mb-3 sm:ml-4 sm:mt-6 sm:w-48 lg:float-none lg:m-0 lg:w-full lg:self-start" />
        <div className="[grid-area:bio] sm:mt-6 lg:mt-0">
          <Prose className="leading-relaxed">
            <p>
              {t('about.bio', {
                years: yearsSince(experience.map(({ start }) => start)),
              })}
            </p>
          </Prose>
          <div className="mt-6">
            <DownloadCvButton />
          </div>
        </div>
      </div>

      <h2 className="mt-12 text-2xl font-semibold text-heading">
        {t('about.experienceTitle')}
      </h2>
      <Prose>
        <ExperienceTimeline entries={experience} activeAnchor={activeAnchor} />
      </Prose>

      <h2 className="mt-8 text-2xl font-semibold text-heading">
        {t('about.educationTitle')}
      </h2>
      <Prose>
        <EducationTimeline entries={education} activeAnchor={activeAnchor} />
      </Prose>

      <h2 className="mt-8 text-2xl font-semibold text-heading">
        {t('about.skillsTitle')}
      </h2>
      {/* Five groups: two per row with the last one full width, then
          three and two from lg. */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {SKILL_GROUPS.map((group) => (
          <Card
            key={group}
            className="sm:last:col-span-2 lg:col-span-2 lg:nth-[n+4]:col-span-3"
          >
            <h3 className="mb-3 font-semibold text-heading">
              {t(`about.skillGroups.${group}`)}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(
                t(`about.skills.${group}`, { returnObjects: true }) as string[]
              ).map((skill) => (
                <Tag key={skill} label={skill} />
              ))}
            </div>
          </Card>
        ))}
      </div>
    </>
  )
}
