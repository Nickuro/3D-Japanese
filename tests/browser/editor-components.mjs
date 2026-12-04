import {chromium} from 'playwright-core'
import {writeFile} from 'node:fs/promises'
import {configure} from './configure-components.mjs'
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1440,height:980}})
  await page.goto(process.env.GAME_URL);await page.locator('.viewport[data-ready=true]').waitFor()
  const receipt=await configure(page)
  await page.locator('.component-editor').scrollIntoViewIfNeeded()
  await page.screenshot({path:'evidence/editor-drafts/components.png'})
  await writeFile('evidence/editor-drafts/components.json',JSON.stringify({browser:browser.version(),...receipt},null,2))
}finally{await browser.close()}
