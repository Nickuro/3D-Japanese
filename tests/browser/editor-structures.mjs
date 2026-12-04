import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const runner='tests/browser/prototype-preview.mjs',test='tests/browser/editor-structures.mjs'
const production=process.env.STRUCTURE_PRODUCTION==='1'
const gamePort=process.env.STRUCTURE_GAME_PORT??'3282'
function server(env){
  const args=[runner,...(production?['--production']:[]),test]
  const run=spawnSync(process.execPath,args,{stdio:'inherit',env:{...process.env,...env}})
  process.exit(run.status??1)
}
if(!process.env.GAME_URL)server({PREVIEW_APP:'editor',PROTOTYPE_PORT:'3281',NUXT_PUBLIC_GAME_URL:'http://127.0.0.1:'+gamePort})
if(process.env.PREVIEW_APP==='editor')server({EDITOR_URL:process.env.GAME_URL,PREVIEW_APP:'game',PROTOTYPE_PORT:gamePort})
const dir='evidence/editor-structures/'
const browser=await chromium.launch({channel:'chrome'})
const context=await browser.newContext({viewport:{width:1536,height:1000}})
const editor=await context.newPage()
const errors=[]
context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
editor.on('pageerror',e=>errors.push(e.message))
const button=name=>editor.getByRole('button',{name,exact:true})
const read=async key=>JSON.parse(await editor.locator('[data-record="'+key+'"]').textContent())
const report={browser:browser.version(),commands:[],negative:[],closed:[],clearances:{},errors}
const log=(...s)=>report.commands.push(s.join(' '))
const snap=(p,name)=>(!production||name==='production-game'||name==='failure')?p.screenshot({path:dir+name+'.png'}):Promise.resolve()
const near=(a,b,tol=.0002)=>assert.ok(Math.abs(a-b)<tol,JSON.stringify({actual:a,expected:b,tol}))
async function draw(a,b){
  const svg=editor.getByLabel('Construction drawing plane')
  await svg.scrollIntoViewIfNeeded()
  async function screen(p){return svg.evaluate((s,p)=>{const v=new DOMPoint(...p).matrixTransform(s.getScreenCTM());return [v.x,v.y]},p)}
  await editor.mouse.move(...await screen(a));await editor.mouse.down()
  await editor.mouse.move(...await screen(b),{steps:10});await editor.mouse.up()
  log('Draw',a,'to',b)
}
async function field(label,value){await editor.getByRole('spinbutton',{name:label,exact:true}).fill(String(value));log(label,value)}
async function click(name){await button(name).click();log(name)}
async function game(){
  const next=editor.waitForEvent('popup')
  await click('Open shell in game')
  const page=await next
  await page.getByRole('button',{name:/Enter workshop/}).click({timeout:60000})
  return page
}
async function probe(p,a,b){
  return p.evaluate(([a,b])=>window.workshopQA.act('probe',a,b),[a,b])
}
function both(r,id,axis,expected){
  assert.equal(r.render?.id,id,JSON.stringify(r));assert.equal(r.physics?.id,id,JSON.stringify(r))
  near(r.render.point[axis],expected);near(r.physics.point[axis],expected)
}
let current
try{
  await editor.goto(process.env.EDITOR_URL)
  const link=editor.getByRole('link',{name:'New empty draft'})
  await link.waitFor()
  if(production){
    await editor.locator('.viewport[data-ready=true]').waitFor()
    const old=await editor.locator('[data-pose=Local]').getAttribute('data-transform')
    await editor.getByRole('spinbutton',{name:'Move X',exact:true}).fill('1.25')
    await click('Apply transform')
    const changed=await editor.locator('[data-pose=Local]').getAttribute('data-transform')
    assert.notEqual(changed,old)
    await click('Undo');assert.equal(await editor.locator('[data-pose=Local]').getAttribute('data-transform'),old)
    await click('Redo');assert.equal(await editor.locator('[data-pose=Local]').getAttribute('data-transform'),changed)
    report.teaStudyHistory=true
  }
  await editor.goto(new URL(await link.getAttribute('href'),editor.url()).href)
  await editor.locator('.construction[data-ready=true]').waitFor()
  assert.equal((await read('world')).entities.length,0)
  await snap(editor,'empty')
  await draw([-2,-2],[1,2])
  const first=await read('draft')
  assert.deepEqual([first.floor.width,first.floor.depth],[3,4])
  await draw([1,2],[2,2])
  const resized=await read('draft');assert.equal(resized.floor.width,4)
  await click('Undo');assert.deepEqual(await read('draft'),first)
  await click('Redo');assert.deepEqual(await read('draft'),resized)
  await field('Floor thickness',.18);await click('Apply floor')
  report.floor={drawn:first.floor,resized:resized.floor,final:(await read('draft')).floor}
  await snap(editor,'floor')
  if(!production){
    current=await game()
    const floorRay=await probe(current,[.65,1,0],[.65,-1,0])
    both(floorRay,'floor',1,0)
    const underside=await probe(current,[.65,-1,0],[.65,1,0])
    both(underside,'floor',1,-.18)
    const uv=await current.evaluate(()=>window.workshopQA.act('floorUV','floor'))
    for(const i of [0,1])near(Math.max(...uv.map(p=>p[i]))-Math.min(...uv.map(p=>p[i])),8)
    report.floor.runtime={floorRay,underside,uv}
    await snap(current,'floor-game');await current.close();current=undefined
  }
  await click('Wall')
  const corners=[[-2,-2],[2,-2],[2,2],[-2,2]]
  for(let i=0;i<4;i++)await draw(corners[i],corners[(i+1)%4])
  await click('Ceiling');await draw([0,0],[0,0])
  await field('Wall height',2.8);await field('Wall thickness',.18);await field('Ceiling thickness',.12)
  await click('Apply shell')
  const closedWorld=await read('world')
  assert.equal(closedWorld.entities.length,6);report.closedDraft=await read('draft')
  await snap(editor,'closed-shell')
  if(!production){
    current=await game()
    for(const [id,axis,target,dest] of [
      ['floor',1,0,[0,-1,0]],['ceiling',1,2.8,[0,4,0]],['wall-north',2,-2,[0,1,-3]],
      ['wall-east',0,2,[3,1,0]],['wall-south',2,2,[0,1,3]],['wall-west',0,-2,[-3,1,0]]]){
      const hit=await probe(current,[0,1,0],dest);both(hit,id,axis,target);report.closed.push({id,hit})
    }
    for(const [x,z] of corners){
      const r=await probe(current,[0,1,0],[x*1.5,1,z*1.5])
      assert.ok(r.render&&r.physics,JSON.stringify(r))
      near(r.render.point[0],x);near(r.physics.point[2],z)
      report.closed.push({corner:[x,z],hit:r})
    }
    await snap(current,'closed-game');await current.close();current=undefined
  }
  await editor.getByLabel('Opening wall').selectOption('0')
  await click('New door');await click('Insert opening')
  const initialDoor=await read('draft')
  await field('Opening offset',.55);await field('Opening width',1.1);await click('Apply opening')
  await click('New window');await field('Opening offset',2.35);await click('Insert opening')
  const windowBefore=await read('draft'),beforeWorld=await read('world')
  await field('Opening width',1.2);await field('Opening sill',1);await field('Opening height',.9);await click('Apply opening')
  const finalDraft=await read('draft'),compiled=await read('world')
  const wall=finalDraft.walls.find(w=>w.from===0)
  assert.equal(wall.openings[0].id,initialDoor.walls.find(w=>w.from===0).openings[0].id)
  assert.equal(wall.openings[1].id,windowBefore.walls.find(w=>w.from===0).openings[1].id)
  assert.deepEqual(compiled.entities.map(e=>e.id),beforeWorld.entities.map(e=>e.id))
  assert.equal(new Set(compiled.entities.map(e=>e.id)).size,compiled.entities.length)
  await snap(editor,'openings')
  await click('Undo');assert.deepEqual(await read('draft'),windowBefore);assert.deepEqual(await read('world'),beforeWorld)
  await snap(editor,'opening-undo')
  await click('Redo');assert.deepEqual(await read('draft'),finalDraft);assert.deepEqual(await read('world'),compiled)
  await snap(editor,'opening-redo')
  for(const [label,value,pattern,file] of [['Opening offset',.8,/overlaps/,'overlap'],['Opening offset',3.5,/offset \/ width/,'out-of-bounds'],['Opening height',2,/sill \/ height/,'above-wall']]){
    await click('Window 2')
    await field('Opening offset',2.35);await field('Opening height',.9);await field(label,value);await click('Apply opening')
    const message=await editor.getByRole('alert').innerText();assert.match(message,pattern)
    assert.deepEqual(await read('draft'),finalDraft);assert.deepEqual(await read('world'),compiled)
    report.negative.push({label,value,message});await snap(editor,file)
  }
  await field('Opening height',.9);await click('Apply opening')
  current=await game()
  if(!production){
    // Independently bracket the transitions with picking rays and Havok rays through the wall.
    report.clearances=await current.evaluate(()=>{
      const result={}
      const trace=(x,y)=>window.workshopQA.act('probe',[x,y,-1.8],[x,y,-2.4])
      for(const [label,axis,fixed,lo,hi,solidFirst] of [
        ['doorLeft','x',1,-1.7,-1.2,true],['doorRight','x',1,-.55,-.1,false],['doorHead','y',-.9,1.9,2.3,false],
        ['windowLeft','x',1.4,.1,.6,true],['windowRight','x',1.4,1.3,1.8,false],
        ['windowSill','y',.9,.8,1.2,true],['windowHead','y',.9,1.7,2.1,false]]){
        result[label]={}
        for(const engine of ['render','physics']){
          const solid=n=>!!(axis==='x'?trace(n,fixed):trace(fixed,n))[engine]
          if(solid(lo)!==solidFirst||solid(hi)===solidFirst)throw Error(label+' missing clearance transition '+engine)
          let a=lo,b=hi
          for(let i=0;i<16;i++){const m=(a+b)/2;if(solid(m)===solidFirst)a=m;else b=m}
          result[label][engine]=(a+b)/2
        }
      }
      return result
    })
    for(const [name,expected] of Object.entries({doorLeft:-1.45,doorRight:-.35,doorHead:2.1,windowLeft:.35,windowRight:1.55,windowSill:1,windowHead:1.9})){
      const c=report.clearances[name];near(c.render,expected,.001);near(c.physics,expected,.001);near(c.physics,c.render,.001)
    }
    async function walk(x){
      await current.evaluate(x=>window.workshopQA.act('stand',x,.91,-1.05,0,0),x)
      await current.keyboard.down('KeyW')
      const position=await current.evaluate(()=>{window.workshopQA.act('step',42);return window.workshopQA.snapshot().player})
      await current.keyboard.up('KeyW')
      return position
    }
    report.windowWalk=await walk(.9);assert.ok(report.windowWalk[2]>-1.75&&report.windowWalk[2]<-1.6,JSON.stringify(report.windowWalk))
    report.doorWalk=await walk(-.9);assert.ok(report.doorWalk[2]<-2.4,JSON.stringify(report.doorWalk))
    await current.evaluate(()=>window.workshopQA.act('stand',0,.91,1,0,-.04))
  }else assert.equal(await current.evaluate(()=>typeof window.workshopQA),'undefined')
  await snap(current,production?'production-game':'openings-game')
  assert.deepEqual(errors,[])
  assert.deepEqual(await read('draft'),finalDraft)
  if(!production){
    await writeFile(dir+'draft.json',JSON.stringify(finalDraft,null,2)+'\n')
    await writeFile(dir+'compiled.json',JSON.stringify(compiled,null,2)+'\n')
  }
  if(production){
    await editor.reload()
    await editor.locator('.construction[data-ready=true]').waitFor()
    assert.equal((await read('draft')).floor,null)
    assert.equal((await read('world')).entities.length,0)
    assert.ok(await button('Undo').isDisabled()&&await button('Redo').isDisabled())
    report.refreshRestoresEmptyDraft=true
  }
  await writeFile(dir+(production?'production':'browser')+'.json',JSON.stringify(report,null,2)+'\n')
} catch(e){
  console.error(errors,(await editor.locator('body').innerText()).slice(0,2000))
  if(current)console.error((await current.locator('body').innerText()).slice(0,1000))
  await snap(current??editor,'failure')
  throw e
} finally {await browser.close()}
