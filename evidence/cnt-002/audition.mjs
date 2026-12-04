import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {cp,mkdtemp,readFile,rm} from 'node:fs/promises'
import {basename,join,resolve} from 'node:path'
import {stagePronunciations} from '../../tools/audio/stage.mjs'

const manifest=JSON.parse(await readFile('content/audio/kitchen/pronunciations.json','utf8'))
const latest=new Map()
for(const clip of manifest.pronunciations){
  if(!latest.has(clip.conceptId)||clip.version>latest.get(clip.conceptId).version)latest.set(clip.conceptId,clip)
}

export async function prepareTestPlayback(context){
  const temp=await mkdtemp(join(resolve('node_modules/.cache'),'cnt-002-playback-'))
  try{
    await cp('content/audio',join(temp,'content/audio'),{recursive:true})
    const selector=resolve('tools/audio/review.mjs')
    for(const clip of latest.values()){
      execFileSync(process.execPath,[selector,'record',clip.id,String(clip.version),'verified',
        'CNT-002 isolated playback fixture',
        'Test-only approval to exercise the production player. This is not a linguistic or release decision.'],
      {cwd:temp,stdio:'ignore'})
    }
    const staged=stagePronunciations(temp,join(temp,'public'))
    const catalog=JSON.parse(await readFile(join(staged,'catalog.json'),'utf8'))
    const kitchen=catalog.pronunciations.filter(clip=>clip.packId==='ja-fixture'&&clip.packVersion===3)
    assert.equal(kitchen.length,20,'The test catalog must contain exactly the 20 kitchen clips')
    await context.route('**/pronunciation/**',async route=>{
      const name=basename(new URL(route.request().url()).pathname)
      const file=join(staged,name)
      const bytes=await readFile(file)
      await route.fulfill({
        status:200,
        contentType:name==='catalog.json'?'application/json':'audio/wav',
        body:bytes
      })
    })
    return {
      summary:{scope:'isolated test fixture only',reviewedKitchenClips:kitchen.map(({id,version,sha256})=>({id,version,sha256}))},
      dispose:()=>rm(temp,{recursive:true,force:true})
    }
  }catch(error){
    await rm(temp,{recursive:true,force:true})
    throw error
  }
}

export async function audition(game,panel,seen,draft){
  const clip=latest.get(seen.concept)
  assert.ok(clip,'Missing kitchen candidate for '+seen.concept)
  assert.deepEqual([clip.writtenForm,clip.reading,clip.gloss],[seen.word,seen.reading,seen.gloss])
  const file=await readFile('content/audio/'+clip.audioUrl)
  assert.equal(createHash('sha256').update(file).digest('hex'),clip.sha256)

  const player=panel.getByRole('region',{name:'Pronunciation'})
  await player.getByRole('button',{name:'Play pronunciation'}).waitFor()
  await player.locator('details').locator('summary').click()
  const rights=player.locator('details')
  assert.ok((await rights.innerText()).includes(clip.rights.credit))
  assert.equal(await rights.getByRole('link').innerText(),clip.rights.license)
  assert.equal(await rights.getByRole('link').getAttribute('href'),clip.rights.licenseUrl)

  const path='/pronunciation/'+clip.sha256+'.wav'
  const start=await game.evaluate(()=>window.cnt002PronunciationEvents.length)
  await player.getByRole('button',{name:'Play pronunciation'}).click()
  await game.waitForFunction(({start,path})=>
    window.cnt002PronunciationEvents.slice(start).some(event=>event.type==='ended'&&event.path===path),
  {start,path},{timeout:10000})
  const events=await game.evaluate(i=>window.cnt002PronunciationEvents.slice(i),start)
  assert.ok(events.some(event=>event.type==='playing'&&event.path===path),clip.conceptId+' began playback')
  const ended=events.find(event=>event.type==='ended'&&event.path===path)
  assert.ok(ended.currentTime>0,clip.conceptId+' completed playback')
  assert.ok(Math.abs(ended.duration*1000-clip.durationMs)<2,clip.conceptId+' duration')
  await panel.screenshot({path:'evidence/cnt-002/'+seen.concept+'-entry.png'})
  return {
    draft,masterId:clip.id,version:clip.version,sha256:clip.sha256,lexemeId:clip.lexemeId,
    senseId:clip.senseId,packId:clip.packId,packVersion:clip.packVersion,
    productionControl:'Play pronunciation',testOnlyApproval:true,rights:{credit:clip.rights.credit,
      license:clip.rights.license,licenseUrl:clip.rights.licenseUrl},events
  }
}
