import { installJoints } from './joints'
import { Scene, Mesh, Vector3, Quaternion, PhysicsBody, PhysicsShapeBox, PhysicsShapeCylinder, PhysicsShapeSphere, PhysicsShapeContainer, PhysicsMotionType, PhysicsPrestepType, HavokPlugin, PhysicsCharacterController, CharacterSupportedState, type PhysicsShape, PhysicsRaycastResult } from '@babylonjs/core'
import HavokPhysics from '@babylonjs/havok'
import type { WorldManifest, WorldEntity, Vector3Data, AssetBodyGeometry } from '@room/schemas'
export const dt = 1/60
export const layer = {wall:1,prop:2,player:4,sensor:8,held:16}
export const mask = {wall:2|4|16,prop:1|2|4|8|16,player:1|2,sensor:2|16,held:1|2|8}
let pending: ReturnType<typeof HavokPhysics> | undefined
export function loadHavok(url:string) {
  pending ??= HavokPhysics({locateFile:()=>url}).catch(error=>{pending=undefined;throw new Error('Could not load Havok physics. Retry the workshop. '+error)})
  return pending
}
export type Item = {entity:WorldEntity,mesh:Mesh,body:PhysicsBody,shape:PhysicsShape}
export type Move = {forward:number,side:number,yaw:number,sprint:boolean,crouch:boolean,jump:boolean}
export function buildSimulation(scene:Scene, meshes:Map<string,Mesh>, world:WorldManifest, havok:Awaited<ReturnType<typeof loadHavok>>, panels:(v:Vector3Data)=>{center:Vector3Data,size:Vector3Data}[], assetBodies:ReadonlyMap<string,AssetBodyGeometry> = new Map()) {
  const plugin=new HavokPlugin(true,havok)
  const gravity=Vector3.FromArray(world.environment.gravity)
  scene.enablePhysics(gravity,plugin)
  const items=new Map<string,Item>()
  const shapes: PhysicsShape[]=[]
  const owned=<T extends PhysicsShape>(shape:T)=>{shapes.push(shape);return shape}
  const zero=Vector3.Zero(), identity=Quaternion.Identity()
  for(const entity of world.entities.filter(e=>e.enabled)){
    const config=entity.components.find(c=>c.type==='rigidBody')
    if(!config) continue
    const mesh=meshes.get(entity.id)!
    const size=Vector3.FromArray(entity.transform.scale)
    const dynamic=config.motionType==='dynamic'
    const body=new PhysicsBody(mesh,dynamic?PhysicsMotionType.DYNAMIC:config.motionType==='kinematic'?PhysicsMotionType.ANIMATED:PhysicsMotionType.STATIC,false,scene)
    let shape:PhysicsShape
    if(entity.components.some(c=>c.type==='assetPhysics')){
      const geometry=assetBodies.get(entity.id)
      if(!geometry?.colliders.length)throw Error(entity.id+': assetPhysics has no resolved colliders')
      const primitives=geometry.colliders.map(c=>{
        const center=Vector3.FromArray(c.center)
        const orientation=c.rotation?Quaternion.FromArray(c.rotation):identity
        if(c.shape==='box')return owned(new PhysicsShapeBox(center,orientation,Vector3.FromArray(c.size),scene))
        if(Math.abs(c.size[0]-c.size[2])>1e-4)throw Error(entity.id+': noncircular cylinder '+c.node)
        const halfAxis=new Vector3(0,c.size[1]/2,0).applyRotationQuaternionInPlace(orientation)
        return owned(new PhysicsShapeCylinder(center.subtract(halfAxis),center.add(halfAxis),c.size[0]/2,scene))
      })
      if(primitives.length===1)shape=primitives[0]!
      else {
        const container=owned(new PhysicsShapeContainer(scene))
        for(const primitive of primitives)container.addChild(primitive)
        shape=container
      }
    }else if(entity.asset.id==='drawer'){
      const container=owned(new PhysicsShapeContainer(scene))
      for(const p of panels(entity.transform.scale)) container.addChild(owned(new PhysicsShapeBox(zero,identity,Vector3.FromArray(p.size),scene)),Vector3.FromArray(p.center))
      shape=container
    }else if(entity.asset.id==='sphere')shape=owned(new PhysicsShapeSphere(zero,size.x/2,scene))
    else if(['mug','bowl','cylinder'].includes(entity.asset.id))shape=owned(new PhysicsShapeCylinder(new Vector3(0,-size.y/2,0),new Vector3(0,size.y/2,0),size.x/2,scene))
    else shape=owned(new PhysicsShapeBox(zero,identity,size,scene))
    shape.material={friction:config.friction,restitution:config.restitution}
    shape.filterMembershipMask=dynamic?layer.prop:layer.wall
    shape.filterCollideMask=dynamic?mask.prop:mask.wall
    body.shape=shape
    body.setMassProperties({mass:config.mass})
    if(dynamic){body.setLinearDamping(0.12);body.setAngularDamping(0.65)}
    items.set(entity.id,{entity,mesh,body,shape})
  }
  const disposeJoints=installJoints(scene,items,assetBodies)
  const player=new PhysicsCharacterController(Vector3.FromArray(world.spawn.position),{capsuleHeight:1.75,capsuleRadius:0.30},scene)
  player.maxStepHeight=0.25
  let crouched=false
  function filterPlayer(){player.shape.filterMembershipMask=layer.player;player.shape.filterCollideMask=mask.player}
  filterPlayer()
  function move(input:Move){
    if(input.crouch!==crouched){
      const base=player.getPosition()
      const result=new PhysicsRaycastResult()
      plugin.raycast(base,base.add(new Vector3(0,1.22,0)),result,{membership:layer.player,collideWith:mask.player})
      if(input.crouch||!result.hasHit){crouched=input.crouch;player.setShapeOptions({capsuleHeight:crouched?1.15:1.75,capsuleRadius:0.3},true);filterPlayer()}
    }
    const support=player.checkSupport(dt,new Vector3(0,-1,0))
    const velocity=player.getVelocity()
    const speed=crouched?1.2:input.sprint?4.5:2.5
    const length=Math.max(1,Math.hypot(input.forward,input.side))
    velocity.x=(Math.sin(input.yaw)*input.forward+Math.cos(input.yaw)*input.side)*speed/length
    velocity.z=(-Math.cos(input.yaw)*input.forward+Math.sin(input.yaw)*input.side)*speed/length
    velocity.y=support.supportedState===CharacterSupportedState.SUPPORTED && velocity.y<=0.05 ? (input.jump?4.3:0) : velocity.y+gravity.y*dt
    player.setVelocity(velocity)
    player.integrate(dt,support,gravity)
  }
  function teleport(item:Item,position:Vector3,rotation:Quaternion){
    item.mesh.position.copyFrom(position);item.mesh.rotationQuaternion!.copyFrom(rotation);item.mesh.computeWorldMatrix(true)
    item.body.setPrestepType(PhysicsPrestepType.TELEPORT);plugin.setPhysicsBodyTransformation(item.body,item.mesh)
    item.body.setPrestepType(PhysicsPrestepType.DISABLED)
    item.body.setLinearVelocity(zero);item.body.setAngularVelocity(zero)
  }
  function restore(item:Item){teleport(item,Vector3.FromArray(item.entity.transform.position),Quaternion.FromArray(item.entity.transform.rotation))}
  const bodies=[...items.values()].map(i=>i.body)
  const recoverable=[...items.values()].filter(i=>i.entity.components.some(c=>c.type==="resettable" && c.resetWhenLost))
  const minimum=Vector3.FromArray(world.bounds.minimum),maximum=Vector3.FromArray(world.bounds.maximum)
  function step(onLost?:(id:string)=>void){plugin.executeStep(dt,bodies)

    for(const item of recoverable){const p=item.mesh.position;if(!(p.x>=minimum.x && p.x<=maximum.x && p.y>=minimum.y && p.y<=maximum.y && p.z>=minimum.z && p.z<=maximum.z)){onLost?.(item.entity.id);restore(item)}}
  }
  function reset(){for(const item of items.values())if(item.body.getMotionType()===PhysicsMotionType.DYNAMIC)restore(item)
    if(crouched){player.setShapeOptions({capsuleHeight:1.75,capsuleRadius:0.3});crouched=false;filterPlayer()}
    player.setPosition(Vector3.FromArray(world.spawn.position));player.setVelocity(zero)}
  function dispose(){disposeJoints();player.dispose(); for(const item of items.values())item.body.dispose();for(const s of shapes.reverse())s.dispose();items.clear()}
  return {items,plugin,player,move,step,reset,restore,teleport,dispose,eye:()=>player.getPosition().add(new Vector3(0,crouched?0.48:0.775,0))}
}
export type Simulation=ReturnType<typeof buildSimulation>
