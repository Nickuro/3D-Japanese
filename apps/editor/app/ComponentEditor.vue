<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import type {ComponentConfig,WorldEntity,Vector3Data} from '@room/schemas'
import {revisionOf,vocabulary} from './object-validation'
const props=defineProps<{entity:WorldEntity}>()
const emit=defineEmits<{apply:[WorldEntity],error:[string]}>()
const kind=ref<'Hinge'|'Slider'|'Container'|'Vocabulary'>('Hinge')
const node=ref(''),axis=ref(''),pivot=ref(''),min=ref(0),max=ref(0),distance=ref(2.5)
const volumeName=ref('VOLUME_storage'),center=ref('0, 0.1, 0'),size=ref('0.2, 0.2, 0.2')
const asset=computed(()=>revisionOf(props.entity))
const joints=['assetHinge','hinged','sliding']
const candidates=computed(()=>kind.value==='Vocabulary'?vocabulary.concepts.map(c=>c.id):kind.value==='Container'?(props.entity.volumes??[]).map(v=>v.node):kind.value==='Hinge'?['root',...(asset.value?.parts??[]).map(p=>p.node)]:['root'])
function load(){
  const c=props.entity.components.find(c=>kind.value==='Hinge'?['hinged','assetHinge'].includes(c.type):kind.value==='Slider'?c.type==='sliding':kind.value==='Container'?c.type==='container':c.type==='inspectable')
  node.value=c&&'node' in c?c.node:c?.type==='container'?c.volumeNode:c?.type==='inspectable'?c.conceptId:kind.value==='Hinge'?(asset.value?.parts[0]?.node??'root'):candidates.value[0]??''
  axis.value=c&&'axis' in c?c.axis.join(', '):kind.value==='Hinge'?'0, 1, 0':'0, 0, 1'
  pivot.value=c?.type==='hinged'?c.pivot.join(', '):'0, 0, 0'
  min.value=c?.type==='hinged'?c.minAngle:c?.type==='sliding'?c.minDistance:0
  max.value=c?.type==='hinged'?c.maxAngle:c?.type==='sliding'?c.maxDistance:kind.value==='Hinge'?90:.32
  distance.value=c?.type==='inspectable'?c.interactionDistance??2.5:2.5
  const v=props.entity.volumes?.find(v=>v.node===node.value)??props.entity.volumes?.[0]
  volumeName.value=v?.node??'VOLUME_storage';center.value=v?.center.join(', ')??'0, 0.1, 0';size.value=v?.size.join(', ')??'0.2, 0.2, 0.2'
}
watch([()=>props.entity,kind],load,{immediate:true})
function vector(s:string,field:string):Vector3Data{
  const values=s.split(',').map(x=>x.trim()===''?NaN:Number(x))
  if(values.length!==3||!values.every(Number.isFinite))throw Error(props.entity.id+' · '+field+' · Enter three finite coordinates')
  return values as Vector3Data
}
function saveVolume(){
  try{
    const e=structuredClone(props.entity),v={node:volumeName.value,center:vector(center.value,'volumes.center'),size:vector(size.value,'volumes.size')}
    e.volumes=[...(e.volumes??[]).filter(o=>o.node!==v.node),v];emit('apply',e)
  }catch(err){emit('error',String(err))}
}
function apply(){
  try{
    const e=structuredClone(props.entity)
    let component:ComponentConfig
    if(kind.value==='Vocabulary')component={type:'inspectable',conceptId:node.value,interactionDistance:distance.value}
    else if(kind.value==='Container')component={type:'container',volumeNode:node.value}
    else{
      const body=e.components.find(c=>c.type==='rigidBody')
      if(body){body.motionType='dynamic';if(body.mass<=0)body.mass=1}
      else e.components.push({type:'rigidBody',motionType:'dynamic',mass:1,friction:.7,restitution:0})
      e.components=e.components.filter(c=>!joints.includes(c.type))
      if(kind.value==='Hinge'&&node.value!=='root'){
        if(!e.components.some(c=>c.type==='assetPhysics'))e.components.push({type:'assetPhysics'})
        component={type:'assetHinge',node:node.value}
      }else if(kind.value==='Hinge')component={type:'hinged',node:node.value,axis:vector(axis.value,'hinged.axis'),pivot:vector(pivot.value,'hinged.pivot'),minAngle:min.value,maxAngle:max.value}
      else component={type:'sliding',node:node.value,axis:vector(axis.value,'sliding.axis'),minDistance:min.value,maxDistance:max.value}
    }
    e.components=[...e.components.filter(c=>c.type!==component.type),component];emit('apply',e)
  }catch(err){emit('error',String(err))}
}
</script>
<template><section class="component-editor"><h3>Components</h3>
<label>Component type<select v-model="kind" aria-label="Component type"><option>Hinge</option><option>Slider</option><option>Container</option><option>Vocabulary</option></select></label>
<fieldset v-if="kind==='Container'"><legend>Local volume · metres</legend><label>Volume name<input v-model="volumeName"></label><label>Volume center<input v-model="center"></label><label>Volume dimensions<input v-model="size"></label><button @click="saveVolume">Define volume</button></fieldset>
<form @submit.prevent="apply"><label>{{kind==='Vocabulary'?'Concept ID':kind==='Container'?'Volume node':'Joint node'}}<input v-model="node" aria-label="Component reference" list="component-options" required></label><datalist id="component-options"><option v-for="item in candidates" :key="item">{{item}}</option></datalist>
<template v-if="kind==='Slider'||(kind==='Hinge'&&node==='root')"><label>Joint axis<input v-model="axis"></label><label v-if="kind==='Hinge'">Local pivot<input v-model="pivot"></label><label>Minimum ({{kind==='Hinge'?'°':'m'}})<input type="number" step="any" required v-model.number="min"></label><label>Maximum ({{kind==='Hinge'?'°':'m'}})<input type="number" step="any" required v-model.number="max"></label></template>
<small v-else-if="kind==='Hinge'">{{asset?.parts.find(p=>p.node===node)?.limitsDegrees.join(' to ')}}° · limits from pinned part</small>
<label v-if="kind==='Vocabulary'">Interaction distance (m)<input v-model.number="distance" type="number" step="any" required></label><button class="action">Apply component</button></form>
<output data-components>{{JSON.stringify(entity.components)}}</output></section></template>
<style scoped>.component-editor{margin:18px 0}.component-editor label{display:grid;gap:3px}.component-editor fieldset{margin:10px 0}.component-editor output{display:block;font:11px/1.4 monospace;overflow-wrap:anywhere;margin-top:8px}</style>
