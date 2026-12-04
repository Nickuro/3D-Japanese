import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFile} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium} from 'playwright-core'

const port = process.env.INSPECTION_PORT ?? '4369'
const url = 'http://127.0.0.1:' + port
const server = spawn(process.execPath, ['apps/game/.output/server/index.mjs'], {
  env: {...process.env, NITRO_HOST:'127.0.0.1', NITRO_PORT:port}, windowsHide:true
})
let browser
try {
  for(let i=0;i<100;i++){
    if(server.exitCode!==null)throw Error('Game server exited')
    if(await fetch(url).then(r=>r.ok,()=>false))break
    await delay(100)
  }
  browser = await chromium.launch({channel:'chrome'})
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  const observations = []
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url)
  await page.getByRole('button',{name:'Enter workshop'}).click()
  const hud = page.locator('.target')
  const panel = page.getByLabel('Object inspection')
  const counter = page.getByLabel('Session discoveries')
  async function observe(action, expected, locator=hud){
    const count = await counter.innerText()
    assert.equal(count,'Discoveries '+expected,action)
    observations.push({action,count,visible:await locator.innerText()})
  }
  async function confirmEntry(word,reading,gloss,expected,source){
    await panel.getByRole('heading',{name:word,exact:true}).waitFor()
    for(const field of [reading,gloss,source])await panel.getByText(field,{exact:true}).waitFor()
    await observe('Explicit inspection',expected,panel)
  }
  await hud.filter({hasText:'mug · Inspect'}).waitFor()
  await observe('Look at mug',0)
  assert.equal(await page.getByText('マグカップ',{exact:true}).count(),0)
  await page.keyboard.press('KeyE')
  await hud.filter({hasText:'mug · Held'}).waitFor()
  await observe('Grab mug',0)
  assert.equal(await page.getByText('マグカップ',{exact:true}).count(),0)

  const packPath = '**/packs/ja-fixture-2.json'
  await page.route(packPath,r=>r.fulfill({status:503,body:'Fixture unavailable'}))
  await page.keyboard.press('KeyF')
  await panel.getByRole('alert').waitFor()
  await observe('Pack unavailable during inspection',0,panel)
  await page.unroute(packPath)
  await panel.getByRole('button',{name:'Retry lookup'}).click()
  await confirmEntry('マグカップ','まぐかっぷ','drinking cup with a handle',1,'Held object · mug')
  await panel.screenshot({path:'evidence/inspection/held-mug.png'})
  await panel.getByRole('button',{name:'Close inspection'}).click()
  await hud.filter({hasText:'mug · Held'}).waitFor()
  await observe('Resume holding',1)
  await page.keyboard.press('KeyF')
  await confirmEntry('マグカップ','まぐかっぷ','drinking cup with a handle',1,'Held object · mug')
  await panel.getByRole('button',{name:'Close inspection'}).click()
  await hud.filter({hasText:'mug · Held'}).waitFor()
  await page.keyboard.press('KeyE')
  await page.keyboard.down('KeyD')
  try {await hud.filter({hasText:'worktop · Fixed'}).waitFor({timeout:3000})}
  finally {await page.keyboard.up('KeyD')}
  await observe('Look at fixed worktop',1)
  await page.keyboard.press('KeyE')
  await observe('Attempt to grab fixed worktop',1)
  await page.mouse.down({button:'right'})
  await page.mouse.up({button:'right'})
  await confirmEntry('テーブル','てーぶる','table',2,'Aimed object · worktop')
  await panel.screenshot({path:'evidence/inspection/fixed-table.png'})
  await panel.getByRole('button',{name:'Close inspection'}).click()
  await hud.filter({hasText:'worktop · Fixed'}).waitFor()
  await observe('Resume at fixed worktop',2)
  await page.goto(url+'/study')
  await page.getByText('ja-fixture@1 · mug · ja.mug.1',{exact:true}).waitFor()
  await page.getByRole('heading',{name:'マグカップ'}).waitFor()
  assert.deepEqual(errors,[])
  await writeFile('evidence/inspection/browser.json',JSON.stringify({
    date:new Date().toISOString(),browser:browser.version(),node:process.version,
    url,world:'workshop@4',pack:'ja-fixture@2',observations,studyV1Lookup:true,errors
  },null,2)+'\n')
} finally {
  await browser?.close()
  if(server.exitCode===null){const done=once(server,'exit');server.kill();await done}
}
