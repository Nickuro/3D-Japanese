import assert from 'node:assert/strict'
import {writeFile,readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const dir='evidence/editor-drafts/'
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1440,height:980}})
  await page.goto(process.env.GAME_URL)
  await page.locator('.viewport[data-ready=true]').waitFor()
  await page.getByText('Vocabulary fixture validator',{exact:true}).click()
  const input=page.getByLabel('Vocabulary fixture JSON'),status=page.locator('.vocab [role=status]')
  const fixture=JSON.parse(await readFile('apps/editor/app/vocabulary-fixture.json','utf8'))
  async function check(data){await input.fill(JSON.stringify(data,null,2));await page.getByRole('button',{name:'Validate vocabulary'}).click();return status.innerText()}
  assert.equal(await check(fixture),'Valid vocabulary fixture')
  const rows=await page.locator('.vocab tbody tr').allTextContents()
  assert.ok(rows[0].includes('マグカップ')&&rows[1].includes('mug'))
  await page.locator('.vocab').screenshot({path:dir+'languages.png'})
  const rejected=[]
  for(const [field,mutate,pattern] of [
    ['lexeme',p=>p.senses[0].lexemeId='absent',/lexemeId/],['concept',p=>p.senses[0].conceptId='absent',/conceptId/],
    ['gloss sense',p=>p.glosses[0].senseId='absent',/senseId/],['no preferred',p=>p.senses[0].preferred=false,/one preferred/],
    ['two preferred',p=>{p.senses.push({...p.senses[0],id:'alternate'});p.glosses.push({...p.glosses[0],senseId:'alternate'})},/one preferred/],
    ['Japanese reading',p=>p.lexemes[0].reading='abc',/kana reading/]
  ]){
    const d=structuredClone(fixture);mutate(d.packs[0]);const error=await check(d);assert.match(error,pattern);rejected.push({field,error})
  }
  const synonyms=structuredClone(fixture),p=synonyms.packs[0]
  p.senses.push({...p.senses[0],id:'alternate',preferred:false});p.glosses.push({...p.glosses[0],senseId:'alternate'})
  assert.equal(await check(synonyms),'Valid vocabulary fixture')
  await writeFile(dir+'languages.json',JSON.stringify({browser:browser.version(),rows,rejected,onePreferredWithAlternate:true},null,2))
}finally{await browser.close()}
