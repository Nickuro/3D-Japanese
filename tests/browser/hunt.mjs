import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFile} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium} from 'playwright-core'

const evidenceDir = process.env.EVIDENCE_DIR ?? 'evidence/hunt'
const port=process.env.HUNT_PORT??'4386'
const url='http://127.0.0.1:'+port
const server=spawn(process.execPath,['apps/game/.output/server/index.mjs'],{
  env:{...process.env,NITRO_HOST:'127.0.0.1',NITRO_PORT:port},windowsHide:true,stdio:'ignore'
})
let browser
try{
  for(let attempt=0;attempt<100;attempt++){
    if(server.exitCode!==null)throw Error('Game exited before replay')
    if(await fetch(url).then(r=>r.ok,()=>false))break
    await delay(100)
  }
  browser=await chromium.launch({channel:'chrome'})
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const hunt=page.getByRole('region',{name:'Vocabulary hunt'})
  const message=hunt.getByRole('status')
  const start=page.getByRole('button',{name:'Start hunt'})
  const target=page.locator('.target')
  const count=page.getByLabel('Session discoveries')
  const errors=[], observations=[]
  page.on('pageerror',e=>errors.push(e.message))
  async function observe(action){
    observations.push({action,hunt:await hunt.innerText(),discoveries:await count.innerText()})
  }
  async function strafeUntil(label){
    await page.keyboard.down('KeyD')
    try {
      await page.waitForFunction(text=>document.querySelector('.target')?.textContent?.includes(text),
        label,{polling:'raf',timeout:5000})
    } finally {await page.keyboard.up('KeyD')}
  }
  async function beginMugHunt(){
    await start.click()
    await hunt.getByText('マグカップ',{exact:true}).waitFor()
    await page.locator('.aim').waitFor()
    assert.equal(await count.innerText(),'Discoveries 1')
  }
  async function select(label){
    await target.filter({hasText:label}).waitFor()
    observations.push({action:'Selected target',target:await target.innerText()})
    await page.keyboard.press('KeyE')
  }

  await page.goto(url)
  await start.click()
  await message.filter({hasText:'No discovered words are within reach'}).waitFor()
  assert.equal(await count.innerText(),'Discoveries 0')
  await observe('Fresh guest starts hunt')
  await page.getByRole('button',{name:'Enter workshop'}).click()
  await target.filter({hasText:'mug · Inspect'}).waitFor()
  await page.keyboard.press('KeyF')
  const inspection=page.getByLabel('Object inspection')
  await inspection.getByRole('heading',{name:'マグカップ'}).waitFor()
  assert.equal(await inspection.locator('small').innerText(),'Aimed object · mug')
  await page.reload()
  await beginMugHunt()
  await select('mug · Select')
  await message.filter({hasText:'Hunt complete! マグカップ · 1 selection.'}).waitFor()
  await observe('Previously discovered original completes hunt')

  await beginMugHunt()
  await strafeUntil('worktop · Fixed')
  await select('worktop · Fixed · Select')
  await message.filter({hasText:'Try again'}).waitFor()
  await observe('Wrong fixed table keeps round active')
  await hunt.screenshot({path:evidenceDir+'/wrong-target.png'})
  await strafeUntil('mug spare · Select')
  await select('mug spare · Select')
  await message.filter({hasText:'Hunt complete! マグカップ · 2 selections.'}).waitFor()
  await observe('Previously uninspected equivalent mug completes same round')
  await hunt.screenshot({path:evidenceDir+'/equivalent.png'})

  await page.getByRole('button',{name:'Resume'}).click()
  await page.keyboard.down('KeyS')
  try {await target.waitFor({state:'hidden'});await delay(900)}
  finally {await page.keyboard.up('KeyS')}
  await page.keyboard.press('Tab')
  await page.getByRole('region',{name:'Vocabulary journal'}).waitFor()
  await start.click()
  await message.filter({hasText:'No discovered words are within reach'}).waitFor()
  assert.equal(await count.innerText(),'Discoveries 1')
  await observe('Known vocabulary outside inspection reach')
  await hunt.screenshot({path:evidenceDir+'/insufficient.png'})
  await page.getByRole('button',{name:'Reset room'}).click()
  await beginMugHunt()
  await select('mug · Select')
  await message.filter({hasText:'Hunt complete!'}).waitFor()
  await observe('Back in reach after reset')
  assert.deepEqual(errors,[])
  await writeFile(evidenceDir+'/browser.json',JSON.stringify({
    date:new Date().toISOString(),browser:browser.version(),node:process.version,url,
    world:'workshop@4',pack:'ja-fixture@2',observations,errors
  },null,2)+'\n')
}finally{
  await browser?.close()
  if(server.exitCode===null){const done=once(server,'exit');server.kill();await done}
}
