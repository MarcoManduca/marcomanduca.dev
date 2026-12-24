import { useTranslation } from 'react-i18next'

import { Prose } from '@/components/ui/Prose'

import { AboutPortrait } from './AboutPortrait'
import { DownloadCvButton } from './DownloadCvButton'

interface AboutIntroProps {
  /** Years of experience, told in the bio. */
  years: number
}

/**
 * Title, photo, bio and CV. One photo, three placements. Phones: a row of its
 * own, full width like the Home card, between the title and the bio. From
 * `sm`: floated into the bio, the text wrapping around it. From `lg`: its own
 * column, a portrait beside both the title and the bio.
 */
export const AboutIntro = ({ years }: AboutIntroProps) => {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-6 sm:flow-root lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:grid-rows-[auto_1fr] lg:gap-x-7 lg:[grid-template-areas:'title_photo'_'bio_photo'] xl:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="[grid-area:title]">
        <h1 className="text-3xl font-bold text-heading">{t('about.title')}</h1>
        <p className="mt-2 text-muted">{t('about.subtitle')}</p>
      </div>
      <AboutPortrait className="w-full max-w-105 self-center [grid-area:photo] sm:float-right sm:mb-3 sm:ml-4 sm:mt-6 sm:w-48 lg:float-none lg:m-0 lg:w-full lg:self-start" />
      <div className="[grid-area:bio] sm:mt-6 lg:mt-0">
        <Prose className="leading-relaxed">
          <p>{t('about.bio', { years })}</p>
        </Prose>
        <div className="mt-6">
          <DownloadCvButton />
        </div>
      </div>
    </div>
  )
}
