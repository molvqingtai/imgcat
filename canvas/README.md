# @imgcat/canvas

Compress a file in the browser using the original [ImgCap](https://github.com/molvqingtai/imgcap) pipeline. Requires `createImageBitmap` and `OffscreenCanvas`.

[![version](https://img.shields.io/github/v/release/molvqingtai/imgcat)](https://github.com/molvqingtai/imgcat/releases) [![workflow](https://github.com/molvqingtai/imgcat/actions/workflows/ci.yml/badge.svg)](https://github.com/molvqingtai/imgcat/actions) [![download](https://img.shields.io/npm/dt/@imgcat/canvas)](https://www.npmjs.com/package/@imgcat/canvas) [![npm package minimized gzipped size](https://img.shields.io/bundlejs/size/@imgcat/canvas)](https://www.npmjs.com/package/@imgcat/canvas)

```shell
$ pnpm install @imgcat/canvas
```

```typescript
import imgcat from '@imgcat/canvas'

const webp = await imgcat(file, { targetSize: 300 * 1024, outputType: 'image/webp' })
```

The target is approximate. An input that fits and needs no conversion is returned unchanged. Check the returned Blob's `type` because browsers can fall back to PNG when the requested encoder is unavailable.

See [ImgCat](https://github.com/molvqingtai/imgcat#readme) for the API and the WebAssembly alternative.
