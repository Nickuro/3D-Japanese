import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { cpus, totalmem } from 'node:os'
import { writeFile } from 'node:fs/promises'

const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const url=process.env.SANDBOX_PRODUCTION_URL ?? 'http://127.0.0.1:3108'
  await page.goto(url)
  const enter=page.getByRole('button',{name:'Enter workshop'})
  await enter.waitFor()
  assert.equal(await page.evaluate(()=>typeof window.workshopQA),'undefined')
  await page.screenshot({path:'evidence/workshop.png'})
  const startup=await page.evaluate(()=>{
    const c=document.querySelector('canvas'),gl=c.getContext('webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info')
    const entries=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
    return {canvas:[c.width,c.height],gpu:info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),coldTransferBytes:entries.reduce((n,r)=>n+r.transferSize,0)}
  })
  await enter.click()
  await page.waitForFunction(()=>document.pointerLockElement!==null)
  await page.waitForTimeout(1500)
  async function sample(action){
    const frames=page.evaluate(()=>new Promise(resolve=>{
      const deltas=[]
      let first,last
      function tick(t){
        first??=t
        if(last!==undefined)deltas.push(t-last)
        last=t
        if(t-first<6000)requestAnimationFrame(tick)
        else {
          deltas.sort((a,b)=>a-b)
          resolve({seconds:(t-first)/1000,frames:deltas.length,medianFps:1000/deltas[Math.floor(deltas.length/2)],p95FrameMs:deltas[Math.ceil(deltas.length*0.95)-1]})
        }
      }
      requestAnimationFrame(tick)
    }))
    await action()
    return await frames
  }
  const walk=async(code,ms)=>{await page.keyboard.down(code);await page.waitForTimeout(ms);await page.keyboard.up(code)}
  const explore=await sample(async()=>{for(let i=0;i<3;i++){await walk('KeyD',700);await walk('KeyA',700)}})
  await page.keyboard.press('Tab');await page.getByRole('button',{name:'Reset room'}).click();await page.getByRole('button',{name:'Resume'}).click()
  const contacts=await sample(async()=>{
    await page.mouse.down();await page.mouse.up()
    for(let i=0;i<3;i++){await walk('KeyW',500);await walk('KeyS',500);await page.mouse.wheel(0,-90)}
    await page.mouse.down({button:'middle'});await page.mouse.up({button:'middle'})
  })
  assert.deepEqual(errors,[])
  const report={browser:browser.version(),cpu:cpus()[0].model,ramGiB:totalmem()/2**30,viewport:[1920,1080],world:'workshop@1',startup,explore,contacts,errors}
  await writeFile('evidence/performance.json',JSON.stringify(report,null,2))
  console.log(report)
} finally {await browser.close()}
