import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { useInfraredModel } from '@/hooks/useInfraredModel'
import { useLanguage } from '@/hooks/useLanguage'
import type { LabModel } from '@/types'

import { LabPhotoButtons } from './LabPhotoButtons'
import { LabPrediction } from './LabPrediction'
import { LabProgress } from './LabProgress'

interface LabModelRunProps {
  model: LabModel
  /** Photo for visitors without one at hand. */
  example: string
  /** Photo another model has already seen: this one starts from it. */
  photo: Blob | null
  onPhoto: (photo: Blob) => void
}

/**
 * One model, from its download to what it makes of a photo. The download
 * only starts on request: it weighs more than the whole site.
 */
export const LabModelRun = ({
  model,
  example,
  photo,
  onPhoto,
}: LabModelRunProps) => {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { status, received, backend, images, error, load, predict } =
    useInfraredModel(model.model_url)
  const running = status === 'running'
  const copy = (key: string, options: Record<string, unknown> = {}) =>
    t(`projects.lab.tryIt.${key}`, options)

  const message = () => {
    if (running) return copy('running')
    if (status !== 'ready' || error) return ''
    if (!images) return copy('ready')
    return copy('done', {
      seconds: (images.milliseconds / 1000).toLocaleString(language, {
        maximumFractionDigits: 1,
      }),
      backend: copy(backend ?? 'wasm'),
    })
  }

  return (
    <>
      {status === 'idle' && (
        <Button
          type="button"
          size="lg"
          onClick={() => load(photo)}
          className="self-start"
        >
          {copy('load')}
        </Button>
      )}
      {status === 'loading' && (
        <LabProgress received={received} totalMb={model.download_mb} />
      )}
      {(status === 'ready' || running) && (
        <LabPhotoButtons
          example={example}
          disabled={running}
          onPhoto={(chosen) => {
            onPhoto(chosen)
            predict(chosen)
          }}
        />
      )}
      {backend === 'wasm' && (
        <p className="text-sm text-muted">{copy('slow')}</p>
      )}
      <p role="status" className="text-sm text-muted empty:hidden">
        {message()}
      </p>
      {error && (
        <p role="alert" className="text-danger">
          {copy(`errors.${error}`)}
        </p>
      )}
      {images && <LabPrediction images={images} />}
    </>
  )
}
