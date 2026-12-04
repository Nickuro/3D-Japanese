import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const base=process.env.GAME_URL ?? 'http://127.0.0.1:3225'
const dir='evidence/ast-005'
const fixtures='apps/game/public/fixtures'
const original=await readFile(fixtures+'/door-v3.glb')
function controlPayload(){
  const end=20+original.readUInt32LE(12)
  const doc=JSON.parse(original.toString('utf8',20,end))
  const named=name=>doc.nodes.find(n=>n.name===name)
  named('PIVOT_door').translation[0]+=.3
  named('PART_door').translation[0]-=.3
  named('COL_door').translation=[0,0,.4]
  named('COL_door').scale[2]=.28
  const json=Buffer.from(JSON.stringify(doc))
  const padded=Buffer.alloc(Math.ceil(json.length/4)*4,32)
  json.copy(padded)
  const bytes=Buffer.concat([original.subarray(0,20),padded,original.subarray(end)])
  bytes.writeUInt32LE(bytes.length,8)
  bytes.writeUInt32LE(padded.length,12)
  return bytes
}
const browser=await chromium.launch({channel:'chrome'})
try{
  const results=[]
  for(const control of [false,true]){
    const page=await browser.newPage()
    if(control){
      const bytes=controlPayload()
      const records=JSON.parse(await readFile(fixtures+'/door-export.json','utf8'))
      records[0].sha256=createHash('sha256').update(bytes).digest('hex')
      await page.route('**/fixtures/door-export.json',r=>r.fulfill({json:records}))
      await page.route('**/fixtures/door-v3.glb',r=>r.fulfill({body:bytes,contentType:'model/gltf-binary'}))
    }
    const loaded=page.waitForResponse(r=>r.url().endsWith('/door-v3.glb'))
    await page.goto(base+'/?prototype=door-check')
    await page.getByRole('button',{name:'Enter workshop'}).waitFor()
    assert.equal((await loaded).status(),200)
    const row=await page.evaluate(async control=>{
      const qa=window.workshopQA, id='cabinet-door', pivotX=control?-.345:-.645
      const initial=qa.snapshot().items[id].p
      function step(n){qa.act('step',n)}
      function drop(z){
        qa.act('place','mug',initial[0],2.1,z)
        step(100)
        return qa.snapshot().items.mug.p
      }
      const supported=drop(initial[2]+(control?.4:0))
      await qa.reset()
      const missed=drop(initial[2]+(control?0:.4))
      await qa.reset()
      let drift=0
      for(let i=0;i<100;i++){
        qa.act('push',id,0,0,.28,.52,0,0)
        step(1)
        const {p,q}=qa.snapshot().items[id]
        const angle=2*Math.atan2(q[1],q[3])
        drift=Math.max(drift,Math.hypot(p[0]+pivotX*Math.cos(angle)-initial[0]-pivotX,p[2]-pivotX*Math.sin(angle)-initial[2]))
      }
      const body=qa.snapshot().items[id]
      return {control,initial,supported,missed,angle:(2*Math.atan2(body.q[1],body.q[3])*180/Math.PI+540)%360-180,maxPivotDrift:drift}
    },control)
    console.log(row)
    assert(row.supported[1]>1.68 && row.supported[1]<1.76 && row.missed[1]<.22)
    assert(Math.abs(row.angle)>80 && Math.abs(row.angle)<110 && row.maxPivotDrift<.025)
    if(!control){
      await page.getByRole('button',{name:'Enter workshop'}).click()
      await page.evaluate(async()=>{
        const qa=window.workshopQA
        await qa.reset()
        qa.act('stand',-2.02,.9,1.45,0,-.46)
      })
      await page.keyboard.press('KeyE')
      row.grabbed=await page.evaluate(()=>window.workshopQA.snapshot().grip?.id)
      assert.equal(row.grabbed,'cabinet-door')
      await page.keyboard.down('KeyS')
      await page.waitForTimeout(480)
      await page.keyboard.up('KeyS')
      await page.waitForTimeout(350)
      row.dragAngle=await page.evaluate(()=>{
        const q=window.workshopQA.snapshot().items['cabinet-door'].q
        return (2*Math.atan2(q[1],q[3])*180/Math.PI+540)%360-180
      })
      assert(row.dragAngle< -15,row.dragAngle)
      await page.screenshot({path:dir+'/exported-door-drag.png'})
    }
    results.push(row)
    await page.close()
  }
  await writeFile(dir+'/door-physics.json',JSON.stringify({browser:browser.version(),results},null,2))
}finally{await browser.close()}

