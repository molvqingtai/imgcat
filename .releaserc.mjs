import pkg from './package.json' with { type: 'json' }
import manifest from './extension/public/manifest.json' with { type: 'json' }

/** @type {import('semantic-release').Options} */
export default {
  branches: ['master'],
  plugins: [
    '@semantic-release/commit-analyzer',
    '@semantic-release/release-notes-generator',
    '@semantic-release/changelog',
    [
      '@semantic-release/exec',
      { prepareCmd: 'pnpm run pack:extension && pnpm exec oxfmt --write CHANGELOG.md' },
    ],
    ['@semantic-release/npm', { pkgRoot: 'canvas' }],
    ['@semantic-release/npm', { pkgRoot: 'wasm' }],
    [
      '@semantic-release/github',
      {
        assets: [
          {
            path: `.output/${pkg.name}-${manifest.version}-chrome.zip`,
            name: `${pkg.name}-chrome.zip`,
          },
        ],
        labels: ['release'],
      },
    ],
    [
      '@semantic-release/git',
      { assets: ['CHANGELOG.md', 'canvas/package.json', 'wasm/package.json'] },
    ],
  ],
}
