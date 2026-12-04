<script setup lang="ts">
import { nextTick,onBeforeUnmount,onMounted,ref,reactive,shallowReactive } from 'vue'
import { defaults, type Bindings } from '@room/interaction'
import { workshop,type PreviewTestHooks,type InspectionTarget } from '../workshop'
import { loadEntry } from '../japanese-pack'
import { readDiscoveries,saveDiscovery,type Discovery } from '../guest-study'
const inspection = ref<InspectionTarget>()
const entry = ref<Awaited<ReturnType<typeof loadEntry>>>()
const lookupError = ref('')
const discoveries = reactive(new Map<string, Awaited<ReturnType<typeof loadEntry>>>())
const unsaved = shallowReactive(new Map<string, Discovery>())
const readError = ref('')
const retrying = ref(false)
function discoveryKey(word:Discovery['entry']){
  return JSON.stringify([word.lexeme.language, word.lexeme.id])
}
async function restoreDiscoveries(){
  try {
    for (const record of await readDiscoveries()) {
      discoveries.set(discoveryKey(record.entry), record.entry)
    }
    readError.value = ''
  } catch(cause) {
    readError.value = 'Could not load saved discoveries. ' + String(cause)
  }
}
async function persist(record:Discovery){
  const key = discoveryKey(record.entry)
  try {
    const committed = await saveDiscovery(record)
    discoveries.set(key, committed.entry)
    unsaved.delete(key)
  } catch {
    unsaved.set(key, record)
  }
}
async function retrySaves(){
  if(retrying.value)return
  retrying.value = true
  try {
    for(const record of unsaved.values())await persist(record)
  } finally { retrying.value = false }
}
const showReading = ref(true)
const showTranslation = ref(true)
const closeButton = ref<HTMLButtonElement>()
let lookupGeneration = 0
async function inspect(target:InspectionTarget){
  const generation = ++lookupGeneration
  inspection.value = target
  entry.value = undefined
  lookupError.value = ''
  await nextTick()
  closeButton.value?.focus()
  try {
    const result = await loadEntry(target.conceptId, construction ? 3 : 2, baseURL)
    if(generation !== lookupGeneration)return
    const key = discoveryKey(result)
    if (!discoveries.has(key)) {
      discoveries.set(key, result)
      await persist({schemaVersion:1, discoveredAt:new Date().toISOString(), entry:result})
    }
    if(generation === lookupGeneration)entry.value = result
  } catch(cause) {
    if(generation === lookupGeneration)lookupError.value = String(cause)
  }
}
function closeInspection(){
  ++lookupGeneration
  inspection.value = undefined
  void enter()
}
const prototype=useRoute().query.prototype
const worldPin=useRoute().query.world
const construction=!!useRoute().query.structure
const roomTitle=construction?'Construction study':String(worldPin).startsWith('tea-study@')?'Tea study':typeof prototype==='string'?prototype.replaceAll('_',' '):'The workshop'
const embedded=construction && useRoute().query.play==='1' && window.parent!==window
const token=useRoute().query.structure
const editorOrigin=String(useRoute().query.editor??'')
const previewTestFault=import.meta.dev&&embedded?String(useRoute().query['preview-test']??''):''
const baseURL=useRuntimeConfig().app.baseURL
type RuntimeResources=ReturnType<ReturnType<typeof workshop>['resources']>
type PreviewResources=RuntimeResources&{previewMessageListeners:number}
let baseline:PreviewResources|undefined
let loading:Promise<void>|undefined,exiting=false
let testCancelled=false,messageListenerInstalled=false
let releaseInitialization!:()=>void
const initializationGate=new Promise<void>(resolve=>{releaseInitialization=resolve})
const previewTest:PreviewTestHooks|undefined=import.meta.dev&&embedded?{
  beforeInitialize:async()=>{
    if(previewTestFault==='interrupt-initialize'){
      post('play-test-checkpoint',{name:'runtime-initializing'})
      await initializationGate
    }
  },
  cancelled:()=>testCancelled,
  failInitialization:previewTestFault==='initialize-failure',
  failWorldLoad:previewTestFault==='load-failure'
}:undefined
function post(type:string,data:Record<string,unknown>={}){
  if(embedded)window.parent.postMessage({type,token,...data},editorOrigin)
}
function observed(resources:RuntimeResources|undefined):PreviewResources|undefined{
  return resources?{...resources,previewMessageListeners:Number(messageListenerInstalled)}:undefined
}
async function exitPlay(message=''){
  if(exiting)return
  exiting=true
  try{await loading}catch{/* A failed load is disposed through the same path. */}
  const live=observed(app?.resources())
  app?.dispose()
  if(messageListenerInstalled){window.removeEventListener('message',requestExit);messageListenerInstalled=false}
  const result={baseline,live,after:observed(app?.resources()),
    runtimeDisposal:app?'confirmed by GameRuntime.dispose and zero resource counters':'runtime was never created',
    error:message}
  if(import.meta.dev&&previewTestFault==='disposal-ack-timeout'){
    post('play-disposal-observed',{resources:result})
    return
  }
  post('play-exited',result)
}
function requestExit(event:MessageEvent){
  if(embedded&&event.source===window.parent&&event.origin===editorOrigin&&event.data?.token===token&&event.data.type==='play-exit'){
    if(import.meta.dev&&previewTestFault==='unresponsive-child'){
      post('play-test-checkpoint',{name:'exit-ignored'})
      return
    }
    testCancelled=true
    if(previewTestFault==='interrupt-initialize')releaseInitialization()
    void exitPlay(previewTestFault==='interrupt-initialize'
      ?'Preview initialization was interrupted. The editor draft is unchanged; try Play again.'
      :'')
  }
}
const quality=ref('High')
const canvas=ref<HTMLCanvasElement>()
const mode=ref('loading'), error=ref(''), target=ref(''), settings=ref(false)
const bindings=reactive<Bindings>({...defaults})
let app:ReturnType<typeof workshop>|undefined
const huntWord=ref<Discovery['entry']>()
const huntMessage=ref('')
const attempts=ref(0)
function endHunt(){
  huntWord.value=undefined
  huntMessage.value=''
  app?.setHuntSelection()
}
function selectAnswer(conceptId?:string){
  const word=huntWord.value
  if(!word)return false
  if(!conceptId){
    huntMessage.value='Aim at a reachable vocabulary object and select it.'
    return false
  }
  attempts.value++
  if(conceptId!==word.concept.id){
    huntMessage.value='Try again. That object does not match the prompt.'
    return false
  }
  endHunt()
  huntMessage.value=`Hunt complete! ${word.lexeme.writtenForm} · ${attempts.value} ${attempts.value===1?'selection':'selections'}.`
  return true
}
function startHunt(){
  if(!app)return
  const reachable=app.reachableConcepts()
  const pool=[...discoveries.values()].filter(word=>word.lexeme.language==='ja' && reachable.has(word.concept.id))
  if(!pool.length){
    huntMessage.value='No discovered words are within reach. Explore, inspect an object, or move closer and try again.'
    return
  }
  huntWord.value=pool[Math.floor(Math.random()*pool.length)]
  attempts.value=0
  huntMessage.value=''
  app.setHuntSelection(selectAnswer)
  void enter()
}
async function boot(){
  mode.value='loading';error.value=''
  try{
    if(!app){
      if(!embedded)await restoreDiscoveries()
      await nextTick();if(!canvas.value)throw Error('Canvas unavailable');app=workshop(canvas.value,bindings,m=>mode.value=m,t=>target.value=t,previewTest,embedded?undefined:inspect,baseURL)
    }
    baseline=observed(app.resources())
    loading=app.load()
    await loading
    if(!exiting){
      if(embedded)await enter()
      if(import.meta.dev&&previewTestFault==='handshake-timeout')post('play-test-checkpoint',{name:'ready-suppressed'})
      else post('play-ready',{baseline:observed(baseline),live:observed(app.resources())})
    }
  }catch(e){
    mode.value='error'
    const detail=e instanceof Error?e.message:String(e)
    error.value=detail
    if(embedded)await exitPlay(detail)
  }
}
async function enter(){try{settings.value=false;if(!huntWord.value)huntMessage.value='';await app?.enter()}catch(e){error.value=String(e)}}
function remap(action:keyof Bindings,e:KeyboardEvent){
  e.preventDefault()
  if(e.code==='Escape')return
  const old=bindings[action]
  const duplicate=(Object.keys(bindings) as (keyof Bindings)[]).find(k=>bindings[k]===e.code)
  if(duplicate)bindings[duplicate]=old
  bindings[action]=e.code
}
onMounted(()=>{
  if(embedded){window.addEventListener('message',requestExit);messageListenerInstalled=true}
  void boot()
})
onBeforeUnmount(()=>{
  ++lookupGeneration
  if(messageListenerInstalled)window.removeEventListener('message',requestExit)
  app?.dispose()
})
</script>
<template><main class="workshop">
<header><span class="brand"><i>◈</i> Object Study</span><span class="trail">Studio <b>/</b> Physics sandbox</span><NuxtLink v-if="!embedded" to="/materials" style="color:#e4d9c5">Material study</NuxtLink><NuxtLink v-if="!embedded" to="/study" style="color:#e4d9c5">Japanese study</NuxtLink><a v-if="!embedded" :href="`${baseURL}${worldPin ? '' : '?world=tea-study@2'}`" style="color:#e4d9c5">{{worldPin ? 'Workshop' : 'Tea study'}}</a><span class="live"><i></i> Development fixture</span></header>
<section class="viewport"><canvas tabindex="0" ref="canvas" aria-label="Workshop sandbox"></canvas>
<div class="room-label"><small>FIXTURE ROOM</small><strong>{{roomTitle}}</strong></div>
<section v-if="huntWord || huntMessage" class="hunt" aria-label="Vocabulary hunt">
  <template v-if="huntWord">
    <strong>Find <span lang="ja">{{huntWord.lexeme.writtenForm}}</span></strong>
    <p><span lang="ja">{{huntWord.lexeme.reading}}</span> · {{huntWord.gloss}}</p>
    <p>Point at an object and press {{bindings.use.replace('Key','')}} or click to select.</p>
  </template>
  <p v-if="huntMessage" role="status">{{huntMessage}}</p>
