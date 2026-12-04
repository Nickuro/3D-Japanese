import assert from 'node:assert/strict'
export async function configure(page){
  const button=name=>page.getByRole('button',{name,exact:true})
  const kind=page.getByLabel('Component type',{exact:true}),reference=page.getByLabel('Component reference')
  const errors=[],entities={}
  async function place(pin,x){
    await page.getByRole('searchbox').fill(pin)
    await page.locator('[data-pin="'+pin+'"]').click()
    await page.getByLabel('X',{exact:true}).fill(String(x))
    await page.locator('.placement button[type=submit]').click()
    return page.locator('[data-field=id]').innerText()
  }
  const components=async()=>JSON.parse(await page.locator('[data-components]').innerText())
  async function rejected(value,field,id){
    const before=await components()
    await reference.fill(value);await button('Apply component').click()
    const message=await page.getByRole('alert').innerText()
    assert.ok(message.includes(id)&&message.includes(field),message)
    assert.deepEqual(await components(),before)
    errors.push({id,field,message})
  }
  const door=await place('kitchen.cupboard-door@1',1.2)
  await kind.selectOption('Hinge');await reference.fill('PART_door');await button('Apply component').click()
  assert.ok((await components()).some(c=>c.type==='assetHinge'&&c.node==='PART_door'))
  await rejected('PART_missing','assetHinge.node',door)
  entities.door={id:door,components:await components()}
  const drawer=await place('kitchen.drawer@1',-.75)
  await kind.selectOption('Slider');await reference.fill('root')
  await page.getByLabel('Maximum (m)',{exact:true}).fill('.37');await button('Apply component').click()
  assert.ok((await components()).some(c=>c.type==='sliding'&&c.maxDistance===.37))
  await rejected('PART_door','sliding.node',drawer)
  await kind.selectOption('Container');await button('Define volume').click()
  await reference.fill('VOLUME_storage');await button('Apply component').click()
  assert.ok((await components()).some(c=>c.type==='container'&&c.volumeNode==='VOLUME_storage'))
  await rejected('VOLUME_absent','container.volumeNode',drawer)
  entities.drawer={id:drawer,components:await components()}
  const mug=await place('kitchen.mug@1',.35)
  await kind.selectOption('Vocabulary');await reference.fill('mug');await button('Apply component').click()
  assert.ok((await components()).some(c=>c.type==='inspectable'&&c.conceptId==='mug'))
  await rejected('missing-concept','inspectable.conceptId',mug)
  entities.mug={id:mug,components:await components()}
  return {entities,errors}
}
