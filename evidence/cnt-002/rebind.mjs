import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const source='evidence/cnt-001/'
const dir='evidence/cnt-002/'
const before=JSON.parse(await readFile(source+'before-bindings.draft.json','utf8'))
const {placed}=JSON.parse(await readFile(source+'authoring.json','utf8'))
const excludedSurfaces=new Set([
  'kitchen.table-70f617e7-3480-4fe2-a73d-eb1c57d7e25e',
  'kitchen.table-70651b5f-ce07-4041-8502-0593d7f6e20b',
  'kitchen.table-f575e233-da50-4a4c-bd9d-9ac8ff08d54a'
])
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
  await page.getByLabel('Load draft').setInputFiles(source+'before-bindings.draft.json')
  await status.filter({hasText:'Loaded before-bindings.draft.json'}).waitFor()
  await button('Objects').click()
  const expected=structuredClone(before.draft)
  for(const row of placed){
    const entity=expected.objects.entities.find(e=>e.id===row.id)
    assert.ok(entity,'Stable entity exists: '+row.id)
    const existing=entity.components.find(c=>c.type==='inspectable')
    if(excludedSurfaces.has(row.id)){
      assert.equal(existing,undefined,'Counter must not be vocabulary-bound: '+row.id)
      continue
    }
    const binding={type:'inspectable',conceptId:row.concept,interactionDistance:2.5}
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
  assert.deepEqual(file.draft,expected,'Only intended vocabulary components and revision differ')
  const counters=file.draft.objects.entities.filter(e=>excludedSurfaces.has(e.id))
  assert.equal(counters.length,3)
  assert.ok(counters.every(e=>!e.components.some(c=>c.type==='inspectable')))
  const diningTable=file.draft.objects.entities.find(e=>e.name==='dining table')
  assert.ok(diningTable.components.some(c=>c.type==='inspectable'&&c.conceptId==='table'))
  await page.reload()
  await page.locator('.construction[data-ready=true]').waitFor()
  assert.equal(JSON.parse(await page.locator('[data-record=draft]').textContent()).floor,null)
  await page.getByLabel('Load draft').setInputFiles({
    name:'kitchen.draft.json',mimeType:'application/json',buffer:bytes
  })
  await status.filter({hasText:'Loaded kitchen.draft.json'}).waitFor()
  const reopened=JSON.parse(await save())
  assert.deepEqual(reopened,file)
  await page.screenshot({path:dir+'rebound-editor.png'})
  await writeFile(dir+'kitchen.draft.json',bytes)
  await writeFile(dir+'bindings.json',JSON.stringify({
    date:new Date().toISOString(),browser:browser.version(),
    before:before.sha256,saved:file.sha256,reopened:reopened.sha256,
    revision:file.draft.structure.revision,changed,
    excludedSurfaces:[...excludedSurfaces],
    stableEntityIds:file.draft.objects.entities.map(e=>e.id).sort(),
    inspectableInstances:file.draft.objects.entities.filter(e=>e.components.some(c=>c.type==='inspectable')).length,
    tableBindings:file.draft.objects.entities.filter(e=>e.components.some(c=>c.type==='inspectable'&&c.conceptId==='table')).map(e=>e.id),
    completeDocumentComparison:true
  },null,2)+'\n')
}finally{await browser.close()}
