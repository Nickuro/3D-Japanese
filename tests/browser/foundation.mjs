import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:3000')
  await page.getByRole('button',{name:'Enter workshop'}).waitFor({timeout:60000})
  const report=await page.evaluate(async()=>{
    const qa=window.workshopQA
    const counts=[]
    for(let i=0;i<10;i++){await qa.unload();counts.push(qa.counts());await qa.load()}
    qa.act('place','mug',1.8,1.14,0)
    qa.act('step',180)
    return {counts,drop:qa.snapshot().items.mug,loaded:qa.counts()}
  })
  assert(report.counts.every(c=>c.inputs===0&&c.meshes===0&&c.bodies===0&&c.scenes===0&&c.textures===report.counts[0].textures))
  assert(Math.abs(report.drop.p[1]-0.14)<0.02,'drop '+JSON.stringify(report.drop))
  await page.getByRole('button',{name:'Enter workshop'}).click()
  await page.waitForFunction(()=>document.pointerLockElement!==null)
  await page.keyboard.down('KeyD');await page.waitForTimeout(500);await page.keyboard.up('KeyD')
  const moved=await page.evaluate(()=>window.workshopQA.snapshot().player)
  assert(moved[0]>0.25,'move '+JSON.stringify(moved))
  await page.keyboard.press('Tab')
  await page.getByRole('heading',{name:'Journal'}).waitFor()
  assert.equal(await page.evaluate(()=>document.pointerLockElement),null)
  await page.getByRole('button',{name:'Resume'}).click()
  await page.waitForFunction(()=>document.pointerLockElement!==null)
  await page.keyboard.down('ShiftLeft');await page.keyboard.down('KeyD');await page.waitForTimeout(2300);await page.keyboard.up('KeyD');await page.keyboard.up('ShiftLeft')
  const wall=await page.evaluate(()=>window.workshopQA.snapshot().player)
  assert(wall[0]>3.35&&wall[0]<3.8,'wall '+JSON.stringify(wall))
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({drop:report.drop.p,moved,wall,unloaded:report.counts[0]}))
  await writeFile('evidence/foundation-browser.json',JSON.stringify({...report,moved,wall,errors,browser:browser.version()},null,2))
}finally{await browser.close()}
