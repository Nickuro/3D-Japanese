import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
const read=async path=>JSON.parse(await readFile(path))
const pack=(await read('apps/game/public/packs/ja-fixture-3.json')).packs[0]
const [source]=(await read('content/audio/sources.json')).sources
const dir='content/audio/kitchen/'
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const corrections=await read('evidence/cnt-002/revisions.json')
const previous=(await read(dir+'pronunciations.json')).pronunciations
const pronunciations=previous.filter(c=>c.version===1 && corrections[c.lexemeId])
for(const sense of pack.senses.filter(s=>s.preferred)){
  const word=pack.lexemes.find(l=>l.id===sense.lexemeId)
  const version=corrections[word.id]?2:1
  const raw=await readFile('node_modules/.cache/aud-001/kitchen/'+word.id+'.wav')
  assert.equal(raw.toString('ascii',0,4),'RIFF')
  assert.equal(raw.toString('ascii',36,40),'data')
  assert.deepEqual([raw.readUInt16LE(20),raw.readUInt16LE(22),raw.readUInt32LE(24),raw.readUInt16LE(34)],[1,1,48000,16])
  const samples=Array.from({length:raw.readUInt32LE(40)/2},(_,i)=>raw.readInt16LE(44+i*2))
  const peak=samples.reduce((p,s)=>Math.max(p,Math.abs(s)),0)
  assert.ok(peak>32 && peak<32767,word.id+' input peak '+peak)
  const speech=s=>Math.abs(s)>peak*.005
  const first=Math.max(0,samples.findIndex(speech)-1440)
  const end=Math.min(samples.length,samples.findLastIndex(speech)+1441)
  const bytes=Buffer.alloc(44+2*(end-first))
  raw.copy(bytes,0,0,44)
  bytes.writeUInt32LE(bytes.length-8,4);bytes.writeUInt32LE(bytes.length-44,40)
  for(let i=first;i<end;i++)bytes.writeInt16LE(Math.round(samples[i]/peak*23197),44+2*(i-first))
  const sha256=hash(bytes),filename=word.id+'-'+sha256.slice(0,12)+'.wav'
  const prior=previous.find(c=>c.lexemeId===word.id && c.version===version)
  if(prior)assert.equal(prior.sha256,sha256,'Master revision must be immutable: '+word.id)
  await writeFile(dir+filename,bytes)
  pronunciations.push({id:word.id+'.kitchen.tts.mei_normal',version,status:'draft',conceptId:sense.conceptId,lexemeId:word.id,senseId:sense.id,
    packId:pack.id,packVersion:pack.version,writtenForm:word.writtenForm,reading:word.reading,
    gloss:pack.glosses.find(g=>g.senseId===sense.id&&g.language==='en').text,
    locale:'ja-JP',source:'tts',provider:source.provider,voiceId:source.voiceId,sourceSha256:hash(raw),sha256,
    durationMs:(end-first)/48,audioUrl:'kitchen/'+filename,
    rights:{...source.rights,changes:version===2?'Synthesized using the pinned written form for lexical disambiguation. Trimmed with 30 ms padding and peak-normalized to −3 dBFS.':'Synthesized from the pinned Japanese reading. Trimmed with 30 ms padding and peak-normalized to −3 dBFS.'}})
}
assert.equal(new Set(pronunciations.map(c=>c.senseId)).size,20)
await writeFile(dir+'pronunciations.json',JSON.stringify({schemaVersion:1,pronunciations},null,2)+'\n')
