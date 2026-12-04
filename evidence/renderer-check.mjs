import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage()
  page.on('pageerror',e=>console.error(e.message))
  await page.goto('http://127.0.0.1:3000')
  await page.getByText('Workshop ready',{exact:false}).first().waitFor({timeout:90000})
  assert.equal(await page.locator('canvas').count(),1)
  await page.screenshot({path:'evidence/renderer.png'})
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args) {
      return type.includes('webgl')?null:original.call(this,type,...args)
    }
  })
  await page.reload()
  await page.getByText(/Enable WebGL 2 hardware acceleration/).first().waitFor()
  console.log('PASS: client canvas rendered and disabled WebGL produced recovery guidance')
} finally { await browser.close() }
