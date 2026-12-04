import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {mkdir,readFile,readdir,rename,rmdir,unlink,writeFile} from 'node:fs/promises'
import {join,resolve,sep} from 'node:path'

const root=resolve('content/audio')
const readJson=async file=>JSON.parse(await readFile(file,'utf8'))
const outcomes=new Set(['draft','verified','rejected'])

function checkDecision(record){
  assert.ok(outcomes.has(record.outcome),'Unknown review outcome')
  for(const key of ['reviewer','reason']){
    assert.ok(typeof record[key]==='string' && record[key].trim(),key+' is required')
  }
}

function directory(master){
  assert.match(master.id,/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/)
  assert.ok(Number.isSafeInteger(master.version) && master.version>0,'Invalid master version')
  return join(root,'reviews',master.id,String(master.version))
}

async function history(master){
  const dir=directory(master)
  let files
  try {files=await readdir(dir)} catch(error){
    if(error.code==='ENOENT')return []
    throw error
  }
  const decisions=[]
  for(const name of files.filter(f=>!f.endsWith('.pending')).sort()){
    const revision=decisions.length+1
    assert.equal(name,fileName(revision),'Invalid review sequence in '+dir)
    const item=await readJson(join(dir,name,'review.json'))
    assert.equal(item.schemaVersion,1)
    assert.equal(item.revision,revision)
    assert.equal(item.pronunciation.id,master.id)
    assert.equal(item.pronunciation.version,master.version)
    assert.equal(new Date(item.reviewedAt).toISOString(),item.reviewedAt,'Invalid review timestamp')
    checkDecision(item)
    decisions.push(item)
  }
  return decisions
}
function fileName(revision){return String(revision).padStart(8,'0')}

async function checkMaster(master){
  const path=resolve(root,master.audioUrl)
  assert.ok(path.startsWith(root+sep),'Master path must be inside content/audio')
  assert.equal(createHash('sha256').update(await readFile(path)).digest('hex'),master.sha256,'Master checksum mismatch')
  assert.ok(['tts','native'].includes(master.source) && master.provider && master.voiceId,'Missing audio source')
  for(const field of ['credit','document','license','licenseUrl','basis','changes']){
    assert.ok(master.rights?.[field]?.trim(),'Missing rights.'+field)
  }
}

async function recordDecision(master,outcome,reviewer,reason){
  const decision={outcome,reviewer,reason}
  checkDecision(decision)
  await checkMaster(master)
  const dir=directory(master)
  await mkdir(dir,{recursive:true})
  const revision=(await history(master)).length+1
  const record={schemaVersion:1,revision,reviewedAt:new Date().toISOString(),...decision,pronunciation:master}
  // Publish a complete record without overwriting a concurrent decision at the same revision.
  const temporary=join(dir,randomUUID()+'.pending')
  await mkdir(temporary)
  const file=join(temporary,'review.json')
  try {
    await writeFile(file,JSON.stringify(record,null,2)+'\n',{flag:'wx'})
    await rename(temporary,join(dir,fileName(revision)))
  } catch(error){
    await unlink(file).catch(e=>{if(e.code!=='ENOENT')throw e})
    await rmdir(temporary)
    throw error
  }
  return record
}

async function candidate(master,explicit){
  const latest=(await history(master)).at(-1)
  const outcome=latest?.outcome??'draft'
  if(outcome!=='verified'){
    if(explicit)throw Error(`${master.id}@${master.version} is ${outcome}; release requires verified`)
    return
  }
  assert.deepEqual(latest.pronunciation,master,'Master metadata differs from the reviewed revision')
  await checkMaster(master)
  return {...master,status:'verified',review:{revision:latest.revision,reviewedAt:latest.reviewedAt,reviewer:latest.reviewer,outcome,reason:latest.reason}}
}

async function run(){
  const [command,...args]=process.argv.slice(2)
  const {schemaVersion,pronunciations}=await readJson(join(root,'pronunciations.json'))
  assert.equal(schemaVersion,1)
  // Kitchen pack revisions have their own intake manifest and use the same decision ledger.
  const kitchen=await readJson(join(root,'kitchen','pronunciations.json')).catch(error=>{
    if(error.code!=='ENOENT')throw error
  })
  if(kitchen){
    assert.equal(kitchen.schemaVersion,1)
    pronunciations.push(...kitchen.pronunciations)
  }
  const exact=()=>{
    const matches=pronunciations.filter(m=>m.id===args[0] && String(m.version)===args[1])
    assert.equal(matches.length,1,'Expected one master for '+args.slice(0,2).join('@'))
    return matches[0]
  }
  if(command==='record' && args.length===5)return recordDecision(exact(),args[2],args[3],args[4])
  if(command==='history' && args.length===2)return history(exact())
  if(command==='select' && [0,2].includes(args.length)){
    const selected=[]
    for(const master of args.length?[exact()]:pronunciations){
      const approved=await candidate(master,args.length===2)
      if(approved)selected.push(approved)
    }
    return {schemaVersion:1,pronunciations:selected}
  }
  throw Error('Usage: review.mjs record ID VERSION OUTCOME REVIEWER REASON | history ID VERSION | select [ID VERSION]')
}

try {console.log(JSON.stringify(await run(),null,2))}
catch(error){console.error(error.message);process.exitCode=1}
