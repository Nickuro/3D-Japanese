import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cp,mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'

const runner=resolve('tools/audio/masters.mjs')
const cache='node_modules/.cache/aud-001'
await mkdir(cache,{recursive:true})
const temp=await mkdtemp(join(cache,'negative-'))
const root=join(temp,'content/audio')
await cp('content/audio',root,{recursive:true})
const recipePath=join(root,'sources.json')
const recipe=JSON.parse(await readFile(recipePath))
const checks=[]
function reject(name,expected){
  const run=spawnSync(process.execPath,[runner,'verify'],{cwd:temp,encoding:'utf8'})
  assert.equal(run.status,1,run.stderr)
  assert.ok(run.stderr.includes(expected),run.stderr)
  checks.push({name,exit:run.status,diagnostic:expected})
}
await writeFile(recipePath,JSON.stringify({...recipe,senseId:'ja.plate.missing'}))
reject('Unknown sense','Invalid lexeme, sense or locale')
await writeFile(recipePath,JSON.stringify(recipe))
const manifestPath=join(root,'pronunciations.json')
const manifest=JSON.parse(await readFile(manifestPath))
const altered=structuredClone(manifest)
altered.pronunciations[1].rights.license='CC0'
await writeFile(manifestPath,JSON.stringify(altered))
reject('Attribution license mismatch','rights')
await writeFile(manifestPath,JSON.stringify(manifest))
const masterPath=join(root,manifest.pronunciations[1].audioUrl)
const bytes=await readFile(masterPath)
bytes[bytes.length-1]^=1
await writeFile(masterPath,bytes)
reject('Changed master byte','Master checksum mismatch')
await writeFile('evidence/audio-production/negative.json',JSON.stringify(checks,null,2)+'\n')
console.log(checks)
