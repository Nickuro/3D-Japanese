import {assetRegistry} from '@room/schemas'
import registry from '../../game/public/fixtures/kitchen-registry.json'
import approvals from './approved-revisions.json'

// Review applies to the exact binary validated by AST-005.
export const palette=assetRegistry.parse(registry).flatMap(asset=>{
  const approval=approvals.find(a=>a.id===asset.id && a.version===asset.version && a.sha256===asset.sha256)
  return approval?[{asset,concept:approval.concept,key:asset.id+'@'+asset.version}]:[]
}).sort((a,b)=>a.key.localeCompare(b.key))
