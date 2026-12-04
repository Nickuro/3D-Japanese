<script setup lang="ts">
import { loadEntry } from '../japanese-pack'
import { readStudy, saveStudy } from '../guest-study'

const entry = ref<Awaited<ReturnType<typeof loadEntry>>>()
const baseURL = useRuntimeConfig().app.baseURL
const original = ref({ showReading: true, note: '' })
const showReading = ref(true)
const note = ref('')
const busy = ref(true)
const error = ref('')
const saved = ref(false)
const dirty = computed(() => original.value.showReading !== showReading.value || original.value.note !== note.value)
async function load() {
  busy.value = true
  error.value = ''
  try {
    const mug = await loadEntry('mug', 1, baseURL)
    const stored = await readStudy(mug.sense.id)
    showReading.value = stored.setting?.showReading ?? true
    note.value = stored.note?.text ?? ''
    original.value = { showReading: showReading.value, note: note.value }
    entry.value = mug
  } catch (cause) {
    error.value = String(cause)
  } finally { busy.value = false }
}
async function save() {
  const mug = entry.value
  if (!mug || busy.value) return
  busy.value = true
  error.value = ''
  try {
    await saveStudy({
      setting: original.value.showReading !== showReading.value ? { showReading: showReading.value } : undefined,
      note: original.value.note !== note.value ? { senseId: mug.sense.id, packId: mug.pack, packVersion: mug.version, text: note.value } : undefined
    })
    original.value = { showReading: showReading.value, note: note.value }
    saved.value = true
  } catch (cause) {
    error.value = `Changes unsaved. ${String(cause)}`
  } finally { busy.value = false }
}
onMounted(load)
</script>

<template>
  <main class="study">
    <NuxtLink to="/">Return to workshop</NuxtLink>
    <h1>Japanese study</h1>
    <template v-if="entry">
      <h2 lang="ja">{{ entry.lexeme.writtenForm }}</h2>
      <p v-if="showReading" lang="ja">{{ entry.lexeme.reading }}</p>
      <p>{{ entry.gloss }}</p>
      <p>{{ entry.pack }}@{{ entry.version }} · {{ entry.sense.conceptId }} · {{ entry.sense.id }}</p>
      <fieldset :disabled="busy">
        <label><input v-model="showReading" type="checkbox"> Show reading</label>
        <label>My study note <textarea v-model="note" rows="3" /></label>
        <button :disabled="!dirty" @click="save">{{ error ? 'Retry save' : 'Save changes' }}</button>
      </fieldset>
      <p role="status">{{ busy ? 'Saving…' : dirty ? 'Unsaved changes' : saved ? 'Saved on this device' : '' }}</p>
    </template>
    <p v-else-if="busy" role="status">Loading study…</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <button v-if="error && !entry" @click="load">Retry load</button>
  </main>
</template>
<style scoped>
.study { max-width: 40rem; margin: 3rem auto; padding: 0 1.5rem; font: 1rem/1.5 system-ui; }
h2 { font-size: 2rem; margin-bottom: 0; }
fieldset { display: grid; gap: 1rem; padding: 1rem; }
textarea { display: block; width: 100%; box-sizing: border-box; font: inherit; }
button { justify-self: start; padding: .45rem .8rem; }
a { color: inherit; }
[role=alert] { white-space: pre-wrap; }
</style>
