# ImgCat

[![CI](https://github.com/molvqingtai/imgcat/actions/workflows/ci.yml/badge.svg)](https://github.com/molvqingtai/imgcat/actions/workflows/ci.yml)

Compress a browser image to approximately the file size you choose. Both packages use the same binary search and accept the same options.

| Package | When to choose it |
| --- | --- |
| [`@imgcat/canvas`](./canvas) | Use the browser's built-in codecs with no runtime dependencies. Requires `createImageBitmap` and `OffscreenCanvas`. |
| [`@imgcat/wasm`](./wasm) | Use [jSquash](https://github.com/jamsinclair/jSquash) for decoding, resizing and encoding, including AVIF. Requires WebAssembly and `ImageData`. |

## Usage

```ts
import imgcat from '@imgcat/canvas'

const avatar = await imgcat(file, { targetSize: 500 * 1024 })
```

To encode AVIF independently of the browser's Canvas support, use the WASM package.

```ts
import imgcat from '@imgcat/wasm'

const avif = await imgcat(file, {
  targetSize: 300 * 1024,
  outputType: 'image/avif',
})
```

### Migrating from ImgCap

ImgCat continues the [ImgCap](https://github.com/molvqingtai/imgcap) core library. To keep the original Canvas behavior, change only the module path. Both packages export a default function, `imgcat` and the legacy name `imgcap`.

```diff
- import imgcap from 'imgcap'
+ import imgcap from '@imgcat/canvas'
```

## API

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

Each step scales the original width, height and encoding quality by the same midpoint. PNG uses lossless encoding, so only its dimensions change. The search keeps the closest result and stops within 1% of the target size (at least 1 KiB and at most 1 MiB of tolerance) or when the relative search interval falls below 1%. The result can exceed the target. Check `blob.size` before uploading to a service with a strict limit.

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

Use Node.js 26 and pnpm. The workspace root is private. Each library builds independently and includes TypeScript declarations.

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
