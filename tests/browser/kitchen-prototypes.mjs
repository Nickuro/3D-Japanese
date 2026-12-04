import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const dir='evidence/ast-005'
await mkdir(dir+'/views',{recursive:true})
const inventory=JSON.parse(await readFile('apps/game/public/fixtures/kitchen-prototypes.json','utf8'))
const spec=await readFile('docs/kitchen.md','utf8')
const concepts=[...spec.matchAll(/^\| ([a-z_]+) \|/gm)].map(m=>m[1])
assert.deepEqual(Object.keys(inventory).sort(),concepts.sort())
const browser=await chromium.launch({channel:'chrome'})
const report={}
try{
  const page=await browser.newPage({viewport:{width:1000,height:720}})
  for(const [key,record] of Object.entries(inventory)){
    const glbs=new Set(), errors=[]
    const onError=e=>errors.push(e.message)
    page.on('pageerror',onError)
    const listen=r=>{if(r.ok()&&r.url().endsWith('.glb'))glbs.add(new URL(r.url()).pathname)}
    page.on('response',listen)
    try{
      await page.goto(process.env.GAME_URL+'/?prototype='+key)
      await page.getByRole('button',{name:'Enter workshop'}).waitFor({timeout:15000})
      const pins=[record.body,record.shell].filter(Boolean)
      for(const pin of pins)assert(glbs.has('/fixtures/'+pin.id+'-v'+pin.version+'.glb'),pin.id)
      await page.evaluate(({key,record})=>{
        const qa=window.workshopQA
        const p=qa.snapshot().items[key].p
        const size=record.shell?.scale??record.body.scale
        const height=p[1]+size[1]*.48
        const span=Math.max(size[0],size[1]*1.55,size[2]*1.35,.12)*(['microwave','table'].includes(key)?1.5:1)
        const camera=[span*.42,height+span*.60,span*1.03]
        const yaw=Math.atan2(-camera[0],camera[2]),pitch=-Math.atan2(camera[1]-height,Math.hypot(camera[0],camera[2]))
        qa.act('stand',camera[0],camera[1]-.775,camera[2],yaw,pitch)
      },{key,record})
      const hide=await page.addStyleTag({content:'.room-label,.panel,.aim,.target{visibility:hidden}'})
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      await page.locator('.viewport').screenshot({path:dir+'/views/'+key+'.png'})
      await hide.evaluate(el=>el.remove())
      const observation=await page.evaluate(async ({key,record})=>{
        const qa=window.workshopQA, act=qa.act
        await qa.reset()
        const item=()=>qa.snapshot().items[key]
        const initial=item(), [x,y,z]=initial.p
        const [w,h]=record.body.scale
        const angle=q=>(2*Math.atan2(q[1],q[3])*180/Math.PI+540)%360-180
        function drive(sign,hinge){
          for(let i=0;i<100;i++){
            act('push',key,0,0,sign*record.mass*.15,hinge? w*.42:0,0,0)
            act('step',1)
          }
          return item()
        }
        if(record.behavior.startsWith('hinge')){
          act('stand',x+w*.28,y+h*.52-.775,z+.75,0,0)
          act('grab')
          const grip=qa.snapshot().grip?.id
          act('drop')
          act('stand',2,.9,2,0,0)
          const open=drive(1,true)
          let stored,retained
          if(record.behavior==='hinge-storage'){
            act('place','storage-probe',0,record.shelfHeight+.21,0)
            act('step',90)
            stored=qa.snapshot().items['storage-probe'].p
          }
          const closed=drive(-1,true)
          if(stored)retained=qa.snapshot().items['storage-probe'].p
          return {grip,open:angle(open.q),closed:angle(closed.q),stored,retained}
        }
        if(record.behavior==='slide'){
          act('stand',0,y+.1-.775,z+.9,0,0)
          act('grab')
          const grip=qa.snapshot().grip?.id
          act('drop')
          act('stand',2,.9,2,0,0)
          return {grip,initial:initial.p,opened:drive(1,false).p,closed:drive(-1,false).p}
        }
        // Approach the visible surface along a sloped camera ray. Flat utensils are viewed from above.
        const aimX=key==='chopsticks'?-.05:0
        const aimZ=key==='chopsticks'?.008:0
        const aimY= key==='chair'?.435:key==='faucet'?.015:key==='sink'?.035:key==='mug'||key==='drinking_glass'?h*.25:h*.5
        const depth=key==='chair'?1.0:.68
        const rise=key==='chair'?.55:.68
        act('stand',x+aimX,y+aimY+rise-.775,z+aimZ+depth,0,-Math.atan2(rise,depth))
        const target=act('target')
        act('grab')
        const grip=qa.snapshot().grip
        if(record.behavior==='fixed'){
          act('push',key,2,1,2)
          act('step',45)
          return {target:target?.id,grip:grip?.id??null,initial:initial.p,after:item().p}
        }
        act('stand',x+aimX+.22,y+aimY+rise-.775+.20,z+aimZ+depth,0,-Math.atan2(rise,depth))
        act('step',12)
        const moved=item().p
        const nodes=qa.snapshot().models.filter(m=>m.id===key).map(m=>({node:m.node,p:m.position}))
        act('drop')
        act('step',60)
        return {grip:grip?.id,initial:initial.p,moved,dropped:item().p,released:qa.snapshot().grip===null,nodes}
      },{key,record})
      report[key]={pins,observation}
      const o=observation
      if(record.behavior.startsWith('hinge')){
        assert.equal(o.grip,key);assert(o.open< -75 && o.open>= -108 && Math.abs(o.closed)<5)
        if(record.behavior==='hinge-storage')for(const p of [o.stored,o.retained])assert(Math.abs(p[1]-record.shelfHeight-.14)<.035 && Math.hypot(p[0],p[2])<.15)
      }else if(record.behavior==='slide'){
        assert.equal(o.grip,key);assert(Math.abs(o.opened[2]-o.initial[2]-.32)<.025 && Math.abs(o.closed[2]-o.initial[2])<.02)
        assert(Math.hypot(o.opened[0]-o.initial[0],o.opened[1]-o.initial[1])<.02)
      }else if(record.behavior==='fixed'){
        assert.equal(o.target,key);assert.equal(o.grip,null);assert.deepEqual(o.initial,o.after)
      }else{
        assert.equal(o.grip,key);assert(o.released)
        assert(Math.hypot(...o.moved.map((v,i)=>v-o.initial[i]))>.05)
        if(record.behavior==='grab-pair')assert.equal(o.nodes.filter(n=>n.node.startsWith('MESH_stick')).length,2)
      }
      assert.deepEqual(errors,[])
      report[key].physical='pass'
    }catch(error){report[key]={...report[key],physical:'fail',error:String(error),status:await page.locator('[role=status]').allTextContents()}}
    finally{page.off('response',listen);page.off('pageerror',onError)}
    console.log(key,report[key].physical,report[key].error??'')
    await writeFile(dir+'/physical.json',JSON.stringify(report,null,2))
  }
  assert(Object.keys(report).length===20 && Object.values(report).every(r=>r.physical==='pass'))
}finally{await browser.close()}

