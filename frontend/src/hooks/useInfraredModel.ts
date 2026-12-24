import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  InferenceBackend,
  InferenceError,
  InferenceRequest,
  InferenceResponse,
  Prediction,
} from '@/types'

export type InfraredStatus = 'idle' | 'loading' | 'ready' | 'running'

/** The images of a prediction as `blob:` URLs. */
export interface PredictionImages {
  photo: string
  predicted: string
  uncertainty: string | null
  milliseconds: number
}

const toImages = (prediction: Prediction): PredictionImages => ({
  photo: URL.createObjectURL(prediction.photo),
  predicted: URL.createObjectURL(prediction.predicted),
  uncertainty:
    prediction.uncertainty && URL.createObjectURL(prediction.uncertainty),
  milliseconds: prediction.milliseconds,
})

const revoke = ({ photo, predicted, uncertainty }: PredictionImages) =>
  [photo, predicted, uncertainty].forEach(
    (url) => url && URL.revokeObjectURL(url),
  )

/**
 * A model of the lab in a web worker. Nothing is downloaded until `load`; the
 * worker, and the memory of the model, go away with the component.
 */
export const useInfraredModel = (modelUrl: string) => {
  const worker = useRef<Worker | null>(null)
  const [status, setStatus] = useState<InfraredStatus>('idle')
  const [received, setReceived] = useState(0)
  const [backend, setBackend] = useState<InferenceBackend | null>(null)
  const [images, setImages] = useState<PredictionImages | null>(null)
  const [error, setError] = useState<InferenceError | null>(null)

  const stop = useCallback(() => {
    worker.current?.terminate()
    worker.current = null
  }, [])

  useEffect(() => stop, [stop])
  useEffect(() => (images ? () => revoke(images) : undefined), [images])

  const fail = (reason: InferenceError) => {
    setError(reason)
    if (reason === 'load') stop()
    setStatus(reason === 'load' ? 'idle' : 'ready')
  }

  const send = (request: InferenceRequest) =>
    worker.current?.postMessage(request)

  const predict = (photo: Blob) => {
    setError(null)
    setStatus('running')
    send({ type: 'predict', photo })
  }

  const onMessage = (data: InferenceResponse, photo: Blob | null) => {
    switch (data.type) {
      case 'progress':
        setReceived(data.received)
        break
      case 'ready':
        setBackend(data.backend)
        if (photo) predict(photo)
        else setStatus('ready')
        break
      case 'prediction':
        setImages(toImages(data.prediction))
        setStatus('ready')
        break
      case 'error':
        fail(data.reason)
    }
  }

  /** Get the model ready, then run it on the photo when there is one. */
  const load = (photo: Blob | null) => {
    stop()
    setError(null)
    setReceived(0)
    setStatus('loading')
    worker.current = new Worker(
      new URL('../workers/infrared.worker.ts', import.meta.url),
      { type: 'module' },
    )
    worker.current.onmessage = ({ data }: MessageEvent<InferenceResponse>) =>
      onMessage(data, photo)
    // The worker script itself failed to load or to start.
    worker.current.onerror = () => fail('load')
    send({ type: 'load', modelUrl })
  }

  return { status, received, backend, images, error, load, predict }
}
