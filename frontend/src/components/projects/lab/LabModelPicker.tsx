import { useTranslation } from 'react-i18next'

import { Select } from '@/components/ui/Select'
import { useLanguage } from '@/hooks/useLanguage'
import type { LabModel } from '@/types'

interface LabModelPickerProps {
  models: LabModel[]
  selected: LabModel
  onSelect: (name: string) => void
}

/** The model to try, grouped by what it gives back, and what it is. */
export const LabModelPicker = ({
  models,
  selected,
  onSelect,
}: LabModelPickerProps) => {
  const { t } = useTranslation()
  const { localize } = useLanguage()

  const group = (key: string, uncertainty: boolean) => ({
    label: t(`projects.lab.tryIt.${key}`),
    options: models
      .filter((model) => model.uncertainty === uncertainty)
      .map(({ name }) => ({ value: name, label: name })),
  })

  return (
    <div className="flex flex-col gap-2.5">
      {models.length > 1 && (
        <Select
          label={t('projects.lab.model')}
          value={selected.name}
          onChange={({ target }) => onSelect(target.value)}
          options={[
            group('withUncertainty', true),
            group('infraredOnly', false),
          ].filter(({ options }) => options.length > 0)}
          className="min-h-11 bg-background font-mono text-base sm:max-w-md"
        />
      )}
      <p aria-live="polite" className="text-body">
        {selected.description && `${localize(selected.description)} `}
        <span className="text-muted">
          {t('projects.lab.tryIt.size', { size: selected.download_mb })}
        </span>
      </p>
    </div>
  )
}
