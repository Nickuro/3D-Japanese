import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 640 } })
  const errors = []
  const wasm = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => console.log(msg.type(), msg.text().slice(0, 400)))
  page.on('response', response => {
    if (new URL(response.url()).pathname.endsWith('.wasm')) {
      wasm.push({ status: response.status(), mime: response.headers()['content-type'] })
    }
  })
  await page.goto('http://127.0.0.1:3000/spike', { timeout: 120000 })
  await page.getByRole('status').filter({ hasText: /fixture height 0\.2[45]/ }).waitFor({timeout: 120000})
  const samples = []
  for (let i = 0; i < 3; i++) {
    await page.waitForTimeout(250)
    const label = await page.getByRole('status').innerText()
    samples.push(Number(label.match(/height ([\d.]+)/)[1]))
  }
  assert(samples.every(y => Math.abs(y - 0.25) < 0.01))
  assert(wasm.some(w => w.status === 200 && w.mime.includes('application/wasm')))
  assert.deepEqual(errors, [])
  const gpu = await page.locator('canvas').evaluate(canvas => {
    const gl = canvas.getContext('webgl2')
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    return { version: gl.getParameter(gl.VERSION), renderer: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) }
  })
  const report = { browser: browser.version(), node: process.version, gpu, samples, wasm, errors }
  await page.screenshot({ path: 'evidence/spike-chrome.png' })
  await writeFile('evidence/spike-chrome.json', JSON.stringify(report, null, 2))
  console.log(report)
} finally {
  await browser.close()
}

