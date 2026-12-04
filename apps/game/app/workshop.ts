import type {AssetBodyGeometry} from '@room/schemas'
import {readConstruction,readWorld} from './world-source'
import {readModel,readRegistry} from './fixture-assets'
import { Vector3, Quaternion, Ray, PhysicsRaycastResult, VertexBuffer } from '@babylonjs/core'
import { GameRuntime } from '@room/runtime'
import { openEngine,renderRoom,ModelCache,interactionOutline } from '@room/rendering'
import { sandboxWorld,drawerPanels,exportedDoorWorld,kitchenReviewWorld,type KitchenPrototype } from '@room/world'
import { loadHavok,buildSimulation,dt } from '@room/physics'
import { bindInput, manipulation, type Bindings } from '@room/interaction'
import {appPath} from './app-path'
import wasmUrl from '@babylonjs/havok/lib/esm/HavokPhysics.wasm?url'

export type PreviewTestHooks={
  beforeInitialize?:()=>Promise<void>
  cancelled?:()=>boolean
  failInitialization?:boolean
  failWorldLoad?:boolean
}

export type InspectionTarget={id:string,conceptId:string,held:boolean}

export function workshop(canvas:HTMLCanvasElement, bindings:Bindings, change:(mode:string)=>void, hint:(label:string)=>void, previewTest?:PreviewTestHooks, inspect?:(target:InspectionTarget)=>void, baseURL='/'){
  const preview=new URLSearchParams(location.search).get('prototype')
  const structure=new URLSearchParams(location.search).get('structure')
  const embeddedPreview=!!structure && new URLSearchParams(location.search).get('play')==='1' && window.parent!==window
  const pin=new URLSearchParams(location.search).get('world')
  let enter:()=>Promise<void>=async()=>{}
  let reachableConcepts=()=>new Set<string>()
  let huntSelection:((conceptId?:string)=>boolean)|undefined
  let diagnostics:()=>unknown=()=>({})
  let exercise:Record<string,(...args:any[])=>unknown>={}
  let counts=()=>({scenes:0,meshes:0,textures:0,bodies:0,inputs:0})
  let setQuality=(low:boolean)=>{void low}
  let activeEngines=0
  let activeInputs=0
  let modelCounts=()=>({containers:0,handles:0})
  const runtime=new GameRuntime(async element=>{
    await previewTest?.beforeInitialize?.()
    if(previewTest?.cancelled?.())throw Error('Preview initialization was interrupted. The editor draft is unchanged.')
    const engine=openEngine(element)
    if(previewTest?.failInitialization){
      engine.dispose()
      throw Error('Preview runtime initialization failed. The editor draft is unchanged; try Play again.')
    }
    let havok
    try {havok=await loadHavok(wasmUrl)} catch(error){engine.dispose();throw error}
    counts=()=>({scenes:engine.scenes.length,meshes:engine.scenes.reduce((n,s)=>n+s.meshes.length,0),textures:engine.getLoadedTexturesCache().length,bodies:engine.scenes.reduce((n,s)=>n+(s.getPhysicsEngine()?.getPluginVersion()===2?(s.getPhysicsEngine() as import('@babylonjs/core').PhysicsEngineV2).getBodies().length:0),0),inputs:activeInputs})
    activeEngines++
    return {dispose:()=>{engine.dispose();activeEngines--},async createWorld(manifest){
      const records=await readRegistry('/fixtures/manifest.json',baseURL)
      if(pin || preview==='door-check')records.push(...await readRegistry('/fixtures/door-export.json',baseURL))
      if(structure || pin || (preview && preview!=='door-check'))records.push(...await readRegistry('/fixtures/kitchen-registry.json',baseURL))
      const catalog=new Map(records.map(a=>[a.id+'@'+a.version,a]))
      const builtins=new Set(['box@1','sphere@1','cylinder@1','bowl@1','mug@1','door@1','drawer@1'])
      for(const dep of manifest.dependencies){
        const key=dep.id+'@'+dep.version
        if(!catalog.has(key) && !builtins.has(key))throw Error('Unavailable asset dependency '+key)
      }
      const {scene,camera,meshes,profiles}=renderRoom(engine,manifest,drawerPanels,new Set(catalog.keys()))
      const models=new ModelCache(scene,asset=>readModel(asset,baseURL),profiles)
      try {
        if(previewTest?.failWorldLoad)throw Error('The preview could not load the editor snapshot. The editor draft is unchanged; try Play again.')
        const geometry=new Map<string,AssetBodyGeometry>()
        for(const entity of manifest.entities.filter(e=>e.enabled)){
          const asset=catalog.get(entity.asset.id+'@'+entity.asset.version)
          if(asset)await models.attach(asset,entity,meshes.get(entity.id)!,entity.components.some(c=>c.type==='assetPhysics')?g=>geometry.set(entity.id,g):undefined)
        }
        const activeCounts=()=>models.counts()
        modelCounts=activeCounts
        const sim=buildSimulation(scene,meshes,manifest,havok,drawerPanels,geometry)
        const outline=interactionOutline(scene,meshes)
        setQuality=(low:boolean)=>{engine.setHardwareScalingLevel(low?1.5:1);engine.resize();outline.quality(low)}
        let yaw=0,pitch=-0.34,playing=false,elapsed=0,last=0
        const frames:number[]=[]
        const forward=()=>new Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
        const grab=manipulation(scene,sim,()=>camera.position,forward,manifest.entities)
        reachableConcepts=grab.reachableConcepts
        function sync(){camera.position.copyFrom(sim.eye());camera.setTarget(camera.position.add(forward()));camera.getViewMatrix(true)}
        function pause(journal=false){
          if(embeddedPreview&&!journal){window.parent.postMessage({type:'preview-escape-exit',token:structure},String(new URLSearchParams(location.search).get('editor')??''));return}
          playing=false;elapsed=0;grab.release();input.clear();if(document.pointerLockElement===canvas)document.exitPointerLock();change(journal?'journal':'paused')
        }
        function inspectTarget(){
          const target=grab.target()
          if(!playing || !inspect || !target?.conceptId)return
          playing=false
          elapsed=0
          input.clear()
          if(document.pointerLockElement===canvas)document.exitPointerLock()
          change('inspecting')
          inspect({...target,conceptId:target.conceptId})
        }
        function use(){
          if(!huntSelection){grab.toggle();return}
          if(huntSelection(grab.target()?.conceptId))pause()
        }
        const input=bindInput(element,{pause,inspect:inspectTarget,look(x,y,rotate){if(rotate && grab.session()){grab.rotate(x,y);return}yaw+=x*0.002;pitch=Math.max(-1.45,Math.min(1.45,pitch-y*0.002));sync()},use,throw:grab.toss,distance:grab.distance},bindings)
        activeInputs++
        function step(){sim.move(input.sample(yaw));sync();grab.update();sim.step(id=>{if(grab.session()?.id===id)grab.release()});sync()}
        function draw(){const now=performance.now();const delta=last?(now-last)/1000:0;last=now
          if(playing){if(import.meta.dev){frames.push(delta*1000);if(frames.length>3600)frames.shift()}elapsed+=Math.min(delta,0.1);while(elapsed>=dt){step();elapsed-=dt}}
          const target=playing?grab.target():undefined
          outline.select(target?.id);if(playing)hint(target ? target.label+(huntSelection?' · Select':inspect && target.conceptId?' · Inspect':'') : '')
          scene.render(true,true)
        }
        const resize=()=>{engine.resize();scene.render(true,true)}
        window.addEventListener('resize',resize)
        function reset(){grab.release();sim.reset();yaw=0;pitch=-0.34;elapsed=0;sync();hint('')}
        function snapshot(){return {geometry:Object.fromEntries(geometry),selected:outline.current(),models:scene.meshes.filter(m=>m.metadata?.asset&&m.isEnabled()).map(m=>({id:m.metadata.entityId,node:m.name,geometry:m.geometry?.uniqueId,material:m.material?.uniqueId,position:m.getAbsolutePosition().asArray()})),grip:grab.session(),player:sim.player.getPosition().asArray(),yaw,pitch,frames:[...frames],items:Object.fromEntries([...sim.items].map(([id,i])=>[id,{p:i.mesh.position.asArray(),q:i.mesh.rotationQuaternion!.asArray(),v:i.body.getLinearVelocity().asArray()}]))}}
        diagnostics=snapshot
        exercise={probe(from:number[],to:number[]){
          const start=Vector3.FromArray(from),end=Vector3.FromArray(to),direction=end.subtract(start)
          const ray=new Ray(start,direction.normalizeToNew(),direction.length())
          const drawn=scene.pickWithRay(ray,m=>!!m.metadata?.entityId)
          const hit=new PhysicsRaycastResult()
          sim.plugin.raycast(start,end,hit,{membership:4,collideWith:1})
          return {render:drawn?.hit?{id:drawn.pickedMesh?.metadata.entityId,point:drawn.pickedPoint?.asArray()}:null,
            physics:hit.hasHit?{id:hit.body?.transformNode.name,point:hit.hitPointWorld.asArray()}:null}
        },floorUV(id:string){
          const mesh=meshes.get(id)!,normals=mesh.getVerticesData(VertexBuffer.NormalKind)!,uv=mesh.getVerticesData(VertexBuffer.UVKind)!
          return Array.from({length:normals.length/3},(_,i)=>normals[3*i+1]!>.99?[uv[2*i],uv[2*i+1]]:null).filter(Boolean)
        },target:()=>grab.target(),push(id:string,x:number,y:number,z:number,dx=0,dy=0,dz=0){const i=sim.items.get(id)!;i.body.applyImpulse(new Vector3(x,y,z),i.mesh.position.add(new Vector3(dx,dy,dz)))},grab:grab.toggle,drop:grab.release,throw:grab.toss,rotate:grab.rotate,distance:grab.distance,step(n:number){for(let i=0;i<n;i++)step()},place(id:string,x:number,y:number,z:number){sim.teleport(sim.items.get(id)!,new Vector3(x,y,z),Quaternion.Identity())},
          stand(x:number,y:number,z:number,angle:number,tilt:number){sim.player.setPosition(new Vector3(x,y,z));yaw=angle;pitch=tilt;sync()}}
        enter=async()=>{const control=await input.enter();playing=true;last=performance.now();change(control==='drag'?'drag':'playing')}
        sync()
        return {start(){engine.runRenderLoop(draw)},pause,reset,dispose(){input.dispose();activeInputs--;window.removeEventListener('resize',resize);engine.stopRenderLoop(draw);outline.dispose();sim.dispose();models.dispose();scene.dispose();if(modelCounts===activeCounts){reachableConcepts=()=>new Set<string>();huntSelection=undefined;diagnostics=()=>({});exercise={};enter=async()=>{};setQuality=()=>{};modelCounts=()=>({containers:0,handles:0})}}}
      }catch(error){models.dispose();scene.dispose();throw error}
    }}
  })
  async function load(){
    await runtime.initialize(canvas)
    if(previewTest?.cancelled?.())throw Error('Preview initialization was interrupted. The editor draft is unchanged.')
    let world=sandboxWorld
    if(structure)world=await readConstruction(structure)
    else if(pin)world=await readWorld(pin,baseURL)
    else if(preview==='door-check')world=exportedDoorWorld()
    else if(preview){
      const response=await fetch(appPath(baseURL,'/fixtures/kitchen-prototypes.json'))
      if(!response.ok)throw Error('Kitchen prototype inventory HTTP '+response.status)
      const inventory:Record<string,KitchenPrototype>=await response.json()
      if(!Object.hasOwn(inventory,preview))throw Error('Unknown kitchen prototype '+preview)
      world=kitchenReviewWorld(preview,inventory[preview]!)
    }
    await runtime.loadWorld(world)
    runtime.start()
    change('ready')
  }
  const api={load,resources:()=>({engines:activeEngines,...counts(),...modelCounts()}),quality:(low:boolean)=>setQuality(low),enter:()=>enter(),pause:()=>runtime.pause(),reset:()=>runtime.resetWorld(),dispose:()=>runtime.dispose()}
  if(import.meta.dev) Object.assign(window,{workshopQA:{snapshot:()=>diagnostics(),counts:()=>({...counts(),...modelCounts()}),act:(name:string,...args:unknown[])=>exercise[name]?.(...args),reset:api.reset,unload:()=>runtime.unloadWorld(),load}})
  return {...api,reachableConcepts:()=>reachableConcepts(),setHuntSelection(select?: (conceptId?:string)=>boolean){huntSelection=select}}
}

