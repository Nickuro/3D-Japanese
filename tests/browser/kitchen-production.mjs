import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const inventory=JSON.parse(await readFile('apps/game/public/fixtures/kitchen-prototypes.json','utf8'))
const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage()
  const errors=[],entered=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const key of ['door-check',...Object.keys(inventory)]) {
    await page.goto(process.env.GAME_URL+'/?prototype='+key)
    await page.getByRole('button',{name:'Enter workshop'}).click()
    await page.locator('.aim').waitFor()
    assert.equal(await page.evaluate(()=>typeof window.workshopQA),'undefined')
    entered.push(key)
  }
  assert.deepEqual(errors,[])
  await writeFile('evidence/ast-005/production.json',JSON.stringify({browser:browser.version(),entered,errors},null,2))
}finally{await browser.close()}
