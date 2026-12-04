<script setup lang="ts">
import {nextTick,onMounted,onBeforeUnmount,ref} from 'vue'
import {openEngine,swatchScene,profileNames} from '@room/rendering'
import {readRegistry,readModel} from '../fixture-assets'
let mounted=true
const canvas=ref<HTMLCanvasElement>(),quality=ref('High'),error=ref(''),ready=ref(false)
const baseURL=useRuntimeConfig().app.baseURL
let apply=()=>{},dispose=()=>{}
onMounted(async()=>{
 await nextTick()
 try{
  const [asset]=await readRegistry('/fixtures/material-study.json',baseURL)
  if(!mounted)return
  if(!asset || profileNames.some(name=>!asset.meshes.some(mesh=>mesh.profile===name))) throw Error('Incomplete material study')
  const engine=openEngine(canvas.value!)
  dispose=()=>engine.dispose()
  const {scene,resize,loaded}=swatchScene(engine,asset,a=>readModel(a,baseURL))
  apply=()=>{engine.setHardwareScalingLevel(quality.value==='Low'?1.5:1);resize()}
  window.addEventListener('resize',resize)
  dispose=()=>{window.removeEventListener('resize',resize);engine.dispose()}
  await loaded
  if(!mounted)return
  await scene.whenReadyAsync()
  if(!mounted)return
  engine.runRenderLoop(()=>scene.render());ready.value=true
 }catch(e){dispose();error.value=String(e)}
})
onBeforeUnmount(()=>{mounted=false;dispose()})
</script>
<template><main class="study"><header><NuxtLink to="/">← Workshop</NuxtLink><NuxtLink to="/assets">Asset records ↗</NuxtLink></header><section><div class="title"><div><p>Kitchen daylight</p><h1>Material study</h1></div><label>Quality <select v-model="quality" @change="apply"><option>High</option><option>Low</option></select></label></div><div class="bench"><canvas ref="canvas" aria-label="Six material samples under kitchen lighting"></canvas></div><div class="legend"><span v-for="name in profileNames" :key="name">{{name}}</span></div><p role="status">{{error || (ready ? 'Six profiles loaded' : 'Preparing materials…')}}</p></section></main></template>
<style scoped>.study{min-height:100vh;color:#24372e;background:#f2f0e8;font:16px system-ui}.study header{display:flex;justify-content:space-between;background:#1c2a24;padding:20px 5vw}.study a{color:#efe9dc;text-decoration:none}.study section{padding:5vh 5vw}.title{display:flex;align-items:center;justify-content:space-between}.study h1{font:clamp(40px,4vw,72px)/1 Georgia,serif;margin:0 0 24px}.study p{color:#596557}.study select{padding:8px;margin-left:8px}.bench{height:clamp(300px,45vh,600px);border-top:1px solid #a59985}.bench canvas{width:100%;height:100%;display:block}.legend{display:grid;grid-template-columns:repeat(6,1fr);text-align:center;border-bottom:1px solid #bcb4a1;padding:16px 0;font:22px Georgia,serif;text-transform:capitalize}</style>

