# @imgcat/canvas

Compress a file in the browser using the original [ImgCap](https://github.com/molvqingtai/imgcap) pipeline. Requires `createImageBitmap` and `OffscreenCanvas`.

```shell
$ pnpm install @imgcat/canvas
```

```typescript
import imgcat from '@imgcat/canvas'

const webp = await imgcat(file, { targetSize: 300 * 1024, outputType: 'image/webp' })
```

The target is approximate. An input that fits and needs no conversion is returned unchanged. Check the returned Blob's `type` because browsers can fall back to PNG when the requested encoder is unavailable.

See [ImgCat](https://github.com/molvqingtai/imgcat#readme) for the API and the WebAssembly alternative.
