import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {cp,mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {join,resolve,basename} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium} from 'playwright-core'
import {stagePronunciations} from '../../tools/audio/stage.mjs'

const cache=resolve('node_modules/.cache/audio-playback')
await mkdir(cache,{recursive:true})
const temp=await mkdtemp(join(cache,'fixture-'))
await cp('content/audio',join(temp,'content/audio'),{recursive:true})
const selector=resolve('tools/audio/review.mjs')
const native='ja.plate.native.tofugu-male-tokyo',tts='ja.plate.tts.mei_normal'
function decide(id,outcome){
  execFileSync(process.execPath,[selector,'record',id,'1',outcome,'AUD-003 automated fixture','Isolated browser playback scenario.'],{cwd:temp})
}
decide(tts,'verified')
decide(native,'verified')
let staged=stagePronunciations(temp,join(temp,'public'))
const both=JSON.parse(await readFile(join(staged,'catalog.json'))).pronunciations
const nativeUrl=both.find(c=>c.id===native).audioUrl,ttsUrl=both.find(c=>c.id===tts).audioUrl
const evidenceDir = process.env.EVIDENCE_DIR ?? 'evidence/audio-playback'
const port=process.env.AUDIO_PORT??'4392'
const url='http://127.0.0.1:'+port
const server=spawn(process.execPath,['apps/game/.output/server/index.mjs'],{
  env:{...process.env,NITRO_HOST:'127.0.0.1',NITRO_PORT:port},windowsHide:true,stdio:'ignore'
})
let browser
try{
  for(let attempt=0;attempt<100;attempt++){
    if(server.exitCode!==null)throw Error('Game exited')
    if(await fetch(url).then(r=>r.ok,()=>false))break
    await delay(100)
  }
  browser=await chromium.launch({channel:'chrome'})
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const panel=page.getByLabel('Object inspection'),player=panel.getByRole('region',{name:'Pronunciation'})
  const errors=[],requests=[],observations=[]
  let fail='none'
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    window.playbackEvents=[]
    for(const type of ['playing','ended','error']){
      document.addEventListener(type,event=>{
        const el=event.target
        if(el instanceof HTMLAudioElement)window.playbackEvents.push({
          type,path:new URL(el.currentSrc||el.src,location.href).pathname,time:el.currentTime,duration:el.duration
        })
      },true)
    }
  })
  async function inspectPlate(){
    await page.getByRole('button',{name:'Enter workshop'}).click()
    await page.locator('.target').filter({hasText:'tea-plate'}).waitFor()
    await page.keyboard.press('KeyF')
    await panel.getByRole('heading',{name:'皿'}).waitFor()
  }
  async function playback(label,path,action){
    const start=await page.evaluate(()=>window.playbackEvents.length)
    await action()
    await page.waitForFunction(({start,path})=>window.playbackEvents.slice(start).some(e=>e.type==='ended'&&e.path===path),{start,path})
    const events=await page.evaluate(i=>window.playbackEvents.slice(i),start)
    assert.ok(events.some(e=>e.type==='playing'&&e.path===path))
    assert.ok(events.some(e=>e.type==='ended'&&e.time>0.4))
    observations.push({label,events})
  }

  await page.goto(url)
  await page.getByRole('link',{name:'Tea study'}).click()
  await inspectPlate()
  await player.getByText('Pronunciation unavailable.').waitFor()
  assert.equal(await player.getByRole('button').count(),0)
  observations.push({label:'Live draft-only catalog',result:await player.innerText()})
  // Serve the review selector's isolated build artifacts at the real game URLs.
  await page.route('**/pronunciation/**',async route=>{
    const path=new URL(route.request().url()).pathname
    const isWav=path.endsWith('.wav')
    const status=isWav&&(fail==='all'||(fail==='native'&&path===nativeUrl))?503:200
    requests.push({path,status})
    await route.fulfill({status,contentType:isWav?'audio/wav':'application/json',
      body:status===503?'Unavailable':await readFile(join(staged,basename(path)))})
  })
  await page.reload()
  await inspectPlate()
  await playback('Verified native preferred',nativeUrl,()=>player.getByRole('button',{name:'Play pronunciation'}).click())
  await playback('Repeat with Q',nativeUrl,()=>page.keyboard.press('KeyQ'))
  // Retain the real media element so disposal is observable after the panel unmounts.
  await player.getByLabel('Speed').selectOption('0.75')
  const beforeSwitch=await page.evaluate(()=>window.playbackEvents.length)
  await player.getByRole('button',{name:'Repeat pronunciation'}).click()
  await page.waitForFunction(i=>window.playbackEvents.slice(i).some(e=>e.type==='playing'),beforeSwitch)
  const prior=await player.locator('audio').elementHandle()
  const inFlight=await prior.evaluate(el=>({time:el.currentTime,duration:el.duration,paused:el.paused}))
  assert.ok(!inFlight.paused && inFlight.time<inFlight.duration)
  await panel.getByRole('button',{name:'Close inspection'}).click()
  await page.locator('.aim').waitFor()
  await page.keyboard.down('KeyD')
  try{await page.waitForFunction(()=>document.querySelector('.target')?.textContent?.includes('table · Fixed'),null,{polling:'raf',timeout:5000})}
  finally{await page.keyboard.up('KeyD')}
  await page.keyboard.press('KeyF')
  await panel.getByRole('heading',{name:'テーブル'}).waitFor()
  await player.getByText('Pronunciation unavailable.').waitFor()
  const stopped=await prior.evaluate(el=>({paused:el.paused,src:el.getAttribute('src'),connected:el.isConnected}))
  assert.deepEqual(stopped,{paused:true,src:null,connected:false})
  const switchEvents=await page.evaluate(i=>window.playbackEvents.slice(i),beforeSwitch)
  assert.ok(!switchEvents.some(e=>e.type==='ended'))
  observations.push({label:'Switch from playing plate to table',inFlight,stopped,switchEvents})

  await page.reload()
  await inspectPlate()
  fail='native'
  await playback('Unavailable native file falls back to verified TTS',ttsUrl,()=>player.getByRole('button',{name:'Play pronunciation'}).click())
  decide(native,'rejected')
  staged=stagePronunciations(temp,join(temp,'public'))
  await page.reload()
  await inspectPlate()
  fail='none'
  const since=requests.length
  await playback('Rejected native excluded, verified TTS selected',ttsUrl,()=>player.getByRole('button',{name:'Play pronunciation'}).click())
  assert.ok(!requests.slice(since).some(r=>r.path===nativeUrl))
  fail='all'
  await player.getByRole('button',{name:'Repeat pronunciation'}).click()
  await player.getByRole('alert').waitFor()
  await panel.getByRole('heading',{name:'皿'}).waitFor()
  observations.push({label:'Failed media load',message:await player.getByRole('alert').innerText()})
  await panel.screenshot({path:evidenceDir+'/retry.png'})
  fail='none'
  await playback('Retry after HTTP 503',ttsUrl,()=>player.getByRole('button',{name:'Retry pronunciation'}).click())
  assert.deepEqual(errors,[])
  await writeFile(evidenceDir+'/browser.json',JSON.stringify({
    date:new Date().toISOString(),node:process.version,browser:browser.version(),world:'tea-study@2',
    nativeUrl,ttsUrl,observations,requests,errors
  },null,2)+'\n')
}finally{
  await browser?.close()
  if(server.exitCode===null){const done=once(server,'exit');server.kill();await done}
}
