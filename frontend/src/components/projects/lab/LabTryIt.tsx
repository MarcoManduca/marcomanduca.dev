import { useId, useState } from 'react'

import { useTranslation } from 'react-i18next'

import { LAB_TRY_ID } from '@/components/projects/detail/styles'
import type { LabInference } from '@/types'

import { LabModelPicker } from './LabModelPicker'
import { LabModelRun } from './LabModelRun'

interface LabTryItProps {
  inference: LabInference
  /** Photo for visitors without one at hand. */
  example: string
}

/**
 * Runs the lab's models on the visitor's own photo, in the browser. The
 * photo stays when the model changes, to compare them on the same painting.
 */
export const LabTryIt = ({ inference, example }: LabTryItProps) => {
  const { t } = useTranslation()
  const titleId = useId()
  const { models } = inference
  const [name, setName] = useState(models[0].name)
  const [photo, setPhoto] = useState<Blob | null>(null)
  const model = models.find((item) => item.name === name) ?? models[0]

  return (
    <div
      id={LAB_TRY_ID}
      role="group"
      aria-labelledby={titleId}
      className="flex scroll-mt-24 flex-col gap-5 rounded-[20px] bg-surface p-4 sm:p-6"
    >
      <div className="flex flex-col gap-1.5">
        <h3
          id={titleId}
          className="text-2xl font-extrabold uppercase leading-none text-heading"
        >
          {t('projects.lab.tryIt.title')}
        </h3>
        <p className="text-body">
          {t('projects.lab.tryIt.intro', { count: models.length })}
        </p>
      </div>
      <LabModelPicker models={models} selected={model} onSelect={setName} />
      {/* A new model starts afresh: the one before is freed from memory. */}
      <LabModelRun
        key={model.name}
        model={model}
        example={example}
        photo={photo}
        onPhoto={setPhoto}
      />
    </div>
  )
}
