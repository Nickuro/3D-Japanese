<script setup lang="ts">
import {nextTick,onBeforeUnmount,onMounted,ref,shallowRef} from 'vue'
import type {WorldManifest} from '@room/schemas'
import {canonical,composeWorld,documentFor} from './draft-file'
import type {Structure} from './structure'
import {pose} from './transforms'
const props=defineProps<{objects:WorldManifest,structure:Structure|null,view:()=>unknown}>()
const emit=defineEmits<{active:[boolean]}>()
const base=useRuntimeConfig().public.gameUrl
type PreviewFault='initialize-failure'|'load-failure'|'interrupt-initialize'|'handshake-timeout'|'disposal-ack-timeout'|'unresponsive-child'
const dialog=ref<HTMLDialogElement>(),frame=ref<HTMLIFrameElement>(),src=ref('')
const busy=ref(false),status=ref(''),receipt=shallowRef<Record<string,unknown>>()
let token='',origin='',snapshot:WorldManifest|undefined,before='',viewBefore:unknown,timer:number|undefined,pendingError=''
let fault:PreviewFault|null=null,nextFault:PreviewFault|null=null,timerStage:'handshake'|'dispose'|null=null
let messageListenerInstalled=false,checkpoint='',disposalTrace:Record<string,unknown>|undefined
async function hashDraft(){
  const text=canonical(documentFor(props.structure,props.objects))
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),b=>b.toString(16).padStart(2,'0')).join('')
}
function clearDeadline(){
  window.clearTimeout(timer)
  timer=undefined;timerStage=null
}
function deadline(ms:number,stage:'handshake'|'dispose',message:string){
  clearDeadline()
  timerStage=stage
  timer=window.setTimeout(()=>expire(stage,message),ms)
}
function expire(stage:'handshake'|'dispose',message:string){
  if(timerStage!==stage)return
  clearDeadline()
  if(stage==='handshake'){void finish(message);return}
  const resources=disposalTrace
    ?{acknowledgement:'timed out',runtimeDisposal:'confirmed by test-only disposal trace',trace:disposalTrace}
    :{acknowledgement:'timed out',runtimeDisposal:'unconfirmed; iframe removal is not proof of disposal'}
  const result=disposalTrace
    ?'The game did not acknowledge preview disposal. Runtime disposal was confirmed by the test-only disposal trace.'
    :'The game did not acknowledge preview disposal. Runtime disposal is unconfirmed; iframe removal is not proof of disposal. Reload the editor before retrying.'
  void finalize(result,resources)
}
async function play(){
  if(busy.value)return
  busy.value=true;emit('active',true);status.value='';receipt.value=undefined
  fault=import.meta.dev?nextFault:null;nextFault=null;checkpoint='';disposalTrace=undefined;pendingError=''
  window.addEventListener('message',receive);messageListenerInstalled=true
  try{
    dialog.value!.showModal()
    const draft=documentFor(props.structure,props.objects)
    snapshot=props.structure?composeWorld(props.structure,draft.objects):draft.objects
    // Runtime bodies own world-space poses. Resolve parent-local TRS on the copy.
    snapshot={...snapshot,entities:snapshot.entities.map(e=>{
      if(!e.parentId)return e
      const t=pose(snapshot!,e,'World')
      const flat={...e,transform:t};delete flat.parentId
      return flat
    })}
    if(!snapshot.entities.length)throw Error('Place an object or draw a floor before playing.')
    viewBefore=props.view();before=await hashDraft()
    if(!busy.value)return
    const url=new URL(base||location.origin)
    if(!base)url.port='3000'
    origin=url.origin;token=crypto.randomUUID()
    url.searchParams.set('structure',token);url.searchParams.set('editor',location.origin);url.searchParams.set('play','1')
    if(import.meta.dev&&fault)url.searchParams.set('preview-test',fault)
    src.value=url.href
    deadline(45000,'handshake','The game did not finish loading. The editor draft is unchanged; try Play again or reload the editor.')
  }catch(e){await finish(String(e))}
}
async function finalize(error='',resources?:Record<string,unknown>){
  if(!busy.value)return
  clearDeadline()
  if(messageListenerInstalled){window.removeEventListener('message',receive);messageListenerInstalled=false}
  src.value='';snapshot=undefined;token=''
  try{
    await nextTick()
    const after=await hashDraft()
    receipt.value={before,after,viewBefore,viewAfter:props.view(),resources,error,fault,checkpoint,
      editorMessageListenerReleased:!messageListenerInstalled,iframeReleased:!src.value}
    status.value=error?'Play returned to editing · '+error:before===after?'Returned to editing':'Draft changed during Play'
  }finally{
    dialog.value?.close();busy.value=false;emit('active',false)
  }
}
async function finish(error='',resources?:Record<string,unknown>){
  if(!busy.value)return
  if(error)pendingError=error
  if(resources===undefined && frame.value?.contentWindow){
    frame.value.contentWindow.postMessage({type:'play-exit',token},origin)
    deadline(5000,'dispose','The game did not acknowledge preview disposal. Runtime disposal is unconfirmed; reload the editor before retrying.')
    return
  }
  await finalize(error,resources)
}
function exit(){
  if(!frame.value?.contentWindow){void finish();return}
  frame.value.contentWindow.postMessage({type:'play-exit',token},origin)
  deadline(5000,'dispose','The game did not acknowledge preview disposal. Runtime disposal is unconfirmed; reload the editor before retrying.')
}
function receive(e:MessageEvent){
  if(!busy.value||e.source!==frame.value?.contentWindow||e.origin!==origin||e.data?.token!==token)return
  if(e.data.type==='preview-escape-exit'){exit();return}
  if(e.data.type==='play-test-checkpoint'&&import.meta.dev){checkpoint=String(e.data.name??'');return}
  if(e.data.type==='play-disposal-observed'&&import.meta.dev){disposalTrace=e.data.resources;checkpoint='disposal-performed-without-ack';return}
  if(e.data.type==='structure-request')frame.value!.contentWindow!.postMessage({type:'structure-world',token,world:snapshot},origin)
  if(e.data.type==='play-ready')clearDeadline()
  if(e.data.type==='play-exited')void finish(e.data.error||pendingError,{baseline:e.data.baseline,live:e.data.live,after:e.data.after,runtimeDisposal:e.data.runtimeDisposal})
}
const previewQA={
  setNextFault(value:PreviewFault|null){if(busy.value)throw Error('Exit Play before changing the preview fault fixture.');nextFault=value},
  state(){return {busy:busy.value,frame:!!src.value,frameMounted:!!frame.value,messageListenerInstalled,timerStage,checkpoint,receipt:receipt.value,status:status.value}},
  draftHash:hashDraft,
  expire(stage:'handshake'|'dispose'){
    if(!import.meta.dev)throw Error('Preview fault fixtures are development-only.')
    expire(stage,stage==='handshake'
      ?'The game did not finish loading. The editor draft is unchanged; try Play again or reload the editor.'
      :'The game did not acknowledge preview disposal. Runtime disposal is unconfirmed; reload the editor before retrying.')
  }
}
onMounted(()=>{
  if(import.meta.dev)Object.assign(window,{editorPreviewQA:previewQA})
})
onBeforeUnmount(()=>{
  clearDeadline()
  if(busy.value&&frame.value?.contentWindow&&token)frame.value.contentWindow.postMessage({type:'play-exit',token},origin)
  if(messageListenerInstalled)window.removeEventListener('message',receive)
  if(import.meta.dev&&'editorPreviewQA'in window)delete (window as Window&{editorPreviewQA?:typeof previewQA}).editorPreviewQA
})
</script>
<template>
<section class="play-controls"><button class="action" :disabled="busy" @click="play">Play</button><output aria-live="polite">{{status}}</output>
<details v-if="receipt"><summary>Play diagnostics</summary><pre data-play-receipt>{{JSON.stringify(receipt,null,2)}}</pre></details></section>
<dialog ref="dialog" @cancel.prevent="exit"><div class="bar"><strong>First-person playtest</strong><button @click="exit">Exit to editor</button></div><iframe v-if="src" ref="frame" :src="src" title="Game preview" allow="fullscreen" /></dialog>
</template>
<style scoped>
.play-controls{display:flex;align-items:center;gap:12px;margin:8px 4vw}.play-controls details{margin:0;padding:0;border:0}.play-controls pre{max-height:220px;overflow:auto}dialog{width:min(94vw,1440px);height:90vh;max-height:95vh;padding:0;border:0;background:#19241e;color:#fff}dialog[open]{display:flex;flex-direction:column}dialog::backdrop{background:#17221adb}.bar{display:flex;align-items:center;justify-content:space-between;padding:8px 16px}.bar button{padding:6px 12px}iframe{flex:1;border:0;width:100%}
</style>
