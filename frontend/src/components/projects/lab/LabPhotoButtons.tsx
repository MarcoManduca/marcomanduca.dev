import { type ChangeEvent, useRef } from 'react'

import { useTranslation } from 'react-i18next'

import { ACTION, OUTLINE, PRIMARY } from '@/components/projects/detail/styles'
import { cn } from '@/utils/cn'
import { safeMediaUrl } from '@/utils/safeUrl'

const BUTTON = cn(ACTION, 'disabled:cursor-not-allowed disabled:opacity-50')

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
      <button
        type="button"
        disabled={disabled}
        onClick={() => fileInput.current?.click()}
        className={cn(BUTTON, PRIMARY)}
      >
        {t('projects.lab.tryIt.choose')}
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => void onExample()}
        className={cn(BUTTON, OUTLINE)}
      >
        {t('projects.lab.tryIt.example')}
      </button>
    </div>
  )
}
