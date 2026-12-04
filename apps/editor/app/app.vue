<script setup lang="ts">
import {computed,onMounted,ref,shallowRef,watch} from 'vue'
import {worldSchema,type WorldManifest} from '@room/schemas'

import {commandHistory} from './command-history'
import {canonical} from './draft-file'
import ComponentEditor from './ComponentEditor.vue'
import {validateObjects} from './object-validation'
import type {WorldEntity} from '@room/schemas'
import VocabularyCheck from './VocabularyCheck.vue'
import Construction from './Construction.vue'
import PlayPreview from './PlayPreview.vue'
import DraftFiles from './DraftFiles.vue'
import {emptyStructure,type Structure} from './structure'
import type {EditorDocument} from '@room/schemas'
const building=ref(useRoute().query.draft==='empty')
const structure=shallowRef<Structure|null>(building.value?emptyStructure(useState('construction-world-id',()=>'construction-'+crypto.randomUUID()).value):null)
let revision=structure.value?.revision??1
const epoch=ref(0)
import Viewport from './Viewport.client.vue'
import {axes,edit,fields,increment,pose,type Space,type Tool,type Grid} from './transforms'
import type {Vector3Data} from '@room/schemas'
import {palette} from './palette'
import source from '../../game/public/worlds/tea-study-v1.json'
const scene=shallowRef<WorldManifest>()
const previewActive=ref(false)
const viewport=ref<InstanceType<typeof Viewport>>()
const editorView=()=>({workspace:building.value?'construction':'objects',selection:selectedId.value,
  camera:viewport.value?.cameraState()??null,history:canonical({past:past.value,future:future.value}),
  assetReferences:[...(scene.value?.dependencies??[])].sort((a,b)=>a.id.localeCompare(b.id)||a.version-b.version)})
