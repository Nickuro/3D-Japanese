import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

// Build-time bridge from the review selector to static, same-origin media assets.
export function stagePronunciations(workspace,cache){
  const selector=fileURLToPath(new URL('./review.mjs',import.meta.url))
  const manifest=JSON.parse(execFileSync(process.execPath,[selector,'select'],{cwd:workspace,encoding:'utf8',maxBuffer:16*1024*1024}))
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
  const directory=resolve(cache,hash(JSON.stringify(manifest)))
  mkdirSync(directory,{recursive:true})
  for(const record of manifest.pronunciations){
    const wav=readFileSync(join(workspace,'content/audio',record.audioUrl))
    if(hash(wav)!==record.sha256)throw Error('Audio changed after review selection: '+record.id)
    const name=record.sha256+'.wav'
    writeFileSync(join(directory,name),wav)
    record.audioUrl='/pronunciation/'+name
  }
  writeFileSync(join(directory,'catalog.json'),JSON.stringify(manifest))
  return directory
}
