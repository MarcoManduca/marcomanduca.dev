import { http, HttpResponse } from 'msw'

import { server } from '@/test/mocks/server'

import { downloadBytes } from './downloadBytes'
import { gunzip } from './gunzip'

const URL = 'http://localhost/media/models/model.onnx'
const BYTES = new Uint8Array([1, 2, 3, 4])

describe('downloadBytes', () => {
  it('returns the file and reports the bytes received', async () => {
    server.use(http.get(URL, () => HttpResponse.arrayBuffer(BYTES.buffer)))
    const onProgress = vi.fn()

    const bytes = await downloadBytes(URL, onProgress)

    expect([...bytes]).toEqual([1, 2, 3, 4])
    expect(onProgress).toHaveBeenLastCalledWith(4)
  })

  it('fails on an error answer', async () => {
    server.use(http.get(URL, () => new HttpResponse(null, { status: 404 })))

    await expect(downloadBytes(URL, vi.fn())).rejects.toThrow('HTTP 404')
  })
})

describe('gunzip', () => {
  it('decompresses gzipped bytes', async () => {
    const gzipped = new Response(BYTES).body!.pipeThrough(
      new CompressionStream('gzip'),
    )
    const compressed = await new Response(gzipped).arrayBuffer()

    const bytes = await gunzip(new Uint8Array(compressed))

    expect([...bytes]).toEqual([1, 2, 3, 4])
  })

  it('leaves other bytes alone', async () => {
    expect(await gunzip(BYTES)).toBe(BYTES)
  })
})
