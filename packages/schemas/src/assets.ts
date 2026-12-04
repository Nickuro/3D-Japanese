import {z} from 'zod'
export const materialProfile=z.enum(['wood','ceramic','metal','glass','fabric','plastic'])
export type MaterialProfile=z.infer<typeof materialProfile>
const text=z.string().trim().min(1)
const vector=z.tuple([z.number(),z.number(),z.number()])
export const assetManifest=z.object({
 schemaVersion:z.literal(1),id:z.string().regex(/^[a-z][a-z0-9.-]*$/),version:z.number().int().positive(),
 title:text,model:z.string().regex(/^\/fixtures\/[a-z0-9.-]+\.glb$/),sha256:z.string().regex(/^[a-f0-9]{64}$/),
 dimensions:vector.refine(v=>v.every(n=>n>0)),pivot:z.string().regex(/^PIVOT_/),
 meshes:z.array(z.object({node:z.string().regex(/^MESH_/),profile:materialProfile})).min(1),
 colliders:z.array(z.object({node:z.string().regex(/^COL_/),shape:z.enum(['box','cylinder'])})).min(1),
 parts:z.array(z.object({node:z.string().regex(/^PART_/),pivot:z.string().regex(/^PIVOT_/),collider:z.string().regex(/^COL_/),axis:vector.refine(v=>Math.abs(Math.hypot(...v)-1)<0.001),limitsDegrees:z.tuple([z.number(),z.number()]).refine(([lo,hi])=>lo<=hi)})),
 source:z.object({creator:text,path:text,history:text}),licence:z.object({id:text,terms:text,attribution:text})
}).superRefine((a,ctx)=>{
 const names=[...a.meshes,...a.colliders,...a.parts].map(n=>n.node)
 if(new Set(names).size!==names.length)ctx.addIssue({code:'custom',path:['meshes'],message:'Duplicate asset node'})
 a.parts.forEach((p,i)=>{if(!a.colliders.some(c=>c.node===p.collider))ctx.addIssue({code:'custom',path:['parts',i,'collider'],message:'Unknown collider '+p.collider})})
})
export const assetRegistry=z.array(assetManifest).refine(a=>new Set(a.map(v=>v.id+'@'+v.version)).size===a.length,'Duplicate asset revision')
export type AssetManifest=z.infer<typeof assetManifest>
