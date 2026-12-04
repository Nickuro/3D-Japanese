import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {vocabularySchema} from '../../packages/schemas/src/vocabulary.ts'

const mode=process.argv[2]
assert.ok(['build','verify'].includes(mode),'Usage: node tools/audio/masters.mjs build|verify')
const root='content/audio'
const json=async path=>JSON.parse(await readFile(path,'utf8'))
const saveJson=(path,data)=>writeFile(path,JSON.stringify(data,null,2)+'\n')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const recipe=await json(join(root,'sources.json'))
const vocabulary=vocabularySchema.parse(await json(join(root,'vocabulary.json')))
const pack=vocabulary.packs.find(p=>p.id===recipe.packId && p.version===recipe.packVersion)
assert.ok(pack,'Unknown pack revision')
const word=pack.lexemes.find(w=>w.id===recipe.lexemeId)
const sense=pack.senses.find(s=>s.id===recipe.senseId && s.lexemeId===word?.id)
assert.ok(word && sense && word.language===recipe.locale.split('-')[0],'Invalid lexeme, sense or locale')
assert.deepEqual(recipe.sources.map(s=>s.source).sort(),['native','tts'])

const rate=48000
function chunk(id,bytes){
  const header=Buffer.alloc(8)
  header.write(id,0,'ascii')
  header.writeUInt32LE(bytes.length,4)
  return Buffer.concat([header,bytes,Buffer.alloc(bytes.length%2)])
}
function readChunks(bytes,start,end){
  const parts=new Map()
  for(let at=start;at<end;){
    assert.ok(at+8<=end,'Truncated chunk header')
    const id=bytes.toString('ascii',at,at+4), size=bytes.readUInt32LE(at+4)
    assert.ok(at+8+size+(size%2)<=end && !parts.has(id),'Invalid chunk '+id)
    parts.set(id,bytes.subarray(at+8,at+8+size))
    at+=8+size+(size%2)
  }
  return parts
}
function pcmFormat(){
  const format=Buffer.alloc(16)
  format.writeUInt16LE(1,0)
  format.writeUInt16LE(1,2)
  format.writeUInt32LE(rate,4)
  format.writeUInt32LE(rate*2,8)
  format.writeUInt16LE(2,12)
  format.writeUInt16LE(16,14)
  return format
}
function encode(pcm,tags){
  const info=[Buffer.from('INFO')]
  for(const [key,value] of Object.entries(tags))info.push(chunk(key,Buffer.from(value+'\0','utf8')))
  return chunk('RIFF',Buffer.concat([Buffer.from('WAVE'),chunk('fmt ',pcmFormat()),chunk('LIST',Buffer.concat(info)),chunk('data',pcm)]))
}
function embeddedTags(record){
  const {id,source,voiceId,locale,lexemeId,senseId,packId,packVersion,durationMs,rights}=record
  return {
    INAM:word.writtenForm, IART:source==='native'?record.provider:voiceId, ILNG:locale,
    ICOP:[rights.credit,rights.license,rights.licenseUrl].join(' | '),
    ISRC:rights.document, ICMT:JSON.stringify({id,source,voiceId,locale,lexemeId,senseId,packId,packVersion,durationMs,changes:rights.changes})
  }
}
function master(samples){
  let peak=0
  for(const sample of samples)peak=Math.max(peak,Math.abs(sample))
  assert.ok(peak>0.001,'Silent input')
  const threshold=peak*0.005
  let first=0,last=samples.length-1
  while(Math.abs(samples[first])<threshold)first++
  while(Math.abs(samples[last])<threshold)last--
  // Keep 30 ms around speech for soft consonants and releases.
  first=Math.max(0,first-1440)
  last=Math.min(samples.length-1,last+1440)
  const pcm=Buffer.alloc((last-first+1)*2)
  const gain=32767*Math.pow(10,-3/20)/peak
  for(let i=first;i<=last;i++)pcm.writeInt16LE(Math.round(samples[i]*gain),(i-first)*2)
  return pcm
}

