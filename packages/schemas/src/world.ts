import { z } from 'zod'

const id = z.string().trim().min(1)
const number = z.number().finite()
const version = z.number().int().positive()
const vector = z.tuple([number, number, number])
const axis = vector.refine(v => Math.abs(Math.hypot(...v) - 1) < 0.001, 'Expected unit axis')
const rotation = z.tuple([number, number, number, number]).refine(q => Math.abs(Math.hypot(...q) - 1) < 0.001, 'Expected normalized quaternion')
const transform = z.object({position: vector, rotation, scale: vector.refine(v => v.every(n => n > 0), 'Expected positive scale')})
const reference = z.object({ id, version })
const component = z.discriminatedUnion('type', [
  z.object({ type: z.literal('rigidBody'), motionType: z.enum(['static','dynamic','kinematic']), mass: number.nonnegative(), friction: number.nonnegative(), restitution: number.min(0).max(1) }),
  z.object({ type: z.literal('grabbable'), allowRotation: z.boolean(), allowThrowing: z.boolean(), maxHoldDistance: number.positive() }),
  z.object({ type: z.literal('structuralSurface'), owner:id, material:z.enum(['tile','plaster']), repeatMetres:number.positive() }),
  z.object({ type: z.literal('assetPhysics') }),
  z.object({ type: z.literal('assetHinge'), node: z.string().regex(/^PART_.+/) }),
  z.object({ type: z.literal('hinged'), node: id, pivot: vector, axis, minAngle: number, maxAngle: number }),
  z.object({ type: z.literal('sliding'), node: id, axis, minDistance: number, maxDistance: number }),
  z.object({ type: z.literal('resettable'), resetWhenLost: z.boolean() }),
  z.object({ type: z.literal('inspectable'), conceptId: id, interactionDistance: number.positive().optional() }),
  z.object({ type: z.literal('container'), volumeNode: id })
])
export const worldSchema = z.object({
  schemaVersion: z.literal(1), id, version, name: id, description: z.string(), spawn: transform,
  environment: z.object({ lightingProfile: id, gravity: vector, ambientAudio: id.optional() }),
  bounds: z.object({ minimum: vector, maximum: vector }),
  supportedLanguages: z.array(id), dependencies: z.array(reference),
  entities: z.array(z.object({ id, name: id, asset: reference, transform, parentId: id.optional(),
    volumes:z.array(z.object({node:z.string().regex(/^VOLUME_[a-zA-Z0-9_-]+$/),center:vector,size:vector.refine(v=>v.every(n=>n>0),'Expected positive volume dimensions')})).optional(),
    components: z.array(component), enabled: z.boolean(), tags: z.array(id) }))
}).superRefine((world, ctx) => {
  const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message })
  const dependencies = new Set(world.dependencies.map(ref => JSON.stringify([ref.id, ref.version])))
  const entities = new Map(world.entities.map(entity => [entity.id, entity]))
  const seen = new Set<string>()
  world.bounds.minimum.forEach((min, i) => {
    if (min >= world.bounds.maximum[i]!) issue(['bounds','maximum',i], 'Maximum must exceed minimum')
  })
  world.entities.forEach((entity, index) => {
    const path = ['entities',index]
    if (seen.has(entity.id)) issue([...path,'id'], 'Duplicate ID: ' + entity.id)
    seen.add(entity.id)
    if (!dependencies.has(JSON.stringify([entity.asset.id, entity.asset.version]))) issue([...path,'asset'], entity.id + ': missing pinned dependency ' + entity.asset.id)
    const parents = new Set([entity.id])
    let current = entity
    while (current.parentId) {
      const parent = entities.get(current.parentId)
      if (!parent || parents.has(parent.id)) {
        issue([...path,'parentId'], entity.id + (parent ? ': parent cycle through ' : ': missing parent ') + current.parentId)
        break
      }
      parents.add(parent.id)
      current = parent
    }
    const kinds = new Set<string>()
    entity.components.forEach((c, i) => {
      const prefix = [...path,'components',i]
      if (kinds.has(c.type)) issue([...prefix,'type'], entity.id + ': duplicate component')
      kinds.add(c.type)
      if (c.type === 'hinged' && c.maxAngle < c.minAngle) issue([...prefix,'maxAngle'], 'Inverted hinge limits')
      if (c.type === 'sliding' && c.maxDistance < c.minDistance) issue([...prefix,'maxDistance'], 'Inverted slider limits')
      if (c.type === 'rigidBody' && c.motionType === 'dynamic' && !c.mass) issue([...prefix,'mass'], 'Dynamic body requires mass')
    })
    if (kinds.has('structuralSurface')) {
      const body=entity.components.find(c=>c.type==='rigidBody')
      if(entity.asset.id!=='box'||entity.asset.version!==1||body?.motionType!=='static'||entity.parentId||kinds.has('assetPhysics'))
        issue([...path,'components'],entity.id+': structuralSurface requires a root-level static box@1')
    }
    if (kinds.has('assetPhysics') && !kinds.has('rigidBody')) issue([...path,'components'], entity.id + ': assetPhysics requires rigidBody')
    if (kinds.has('assetHinge')) {
      const body = entity.components.find(c => c.type === 'rigidBody')
      if (!kinds.has('assetPhysics') || body?.motionType !== 'dynamic' || kinds.has('hinged') || kinds.has('sliding'))
        issue([...path,'components'], entity.id + ': assetHinge requires assetPhysics, a dynamic body and a single joint')
    }
  })
})
export type WorldManifest = z.infer<typeof worldSchema>
export type WorldEntity = WorldManifest['entities'][number]
export type ComponentConfig = z.infer<typeof component>
export type Vector3Data = z.infer<typeof vector>

/** Resolved GLB geometry in body-local metres, including the instance scale. */
export type AssetBodyGeometry = {
  colliders: {node:string, shape:'box'|'cylinder', center:Vector3Data, size:Vector3Data, rotation?:[number,number,number,number]}[]
  hinges: {node:string, pivot:Vector3Data, axis:Vector3Data, limitsDegrees:[number,number]}[]
}
