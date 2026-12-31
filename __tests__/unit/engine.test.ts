import { describe, expect, it } from 'vitest'
import { compress } from '../../web/src/core/engine'
import { Settings } from '../../web/src/core/settings'
import { createTestImageBlob, dimensions } from '../utils'

async function imageFile(width = 192, height = 128) {
  const png = await createTestImageBlob(width, height)
  return new File([png], 'test.png', { type: png.type })
}

describe('web and extension compression', () => {
  it('reports unsupported and empty files before decoding', async () => {
    const options = { targetBytes: 4096, format: 'keep' } as const
    const text = new File(['text'], 'sample.txt', { type: 'text/plain' })
    const empty = new File([], 'empty.png', { type: 'image/png' })
    expect(await compress(text, options)).toEqual({ ok: false, failure: { issue: 'unsupported' } })
    expect(await compress(empty, options)).toEqual({ ok: false, failure: { issue: 'empty' } })
  })

  it('keeps the original file and dimensions when it already fits', async () => {
    const file = await imageFile()
    const outcome = await compress(file, { targetBytes: file.size, format: 'keep' })
    expect.assert(outcome.ok)
    expect(outcome.result.blob).toBe(file)
    expect(outcome.result).toMatchObject({ keptOriginal: true, width: 192, height: 128 })
  })

  it('reports the actual output dimensions and type for a WebP conversion', async () => {
    const outcome = await compress(await imageFile(), { targetBytes: 4096, format: 'image/webp' })
    expect.assert(outcome.ok)
    expect(outcome.result).toMatchObject({
      type: 'image/webp',
      keptOriginal: false,
      originalWidth: 192,
      originalHeight: 128,
      ...(await dimensions(outcome.result.blob)),
    })
    expect(outcome.result.blob.size).toBeLessThanOrEqual(5120)
  })

  it('honors explicit AVIF output even if the original PNG is smaller', async () => {
    const file = await imageFile(2, 2)
    const outcome = await compress(file, { targetBytes: 4096, format: 'image/avif' })
    expect.assert(outcome.ok)
    expect(outcome.result).toMatchObject({ type: 'image/avif', keptOriginal: false })
    expect(await outcome.result.blob.slice(4, 12).text()).toBe('ftypavif')
  })

  it('keeps AVIF output when compressing an oversized AVIF in auto mode', async () => {
    const blob = await createTestImageBlob(192, 128, 'image/avif')
    const file = new File([blob], 'test.avif', { type: blob.type })
    const outcome = await compress(file, { targetBytes: 2048, format: 'keep' })
    expect.assert(outcome.ok)
    expect(outcome.result).toMatchObject({ type: 'image/avif', keptOriginal: false })
    expect(await outcome.result.blob.slice(4, 12).text()).toBe('ftypavif')
  })
})

it('uses legacy settings until the user saves an ImgCat preference', () => {
  const legacy = { amount: 2, unit: 'MB', format: 'image/webp' }
  localStorage.setItem('imgcap.settings.v1', JSON.stringify(legacy))
  try {
    const settings = new Settings()
    expect(settings.options.get()).toEqual({ targetBytes: 2 * 1024 ** 2, format: legacy.format })
    settings.setFormat('image/avif')
    expect(new Settings().format.get()).toBe('image/avif')
  } finally {
    localStorage.removeItem('imgcap.settings.v1')
    localStorage.removeItem('imgcat.settings.v1')
  }
})
