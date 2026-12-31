import resize from '@jsquash/resize'
import { createImgcat, type ImageType, type Imgcat } from '../../shared'

export type { ImageType, Options } from '../../shared'

const codecs = {
  'image/jpeg': () => import('@jsquash/jpeg'),
  'image/png': () => import('@jsquash/png'),
  'image/webp': () => import('@jsquash/webp'),
  'image/avif': () => import('@jsquash/avif'),
}

type LossyEncoder = (image: ImageData, options: { quality: number }) => Promise<ArrayBuffer>

async function encode(image: ImageData, type: ImageType, quality: number) {
  if (type === 'image/png') {
    const png = await codecs[type]()
    return png.encode(image)
  }

  // jSquash uses a 0–100 quality scale for lossy codecs.
  const encoder: LossyEncoder = (await codecs[type]()).encode
  return encoder(image, { quality: quality * 100 })
}

/** Compress a browser image with jSquash decoders, resizer and encoders. */
export const imgcat: Imgcat = createImgcat<ImageData>({
  async decode(input, type) {
    const { decode } = await codecs[type]()
    const image = await decode(await input.arrayBuffer())
    if (!image) throw new Error(`Failed to decode ${type} image.`)
    return image
  },

  async encode(image, width, height, type, quality) {
    const scaled = await resize(image, { width, height })
    const data = await encode(scaled, type, quality)
    return new Blob([data], { type })
  },
})

export { imgcat as default, imgcat as imgcap }
