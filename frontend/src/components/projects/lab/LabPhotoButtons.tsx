import { type ChangeEvent, useRef } from 'react'

import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { safeMediaUrl } from '@/utils/safeUrl'

interface LabPhotoButtonsProps {
  /** Photo for visitors without one at hand. */
  example: string
  disabled: boolean
  onPhoto: (photo: Blob) => void
}

/** The photo to give the model: a file of the visitor's, or the example. */
export const LabPhotoButtons = ({
  example,
  disabled,
  onPhoto,
}: LabPhotoButtonsProps) => {
  const { t } = useTranslation()
  const fileInput = useRef<HTMLInputElement>(null)

  const onFile = ({ target }: ChangeEvent<HTMLInputElement>) => {
    const file = target.files?.[0]
    if (file) onPhoto(file)
    // Cleared so that the same file can be chosen again.
    target.value = ''
  }

  const onExample = async () => {
    const response = await fetch(safeMediaUrl(example) ?? '').catch(() => null)
    // An unreadable example fails in the worker, like an unreadable file.
    onPhoto(response?.ok ? await response.blob() : new Blob())
  }

  return (
    <div className="flex flex-wrap gap-3">
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        aria-label={t('projects.lab.tryIt.choose')}
        onChange={onFile}
        className="hidden"
      />
      <Button
        type="button"
        size="lg"
        disabled={disabled}
        onClick={() => fileInput.current?.click()}
      >
        {t('projects.lab.tryIt.choose')}
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="lg"
        disabled={disabled}
        onClick={() => void onExample()}
      >
        {t('projects.lab.tryIt.example')}
      </Button>
    </div>
  )
}
