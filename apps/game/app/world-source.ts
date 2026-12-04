import {worldSchema} from '@room/schemas'
import {appPath} from './app-path'

export async function readWorld(pin:string,baseURL='/'){
  const match=/^([a-z][a-z0-9.-]*)@([1-9][0-9]*)$/.exec(pin)
  if(!match)throw Error('Invalid world revision '+pin)
  const response=await fetch(appPath(baseURL,'/worlds/'+match[1]+'-v'+match[2]+'.json'))
  if(!response.ok)throw Error('World '+pin+' HTTP '+response.status)
  const world=worldSchema.parse(await response.json())
  if(world.id+'@'+world.version!==pin)throw Error('World revision mismatch for '+pin)
  return world
}
export async function readConstruction(token:string){
  const editor=new URLSearchParams(location.search).get('editor')
  const host=window.parent!==window?window.parent:window.opener
  if(!editor||!host)throw Error('Open this shell from its editor draft.')
  const source:Window=host
  return new Promise<ReturnType<typeof worldSchema.parse>>((resolve,reject)=>{
    const timeout=window.setTimeout(()=>{cleanup();reject(Error('Editor snapshot unavailable. Open the shell again from its draft.'))},10000)
    function cleanup(){window.clearTimeout(timeout);window.removeEventListener('message',receive)}
    function receive(event:MessageEvent){
      if(event.source!==source||event.origin!==editor||event.data?.type!=='structure-world'||event.data.token!==token)return
      cleanup()
      try{resolve(worldSchema.parse(event.data.world))}catch(error){reject(error)}
    }
    window.addEventListener('message',receive)
    source.postMessage({type:'structure-request',token},editor)
  })
}
