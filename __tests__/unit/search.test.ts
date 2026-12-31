import { expect, it, vi } from 'vitest'
import { createImgcat } from '../../shared'

const input = new Blob(['image'], { type: 'image/png' })
const output = (size: number) => new Blob([new Uint8Array(size)], { type: 'image/jpeg' })

it('uses one midpoint for quality and both dimensions, resizing the original each time', async () => {
  const image = { width: 201, height: 103 }
  const encode = vi
    .fn()
    .mockResolvedValueOnce(output(3000))
    .mockResolvedValueOnce(output(9000))
    .mockResolvedValueOnce(output(6000))
  const release = vi.fn()
  const compress = createImgcat({ decode: async () => image, encode, release })
  const result = await compress(input, { targetSize: 6000, outputType: 'image/jpeg' })
  expect(result.size).toBe(6000)
  expect(encode.mock.calls).toEqual([
    [image, 101, 52, 'image/jpeg', 0.5],
    [image, 151, 77, 'image/jpeg', 0.75],
    [image, 126, 64, 'image/jpeg', 0.625],
  ])
  expect(release).toHaveBeenCalledExactlyOnceWith(image)
})

it('keeps the closest result when the search interval reaches 1%', async () => {
  const best = output(7000)
  const encode = vi.fn().mockResolvedValueOnce(best).mockResolvedValue(output(1000))
  const compress = createImgcat({ decode: async () => ({ width: 200, height: 200 }), encode })
  const result = await compress(input, { targetSize: 5000, outputType: 'image/jpeg' })
  expect(result).toBe(best)
  expect(encode).toHaveBeenCalledTimes(9)
})

it.each([
  [4096, 1024],
  [200_000, 2000],
  [200_000_000, 1024 * 1024],
])('stops at the tolerance for a target of %i bytes', async (targetSize, tolerance) => {
  // Synthetic sizes avoid allocating hundreds of megabytes to test the 1 MiB cap.
  const encode = vi
    .fn()
    .mockResolvedValueOnce({ size: targetSize + tolerance + 1 })
    .mockResolvedValue({ size: targetSize - tolerance })
  const compress = createImgcat({ decode: async () => ({ width: 100, height: 100 }), encode })
  const result = await compress(input, { targetSize, outputType: 'image/jpeg' })
  expect(result.size).toBe(targetSize - tolerance)
  expect(encode).toHaveBeenCalledTimes(2)
})

it('releases the decoded image even when encoding fails', async () => {
  const image = { width: 100, height: 100 }
  const release = vi.fn()
  const compress = createImgcat({
    decode: async () => image,
    encode: async () => {
      throw new Error('Encoding failed')
    },
    release,
  })
  await expect(compress(input, { targetSize: 1024, outputType: 'image/jpeg' })).rejects.toThrow(
    'Encoding failed',
  )
  expect(release).toHaveBeenCalledExactlyOnceWith(image)
})

it('returns the best available result before an edge would round to zero pixels', async () => {
  const best = output(3000)
  const encode = vi.fn().mockResolvedValue(best)
  const compress = createImgcat({ decode: async () => ({ width: 1, height: 2000 }), encode })
  expect(await compress(input, { targetSize: 1024, outputType: 'image/jpeg' })).toBe(best)
  expect(encode).toHaveBeenCalledTimes(1)
})
