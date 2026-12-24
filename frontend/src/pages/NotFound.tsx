import { useTranslation } from 'react-i18next'

import { Seo } from '@/components/seo/Seo'
import { buttonStyles } from '@/components/ui/buttonStyles'
import { LocaleLink } from '@/components/ui/LocaleLink'

export const NotFound = () => {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <Seo
        title={t('notFound.title')}
        description={t('notFound.message')}
        noindex
      />
      <h1 className="text-8xl font-extrabold text-accent">
        {t('notFound.title')}
      </h1>
      <p className="text-muted">{t('notFound.message')}</p>
      <LocaleLink to="/" className={buttonStyles()}>
        {t('notFound.backHome')}
      </LocaleLink>
    </div>
  )
}