const selectedId=ref('table')
const parentChoice=ref('')
const diagnostic=ref('')
{
  const initial=worldSchema.parse(source)
  // The starter draft groups the mug under the table at its identity origin.
  initial.entities.find(e=>e.id==='tea-mug')!.parentId='table'
  if(structure.value){
    initial.id=structure.value.worldId;initial.name='Room objects'
    initial.entities=[];initial.dependencies=[]
  }
  scene.value=worldSchema.parse(initial)
}
const selected=computed(()=>scene.value?.entities.find(e=>e.id===selectedId.value))
const rows=computed(()=>{
  const entities=scene.value?.entities??[]
  const result:{id:string,name:string,depth:number}[]=[]
  function visit(parentId:string|undefined,depth:number){
    for(const e of entities.filter(e=>e.parentId===parentId)){
      result.push({id:e.id,name:e.name,depth})
      visit(e.id,depth+1)
    }
  }
  visit(undefined,0)
  return result
})
function select(id:string){
  if(selectedId.value!==id){surface.value=false;contact.value=''}
  selectedId.value=id
  parentChoice.value=selected.value?.parentId??''
  diagnostic.value=''
}
function setParent(){
  if(!scene.value||!selected.value)return
  const next=structuredClone(scene.value)
  const index=next.entities.findIndex(e=>e.id===selectedId.value)
  const entity=next.entities[index]!
  if(parentChoice.value)entity.parentId=parentChoice.value
  else delete entity.parentId
  const parsed=worldSchema.safeParse(next)
  if(!parsed.success){
    const field='entities.'+index+'.parentId'
    const issue=parsed.error.issues.find(i=>i.path.join('.')===field)??parsed.error.issues[0]!
    diagnostic.value=issue.path.join('.')+' · '+issue.message
    parentChoice.value=selected.value.parentId??''
    return
  }
  commit(parsed.data,entity.id)
}
const interactive=ref(false)
onMounted(()=>{interactive.value=true})
const query=ref('')
const activePin=ref('')
const position=ref<[number,number,number]>([0,0,0])
const matches=computed(()=>{
  const term=query.value.trim().toLowerCase()
  return palette.filter(p=>(p.key+' '+p.asset.title+' '+p.concept).toLowerCase().includes(term))
})
const pending=computed(()=>matches.value.find(p=>p.key===activePin.value))
function place(){
  if(!pending.value||!scene.value)return
  const {asset}=pending.value
  const draft=structuredClone(scene.value)
  const pin={id:asset.id,version:asset.version}
  const id=asset.id+'-'+crypto.randomUUID()
  draft.entities.push({id,name:asset.title,asset:pin,enabled:true,tags:[],components:[],
    transform:{position:[...position.value],rotation:[0,0,0,1],scale:[...asset.dimensions]}})
  if(!draft.dependencies.some(d=>d.id===pin.id && d.version===pin.version))draft.dependencies.push(pin)
  const result=worldSchema.safeParse(draft)
  if(!result.success){diagnostic.value=result.error.issues.map(i=>i.path.join('.')+' · '+i.message).join(', ');return}
  commit(result.data,id)
}
type Snapshot={draft:WorldManifest,id:string,structure:Structure|null}
const history=commandHistory<Snapshot>()
const {past,future}=history
let gesture:Snapshot|undefined
const space=ref<Space>('Local'), tool=ref<Tool>('Move'), grid=ref<Grid>('Off')
const surface=ref(false),contact=ref('')
const entry=ref<Vector3Data>([0,0,0])
const snapshot=():Snapshot=>({draft:scene.value!,id:selectedId.value,structure:structure.value})
function restore(s:Snapshot){scene.value=s.draft;structure.value=s.structure;select(s.id);contact.value='';surface.value=false}
function record(before:Snapshot){
  if(before.structure===structure.value&&JSON.stringify(before.draft)===JSON.stringify(scene.value))return
  if(structure.value)structure.value={...structure.value,revision:++revision}
  history.record(before,snapshot())
}
function commit(draft:WorldManifest,id:string){
  const before=snapshot()
  restore({draft,id,structure:structure.value})
  record(before)
}
function changeStructure(next:Structure){
  const before=snapshot()
  structure.value=next
  record(before)
}
function loadDocument(doc:EditorDocument){
  const latest=doc.structure?.worldId===structure.value?.worldId?revision:1
  scene.value=doc.objects
  structure.value=doc.structure
  revision=Math.max(latest,doc.structure?.revision??1)
  building.value=!!doc.structure
  past.value=[];future.value=[];gesture=undefined
  epoch.value++
  select(doc.objects.entities[0]?.id??'')
}
function applyEntity(e:WorldEntity){
  if(!scene.value)return
  try{
    const next=validateObjects({...scene.value,entities:scene.value.entities.map(old=>old.id===e.id?e:old)})
    commit(next,e.id)
  }catch(error){diagnostic.value=error instanceof Error?error.message:String(error)}
}
function undo(){
  if(gesture)return
  const previous=history.undo()
  if(previous)restore(previous)
}
function redo(){
  if(gesture)return
  const next=history.redo()
  if(next)restore(next)
}
function endDrag(){
  if(gesture)record(gesture)
  gesture=undefined
}
function cancelDrag(){
  if(gesture)restore(gesture)
  gesture=undefined
}
function change(values:Vector3Data,frame=space.value,mode=tool.value){
  if(!selected.value||!scene.value)return false
  try{
    const t=edit(scene.value,selected.value,frame,mode,values)
    const before=snapshot(),id=selectedId.value
    const next={...scene.value,entities:scene.value.entities.map(e=>e.id===id?{...e,transform:t}:e)}
    scene.value=worldSchema.parse(next)
    diagnostic.value=''
    contact.value=''
    if(!gesture)record(before)
    return true
  }catch(error){diagnostic.value=error instanceof Error?error.message:String(error);return false}
}
function applyFields(){
  if(!scene.value||!selected.value)return
  const current=fields(pose(scene.value,selected.value,space.value),tool.value)
  const step=increment(grid.value,tool.value)
  const values=entry.value.map((v,i)=>{
    if(v===Number(current[i]!.toFixed(8)))return current[i]!
    if(!Number.isFinite(v)||!step||(tool.value==='Scale'&&v<=0))return v
    const snapped=Math.round(v/step)*step
    return tool.value==='Scale'?Math.max(.001,snapped):snapped
  }) as Vector3Data
  if(values.every((v,i)=>v===current[i]))return
  change(values)
}
function snapTo(position:Vector3Data,detail:string){
  if(change(position,'World','Move')){surface.value=false;contact.value=detail}
}
const world=computed(()=>selected.value&&scene.value?pose(scene.value,selected.value,'World'):undefined)
watch([selected,space,tool],()=>{
  if(selected.value && scene.value)entry.value=fields(pose(scene.value,selected.value,space.value),tool.value).map(v=>Number(v.toFixed(8))) as Vector3Data
},{immediate:true})
const plan=computed(()=>(scene.value?.entities??[]).filter(e=>e.id!=='floor').map(e=>{
  const t=pose(scene.value!,e,'World')
  return {id:e.id,name:e.name,x:t.position[0],z:t.position[2],width:t.scale[0],depth:t.scale[2],angle:-fields(t,'Rotate')[1]}
}))
</script>
<template>
  <main>
    <header><span class="wordmark">Object Study</span><span class="divider"></span><span>World editor</span><a v-if="!building" href="?draft=empty" target="_blank" rel="noopener" style="margin-left:auto;color:inherit">New empty draft</a></header>
    <PlayPreview v-if="scene" :objects="scene" :structure="structure" :view="editorView" @active="previewActive=$event"/>
    <DraftFiles v-if="scene" :objects="scene" :structure="structure" @load="loadDocument"/>
    <nav v-if="structure" class="draft-tabs" aria-label="Draft workspace"><button :aria-pressed="building" @click="building=true">Construction</button><button :aria-pressed="!building" @click="building=false">Objects</button></nav>
    <Construction v-if="structure && scene" v-show="building" :key="epoch" :structure="structure" :objects="scene" :can-undo="!!past.length" :can-redo="!!future.length" @change="changeStructure" @undo="undo" @redo="redo"/>
    <template v-if="!building && scene">
      <div class="heading"><div><p class="eyebrow">Scene draft</p><h1>{{scene.name}}</h1></div><span class="count">{{scene.entities.length}} entities</span></div>
      <div class="workspace">
        <section class="palette">
          <h2>Asset palette</h2>
          <input :disabled="!interactive" v-model="query" aria-label="Search approved revisions" placeholder="Search assets or revisions" type="search" @input="activePin=''">
          <div class="catalog"><button v-for="p in matches" :key="p.key" :data-pin="p.key" :aria-pressed="activePin===p.key" @click="activePin=p.key">
            <img :src="'/swatches/'+p.concept+'.jpg'" alt=""><span>{{p.asset.title}}<small>{{p.key}}</small></span>
          </button><p v-if="!matches.length">No approved revisions match.</p></div>
          <form v-if="pending" class="placement" @submit.prevent="place">
            <fieldset><legend>Placement · metres</legend><label v-for="(axis,i) in ['X','Y','Z']" :key="axis">{{axis}}<input v-model.number="position[i]" type="number" step="any" required></label></fieldset>
            <button type="submit" class="action">Place {{pending.asset.title}}</button>
          </form>
        </section>
        <section class="hierarchy">
          <h2>Scene viewport</h2>
          <div class="tools">
            <label>Transform<select aria-label="Transform" v-model="tool"><option>Move</option><option>Rotate</option><option>Scale</option></select></label>
            <label>Space<select aria-label="Space" v-model="space"><option>Local</option><option>World</option></select></label>
            <label>Grid<select aria-label="Grid" v-model="grid"><option>Off</option><option value="Coarse">Coarse · 0.25 m / 45°</option><option value="Fine">Fine · 0.01 m / 5°</option></select></label>
          </div>
          <div class="tools"><button @click="surface=!surface" :aria-pressed="surface">Snap to surface</button><button :disabled="!past.length" @click="undo">Undo</button><button :disabled="!future.length" @click="redo">Redo</button></div>
          <p v-if="surface">Pick the supporting face in the viewport.</p>
          <ClientOnly><Viewport v-if="selected" ref="viewport" :suspended="previewActive" :draft="scene" :entity="selected" :tool="tool" :space="space" :grid="grid" :surface="surface" @select="select" @begin="gesture=snapshot()" @finish="endDrag" @cancel="cancelDrag" @edit="change" @contact="snapTo" @error="diagnostic=$event"/></ClientOnly>
          <p v-if="contact" role="status">{{contact}}</p>
          <h2>Floor plan</h2><div class="plan" aria-label="Top view of the scene">
            <button v-for="e in plan" :key="e.id" type="button" :aria-label="'Select '+e.id+' in plan'" :title="e.name" :class="{chosen:e.id===selectedId}" :style="{transform:'translate(-50%,-50%) rotate('+e.angle+'deg)',left:(50+e.x/6*100)+'%',top:(50+e.z/5*100)+'%',width:(e.width/6*100)+'%',height:(e.depth/5*100)+'%'}" @click="select(e.id)"></button>
          </div>
          <h2>Scene hierarchy</h2>
          <nav aria-label="Scene hierarchy">
            <button v-for="row in rows" :key="row.id" :aria-pressed="selectedId===row.id" :disabled="!interactive" :data-entity="row.id" :style="{paddingLeft:(14+row.depth*24)+'px'}" @click="select(row.id)">
              <span class="branch" aria-hidden="true">{{row.depth?'└':'◇'}}</span><span>{{row.name}}</span><code>{{row.id}}</code>
            </button>
          </nav>
        </section>
        <aside v-if="selected"><h2>Inspector</h2><div class="details"><h3>{{selected.name}}</h3>
          <dl><dt>Entity ID</dt><dd data-field="id">{{selected.id}}</dd><dt>Asset revision</dt><dd data-field="asset">{{selected.asset.id}}@{{selected.asset.version}}</dd><dt>Local position · m</dt><dd data-field="position">{{selected.transform.position.join(' / ')}}</dd></dl>
          <form class="numeric" @submit.prevent="applyFields">
            <fieldset><legend>{{space}} {{tool}} · {{tool==='Rotate'?'degrees':'metres'}}</legend><label v-for="(axis,i) in axes" :key="axis">{{axis}}<input :aria-label="tool+' '+axis" v-model.number="entry[i]" type="number" step="any" required></label></fieldset>
            <button class="action">Apply transform</button>
          </form>
          <section class="readings"><h4>Transform measurements</h4>
            <div v-for="(t,label) in {Local:selected.transform,World:world}" :key="label"><strong>{{label}}</strong><div v-if="t" :data-pose="label" :data-transform="JSON.stringify(t)"><output v-for="kind in (['Move','Rotate','Scale'] as const)" :key="kind">{{kind}} · {{fields(t,kind).map(v=>Number(v.toFixed(4))).join(' / ')}} {{kind==='Rotate'?'°':'m'}}</output></div></div>
          </section>
          <form @submit.prevent="setParent"><label for="parent">Parent entity</label><select id="parent" v-model="parentChoice"><option value="">Scene root</option><option v-for="e in scene.entities" :key="e.id" :value="e.id">{{e.id}}</option></select>
            <button class="action" :disabled="parentChoice===(selected.parentId??'')" type="submit">Apply parent</button></form>
          <ComponentEditor :entity="selected" @apply="applyEntity" @error="diagnostic=$event"/>
          <p v-if="diagnostic" role="alert">{{diagnostic}}</p>
                  <details><summary>Scene dependencies ({{scene.dependencies.length}})</summary><ul><li v-for="d in scene.dependencies" :key="d.id+'@'+d.version">{{d.id}}@{{d.version}}</li></ul></details>
        </div></aside>
      </div>
    </template>
    <VocabularyCheck/>
  </main>
