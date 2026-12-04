<script setup lang="ts">
import {ref,shallowRef} from 'vue'
import {vocabularySchema} from '@room/schemas'
import fixture from './vocabulary-fixture.json'
const input=ref(JSON.stringify(fixture,null,2)),data=shallowRef(vocabularySchema.parse(fixture)),result=ref('')
function validate(){
  try{
    const next=vocabularySchema.safeParse(JSON.parse(input.value))
    if(!next.success)throw Error(next.error.issues.map(i=>i.path.join('.')+' · '+i.message).join('\n'))
    data.value=next.data;result.value='Valid vocabulary fixture'
  }catch(e){result.value=e instanceof Error?e.message:String(e)}
}
</script>
<template><details class="vocab"><summary>Vocabulary fixture validator</summary><table><thead><tr><th>Concept</th><th>Language</th><th>Preferred word</th><th>Reading</th><th>Gloss</th></tr></thead><tbody v-for="pack in data.packs" :key="pack.id"><tr v-for="s in pack.senses.filter(s=>s.preferred)" :key="s.id"><td>{{s.conceptId}}</td><td>{{pack.targetLanguage}}</td><td>{{pack.lexemes.find(l=>l.id===s.lexemeId)?.writtenForm}}</td><td>{{pack.lexemes.find(l=>l.id===s.lexemeId)?.reading}}</td><td>{{pack.glosses.filter(g=>g.senseId===s.id).map(g=>g.language+' · '+g.text).join(', ')}}</td></tr></tbody></table>
<textarea v-model="input" aria-label="Vocabulary fixture JSON" rows="8"></textarea><button @click="validate">Validate vocabulary</button><pre role="status">{{result}}</pre></details></template>
<style scoped>.vocab{margin:15px 4vw}.vocab td,.vocab th{padding:4px 12px;text-align:left}.vocab textarea{display:block;width:100%;margin:8px 0}</style>
