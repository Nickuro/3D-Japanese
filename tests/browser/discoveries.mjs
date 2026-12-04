import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFile} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium} from 'playwright-core'

const evidenceDir = process.env.EVIDENCE_DIR ?? 'evidence/discoveries'
const port = process.env.DISCOVERY_PORT ?? '4383'
const url = 'http://127.0.0.1:' + port
const server = spawn(process.execPath,['apps/game/.output/server/index.mjs'], {
  env:{...process.env,NITRO_HOST:'127.0.0.1',NITRO_PORT:port}, windowsHide:true,stdio:'ignore'
})
let browser
try {
  for(let attempt=0;attempt<100;attempt++){
    if(server.exitCode!==null)throw Error('Production game exited')
    if(await fetch(url).then(r=>r.ok,()=>false))break
    await delay(100)
  }
  browser = await chromium.launch({channel:'chrome'})
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  const errors = [], observations = [], inspections = []
  page.on('pageerror',e=>errors.push(e.message))
  const journal = page.getByRole('region',{name:'Vocabulary journal'})
  const inspection = page.getByLabel('Object inspection')
  const hud = page.locator('.target')
  const expectedRow = 'マグカップ\nまぐかっぷ\ndrinking cup with a handle'
  async function enter(){
    await page.getByRole('button',{name:'Enter workshop'}).click()
    await hud.filter({hasText:'mug · Inspect'}).waitFor()
  }
  async function inspect(id){
    await page.keyboard.press('KeyF')
    await inspection.getByRole('heading',{name:'マグカップ'}).waitFor()
    const source = await inspection.locator('small').innerText()
    assert.equal(source,'Aimed object · '+id)
    inspections.push(source)
    await inspection.getByRole('button',{name:'Close inspection'}).click()
    await page.locator('.aim').waitFor()
  }
  async function openJournal(){
    await page.keyboard.press('Tab')
    await journal.waitFor()
  }
  async function resume(){
    await page.getByRole('button',{name:'Resume'}).click()
    await page.locator('.aim').waitFor()
  }
  async function records(tab=page){
    return tab.evaluate(()=>new Promise((resolve,reject)=>{
      const request=indexedDB.open('room-guest',1)
      request.onerror=()=>reject(request.error)
      request.onsuccess=()=>{
        const db=request.result
        const tx=db.transaction('learning')
        const store=tx.objectStore('learning')
        const keys=store.getAllKeys(), values=store.getAll()
        tx.oncomplete=()=>{
          db.close()
          resolve(keys.result.map((key,i)=>({key,value:values.result[i]})))
        }
      }
    }))
  }
  let first
  async function checkpoint(action){
    const rows=await journal.getByRole('listitem').allInnerTexts()
    const count=await page.getByLabel('Session discoveries').innerText()
    assert.deepEqual(rows,[expectedRow])
    assert.equal(count,'Discoveries 1')
    const data=await records()
    const discoveries=data.filter(r=>Array.isArray(r.key))
    assert.equal(discoveries.length,1)
    const [record]=discoveries
    assert.deepEqual(record.key,['discovery','ja','ja.mug'])
    assert.equal(record.value.entry.sense.id,'ja.mug.1')
    assert.equal(record.value.entry.version,2)
    assert.ok(Number.isFinite(Date.parse(record.value.discoveredAt)))
    if(first)assert.deepEqual(record,first)
    else first=record
    assert.equal(data.find(r=>r.key==='ja.mug.1')?.value.text,'Study note before discovery')
    observations.push({action,count,rows,storedDiscoveries:discoveries.length,firstDiscoveredAt:record.value.discoveredAt})
  }

  await page.goto(url)
  await page.getByRole('link',{name:'Japanese study'}).click()
  await page.getByLabel('My study note').fill('Study note before discovery')
  await page.getByRole('button',{name:'Save changes'}).click()
  await page.getByText('Saved on this device').waitFor()
  await page.getByRole('link',{name:'Return to workshop'}).click()
  await enter()
  assert.equal(await page.getByLabel('Session discoveries').innerText(),'Discoveries 0')
  assert.equal(await page.evaluate(()=>typeof window.workshopQA),'undefined','Expected production game')
  // An earlier synonym must not displace the preferred Japanese sense.
  const packPath='**/packs/ja-fixture-2.json'
  let preferredFixtureLoaded=false
  await page.route(packPath,async route=>{
    const response=await route.fetch()
    const data=await response.json()
    const pack=data.packs.find(p=>p.targetLanguage==='ja')
    pack.lexemes.unshift({id:'ja.mug.short',language:'ja',writtenForm:'マグ',reading:'まぐ',partOfSpeech:'noun'})
    pack.senses.unshift({id:'ja.mug.short.1',conceptId:'mug',lexemeId:'ja.mug.short',preferred:false})
    pack.glosses.unshift({senseId:'ja.mug.short.1',language:'en',text:'mug (short form)'})
    preferredFixtureLoaded=true
    await route.fulfill({response,json:data})
  })
  await inspect('mug')
  assert.ok(preferredFixtureLoaded)
  await page.unroute(packPath)
  await openJournal()
  await checkpoint('First mug')
  await resume()
  await page.keyboard.down('KeyD')
  try {
    await page.waitForFunction(()=>document.querySelector('.target')?.textContent?.includes('mug spare · Inspect'),null,{polling:'raf',timeout:5000})
  } finally {await page.keyboard.up('KeyD')}
  await inspect('mug-spare')
  await openJournal()
  await checkpoint('Equivalent mug')

  await page.reload()
  await enter()
  await openJournal()
  await checkpoint('Full page refresh before reinspection')
  await resume()
  await page.keyboard.press('KeyE')
  await hud.filter({hasText:'mug · Held'}).waitFor()
  await page.keyboard.down('KeyD')
  try {await delay(330)} finally {await page.keyboard.up('KeyD')}
  await openJournal()
  await page.getByRole('button',{name:'Reset room'}).click()
  await resume()
  await hud.filter({hasText:'mug · Inspect'}).waitFor()
  await openJournal()
  await checkpoint('Room reset after carrying mug')
  await journal.screenshot({path:evidenceDir+'/after-reset.png'})

  // Isolated fresh guest. Abort the transaction after IndexedDB accepts the insert.
  const other = await browser.newPage()
  other.on('pageerror',e=>errors.push(e.message))
  await other.goto(url)
  await other.getByRole('button',{name:'Enter workshop'}).click()
  await other.locator('.target').filter({hasText:'mug · Inspect'}).waitFor()
  await other.evaluate(()=>{
    const add=IDBObjectStore.prototype.add
    IDBObjectStore.prototype.add=function(...args){
      const request=add.apply(this,args)
      IDBObjectStore.prototype.add=add
      request.addEventListener('success',()=>this.transaction.abort())
      return request
    }
  })
  await other.keyboard.press('KeyF')
  const alert=other.getByRole('alert')
  await alert.waitFor()
  const failure=await alert.innerText()
  assert.match(failure,/Unsaved discoveries: 1/)
  assert.deepEqual(await records(other),[])
  await other.getByRole('button',{name:'Close inspection'}).click()
  await other.locator('.aim').waitFor()
  await other.keyboard.press('Tab')
  await other.getByRole('region',{name:'Vocabulary journal'}).waitFor()
  assert.deepEqual(await other.getByRole('listitem').allInnerTexts(),[expectedRow])
  await other.getByRole('button',{name:'Retry save'}).click()
  await alert.waitFor({state:'hidden'})
  await other.reload()
  await other.getByRole('button',{name:'Enter workshop'}).click()
  await other.locator('.aim').waitFor()
  await other.keyboard.press('Tab')
  await other.getByRole('region',{name:'Vocabulary journal'}).waitFor()
  const retryRows=await other.getByRole('listitem').allInnerTexts()
  assert.deepEqual(retryRows,[expectedRow])
  const retried=await records(other)
  assert.equal(retried.length,1)
  assert.deepEqual(retried[0].key,first.key)
  assert.deepEqual(errors,[])
  await writeFile(evidenceDir+'/browser.json',JSON.stringify({
    date:new Date().toISOString(),node:process.version,browser:browser.version(),url,world:'workshop@4',
    inspections,observations,first,previousStudyNotePreserved:true,
    resolution:{firstSense:'ja.mug.short.1',selectedSense:first.value.entry.sense.id,
      written:first.value.entry.lexeme.writtenForm,reading:first.value.entry.lexeme.reading,gloss:first.value.entry.gloss},
    failedWrite:{message:failure,committedAfterAbort:0,retryRows,committedAfterRetry:retried.length},errors
  },null,2)+'\n')
} finally {
  await browser?.close()
  if(server.exitCode===null){const done=once(server,'exit');server.kill();await done}
}
