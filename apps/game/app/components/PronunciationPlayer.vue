<script setup lang="ts">
import {onMounted,onBeforeUnmount,ref,shallowRef} from 'vue'
import type {loadEntry} from '../japanese-pack'
import {appPath} from '../app-path'

type Clip={
  id:string; lexemeId:string; senseId:string; packId:string; packVersion:number; version:number
  source:'native'|'tts'; locale:string; status:string; audioUrl:string; sha256:string
  rights:{credit:string;license:string;licenseUrl:string}
}
const props=defineProps<{entry:Awaited<ReturnType<typeof loadEntry>>;locale:string}>()
const baseURL=useRuntimeConfig().app.baseURL
const clips=shallowRef<Clip[]>([])
const selected=shallowRef<Clip>()
const status=ref<'loading'|'unavailable'|'ready'|'playing'|'ended'|'error'>('loading')
const host=ref<HTMLElement>()
const volume=ref(1),speed=ref(1)
let current:HTMLAudioElement|undefined
let catalogRequest:AbortController|undefined
let disposed=false

function stop(){
  const media=current
  current=undefined
  if(!media)return
  media.pause()
  media.removeAttribute('src')
  media.load()
  media.remove()
}
async function loadCatalog(){
  catalogRequest?.abort()
  const request=new AbortController()
  catalogRequest=request
  status.value='loading'
  try {
    const response=await fetch(appPath(baseURL,'/pronunciation/catalog.json'),{signal:request.signal,cache:'no-cache'})
    if(!response.ok)throw Error('Catalog HTTP '+response.status)
    const catalog=await response.json()
    if(disposed || request.signal.aborted)return
    if(catalog.schemaVersion!==1 || !Array.isArray(catalog.pronunciations))throw Error('Invalid catalog')
    const entry=props.entry
    clips.value=(catalog.pronunciations as Clip[]).filter(c=>c.status==='verified' &&
      c.lexemeId===entry.lexeme.id && c.senseId===entry.sense.id && c.packId===entry.pack &&
      c.packVersion===entry.version && c.locale===props.locale && ['native','tts'].includes(c.source) &&
      /^[0-9a-f]{64}$/.test(c.sha256) && c.audioUrl==='/pronunciation/'+c.sha256+'.wav')
      .sort((a,b)=>Number(b.source==='native')-Number(a.source==='native') || b.version-a.version || a.id.localeCompare(b.id))
    selected.value=clips.value[0]
    status.value=selected.value?'ready':'unavailable'
  }catch{
    if(!disposed && !request.signal.aborted)status.value='error'
  }
}
function play(index=0){
  stop()
  const clip=clips.value[index]
  if(!clip || disposed)return
  selected.value=clip
  const media=new Audio()
  current=media
  host.value?.replaceChildren(media)
  media.volume=volume.value
  media.playbackRate=speed.value
  media.onended=()=>{if(current===media)status.value='ended'}
  function failed(allowFallback:boolean){
    if(current!==media)return
    stop()
    if(allowFallback && clips.value[index+1])play(index+1)
    else status.value='error'
  }
  media.onerror=()=>failed(true)
  status.value='loading'
  media.src=appPath(baseURL,clip.audioUrl)
  void media.play().then(()=>{
    if(current===media)status.value='playing'
  },error=>failed(error?.name!=='NotAllowedError'))
}
function activate(){
  if(!clips.value.length){void loadCatalog();return}
  play(status.value==='error'?0:Math.max(0,clips.value.indexOf(selected.value!)))
}
function repeatKey(event:KeyboardEvent){
  if(event.code==='KeyQ' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey && clips.value.length){
    event.preventDefault()
    activate()
  }
}
function adjust(){if(current){current.volume=volume.value;current.playbackRate=speed.value}}
onMounted(()=>{window.addEventListener('keydown',repeatKey);void loadCatalog()})
onBeforeUnmount(()=>{
  disposed=true
  catalogRequest?.abort()
  stop()
  window.removeEventListener('keydown',repeatKey)
})
</script>
<template>
  <section class="pronunciation" aria-label="Pronunciation">
    <span ref="host" hidden></span>
    <p v-if="status==='unavailable'">Pronunciation unavailable.</p>
    <p v-else-if="status==='error'" role="alert">Pronunciation could not be loaded or played.</p>
    <template v-if="selected">
      <p>{{selected.source==='native'?'Native recording':'Synthesized voice'}} · {{locale}}</p>
      <label>Speed <select v-model.number="speed" @change="adjust"><option :value="0.75">0.75×</option><option :value="1">1×</option><option :value="1.25">1.25×</option></select></label>
      <label>Volume <input v-model.number="volume" type="range" min="0" max="1" step=".1" @input="adjust"></label>
      <details><summary>Audio credit</summary>{{selected.rights.credit}} · <a :href="selected.rights.licenseUrl">{{selected.rights.license}}</a></details>
    </template>
    <button v-if="selected || status==='error'" @click="activate">{{status==='error'?'Retry pronunciation':status==='playing'||status==='ended'?'Repeat pronunciation':'Play pronunciation'}}</button>
  </section>
</template>
<style scoped>
.pronunciation{margin:.8rem 0}.pronunciation label,.pronunciation details{font-size:.85rem;margin-right:.6rem}.pronunciation input{width:5rem;vertical-align:middle}.pronunciation details{margin:.4rem 0}.pronunciation a{color:inherit}
</style>
