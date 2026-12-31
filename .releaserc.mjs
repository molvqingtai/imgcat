import { writeFile } from 'node:fs/promises'
import manifest from './extension/public/manifest.json' with { type: 'json' }

/** @type {import('semantic-release').Options} */
export default {
  branches: ['master'],
  plugins: [
    '@semantic-release/commit-analyzer',
    '@semantic-release/release-notes-generator',
    '@semantic-release/changelog',
    {
      async prepare(_, { nextRelease }) {
        const updated = { ...manifest, version: nextRelease.version }
        await writeFile('extension/public/manifest.json', JSON.stringify(updated, null, 2) + '\n')
      },
    },
    [
      '@semantic-release/exec',
      {
        prepareCmd:
          'pnpm run pack:extension && cp .output/imgcat-${nextRelease.version}-chrome.zip .output/imgcat-chrome.zip && pnpm exec oxfmt --write CHANGELOG.md',
      },
    ],
    ['@semantic-release/npm', { pkgRoot: 'canvas' }],
    ['@semantic-release/npm', { pkgRoot: 'wasm' }],
    [
      '@semantic-release/github',
      {
        assets: ['.output/imgcat-chrome.zip'],
        labels: ['release'],
      },
    ],
    [
      '@semantic-release/git',
      {
        assets: [
          'CHANGELOG.md',
          'canvas/package.json',
          'wasm/package.json',
          'extension/public/manifest.json',
        ],
      },
    ],
  ],
}
