/**
 * Pixels to tensors and back for the lab's RGB → IR model
 * (tools/lab-model): `[1, 384, 512, 3]` colours in, `[1, 384, 512, 2]` out,
 * the expected infrared (0–1) and the log of its Laplace scale.
 */

export const MODEL_WIDTH = 512
export const MODEL_HEIGHT = 384

/** Range the model's log scale is trained in. */
const LOG_SCALE_LIMIT = 6
/** Share of the pixels the brightest shade starts after: outliers saturate. */
const WHITE_POINT = 0.99
const OPAQUE = 255

export interface CropBox {
  x: number
  y: number
  width: number
  height: number
}

/** The largest centred box of a photo with the model's proportions. */
export const centreCrop = (width: number, height: number): CropBox => {
  const scale = Math.min(width / MODEL_WIDTH, height / MODEL_HEIGHT)
  const cropWidth = MODEL_WIDTH * scale
  const cropHeight = MODEL_HEIGHT * scale
  return {
    x: (width - cropWidth) / 2,
    y: (height - cropHeight) / 2,
    width: cropWidth,
    height: cropHeight,
  }
}

/** RGBA bytes to RGB floats between 0 and 1. */
export const toModelInput = (rgba: Uint8ClampedArray): Float32Array => {
  const pixels = rgba.length / 4
  const input = new Float32Array(pixels * 3)
  for (let pixel = 0; pixel < pixels; pixel += 1) {
    for (let channel = 0; channel < 3; channel += 1) {
      input[pixel * 3 + channel] = rgba[pixel * 4 + channel] / 255
    }
  }
  return input
}

const toGreyscale = (values: Float32Array): Uint8ClampedArray<ArrayBuffer> => {
  const rgba = new Uint8ClampedArray(values.length * 4)
  values.forEach((value, pixel) => {
    rgba.fill(value * 255, pixel * 4, pixel * 4 + 3)
    rgba[pixel * 4 + 3] = OPAQUE
  })
  return rgba
}

/** Scale values so that the white point becomes 1. */
const normalise = (values: Float32Array): Float32Array => {
  const sorted = values.slice().sort()
  const white = sorted[Math.floor((sorted.length - 1) * WHITE_POINT)]
  return white > 0 ? values.map((value) => value / white) : values
}

/** The model's output as two greyscale images (RGBA bytes). */
export const fromModelOutput = (output: Float32Array) => {
  const pixels = output.length / 2
  const infrared = new Float32Array(pixels)
  const scale = new Float32Array(pixels)
  for (let pixel = 0; pixel < pixels; pixel += 1) {
    infrared[pixel] = output[pixel * 2]
    const logScale = output[pixel * 2 + 1]
    scale[pixel] = Math.exp(
      Math.min(LOG_SCALE_LIMIT, Math.max(-LOG_SCALE_LIMIT, logScale)),
    )
  }
  return {
    predicted: toGreyscale(infrared),
    uncertainty: toGreyscale(normalise(scale)),
  }
}
