#!/usr/bin/env bash
set -euo pipefail

# With no previous tag semantic-release always starts at 1.0.0. Publish the
# first ImgCat release at 2.0.0, then let semantic-release use that real tag.
version=2.0.0
for file in canvas/package.json wasm/package.json extension/dist/manifest.json; do
  test "$(jq -r .version "$file")" = "$version"
done
node scripts/pack-extension.mjs

for package in canvas wasm; do
  name="@imgcat/$package"
  # A retry after a partial publish must not try to overwrite an npm version.
  if integrity=$(npm view "$name@$version" dist.integrity --fetch-retries=1 2>/dev/null); then
    test "$integrity" = "$(npm pack "./$package" --dry-run --json | jq -r '.[0].integrity')"
  else
    npm publish "./$package" --access public --provenance
  fi
done

cp ".output/imgcat-$version-chrome.zip" .output/imgcat-chrome.zip
gh release create "v$version" .output/imgcat-chrome.zip --target "$(git rev-parse HEAD)" \
  --title "v$version" --notes-file CHANGELOG.md
