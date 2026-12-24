import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { renderWithProviders } from '@/test/utils'
import type {
  InferenceRequest,
  InferenceResponse,
  LabInference,
  LabModel,
} from '@/types'

import { LabTryIt } from './LabTryIt'

/** Stands in for the inference worker: the test plays the model. */
class FakeWorker {
  static last: FakeWorker
  onmessage: ((event: { data: InferenceResponse }) => void) | null = null
  onerror: (() => void) | null = null
  postMessage = vi.fn<(request: InferenceRequest) => void>()
  terminate = vi.fn()

  constructor() {
    FakeWorker.last = this
  }

  answer(data: InferenceResponse) {
    act(() => this.onmessage?.({ data }))
  }
}

const labModel = (name: string, uncertainty: boolean): LabModel => ({
  name,
  model_url: `/media/models/${name}.onnx`,
  download_mb: 40,
  uncertainty,
  description: { en: `About ${name}.`, it: `Su ${name}.` },
})

const INFERENCE = { models: [labModel('resunet_nll', true)] }
const TWO_MODELS = { models: [...INFERENCE.models, labModel('unet', false)] }
const PREDICTION = {
  type: 'prediction',
  prediction: {
    photo: new Blob(['photo']),
    predicted: new Blob(['predicted']),
    uncertainty: new Blob(['uncertainty']),
    milliseconds: 720,
  },
} satisfies InferenceResponse

const button = (name: string) => screen.getByRole('button', { name })

const renderTryIt = (inference: LabInference = INFERENCE) =>
  renderWithProviders(
    <LabTryIt inference={inference} example="/images/gt01.webp" />,
  )

const renderLoaded = async (inference?: LabInference) => {
  const view = renderTryIt(inference)
  await userEvent.click(button('Load the model'))
  FakeWorker.last.answer({ type: 'ready', backend: 'webgpu' })
  return view
}

const choosePhoto = async () => {
  const photo = new File(['x'], 'painting.png', { type: 'image/png' })
  await userEvent.upload(
    screen.getByLabelText('Choose a photo', { selector: 'input' }),
    photo,
  )
  return photo
}

describe('LabTryIt', () => {
  beforeEach(() => {
    vi.stubGlobal('Worker', FakeWorker)
    let count = 0
    URL.createObjectURL = vi.fn(() => `blob:image-${(count += 1)}`)
    URL.revokeObjectURL = vi.fn()
  })

  afterEach(() => vi.unstubAllGlobals())

  it('downloads the model only on request, showing the progress', async () => {
    renderTryIt()
    expect(screen.getByText(/downloads about 40 MB/)).toBeInTheDocument()

    await userEvent.click(button('Load the model'))
    FakeWorker.last.answer({ type: 'progress', received: 10_000_000 })

    expect(FakeWorker.last.postMessage).toHaveBeenCalledWith({
      type: 'load',
      modelUrl: '/media/models/resunet_nll.onnx',
    })
    expect(screen.getByText('Loading the model: 25%')).toBeInTheDocument()
  })

  it('shows what the model makes of a chosen photo', async () => {
    await renderLoaded()

    const photo = await choosePhoto()
    expect(FakeWorker.last.postMessage).toHaveBeenLastCalledWith({
      type: 'predict',
      photo,
    })
    expect(button('Choose a photo')).toBeDisabled()
    FakeWorker.last.answer(PREDICTION)

    expect(
      screen.getByText('Predicted in 0.7 s on your graphics card.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /infrared the model expects/ }),
    ).toHaveAttribute('src', 'blob:image-2')
    await userEvent.click(button('Uncertainty'))
    expect(
      screen.getByRole('img', { name: /how unsure the model is/ }),
    ).toHaveAttribute('src', 'blob:image-3')
  })

  it('has no choice to offer with a single model', () => {
    renderTryIt()

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.getByText(/About resunet_nll/)).toBeInTheDocument()
  })

  it('groups the models by what they give back and describes the chosen one', async () => {
    renderTryIt(TWO_MODELS)
    const groups = screen.getAllByRole('group', { name: /^Infrared/ })
    expect(groups.map((group) => group.getAttribute('label'))).toEqual([
      'Infrared and uncertainty',
      'Infrared only',
    ])
    expect(within(groups[1]).getByRole('option')).toHaveTextContent('unet')

    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Model' }),
      'unet',
    )

    expect(screen.getByText(/About unet\./)).toBeInTheDocument()
  })

  it('tries another model on the same photo, freeing the first', async () => {
    await renderLoaded(TWO_MODELS)
    const photo = await choosePhoto()
    FakeWorker.last.answer(PREDICTION)
    const first = FakeWorker.last

    await userEvent.selectOptions(screen.getByRole('combobox'), 'unet')
    expect(first.terminate).toHaveBeenCalled()
    expect(screen.queryByText(/^Predicted in/)).not.toBeInTheDocument()

    await userEvent.click(button('Load the model'))
    FakeWorker.last.answer({ type: 'ready', backend: 'webgpu' })

    expect(FakeWorker.last.postMessage.mock.calls).toEqual([
      [{ type: 'load', modelUrl: '/media/models/unet.onnx' }],
      [{ type: 'predict', photo }],
    ])
  })

  it('shows only the infrared of a model without uncertainty', async () => {
    await renderLoaded(TWO_MODELS)
    await choosePhoto()
    FakeWorker.last.answer({
      ...PREDICTION,
      prediction: { ...PREDICTION.prediction, uncertainty: null },
    })

    expect(
      screen.getByRole('img', { name: /infrared the model expects/ }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Uncertainty' }),
    ).not.toBeInTheDocument()
  })

  it('warns that the processor is slow', async () => {
    renderTryIt()
    await userEvent.click(button('Load the model'))
    FakeWorker.last.answer({ type: 'ready', backend: 'wasm' })

    expect(screen.getByText(/Without WebGPU/)).toBeInTheDocument()
  })

  it('offers another try after an unreadable photo', async () => {
    await renderLoaded()
    await choosePhoto()

    FakeWorker.last.answer({ type: 'error', reason: 'photo' })

    expect(screen.getByRole('alert')).toHaveTextContent('cannot be read')
    expect(button('Choose a photo')).toBeEnabled()
  })

  it('can load again when the worker does not start', async () => {
    renderTryIt()
    await userEvent.click(button('Load the model'))

    act(() => FakeWorker.last.onerror?.())

    expect(screen.getByRole('alert')).toHaveTextContent('could not be loaded')
    expect(button('Load the model')).toBeEnabled()
  })

  it('frees the model and the images when it leaves the page', async () => {
    const { unmount } = await renderLoaded()
    await choosePhoto()
    FakeWorker.last.answer(PREDICTION)

    unmount()

    expect(FakeWorker.last.terminate).toHaveBeenCalled()
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(3)
  })
})
