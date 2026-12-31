# @imgcat/wasm

Compress a file in the browser with [jSquash](https://github.com/jamsinclair/jSquash) WebAssembly codecs. Supports JPEG, PNG, WebP and AVIF for input and output.

```shell
$ pnpm install @imgcat/wasm
```

```typescript
import imgcat from '@imgcat/wasm'

const avif = await imgcat(file, { targetSize: 300 * 1024, outputType: 'image/avif' })
```

The target is approximate. An input that fits and needs no conversion is returned unchanged. Your bundler must resolve WASM assets relative to their ES modules. See [ImgCat](https://github.com/molvqingtai/imgcat#vite) for Vite configuration.