const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage()
  // Decode both source codecs and independently decode the finished RIFF files.
  async function decode(bytes){
    return page.evaluate(async base64=>{
      const input=Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
      const ctx=new OfflineAudioContext(1,1,48000)
      const decoded=await ctx.decodeAudioData(input.buffer)
      const mix=new Float32Array(decoded.length)
      for(let ch=0;ch<decoded.numberOfChannels;ch++){
        const samples=decoded.getChannelData(ch)
        for(let i=0;i<mix.length;i++)mix[i]+=samples[i]/decoded.numberOfChannels
      }
      return Array.from(mix)
    },bytes.toString('base64'))
  }
  const records=[],observations=[],outputs=new Map()
  const manifestPath=join(root,'pronunciations.json')
  const existing=mode==='verify'?await json(manifestPath):undefined
  if(existing){assert.equal(existing.schemaVersion,1);assert.equal(existing.pronunciations.length,recipe.sources.length)}
  await mkdir(join(root,'masters'),{recursive:true})
  for(const source of recipe.sources){
    const id=[word.id,source.source,source.voiceId].join('.')
    const audioUrl='masters/'+id+'-v'+source.version+'.wav'
    const path=join(root,audioUrl)
    const metadata={
      id,lexemeId:word.id,senseId:sense.id,packId:pack.id,packVersion:pack.version,
      writtenForm:word.writtenForm,reading:word.reading,locale:recipe.locale,source:source.source,
      provider:source.provider,voiceId:source.voiceId,...(source.speaker?{speaker:source.speaker}:{}),
      version:source.version,status:'draft',audioUrl,rights:source.rights
    }
    assert.ok(source.rights.credit && source.rights.licenseUrl && source.rights.document && source.rights.changes,'Missing rights provenance')
    let record
    if(mode==='build'){
      const input=await readFile(source.input)
      const sourceSha256=hash(input)
      assert.equal(sourceSha256,source.inputSha256,source.source+' source checksum mismatch')
      const pcm=master(await decode(input))
      record={...metadata,sourceSha256,durationMs:pcm.length/2/rate*1000}
      const bytes=encode(pcm,embeddedTags(record))
      record.sha256=hash(bytes)
      outputs.set(path,bytes)
    }else{
      record=existing.pronunciations.find(r=>r.id===id)
      assert.ok(record,'Missing pronunciation '+id)
      for(const [key,value] of Object.entries(metadata))assert.deepEqual(record[key],value,key)
      if(source.source==='native')assert.equal(hash(await readFile(source.input)),record.sourceSha256)
      if(source.inputSha256)assert.equal(record.sourceSha256,source.inputSha256)
    }
    const bytes=outputs.get(path)??await readFile(path)
    assert.equal(hash(bytes),record.sha256,'Master checksum mismatch')
    assert.equal(bytes.toString('ascii',0,4),'RIFF')
    assert.equal(bytes.readUInt32LE(4),bytes.length-8)
    assert.equal(bytes.toString('ascii',8,12),'WAVE')
    const parts=readChunks(bytes,12,bytes.length)
    assert.deepEqual(parts.get('fmt '),pcmFormat())
    const info=parts.get('LIST')
    assert.equal(info.toString('ascii',0,4),'INFO')
    const tags=readChunks(info,4,info.length)
    for(const [key,value] of Object.entries(embeddedTags(record)))assert.deepEqual(tags.get(key),Buffer.from(value+'\0'))
    const samples=await decode(bytes)
    assert.equal(samples.length*2,parts.get('data').length)
    assert.equal(samples.length/rate*1000,record.durationMs)
    let peak=0,energy=0,clipped=0
    for(const sample of samples){
      peak=Math.max(peak,Math.abs(sample))
      energy+=sample*sample
      if(Math.abs(sample)>=32767/32768)clipped++
    }
    assert.ok(peak>0.7 && peak<0.72 && energy/samples.length>0.0001,'Invalid speech levels')
    assert.equal(clipped,0)
    observations.push({id,sha256:record.sha256,sourceSha256:record.sourceSha256,frames:samples.length,durationMs:record.durationMs,
      sampleRate:rate,channels:1,pcmBits:16,peakDbFS:20*Math.log10(peak),rmsDbFS:10*Math.log10(energy/samples.length),clippedSamples:clipped,tags:Object.fromEntries([...tags].map(([key,value])=>[key,value.toString('utf8',0,value.length-1)]))})
    records.push(record)
  }
  if(mode==='build'){
    for(const [path,bytes] of outputs){
      try {await writeFile(path,bytes,{flag:'wx'})}
      catch(error){
        if(error.code!=='EEXIST')throw error
        assert.deepEqual(hash(await readFile(path)),hash(bytes),'Changed master needs a new version: '+path)
      }
    }
    await saveJson(manifestPath,{schemaVersion:1,pronunciations:records})
  }
  else await saveJson('evidence/audio-production/verification.json',{date:new Date().toISOString(),node:process.version,decoder:'Chrome '+browser.version(),observations})
  for(const result of observations)console.log(mode,result.id,result.frames,'frames',result.durationMs,'ms',result.sha256)
}finally{await browser.close()}
