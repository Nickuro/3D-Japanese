import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const b=await chromium.launch({channel:'chrome'})
try{
  const p=await b.newPage()
  await p.goto(process.env.GAME_URL)
  await p.getByRole('button',{name:'Enter workshop'}).waitFor()
  await p.route('**/worlds/tea-study-v1.json',async r=>{
    const world=await (await r.fetch()).json()
    world.dependencies.push({id:'unlisted-pot',version:1})
    await r.fulfill({json:world})
  })
  await p.getByRole('link',{name:'Tea study'}).click()
  await p.getByRole('status').filter({hasText:'unlisted-pot@1'}).waitFor()
  const missing=await p.getByRole('status').innerText()
  await p.unroute('**/worlds/tea-study-v1.json')
  const requests=[]
  p.on('response',r=>{if(r.url().endsWith('.glb'))requests.push([new URL(r.url()).pathname,r.status()])})
  await p.route('**/kitchen.mug-v1.glb',r=>r.fulfill({status:503}))
  await p.getByRole('button',{name:'Retry'}).click()
  await p.getByRole('status').filter({hasText:'kitchen.mug HTTP 503'}).waitFor()
  const production=process.env.CHECK_PRODUCTION==='1'
  const cleaned=await p.evaluate(()=>window.workshopQA?.counts()??null)
  if(production)assert.equal(cleaned,null)
  else assert(cleaned && Object.values(cleaned).every(v=>v===0))
  assert.deepEqual(requests.map(r=>r[1]),[200,503])
  await p.unroute('**/kitchen.mug-v1.glb')
  await p.getByRole('button',{name:'Retry'}).click()
  await p.getByRole('button',{name:'Enter workshop'}).click()
  await p.locator('.aim').waitFor()
  const ids=await p.evaluate(()=>window.workshopQA?Object.keys(window.workshopQA.snapshot().items):null)
  if(!production)assert.deepEqual(ids,['floor','table','tea-mug'])
  assert.deepEqual(requests.map(r=>r[1]),[200,503,200,200])
  await p.screenshot({path:'evidence/editor-foundation/tea-study.png'})
  await writeFile('evidence/editor-foundation/'+(production?'world-production':'world')+'.json',JSON.stringify({browser:b.version(),pin:'tea-study@1',missing,requests,cleaned,ids},null,2))
}finally{await b.close()}

