import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { renderWithProviders } from '@/test/utils'
import type { InferenceRequest, InferenceResponse } from '@/types'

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

const INFERENCE = { model_url: '/media/models/model.onnx', download_mb: 40 }
const PREDICTION: InferenceResponse = {
  type: 'prediction',
  prediction: {
    photo: new Blob(['photo']),
    predicted: new Blob(['predicted']),
    uncertainty: new Blob(['uncertainty']),
    milliseconds: 720,
  },
}

const button = (name: string) => screen.getByRole('button', { name })

const renderLoaded = async () => {
  const view = renderWithProviders(
    <LabTryIt inference={INFERENCE} example="/images/gt01.webp" />,
  )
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
    renderWithProviders(
      <LabTryIt inference={INFERENCE} example="/images/gt01.webp" />,
    )
    expect(screen.getByText(/downloads about 40 MB/)).toBeInTheDocument()

    await userEvent.click(button('Load the model'))
    FakeWorker.last.answer({ type: 'progress', received: 10_000_000 })

    expect(FakeWorker.last.postMessage).toHaveBeenCalledWith({
      type: 'load',
      modelUrl: '/media/models/model.onnx',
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

  it('warns that the processor is slow', async () => {
    renderWithProviders(
      <LabTryIt inference={INFERENCE} example="/images/gt01.webp" />,
    )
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
    renderWithProviders(
      <LabTryIt inference={INFERENCE} example="/images/gt01.webp" />,
    )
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
