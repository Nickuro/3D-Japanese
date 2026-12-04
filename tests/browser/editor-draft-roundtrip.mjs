import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
import {configure} from './configure-components.mjs'
const dir='evidence/editor-drafts/'
const canonical=data=>JSON.stringify(data,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
const hash=data=>createHash('sha256').update(canonical(data)).digest('hex')
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1536,height:1000}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const button=name=>page.getByRole('button',{name,exact:true})
async function draw(a,b){
  const svg=page.getByLabel('Construction drawing plane')
  await svg.scrollIntoViewIfNeeded()
  const screen=p=>svg.evaluate((s,v)=>{const p=new DOMPoint(...v).matrixTransform(s.getScreenCTM());return [p.x,p.y]},p)
  await page.mouse.move(...await screen(a));await page.mouse.down();await page.mouse.move(...await screen(b),{steps:8});await page.mouse.up()
}
async function save(){
  const downloading=page.waitForEvent('download')
  await button('Save draft').click()
  return JSON.parse(await readFile(await (await downloading).path(),'utf8'))
}
async function load(file,name){
  await page.getByLabel('Load draft').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(typeof file==='string'?file:JSON.stringify(file))})
  await page.waitForFunction(()=>!document.querySelector('input[type=file]').disabled)
  return page.locator('[data-file-status]').innerText()
}
try{
  await page.goto(process.env.GAME_URL+'/?draft=empty');await page.locator('.construction[data-ready=true]').waitFor()
  const corners=[[-2,-2],[2,-2],[2,2],[-2,2]]
  await draw(corners[0],corners[2]);await button('Wall').click()
  for(let i=0;i<4;i++)await draw(corners[i],corners[(i+1)%4])
  await button('Ceiling').click();await draw([0,0],[0,0])
  await page.getByLabel('Opening wall').selectOption('0')
  await button('New door').click();await button('Insert opening').click()
  await button('New window').click();await page.getByLabel('Opening offset').fill('2.35');await button('Insert opening').click()
  await button('Objects').click()
  const {entities}=await configure(page)
  await page.getByLabel('Parent entity').selectOption(entities.drawer.id);await button('Apply parent').click()
  await page.getByLabel('Transform',{exact:true}).selectOption('Rotate')
  await page.getByRole('spinbutton',{name:'Rotate Y',exact:true}).fill('25');await button('Apply transform').click()
  const before=await save()
  assert.equal(hash(before.draft),before.sha256)
  assert.equal(before.draft.structure.walls[0].openings.length,2)
  assert.equal(before.draft.assets.find(a=>a.id==='kitchen.cupboard-door').parts[0].node,'PART_door')
  assert.equal(before.draft.objects.entities.find(e=>e.id===entities.drawer.id).volumes[0].node,'VOLUME_storage')
  await writeFile(dir+'authored-room.draft.json',JSON.stringify(before,null,2)+'\n')
  // Fresh document instance, then a native file input loads the downloaded bytes.
  await page.reload();await page.locator('.construction[data-ready=true]').waitFor()
  assert.equal(JSON.parse(await page.locator('[data-record=draft]').textContent()).floor,null)
  await page.getByLabel('Load draft').setInputFiles(dir+'authored-room.draft.json')
  await page.getByText('Loaded authored-room.draft.json',{exact:true}).waitFor()
  const reloadedStructure=JSON.parse(await page.locator('[data-record=draft]').textContent())
  assert.deepEqual(reloadedStructure,before.draft.structure)
  await page.screenshot({path:dir+'reloaded-room.png'})
  await button('Objects').click();await page.locator('[data-entity="'+entities.mug.id+'"]').click()
  assert.equal(await page.getByLabel('Parent entity').inputValue(),entities.drawer.id)
  await page.getByLabel('Component type').selectOption('Vocabulary');assert.equal(await page.getByLabel('Component reference').inputValue(),'mug')
  const after=await save();assert.deepEqual(after,before)
  function sections(d){
    const es=d.objects.entities
    return {structure:d.structure,openings:d.structure.walls.flatMap(w=>w.openings),
      transforms:es.map(e=>({id:e.id,parent:e.parentId,transform:e.transform})),
      parts:d.assets.flatMap(a=>a.parts.map(part=>({asset:a.id,part}))),
      pinnedAssets:d.assets,components:es.map(e=>({id:e.id,components:e.components})),
      volumes:es.flatMap(e=>e.volumes??[]),vocabulary:es.flatMap(e=>e.components.filter(c=>c.type==='inspectable'))}
  }
  const comparison={}
  for(const [k,v] of Object.entries(sections(before.draft))){
    const loaded=sections(after.draft)[k];assert.deepEqual(loaded,v)
    comparison[k]={beforeSHA256:hash(v),afterSHA256:hash(loaded),equal:true,before:v,after:loaded}
  }
  const rejected=[]
  for(const [name,mutate,pattern] of [
    ['truncated',()=>'{',/Load rejected/],
    ['unsupported',d=>({...d,schemaVersion:22}),/Unsupported/],
    ['bad-digest',d=>({...d,sha256:'broken'}),/checksum/],
    ['bad-part',d=>{d.draft.assets.find(a=>a.parts.length).parts[0].node='PART_missing';d.sha256=hash(d.draft);return d},/part definitions/],
    ['bad-concept',d=>{d.draft.objects.entities.find(e=>e.id===entities.mug.id).components.find(c=>c.type==='inspectable').conceptId='missing';d.sha256=hash(d.draft);return d},/inspectable.conceptId/],
    ['bad-opening',d=>{d.draft.structure.walls[0].openings[0].offset=50;d.sha256=hash(d.draft);return d},/offset \/ width/]
  ]){
    const message=await load(mutate(structuredClone(before)),name+'.json')
    assert.match(message,pattern)
    assert.equal(await page.locator('[data-field=id]').innerText(),entities.mug.id)
    assert.deepEqual(await save(),before)
    rejected.push({name,message,unchanged:true})
  }
  // Loading a starter document also works without structural data.
  await page.goto(process.env.GAME_URL);await page.locator('.viewport[data-ready=true]').waitFor()
  const tea=await save();assert.equal(tea.draft.structure,null)
  assert.match(await load(tea,'tea.json'),/Loaded tea.json/)
  assert.deepEqual(await save(),tea)
  assert.deepEqual(errors,[])
  await writeFile(dir+'roundtrip.json',JSON.stringify({browser:browser.version(),before:before.sha256,after:after.sha256,comparison,rejected,starterRoundtrip:true,errors},null,2))
}catch(e){console.error(errors,(await page.locator('body').innerText()).slice(0,2200));throw e}
finally{await browser.close()}
