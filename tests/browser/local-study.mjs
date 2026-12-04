import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const browser = await chromium.launch({channel: 'chrome'})
try {
  const context = await browser.newContext()
  const page = await context.newPage()
  const url = process.env.GAME_URL ?? 'http://127.0.0.1:4328'
  await page.goto(url)
  await page.getByRole('link', {name: 'Japanese study'}).click()
  const reading = page.getByLabel('Show reading')
  const note = page.getByLabel('My study note')
  const save = page.getByRole('button', {name: 'Save changes'})
  const status = page.getByRole('status')
  const alert = page.getByRole('alert')
  async function row() {
    await note.waitFor()
    return {showReading: await reading.isChecked(), text: await note.inputValue()}
  }
  const initial = await row()
  assert.deepEqual(initial, {showReading: true, text: ''})
  const pack = await page.locator('main').innerText()
  for (const field of ['ja-fixture@1 · mug · ja.mug.1', 'マグカップ', 'まぐかっぷ', 'drinking cup with a handle']) assert.ok(pack.includes(field))
  await reading.uncheck()
  await note.fill('Desk mug')
  await save.click()
  await status.filter({hasText: 'Saved on this device'}).waitFor()
  await page.reload()
  const reloaded = await row()
  assert.deepEqual(reloaded, {showReading: false, text: 'Desk mug'})
  assert.equal(await page.getByText('まぐかっぷ', {exact: true}).count(), 0)

  // Abort a real readwrite transaction after its first put has succeeded.
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      const request = original.apply(this, args)
      IDBObjectStore.prototype.put = original
      request.addEventListener('success', () => this.transaction.abort())
      return request
    }
  })
  await reading.check()
  await note.fill('Kitchen mug')
  await save.click()
  await alert.waitFor()
  const failure = await alert.innerText()
  assert.match(failure, /Changes unsaved/)
  const pending = await row()
  assert.deepEqual(pending, {showReading: true, text: 'Kitchen mug'})

  const observer = await page.context().newPage()
  await observer.goto(page.url())
  await observer.getByLabel('My study note').waitFor()
  const committedAfterAbort = {
    showReading: await observer.getByLabel('Show reading').isChecked(),
    text: await observer.getByLabel('My study note').inputValue()
  }
  assert.deepEqual(committedAfterAbort, reloaded)
  await observer.close()
  await page.getByRole('button', {name: 'Retry save'}).click()
  await status.filter({hasText: 'Saved on this device'}).waitFor()
  await page.reload()
  const retried = await row()
  assert.deepEqual(retried, pending)
  const stores = await page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('room-guest')
    open.onsuccess = () => { resolve([...open.result.objectStoreNames]); open.result.close() }
    open.onerror = () => reject(open.error)
  }))
  assert.deepEqual(stores, ['learning', 'settings'])

  const path = '**/packs/ja-fixture-1.json'
  await page.route(path, async route => {
    const response = await route.fetch()
    const fixture = await response.json()
    fixture.packs[0].glosses[0].senseId = 'ja.mug.absent'
    await route.fulfill({response, json: fixture})
  })
  await page.reload()
  await alert.waitFor()
  const rejection = await alert.innerText()
  assert.match(rejection, /packs\.0\.glosses\.0\.senseId · Unknown sense ja\.mug\.absent/)
  assert.equal(await note.count(), 0)
  await page.unroute(path)
  await page.getByRole('button', {name: 'Retry load'}).click()
  assert.deepEqual(await row(), retried)
  await writeFile('evidence/local-study/browser.json', JSON.stringify({
    browser: browser.version(), node: process.version, entry: url, date: new Date().toISOString(),
    initial, pack, stores, reloaded, failure, pending, committedAfterAbort, retried, rejection, recovered: true
  }, null, 2) + '\n')
} finally {
  await browser.close()
}
