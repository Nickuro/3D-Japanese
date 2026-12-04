import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const dir=process.env.EVIDENCE_DIR ?? 'evidence/milestone-2'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1920,height:1080}})
 const url=(process.env.GAME_URL ?? 'http://127.0.0.1:3000')+'/assets'
 await p.goto(url);await p.getByText('References verified').waitFor()
 assert.equal(await p.locator('article').count(),2)
 const records=await p.locator('article').allTextContents()
 await p.screenshot({path:dir+'/asset-records.png'})
 const failures=[]
 for(const bad of ['licence','pivot','digest']){
   await p.route('**/fixtures/manifest.json',async route=>{
     const data=await (await route.fetch()).json()
     if(bad==='licence')delete data[0].licence
     if(bad==='pivot')data[1].pivot='PIVOT_missing'
     if(bad==='digest')data[0].sha256='0'.repeat(64)
     await route.fulfill({json:data})
   })
   await p.reload();await p.getByRole('status').filter({hasText:bad==='licence'?'licence':bad==='pivot'?'unresolved node':'digest mismatch'}).waitFor()
   failures.push(await p.getByRole('status').innerText());await p.unroute('**/fixtures/manifest.json')
 }
 await writeFile(dir+'/asset-records.json',JSON.stringify({browser:browser.version(),records,failures},null,2))
}finally{await browser.close()}
