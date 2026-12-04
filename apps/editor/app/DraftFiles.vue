<script setup lang="ts">
import {ref} from 'vue'
import type {EditorDocument,WorldManifest} from '@room/schemas'
import type {Structure} from './structure'
import {documentFor,encodeDraft,decodeDraft} from './draft-file'
const props=defineProps<{structure:Structure|null,objects:WorldManifest}>()
const emit=defineEmits<{load:[value:EditorDocument]}>()
const status=ref(''),working=ref(false)
async function save(){
  working.value=true
  try{
    const draft=documentFor(props.structure,props.objects),text=await encodeDraft(draft)
    const url=URL.createObjectURL(new Blob([text],{type:'application/json'}))
    const a=document.createElement('a');a.download=(draft.structure?.worldId??draft.objects.id)+'.draft.json';a.href=url;a.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000);status.value='Draft exported'
  }catch(e){status.value=String(e)}finally{working.value=false}
}
async function load(event:Event){
  const input=event.target as HTMLInputElement,file=input.files?.[0]
  if(!file)return
  working.value=true
  try{const result=await decodeDraft(await file.text());emit('load',result);status.value='Loaded '+file.name}
  catch(e){status.value='Load rejected · '+(e instanceof Error?e.message:String(e))}
  finally{working.value=false;input.value=''}
}
</script>
<template><div class="files"><button type="button" :disabled="working" @click="save">Save draft</button><label>Load draft<input type="file" accept=".json,application/json" aria-label="Load draft" :disabled="working" @change="load"></label><output aria-live="polite" data-file-status>{{status}}</output></div></template>
<style scoped>.files{display:flex;align-items:center;gap:14px;margin:12px 4vw}.files input{margin-left:6px;max-width:220px}.files output{overflow-wrap:anywhere;white-space:pre-line}.files button{border:1px solid #acb9aa;border-radius:4px;padding:6px 12px;background:white}</style>
