import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFile} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium} from 'playwright-core'

const port = process.env.JOURNAL_PORT ?? '4371'
const url = 'http://127.0.0.1:' + port
const server = spawn(process.execPath, ['apps/game/.output/server/index.mjs'], {
  env:{...process.env, NITRO_HOST:'127.0.0.1', NITRO_PORT:port}, windowsHide:true, stdio:'ignore'
})
let browser
try {
  for(let attempt=0;attempt<100;attempt++){
    if(server.exitCode!==null)throw Error('Production server exited')
    if(await fetch(url).then(response=>response.ok,()=>false))break
    await delay(100)
  }
  browser = await chromium.launch({channel:'chrome'})
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  const errors = []
  page.on('pageerror',error=>errors.push(error.message))
  const journal = page.getByRole('region',{name:'Vocabulary journal'})
  const rows = journal.getByRole('listitem')
  const inspection = page.getByLabel('Object inspection')
  const hud = page.locator('.target')
  const inspected = []
  const observations = []
  const written = 'マグカップ', reading = 'まぐかっぷ', gloss = 'drinking cup with a handle'

  async function openJournal(){
    await page.keyboard.press('Tab')
    await journal.waitFor()
  }
  async function checkRows(action,expected){
    const visible = await rows.allInnerTexts()
    assert.deepEqual(visible,expected,action)
    const count = await page.getByLabel('Session discoveries').innerText()
    assert.equal(count,'Discoveries '+expected.length)
    observations.push({action,count,visible})
  }
  async function resume(){
    await page.getByRole('button',{name:'Resume'}).click()
    await page.locator('.aim').waitFor()
  }
  async function strafeTo(key,label){
    await page.keyboard.down(key)
    try {
      await page.waitForFunction(text=>document.querySelector('.target')?.textContent?.includes(text),
        label,{polling:'raf',timeout:5000})
    } finally {await page.keyboard.up(key)}
  }
  async function inspectMug(id){
    await page.keyboard.press('KeyF')
    const source = await inspection.locator('small').innerText()
    assert.equal(source,'Aimed object · '+id)
    await inspection.getByRole('heading',{name:written}).waitFor()
    inspected.push({source,written:await inspection.getByRole('heading').innerText()})
    await inspection.getByRole('button',{name:'Close inspection'}).click()
    await page.locator('.aim').waitFor()
  }

  await page.goto(url)
  await page.getByRole('button',{name:'Enter workshop'}).click()
  await hud.filter({hasText:'mug · Inspect'}).waitFor()
  await openJournal()
  await journal.getByText('Inspect an object to add your first word.').waitFor()
  await checkRows('Look at mug before inspection',[])
  await resume()
  const pack = '**/packs/ja-fixture-2.json'
  await page.route(pack,route=>route.fulfill({status:503,body:'Unavailable'}))
  await page.keyboard.press('KeyF')
  await inspection.getByRole('alert').filter({hasText:'503'}).waitFor()
  await inspection.getByRole('button',{name:'Close inspection'}).click()
  await page.locator('.aim').waitFor()
  await openJournal()
  await checkRows('Failed lookup',[])
  await page.unroute(pack)
  await resume()

  await inspectMug('mug')
  await openJournal()
  const full = [written,reading,gloss].join('\n')
  await checkRows('First physical mug',[full])
  await resume()
  await strafeTo('KeyD','mug spare · Inspect')
  await inspectMug('mug-spare')
  await openJournal()
  await checkRows('Second physical mug',[full])
  await journal.screenshot({path:'evidence/journal/two-mugs.png'})

  const readingBox = journal.getByLabel('Show reading')
  const translationBox = journal.getByLabel('Show translation')
  assert.ok(await readingBox.isChecked() && await translationBox.isChecked())
  await readingBox.uncheck()
  await checkRows('Translation only',[[written,gloss].join('\n')])
  await translationBox.uncheck()
  await checkRows('Written form only',[written])
  await readingBox.check()
  await checkRows('Reading only',[[written,reading].join('\n')])
  await resume()
  await openJournal()
  assert.ok(await readingBox.isChecked())
  assert.equal(await translationBox.isChecked(),false)
  await checkRows('Reopened journal',[[written,reading].join('\n')])
  await translationBox.check()
  await checkRows('Both fields restored',[full])
  await resume()
  await strafeTo('KeyA','worktop · Fixed')
  await page.keyboard.press('KeyF')
  await inspection.getByRole('heading',{name:'テーブル'}).waitFor()
  await inspection.getByRole('button',{name:'Close inspection'}).click()
  await page.locator('.aim').waitFor()
  await openJournal()
  await checkRows('Different concept adds a second word',[full,['テーブル','てーぶる','table'].join('\n')])
  await readingBox.uncheck()
  await translationBox.uncheck()
  await checkRows('Both words with optional fields hidden',[written,'テーブル'])
  assert.deepEqual(errors,[])
  await writeFile('evidence/journal/browser.json',JSON.stringify({
    date:new Date().toISOString(),browser:browser.version(),node:process.version,url,
    world:'workshop@4',pack:'ja-fixture@2',inspected,observations,errors
  },null,2)+'\n')
} finally {
  await browser?.close()
  if(server.exitCode===null){const done=once(server,'exit');server.kill();await done}
}
