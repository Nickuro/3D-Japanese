import assert from 'node:assert/strict'
import {writeFile,mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const dir='evidence/editor-play/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1536,height:1000}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const playButton=page.getByRole('button',{name:'Play',exact:true})
const exitButton=page.getByRole('button',{name:'Exit to editor',exact:true})
let activeScenario='normal cycles'
async function waitForReceipt(){
  try{
    await page.waitForFunction(()=>!window.editorPreviewQA.state().busy&&!!window.editorPreviewQA.state().receipt)
  }catch(error){
    const state=await page.evaluate(()=>({
      preview:window.editorPreviewQA?.state?.(),
      status:document.querySelector('.play-controls output')?.textContent,
      dialogOpen:!!document.querySelector('dialog[open]'),
      frameSrc:document.querySelector('iframe')?.getAttribute('src')
    }))
    throw new Error(`Preview receipt timed out during ${activeScenario}: ${JSON.stringify(state)}`,{cause:error})
  }
  return page.evaluate(()=>window.editorPreviewQA.state().receipt)
}
async function checkFailure(name,receipt,expectedHash){
  assert.equal(receipt.before,expectedHash,name+' before hash')
  assert.equal(receipt.after,expectedHash,name+' after hash')
  assert.equal(receipt.viewBefore.selection,receipt.viewAfter.selection,name+' selection')
  assert.deepEqual(receipt.viewBefore.camera,receipt.viewAfter.camera,name+' camera')
  assert.equal(receipt.viewBefore.history,receipt.viewAfter.history,name+' command history')
  assert.deepEqual(receipt.viewBefore.assetReferences,receipt.viewAfter.assetReferences,name+' asset references')
  assert.match(receipt.error,/unchanged|interrupted|acknowledge|finish loading|failed|could not load/i,name+' actionable error')
  const state=await page.evaluate(()=>window.editorPreviewQA.state())
  assert.equal(state.busy,false,name+' editor available')
  assert.equal(state.frame,false,name+' iframe released')
  assert.equal(state.frameMounted,false,name+' iframe instance released')
  assert.equal(state.messageListenerInstalled,false,name+' editor listener released')
  assert.match(state.status,/Play returned to editing/,name+' visible status')
}
async function recoverNormally(){
  await playButton.click()
  await page.locator('dialog[open]').waitFor()
  const frame=page.frameLocator('iframe')
  await frame.locator('canvas[aria-label="Workshop sandbox"]').waitFor()
  await frame.locator('canvas').evaluate(()=>new Promise(resolve=>{
    const probe=()=>typeof window.workshopQA?.snapshot==='function'?resolve(true):setTimeout(probe,25)
    probe()
  }))
  await page.waitForFunction(()=>window.editorPreviewQA.state().timerStage===null)
  const state=await page.evaluate(()=>window.editorPreviewQA.state())
  assert.equal(state.timerStage,null)
  await exitButton.evaluate(el=>el.click())
  await page.locator('dialog[open]').waitFor({state:'detached'})
  return waitForReceipt()
}

try{
  await page.goto(process.env.GAME_URL??'http://localhost:3001/')
  await page.locator('.viewport[data-ready=true]').waitFor()
  await page.locator('[data-entity="tea-mug"]').click()
  await page.getByLabel('Move X',{exact:true}).fill('0.04')
  await page.getByRole('button',{name:'Apply transform',exact:true}).click()
  await page.getByRole('searchbox').fill('kitchen.kettle@1')
  await page.locator('[data-pin="kitchen.kettle@1"]').click()
  await page.getByLabel('X',{exact:true}).fill('1')
  await page.getByLabel('Y',{exact:true}).fill('.5')
  await page.getByLabel('Z',{exact:true}).fill('1')
  await page.getByRole('button',{name:'Place Kettle',exact:true}).click()
  await page.locator('[data-entity="tea-mug"]').click()
  const expectedHash=await page.evaluate(()=>window.editorPreviewQA.draftHash())
  assert.equal(await page.locator('[data-field=id]').innerText(),'tea-mug')
  const cycles=[]
  for(let cycle=1;cycle<=3;cycle++){
    await playButton.click()
    await page.locator('dialog[open]').waitFor()
    const frame=page.frameLocator('iframe')
    await frame.locator('canvas[aria-label="Workshop sandbox"]').waitFor()
    await page.waitForFunction(()=>document.querySelector('[data-play-receipt]')===null)
    await frame.locator('.workshop').waitFor()
    await frame.locator('canvas').evaluate(()=>new Promise(resolve=>{
      const probe=()=>typeof window.workshopQA?.snapshot==='function'?resolve(true):setTimeout(probe,50)
      probe()
    }))
    await page.waitForFunction(()=>window.editorPreviewQA.state().timerStage===null)

    if(cycle===1){
      await frame.locator('canvas').evaluate(()=>window.workshopQA.act('place','tea-mug',1,.5,1))
      const moved=await frame.locator('canvas').evaluate(()=>window.workshopQA.snapshot())
      assert.ok(Math.abs(moved.items['tea-mug'].p[0]-1)<.05)
      assert.ok(Math.abs(moved.items['tea-mug'].p[1]-.5)<.05)
      assert.ok(Math.abs(moved.items['tea-mug'].p[2]-1)<.05)
      await frame.locator('canvas').evaluate(()=>window.workshopQA.reset())
      const reset=await frame.locator('canvas').evaluate(()=>window.workshopQA.snapshot())
      assert.notDeepEqual(reset.items['tea-mug'].p,moved.items['tea-mug'].p)
    }

    await exitButton.evaluate(el=>el.click())
    await page.locator('dialog[open]').waitFor({state:'detached'})
    await page.locator('[data-play-receipt]').waitFor({state:'attached'})
    const receipt=JSON.parse(await page.locator('[data-play-receipt]').textContent())
    assert.equal(receipt.before,receipt.after)
    assert.equal(receipt.viewBefore.selection,receipt.viewAfter.selection)
    assert.deepEqual(receipt.viewBefore.camera,receipt.viewAfter.camera)
    assert.equal(receipt.resources.live.engines,1)
    assert.equal(receipt.resources.after.engines,0)
    assert.equal(receipt.resources.after.meshes,0)
    assert.equal(receipt.resources.after.bodies,0)
    assert.equal(receipt.resources.after.inputs,0)
    cycles.push(receipt)
    await page.screenshot({path:dir+'cycle-'+cycle+'.png'})
  }
  assert.equal(cycles[0].before,expectedHash)

  const faults=[
    {name:'initialize-failure',when:'automatic',screenshot:'failed-initialize.png'},
    {name:'load-failure',when:'automatic',screenshot:'failed-load.png'},
    {name:'interrupt-initialize',when:'interrupt',screenshot:'interrupted-initialize.png'},
    {name:'handshake-timeout',when:'handshake',screenshot:'handshake-timeout.png'},
    {name:'disposal-ack-timeout',when:'dispose',screenshot:'disposal-ack-timeout.png'},
    {name:'unresponsive-child',when:'unresponsive',screenshot:'unresponsive-child.png'}
  ]
  const failureResults=[]
  for(const scenario of faults){
    activeScenario=scenario.name
    await page.evaluate(fault=>window.editorPreviewQA.setNextFault(fault),scenario.name)
    await playButton.click()
    if(scenario.when==='interrupt'){
      await page.waitForFunction(()=>window.editorPreviewQA.state().checkpoint==='runtime-initializing')
      await exitButton.evaluate(el=>el.click())
    }else if(scenario.when==='handshake'){
      await page.waitForFunction(()=>window.editorPreviewQA.state().checkpoint==='ready-suppressed')
      await page.evaluate(()=>window.editorPreviewQA.expire('handshake'))
    }else if(scenario.when==='dispose'){
      await page.locator('dialog[open]').waitFor()
      await page.frameLocator('iframe').locator('canvas[aria-label="Workshop sandbox"]').waitFor()
      await page.waitForFunction(()=>window.editorPreviewQA.state().timerStage===null)
      await exitButton.evaluate(el=>el.click())
      await page.waitForFunction(()=>window.editorPreviewQA.state().checkpoint==='disposal-performed-without-ack')
      await page.evaluate(()=>window.editorPreviewQA.expire('dispose'))
    }else if(scenario.when==='unresponsive'){
      await page.locator('dialog[open]').waitFor()
      await page.frameLocator('iframe').locator('canvas[aria-label="Workshop sandbox"]').waitFor()
      await page.waitForFunction(()=>window.editorPreviewQA.state().timerStage===null)
      await exitButton.evaluate(el=>el.click())
      await page.waitForFunction(()=>window.editorPreviewQA.state().checkpoint==='exit-ignored')
      await page.evaluate(()=>window.editorPreviewQA.expire('dispose'))
    }
    const receipt=await waitForReceipt()
    await checkFailure(scenario.name,receipt,cycles[0].before)
    if(scenario.when==='dispose'){
      assert.equal(receipt.resources.runtimeDisposal,'confirmed by test-only disposal trace')
      assert.equal(receipt.resources.trace.after.engines,0)
      assert.equal(receipt.resources.trace.after.inputs,0)
      assert.equal(receipt.resources.trace.after.previewMessageListeners,0)
    }else if(scenario.when==='unresponsive'){
      assert.match(receipt.resources.runtimeDisposal,/unconfirmed/)
      assert.equal(receipt.resources.after,undefined,'must not fabricate disposal counters')
    }else{
      assert.match(receipt.resources.runtimeDisposal,/confirmed|never created/)
      for(const field of ['engines','scenes','meshes','textures','bodies','inputs','containers','handles','previewMessageListeners'])
        assert.equal(receipt.resources.after[field],0,scenario.name+' post-disposal '+field)
    }
    await page.screenshot({path:dir+scenario.screenshot})
    const recovery=await recoverNormally()
    assert.equal(recovery.before,recovery.after,scenario.name+' recovery draft hash')
    assert.equal(recovery.resources.after.engines,0,scenario.name+' recovery disposal')
    failureResults.push({scenario:scenario.name,receipt,recovery})
  }

  assert.deepEqual(errors,[])
  await writeFile(dir+'browser.json',JSON.stringify({
    browser:browser.version(),
    node:process.version,
    url:process.env.GAME_URL??'http://localhost:3001/',
    cycles,
    failures:failureResults,
    errors
  },null,2)+'\n')
}catch(error){
  await page.screenshot({path:dir+'failure.png'}).catch(()=>{})
  throw error
}finally{
  await browser.close()
}
