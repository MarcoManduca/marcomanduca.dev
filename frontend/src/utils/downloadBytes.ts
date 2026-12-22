/**
 * Download a file into memory, reporting the bytes received so far.
 *
 * @throws When the answer is not a success.
 */
export const downloadBytes = async (
  url: string,
  onProgress: (received: number) => void,
): Promise<Uint8Array<ArrayBuffer>> => {
  const response = await fetch(url)
  if (!response.ok || !response.body) {
    throw new Error(`Download failed: HTTP ${response.status}`)
  }
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let received = 0
  const reader = response.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    received += value.length
    onProgress(received)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}
