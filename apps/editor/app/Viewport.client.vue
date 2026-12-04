<script setup lang="ts">
import { onMounted,onBeforeUnmount,ref,watch } from 'vue'
import { ArcRotateCamera,Color3,Color4,Engine,Matrix,Mesh,MeshBuilder,Quaternion,Scene,StandardMaterial,Vector3,VertexBuffer } from '@babylonjs/core'
import { ModelCache,materialLibrary,kitchenLights } from '@room/rendering'
import type { AssetManifest,WorldEntity,WorldManifest,Vector3Data } from '@room/schemas'
import { axes,assetOf,dimensions,fields,increment,parentFrame,pose,tuple,type Grid,type Space,type Tool } from './transforms'

const props=defineProps<{draft:WorldManifest,entity:WorldEntity,tool:Tool,space:Space,grid:Grid,surface:boolean,suspended?:boolean}>()
const emit=defineEmits<{
  select:[id:string], begin:[], finish:[], cancel:[], edit:[values:Vector3Data],
  contact:[position:Vector3Data,detail:string], error:[message:string]
}>()
const canvas=ref<HTMLCanvasElement>(), ready=ref(false)
const handles=ref<{x:number,y:number,dx:number,dy:number}[]>([])
let engine:Engine, scene:Scene, camera:ArcRotateCamera, cache:ModelCache, observer:ResizeObserver
const nodes=new Map<string,Mesh>()
const releases=new Map<string,()=>void>()
async function read(asset:AssetManifest){
  const response=await fetch(asset.model)
  if(!response.ok) throw Error('Could not load '+asset.id+'@'+asset.version)
  const bytes=await response.arrayBuffer()
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
  if(digest!==asset.sha256) throw Error('Digest mismatch for '+asset.id)
  return new Uint8Array(bytes)
}
function sync(){
  if(!scene) return
  for(const [id,node] of nodes){
    if(props.draft.entities.some(e=>e.id===id)) continue
    releases.get(id)?.()
    releases.delete(id)
    // Children may survive a command that changes their parent.
    for(const child of node.getChildren()) child.parent=null
    node.dispose()
    nodes.delete(id)
  }
  for(const e of props.draft.entities){
    if(nodes.has(e.id)) continue
    const asset=assetOf(e)
    const node=asset ? new Mesh(e.id,scene) : MeshBuilder.CreateBox(e.id,{},scene)
    nodes.set(e.id,node)
    node.metadata={entityId:e.id}
    if(asset){
      void cache.attach(asset,{id:e.id,transform:{scale:asset.dimensions}},node).then(release=>{
        if(nodes.get(e.id)===node) releases.set(e.id,release)
        else release()
      }).catch(err=>{if(nodes.get(e.id)===node)emit('error',String(err))})
    }else{
      const material=new StandardMaterial(e.id,scene)
      material.diffuseColor=Color3.FromHexString('#9fae99')
      node.material=material
    }
  }
  for(const e of props.draft.entities){
    const node=nodes.get(e.id)!
    node.parent=e.parentId ? nodes.get(e.parentId)! : null
    node.position.copyFromFloats(...e.transform.position)
    node.rotationQuaternion=Quaternion.FromArray(e.transform.rotation)
    node.scaling=Vector3.FromArray(e.transform.scale).divide(dimensions(e))
  }
}
function project(p:Vector3){
  const view=camera.viewport.toGlobal(engine.getRenderWidth(),engine.getRenderHeight())
  const v=Vector3.Project(p,Matrix.Identity(),scene.getTransformMatrix(),view)
  return {x:v.x*canvas.value!.clientWidth/view.width,y:v.y*canvas.value!.clientHeight/view.height}
}
function layout(){
  const root=nodes.get(props.entity.id)
  if(!root) return
  const origin=root.getAbsolutePosition()
  const from=project(origin)
  const frame=props.space==='Local'?parentFrame(props.draft,props.entity):Matrix.Identity()
  const next=axes.map((_,i)=>{
    const unit=new Vector3(Number(i===0),Number(i===1),Number(i===2))
    const to=project(origin.add(Vector3.TransformNormal(unit,frame)))
    return {...from,dx:to.x-from.x,dy:to.y-from.y}
  })
  if(next.some((h,i)=>{
    const old=handles.value[i]
    return !old || h.x!==old.x || h.y!==old.y || h.dx!==old.dx || h.dy!==old.dy
  })) handles.value=next
}
function offset(h:{dx:number,dy:number}){
  const length=Math.max(1,Math.hypot(h.dx,h.dy))
  return {x:48*h.dx/length,y:48*h.dy/length}
}
let drag:{pointer:number,axis:number,x:number,y:number,dx:number,dy:number,initial:Vector3Data}|undefined
function start(ev:PointerEvent,i:number){
  if(ev.button!==0||drag)return
  const h=handles.value[i]!
  if(Math.hypot(h.dx,h.dy)<1)return
  drag={pointer:ev.pointerId,axis:i,x:ev.clientX,y:ev.clientY,dx:h.dx,dy:h.dy,initial:fields(pose(props.draft,props.entity,props.space),props.tool)}
  ;(ev.currentTarget as Element).setPointerCapture(ev.pointerId)
  emit('begin')
}
function move(ev:PointerEvent){
  if(!drag||ev.pointerId!==drag.pointer)return
  const {axis,initial,dx,dy}=drag
  const distance=((ev.clientX-drag.x)*dx+(ev.clientY-drag.y)*dy)/(dx*dx+dy*dy)
  const values:Vector3Data=[...initial]
  let value=initial[axis]!+distance*(props.tool==='Rotate'?90:1)
  const step=increment(props.grid,props.tool)
  if(step)value=Math.round(value/step)*step
  values[axis]=props.tool==='Scale'?Math.max(.001,value):value
  emit('edit',values)
}
function finish(ev:PointerEvent){
  if(drag?.pointer!==ev.pointerId)return
  drag=undefined
  emit('finish')
}
function cancel(){
  if(!drag)return
  drag=undefined
  emit('cancel')
}
function key(ev:KeyboardEvent){if(ev.key==='Escape')cancel()}
let press:{x:number,y:number}|undefined
function pick(ev:PointerEvent){
  if(!press||Math.hypot(ev.clientX-press.x,ev.clientY-press.y)>4)return
  press=undefined
  const rect=canvas.value!.getBoundingClientRect()
  const moving=nodes.get(props.entity.id)!
  const hit=scene.pick(ev.clientX-rect.left,ev.clientY-rect.top,m=>m.isPickable && m.isEnabled() &&
    (!props.surface || (m!==moving&&!m.isDescendantOf(moving))))
  const mesh=hit?.pickedMesh,point=hit?.pickedPoint
  if(!mesh||!point)return
  if(!props.surface){emit('select',mesh.metadata.entityId);return}
  const normal=hit.getNormal(true,false)?.normalize()
  if(!normal)return
  const vertices:Vector3[]=[]
  const ownMeshes=assetOf(props.entity)?moving.getChildMeshes().filter(m=>m.metadata?.entityId===props.entity.id && (m.isEnabled()||m.name.startsWith('COL_'))):[moving]
  for(const part of ownMeshes){
    const positions=part.getVerticesData(VertexBuffer.PositionKind)??[]
    const world=part.computeWorldMatrix(true)
    for(let i=0;i<positions.length;i+=3)vertices.push(Vector3.TransformCoordinates(Vector3.FromArray(positions,i),world))
  }
  if(!vertices.length){emit('error','Wait for the selected asset to finish loading.');return}
  const minimum=vertices.reduce((min,v)=>Math.min(min,Vector3.Dot(v,normal)),Infinity)
  const contacts=vertices.filter(v=>Vector3.Dot(v,normal)-minimum<1e-6)
  const low=contacts.reduce((a,v)=>Vector3.Minimize(a,v),contacts[0]!)
  const high=contacts.reduce((a,v)=>Vector3.Maximize(a,v),contacts[0]!)
  const center=low.add(high).scale(.5)
  const support=center.add(normal.scale(minimum-Vector3.Dot(center,normal)))
  const position=moving.getAbsolutePosition().add(point.subtract(support))
  emit('contact',tuple(position),mesh.metadata.entityId+' / '+mesh.name+' · plane '+tuple(point).map(v=>v.toFixed(6)).join(', ')+' m · normal '+tuple(normal).map(v=>v.toFixed(4)).join(', '))
}
onMounted(()=>{
  try{
    engine=new Engine(canvas.value!,true)
    scene=new Scene(engine)
    scene.useRightHandedSystem=true
    scene.clearColor=Color4.FromHexString('#dce4d9ff')
    camera=new ArcRotateCamera('Editor camera',1.24,1.22,3.6,new Vector3(0,.49,0),scene)
    camera.minZ=.01
    camera.lowerRadiusLimit=.25
    camera.upperRadiusLimit=16
    camera.wheelPrecision=55
    camera.attachControl(canvas.value!,true)
    kitchenLights(scene)
    cache=new ModelCache(scene,read,materialLibrary(scene))
    sync()
    observer=new ResizeObserver(()=>engine.resize())
    observer.observe(canvas.value!)
    engine.runRenderLoop(()=>{if(!props.suspended){scene.render();layout()}})
    window.addEventListener('blur',cancel)
    window.addEventListener('keydown',key)
    ready.value=true
  }catch(error){emit('error',String(error))}
})
defineExpose({cameraState:()=>camera?{alpha:camera.alpha,beta:camera.beta,radius:camera.radius,target:camera.target.asArray()}:null})
watch(()=>props.draft,sync)
onBeforeUnmount(()=>{
  cancel()
  window.removeEventListener('blur',cancel)
  window.removeEventListener('keydown',key)
  observer?.disconnect()
  nodes.clear()
  cache?.dispose()
  scene?.dispose()
  engine?.dispose()
})
</script>
<template>
  <div class="viewport" :data-ready="ready">
    <canvas ref="canvas" aria-label="3D editor viewport" @pointerdown="e=>{press=e.button===0?{x:e.clientX,y:e.clientY}:undefined}" @pointerup="pick"></canvas>
    <template v-if="!surface">
      <svg aria-hidden="true"><line v-for="(h,i) in handles" :key="i" :x1="h.x" :y1="h.y" :x2="h.x+offset(h).x" :y2="h.y+offset(h).y" :stroke="['#aa3939','#37734c','#3463a4'][i]" stroke-width="3"/></svg>
      <button v-for="(h,i) in handles" :key="i" type="button" class="handle" :aria-label="tool+' '+axes[i]+' handle'" :style="{left:h.x+offset(h).x+'px',top:h.y+offset(h).y+'px',background:['#aa3939','#37734c','#3463a4'][i]}" @pointerdown="start($event,i)" @pointermove="move" @pointerup="finish" @pointercancel="cancel" @lostpointercapture="cancel">{{axes[i]}}</button>
    </template>
  </div>
</template>
<style scoped>
.viewport{position:relative;overflow:hidden;border:1px solid #a5b4a1;border-radius:5px;margin:12px 0;background:#dce4d9}.viewport canvas{display:block;width:100%;height:clamp(320px,42vh,540px);touch-action:none}.viewport svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.viewport button.handle{display:grid;place-items:center;position:absolute;transform:translate(-50%,-50%);width:22px;height:22px;padding:0;border-radius:50%;border:1px solid white;font:bold 11px system-ui;color:white;cursor:grab;touch-action:none;user-select:none}
</style>

