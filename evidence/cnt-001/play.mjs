import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const dir='evidence/cnt-001/'
const reviewCandidates=process.argv.includes('--review-candidates')
const productionCatalogReplay=process.argv.includes('--production-catalog')
const audition=reviewCandidates||productionCatalogReplay
const output=productionCatalogReplay?'evidence/cnt-002/production-replay/':audition?'evidence/cnt-002/':dir
const draftPath=audition?'evidence/cnt-002/kitchen.draft.json':dir+'kitchen.draft.json'
const candidateReview=reviewCandidates?await import('../cnt-002/audition.mjs'):null
const approvedSelection=productionCatalogReplay
  ?JSON.parse(execFileSync(process.execPath,['tools/audio/review.mjs','select'],{encoding:'utf8'})).pronunciations
  :null
const selectedKitchen=productionCatalogReplay
  ?approvedSelection.filter(clip=>clip.packId==='ja-fixture'&&clip.packVersion===3)
  :null
if(productionCatalogReplay)assert.equal(selectedKitchen.length,20,'Production selector must return all 20 kitchen clips')
await mkdir(output,{recursive:true})
const draft=JSON.parse(await readFile(draftPath,'utf8'))
const rows=JSON.parse(await readFile(dir+'authoring.json')).placed
const entities=draft.draft.objects.entities
const ids=Object.fromEntries(entities.map(e=>[e.name,e.id]))
const browser=await chromium.launch({channel:'chrome'})
const context=await browser.newContext({viewport:{width:1440,height:960}})
const report={at:new Date().toISOString(),node:process.version,browser:browser.version(),draft:draft.sha256,checks:{},errors:[]}
let editor
let game
let playbackFixture
let productionCatalog
let resolveProductionCatalog
const productionCatalogResponse=productionCatalogReplay?new Promise(resolve=>{resolveProductionCatalog=resolve}):null
const productionRequests=[]
async function check(name,run){
  try{report.checks[name]={passed:true,...await run()}}
  catch(e){report.checks[name]={passed:false,error:e.message};console.error(name,e.message)}
  await writeFile(output+'browser.json',JSON.stringify(report,null,2)+'\n')
}
try{
  if(reviewCandidates){
    playbackFixture=await candidateReview.prepareTestPlayback(context)
    report.audioPlaybackFixture=playbackFixture.summary
  }
  if(audition){
    await context.addInitScript(()=>{
      window.cnt002PronunciationEvents=[]
      for(const type of ['playing','ended','error']){
        document.addEventListener(type,event=>{
          const media=event.target
          if(!(media instanceof HTMLAudioElement))return
          const source=media.currentSrc||media.src
          window.cnt002PronunciationEvents.push({
            type,path:new URL(source,location.href).pathname,
            currentTime:media.currentTime,duration:media.duration,error:media.error?.code??null
          })
        },true)
      }
    })
  }
  editor=await context.newPage()
  await editor.goto('http://127.0.0.1:4361/?draft=empty')
  await editor.locator('.construction[data-ready=true]').waitFor()
  await editor.getByLabel('Load draft').setInputFiles(draftPath)
  await editor.getByText('Loaded kitchen.draft.json',{exact:true}).waitFor()
  const popup=editor.waitForEvent('popup')
  await editor.getByRole('button',{name:'Open shell in game'}).click()
  game=await popup
  game.on('pageerror',e=>report.errors.push(e.message))
  if(productionCatalogReplay){
    game.on('response',async response=>{
      const url=new URL(response.url())
      if(url.pathname==='/pronunciation/catalog.json'){
        productionRequests.push({origin:url.origin,path:url.pathname,status:response.status()})
        try{productionCatalog=await response.json();resolveProductionCatalog(productionCatalog)}catch(error){resolveProductionCatalog(Promise.reject(error))}
      }else if(/^\/pronunciation\/[0-9a-f]{64}\.wav$/.test(url.pathname)){
        productionRequests.push({
          origin:url.origin,path:url.pathname,status:response.status(),
          contentRange:response.headers()['content-range']??null
        })
      }
    })
  }
  await game.getByRole('button',{name:/Enter workshop/}).click()
  const act=(name,...args)=>game.evaluate(([key,...values])=>window.workshopQA.act(key,...values),[name,...args])
  const snap=()=>game.evaluate(()=>{const {items,player,grip}=window.workshopQA.snapshot();return {items,player,grip}})
  const screenshot=name=>game.screenshot({path:output+name+'.png'})
  await act('stand',0,.9,1.72,0,-.16)
  await act('step',60)
  await screenshot('kitchen')
  await check('physical inventory',async()=>{
    const s=await snap()
    const bodies=rows.filter(r=>s.items[r.id]).length
    assert.equal(bodies,rows.length)
    return {propBodies:bodies,concepts:new Set(rows.map(e=>e.concept)).size,counts:await game.evaluate(()=>window.workshopQA.counts())}
  })
  async function drive(label,sign){
    const e=entities.find(e=>e.name===label),id=e.id
    const hinge=e.components.some(c=>c.type==='assetHinge')
    const mass=e.components.find(c=>c.type==='rigidBody').mass
    return game.evaluate(({id,width,mass,hinge,sign})=>{
      const qa=window.workshopQA
      for(let i=0;i<150;i++){
        qa.act('push',id,0,0,sign*mass*.15,hinge?width*.42:0,0,0)
        qa.act('step',1)
      }
      return qa.snapshot().items[id]
    },{id,width:e.transform.scale[0],mass,hinge,sign})
  }
  const angle=q=>(2*Math.atan2(q[1],q[3])*180/Math.PI+540)%360-180
  for(const label of ['refrigerator door','cupboard door','microwave door','drawer']){
    await check(label,async()=>{
      const initial=(await snap()).items[ids[label]]
      const open=await drive(label,1),closed=await drive(label,-1)
      const hinge=label!=='drawer'
      const travel=hinge?Math.abs(angle(open.q)):open.p[2]-initial.p[2]
      const returned=hinge?Math.abs(angle(closed.q)):Math.abs(closed.p[2]-initial.p[2])
      const passed=hinge?Math.abs(travel-105)<1 && returned<4:Math.abs(travel-.32)<.015 && returned<.015
      return {passed,travel,returned,unit:hinge?'degrees':'metres',initial,open,closed}
    })
  }
  await drive('drawer',1)
  await check('aisle with open drawer',async()=>{
    await act('stand',-.21,.9,1.82,0,0)
    const before=await snap()
    await game.keyboard.down('w')
    try{await game.waitForFunction(()=>window.workshopQA.snapshot().player[2]<-.77,undefined,{timeout:6500})}
    finally{await game.keyboard.up('w')}
    const end=await snap()
    const extension=end.items[ids.drawer].p[2]-rows.find(r=>r.label==='drawer').position[2]
    await screenshot('aisle')
    return {passed:extension>.29,start:before.player,end:end.player,extension}
  })
  await act('stand',0,.9,1.65,0,0)
  await drive('drawer',1)
  await drive('cupboard door',1)
  // Probe from standing or crouched aisle positions, using the normal interaction ray and its reach limit.
  async function aim(label,crouched=false){
    return game.evaluate(({id,crouched})=>{
      const qa=window.workshopQA,s=qa.snapshot(),p=s.items[id].p
      const eyes=crouched?1.06:1.675
      const starts=[[0,-.77],[-.38,-.76],[-.62,-.78],[-1.16,-.76],[-1.52,-.63],[.54,-.64],[.78,-.58],[.85,-.13],[.69,.10],[1.45,-.04],[-.2,.4],[-.20,.76],[-.21,1.20],[-.89,1.73],[-1.52,1.70]]
      const models=s.models.filter(m=>m.id===id).map(m=>m.position)
      const targets=[...models,...[.045,.015,.09,.2,.4,.65,.85].map(d=>[p[0],p[1]+d,p[2]])]
      for(const [x,z] of starts){
        for(const [tx,ty,tz] of targets){
          const dx=tx-x,dz=tz-z,yaw=Math.atan2(dx,-dz),pitch=Math.atan2(ty-eyes,Math.hypot(dx,dz))
          qa.act('stand',x,crouched?.58:.9,z,yaw,pitch)
          const hit=qa.act('target')
          if(hit?.id===id)return {from:[x,crouched?.58:.9,z],yaw,pitch,hit}
        }
      }
      return null
    },{id:ids[label],crouched})
  }
  await check('reachable instances',async()=>{
    const hits={}
    for(const r of rows.filter(r=>!r.shell)) hits[r.label]=await aim(r.label)
    await game.keyboard.down('ControlLeft')
    try{
      await act('step',2)
      for(const r of rows.filter(r=>!r.shell&&!hits[r.label]))hits[r.label]=await aim(r.label,true)
      const low=await aim('shelf mug',true)
      const state=await snap();const utensils=Object.fromEntries(['drawer','spoon','fork'].map(k=>[k,state.items[ids[k]].p]));return {utensils,passed:Object.values(hits).every(Boolean)&&!!low,standingOrCrouched:hits,crouchedShelfMug:low}
    }finally{await game.keyboard.up('ControlLeft');await act('stand',0,.9,.8,0,0);await act('step',2)}
  })
  await check('shelf to table',async()=>{
    await game.keyboard.down('ControlLeft')
    let acquired
    try{
      await act('step',2)
      acquired=await aim('shelf mug',true)
      assert.ok(acquired,'cupboard shelf mug reachable while crouched')
      await game.keyboard.press('e')
      const held=await snap()
      assert.equal(held.grip?.id,ids['shelf mug'])
      const start=held.items[ids['shelf mug']].p
      // Hold distance and orientation stay fixed as the controlled player fixture translates.
      // Pull the mug clear of the shelf, then carry it to a free point on the near table edge.
      const moved=await game.evaluate(({id,start,pose})=>{
        const qa=window.workshopQA
        const from=pose.from
        for(const [dx,dy,dz] of [[0,.02,.68],[0,.55,.68],[-.46,.57,1.54],[-.56,.57,1.80]]){
          const wanted=[from[0]+dx,from[1]+dy,from[2]+dz]
          const initial=qa.snapshot().player
          for(let i=1;i<=45;i++){
            qa.act('stand',...wanted.map((v,j)=>initial[j]+(v-initial[j])*i/45),pose.yaw,pose.pitch)
            qa.act('step',1)
          }
        }
        // Lower the held body over a clear patch, then release after its motion settles.
        const goal=[-1.19,.79,.40]
        const eye=qa.snapshot().player.slice()
        for(let i=0;i<240;i++){
          const body=qa.snapshot().items[id]
          for(let j=0;j<3;j++)eye[j]+=Math.max(-.012,Math.min(.012,(goal[j]-body.p[j])*.05-body.v[j]*.008))
          qa.act('stand',...eye,pose.yaw,pose.pitch)
          qa.act('step',1)
        }
        const held=qa.snapshot()
        qa.act('drop')
        qa.act('stand',0,.9,1.5,0,-.28)
        qa.act('step',150)
        return {grip:held.grip?.id,p:held.items[id].p,velocity:held.items[id].v,settled:qa.snapshot().items[id].p}
      },{id:ids['shelf mug'],start,pose:acquired})
      assert.equal(moved.grip,ids['shelf mug'])
      const dropped=moved.settled
      await aim('shelf mug')
      await screenshot('transferred-mug')
      return {passed:dropped[1]>=.718 && dropped[1]<.78 && Math.abs(dropped[0]+1.13)<.55 && Math.abs(dropped[2]-.43)<.34,start,held:moved,dropped}
    }finally{await game.keyboard.up('ControlLeft');await act('step',2)}
  })
  await check('individual loss recovery',async()=>{
    const id=ids['shelf mug'],expected=rows.find(r=>r.id===id).position
    const before=(await snap()).items[ids['table mug']].p
    const restored=await game.evaluate(id=>{
      const qa=window.workshopQA
      qa.act('place',id,0,-10,0)
      const lost=qa.snapshot().items[id].p
      qa.act('step',1)
      return {lost,restored:qa.snapshot().items[id].p}
    },id)
    const after=(await snap()).items[ids['table mug']].p
    return {passed:Math.hypot(...restored.restored.map((v,i)=>v-expected[i]))<.01 && Math.hypot(...after.map((v,i)=>v-before[i]))<.01,...restored,expected,otherMugBefore:before,otherMugAfter:after}
  })
  await check('vocabulary hunt',async()=>{
    assert.ok(await aim('table mug'))
    await game.keyboard.press('f')
    const inspection=game.getByLabel('Object inspection')
    await inspection.getByRole('heading',{name:'マグカップ'}).waitFor({timeout:5000})
    await screenshot('inspection')
    await inspection.getByRole('button',{name:/close/i}).click()
    await game.keyboard.press('Tab')
    await game.getByRole('button',{name:'Start hunt'}).click()
    const hunt=game.getByRole('region',{name:'Vocabulary hunt'})
    await hunt.getByText('マグカップ',{exact:true}).waitFor()
    assert.ok(await aim('table mug'))
    await game.keyboard.press('e')
    const message=await hunt.getByRole('status').filter({hasText:'Hunt complete!'}).innerText({timeout:5000})
    await screenshot('hunt')
    return {message,entity:ids['table mug']}
  })
  await check('all Japanese inspections',async()=>{
    const registry=JSON.parse(await readFile('apps/game/public/packs/ja-fixture-3.json','utf8'))
    const japanese=registry.packs.find(p=>p.id==='ja-fixture'&&p.version===3&&p.targetLanguage==='ja')
    assert.ok(japanese,'Japanese kitchen pack is available')
    const concepts=[...new Set(rows.map(row=>row.concept))].sort()
    assert.equal(concepts.length,20)
    assert.equal(registry.concepts.length,20)
    assert.deepEqual(registry.concepts.map(c=>c.id).sort(),concepts)
    if(audition){
      const tableBindings=entities.filter(e=>e.components.some(c=>c.type==='inspectable'&&c.conceptId==='table')).map(e=>e.id)
      assert.deepEqual(tableBindings,['kitchen.table-0a1e944d-5cbd-4eec-90f3-c6292aa2f2d4'])
    }
    const inventory=concepts.map(concept=>{
      const senses=japanese.senses.filter(s=>s.conceptId===concept&&s.preferred)
      assert.equal(senses.length,1,concept+' has one preferred sense')
      const sense=senses[0]
      const lexeme=japanese.lexemes.find(l=>l.id===sense.lexemeId)
      const gloss=japanese.glosses.find(g=>g.senseId===sense.id&&g.language==='en')
      assert.ok(lexeme?.writtenForm&&lexeme.reading&&gloss?.text,concept+' entry is complete')
      return [concept,gloss.text,lexeme.writtenForm,lexeme.reading]
    })
    const kana=text=>text.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60))
    const panel=game.getByLabel('Object inspection')
    const observed=[]
    const productionPlayed=[]
    await game.getByRole('button',{name:/Resume/}).click()
    for(const [concept,english,japanese,reading] of inventory){
      const row=rows.find(r=>r.concept===concept && !r.shell &&
        (concept!=='table'||r.label==='dining table') && (concept!=='mug'||r.label==='table mug'))
      let pose=await aim(row.label)
      if(!pose){
        await game.keyboard.down('ControlLeft')
        await act('step',2)
        pose=await aim(row.label,true)
      }
      assert.equal(pose?.hit.conceptId,concept,'aim at '+row.label)
      if(audition)await game.locator('.target').filter({hasText:row.label}).waitFor()
      if(audition)await screenshot(concept+'-target')
      await game.keyboard.press('f')
      await panel.getByRole('heading',{name:japanese,exact:true}).waitFor({timeout:5000})
      const seen={
        concept,id:row.id,object:await panel.locator('small').innerText(),
        word:await panel.getByRole('heading').innerText(),reading:await panel.locator('p[lang=ja]').innerText(),
        gloss:await panel.locator('p').nth(1).innerText()
      }
      assert.equal(seen.object,'Aimed object · '+row.id)
      assert.equal(kana(seen.reading),kana(reading),concept+' reading')
      assert.equal(seen.gloss,english.toLowerCase())
      if(candidateReview)seen.candidate=await candidateReview.audition(game,panel,seen,draft.sha256)
      if(productionCatalogReplay){
        const catalog=await Promise.race([
          productionCatalogResponse,
          game.waitForTimeout(10000).then(()=>{throw Error('Production audio catalog was not loaded')})
        ])
        assert.equal(catalog.schemaVersion,1)
        const expected=selectedKitchen.find(clip=>clip.conceptId===concept)
        assert.ok(expected,'Production selector is missing '+concept)
        assert.equal(expected.writtenForm,seen.word,concept+' reviewed written form')
        assert.equal(expected.reading,seen.reading,concept+' reviewed reading')
        assert.equal(expected.gloss,seen.gloss,concept+' reviewed gloss')
        const clip=catalog.pronunciations.find(item=>item.id===expected.id&&item.version===expected.version)
        assert.ok(clip,'Production browser catalog is missing '+expected.id)
        assert.equal(clip.status,'verified')
        assert.equal(clip.sha256,expected.sha256)
        assert.equal(clip.audioUrl,'/pronunciation/'+expected.sha256+'.wav')
        assert.deepEqual(clip.review,expected.review)
        const player=panel.getByRole('region',{name:'Pronunciation'})
        assert.ok((await player.innerText()).includes('Synthesized voice · ja-JP'))
        await player.locator('details').locator('summary').click()
        const rights=player.locator('details')
        assert.ok((await rights.innerText()).includes(clip.rights.credit))
        assert.equal(await rights.getByRole('link').innerText(),clip.rights.license)
        assert.equal(await rights.getByRole('link').getAttribute('href'),clip.rights.licenseUrl)
        const path=new URL(clip.audioUrl,game.url()).pathname
        const start=await game.evaluate(()=>window.cnt002PronunciationEvents.length)
        const servedResponse=game.waitForResponse(response=>new URL(response.url()).pathname===path)
        await player.getByRole('button',{name:'Play pronunciation'}).click()
        const audioResponse=await servedResponse
        assert.ok([200,206].includes(audioResponse.status()),concept+' production audio response')
        const audioBytes=await readFile('content/audio/'+expected.audioUrl)
        const contentRange=audioResponse.headers()['content-range']
        if(audioResponse.status()===206){
          assert.match(contentRange??'',new RegExp('^bytes 0-\\d+/'+audioBytes.length+'$'),concept+' audio byte range')
        }
        await game.waitForFunction(({start,path})=>
          window.cnt002PronunciationEvents.slice(start).some(event=>event.type==='ended'&&event.path===path),
        {start,path},{timeout:10000})
        const events=await game.evaluate(index=>window.cnt002PronunciationEvents.slice(index),start)
        assert.ok(events.some(event=>event.type==='playing'&&event.path===path),concept+' began playback')
        const ended=events.find(event=>event.type==='ended'&&event.path===path)
        assert.ok(ended.currentTime>0,concept+' completed playback')
        assert.ok(Math.abs(ended.duration*1000-clip.durationMs)<2,concept+' duration')
        seen.productionClip={
          id:clip.id,version:clip.version,sha256:clip.sha256,review:clip.review,
          audioUrl:clip.audioUrl,httpStatus:audioResponse.status(),contentRange,audioBytes:audioBytes.length,events
        }
        productionPlayed.push({concept,id:clip.id,version:clip.version,sha256:clip.sha256})
      }
      observed.push(seen)
      if(concept==='cupboard'&&!productionCatalogReplay)await screenshot('cupboard-entry')
      if(productionCatalogReplay)await screenshot(concept+'-entry')
      await panel.getByRole('button',{name:/close/i}).click()
      await game.keyboard.up('ControlLeft')
      await act('stand',0,.9,.8,0,0)
      await act('step',2)
    }
    assert.equal(await game.getByLabel('Session discoveries').innerText(),'Discoveries 20')
    if(productionCatalogReplay){
      const expected=selectedKitchen.map(clip=>({concept:clip.conceptId,id:clip.id,version:clip.version,sha256:clip.sha256}))
        .sort((a,b)=>a.concept.localeCompare(b.concept))
      assert.deepEqual(productionPlayed.slice().sort((a,b)=>a.concept.localeCompare(b.concept)),expected)
      const origin=new URL(game.url()).origin
      assert.ok(productionRequests.some(item=>item.path==='/pronunciation/catalog.json'&&item.status===200&&item.origin===origin))
      const audioResponses=productionRequests.filter(item=>item.path.endsWith('.wav'))
      assert.equal(new Set(audioResponses.map(item=>item.path)).size,20,'All production audio files must be served')
      assert.ok(audioResponses.every(item=>[200,206].includes(item.status)&&item.origin===origin),'Audio must come from the game server')
      assert.ok(productionPlayed.every(clip=>audioResponses.some(item=>item.path.endsWith(clip.sha256+'.wav'))),'Every played clip must have a production response')
      report.productionCatalog={source:'game server /pronunciation/catalog.json',origin,testFixture:false,
        selected:expected,requests:productionRequests}
    }
    return {observed,discoveries:20,productionPlayed:productionCatalogReplay?productionPlayed:undefined}
  })
  await game.close()
  await editor.getByRole('button',{name:'Play',exact:true}).click()
  const frame=editor.frameLocator('iframe')
  await frame.locator('canvas').waitFor()
  await editor.waitForFunction(()=>window.editorPreviewQA.state().timerStage===null)
  await editor.getByRole('button',{name:'Exit to editor'}).evaluate(el=>el.click())
  await editor.locator('[data-play-receipt]').waitFor({state:'attached'})
  report.exit=JSON.parse(await editor.locator('[data-play-receipt]').textContent())
  assert.equal(report.exit.after,draft.sha256)
  assert.equal(report.exit.before,draft.sha256)
  assert.ok(Object.values(report.exit.resources.after).every(n=>n===0))
}finally{
  await writeFile(output+'browser.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
  await playbackFixture?.dispose()
}
if(Object.values(report.checks).some(c=>!c.passed)||report.errors.length)process.exitCode=1
