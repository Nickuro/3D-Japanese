import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {clickEditorPoint} from './editor-point.mjs'

const dir = process.env.QA_EVIDENCE_DIR ?? 'evidence/qa-003/automated'
const editor = process.env.EDITOR_URL ?? 'http://127.0.0.1:4361'
await mkdir(dir,{recursive:true})
const browser = await chromium.launch({channel:'chrome'})
const page = await browser.newPage({viewport:{width:1440,height:960}})
const errors = []
page.on('pageerror', error => errors.push(error.message))
const result = {started:new Date().toISOString(),editor,browser:browser.version(),node:process.version,errors}
const button = name => page.getByRole('button',{name,exact:true})
const screenshot = name => page.screenshot({path:join(dir,name+'.png')})
const structure = () => page.locator('[data-record=draft]').evaluate(el=>JSON.parse(el.textContent))
const position = () => page.locator('[data-pose=World]').evaluate(el=>JSON.parse(el.dataset.transform).position)
async function draw(a,b){
  const svg = page.getByLabel('Construction drawing plane')
  await svg.scrollIntoViewIfNeeded()
  const [from,to] = await svg.evaluate((el,points)=>points.map(coords=>{
    const p = new DOMPoint(...coords).matrixTransform(el.getScreenCTM())
    return [p.x,p.y]
  }),[a,b])
  await page.mouse.move(...from)
  await page.mouse.down()
  await page.mouse.move(...to,{steps:8})
  await page.mouse.up()
}
async function place(asset,y){
  await page.locator('[data-pin="kitchen.'+asset+'@1"]').click()
  await page.getByLabel('Y',{exact:true}).fill(String(y))
  await page.locator('.placement button[type=submit]').click()
  return page.locator('[data-field=id]').innerText()
}
async function save(){
  const downloaded = page.waitForEvent('download')
  await button('Save draft').click()
  return readFile(await (await downloaded).path())
}
function digest(draft){
  const ordered = JSON.stringify(draft,(_,v)=>v && typeof v==='object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])) : v)
  return createHash('sha256').update(ordered).digest('hex')
}
try {
  await page.goto(new URL('/?draft=empty',editor).href)
  await page.locator('.construction[data-ready=true]').waitFor()
  assert.equal((await structure()).floor,null)
  await draw([-2,-2],[2,2])
  await button('Wall').click()
  await draw([-1.83,-2],[1.83,-2])
  const built = await structure()
  assert.equal(built.floor.width,4)
  assert.equal(built.floor.depth,4)
  assert.deepEqual(built.walls.map(w=>[w.from,w.to]),[[0,1]])
  await button('Undo').click()
  assert.equal((await structure()).walls.length,0)
  assert.deepEqual((await structure()).floor,built.floor)
  await button('Redo').click()
  assert.deepEqual(await structure(),built)
  result.structure = built
  await screenshot('built')

  await button('Objects').click()

  const table = await place('table',0)
  await page.locator('.viewport[data-ready=true]').waitFor()
  const mug = await place('mug',1)
  await page.getByLabel('Grid',{exact:true}).selectOption('Coarse')
  await page.getByLabel('Move X',{exact:true}).fill('0.69')
  await button('Apply transform').click()
  const grid = await position()
  assert.deepEqual(grid,[.75,1,0])
  await button('Snap to surface').click()
  await clickEditorPoint(page,0,.72,0)
  const contact = await page.getByRole('status').filter({hasText:'MESH_top'}).innerText()
  assert.ok(contact.includes(table))
  const surface = await position()
  assert.ok(Math.abs(surface[1]-.72)<.000002)
  await button('Undo').click()
  assert.deepEqual(await position(),grid)
  await button('Redo').click()
  assert.deepEqual(await position(),surface)
  result.snap = {table,mug,inputX:.69,grid,surface,contact}
  await screenshot('snapped')
  const bytes = await save()
  const before = JSON.parse(bytes)
  assert.equal(before.sha256,digest(before.draft))
  await writeFile(join(dir,'room.draft.json'),bytes)
  await page.reload()
  await page.locator('.construction[data-ready=true]').waitFor()
  assert.equal((await structure()).floor,null)
  await page.getByLabel('Load draft').setInputFiles(join(dir,'room.draft.json'))
  await page.getByText('Loaded room.draft.json',{exact:true}).waitFor()
  assert.deepEqual(await structure(),before.draft.structure)
  await button('Objects').click()
  await page.locator('[data-entity="'+mug+'"]').click()
  assert.deepEqual(await position(),surface)
  const reloaded = JSON.parse(await save())
  assert.deepEqual(reloaded,before)
  await screenshot('reloaded')

  await button('Play').click()
  const frame = page.frameLocator('iframe')
  const canvas = frame.locator('canvas[aria-label="Workshop sandbox"]')
  await frame.locator('footer').getByText('Grab / drop',{exact:false}).waitFor()
  await page.waitForFunction(()=>window.editorPreviewQA.state().timerStage===null)
  const lock = frame.getByRole('button',{name:'Enable pointer lock'})
  if(await lock.isVisible()) await lock.click()
  const player = () => canvas.evaluate(()=>window.workshopQA.snapshot().player)
  const models = await canvas.evaluate(()=>[...new Set(window.workshopQA.snapshot().models.map(m=>m.id))].sort())
  assert.deepEqual(models,[table,mug].sort())
  const start = await player()
  await page.keyboard.down('d')
  try {
    await canvas.evaluate(async (el,x)=>{
      const end = performance.now()+5000
      while(Math.abs(window.workshopQA.snapshot().player[0]-x)<.12){
        if(performance.now()>end)throw Error('Player did not move')
        await new Promise(requestAnimationFrame)
      }
    },start[0])
  } finally { await page.keyboard.up('d') }
  result.runtime = {models,start,moved:await player()}
  await screenshot('play')
  await page.keyboard.press('Escape')
  await page.locator('iframe').waitFor({state:'detached'})
  await page.locator('[data-play-receipt]').waitFor({state:'attached'})
  const receipt = JSON.parse(await page.locator('[data-play-receipt]').textContent())
  result.play = receipt
  assert.equal(receipt.error,'')
  assert.equal(receipt.before,before.sha256)
  assert.equal(receipt.after,before.sha256)
  assert.equal(receipt.viewBefore.selection,mug)
  assert.deepEqual(receipt.viewBefore,receipt.viewAfter)
  assert.ok(receipt.editorMessageListenerReleased && receipt.iframeReleased)
  for(const key of ['engines','scenes','meshes','textures','bodies','inputs','containers','handles','previewMessageListeners']){
    assert.ok(receipt.resources.live[key]>0,key+' live')
    assert.equal(receipt.resources.after[key],0,key+' disposed')
  }
  const after = JSON.parse(await save())
  assert.deepEqual(after,before)
  result.hashes = {saved:before.sha256,reloaded:reloaded.sha256,afterExit:after.sha256}
  await page.getByText('Play diagnostics',{exact:true}).click()
  await screenshot('exit')
  assert.deepEqual(errors,[])
  result.passed = true
} catch(error){
  result.error = error.message
  await screenshot('failure').catch(()=>{})
  throw error
} finally {
  await writeFile(join(dir,'run.json'),JSON.stringify(result,null,2)+'\n')
  await browser.close()
}
