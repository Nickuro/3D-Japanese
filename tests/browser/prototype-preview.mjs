import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
const port=process.env.PROTOTYPE_PORT ?? '3226'
const env={...process.env,NUXT_IGNORE_LOCK:'1',GAME_URL:'http://127.0.0.1:'+port}
const args=process.argv.slice(2)
const production=args[0]==='--production'
if(production)args.shift()
const command=production?['.output/server/index.mjs']:['node_modules/nuxt/bin/nuxt.mjs','dev','--no-fork','--host','127.0.0.1','--port',port]
const server=spawn(process.execPath,command,{cwd:process.env.PREVIEW_APP==='editor'?'apps/editor':'apps/game',env:{...env,NITRO_HOST:'127.0.0.1',NITRO_PORT:port},windowsHide:true,stdio:'inherit'})
try{
  let ready=false
  for(let i=0;i<120;i++){
    if(server.exitCode!==null)throw Error('Game server exited')
    try{ready=(await fetch(env.GAME_URL)).ok}catch{}
    if(ready)break
    await wait(500)
  }
  if(!ready)throw Error('Game server unavailable')
  for(const script of args){
    const child=spawn(process.execPath,[script],{env,windowsHide:true,stdio:'inherit'})
    const [code]=await once(child,'exit')
    if(code!==0){process.exitCode=1;break}
  }
}finally{server.kill()}
