import canvas from '@imgcat/canvas'
import { isSupportedType } from './formats'
import type { CompressOptions, CompressOutcome, Failure } from './types'

const failed = (failure: Failure): CompressOutcome => ({ ok: false, failure })

/** Compress one image inside the shared web and extension worker. */
export async function compress(file: File, options: CompressOptions): Promise<CompressOutcome> {
  const targetBytes = Math.max(1024, Math.round(options.targetBytes))

  if (!isSupportedType(file.type)) return failed({ issue: 'unsupported' })
  if (!file.size) return failed({ issue: 'empty' })

  const outputType = options.format === 'keep' ? file.type : options.format
  if (!isSupportedType(outputType)) return failed({ issue: 'unsupported' })

  // No wrapping: whatever the browser says about the decode is what the row shows.
  const bitmap = await createImageBitmap(file)

  const originalWidth = bitmap.width
  const originalHeight = bitmap.height
  bitmap.close()

  // Canvas can silently return PNG for an AVIF request. Load the WASM
  // encoder only when AVIF needs to be encoded, including in auto mode.
  const needsEncoding = file.type !== outputType || file.size > targetBytes
  const imgcat =
    outputType === 'image/avif' && needsEncoding ? (await import('@imgcat/wasm')).default : canvas
  const blob = await imgcat(file, { targetSize: targetBytes, outputType })

  let width = originalWidth
  let height = originalHeight
  if (blob !== file) {
    const result = await createImageBitmap(blob)
    width = result.width
    height = result.height
    result.close()
  }

  return {
    ok: true,
    result: {
      blob,
      type: blob.type,
      width,
      height,
      originalWidth,
      originalHeight,
      targetBytes,
      keptOriginal: blob === file,
    },
  }
}
