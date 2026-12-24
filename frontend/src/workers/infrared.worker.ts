/**
 * Runs one of the lab's RGB → IR models off the main thread, on the visitor's
 * device: the photo never leaves the browser. WebGPU when there is a graphics
 * adapter, WebAssembly otherwise.
 */
import * as ort from 'onnxruntime-web/webgpu'
import runtimeUrl from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?gzip'

import type {
  InferenceBackend,
  InferenceError,
  InferenceRequest,
  InferenceResponse,
  Prediction,
} from '@/types/inference'
import { downloadBytes } from '@/utils/downloadBytes'
import { gunzip } from '@/utils/gunzip'
import {
  centreCrop,
  fromModelOutput,
  MODEL_HEIGHT,
  MODEL_WIDTH,
  toModelInput,
} from '@/utils/irTensor'

let session: ort.InferenceSession | null = null

const send = (message: InferenceResponse) => self.postMessage(message)

const hasGraphicsAdapter = async () => {
  const { gpu } = navigator as { gpu?: { requestAdapter(): Promise<unknown> } }
  return Boolean(await gpu?.requestAdapter().catch(() => null))
}

/** Download the runtime and the model together, as one progress. */
const download = async (modelUrl: string) => {
  const received = [0, 0]
  const report = (index: number) => (bytes: number) => {
    received[index] = bytes
    send({ type: 'progress', received: received[0] + received[1] })
  }
  return Promise.all([
    downloadBytes(runtimeUrl, report(0)).then(gunzip),
    downloadBytes(modelUrl, report(1)),
  ])
}

const createSession = async (model: Uint8Array): Promise<InferenceBackend> => {
  if (await hasGraphicsAdapter()) {
    try {
      session = await ort.InferenceSession.create(model, {
        executionProviders: ['webgpu'],
      })
      return 'webgpu'
    } catch {
      // A driver that refuses the model: the processor can still run it.
    }
  }
  session = await ort.InferenceSession.create(model, {
    executionProviders: ['wasm'],
  })
  return 'wasm'
}

const load = async (modelUrl: string) => {
  const [runtime, model] = await download(modelUrl)
  // Threads need a cross-origin isolated page, which this site is not.
  ort.env.wasm.numThreads = 1
  ort.env.wasm.wasmBinary = runtime
  send({ type: 'ready', backend: await createSession(model) })
}

const canvasContext = () =>
  new OffscreenCanvas(MODEL_WIDTH, MODEL_HEIGHT).getContext('2d', {
    willReadFrequently: true,
  })!

/** The photo cropped and scaled to the model's input. */
const drawPhoto = async (photo: Blob) => {
  const bitmap = await createImageBitmap(photo)
  const { x, y, width, height } = centreCrop(bitmap.width, bitmap.height)
  const context = canvasContext()
  context.imageSmoothingQuality = 'high'
  context.drawImage(
    bitmap,
    x,
    y,
    width,
    height,
    0,
    0,
    MODEL_WIDTH,
    MODEL_HEIGHT,
  )
  bitmap.close()
  return context
}

const toImage = (rgba: Uint8ClampedArray<ArrayBuffer>) => {
  const context = canvasContext()
  context.putImageData(new ImageData(rgba, MODEL_WIDTH, MODEL_HEIGHT), 0, 0)
  return context.canvas.convertToBlob()
}

const predict = async (
  context: OffscreenCanvasRenderingContext2D,
): Promise<Prediction> => {
  if (!session) throw new Error('The model is not loaded')
  const { data } = context.getImageData(0, 0, MODEL_WIDTH, MODEL_HEIGHT)
  const input = new ort.Tensor('float32', toModelInput(data), [
    1,
    MODEL_HEIGHT,
    MODEL_WIDTH,
    3,
  ])
  const start = performance.now()
  const outputs = await session.run({ [session.inputNames[0]]: input })
  const output = outputs[session.outputNames[0]]
  const values = (await output.getData()) as Float32Array
  const milliseconds = Math.round(performance.now() - start)
  const images = fromModelOutput(values, output.dims[3])
  const [photo, predicted, uncertainty] = await Promise.all([
    context.canvas.convertToBlob(),
    toImage(images.predicted),
    images.uncertainty && toImage(images.uncertainty),
  ])
  return { photo, predicted, uncertainty, milliseconds }
}

/** Run a step and tell the page which one failed. */
const attempt = async <T>(reason: InferenceError, step: () => Promise<T>) => {
  try {
    return await step()
  } catch (error) {
    console.warn(`Lab inference failed (${reason})`, error)
    send({ type: 'error', reason })
    return null
  }
}

self.onmessage = async ({ data }: MessageEvent<InferenceRequest>) => {
  if (data.type === 'load') {
    await attempt('load', () => load(data.modelUrl))
    return
  }
  const photo = await attempt('photo', () => drawPhoto(data.photo))
  if (!photo) return
  const prediction = await attempt('run', () => predict(photo))
  if (prediction) send({ type: 'prediction', prediction })
}
