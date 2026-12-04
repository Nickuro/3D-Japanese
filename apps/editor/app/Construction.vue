<script setup lang="ts">
import {computed,onMounted,ref,watch} from 'vue'
import type {WorldManifest} from '@room/schemas'
import {composeWorld} from './draft-file'
import {corners,sides,span,type Structure,type Opening,type Surface} from './structure'
import {useGameTransfer} from './game-transfer'
const openGame=useGameTransfer(useRuntimeConfig().public.gameUrl)
const ready=ref(false)
onMounted(()=>{ready.value=true})
const props=defineProps<{structure:Structure,objects:WorldManifest,canUndo:boolean,canRedo:boolean}>()
const emit=defineEmits<{change:[Structure],undo:[],redo:[]}>()
const draft=computed(()=>props.structure)
const world=computed(()=>composeWorld(draft.value,props.objects))
const error=ref(''),mode=ref<'Floor'|'Wall'|'Ceiling'>('Floor'),side=ref(0),selected=ref('')
const plan=ref<SVGSVGElement>()
type Point=[number,number]
const gesture=ref<{start:Point,end:Point,pointer:number}|null>(null)
const floor=computed(()=>draft.value.floor)
const points=computed(()=>floor.value?corners(floor.value):[])
const wall=computed(()=>draft.value.walls.find(w=>w.from===side.value))
const active=computed(()=>wall.value?.openings.find(a=>a.id===selected.value))
const size=ref({x:0,z:0,width:4,depth:4,elevation:0,thickness:.15,tile:.5,material:'tile' as Surface})
const shell=ref({height:2.6,thickness:.15,cap:.15})
const hole=ref({kind:'Door' as Opening['kind'],offset:.5,width:1,sill:0,height:2.1})
const floorKeys=['x','z','width','depth','elevation','thickness','tile'] as const
const holeKeys=['offset','width','sill','height'] as const
watch(draft,d=>{
  if(d.floor)size.value={...d.floor}
  shell.value={height:d.height,thickness:d.thickness,cap:d.ceiling?.thickness??.15}
},{immediate:true})
watch(active,a=>{if(a)hole.value={...a};else selected.value=''})
function apply(update:(d:Structure)=>void){
  try{
    const next=structuredClone(draft.value)
    update(next)
    composeWorld(next,props.objects)
    error.value=''
    if(JSON.stringify(next)!==JSON.stringify(draft.value)){
      emit('change',next)
    }
    return true
  }catch(e){error.value=e instanceof Error?e.message:String(e);return false}
}
function travel(direction:'undo'|'redo'){
  if(direction==='undo')emit('undo');else emit('redo')
  gesture.value=null;error.value=''
}
function point(e:PointerEvent):Point{
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(plan.value!.getScreenCTM()!.inverse())
  return [Math.round(p.x*4)/4,Math.round(p.y*4)/4]
}
function nearest(p:Point){
  return points.value.findIndex(c=>Math.hypot(c[0]-p[0],c[1]-p[1])<=.38)
}
function down(e:PointerEvent){
  if(e.button!==0||gesture.value)return
  let start=point(e)
  error.value=''
  if(mode.value==='Floor'&&floor.value){
    const i=nearest(start)
    if(i<0){error.value='Floor resize must start at a corner.';return}
    const opposite=points.value[(i+2)%4]!
    gesture.value={pointer:e.pointerId,start:opposite,end:start}
  }else gesture.value={pointer:e.pointerId,start,end:start}
  plan.value!.setPointerCapture(e.pointerId)
}
function finish(e:PointerEvent){
  const drag=gesture.value
  if(!drag||e.pointerId!==drag.pointer)return
  const start=drag.start,end=point(e)
  gesture.value=null
  if(mode.value==='Floor'){
    apply(d=>{d.floor={...size.value,id:d.floor?.id??'floor',x:Math.min(start[0],end[0]),z:Math.min(start[1],end[1]),
      width:Math.abs(end[0]-start[0]),depth:Math.abs(end[1]-start[1])}})
  }else if(mode.value==='Wall'){
    const a=nearest(start),b=nearest(end)
    if(a<0||b<0||(Math.abs(a-b)!==1&&Math.abs(a-b)!==3)){error.value='Wall endpoints must join adjacent footprint corners.';return}
    const index=(a+1)%4===b?a:b
    side.value=index;selected.value=''
    apply(d=>{
      if(!d.walls.some(w=>w.from===index))d.walls.push({id:'wall-'+sides[index]!.toLowerCase(),from:index,to:(index+1)%4,openings:[],material:'plaster'})
    })
  }else{
    const f=floor.value
    if(!f||end[0]<f.x||end[0]>f.x+f.width||end[1]<f.z||end[1]>f.z+f.depth){error.value='Pick a point inside the floor footprint.';return}
    apply(d=>{d.ceiling={id:'ceiling',thickness:shell.value.cap,material:'plaster'}})
  }
}
function editFloor(){apply(d=>{Object.assign(d.floor!,size.value)})}
function editShell(){apply(d=>{
  d.height=shell.value.height;d.thickness=shell.value.thickness
  if(d.ceiling)d.ceiling.thickness=shell.value.cap
})}
function newOpening(kind:Opening['kind']){
  selected.value=''
  hole.value={kind,offset:.5,width:kind==='Door'?1:.9,sill:kind==='Door'?0:.9,height:kind==='Door'?2.1:.8}
}
function saveOpening(){
  const id=active.value?.id??crypto.randomUUID()
  if(apply(d=>{
    const w=d.walls.find(w=>w.from===side.value)!
    const a={...hole.value,id}
    const index=w.openings.findIndex(o=>o.id===id)
    if(index<0)w.openings.push(a)
    else w.openings[index]=a
  }))selected.value=id
}
const view=computed(()=>{
  const f=floor.value
  const x=Math.min(-4,(f?.x??0)-1),z=Math.min(-3,(f?.z??0)-1)
  return [x,z,Math.max(4,(f?.x??0)+(f?.width??0)+1)-x,Math.max(3,(f?.z??0)+(f?.depth??0)+1)-z].join(' ')
})
function enter(){
  try{
    if(!floor.value || Math.min(floor.value.width,floor.value.depth)<=.6)throw Error('Floor width and depth must clear the 0.6 m player capsule.')
    if(draft.value.ceiling&&draft.value.height<1.78)throw Error('Wall height must leave 1.78 m of spawn clearance under the ceiling.')
    openGame(world.value);error.value=''}catch(e){error.value=String(e)}
}
</script>
<template>
<div class="construction" :data-ready="ready">
  <div class="title"><div><p class="eyebrow">Construction draft</p><h1>Room structure</h1></div><div class="controls">
    <button :disabled="!canUndo" @click="travel('undo')">Undo</button><button :disabled="!canRedo" @click="travel('redo')">Redo</button>
    <button class="action" :disabled="!floor" @click="enter">Open shell in game</button></div></div>
  <div class="build-grid">
    <section><h2>Construction plan</h2>
      <div class="controls"><button v-for="t in (['Floor','Wall','Ceiling'] as const)" :key="t" :aria-pressed="mode===t" :disabled="t==='Wall'?!floor:t==='Ceiling'&&draft.walls.length<4" @click="mode=t;error=''">{{t}}</button></div>
      <p>{{mode==='Floor'?(floor?'Drag a corner to resize the floor.':'Drag between opposite floor corners.') : mode==='Wall'?'Drag between adjacent corners to draw or select a wall.':'Click inside the footprint to cover it with a ceiling.'}}</p>
      <svg ref="plan" aria-label="Construction drawing plane" class="drawing" :viewBox="view" @pointerdown="down" @pointermove="e=>{if(gesture?.pointer===e.pointerId)gesture.end=point(e)}" @pointerup="finish" @pointercancel="gesture=null" @lostpointercapture="gesture=null">
        <defs><pattern id="build-grid" patternUnits="userSpaceOnUse" width=".25" height=".25"><path d="M .25 0 H 0 V .25" fill="none" stroke="#c7d1c1" stroke-width=".013"/></pattern>
          <pattern v-if="floor" id="build-tile" patternUnits="userSpaceOnUse" :width="floor.tile" :height="floor.tile"><rect :width="floor.tile" :height="floor.tile" fill="#e6dfc7" stroke="#b2ae96" stroke-width=".018"/></pattern></defs>
        <rect x="-10000" y="-10000" width="20000" height="20000" fill="url(#build-grid)"/>
        <rect v-if="floor" :x="floor.x" :y="floor.z" :width="floor.width" :height="floor.depth" :fill="floor.material==='tile'?'url(#build-tile)':'#e0d4bf'" stroke="#657761" stroke-width=".025"/>
        <rect v-if="draft.ceiling&&floor" :x="floor.x+.05" :y="floor.z+.05" :width="Math.max(0,floor.width-.1)" :height="Math.max(0,floor.depth-.1)" fill="none" stroke="#7489a4" stroke-width=".035" stroke-dasharray=".12 .07"/>
        <line v-for="w in draft.walls" :key="w.id" :x1="points[w.from]![0]" :y1="points[w.from]![1]" :x2="points[w.to]![0]" :y2="points[w.to]![1]" :stroke="side===w.from?'#ab633a':'#405946'" :stroke-width="draft.thickness"/>
        <circle v-for="(p,i) in points" :key="i" :cx="p[0]" :cy="p[1]" r=".08" fill="#fffaf0" stroke="#405946" stroke-width=".03"/>
        <text v-if="floor" :x="floor.x+floor.width/2" :y="floor.z+floor.depth/2" text-anchor="middle" font-size=".19" fill="#364638">{{floor.width}} × {{floor.depth}} m</text>
        <rect v-if="gesture&&mode==='Floor'" :x="Math.min(gesture.start[0],gesture.end[0])" :y="Math.min(gesture.start[1],gesture.end[1])" :width="Math.abs(gesture.end[0]-gesture.start[0])" :height="Math.abs(gesture.end[1]-gesture.start[1])" fill="#3b785739" stroke="#406b52" stroke-width=".035"/>
        <line v-if="gesture&&mode==='Wall'" :x1="gesture.start[0]" :y1="gesture.start[1]" :x2="gesture.end[0]" :y2="gesture.end[1]" stroke="#a45d39" stroke-width=".07"/>
      </svg>
      <p class="measure">{{floor?'1 floor':'Empty draft'}} · {{draft.walls.length}} walls · {{draft.ceiling?'1 ceiling':'0 ceilings'}} · {{world.entities.length}} compiled solids</p>
      <template v-if="wall&&floor"><h2>{{sides[side]}} wall elevation</h2>
        <svg class="elevation" aria-label="Wall elevation" :viewBox="'-.15 -.15 '+(span(floor,wall)+.3)+' '+(draft.height+.3)">
          <rect :width="span(floor,wall)" :height="draft.height" fill="#bfad90"/>
          <rect v-for="o in wall.openings" :key="o.id" :x="o.offset" :y="draft.height-o.sill-o.height" :width="o.width" :height="o.height" fill="#f5f3ec" :stroke="o.id===selected?'#925b3d':'#606f67'" stroke-width=".025" @click="selected=o.id"/>
        </svg>
      </template>
    </section>
    <aside><h2>Dimensions</h2>
      <p v-if="!floor">Draw a floor to set its dimensions.</p>
      <template v-else>
      <form @submit.prevent="editFloor"><fieldset><legend>Floor · metres</legend>
        <label v-for="k in floorKeys" :key="k">{{k==='tile'?'Tile repeat':k}}<input :aria-label="'Floor '+k" type="number" step="any" required v-model.number="size[k]"></label>
        <label>Material<select v-model="size.material"><option>tile</option><option>plaster</option></select></label>
      </fieldset><button>Apply floor</button></form>
      <form v-if="draft.walls.length" @submit.prevent="editShell"><fieldset><legend>Shell · metres</legend>
        <label>Wall height<input aria-label="Wall height" v-model.number="shell.height" type="number" step="any" required></label>
        <label>Wall thickness<input aria-label="Wall thickness" v-model.number="shell.thickness" type="number" step="any" required></label>
        <label v-if="draft.ceiling">Ceiling thickness<input aria-label="Ceiling thickness" v-model.number="shell.cap" type="number" step="any" required></label>
      </fieldset><button>Apply shell</button></form>
      <section v-if="draft.walls.length"><h3>Openings</h3>
        <label>Wall<select aria-label="Opening wall" v-model.number="side" @change="selected=''"><option v-for="w in draft.walls" :key="w.id" :value="w.from">{{sides[w.from]}}</option></select></label>
        <div v-if="wall" class="controls"><button v-for="(o,i) in wall.openings" :key="o.id" :aria-pressed="selected===o.id" @click="selected=o.id">{{o.kind}} {{i+1}}</button>
          <button @click="newOpening('Door')">New door</button><button @click="newOpening('Window')">New window</button></div>
        <form v-if="wall" @submit.prevent="saveOpening"><fieldset><legend>{{hole.kind}} · metres</legend>
          <label v-for="k in holeKeys" :key="k">{{k}}<input :aria-label="'Opening '+k" type="number" step="any" required v-model.number="hole[k]"></label>
        </fieldset><button>{{active?'Apply opening':'Insert opening'}}</button></form>
      </section></template>
      <p v-if="error" role="alert">{{error}}</p>
    </aside>
  </div>
  <details><summary>Compiled geometry and draft parameters</summary><pre data-record="draft">{{JSON.stringify(draft,null,2)}}</pre><pre data-record="world">{{JSON.stringify(world,null,2)}}</pre></details>
