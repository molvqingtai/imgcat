# <img src=".github/logo.svg" width="42" height="42" align="center" alt=""> ImgCat

[![CI](https://github.com/molvqingtai/imgcat/actions/workflows/ci.yml/badge.svg)](https://github.com/molvqingtai/imgcat/actions/workflows/ci.yml) [![TypeScript](https://img.shields.io/github/languages/top/molvqingtai/imgcat)](./core/index.ts) [![MIT license](https://img.shields.io/github/license/molvqingtai/imgcat)](./LICENSE)

Compress images in the browser to approximately the file size you choose.

## Why?

A user selects a 6 MiB photo for a form with a 2 MiB upload limit. Why ask them to resize it by hand when your app can do it for them?

```text
// Before: User sees error, leaves frustrated
❌ "File too large: Image upload size cannot exceed 2MB"

// After: Seamless auto-compression
✅ await imgcat(userPhoto, { targetSize: 2 * 1024 * 1024 })
```

The same quality setting can produce very different file sizes for different photos. Give ImgCat a target in bytes and it uses binary search to adjust dimensions and quality together.

## Usage

Both packages accept the same options.

| Package | When to choose it |
| --- | --- |
| [`@imgcat/canvas`](./canvas) | Use the browser's built-in codecs with no runtime dependencies. Requires `createImageBitmap` and `OffscreenCanvas`. |
| [`@imgcat/wasm`](./wasm) | Use [jSquash](https://github.com/jamsinclair/jSquash) for decoding, resizing and encoding, including AVIF. Requires WebAssembly and `ImageData`. |

For a strict upload limit, check the returned file size before uploading.

```ts
import imgcat from '@imgcat/canvas'

const limit = 2 * 1024 * 1024
const photo = await imgcat(file, { targetSize: limit })

if (photo.size <= limit) {
  await upload(photo)
}
```

To encode AVIF independently of the browser's Canvas support, use the WASM package.

```ts
import imgcat from '@imgcat/wasm'

const avif = await imgcat(file, {
  targetSize: 300 * 1024,
  outputType: 'image/avif',
})
```

### API

```ts
type ImageType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif'

interface Options {
  targetSize: number
  outputType?: ImageType
}

declare function imgcat(input: Blob, options: Options): Promise<Blob>
```

- Pass a `Blob` or `File` with one of the four MIME types. The minimum target is 1024 bytes.
- Omit `outputType` to keep the input format. If the input already fits and no conversion is needed, you get the original object back.
- The Canvas encoder can fall back to PNG. Check the returned Blob's `type` when the format matters.

Each step scales the original width and height by the same factor used for encoding quality. PNG uses lossless encoding, so only its dimensions change.

#### Tolerance Behavior

ImgCat stops searching when the encoded size is within 1% of `targetSize`, with a minimum tolerance of 1 KiB and a maximum of 1 MiB.

| Target size (*T*) | Tolerance | Example target | Within tolerance |
| --- | --- | --- | --- |
| *T* ≤ 100 KiB | ±1 KiB | 50 KiB | 49–51 KiB |
| 100 KiB < *T* < 100 MiB | ±1% | 500 KiB | 495–505 KiB |
| *T* ≥ 100 MiB | ±1 MiB | 1 GiB | 1023–1025 MiB |

The search also stops when the relative search interval falls below 1% or a dimension would round to zero. It returns the closest result it found, which can fall outside the ranges above. For a strict limit, always check `blob.size`.

## Vite

When developing with `@imgcat/wasm`, keep the codec modules out of Vite's dependency pre-bundling so their relative WASM URLs resolve correctly.

```ts
import { defineConfig } from 'vite'

export default defineConfig({
  optimizeDeps: {
    exclude: [
      '@imgcat/wasm',
      '@jsquash/avif',
      '@jsquash/jpeg',
      '@jsquash/png',
      '@jsquash/resize',
      '@jsquash/webp',
    ],
  },
})
```

## Build from source

The [public ImgCat repository](https://github.com/molvqingtai/imgcat) contains both packages. Each builds independently and includes TypeScript declarations.

```sh
git clone https://github.com/molvqingtai/imgcat.git
cd imgcat
pnpm install --frozen-lockfile
pnpm build
pnpm --filter @imgcat/canvas pack
pnpm --filter @imgcat/wasm pack
```

Install the resulting `.tgz` from the corresponding package directory in your app with `pnpm add /path/to/package.tgz`.

## Tests and benchmarks

Run `pnpm format` to format TypeScript files in place. The checks below use `pnpm format:check` to verify formatting without changing any files.

```sh
pnpm --filter __tests__ exec playwright install chromium
pnpm lint
pnpm format:check
pnpm check
pnpm test
pnpm benchmark
```

The benchmark runs 15 input, format and target combinations in headless Chromium. Each engine gets one warm-up and five timed runs per case. The CSV rows include the requested and actual MIME types, output bytes, pixel dimensions and median time in milliseconds. Only compare timings when the actual formats match.

## License

[MIT](./LICENSE) © [molvqingtai](https://github.com/molvqingtai)
