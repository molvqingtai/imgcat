<img src="web/src/assets/logo-lockup.svg" width="240" height="63" alt="ImgCat">

Intelligently compress images to approximately the file size you choose.

[![version](https://img.shields.io/github/v/release/molvqingtai/imgcat)](https://github.com/molvqingtai/imgcat/releases) [![workflow](https://github.com/molvqingtai/imgcat/actions/workflows/ci.yml/badge.svg)](https://github.com/molvqingtai/imgcat/actions) [![download](https://img.shields.io/npm/dt/@imgcat/canvas)](https://www.npmjs.com/package/@imgcat/canvas) [![npm package minimized gzipped size](https://img.shields.io/bundlejs/size/@imgcat/canvas)](https://www.npmjs.com/package/@imgcat/canvas)

```shell
$ pnpm install @imgcat/canvas
```

Or use [WebAssembly](./wasm) for AVIF encoding with [jSquash](https://github.com/jamsinclair/jSquash).

```shell
$ pnpm install @imgcat/wasm
```

**[Live demo](https://imgcap.vercel.app/)** · **[Chrome Web Store](https://chromewebstore.google.com/detail/imgcap/hojelhcohenedgbgakiphklfkfcijjjf)**

## Why?

A user selects a 6 MiB photo for a form with a 2 MiB upload limit. Why ask them to resize it by hand when your app can do it for them?

```typescript
// Before: User sees error, leaves frustrated
❌ "File too large: Image upload size cannot exceed 2MB"

// After: Seamless auto-compression
✅ await imgcat(userPhoto, { targetSize: 2 * 1024 * 1024 })
```

The same quality setting can produce very different file sizes for different photos. Give ImgCat a target in bytes and it uses binary search to adjust dimensions and quality together.

## Usage

Both packages accept the same options and include TypeScript declarations. [Canvas](./canvas) uses the browser’s built-in codecs and requires `createImageBitmap` and `OffscreenCanvas`. [WASM](./wasm) requires WebAssembly and `ImageData`.

For a strict upload limit, check the returned file size before uploading.

```typescript
import imgcat from '@imgcat/canvas'

const limit = 2 * 1024 * 1024
const photo = await imgcat(file, { targetSize: limit })

if (photo.size <= limit) {
  await upload(photo)
}
```

To encode AVIF independently of the browser's Canvas support, use the WASM package.

```typescript
import imgcat from '@imgcat/wasm'

const avif = await imgcat(file, {
  targetSize: 300 * 1024,
  outputType: 'image/avif',
})
```

### API

```typescript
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

```typescript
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

```shell
git clone https://github.com/molvqingtai/imgcat.git
cd imgcat
pnpm install --frozen-lockfile
pnpm build
```

The [web app](./web) and [Chrome extension](./extension) share the same interface, 13 languages and compression workers. You can drop or paste images, compare each result with its original, then download individual files or a ZIP. Images stay on your device. The workers use Canvas for JPEG, PNG and WebP, and WebAssembly for AVIF encoding.

### Web app

Run `pnpm dev:web` for local development. To build the site, run `pnpm build:web` and serve `web/dist` at the root of an HTTPS origin or on localhost. The production app works offline once the service worker finishes caching its files.

Set `SITE_URL` at build time for absolute canonical and sharing links. On Vercel, the build defaults to `VERCEL_PROJECT_PRODUCTION_URL`.

### Chrome extension

Run `pnpm build:extension`, open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and select `extension/dist`. Click the ImgCat toolbar icon to open the app in a new tab. The extension works offline from the first launch.

Run `pnpm pack:extension` to build the [Chrome Web Store](./extension/STORE.md) ZIP at `.output/imgcat-<version>-chrome.zip`. See the [privacy policy](./PRIVACY.md).

## Tests and benchmarks

Run `pnpm format` to format TypeScript files in place. The checks below use `pnpm format:check` to verify formatting without changing any files.

```shell
pnpm --filter __tests__ exec playwright install chromium
pnpm lint
pnpm format:check
pnpm check
pnpm test
pnpm test:apps
pnpm benchmark
```

`pnpm test:apps` runs the production site and unpacked Chrome extension in Chromium. Run `pnpm build` first.

The benchmark runs 15 input, format and target combinations in headless Chromium. Each engine gets one warm-up and five timed runs per case. The CSV rows include the requested and actual MIME types, output bytes, pixel dimensions and median time in milliseconds. Only compare timings when the actual formats match.

## License

[MIT](./LICENSE) © [molvqingtai](https://github.com/molvqingtai)
