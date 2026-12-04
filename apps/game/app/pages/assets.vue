<script setup lang="ts">
import {onMounted,ref} from 'vue'
import type {AssetManifest} from '@room/schemas'
import {readRegistry,readModel} from '../fixture-assets'
const baseURL=useRuntimeConfig().app.baseURL
const assets=ref<AssetManifest[]>([]),status=ref('Checking GLB references…')
onMounted(async()=>{try{const records=await readRegistry('/fixtures/manifest.json',baseURL);await Promise.all(records.map(asset=>readModel(asset,baseURL)));assets.value=records;status.value='References verified'}catch(e){status.value=String(e)}})
</script>
<template><main class="registry"><NuxtLink to="/">← Workshop</NuxtLink><h1>Fixture assets</h1><p role="status">{{ status }}</p><article v-for="a in assets" :key="a.id"><h2>{{ a.title }}</h2><p>{{ a.id }}@{{ a.version }} · {{ a.dimensions.join(' × ') }} m</p><ul><li v-for="m in a.meshes" :key="m.node">{{m.node}} · MAT_{{m.profile}}</li><li v-for="c in a.colliders" :key="c.node">{{c.node}} · {{c.shape}}</li><li>{{a.pivot}}</li><li v-for="p in a.parts" :key="p.node">{{p.node}} · {{p.limitsDegrees.join(' to ')}}°</li></ul><p>{{a.source.creator}} · {{a.licence.id}}</p><small>{{a.source.path}} · {{a.licence.terms}}</small></article></main></template>
<style scoped>.registry{max-width:800px;margin:auto;padding:36px;font:16px system-ui}.registry article{padding:12px 0;border-top:1px solid #999}.registry a{color:inherit}</style>
