import { createImgcat, type Imgcat } from '../../shared'

export type { ImageType, Options } from '../../shared'

/** Compress a browser image using the original ImgCap Canvas pipeline. */
export const imgcat: Imgcat = createImgcat<ImageBitmap>({
  decode: (input) => createImageBitmap(input),

  encode(image, width, height, type, quality) {
    const canvas = new OffscreenCanvas(width, height)
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0, image.width, image.height, 0, 0, width, height)
    return canvas.convertToBlob({ type, quality })
  },

  release: (image) => image.close(),
})

export { imgcat as default, imgcat as imgcap }
