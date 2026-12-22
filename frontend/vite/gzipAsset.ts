import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { gzipSync } from 'node:zlib'

import type { Plugin } from 'vite'

const SUFFIX = '?gzip'

/**
 * `import url from 'pkg/file.wasm?gzip'`: the URL of a file, gzipped in the
 * build. CloudFront does not compress files over 10 MB, and the ONNX Runtime
 * binary is 28 MB (7 MB gzipped). The dev server serves the plain file, so
 * readers check the content (src/utils/gunzip.ts), not the name.
 */
export const gzipAsset = (): Plugin => {
  let isBuild = false
  return {
    name: 'gzip-asset',
    enforce: 'pre',
    configResolved(config) {
      isBuild = config.command === 'build'
    },
    async resolveId(source, importer) {
      if (!source.endsWith(SUFFIX)) return null
      const file = source.slice(0, -SUFFIX.length)
      const resolved = await this.resolve(file, importer, { skipSelf: true })
      return resolved && `${resolved.id}${SUFFIX}`
    },
    load(id) {
      if (!id.endsWith(SUFFIX)) return null
      const file = id.slice(0, -SUFFIX.length)
      if (!isBuild) return `export default ${JSON.stringify(`/@fs${file}`)}`
      const reference = this.emitFile({
        type: 'asset',
        name: `${basename(file)}.gz`,
        source: gzipSync(readFileSync(file), { level: 9 }),
      })
      return `export default import.meta.ROLLUP_FILE_URL_${reference}`
    },
  }
}