</section>
<div v-if="(mode==='playing'||mode==='drag')" class="aim" aria-hidden="true"></div>
<div v-if="(mode==='playing'||mode==='drag') && target" class="target">{{target}}</div>
<button v-if="embedded&&mode==='drag'" class="lock-control" @click="enter">Enable pointer lock</button>
<aside v-if="mode==='inspecting' && inspection" class="panel" aria-label="Object inspection" @keydown.esc.prevent="closeInspection">
<small>{{inspection.held?'Held object':'Aimed object'}} · {{inspection.id}}</small>
<template v-if="entry">
<h1 lang="ja">{{entry.lexeme.writtenForm}}</h1>
<p lang="ja">{{entry.lexeme.reading}}</p>
<p>{{entry.gloss}}</p><p>{{entry.lexeme.partOfSpeech}} · {{entry.concept.category}}</p>
<PronunciationPlayer :key="inspection.id" :entry="entry" locale="ja-JP" />
</template>
<p v-else-if="lookupError" role="alert">Entry unavailable. {{lookupError}}</p>
<p v-else role="status">Loading Japanese entry…</p>
<button v-if="lookupError" @click="inspect(inspection)">Retry lookup</button>
<button ref="closeButton" class="primary" @click="closeInspection">Close inspection</button>
</aside>
<aside v-else-if="mode!=='playing' && mode!=='drag'" class="panel">
<small>PHYSICS SANDBOX</small>
<h1>{{mode==='error'?'Workshop unavailable':mode==='loading'?'Opening workshop…':mode==='journal'?'Journal':mode==='paused'?'Paused':roomTitle}}</h1>
<p v-if="mode==='ready'">{{construction?'Walk through the authored shell and inspect its openings.':worldPin?'Explore the tea table and pick up the mug.':prototype?'Review the prototype under kitchen lighting and test its physical behavior.':'Explore the room. Pick up the ceramics, open the cabinet and pull out the drawer.'}}</p>
<section v-if="mode==='journal'" aria-label="Vocabulary journal">
  <p v-if="!discoveries.size">Inspect an object to add your first word.</p>
  <template v-else>
    <div class="journal-options">
      <label><input v-model="showReading" type="checkbox"> Show reading</label>
      <label><input v-model="showTranslation" type="checkbox"> Show translation</label>
    </div>
    <ul class="journal-entries" aria-label="Discovered words">
      <li v-for="[key, word] in discoveries" :key="key">
        <strong :lang="word.lexeme.language">{{word.lexeme.writtenForm}}</strong>
        <span v-if="showReading && word.lexeme.reading" :lang="word.lexeme.language">{{word.lexeme.reading}}</span>
        <span v-if="showTranslation" lang="en">{{word.gloss}}</span>
      </li>
    </ul>
  </template>
