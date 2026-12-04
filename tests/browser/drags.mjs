import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome'})
try {
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 await p.goto(process.env.GAME_URL ?? 'http://127.0.0.1:3000')
 await p.getByRole('button',{name:'Enter workshop'}).click()
 await p.waitForFunction(()=>!!document.pointerLockElement)
 const observations={}
 for(const [id,x,y,z,pitch] of [['cabinet-door',-2,0.9,-1.0,-0.47],['drawer',0,0.6,-1.62,-0.68]]){
   await p.evaluate(async ([x,y,z,pitch])=>{
     await window.workshopQA.reset()
     window.workshopQA.act('stand',x,y,z,0,pitch)
   },[x,y,z,pitch])
   await p.keyboard.press('KeyE')
   const initial=await p.evaluate(()=>window.workshopQA.snapshot().grip)
   assert.equal(initial?.id,id,JSON.stringify(initial))
   if(id==='drawer'){await p.keyboard.down('ControlLeft');for(let i=0;i<4;i++)await p.mouse.wheel(0,120)}
   await p.keyboard.down('KeyS');await p.waitForTimeout(400);await p.keyboard.up('KeyS')
   await p.waitForTimeout(300)
   const end=await p.evaluate(id=>window.workshopQA.snapshot().items[id],id)
   if(id==='drawer')assert(end.p[2]>-2.38,JSON.stringify(end))
   else assert(Math.abs(end.q[1])>0.15,JSON.stringify(end))
   await p.screenshot({path:(process.env.EVIDENCE_DIR ?? 'evidence')+'/'+id+'.png'})
   observations[id]={initial,end}
   await p.keyboard.press('KeyE')
 }
 await writeFile((process.env.EVIDENCE_DIR ?? 'evidence')+'/playable-drags.json',JSON.stringify(observations,null,2))
} finally {await browser.close()}



