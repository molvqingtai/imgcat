import { beforeAll, describe, expect, it, vi } from 'vitest'
import * as canvas from '@imgcat/canvas'
import * as wasm from '@imgcat/wasm'
import { createTestImageBlob, dimensions } from '../utils'

let png: Blob
let avif: Blob

beforeAll(async () => {
  png = await createTestImageBlob()
  avif = await wasm.imgcat(png, { targetSize: 2048, outputType: 'image/avif' })
}, 30_000)

describe.each([
  ['canvas', canvas],
  ['wasm', wasm],
] as const)('%s', (_, api) => {
  const { imgcat } = api

  it('supports default, named and legacy imports', () => {
    expect(api.default).toBe(imgcat)
    expect(api.imgcap).toBe(imgcat)
  })

  it('rejects unsupported input types before the size shortcut', async () => {
    const input = new Blob(['test'], { type: 'text/plain' })
    await expect(imgcat(input, { targetSize: 1024 })).rejects.toThrow(
      'Only PNG, JPEG, WebP and AVIF images are supported.',
    )
  })

  it.each([-1, 0, 1023])('rejects a target of %i bytes', async (targetSize) => {
    await expect(imgcat(png, { targetSize })).rejects.toThrow(
      'Target size must be at least 1KB (1024 bytes).',
    )
  })

  it('accepts the 1024 byte minimum', async () => {
    const result = await imgcat(png, { targetSize: 1024 })
    expect(result.size).toBeGreaterThan(0)
    expect(result.size).toBeLessThanOrEqual(2048)
  })

  it('preserves input identity at or below the requested size', async () => {
    expect(await imgcat(png, { targetSize: png.size })).toBe(png)
    expect(await imgcat(png, { targetSize: png.size + 1, outputType: 'image/png' })).toBe(png)
  })

  it('converts a file even when the target exceeds its size', async () => {
    const file = new File([png], 'test.png', { type: png.type })
    const output = await imgcat(file, { targetSize: file.size + 1, outputType: 'image/jpeg' })
    expect(output.type).toBe('image/jpeg')
    expect((await dimensions(output)).width).toBeGreaterThan(0)
  })

  it.each(['image/jpeg', 'image/png', 'image/webp'] as const)(
    'compresses %s without changing its format',
    async (type) => {
      const input = await createTestImageBlob(192, 128, type)
      const targetSize = 4096
      expect(input.size).toBeGreaterThan(targetSize)
      const output = await imgcat(input, { targetSize })
      expect(output.type).toBe(type)
      expect(Math.abs(output.size - targetSize)).toBeLessThanOrEqual(1024)
      const { width, height } = await dimensions(output)
      expect(width).toBeLessThan(192)
      expect(Math.abs(width - 1.5 * height)).toBeLessThan(1.5)
    },
  )

  it('decodes AVIF and converts it to PNG', async () => {
    const result = await imgcat(avif, { targetSize: 2048, outputType: 'image/png' })
    expect(result.type).toBe('image/png')
    expect((await dimensions(result)).height).toBeGreaterThan(0)
  })

  it('rejects corrupt image data when decoding is required', async () => {
    const corrupt = new Blob(['invalid'], { type: 'image/jpeg' })
    await expect(imgcat(corrupt, { targetSize: 2048, outputType: 'image/png' })).rejects.toThrow()
  })

  it('keeps concurrent conversions independent', async () => {
    const targets = [2048, 5120, 9216]
    const results = await Promise.all(targets.map((targetSize) => imgcat(png, { targetSize })))
    results.forEach((blob, i) => {
      expect(Math.abs(blob.size - targets[i])).toBeLessThanOrEqual(1024)
    })
  })
})

it('produces a decodable AVIF file with the WASM engine', async () => {
  expect(avif.type).toBe('image/avif')
  expect(await avif.slice(4, 12).text()).toBe('ftypavif')
  expect((await dimensions(avif)).width).toBeGreaterThan(0)
})

it('runs the complete WASM pipeline without Canvas APIs', async () => {
  vi.stubGlobal('createImageBitmap', undefined)
  vi.stubGlobal('OffscreenCanvas', undefined)
  try {
    const result = await wasm.imgcat(png, { targetSize: 4096, outputType: 'image/webp' })
    expect(result.type).toBe('image/webp')
    expect(await result.slice(8, 12).text()).toBe('WEBP')
  } finally {
    vi.unstubAllGlobals()
  }
})
