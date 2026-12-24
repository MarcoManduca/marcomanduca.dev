import { useState } from 'react'

import type { PredictionImages } from '@/hooks/useInfraredModel'
import type { LabSample } from '@/types'
import en from '@/i18n/locales/en.json'
import it from '@/i18n/locales/it.json'

import { LabLayerPicker } from './LabLayerPicker'
import { LabStage } from './LabStage'

type CopyKey = Exclude<keyof typeof en.projects.lab.tryIt, 'errors'>

/** The lab's components take bilingual texts, as the API stores them. */
const text = (key: CopyKey) => ({
  en: en.projects.lab.tryIt[key],
  it: it.projects.lab.tryIt[key],
})

const toSample = (images: PredictionImages): LabSample => ({
  id: 'own',
  label: text('photo'),
  base: { src: images.photo, alt: text('photoAlt'), caption: text('photo') },
  layers: [
    {
      id: 'predicted',
      label: text('predicted'),
      src: images.predicted,
      alt: text('predictedAlt'),
      description: text('predictedText'),
    },
    ...(images.uncertainty
      ? [
          {
            id: 'uncertainty',
            label: text('uncertainty'),
            src: images.uncertainty,
            alt: text('uncertaintyAlt'),
            description: text('uncertaintyText'),
          },
        ]
      : []),
  ],
})

interface LabPredictionProps {
  images: PredictionImages
}

/** What the model made of the visitor's photo, on the lab's own stage. */
export const LabPrediction = ({ images }: LabPredictionProps) => {
  const sample = toSample(images)
  const [layerId, setLayerId] = useState(sample.layers[0].id)
  const [split, setSplit] = useState(50)
  const layer = sample.layers.find(({ id }) => id === layerId)!

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <LabStage
        sample={sample}
        layer={layer}
        split={split}
        onSplit={setSplit}
      />
      <LabLayerPicker
        layers={sample.layers}
        selected={layer}
        onSelect={setLayerId}
      />
    </div>
  )
}
