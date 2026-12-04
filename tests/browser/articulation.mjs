import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage();await p.goto(process.env.GAME_URL ?? 'http://127.0.0.1:3000');await p.getByRole('button',{name:'Enter workshop'}).waitFor()
 const report=await p.evaluate(async()=>{
  const qa=window.workshopQA,act=qa.act,rows=[]
  function drive(id,x,y,z,off=0){for(let i=0;i<90;i++){act('push',id,x,y,z,off,0,0);act('step',1)}return qa.snapshot().items[id]}
  for(const id of ['cabinet-door','fridge-door']){
   await qa.reset()
   const pivot=id==='cabinet-door'?0.645:0.47
   const open=drive(id,0,0,0.32,pivot)
   const closed=drive(id,0,0,-0.32,pivot)
   rows.push({id,open,closed})
  }
  await qa.reset();const drawer=[]
  for(let i=0;i<2;i++){drawer.push(drive('drawer',0.15,0.1,0.4));drawer.push(drive('drawer',-0.1,0,-0.4))}
  await qa.reset();act('place','mug',-2.45,1,-2.75);act('step',120)
  const stored=qa.snapshot().items.mug
  const cabinet=drive('cabinet-door',0,0,0.3,0.6);drive('cabinet-door',0,0,-0.3,0.6)
  const retained=qa.snapshot().items.mug
  await qa.reset();act('grab');const grip=qa.snapshot().grip
  act('place','mug',0,-5,0);act('step',1)
  const recovered=qa.snapshot()
  await qa.reset();const reset=qa.snapshot()
  return {rows,drawer,stored,cabinet,retained,grip,recovered:recovered.items.mug,afterGrip:recovered.grip,resetDrawer:reset.items.drawer,resetDoor:reset.items['cabinet-door']}
 })

 for(const r of report.rows){const angle=q=>(2*Math.atan2(q[1],q[3])*180/Math.PI+540)%360-180;assert(angle(r.open.q)<-75&&angle(r.open.q)>-110,r.id+' open '+angle(r.open.q));assert(Math.abs(angle(r.closed.q))<6,r.id+' close '+angle(r.closed.q))}
 report.drawer.forEach((d,i)=>{assert(Math.abs(d.p[0])<0.02&&Math.abs(d.p[1]-0.79)<0.02);assert(Math.abs(d.p[2]-(i%2===0?-1.96:-2.6))<0.04)})
 for(const item of [report.stored,report.retained])assert(Math.abs(item.p[1]-0.925)<0.03&&Math.abs(item.p[2]+2.75)<0.1)
 assert.equal(report.grip?.id,'mug');assert.equal(report.afterGrip,null);assert(Math.abs(report.recovered.p[1]-1.1)<0.002)
 assert(Math.hypot(...report.recovered.v)<0.001);assert(Math.abs(report.resetDrawer.p[2]+2.6)<0.001);assert(Math.abs(report.resetDoor.q[3]-1)<0.001)
 await writeFile((process.env.EVIDENCE_DIR ?? 'evidence')+'/articulation.json',JSON.stringify(report,null,2))
}finally{await b.close()}


