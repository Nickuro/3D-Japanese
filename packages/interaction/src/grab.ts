import {Vector3,Quaternion,Matrix,Ray,PhysicsRaycastResult,type Scene} from '@babylonjs/core'
import {layer,mask,type Simulation,type Item} from '@room/physics'
import type {ComponentConfig,WorldEntity} from '@room/schemas'
type Grip={item:Item,local:Vector3,distance:number,rotation:Quaternion,options:Extract<ComponentConfig,{type:'grabbable'}>}
function bound(v:Vector3,max:number){const n=v.length();return n>max?v.scale(max/n):v}
export function manipulation(scene:Scene,sim:Simulation,origin:()=>Vector3,forward:()=>Vector3, entities:WorldEntity[]) {
  let grip:Grip|undefined
  const byId=new Map(entities.map(entity=>[entity.id,entity]))
  const inspectReach=entities.reduce((reach,entity)=>{
    const config=entity.components.find(c=>c.type==='inspectable')
    return Math.max(reach,config?.interactionDistance??2.5)
  },2)
  function surface(reach:number,direction=forward()){
    const hit=scene.pickWithRay(new Ray(origin(),direction,reach),mesh=>{
      if(!mesh.isEnabled()||!mesh.isPickable||!mesh.metadata?.entityId)return false
      // A physics update can move the parent between the last draw and this input event.
      if(mesh.metadata.asset)mesh.computeWorldMatrix(true)
      return true
    })
    return hit?.pickedPoint?{id:String(hit.pickedMesh?.metadata?.entityId),point:hit.pickedPoint,distance:hit.distance}:undefined
  }
  function pick(){
    const hit=surface(2),item=hit && sim.items.get(hit.id)
    const options=item?.entity.components.find(c=>c.type==='grabbable')
    return hit&&item&&options?{...hit,item,options}:undefined
  }
  function release(){if(grip){grip.item.shape.filterMembershipMask=layer.prop;grip.item.shape.filterCollideMask=mask.prop;grip=undefined}}
  function toggle(){
    if(grip){release();return}
    const hit=pick();if(!hit)return
    const {item,options,point}=hit
    const local=Vector3.TransformCoordinates(point,Matrix.Invert(item.mesh.computeWorldMatrix(true)))
    grip={item,local,distance:Math.min(hit.distance,options.maxHoldDistance),rotation:item.mesh.rotationQuaternion!.clone(),options}
    item.shape.filterMembershipMask=layer.held;item.shape.filterCollideMask=mask.held
  }
  function distance(delta:number){if(grip)grip.distance=Math.max(0.42,Math.min(grip.options.maxHoldDistance,grip.distance+delta))}
  function rotate(x:number,y:number){if(grip?.options.allowRotation)grip.rotation=Quaternion.RotationYawPitchRoll(-x*0.008,y*0.008,0).multiply(grip.rotation).normalize()}
  function toss(){if(!grip?.options.allowThrowing)return
    const {item}=grip,mass=item.body.getMassProperties().mass??1
    release();item.body.applyImpulse(forward().scale(Math.min(5,4.5*mass)),item.mesh.position)
  }
  function update(){
    if(!grip)return
    const {item}=grip, eye=origin(),dir=forward(),body=item.body
    const point=Vector3.TransformCoordinates(grip.local,item.mesh.computeWorldMatrix(true))
    const hit=new PhysicsRaycastResult()
    sim.plugin.raycast(eye,eye.add(dir.scale(grip.distance+0.22)),hit,{ignoreBody:body,membership:layer.held,collideWith:mask.held})
    const reach=hit.hasHit?Math.min(grip.distance,Math.max(0.08,hit.hitDistance-0.18)):grip.distance
    const delta=eye.add(dir.scale(reach)).subtract(point)
    if(delta.length()>2.3){release();return}
    const mass=body.getMassProperties().mass??1
    const velocity=body.getLinearVelocity(),angular=body.getAngularVelocity()
    const pointVelocity=velocity.add(Vector3.Cross(angular,point.subtract(item.mesh.position)))
    const force=delta.scale(90).subtract(pointVelocity.scale(13)).add(new Vector3(0,9.81,0))
    body.applyForce(bound(force,85).scale(mass),point)
    const constrained=item.entity.components.some(c=>c.type==='hinged'||c.type==='assetHinge'||c.type==='sliding')
    if(!constrained){
      const err=grip.rotation.multiply(item.mesh.rotationQuaternion!.conjugate()).normalize()
      if(err.w<0)err.scaleInPlace(-1)
      const {axis,angle}=err.toAxisAngle()
      const size=Math.max(...item.entity.transform.scale)
      body.applyTorque(bound(axis.scale(angle*75).subtract(angular.scale(12)),65).scale(mass*size*size/6))
    }
    if(velocity.length()>6)body.setLinearVelocity(bound(velocity,6))
    if(angular.length()>12)body.setAngularVelocity(bound(angular,12))
  }
  function reachableConcepts(){
    const concepts=new Set<string>()
    function include(hit:ReturnType<typeof surface>){
      if(!hit)return
      const config=byId.get(hit.id)?.components.find(c=>c.type==='inspectable')
      if(config && hit.distance<=(config.interactionDistance??2.5))concepts.add(config.conceptId)
    }
    include(surface(inspectReach))
    for(const mesh of scene.meshes){
      const entity=byId.get(mesh.metadata?.entityId)
      const config=entity?.components.find(c=>c.type==='inspectable')
      if(!entity?.enabled || !config || concepts.has(config.conceptId) || !mesh.isPickable || !mesh.isEnabled() || !mesh.getTotalVertices())continue
      mesh.computeWorldMatrix(true)
      const box=mesh.getBoundingInfo().boundingBox
      // Probe actual visible surfaces, including off-axis and partially obscured objects.
      for(const point of [box.centerWorld,...box.vectorsWorld]){
        const direction=point.subtract(origin()).normalize()
        include(surface(config.interactionDistance??2.5,direction))
        if(concepts.has(config.conceptId))break
      }
    }
    return concepts
  }
  return {toggle,release,toss,distance,rotate,update,reachableConcepts, target:()=>{
    const hit=grip?undefined:surface(inspectReach)
    const entity=grip?.item.entity??(hit && byId.get(hit.id))
    if(!entity)return
    const distance=hit?.distance??0
    const component=entity.components.find(c=>c.type==='inspectable')
    const conceptId=component && distance<=(component.interactionDistance??2.5)?component.conceptId:undefined
    const movable=entity.components.some(c=>c.type==='grabbable')
    if(conceptId || (distance<=2 && (movable||entity.tags.includes('fixed-target')))){
      return {id:entity.id,conceptId,held:!!grip,label:entity.name+(grip?' · Held':movable?'':' · Fixed')}
    }
  },
    session:()=>grip?{id:grip.item.entity.id,local:grip.local.asArray(),distance:grip.distance,rotation:grip.rotation.asArray()}:null}
}
