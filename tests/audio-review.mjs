import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cp,mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'

const cache='node_modules/.cache/audio-review-tests'
await mkdir(cache,{recursive:true})
const cwd=await mkdtemp(join(cache,'replay-'))
const content=join(cwd,'content/audio')
await mkdir(content,{recursive:true})
await cp('content/audio/masters',join(content,'masters'),{recursive:true})
const manifestPath=join(content,'pronunciations.json')
await cp('content/audio/pronunciations.json',manifestPath)
const manifest=JSON.parse(await readFile(manifestPath))
const tts=manifest.pronunciations.find(m=>m.source==='tts')
const native=manifest.pronunciations.find(m=>m.source==='native')
const reviewer='AUD-002 automated fixture'
const observations=[]
function cli(label,args,expectedError){
  const run=spawnSync(process.execPath,[resolve('tools/audio/review.mjs'),...args],{cwd,encoding:'utf8'})
  assert.equal(run.status,expectedError?1:0,run.stderr)
  if(expectedError){
    assert.ok(run.stderr.includes(expectedError),run.stderr)
    assert.equal(run.stdout,'')
    observations.push({label,exit:run.status,diagnostic:run.stderr.trim()})
    return
  }
  const data=JSON.parse(run.stdout)
  if(args[0]==='select')observations.push({label,exit:run.status,selected:data.pronunciations.map(p=>p.id)})
  return data
}
const pin=master=>[master.id,String(master.version)]
function record(master,outcome,reason){
  const result=cli(outcome,['record',...pin(master),outcome,reviewer,reason])
  assert.deepEqual(result.pronunciation,master)
  assert.equal(result.reason,reason)
  assert.equal(result.reviewer,reviewer)
  assert.equal(result.outcome,outcome)
  return result
}
const select=()=>cli('Automatic selection',['select']).pronunciations
assert.deepEqual(select(),[])
const draft=record(tts,'draft','Fixture intake: awaiting a decision.')
cli('Explicit draft request',['select',...pin(tts)],'is draft')
const verified=record(tts,'verified','Fixture decision to exercise positive release selection.')
const nativeVerified=record(native,'verified','Fixture approval before testing withdrawal.')
assert.deepEqual(select().map(p=>p.id).sort(),[native.id,tts.id].sort())
const rejected=record(native,'rejected','Fixture decision withdrawing the earlier approval.')
const selected=select()
assert.equal(selected.length,1)
assert.equal(selected[0].id,tts.id)
assert.deepEqual(selected[0].rights,tts.rights)
assert.equal(selected[0].review.reason,verified.reason)
assert.equal(selected[0].status,'verified')
cli('Explicit rejected request',['select',...pin(native)],'is rejected')
assert.deepEqual(cli('History',['history',...pin(native)]),[nativeVerified,rejected])
assert.deepEqual(cli('History',['history',...pin(tts)]),[draft,verified])
cli('Missing reason',['record',...pin(tts),'verified',reviewer,'  '],'reason is required')
cli('Missing reviewer',['record',...pin(tts),'verified','','Fixture'],'reviewer is required')
assert.equal(cli('History',['history',...pin(tts)]).length,2)

const altered=structuredClone(manifest)
altered.pronunciations.find(p=>p.id===tts.id).rights.license='different license'
await writeFile(manifestPath,JSON.stringify(altered))
cli('Changed rights after approval',['select',...pin(tts)],'differs from the reviewed revision')
await writeFile(manifestPath,JSON.stringify(manifest))
const changed=Buffer.from(await readFile(join(content,tts.audioUrl)))
changed[changed.length-1]^=1
await writeFile(join(content,tts.audioUrl),changed)
cli('Changed WAV after approval',['select',...pin(tts)],'checksum mismatch')
await writeFile('evidence/audio-review/replay.json',JSON.stringify({
  recordedAt:new Date().toISOString(),node:process.version,fixture:true,observations,
  reviews:[draft,verified,nativeVerified,rejected],releaseCandidates:selected
},null,2)+'\n')
console.log('Passed draft, verified, rejected, supersession, provenance and release selection checks.')
