import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage()
  await page.goto(process.env.GAME_URL)
  const select=id=>page.locator('[data-entity="'+id+'"]').click()
  await select('tea-mug')
  assert.equal(await page.locator('[data-field=id]').innerText(),'tea-mug')
  assert.equal(await page.getByLabel('Parent entity').inputValue(),'table')
  await select('table')
  assert.equal(await page.locator('[data-field=id]').innerText(),'table')
  await page.getByLabel('Parent entity').selectOption('tea-mug')
  await page.getByRole('button',{name:'Apply parent'}).click()
  const cycle=await page.getByRole('alert').innerText()
  assert.match(cycle,/entities\.1\.parentId.*table.*cycle/)
  assert.equal(await page.getByLabel('Parent entity').inputValue(),'')
  await select('tea-mug')
  assert.equal(await page.getByLabel('Parent entity').inputValue(),'table')
  await page.getByLabel('Parent entity').selectOption('')
  await page.getByRole('button',{name:'Apply parent'}).click()
  await select('table');await select('tea-mug')
  assert.equal(await page.getByLabel('Parent entity').inputValue(),'')
  await writeFile('evidence/editor-foundation/hierarchy.json',JSON.stringify({browser:browser.version(),selected:['tea-mug','table'],cycle,afterRejection:{table:null,'tea-mug':'table'},afterDetach:{'tea-mug':null}},null,2))
}finally{await browser.close()}
