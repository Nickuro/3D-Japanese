import {vocabularySchema,worldSchema,type WorldEntity,type WorldManifest} from '@room/schemas'
import {palette} from './palette'
import kitchenVocabulary from '../../game/public/packs/ja-fixture-3.json'
export const vocabulary=vocabularySchema.parse(kitchenVocabulary)
export const revisionOf=(e:WorldEntity)=>palette.find(p=>p.asset.id===e.asset.id&&p.asset.version===e.asset.version)?.asset
export function validateObjects(world:WorldManifest){
  const result=worldSchema.safeParse(world)
  if(!result.success){
    const issue=result.error.issues[0]!,index=issue.path[1]
    const entity=issue.path[0]==='entities'&&typeof index==='number'?world.entities[index]?.id:undefined
    throw Error((entity?entity+' · ':'')+issue.path.join('.')+' · '+issue.message)
  }
  for(const e of result.data.entities){
    const asset=revisionOf(e)
    function invalid(field:string,value:string){throw Error(e.id+' · '+field+' · '+value)}
    if(!asset&&!(e.asset.id==='box'&&e.asset.version===1))invalid('asset','Unknown approved revision '+e.asset.id+'@'+e.asset.version)
    const volumes=e.volumes??[]
    if(new Set(volumes.map(v=>v.node)).size!==volumes.length)invalid('volumes.node','Duplicate volume name')
    const joints=e.components.filter(c=>['hinged','sliding','assetHinge'].includes(c.type))
    if(joints.length>1)invalid('components','Choose one joint per entity')
    for(const c of e.components){
      if(c.type==='assetHinge'&&!asset?.parts.some(p=>p.node===c.node))invalid('assetHinge.node','Unknown pinned part '+c.node)
      if((c.type==='hinged'||c.type==='sliding')&&c.node!=='root')invalid(c.type+'.node','Expected root, received '+c.node)
      if(c.type==='container'&&!volumes.some(v=>v.node===c.volumeNode))invalid('container.volumeNode','Unknown volume '+c.volumeNode)
      if(c.type==='inspectable'&&!vocabulary.concepts.some(v=>v.id===c.conceptId))invalid('inspectable.conceptId','Unknown concept '+c.conceptId)
    }
    if(joints.length&&!e.components.some(c=>c.type==='rigidBody'&&c.motionType==='dynamic'))invalid('rigidBody.motionType','A joint needs a dynamic body')
  }
  return result.data
}
