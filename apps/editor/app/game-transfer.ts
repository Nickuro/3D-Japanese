import type {WorldManifest} from '@room/schemas'
import {onMounted,onBeforeUnmount} from 'vue'

export function useGameTransfer(base:string){
  const pending=new Map<string,{window:Window,origin:string,world:WorldManifest}>()
  function receive(event:MessageEvent){
    if(event.data?.type!=='structure-request')return
    const token=event.data.token
    const snapshot=pending.get(token)
    if(!snapshot || event.source!==snapshot.window || event.origin!==snapshot.origin)return
    snapshot.window.postMessage({type:'structure-world',token,world:snapshot.world},snapshot.origin)
  }
  onMounted(()=>window.addEventListener('message',receive))
  onBeforeUnmount(()=>{window.removeEventListener('message',receive);pending.clear()})
  return (world:WorldManifest)=>{
    const game=new URL(base||location.origin)
    if(!base)game.port='3000'
    const token=crypto.randomUUID()
    game.searchParams.set('structure',token)
    game.searchParams.set('editor',location.origin)
    const win=window.open(game,'construction-'+token)
    if(!win)throw Error('Allow the game window to open and try again.')
    for(const [key,snapshot] of pending)if(snapshot.window.closed)pending.delete(key)
    pending.set(token,{window:win,origin:game.origin,world})
  }
}
