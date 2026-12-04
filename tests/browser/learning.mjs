import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'

const root=process.env.QA_EVIDENCE_DIR??'evidence/qa-002'
const build='apps/game/.output'
const scenarios=['discoveries','audio-playback','hunt']

async function fingerprint(){
  const digest=createHash('sha256')
  const files=await readdir(build,{recursive:true,withFileTypes:true})
  const names=files.filter(file=>file.isFile()).map(file=>join(file.parentPath,file.name)).sort()
  assert.ok(names.length,'Build the production game before running the learning suite')
  for(const name of names){
    digest.update(name.replaceAll('\\','/')+'\0')
    digest.update(createHash('sha256').update(await readFile(name)).digest())
  }
  return {files:names.length,sha256:digest.digest('hex')}
}

await mkdir(root,{recursive:true})
const summary={
  startedAt:new Date().toISOString(),platform:process.platform,node:process.version,
  productionBuild:await fingerprint(),status:'running',runs:[]
}
const save=()=>writeFile(join(root,'suite.json'),JSON.stringify(summary,null,2)+'\n')
await save()
try {
  for(let pass=1;pass<=2;pass++){
    for(const scenario of scenarios){
      const outputDir=join(root,'pass-'+pass,scenario)
      await mkdir(outputDir,{recursive:true})
      const script='tests/browser/'+scenario+'.mjs'
      const startedAt=new Date().toISOString()
      const result=spawnSync(process.execPath,[script],{
        env:{...process.env,EVIDENCE_DIR:outputDir},encoding:'utf8',windowsHide:true
      })
      const run={pass,scenario,command:'node '+script,startedAt,finishedAt:new Date().toISOString(),exit:result.status}
      summary.runs.push(run)
      if(result.error || result.status!==0){
        run.diagnostic=result.error?.message || result.stderr || 'Process terminated: '+result.signal
        throw Error(run.command+' failed:\n'+run.diagnostic)
      }
      const receipt=JSON.parse(await readFile(join(outputDir,'browser.json'),'utf8'))
      assert.ok(Date.parse(receipt.date)>=Date.parse(startedAt),'Stale receipt for '+scenario)
      assert.deepEqual(receipt.errors,[])
      run.browser=receipt.browser
      run.receipt='pass-'+pass+'/'+scenario+'/browser.json'
      await save()
      console.log('Pass',pass,scenario,'OK',receipt.browser)
    }
  }
  assert.deepEqual(await fingerprint(),summary.productionBuild,'Production build changed during suite')
  summary.status='passed'
} catch(error){
  summary.status='failed'
  summary.error=error.message
  throw error
} finally{
  summary.finishedAt=new Date().toISOString()
  await save()
}
