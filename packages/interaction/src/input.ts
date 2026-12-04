export const defaults={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',jump:'Space',crouch:'ControlLeft',sprint:'ShiftLeft',rotate:'KeyR',use:'KeyE',inspect:'KeyF',journal:'Tab'}
export type Bindings=typeof defaults
type Controls={ pause:(journal:boolean)=>void,look:(x:number,y:number,rotate:boolean)=>void,use:()=>void,inspect:()=>void,throw:()=>void,distance:(delta:number)=>void }
export function bindInput(canvas:HTMLCanvasElement, actions:Controls, bindings:Bindings){
  const keys=new Set<string>()
  let active=false, jump=false, dragLook=false
  const events=new AbortController()
  const signal=events.signal
  function clear(){keys.clear();jump=false;active=false;dragLook=false}
  document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==canvas&&active)actions.pause(false)},{signal})
  window.addEventListener('blur',()=>{if(active)actions.pause(false)},{signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)actions.pause(false)},{signal})
  window.addEventListener('keydown',e=>{
    if(!active) return
    if(e.code==='Escape'||e.code===bindings.journal){e.preventDefault();actions.pause(e.code===bindings.journal);return}
    if(!Object.values(bindings).includes(e.code))return
    e.preventDefault();keys.add(e.code)
    if(!e.repeat&&e.code===bindings.jump)jump=true
    if(!e.repeat&&e.code===bindings.use)actions.use()
    if(!e.repeat&&e.code===bindings.inspect)actions.inspect()
  },{signal})
  window.addEventListener('keyup',e=>keys.delete(e.code),{signal})
  document.addEventListener('mousemove',e=>{
    if(active && !dragLook)actions.look(e.movementX,e.movementY,keys.has(bindings.rotate))
  },{signal})
  let dragPoint: {id:number,x:number,y:number}|undefined
  let dragged=false
  canvas.addEventListener('pointerup',e=>{
    if(active && e.button===2 && (!dragLook || (dragPoint?.id===e.pointerId && !dragged)))actions.inspect()
  },{signal})
  canvas.addEventListener('pointerdown',e=>{
    if(active && dragLook && e.button===2){
      dragged=false
      dragPoint={id:e.pointerId,x:e.clientX,y:e.clientY}
      canvas.setPointerCapture(e.pointerId)
    }
  },{signal})
  canvas.addEventListener('lostpointercapture',()=>{dragPoint=undefined},{signal})
  document.addEventListener('pointermove',e=>{
    if(!active || !dragLook || !(e.buttons & 2))return
    const previous=dragPoint?.id===e.pointerId ? dragPoint : undefined
    if(e.movementX || e.movementY || (previous && (previous.x!==e.clientX || previous.y!==e.clientY)))dragged=true
    actions.look(previous ? e.clientX-previous.x : e.movementX,previous ? e.clientY-previous.y : e.movementY,keys.has(bindings.rotate))
    dragPoint={id:e.pointerId,x:e.clientX,y:e.clientY}
  },{signal})
  canvas.addEventListener('mousedown',e=>{if(!active)return;e.preventDefault();if(e.button===0)actions.use();if(e.button===1)actions.throw()},{signal})
  canvas.addEventListener('contextmenu',e=>e.preventDefault(),{signal})
  canvas.addEventListener('wheel',e=>{if(active){e.preventDefault();actions.distance(-Math.sign(e.deltaY)*0.16)}},{passive:false,signal})
  return { async enter(){
      canvas.focus({preventScroll:true})
      try {
        await canvas.requestPointerLock()
        active=document.pointerLockElement===canvas
        if(!active) throw new Error('Pointer lock was declined')
        dragLook=false
        return 'locked'
      } catch {
        dragLook=true;active=true
        return 'drag'
      }
    },clear,
    sample(yaw:number){const pressed=(action:keyof Bindings)=>Number(keys.has(bindings[action]))
      const input={yaw,forward:pressed('forward')-pressed('back'),side:pressed('right')-pressed('left'),sprint:!!pressed('sprint'),crouch:!!pressed('crouch'),jump}
      jump=false;return input},
    dispose(){clear();events.abort();if(document.pointerLockElement===canvas)document.exitPointerLock()}
  }
}

