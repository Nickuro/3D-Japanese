import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}})
 const requests=[]
 page.on('request',r=>{if(r.url().endsWith('.glb'))requests.push(r.url())})
 page.on('pageerror',e=>console.error(e.message))
 await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:3000')
 await page.getByRole('button',{name:'Enter workshop'}).waitFor({timeout:45000})
 const result=await page.evaluate(async()=>{
   const qa=window.workshopQA
   const loaded=qa.counts(),models=qa.snapshot().models
   const picked=[]
   for(const [id,x,z] of [['tea-tin',0.66,-0.65],['tea-tin-spare',-0.95,-0.85]]){
     qa.act('stand',x,0.9,z+1.35,0,Math.atan2(1.12-1.675,1.35));qa.act('grab')
     picked.push([id,qa.snapshot().grip?.id]);qa.act('drop')
   }
   qa.act('place','tea-tin',1.5,1.2,0)
   const after=qa.snapshot().items
   await qa.unload()
   return {loaded,models,picked,after:[after['tea-tin'].p,after['tea-tin-spare'].p],unloaded:qa.counts()}
 })
 assert.equal(requests.length,2)
 assert.equal(result.loaded.handles,4)
 const tins=result.models.filter(m=>m.node==='MESH_body')
 assert.equal(tins.length,2);assert.equal(typeof tins[0].geometry,"number");assert.equal(typeof tins[0].material,"number");assert.equal(tins[0].geometry,tins[1].geometry);assert.equal(tins[0].material,tins[1].material)
 assert.notDeepEqual(tins[0].position,tins[1].position)
 for(const [expected,actual] of result.picked)assert.equal(actual,expected)
 assert.deepEqual(result.after,[[1.5,1.2,0],[-.95,1.12,-.85]])
 assert.equal(result.unloaded.handles,0);assert.equal(result.unloaded.containers,0);assert.equal(result.unloaded.meshes,0);assert.equal(result.unloaded.textures,0)
 await page.route('**/door-v2.glb',r=>r.fulfill({status:503,body:'fixture failure'}))
 const rejected=await page.evaluate(async()=>{const qa=window.workshopQA;try{await qa.load();return null}catch(e){return {message:String(e),counts:qa.counts()}}})
 assert.match(rejected.message,/503/);assert.equal(rejected.counts.meshes,0);assert.equal(rejected.counts.handles,0);assert.equal(rejected.counts.textures,0)
 await page.unroute('**/door-v2.glb');await page.evaluate(()=>window.workshopQA.load())
 await page.screenshot({path:(process.env.EVIDENCE_DIR ?? 'evidence/milestone-2')+'/instances.png'})
 await writeFile((process.env.EVIDENCE_DIR ?? 'evidence/milestone-2')+'/models.json',JSON.stringify({browser:browser.version(),firstLoadRequests:requests.slice(0,2),...result,rejected},null,2))
}finally{await browser.close()}


