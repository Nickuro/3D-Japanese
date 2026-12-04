import {sandboxWorld} from './fixture'
import type {ComponentConfig, WorldEntity, Vector3Data} from '@room/schemas'

type Pin = {id:string, version:number, scale:Vector3Data}
export type KitchenPrototype = {
  behavior:'hinge-storage'|'hinge'|'slide'|'grab'|'grab-pair'|'movable'|'fixed'
  body:Pin, mass:number, shell?:Pin, leafZ?:number
}

export function kitchenReviewWorld(concept:string, prototype:KitchenPrototype) {
  const world=structuredClone(sandboxWorld)
  world.id='prototype.'+concept
  world.name=concept.replaceAll('_',' ')
  world.entities=world.entities.filter(e=>['floor','back-wall','left-wall','right-wall','front-wall','ceiling'].includes(e.id))
  const raised=!['refrigerator','cupboard','table','chair'].includes(concept)
  const base=raised?.9:0
  function entity(id:string,pin:Pin,position:Vector3Data,mass:number,components:ComponentConfig[], imported=true):WorldEntity {
    return {id,name:id===concept?world.name:id,asset:{id:pin.id,version:pin.version},enabled:true,
      transform:{position,scale:pin.scale,rotation:[0,0,0,1]},tags:mass?[]:['fixed-target'],
      components:[{type:'rigidBody',motionType:mass?'dynamic':'static',mass,friction:.6,restitution:.02},
        ...(imported?[{type:'assetPhysics'} as const]:[]),...components]}
  }
  if(raised)world.entities.push(entity('bench',{id:'box',version:1,scale:[1.1,.9,.7]},[0,.45,0],0,[],false))
  if(prototype.shell)world.entities.push(entity(concept+'-case',prototype.shell,[0,base,0],0,[]))
  const components:ComponentConfig[]=[{type:'inspectable',conceptId:concept,interactionDistance:2.5}]
  const hinge=prototype.behavior.startsWith('hinge'), slide=prototype.behavior==='slide'
  if(hinge)components.push({type:'assetHinge',node:'PART_door'})
  if(slide)components.push({type:'sliding',node:'root',axis:[0,0,1],minDistance:0,maxDistance:.32})
  if(prototype.mass)components.push({type:'grabbable',allowRotation:!hinge&&!slide,allowThrowing:!hinge&&!slide,maxHoldDistance:2.8},{type:'resettable',resetWhenLost:true})
  world.entities.push(entity(concept,prototype.body,[0,base+.003,prototype.leafZ??0],prototype.mass,components))
  if(prototype.behavior==='hinge-storage'){
    const mug=structuredClone(sandboxWorld.entities.find(e=>e.id==='mug')!)
    mug.id='storage-probe'
    mug.transform.position=[1.4,.14,0]
    world.entities.push(mug)
  }
  world.dependencies=[...new Map(world.entities.map(e=>[e.asset.id+'@'+e.asset.version,e.asset])).values()]
  return world
}
