import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 await p.goto('http://127.0.0.1:3000');await p.getByRole('button',{name:'Enter workshop'}).click()
 await p.waitForFunction(()=>document.pointerLockElement!==null);await p.mouse.down();await p.mouse.up()
 const snap=()=>p.evaluate(()=>window.workshopQA.snapshot())
 let s=await snap()
 assert.equal(s.grip?.id,'mug',JSON.stringify(s.grip))
 await p.evaluate(()=>window.workshopQA.act("stand",0,0.9,1.4,0,0.1));await p.waitForTimeout(350);await p.mouse.wheel(0,-120);await p.keyboard.down('KeyR');await p.mouse.move(80,0,{steps:5});await p.keyboard.up('KeyR')
 await p.waitForTimeout(450);const rotated=await snap()
 assert(rotated.grip.distance>s.grip.distance)
 console.log(rotated.grip,rotated.items.mug);assert(Math.hypot(...rotated.items.mug.q.slice(0,3))>0.03)
 await p.screenshot({path:'evidence/grab.png'})
 await p.mouse.down({button:'middle'});await p.mouse.up({button:'middle'})
 const thrown=await snap();assert.equal(thrown.grip,null);assert(Math.hypot(...thrown.items.mug.v)>1.5)
 const result=await p.evaluate(async()=>{
   const qa=window.workshopQA;await qa.reset()
   const act=(...args)=>qa.act(...args)
   act('stand',2.65,0.9,1.1,Math.PI/2,0);act('place','mug',3.35,1.675,1.1);act('grab')
   const initial=qa.snapshot().grip
   act('distance',2);act('step',100)
   const wall=qa.snapshot()
   act('drop');const dropped=qa.snapshot()
   act('place','tea-tin',3.35,1.675,1.1);act('grab');act('throw')
   return {initial,wall:wall.items.mug,heldAtWall:wall.grip,dropped:dropped.grip,restricted:qa.snapshot().grip}
 })
 assert.equal(result.initial?.id,'mug');assert.equal(result.heldAtWall?.id,'mug')
 assert(result.wall.p[0]>3.4&&result.wall.p[0]<3.8,JSON.stringify(result.wall))
 assert.equal(result.dropped,null);assert.equal(result.restricted?.id,'tea-tin')
 await writeFile('evidence/grab.json',JSON.stringify({initial:s.grip,rotated:rotated.items.mug,thrown:thrown.items.mug,...result},null,2))
}finally{await b.close()}



