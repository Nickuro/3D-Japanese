import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const dir='evidence/cnt-001/'
const prototypes=JSON.parse(await readFile('apps/game/public/fixtures/kitchen-prototypes.json'))
const room=[]
function place(label,concept,x,y,z,shell=false){
  const prototype=prototypes[concept]
  room.push({label,concept,position:[x,y,z],asset:(shell?prototype.shell:prototype.body).id,shell})
}
function cabinet(concept,x,y,z){
  place(concept+' case',concept,x,y,z,true)
  place(concept+' door',concept,x,y+.003,z+prototypes[concept].leafZ)
}
cabinet('refrigerator',-1.39,0,-1.57)
cabinet('cupboard',-.55,0,-1.47)
place('appliance counter','table',.43,0,-1.53)
place('wash counter','table',1.53,0,-1.53)
cabinet('microwave',.36,.72,-1.63)
place('sink','sink',1.48,.72,-1.52)
place('faucet','faucet',1.49,.72,-1.82)
place('drawer','drawer',.43,.47,-1.50)
place('prep counter','table',1.40,0,-.62)
place('dining table','table',-1.13,0,.43)
place('chair','chair',-1.16,.003,1.22)
place('shelf mug','mug',-.42,.50,-1.44)
place('table mug','mug',-.75,.724,.48)
place('tea glass','drinking_glass',-1.09,.724,.25)
place('water glass','drinking_glass',-1.37,.724,.22)
place('dinner plate','plate',-1.39,.724,.52)
place('side plate','plate',-1.08,.724,.57)
place('rice bowl','rice_bowl',-.83,.724,.24)
place('shelf bowl','rice_bowl',-.78,.50,-1.45)
place('spoon','spoon',-.38,.50,-1.31)
place('fork','fork',-.70,.50,-1.31)
place('chopsticks','chopsticks',-.82,.724,.68)
place('spare chopsticks','chopsticks',-1.39,.724,.70)
place('kitchen knife','kitchen_knife',1.70,.746,-.54)
place('cutting board','cutting_board',1.65,.724,-.55)
place('pot','pot',1.22,.724,-.73)
place('frying pan','frying_pan',1.13,.724,-.44)
place('kettle','kettle',.77,.724,-1.47)
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1440,height:960}})
const button=name=>page.getByRole('button',{name,exact:true})
const results={started:new Date().toISOString(),browser:browser.version(),node:process.version,placed:[]}
async function draw(a,b){
  const svg=page.getByLabel('Construction drawing plane')
  await svg.scrollIntoViewIfNeeded()
  const pts=await svg.evaluate((el,p)=>p.map(v=>{
    const pt=new DOMPoint(...v).matrixTransform(el.getScreenCTM())
    return [pt.x,pt.y]
  }),[a,b])
  await page.mouse.move(...pts[0]);await page.mouse.down();await page.mouse.move(...pts[1],{steps:6});await page.mouse.up()
}
async function save(){
  const download=page.waitForEvent('download')
  await button('Save draft').click()
  return JSON.parse(await readFile(await (await download).path()))
}
const canonical=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)
try{
  await page.goto('http://127.0.0.1:4361/?draft=empty')
  await page.locator('.construction[data-ready=true]').waitFor()
  assert.equal(JSON.parse(await page.locator('[data-record=draft]').textContent()).floor,null)
  const corners=[[-2,-2],[2,-2],[2,2],[-2,2]]
  await draw(corners[0],corners[2]);await button('Wall').click()
  for(let i=0;i<4;i++)await draw(corners[i],corners[(i+1)%4])
  await button('Ceiling').click();await draw([0,0],[0,0])
  await page.getByLabel('Opening wall').selectOption('2')
  await button('New door').click()
  await page.getByLabel('Opening offset').fill('1.5')
  await button('Insert opening').click()
  await page.screenshot({path:dir+'shell.png'})
  await button('Objects').click()
  for(const entry of room){
    const pin=entry.asset+'@1'
    await page.getByRole('searchbox').fill(pin)
    await page.locator('[data-pin="'+pin+'"]').click()
    for(const [i,v] of entry.position.entries())await page.getByLabel('XYZ'[i],{exact:true}).fill(String(v))
    await page.locator('.placement button[type=submit]').click()
    entry.id=await page.locator('[data-field=id]').innerText()
    results.placed.push(entry)
    {
      await page.getByLabel('Component type').selectOption('Vocabulary')
      await page.getByLabel('Component reference').fill(entry.concept)
      await button('Apply component').click()
      assert.ok(JSON.parse(await page.locator('[data-components]').innerText()).some(c=>c.type==='inspectable' && c.conceptId===entry.concept))
    }
  }
  const file=await save()
  assert.equal(file.draft.objects.entities.length,room.length)
  // Load draft is the existing content import path for physics settings absent from the inspector.
  for(const e of file.draft.objects.entities){
    const entry=room.find(row=>row.id===e.id)
    const spec=prototypes[entry.concept], mass=entry.shell?0:spec.mass
    const hinge=!entry.shell && spec.behavior.startsWith('hinge'),slide=spec.behavior==='slide'
    e.name=entry.label
    e.tags=[entry.concept,...(mass?[]:['fixed-target'])]
    e.components.push({type:'rigidBody',motionType:mass?'dynamic':'static',mass,friction:.6,restitution:.02},{type:'assetPhysics'})
    if(hinge)e.components.push({type:'assetHinge',node:'PART_door'})
    if(slide)e.components.push({type:'sliding',node:'root',axis:[0,0,1],minDistance:0,maxDistance:.32})
    if(mass)e.components.push({type:'grabbable',allowRotation:!hinge&&!slide,allowThrowing:!hinge&&!slide,maxHoldDistance:2.8},{type:'resettable',resetWhenLost:true})
    if((entry.shell && spec.behavior==='hinge-storage')||slide){
      const [w,h,d]=e.transform.scale
      e.volumes=[{node:'VOLUME_storage',center:[0,h*.55,0],size:[w*.85,h*.75,d*.8]}]
      e.components.push({type:'container',volumeNode:'VOLUME_storage'})
    }
  }
  file.sha256=createHash('sha256').update(canonical(file.draft)).digest('hex')
  await page.getByLabel('Load draft').setInputFiles({name:'kitchen-physics.draft.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))})
  await page.getByText('Loaded kitchen-physics.draft.json',{exact:true}).waitFor()
  const exported=await save()
  assert.deepEqual(exported,file)
  await writeFile(dir+'kitchen.draft.json',JSON.stringify(exported,null,2)+'\n')
  await page.reload();await page.locator('.construction[data-ready=true]').waitFor()
  assert.equal(JSON.parse(await page.locator('[data-record=draft]').textContent()).floor,null)
  await page.getByLabel('Load draft').setInputFiles(dir+'kitchen.draft.json')
  await page.getByText('Loaded kitchen.draft.json',{exact:true}).waitFor()
  const reloaded=await save()
  assert.deepEqual(reloaded,exported)
  results.hashes={saved:exported.sha256,reopened:reloaded.sha256}
  results.physicalProps=room.length
  results.concepts=[...new Set(room.map(e=>e.concept))].sort()
  await page.screenshot({path:dir+'reopened.png'})
}finally{
  await writeFile(dir+'authoring.json',JSON.stringify(results,null,2)+'\n')
  await browser.close()
}
