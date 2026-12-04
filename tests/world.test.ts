import { describe, it, expect } from 'vitest'
import { worldSchema } from '../packages/schemas/src/world'
const pose = { position: [0,1,0], rotation: [0,0,0,1], scale: [1,1,1] }
const asset = { id:'box', version:1 }
const entity = { id:'mug', name:'Mug', asset, transform:pose, components:[], enabled:true, tags:[] }
const world = { schemaVersion:1,id:'sandbox',version:1,name:'Sandbox',description:'Fixture', spawn:pose, environment:{ lightingProfile:'day',gravity:[0,-9.81,0] }, bounds:{minimum:[-4,-4,-4],maximum:[4,4,4]}, supportedLanguages:[], dependencies:[asset],entities:[entity] }
describe('world ingress', () => {
  it('loads a versioned manifest', () => expect(worldSchema.parse(world).entities[0]?.id).toBe('mug'))
  it.each([
    [{...world, schemaVersion:2},'schemaVersion'],
    [{...world, entities:[entity,entity]},'entities.1.id'],
    [{...world, spawn:{...pose, rotation:[0,0,0,0]}},'spawn.rotation'],
    [{...world, dependencies:[]},'entities.0.asset'],
    [{...world,entities:[{...entity,parentId:'mug'}]},'entities.0.parentId'],
    [{...world,spawn:{...pose,position:[NaN,0,0]}},'spawn.position.0']
  ] as const)('rejects invalid fields', (value, field) => {
    const result = worldSchema.safeParse(value)
    expect(result.error?.issues.map(i => i.path.join('.'))).toContain(field)
  })
})
