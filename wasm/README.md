# @imgcat/wasm

Compress a file in the browser with [jSquash](https://github.com/jamsinclair/jSquash) WebAssembly codecs. Supports JPEG, PNG, WebP and AVIF for input and output.

[![version](https://img.shields.io/github/v/release/molvqingtai/imgcat)](https://github.com/molvqingtai/imgcat/releases) [![workflow](https://github.com/molvqingtai/imgcat/actions/workflows/ci.yml/badge.svg)](https://github.com/molvqingtai/imgcat/actions) [![download](https://img.shields.io/npm/dt/@imgcat/wasm)](https://www.npmjs.com/package/@imgcat/wasm) [![npm package minimized gzipped size](https://img.shields.io/bundlejs/size/@imgcat/wasm)](https://www.npmjs.com/package/@imgcat/wasm)

```shell
$ pnpm install @imgcat/wasm
```

```typescript
import imgcat from '@imgcat/wasm'

const avif = await imgcat(file, { targetSize: 300 * 1024, outputType: 'image/avif' })
```

The target is approximate. An input that fits and needs no conversion is returned unchanged. Your bundler must resolve WASM assets relative to their ES modules. See [ImgCat](https://github.com/molvqingtai/imgcat#vite) for Vite configuration.
