import type { ImageType } from '@imgcat/canvas'

// Deterministic texture ensures the source exceeds the compression target.
export async function createTestImageBlob(
  width = 192,
  height = 128,
  type: ImageType = 'image/png',
) {
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(width, height)
  let seed = 42
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    image.data[i] = seed >>> 24
    image.data[i + 1] = (seed >>> 16) & 255
    image.data[i + 2] = (seed >>> 8) & 255
    image.data[i + 3] = 255
  }
  if (type === 'image/avif') {
    const { encode } = await import('@jsquash/avif')
    return new Blob([await encode(image, { quality: 85 })], { type })
  }
  ctx.putImageData(image, 0, 0)
  return canvas.convertToBlob({ type, quality: 0.95 })
}

export async function dimensions(blob: Blob) {
  const image = await createImageBitmap(blob)
  const { width, height } = image
  image.close()
  return { width, height }
}
