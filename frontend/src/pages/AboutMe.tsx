import { useTranslation } from 'react-i18next'

import { AboutIndex } from '@/components/about/AboutIndex'
import { AboutIntro } from '@/components/about/AboutIntro'
import {
  EducationTimeline,
  type EducationEntry,
} from '@/components/about/EducationTimeline'
import {
  ExperienceTimeline,
  type ExperienceEntry,
} from '@/components/about/ExperienceTimeline'
import { SkillCards } from '@/components/about/SkillCards'
import { Seo } from '@/components/seo/Seo'
import { Prose } from '@/components/ui/Prose'
import { SECTION_TITLE } from '@/components/ui/styles'
import { useScrollSpy } from '@/hooks/useScrollSpy'
import { cn } from '@/utils/cn'
import { timelineAnchor } from '@/utils/timelineAnchor'
import { yearsSince } from '@/utils/yearsSince'

const TITLE = cn(SECTION_TITLE, 'scroll-mt-24')

export const AboutMe = () => {
  const { t } = useTranslation()
  const experience = t('about.experience', {
    returnObjects: true,
  }) as ExperienceEntry[]
  const education = t('about.education', {
    returnObjects: true,
  }) as EducationEntry[]
  const jobs = experience.map(({ start, role }) => ({
    id: timelineAnchor('work', start),
    label: role,
  }))
  const degrees = education.map(({ start, degree }) => ({
    id: timelineAnchor('study', start),
    label: degree,
  }))
  const activeAnchor = useScrollSpy([...jobs, ...degrees].map(({ id }) => id))
  const index = [
    { id: 'experience', label: t('about.experienceTitle'), entries: jobs },
    { id: 'education', label: t('about.educationTitle'), entries: degrees },
    { id: 'skills', label: t('about.skillsTitle') },
  ]

  return (
    <>
      <Seo title={t('about.title')} description={t('about.subtitle')} />
      <AboutIntro years={yearsSince(experience.map(({ start }) => start))} />

      {/* The index keeps the photo's column, down to the last degree. */}
      <div className="mt-12 lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-x-7 xl:grid-cols-[minmax(0,1fr)_17rem]">
        <Prose>
          <h2 id="experience" className={TITLE}>
            {t('about.experienceTitle')}
          </h2>
          <ExperienceTimeline
            entries={experience}
            activeAnchor={activeAnchor}
          />
          <h2 id="education" className={cn(TITLE, 'mt-10')}>
            {t('about.educationTitle')}
          </h2>
          <EducationTimeline entries={education} activeAnchor={activeAnchor} />
        </Prose>
        <AboutIndex groups={index} activeAnchor={activeAnchor} />
      </div>

      <h2 id="skills" className={cn(TITLE, 'mt-10')}>
        {t('about.skillsTitle')}
      </h2>
      <SkillCards />
    </>
  )
}
