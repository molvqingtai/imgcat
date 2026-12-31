export type ImageType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif'

export interface Options {
  /** Approximate target size in bytes, at least 1024. */
  targetSize: number
  /** Defaults to the input format. */
  outputType?: ImageType
}

export type Imgcat = (input: Blob, options: Options) => Promise<Blob>

interface Engine<T> {
  decode(input: Blob, type: ImageType): Promise<T>
  encode(image: T, width: number, height: number, type: ImageType, quality: number): Promise<Blob>
  release?(image: T): void
}

const isImageType = (type: string): type is ImageType =>
  ['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(type)

export function createImgcat<T extends { width: number; height: number }>(
  engine: Engine<T>,
): Imgcat {
  return async (input, { targetSize, outputType }) => {
    if (!isImageType(input.type)) {
      throw new Error('Only PNG, JPEG, WebP and AVIF images are supported.')
    }
    if (targetSize < 1024) {
      throw new Error('Target size must be at least 1KB (1024 bytes).')
    }

    const type = outputType || input.type
    if (input.size <= targetSize && input.type === type) return input

    const image = await engine.decode(input, input.type)
    try {
      let low = 0
      let high = 1
      let best: Blob | undefined
      const tolerance = Math.min(Math.max(1024, targetSize * 0.01), 1024 * 1024)

      while (true) {
        // ImgCap uses the same midpoint for dimensions and encoder quality.
        const mid = (low + high) / 2
        const width = Math.round(image.width * mid)
        const height = Math.round(image.height * mid)
        if (best && (!width || !height)) return best

        const blob = await engine.encode(image, width, height, type, mid)
        const difference = Math.abs(blob.size - targetSize)
        if (!best || difference < Math.abs(best.size - targetSize)) best = blob

        if ((high - low) / high < 0.01 || difference <= tolerance) return best

        if (blob.size > targetSize) high = mid
        else low = mid
      }
    } finally {
      engine.release?.(image)
    }
  }
}
