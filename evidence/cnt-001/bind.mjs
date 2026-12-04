import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const dir='evidence/cnt-001/'
const before=JSON.parse(await readFile(dir+'before-bindings.draft.json'))
const {placed}=JSON.parse(await readFile(dir+'authoring.json'))
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1440,height:960}})
const button=name=>page.getByRole('button',{name,exact:true})
const status=page.locator('[data-file-status]')
const changed=[]
async function save(){
  const event=page.waitForEvent('download')
  await button('Save draft').click()
  return readFile(await (await event).path())
}
try{
  await page.goto('http://127.0.0.1:4361/?draft=empty')
  await page.locator('.construction[data-ready=true]').waitFor()
  await page.getByLabel('Load draft').setInputFiles(dir+'before-bindings.draft.json')
  await status.filter({hasText:'Loaded before-bindings.draft.json'}).waitFor()
  await button('Objects').click()
  const expected=structuredClone(before.draft)
  for(const row of placed){
    const entity=expected.objects.entities.find(e=>e.id===row.id)
    const binding={type:'inspectable',conceptId:row.concept,interactionDistance:2.5}
    const existing=entity.components.find(c=>c.type==='inspectable')
    if(existing){
      assert.deepEqual(existing,binding)
      continue
    }
    await page.locator('[data-entity="'+row.id+'"]').click()
    await page.getByLabel('Component type').selectOption('Vocabulary')
    await page.getByLabel('Component reference').fill(row.concept)
    await button('Apply component').click()
    entity.components.push(binding)
    assert.deepEqual(JSON.parse(await page.locator('[data-components]').innerText()),entity.components)
    changed.push(row.id)
  }
  const bytes=await save()
  const file=JSON.parse(bytes)
  expected.structure.revision+=changed.length
  assert.deepEqual(file.draft,expected,'all fields except the new components and revision are stable')
  await page.reload()
  await page.locator('.construction[data-ready=true]').waitFor()
  assert.equal(JSON.parse(await page.locator('[data-record=draft]').textContent()).floor,null)
  await page.getByLabel('Load draft').setInputFiles({name:'kitchen.draft.json',mimeType:'application/json',buffer:bytes})
  await status.filter({hasText:'Loaded kitchen.draft.json'}).waitFor()
  const reopened=JSON.parse(await save())
  assert.deepEqual(reopened,file)
  await page.screenshot({path:dir+'reopened.png'})
  await writeFile(dir+'kitchen.draft.json',bytes)
  await writeFile(dir+'bindings.json',JSON.stringify({date:new Date().toISOString(),browser:browser.version(),
    before:before.sha256,saved:file.sha256,reopened:reopened.sha256,revision:file.draft.structure.revision,
    changed,stableWorldId:file.draft.structure.worldId,entities:placed.map(({id,label,concept})=>({id,label,concept})),
    completeDocumentComparison:true},null,2)+'\n')
}finally{await browser.close()}
