import {z} from 'zod'
import {worldSchema} from './world'
import {assetManifest} from './assets'
const id=z.string().min(1),n=z.number().finite(),positive=n.positive()
const version=z.number().int().positive()
const surface=z.enum(['tile','plaster'])
const opening=z.strictObject({id,kind:z.enum(['Door','Window']),offset:n.nonnegative(),width:positive,sill:n.nonnegative(),height:positive})
const corner=z.number().int().min(0).max(3)
export const structureSchema=z.strictObject({
  schemaVersion:z.literal(1),worldId:id,revision:version,height:positive,thickness:positive,
  floor:z.strictObject({id,x:n,z:n,width:positive,depth:positive,elevation:n,thickness:positive,tile:positive,material:surface}).nullable(),
  ceiling:z.strictObject({id,thickness:positive,material:surface}).nullable(),
  walls:z.array(z.strictObject({id,from:corner,to:corner,material:surface,openings:z.array(opening)})).max(4)
}).superRefine((d,ctx)=>{
  const issue=(path:(string|number)[],message:string)=>ctx.addIssue({code:'custom',path,message})
  if(!d.floor&&(d.walls.length||d.ceiling))issue(['floor'],'Shell requires a floor')
  if(d.ceiling&&d.walls.length!==4)issue(['ceiling'],'Ceiling requires four connected walls')
  const ids=new Set<string>(),sides=new Set<number>()
  function unique(value:string,path:(string|number)[]){if(ids.has(value))issue(path,'Duplicate structural ID '+value);ids.add(value)}
  if(d.floor)unique(d.floor.id,['floor','id'])
  if(d.ceiling)unique(d.ceiling.id,['ceiling','id'])
  d.walls.forEach((w,i)=>{
    if(sides.has(w.from)||w.to!==(w.from+1)%4)issue(['walls',i,'from'],'Invalid or duplicate perimeter edge')
    sides.add(w.from);unique(w.id,['walls',i,'id'])
    w.openings.forEach((o,j)=>unique(o.id,['walls',i,'openings',j,'id']))
  })
})
const pin=z.strictObject({id,version,sha256:z.string().regex(/^[a-f0-9]{64}$/).nullable(),parts:assetManifest.shape.parts})
export const editorDraftSchema=z.strictObject({schemaVersion:z.literal(1),structure:structureSchema.nullable(),objects:worldSchema,assets:z.array(pin)})
export type EditorDocument=z.infer<typeof editorDraftSchema>
