import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { preview } from 'vite'

const web = resolve(import.meta.dirname, '../web')
const extension = resolve(import.meta.dirname, '../extension/dist')
const images = ['icon-192', 'icon-512'].map((name) => resolve(web, 'public', name + '.png'))

async function download(page, button) {
  const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) }
}

async function checkApp(page, url) {
  const errors = []
  await page.context().setOffline(url.startsWith('chrome-extension:'))
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(url)
  assert.equal(await page.locator('.brand__word').innerText(), 'ImgCat')
  assert.equal(await page.locator('a.brand').evaluate((a) => a.href), url)

  if (url.startsWith('http:')) {
    await page.waitForFunction(() => navigator.serviceWorker.controller)
    await page.context().setOffline(true)
    await page.reload()
  }

  // The first use of both encoders and the language pack must work offline.
  await page.locator('#target').fill('4')
  for (const type of ['webp', 'avif']) {
    await page.locator('choice-picker[layout="box"] button').click()
    await page.locator('[role="option"][data-value="image/' + type + '"]').click()
    if (type === 'webp') await page.locator('input[type="file"]').setInputFiles(images)
    else await page.getByRole('button', { name: /Re-apply to/ }).click()

    const rows = page.locator('item-row')
    await rows.locator('[data-state="done"], [data-state="error"]').nth(1).waitFor()
    assert.equal(
      await rows.locator('[data-state="done"]').count(),
      2,
      (await rows.locator('.item__meta').allTextContents()).join('\n'),
    )
    const first = await download(page, rows.first().getByRole('button', { name: 'Download' }))
    assert.equal(first.name, 'icon-192-min.' + type)
    if (type === 'webp') assert.equal(first.bytes.toString('ascii', 8, 12), 'WEBP')
    else assert.equal(first.bytes.toString('ascii', 4, 12), 'ftypavif')
  }

  await page.locator('.item__hit').first().click()
  await page.locator('dialog[open]').waitFor()
  await page.keyboard.press('Escape')
  const zip = await download(page, page.getByRole('button', { name: 'Download all' }))
  assert.match(zip.name, /^imgcat-\d{8}-\d{4}\.zip$/)
  assert.equal(zip.bytes.readUInt32LE(), 0x04034b50)
  assert.equal(zip.bytes.readUInt16LE(zip.bytes.length - 12), 2)
  assert.ok(zip.bytes.includes('icon-192-min.avif'))
  assert.ok(zip.bytes.includes('icon-512-min.avif'))

  await page.locator('app-bar choice-picker button').click()
  await page.locator('[role="option"][data-value="zh-CN"]').click()
  await page.waitForFunction(() => document.documentElement.lang === 'zh-CN')
  await page.reload()
  await page.waitForFunction(() => document.documentElement.lang === 'zh-CN')
  assert.equal(await page.title(), 'ImgCat — 图片压缩')
  assert.equal(await page.locator('#target').inputValue(), '4')
  assert.deepEqual(errors, [])
  console.log(url, 'passed offline compression, comparison, downloads and preferences')
}

const server = await preview({
  root: web,
  configFile: false,
  preview: { host: '127.0.0.1', port: 0 },
})
try {
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    executablePath: process.env.CHROMIUM_PATH,
    locale: 'en-US',
    args: ['--disable-extensions-except=' + extension, '--load-extension=' + extension],
  })
  try {
    // Exercise the download fallback without opening a native file picker.
    await context.addInitScript(() => {
      delete window.showSaveFilePicker
    })
    const isExtension = (worker) => worker.url().startsWith('chrome-extension:')
    const worker =
      context.serviceWorkers().find(isExtension) ??
      (await context.waitForEvent('serviceworker', { predicate: isExtension }))
    assert.ok(await worker.evaluate(() => chrome.action.onClicked.hasListeners()))
    const appUrl = new URL('index.html', worker.url()).href
    await checkApp(await context.newPage(), server.resolvedUrls.local[0])
    await checkApp(await context.newPage(), appUrl)
  } finally {
    await context.close()
  }
} finally {
  await server.close()
}
