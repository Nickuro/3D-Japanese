import {editorDraftSchema,worldSchema,type EditorDocument,type WorldManifest} from '@room/schemas'
import {palette} from './palette'
import {validateObjects} from './object-validation'
import {compileStructure,type Structure} from './structure'

export function canonical(value:unknown):string{
  return JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
    Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])):v)
}
export function composeWorld(structure:Structure,objects:WorldManifest){
  const shell=compileStructure(structure)
  const dependencies=[...shell.dependencies]
  for(const pin of objects.dependencies)if(!dependencies.some(d=>d.id===pin.id&&d.version===pin.version))dependencies.push(pin)
  return worldSchema.parse({...shell,entities:[...shell.entities,...objects.entities],dependencies})
}
export function documentFor(structure:Structure|null,objects:WorldManifest):EditorDocument{
  const checked=validateObjects(objects)
  const world=structure?composeWorld(structure,checked):checked
  const assets=world.dependencies.map(pin=>{
    if(pin.id==='box'&&pin.version===1)return {...pin,sha256:null,parts:[]}
    const entry=palette.find(p=>p.key===pin.id+'@'+pin.version)
    if(!entry)throw Error('assets · Unknown pinned asset '+pin.id+'@'+pin.version)
    return {...pin,sha256:entry.asset.sha256,parts:entry.asset.parts}
  }).sort((a,b)=>a.id.localeCompare(b.id)||a.version-b.version)
  return editorDraftSchema.parse({schemaVersion:1,structure,objects:checked,assets})
}
async function checksum(text:string){
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
}
export async function encodeDraft(draft:EditorDocument){
  return JSON.stringify({format:'object-study-draft',schemaVersion:1,sha256:await checksum(canonical(draft)),draft},null,2)
}
export async function decodeDraft(text:string){
  const file=JSON.parse(text)
  if(file?.format!=='object-study-draft')throw Error('format · Expected an Object Study editor draft')
  if(file.schemaVersion!==1||file.draft?.schemaVersion!==1)throw Error('schemaVersion · Unsupported draft version')
  if(file.sha256!==await checksum(canonical(file.draft)))throw Error('sha256 · Draft checksum mismatch')
  const parsed=editorDraftSchema.parse(file.draft)
  const checked=documentFor(parsed.structure,parsed.objects)
  if(canonical(checked)!==canonical(file.draft))throw Error('draft · Unexpected fields or mismatched asset digest or part definitions')
  return checked
}
