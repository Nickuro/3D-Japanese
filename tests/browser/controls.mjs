import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage();await p.route('**/*.wasm',r=>r.abort())
 await p.goto('http://127.0.0.1:3000');await p.getByRole('button',{name:'Retry'}).waitFor()
 await p.unroute('**/*.wasm');await p.getByRole('button',{name:'Retry'}).click()
 await p.getByRole('button',{name:'Controls'}).click()
 const key=p.locator('label').filter({hasText:'forward'}).getByRole('button')
 await key.focus();await p.keyboard.press('KeyI');assert.equal(await key.innerText(),'KeyI')
 await p.getByRole('button',{name:'Enter workshop'}).click()
 await p.keyboard.down('KeyI');await p.waitForTimeout(200);await p.keyboard.up('KeyI')
 const get=()=>p.evaluate(()=>window.workshopQA.snapshot())
 const standing=await get();assert(standing.player[2]<1.3)
 await p.keyboard.down('ControlLeft');await p.waitForTimeout(150);const crouched=await get();await p.keyboard.up('ControlLeft')
 assert(crouched.player[1]<standing.player[1]-0.15)
 await p.waitForTimeout(200);await p.keyboard.press('Space');await p.waitForTimeout(150);const jump=await get();assert(jump.player[1]>1.1,JSON.stringify({standing:standing.player,crouched:crouched.player,jump:jump.player}))
 await p.mouse.move(80,70);await p.waitForTimeout(100);const look=await get()
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await p.getByRole('heading',{name:'Paused'}).waitFor()
 assert.equal(await p.evaluate(()=>document.pointerLockElement),null)
 await writeFile('evidence/controls.json',JSON.stringify({retry:'passed',remap:'KeyI',standing:standing.player,crouched:crouched.player,jump:jump.player,yaw:look.yaw,focus:'paused'},null,2))
}finally{await b.close()}

