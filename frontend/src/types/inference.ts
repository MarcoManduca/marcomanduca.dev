/** Messages between the lab and its inference worker. */

/** Where the model runs: the graphics card, or the processor. */
export type InferenceBackend = 'webgpu' | 'wasm'

export type InferenceRequest =
  { type: 'load'; modelUrl: string } | { type: 'predict'; photo: Blob }

/** One run of the model, as images cropped to its proportions. */
export interface Prediction {
  photo: Blob
  predicted: Blob
  /** Only from the models that estimate it. */
  uncertainty: Blob | null
  milliseconds: number
}

export type InferenceResponse =
  | { type: 'progress'; received: number }
  | { type: 'ready'; backend: InferenceBackend }
  | { type: 'prediction'; prediction: Prediction }
  | { type: 'error'; reason: InferenceError }

/** What failed: getting the model ready, reading the photo, or running. */
export type InferenceError = 'load' | 'photo' | 'run'
