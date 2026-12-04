import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const port=process.env.RENDERING_SMOKE_PORT??'3186'
const url='http://127.0.0.1:'+port
const server=spawn(process.execPath,['apps/game/.output/server/index.mjs'],{env:{...process.env,NITRO_HOST:'127.0.0.1',NITRO_PORT:port},windowsHide:true,stdio:'ignore'})
let browser
try{
 let ready=false
 for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Production server exited');try{ready=(await fetch(url)).ok}catch{}if(ready)break;await delay(100)}
 assert(ready)
 browser=await chromium.launch({channel:'chrome'})
 const page=await browser.newPage({viewport:{width:1920,height:1080}})
 const errors=[],glbs=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.url().endsWith('.glb'))glbs.push({url:new URL(r.url()).pathname,status:r.status()})})
 await page.goto(url);await page.getByRole('button',{name:'Enter workshop'}).click()
 await page.locator('.target').filter({hasText:'mug'}).waitFor()
 assert.equal(await page.evaluate(()=>typeof window.workshopQA),'undefined')
 await page.goto(url+'/materials');await page.getByText('Six profiles loaded').waitFor()
 await page.goto(url+'/assets');await page.getByText('References verified').waitFor()
 assert(glbs.length>=4&&glbs.every(r=>r.status===200));assert.deepEqual(errors,[])
 await writeFile((process.env.EVIDENCE_DIR ?? 'evidence/milestone-2')+'/production.json',JSON.stringify({browser:browser.version(),routes:['/','/materials','/assets'],glbs,errors},null,2))
}finally{await browser?.close();if(server.exitCode===null){const done=once(server,'exit');server.kill();await done}}
