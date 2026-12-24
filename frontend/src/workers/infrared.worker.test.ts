import { http, HttpResponse } from 'msw'

import { server } from '@/test/mocks/server'
import type { InferenceRequest, InferenceResponse } from '@/types/inference'
import { MODEL_HEIGHT, MODEL_WIDTH } from '@/utils/irTensor'

const RUNTIME_URL = 'http://localhost/ort.wasm'
const MODEL_URL = 'http://localhost/media/models/model.onnx'
const PIXELS = MODEL_WIDTH * MODEL_HEIGHT

const runtime = vi.hoisted(() => ({
  create: vi.fn(),
  run: vi.fn(),
  env: { wasm: {} as { numThreads?: number; wasmBinary?: Uint8Array } },
}))

vi.mock('onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?gzip', () => ({
  default: 'http://localhost/ort.wasm',
}))
vi.mock('onnxruntime-web/webgpu', () => ({
  env: runtime.env,
  InferenceSession: { create: runtime.create },
  Tensor: class {
    constructor(
      readonly type: string,
      readonly data: Float32Array,
      readonly dims: number[],
    ) {}
  },
}))

const SESSION = { inputNames: ['rgb'], outputNames: ['ir'], run: runtime.run }
const drawImage = vi.fn()

/** Enough of a canvas for the worker: jsdom draws nothing. */
class FakeCanvas {
  getContext() {
    return {
      canvas: { convertToBlob: async () => new Blob(['image']) },
      drawImage,
      putImageData: vi.fn(),
      getImageData: () => ({ data: new Uint8ClampedArray(PIXELS * 4) }),
    }
  }
}

/** A model's answer: the infrared, plus the uncertainty with 2 channels. */
const output = (channels: number) => ({
  ir: {
    dims: [1, MODEL_HEIGHT, MODEL_WIDTH, channels],
    getData: async () => new Float32Array(PIXELS * channels),
  },
})

const sent = vi.fn<(message: InferenceResponse) => void>()

/** What the worker sent, but for the progress of the download. */
const answers = () =>
  sent.mock.calls
    .map(([message]) => message)
    .filter(({ type }) => type !== 'progress')

/** Send a request to the worker and wait until it has dealt with it. */
const ask = (data: InferenceRequest) =>
  self.onmessage!({ data } as MessageEvent<InferenceRequest>) as unknown

const LOAD: InferenceRequest = { type: 'load', modelUrl: MODEL_URL }
const PREDICT: InferenceRequest = { type: 'predict', photo: new Blob(['jpg']) }

const stubGraphicsAdapter = (adapter: object | null) =>
  vi.stubGlobal('navigator', { gpu: { requestAdapter: async () => adapter } })

describe('infrared worker', () => {
  beforeEach(async () => {
    vi.stubGlobal('postMessage', sent)
    vi.stubGlobal('OffscreenCanvas', FakeCanvas)
    vi.stubGlobal('ImageData', class {})
    vi.stubGlobal('createImageBitmap', async () => ({
      width: 1000,
      height: 300,
      close: vi.fn(),
    }))
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    runtime.create.mockResolvedValue(SESSION)
    runtime.run.mockResolvedValue(output(2))
    server.use(
      http.get(RUNTIME_URL, () =>
        HttpResponse.arrayBuffer(new Uint8Array([1, 2]).buffer),
      ),
      http.get(MODEL_URL, () =>
        HttpResponse.arrayBuffer(new Uint8Array([3, 4, 5]).buffer),
      ),
    )
    // A fresh worker each time: it keeps its session between messages.
    vi.resetModules()
    await import('./infrared.worker')
  })

  afterEach(() => {
    self.onmessage = null
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.clearAllMocks()
  })

  it('downloads the runtime and the model as one progress', async () => {
    await ask(LOAD)

    expect(sent).toHaveBeenCalledWith({ type: 'progress', received: 5 })
    expect(runtime.env.wasm.wasmBinary).toEqual(new Uint8Array([1, 2]))
    expect(runtime.create.mock.calls[0][0]).toEqual(new Uint8Array([3, 4, 5]))
  })

  it.each([
    ['the graphics card when there is one', {}, 'webgpu'],
    ['the processor otherwise', null, 'wasm'],
  ])('runs on %s', async (_, adapter, backend) => {
    stubGraphicsAdapter(adapter)

    await ask(LOAD)

    expect(runtime.create).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
      executionProviders: [backend],
    })
    expect(answers()).toEqual([{ type: 'ready', backend }])
  })

  it('falls back to the processor when the graphics card refuses the model', async () => {
    stubGraphicsAdapter({})
    runtime.create.mockRejectedValueOnce(new Error('unsupported'))

    await ask(LOAD)

    expect(answers()).toEqual([{ type: 'ready', backend: 'wasm' }])
  })

  it('reports a model that cannot be downloaded', async () => {
    server.use(
      http.get(MODEL_URL, () => new HttpResponse(null, { status: 404 })),
    )

    await ask(LOAD)

    expect(answers()).toEqual([{ type: 'error', reason: 'load' }])
  })

  it('predicts from the centre of the photo, cropped to 4:3', async () => {
    await ask(LOAD)
    await ask(PREDICT)

    expect(drawImage).toHaveBeenCalledWith(
      expect.objectContaining({ width: 1000 }),
      ...[300, 0, 400, 300],
      ...[0, 0, MODEL_WIDTH, MODEL_HEIGHT],
    )
    expect(runtime.run.mock.calls[0][0].rgb.dims).toEqual([
      1,
      MODEL_HEIGHT,
      MODEL_WIDTH,
      3,
    ])
    expect(answers().at(-1)).toEqual({
      type: 'prediction',
      prediction: {
        photo: expect.any(Blob),
        predicted: expect.any(Blob),
        uncertainty: expect.any(Blob),
        milliseconds: expect.any(Number),
      },
    })
  })

  it('leaves the uncertainty out when the model has none', async () => {
    runtime.run.mockResolvedValue(output(1))
    await ask(LOAD)
    await ask(PREDICT)

    expect(answers().at(-1)).toMatchObject({
      prediction: { predicted: expect.any(Blob), uncertainty: null },
    })
  })

  it('reports a file that is not an image', async () => {
    vi.stubGlobal('createImageBitmap', () => Promise.reject(new Error('bad')))
    await ask(LOAD)
    await ask(PREDICT)

    expect(answers().at(-1)).toEqual({ type: 'error', reason: 'photo' })
  })

  it('reports a run that fails', async () => {
    runtime.run.mockRejectedValue(new Error('out of memory'))
    await ask(LOAD)
    await ask(PREDICT)

    expect(answers().at(-1)).toEqual({ type: 'error', reason: 'run' })
  })

  it('cannot predict before the model is loaded', async () => {
    await ask(PREDICT)

    expect(answers()).toEqual([{ type: 'error', reason: 'run' }])
  })
})