</template>
<style>
*{box-sizing:border-box}body{margin:0;font:15px/1.5 "Segoe UI",system-ui,sans-serif;color:#23372f;background:#f5f3ec}header{display:flex;align-items:center;gap:20px;padding:17px clamp(20px,4vw,70px);background:#1e3028;color:#f8f5e9}.wordmark,h1,h2,h3{font-family:Georgia,serif;font-weight:normal}.wordmark{font-size:25px}.divider{height:25px;border-left:1px solid #6b7970}.heading,.workspace{margin:0 clamp(20px,4vw,70px)}.heading{padding:35px 0 24px;display:flex;align-items:end;justify-content:space-between}.eyebrow{font-weight:600;letter-spacing:.12em;text-transform:uppercase;font-size:11px;color:#536b59;margin:0}h1{font-size:clamp(36px,5vw,64px);letter-spacing:-.04em;line-height:1.1;margin:6px 0}h2{font-size:24px;margin:0 0 20px}h3{font-size:27px;margin:0 0 16px}.count,dt,label{color:#526259}.workspace{border-top:1px solid #b9c1b4;display:grid;grid-template-columns:minmax(320px,2fr) minmax(240px,1fr);gap:24px;padding:24px 0 50px}button,input,select{font:inherit}button{cursor:pointer}.hierarchy nav{display:grid;gap:3px}.hierarchy button{width:100%;display:flex;align-items:center;gap:10px;text-align:left;padding:11px 14px;background:#fdfcf7;border:1px solid #dedfd3;border-radius:4px;color:inherit}.hierarchy button[aria-pressed=true]{background:#dce8d7;border-color:#86a88a}.hierarchy code{margin-left:auto;color:#53655a;font-size:12px}.branch{color:#587659}.details{background:#fffdf7;border:1px solid #dadbd0;padding:22px;border-radius:5px}dl{margin:0 0 20px}dt,label{font-size:12px;font-weight:600}dd{margin:1px 0 14px;font:14px/1.5 monospace}.details form{display:grid;gap:8px}.action{color:#fff;background:#304e3b;border:0;border-radius:4px;padding:9px 14px}.action:disabled{opacity:.45;cursor:default}input,select{border:1px solid #b5c2b4;background:white;border-radius:4px;padding:8px;color:inherit;min-width:0}[role=alert]{color:#852f28}@media(max-width:740px){.workspace{grid-template-columns:1fr}.heading{padding-top:22px}}
.workspace{grid-template-columns:minmax(200px,1fr) minmax(260px,1.7fr) minmax(230px,1fr)}.palette input[type=search]{width:100%;margin-bottom:12px}.catalog{max-height:51vh;overflow:auto;display:grid;gap:4px}.catalog button{border:1px solid #d7dbcf;border-radius:4px;background:#fffdf7;color:inherit;padding:5px;display:flex;align-items:center;gap:10px;text-align:left}.catalog button[aria-pressed=true]{border-color:#5c8063;background:#e1eadb}.catalog img{width:61px;height:45px;object-fit:cover;border-radius:2px}.catalog small{display:block;color:#53655a;font:11px/1.4 monospace}.placement{margin-top:12px}.placement fieldset{padding:0;border:0;display:flex;gap:5px;margin:0 0 10px}.placement legend{font-size:13px;margin-bottom:5px}.placement label{min-width:0}.placement input{width:100%}.placement button{width:100%}.plan{position:relative;width:100%;aspect-ratio:6/5;border:1px solid #b5c3af;border-radius:4px;margin-bottom:24px;overflow:hidden;background-color:#e4eadc;background-image:linear-gradient(to right,#b4c3ae 1px,transparent 1px),linear-gradient(to bottom,#b4c3ae 1px,transparent 1px);background-size:16.6667% 20%}.hierarchy .plan button{position:absolute;min-width:9px;min-height:9px;transform:translate(-50%,-50%);padding:0;background:#aa906f;border:1px solid #715f49;border-radius:2px}.hierarchy .plan .chosen{outline:2px solid #254c39;outline-offset:2px}.hierarchy nav code{overflow-wrap:anywhere;max-width:52%}dd{overflow-wrap:anywhere}details{font-size:13px;border-top:1px solid #dedfd3;margin-top:16px;padding-top:12px}summary{cursor:pointer}details ul{padding-left:15px;font-family:monospace}@media(max-width:930px){.workspace{grid-template-columns:1fr 1.5fr}.workspace aside{grid-column:1/-1}}@media(max-width:650px){.workspace{grid-template-columns:1fr}.catalog{max-height:220px}}
.tools{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}.tools label{display:grid}.hierarchy .tools button{width:auto;padding:5px 10px}.numeric{margin-bottom:12px}.numeric fieldset{border:0;display:flex;gap:5px;padding:0;margin:0}.numeric label,.numeric input{min-width:0;width:100%}.readings{margin:12px 0}.readings output{display:block;overflow-wrap:anywhere;font:12px/1.5 monospace}.viewport+h2{margin-top:18px}
.draft-tabs{margin:10px 4vw;display:flex;gap:5px}.draft-tabs button{padding:6px 12px;border:1px solid #bac4b2;border-radius:4px}.draft-tabs button[aria-pressed=true]{background:#314e3c;color:white}</style>
