import { useTranslation } from 'react-i18next'

import { DownloadCvButton } from '@/components/about/DownloadCvButton'
import { buttonStyles } from '@/components/ui/buttonStyles'
import { LocaleLink } from '@/components/ui/LocaleLink'
import profile from '@/data/profile.json'
import { cn } from '@/utils/cn'

const SHORTCUT = cn(buttonStyles({ variant: 'secondary' }), 'sm:flex-auto')

/**
 * The shortcuts a recruiter looks for first, under the character card: the
 * CV, LinkedIn and the contact form. One row where the column is wide enough
 * (from `sm`, and from `xl` beside the quest log), stacked in the narrower
 * `lg` column, CV over the two links on phones.
 */
export const HeroActions = () => {
  const { t } = useTranslation()

  return (
    <section
      aria-label={t('home.hero.label')}
      className="mx-auto grid w-full max-w-[420px] grid-cols-2 gap-3 sm:flex lg:flex-col xl:flex-row"
    >
      <div className="col-span-2 sm:flex-auto">
        <DownloadCvButton className="w-full" />
      </div>
      <a
        href={profile.links.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        className={SHORTCUT}
      >
        LinkedIn ↗
      </a>
      <LocaleLink to="/contacts" className={SHORTCUT}>
        {t('home.hero.contact')}
      </LocaleLink>
    </section>
  )
}
