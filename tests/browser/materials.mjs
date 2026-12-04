import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const dir=process.env.EVIDENCE_DIR ?? 'evidence/milestone-2'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 const errors=[],captures=[]
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('pageerror',e=>errors.push(e.message))
 const exported=p.waitForResponse(r=>r.url().endsWith('/material-study-v1.glb'))
 await p.goto((process.env.GAME_URL ?? 'http://127.0.0.1:3000')+'/materials')
 await p.getByRole('status').filter({hasText:'Six profiles loaded'}).waitFor()
 assert.equal((await exported).status(),200)
 for(const quality of ['High','Low']){
  await p.getByLabel('Quality').selectOption(quality)
  const metrics=await p.evaluate(async()=>{
    const canvas=document.querySelector('canvas'),samples=[]
    let previous=await new Promise(requestAnimationFrame)
    for(let i=0;i<60;i++){const now=await new Promise(requestAnimationFrame);samples.push(now-previous);previous=now}
    return {buffer:[canvas.width,canvas.height],medianMs:samples.sort((a,b)=>a-b)[30]}
  })
  await p.screenshot({path:dir+'/materials-'+quality+'.png'})
  captures.push({quality,...metrics})
 }
 assert(captures[0].buffer[0]>captures[1].buffer[0]);assert.deepEqual(errors,[])
 await writeFile(dir+'/materials.json',JSON.stringify({viewport:[1920,1080],browser:b.version(),captures,errors},null,2))
}finally{await b.close()}
