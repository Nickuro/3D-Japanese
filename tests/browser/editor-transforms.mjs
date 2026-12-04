import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {clickEditorPoint} from './editor-point.mjs'

const dir=process.env.TRANSFORM_EVIDENCE_DIR??'evidence/editor-transforms/'
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1680,height:1080}})
const events=[]
page.on('pageerror',err=>events.push(err.message))
const receipt={browser:browser.version(),events,transforms:[],grids:[],history:{}}
const button=name=>page.getByRole('button',{name,exact:true})
const select=id=>page.locator('[data-entity="'+id+'"]').click()
async function state(){
  return {id:await page.locator('[data-field=id]').innerText(),asset:await page.locator('[data-field=asset]').innerText(),
    local:JSON.parse(await page.locator('[data-pose=Local]').getAttribute('data-transform')),world:JSON.parse(await page.locator('[data-pose=World]').getAttribute('data-transform'))}
}
async function capture(name){await page.screenshot({path:dir+name+'.png'})}
function near(a,b,epsilon=2e-6){
  if(Array.isArray(a))return a.forEach((v,i)=>near(v,b[i],epsilon))
  if(typeof a==='object')return Object.keys(a).forEach(k=>near(a[k],b[k],epsilon))
  if(typeof a==='number')assert.ok(Math.abs(a-b)<=epsilon,JSON.stringify({actual:a,expected:b}))
  else assert.equal(a,b)
}
async function numeric(tool,values){
  await page.getByLabel('Transform',{exact:true}).selectOption(tool)
  for(const [i,v] of values.entries())await page.getByLabel(tool+' '+'XYZ'[i],{exact:true}).fill(String(v))
  await button('Apply transform').click()
}
async function drag(tool,axis,pixels){
  await page.getByLabel('Transform',{exact:true}).selectOption(tool)
  const i='XYZ'.indexOf(axis),handle=button(tool+' '+axis+' handle')
  await handle.scrollIntoViewIfNeeded()
  const box=await handle.boundingBox()
  const line=await page.locator('.viewport line').nth(i).evaluate(l=>['x1','y1','x2','y2'].map(a=>Number(l.getAttribute(a))))
  const dx=line[2]-line[0],dy=line[3]-line[1],len=Math.hypot(dx,dy)
  const x=box.x+box.width/2,y=box.y+box.height/2
  await page.mouse.move(x,y);await page.mouse.down()
  await page.mouse.move(x+dx/len*pixels,y+dy/len*pixels,{steps:12})
  await page.mouse.up()
}
async function place(pin,position){
  await page.getByRole('searchbox').fill(pin)
  await page.locator('[data-pin="'+pin+'"]').click()
  for(const [i,v] of position.entries())await page.getByLabel('XYZ'[i],{exact:true}).fill(String(v))
  await page.locator('.placement button[type=submit]').click()
  return (await state()).id
}
try{
  await page.goto(process.env.GAME_URL)
  await page.locator('.viewport[data-ready=true]').waitFor()
  await page.waitForFunction(()=>document.querySelectorAll('.viewport line').length===3)
  await numeric('Move',[-.8,0,0])
  await numeric('Rotate',[0,30,0])
  await select('tea-mug')
  await numeric('Move',[.3,.75,.1])
  const nested=await state()
  near(nested.world.position,[-.8+.3*Math.cos(Math.PI/6)+.05,.75,-.15+.1*Math.cos(Math.PI/6)])
  await select('table')
  await clickEditorPoint(page,...nested.world.position.map((v,i)=>i===1?v+.05:v))
  assert.equal((await state()).id,'tea-mug')
  await capture('selection')
  for(const space of ['Local','World']){
    await page.getByLabel('Space',{exact:true}).selectOption(space)
    for(const [tool,axis] of [['Move','X'],['Rotate','Y'],['Scale','Z']]){
      const before=await state()
      await drag(tool,axis,tool==='Scale'?12:30)
      const after=await state()
      assert.notDeepEqual(after.local,before.local)
      const values=await Promise.all([...('XYZ')].map(a=>page.getByLabel(tool+' '+a,{exact:true}).inputValue()))
      await button('Undo').click();near(await state(),before)
      await numeric(tool,values);const replay=await state();near(replay,after)
      await capture(space.toLowerCase()+'-'+tool.toLowerCase())
      receipt.transforms.push({space,tool,axis,before,after,numeric:replay})
    }
  }
  for(const [grid,step,angle] of [['Coarse',.25,45],['Fine',.01,5]]){
    await page.getByLabel('Grid',{exact:true}).selectOption(grid)
    for(const [tool,axis,interval] of [['Move','X',step],['Rotate','Y',angle]]){
      const before=await state()
      await drag(tool,axis,tool==='Rotate'?72:39)
      const value=Number(await page.getByLabel(tool+' '+axis,{exact:true}).inputValue())
      near(value/interval,Math.round(value/interval),.00001)
      const after=await state();assert.notDeepEqual(after,before)
      receipt.grids.push({grid,tool,interval,value,before,after})
    }
    const numericBefore=await state()
    const input=grid==='Coarse'?.64:.634
    await numeric('Move',[input,...numericBefore.world.position.slice(1)])
    const numericAfter=await state()
    near(numericAfter.world.position[0],Math.round(input/step)*step)
    receipt.grids.push({grid,tool:'numeric Move',input,before:numericBefore,after:numericAfter})
    await capture('grid-'+grid)
  }
  await page.getByLabel('Grid',{exact:true}).selectOption('Off')
  const before=await state()
  await drag('Move','Y',28)
  const after=await state()
  assert.notDeepEqual(after,before)
  await capture('drag')
  await button('Undo').click();const undone=await state();near(undone,before)
  await capture('undo')
  await button('Redo').click();const redone=await state();near(redone,after)
  await capture('redo')
  await button('Undo').click()
  await numeric('Move',[.1,.8,-.3]);const branch=await state()
  assert.equal(await button('Redo').isDisabled(),true)
  receipt.history={moves:12,before,after,undone,redone,branch,redoDisabled:true}
  await capture('branch')
  await page.getByLabel('Space',{exact:true}).selectOption('Local')
  await numeric('Move',[0,.725,.16])
  await numeric('Rotate',[0,0,0])
  await numeric('Scale',[.136961,.105,.094])
  const shelf=await place('kitchen.cupboard@1',[.7,0,0])
  const bowl=await place('kitchen.rice-bowl@1',[.8,1.38,.18])
  const shelfBefore=await state()
  // Derive both contact heights independently from the reviewed GLBs.
  async function bounds(asset,name){
    const bytes=await readFile('apps/game/public/fixtures/kitchen.'+asset+'-v1.glb')
    const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
    const node=json.nodes.find(n=>n.name===name),prim=json.meshes[node.mesh].primitives[0]
    const {min,max}=json.accessors[prim.attributes.POSITION]
    return [min,max].map(v=>v[1]*(node.scale?.[1]??1)+(node.translation?.[1]??0))
  }
  const top=(await bounds('cupboard','MESH_shelf'))[1]
  const bottom=Math.min((await bounds('rice-bowl','MESH_body'))[0],(await bounds('rice-bowl','COL_body'))[0])
  await button('Snap to surface').click()
  await clickEditorPoint(page,.7,top,.12)
  const hit=await page.getByRole('status').filter({hasText:'MESH_shelf'}).innerText({timeout:4000})
  assert.ok(hit.includes(shelf))
  const resting=await state()
  assert.equal(resting.id,bowl)
  const gap=resting.world.position[1]+bottom-top
  near(gap,0)
  assert.ok(Math.abs(resting.world.position[0]-.7)<.3 && Math.abs(resting.world.position[2])<.15)
  receipt.surface={target:shelf,targetAsset:'kitchen.cupboard@1',hit,before:shelfBefore,after:resting,shelfTop:top,assetSupportY:bottom,gapMetres:gap}
  await capture('bowl-on-shelf')
  await button('Undo').click();near(await state(),shelfBefore)
  await button('Redo').click();near(await state(),resting)
  await numeric('Rotate',[0,0,35])
  const tiltedBefore=await state()
  await button('Snap to surface').click()
  await clickEditorPoint(page,.7,top,.12)
  await page.getByRole('status').filter({hasText:'MESH_shelf'}).waitFor()
  const tilted=await state()
  // Inspect every exported support and visible vertex after the same world rotation.
  const glb=await readFile('apps/game/public/fixtures/kitchen.rice-bowl-v1.glb')
  const end=20+glb.readUInt32LE(12),gltf=JSON.parse(glb.subarray(20,end))
  const heights=[]
  for(const n of gltf.nodes.filter(n=>n.mesh!==undefined)){
    const prim=gltf.meshes[n.mesh].primitives[0],a=gltf.accessors[prim.attributes.POSITION]
    const v=gltf.bufferViews[a.bufferView]
    for(let i=0;i<a.count;i++){
      const offset=end+8+(v.byteOffset??0)+(a.byteOffset??0)+i*(v.byteStride??12)
      const x=glb.readFloatLE(offset)*(n.scale?.[0]??1)+(n.translation?.[0]??0)
      const y=glb.readFloatLE(offset+4)*(n.scale?.[1]??1)+(n.translation?.[1]??0)
      heights.push(tilted.world.position[1]+x*Math.sin(35*Math.PI/180)+y*Math.cos(35*Math.PI/180))
    }
  }
  const tiltedGap=Math.min(...heights)-top
  near(tiltedGap,0);assert.ok(tilted.world.position[1]>top+.02)
  receipt.tiltedSupport={before:tiltedBefore,after:tilted,vertices:heights.length,gapMetres:tiltedGap}
  await capture('tilted-support')
  // Escape cancels all live intermediate movement without adding a command.
  const handle=button('Rotate Y handle')
  await handle.scrollIntoViewIfNeeded()
  const box=await handle.boundingBox()
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
  await page.mouse.down();await page.mouse.move(box.x,box.y-30,{steps:6})
  await page.keyboard.press('Escape');await page.mouse.up()
  near(await state(),tilted)
  await button('Undo').click();near(await state(),tiltedBefore)
  receipt.cancelledDrag=true
  await page.getByLabel('Parent entity').selectOption(shelf)
  await button('Apply parent').click()
  assert.equal((await state()).id,bowl)
  await button('Undo').click();near(await state(),tiltedBefore)
  const extra=await place('kitchen.rice-bowl@1',[-.4,0,.3])
  assert.notEqual(extra,bowl)
  await button('Undo').click();assert.equal(await page.locator('[data-entity="'+extra+'"]').count(),0)
  await button('Redo').click();assert.equal((await state()).id,extra)
  await page.locator('.details summary').click()
  assert.equal(await page.locator('details li').filter({hasText:'kitchen.rice-bowl@1'}).count(),1)
  await page.reload()
  await page.locator('.viewport[data-ready=true]').waitFor()
  assert.equal(await page.locator('[data-entity]').count(),3)
  assert.ok(await button('Undo').isDisabled()&&await button('Redo').isDisabled())
  receipt.sessionReset={entities:3,undo:false,redo:false}
  assert.deepEqual(events,[])
  await writeFile(dir+'browser.json',JSON.stringify(receipt,null,2)+'\n')
} catch(error){
  console.error(events,(await page.locator('body').innerText()).slice(-2200))
  await capture('failure')
  throw error
} finally {await browser.close()}
