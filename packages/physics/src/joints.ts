import { Matrix, Vector3, Physics6DoFConstraint, PhysicsConstraintAxis as Axis, type Scene } from '@babylonjs/core'
import type { AssetBodyGeometry, ComponentConfig } from '@room/schemas'
import type { Item } from './simulation'

type Joint = Extract<ComponentConfig,{type:'hinged'|'sliding'}>
function jointConfig(item:Item,geometry?:AssetBodyGeometry):Joint|undefined {
  const config=item.entity.components.find(c=>c.type==='hinged'||c.type==='sliding'||c.type==='assetHinge')
  if(!config)return
  if(config.type!=='assetHinge'){
    if(config.node!=='root')throw Error(item.entity.id+': unresolved joint part '+config.node)
    return config
  }
  const hinge=geometry?.hinges.find(h=>h.node===config.node)
  if(!hinge)throw Error(item.entity.id+': unresolved assetHinge.node '+config.node)
  return {type:'hinged',node:hinge.node,pivot:hinge.pivot,axis:hinge.axis,minAngle:hinge.limitsDegrees[0],maxAngle:hinge.limitsDegrees[1]}
}

export function installJoints(scene:Scene,items:Map<string,Item>,assetBodies:ReadonlyMap<string,AssetBodyGeometry>) {
  const joints:Physics6DoFConstraint[]=[]
  const anchor=items.get('floor')
  for(const item of items.values()){
    const part=jointConfig(item,assetBodies.get(item.entity.id))
    if(!part)continue
    if(!anchor)throw Error(item.entity.id+': missing floor joint anchor')
    const hinge=part.type==='hinged'
    const pivot=hinge?Vector3.FromArray(part.pivot):Vector3.Zero()
    const axis=Vector3.FromArray(part.axis)
    const perp=Vector3.Cross(axis,Math.abs(axis.y)<0.9?Vector3.Up():Vector3.Right()).normalize()
    const free=hinge?Axis.ANGULAR_X:Axis.LINEAR_X
    const min=hinge?part.minAngle*Math.PI/180:part.minDistance
    const max=hinge?part.maxAngle*Math.PI/180:part.maxDistance
    const axes=[Axis.LINEAR_X,Axis.LINEAR_Y,Axis.LINEAR_Z,Axis.ANGULAR_X,Axis.ANGULAR_Y,Axis.ANGULAR_Z]
    const bodyToAnchor=item.mesh.computeWorldMatrix(true).multiply(Matrix.Invert(anchor.mesh.computeWorldMatrix(true)))
    const joint=new Physics6DoFConstraint({
      pivotA:Vector3.TransformCoordinates(pivot,bodyToAnchor),pivotB:pivot,
      axisA:Vector3.TransformNormal(axis,bodyToAnchor).normalize(),axisB:axis,
      perpAxisA:Vector3.TransformNormal(perp,bodyToAnchor).normalize(),perpAxisB:perp
    },axes.map(axis=>({axis,minLimit:axis===free?min:0,maxLimit:axis===free?max:0})),scene)
    anchor.body.addConstraint(item.body,joint)
    joints.push(joint)
  }
  return ()=>{for(const joint of joints)joint.dispose()}
}
