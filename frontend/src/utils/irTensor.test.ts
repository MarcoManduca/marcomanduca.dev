import { centreCrop, fromModelOutput, toModelInput } from './irTensor'

describe('centreCrop', () => {
  it('cuts the sides of a wide photo and the ends of a tall one', () => {
    expect(centreCrop(1000, 300)).toEqual({
      x: 300,
      y: 0,
      width: 400,
      height: 300,
    })
    expect(centreCrop(400, 900)).toEqual({
      x: 0,
      y: 300,
      width: 400,
      height: 300,
    })
  })
})

describe('toModelInput', () => {
  it('drops the alpha channel and scales the colours to 0-1', () => {
    const input = toModelInput(
      new Uint8ClampedArray([255, 0, 51, 255, 0, 255, 0, 9]),
    )

    expect([...input].map((value) => Number(value.toFixed(2)))).toEqual([
      1, 0, 0.2, 0, 1, 0,
    ])
  })
})

describe('fromModelOutput', () => {
  it('turns the expected infrared into opaque greys, up to white', () => {
    // 0.8 is the white point, like in the lab's ready-made samples.
    const { predicted } = fromModelOutput(
      new Float32Array([0, 0, 0.8, 0, 0.8, 0]),
      2,
    )

    expect([...predicted]).toEqual([
      ...[0, 0, 0, 255],
      ...[255, 255, 255, 255],
      ...[255, 255, 255, 255],
    ])
  })

  it('shows the least certain pixels as the brightest', () => {
    // Log scales: e^0 = 1 is the reference for white, ln(0.5) half of it.
    const { uncertainty } = fromModelOutput(
      new Float32Array([0, Math.log(0.5), 0, 0, 0, 0]),
      2,
    )

    expect(uncertainty![0]).toBe(128)
    expect(uncertainty![4]).toBe(255)
  })

  it('survives log scales out of range', () => {
    const { uncertainty } = fromModelOutput(
      new Float32Array([0, 999, 0, -999]),
      2,
    )

    expect([...uncertainty!].every(Number.isFinite)).toBe(true)
  })

  it('has no uncertainty when the model only gives the infrared', () => {
    const images = fromModelOutput(new Float32Array([0, 0.8, 0.8]), 1)

    expect([...images.predicted.slice(0, 8)]).toEqual([
      ...[0, 0, 0, 255],
      ...[255, 255, 255, 255],
    ])
    expect(images.uncertainty).toBeNull()
  })
})
