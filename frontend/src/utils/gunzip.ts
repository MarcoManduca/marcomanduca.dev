/** First two bytes of every gzip file. */
const GZIP_MAGIC = [0x1f, 0x8b]

/**
 * Decompress gzipped bytes; anything else is returned as it is. The content
 * decides, not the file name: the dev server sends the plain file, and a
 * server may already have decoded it on the way (`Content-Encoding`).
 */
export const gunzip = async (
  bytes: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> => {
  if (!GZIP_MAGIC.every((byte, index) => bytes[index] === byte)) return bytes
  const stream = new Response(bytes).body!.pipeThrough(
    new DecompressionStream('gzip'),
  )
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