</section>
<p role="status" class="status">{{error || (mode==='ready'?'Workshop ready':'')}}</p>
<label v-if="settings" class="quality">Render quality <select v-model="quality" @change="app?.quality(quality==='Low')"><option>High</option><option>Low</option></select></label><div v-if="settings" class="bindings"><label v-for="(_,key) in bindings" :key="key">{{key}} <button @keydown="remap(key,$event)">{{bindings[key]}}</button></label></div>
<div v-if="mode!=='loading' && mode!=='error'" class="actions"><button class="primary" @click="enter">{{mode==='ready'?'Enter workshop':'Resume'}} <span>↗</span></button><button v-if="!embedded && !huntWord" @click="startHunt">Start hunt</button><button v-if="huntWord" @click="endHunt">End hunt</button><button @click="settings=!settings">Controls</button><button @click="app?.reset()">Reset room</button></div>
<button v-if="mode==='error'" @click="boot">Retry</button>
</aside></section>
<footer><span v-if="readError" role="alert">{{readError}} <button @click="restoreDiscoveries">Retry load</button></span><span v-if="unsaved.size" role="alert">Unsaved discoveries: {{unsaved.size}} <button :disabled="retrying" @click="retrySaves">Retry save</button></span><span v-if="!embedded"><kbd>{{bindings.journal.replace('Key','')}}</kbd> Journal</span><span v-if="!embedded" aria-label="Session discoveries">Discoveries {{discoveries.size}}</span><span v-if="!embedded"><kbd>{{bindings.inspect.replace('Key','')}}</kbd> / right click · Inspect</span><span v-if="mode==='drag'"><kbd>RMB + drag</kbd> Look</span><span><kbd>W A S D</kbd> Move</span><span><kbd>LMB</kbd> {{huntWord ? 'Select answer' : 'Grab / drop'}}</span><span><kbd>Wheel</kbd> Distance</span><span><kbd>R + mouse</kbd> Rotate</span><span><kbd>MMB</kbd> Throw</span><span><kbd>Esc</kbd> Pause</span></footer>
</main></template>
<style>
.hunt{position:absolute;top:24px;right:28px;max-width:min(27rem,50%);padding:14px 18px;border:1px solid #425448;background:#1a2923f5}.hunt p{margin:.35em 0}.hunt strong{font-size:1.25rem}
.journal-options{display:flex;gap:1rem;flex-wrap:wrap;margin:1rem 0}.journal-entries{list-style:none;padding:0;margin:0;max-height:35vh;overflow:auto}.journal-entries li{display:grid;gap:.25rem;border-top:1px solid #425448;padding:.7rem 0}.journal-entries strong{font-size:1.25rem}.journal-entries span{color:#d5dcd3}
*{box-sizing:border-box}body{margin:0;background:#171f1c;color:#eef1e7;font:15px "Segoe UI",system-ui,sans-serif}.workshop{height:100dvh;display:grid;grid-template-rows:60px 1fr auto}.workshop header,.workshop footer{background:#18221e;display:flex;align-items:center;gap:24px;padding:0 30px}.brand{font:600 21px Georgia,serif}.brand i{color:#eabd86;font-style:normal;font-size:26px;margin-right:8px}.trail,.live{font-size:13px;color:#c9d2c8}.trail b{color:#819183;padding:0 6px}.live{margin-left:auto}.live i{display:inline-block;width:7px;height:7px;border-radius:100%;background:#c9dba7;margin-right:6px}.viewport{position:relative;overflow:hidden}.viewport canvas{display:block;width:100%;height:100%;outline:0}.room-label,.panel{position:absolute;left:28px;background:#1a2923f5;border:1px solid #425448;box-shadow:0 6px 24px #17221a25}.room-label{top:24px;padding:12px 18px}.room-label strong{display:block;font:22px Georgia,serif}.workshop small{font-size:10px;color:#d8bd8e;letter-spacing:0.15em;font-weight:700}.panel{bottom:24px;padding:22px 26px;width:min(440px,calc(100% - 56px));border-radius:4px}.panel h1{font:38px/1.15 Georgia,serif;margin:8px 0}.panel p{color:#d5dcd3;line-height:1.5;margin:9px 0}.panel .status{font-size:12px;color:#c7cfbd}.workshop button{cursor:pointer;font:inherit;color:#eef1e7;background:transparent;padding:8px 12px;border:1px solid #69776c;border-radius:4px}.workshop button.primary{background:#e8bf88;color:#24291e;border-color:#e8bf88;font-weight:600}.primary span{margin-left:8px}.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}.aim{position:absolute;left:50%;top:50%;width:6px;height:6px;background:white;border-radius:50%;box-shadow:0 0 0 1.5px #273529;transform:translate(-50%,-50%);pointer-events:none}.target{position:absolute;top:55%;left:50%;transform:translateX(-50%);background:#19261ff0;padding:7px 12px;border-radius:4px}.lock-control{position:absolute;top:16px;right:16px;z-index:2;background:#1a2923f5!important;border-color:#e8bf88!important}.workshop footer{min-height:48px;flex-wrap:wrap;gap:10px 22px;padding:10px 28px;font-size:12px;color:#d0d8ce}.workshop kbd{font:11px monospace;color:#eee7d8;border:1px solid #67756b;padding:3px 5px;border-radius:3px;margin-right:4px}.bindings{display:grid;grid-template-columns:1fr 1fr;gap:4px}.bindings label{display:flex;align-items:center;justify-content:space-between}.bindings button{font-size:12px;padding:3px 6px}.status:empty{display:none}
</style>

