import { it } from 'vitest'
import canvas, { type ImageType, type Options } from '@imgcat/canvas'
import wasm from '@imgcat/wasm'
import { createTestImageBlob, dimensions } from './utils'

async function createGraphic() {
  const surface = new OffscreenCanvas(1920, 1080)
  const ctx = surface.getContext('2d')!
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, 0, surface.width, surface.height)
  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = `hsl(${i * 41} 60% 50%)`
    ctx.beginPath()
    ctx.arc((i * 71) % surface.width, (i * 191) % surface.height, 12 + (i % 50), 0, Math.PI * 2)
    ctx.fill()
  }
  return surface.convertToBlob({ type: 'image/png' })
}

async function measure(compress: typeof canvas, input: Blob, options: Options) {
  let output = await compress(input, options) // Warm the codec before timing.
  const samples: number[] = []
  for (let i = 0; i < 5; i++) {
    const start = performance.now()
    output = await compress(input, options)
    samples.push(performance.now() - start)
  }
  const { width, height } = await dimensions(output)
  const median = samples.sort((a, b) => a - b)[2]
  return [output.type, output.size, width, height, median.toFixed(1)]
}

it('compares the same input and options across both engines', async () => {
  const formats: ImageType[] = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  const cases: [Blob, number, ImageType[]][] = [
    [await createTestImageBlob(512, 512, 'image/jpeg'), 16, formats],
    [await createGraphic(), 12, formats],
    [await createTestImageBlob(1600, 1200, 'image/jpeg'), 128, formats],
    [await createTestImageBlob(512, 512, 'image/webp'), 16, ['image/webp']],
    [await createTestImageBlob(512, 512, 'image/avif'), 16, ['image/jpeg', 'image/avif']],
  ]
  console.log(
    'input,width,height,target_bytes,requested,engine,actual,bytes,out_width,out_height,median_ms',
  )
  for (const [input, kib, outputs] of cases) {
    const { width, height } = await dimensions(input)
    const targetSize = kib * 1024
    for (const outputType of outputs) {
      for (const [engine, compress] of Object.entries({ canvas, wasm })) {
        const result = await measure(compress, input, { targetSize, outputType })
        console.log(
          [input.type, width, height, targetSize, outputType, engine, ...result].join(','),
        )
      }
    }
  }
}, 900_000)
