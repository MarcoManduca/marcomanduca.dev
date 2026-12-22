import { useId } from 'react'

import { useTranslation } from 'react-i18next'

import { ACTION, PRIMARY } from '@/components/projects/detail/styles'
import { useInfraredModel } from '@/hooks/useInfraredModel'
import { useLanguage } from '@/hooks/useLanguage'
import type { LabInference } from '@/types'
import { cn } from '@/utils/cn'

import { LabPhotoButtons } from './LabPhotoButtons'
import { LabPrediction } from './LabPrediction'
import { LabProgress } from './LabProgress'

interface LabTryItProps {
  inference: LabInference
  /** Photo for visitors without one at hand. */
  example: string
}

/**
 * Runs the lab's model on the visitor's own photo, in the browser. The
 * download only starts on request: it weighs more than the whole site.
 */
export const LabTryIt = ({ inference, example }: LabTryItProps) => {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const titleId = useId()
  const { status, received, backend, images, error, load, predict } =
    useInfraredModel(inference.model_url)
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
    <div
      role="group"
      aria-labelledby={titleId}
      className="flex flex-col gap-5 rounded-[20px] bg-surface p-4 sm:p-6"
    >
      <div className="flex flex-col gap-1.5">
        <h3
          id={titleId}
          className="text-2xl font-extrabold uppercase leading-none text-heading"
        >
          {copy('title')}
        </h3>
        <p className="text-body">
          {copy('intro', { size: inference.download_mb })}
        </p>
      </div>
      {status === 'idle' && (
        <button
          type="button"
          onClick={load}
          className={cn(ACTION, PRIMARY, 'self-start')}
        >
          {copy('load')}
        </button>
      )}
      {status === 'loading' && (
        <LabProgress received={received} totalMb={inference.download_mb} />
      )}
      {(status === 'ready' || running) && (
        <LabPhotoButtons
          example={example}
          disabled={running}
          onPhoto={predict}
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
    </div>
  )
}
