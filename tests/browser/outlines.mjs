import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 const errors=[],samples=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto('http://127.0.0.1:3000')
 for(const quality of ['High','Low']){
  await p.getByRole('button',{name:'Controls'}).click()
  await p.getByLabel('Render quality').selectOption(quality)
  await p.getByRole('button',{name:quality==='High'?'Enter workshop':'Resume'}).click()
  for(const [target,x,pitch] of [['mug',0,-.34],['worktop',.38,-.43],['',.4,1.4]]){
    await p.evaluate(([x,pitch])=>window.workshopQA.act('stand',x,.9,1.4,0,pitch),[x,pitch])
    await p.waitForFunction(id=>(window.workshopQA.snapshot().selected??'')===id,target)
    if(target==='worktop'){
      await p.keyboard.press('KeyE')
      assert.equal(await p.evaluate(()=>window.workshopQA.snapshot().grip),null)
    }
    const result=await p.evaluate(async()=>{
      for(let i=0;i<12;i++)await new Promise(requestAnimationFrame)
      const c=document.querySelector('canvas')
      const s=window.workshopQA.snapshot()
      return {selected:s.selected??null,buffer:[c.width,c.height],medianMs:s.frames.slice(-12).sort((a,b)=>a-b)[6]}
    })
    if(target)await p.screenshot({path:'evidence/milestone-2/outline-'+quality+'-'+target+'.png'})
    samples.push({quality,...result})
  }
  await p.keyboard.press('Tab')
 }
 assert.deepEqual(errors,[])
 await writeFile('evidence/milestone-2/outlines.json',JSON.stringify({viewport:[1920,1080],browser:b.version(),samples,errors},null,2))
}finally{await b.close()}