</div>
</template>
<style scoped>
.construction{max-width:1360px;margin:auto;padding:28px 4vw 48px}.title,.controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.title{justify-content:space-between;margin-bottom:24px}.build-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(270px,1fr);gap:32px;border-top:1px solid #b8c2b3;padding-top:20px}.build-grid h2{margin-bottom:10px}.controls button,form button{border:1px solid #b6c1b1;padding:6px 13px;border-radius:4px;background:#fffdf7}.controls .action,.controls button[aria-pressed=true]{background:#314e3c;color:white}.controls button:disabled{opacity:.45}.drawing,.elevation{width:100%;display:block;background:#edf0e5;border:1px solid #b6c2ae;border-radius:5px}.drawing{height:360px;touch-action:none;cursor:crosshair}.elevation{max-height:185px}.measure{color:#586957}.construction form{margin:0 0 16px}.construction fieldset{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 9px;margin:0 0 7px;border:1px solid #c6cebd;border-radius:4px}.construction label{display:grid;text-transform:capitalize}.construction input,.construction select{width:100%;padding:5px}.construction aside .controls{margin:8px 0}.construction pre{max-height:220px;overflow:auto}.construction legend{font-weight:600;color:#354d3d}.construction h3{font-size:23px;margin:8px 0}.construction button:disabled{cursor:default}@media(max-width:750px){.build-grid{grid-template-columns:1fr}}
</style>
