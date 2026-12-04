import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const folder = new URL('./', import.meta.url)
const browser = await chromium.launch({channel:'chrome', headless:false})
const page = await browser.newPage({viewport:{width:1120,height:720}})
const results = {time:new Date().toISOString(), browser:browser.version(), node:process.version,
  input:'Headed Chrome via Playwright mouse and keyboard. Read-only runtime observations.', steps:{}}
const url = process.env.EDITOR_URL ?? 'http://127.0.0.1:4361'
try {
  await page.goto(url)
  await page.locator('.viewport[data-ready=true]').waitFor()
  await page.locator('[data-entity="tea-mug"]').click()
  await page.getByRole('button',{name:'Play',exact:true}).click()
  const frame = page.frameLocator('iframe')
  const canvas = frame.locator('canvas[aria-label="Workshop sandbox"]')
  await canvas.waitFor()
  await page.waitForFunction(()=> window.editorPreviewQA.state().timerStage === null)
  const lock = frame.getByRole('button',{name:'Enable pointer lock'})
  if(await lock.isVisible()) await lock.click()
  const observe = () => canvas.evaluate(el=>{
    const s = window.workshopQA.snapshot()
    return {locked:document.pointerLockElement===el,selected:s.selected,grip:s.grip?.id??null,
      player:s.player,yaw:s.yaw,pitch:s.pitch,mug:s.items['tea-mug'].p}
  })
  const sample = async name => {
    const state = await observe()
    results.steps[name] = state
    console.log(name, state)
    return state
  }
  await page.waitForTimeout(900)
  const start = await sample('start')
  assert.ok(start.locked,'canvas acquired pointer lock')
  const bounds = await canvas.boundingBox()
  let x = Math.round(bounds.x + bounds.width/2)
  let y = Math.round(bounds.y + bounds.height/2)
  await page.mouse.move(x,y)
  for(let i=0;i<12;i++){
    const s = await observe()
    if(s.selected==='tea-mug') break
    const [dx,dy,dz] = s.mug.map((v,j)=>v-s.player[j])
    const yaw = Math.atan2(dx,-dz)
    const pitch = Math.atan2(dy+.045-.775,Math.hypot(dx,dz))
    x += Math.round((yaw-s.yaw)/.002)
    y += Math.round((s.pitch-pitch)/.002)
    await page.mouse.move(x,y)
    await page.waitForTimeout(150)
  }
  const aim = await sample('aim')
  assert.equal(aim.selected,'tea-mug')
  assert.ok(Math.abs(start.pitch-aim.pitch)>.01)
  await page.keyboard.press('e')
  assert.equal((await sample('grab')).grip,'tea-mug')
  await page.keyboard.down('d')
  try { await page.waitForTimeout(300) } finally { await page.keyboard.up('d') }
  await page.waitForTimeout(350)
  const moved = await sample('carry')
  const distance = (a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
  assert.equal(moved.grip,'tea-mug')
  assert.ok(distance(moved.mug,start.mug)>.15)
  await page.keyboard.press('e')
  assert.equal((await sample('drop')).grip,null)
  await page.keyboard.press('Tab')
  await frame.getByRole('button',{name:'Reset room'}).click()
  const reset = await sample('reset')
  await frame.getByRole('button',{name:'Resume'}).click()
  await page.waitForTimeout(900)
  const settled = await sample('settled')
  assert.ok(distance(settled.mug,start.mug)<.025)
  assert.ok(distance(reset.mug,moved.mug)>.15)
  await page.keyboard.press('Escape')
  await page.locator('iframe').waitFor({state:'detached'})
  results.receipt = await page.evaluate(()=>window.editorPreviewQA.state().receipt)
  const r = results.receipt
  assert.equal(r.before,r.after)
  assert.deepEqual(r.viewBefore,r.viewAfter)
  assert.ok(r.editorMessageListenerReleased && r.iframeReleased)
  assert.ok(Object.values(r.resources.after).every(n=>n===0))
  results.passed = true
} catch(error){
  results.error = error.message
  throw error
} finally {
  await writeFile(new URL('desktop-session.json',folder),JSON.stringify(results,null,2)+'\n')
  await browser.close()
}
