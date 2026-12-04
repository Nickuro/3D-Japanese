import {Matrix, Mesh, Quaternion, Vector3, type TransformNode} from '@babylonjs/core'
import type {AssetBodyGeometry, AssetManifest, Vector3Data} from '@room/schemas'

const xyz = (v:Vector3):Vector3Data => [v.x,v.y,v.z]

/** Resolve the cloned GLB after applying its instance scale, in the rigid body's local frame. */
export function measureBody(asset:AssetManifest, nodes:TransformNode[], body:Mesh):AssetBodyGeometry {
  const inverse=Matrix.Invert(body.computeWorldMatrix(true))
  function named(name:string) {
    const matches=nodes.filter(n=>n.name===name)
    if(matches.length!==1)throw Error(asset.id+' unresolved physics node '+name)
    return matches[0]!
  }
  function local(node:TransformNode){return node.computeWorldMatrix(true).multiply(inverse)}
  return {
    colliders:asset.colliders.map(({node,shape})=>{
      const mesh=named(node)
      if(!(mesh instanceof Mesh))throw Error(asset.id+' missing collider geometry '+node)
      const transform=local(mesh), scale=new Vector3(), q=new Quaternion()
      if(!transform.decompose(scale,q))throw Error(asset.id+' invalid collider transform '+node)
      const bounds=mesh.getBoundingInfo().boundingBox
      const size=bounds.extendSize.scale(2).multiply(scale)
      return {node,shape,center:xyz(Vector3.TransformCoordinates(bounds.center,transform)),
        size:[Math.abs(size.x),Math.abs(size.y),Math.abs(size.z)],rotation:[q.x,q.y,q.z,q.w]}
    }),
    hinges:asset.parts.map(part=>{
      const transform=local(named(part.pivot))
      return {node:part.node,pivot:xyz(transform.getTranslation()),
        axis:xyz(Vector3.TransformNormal(Vector3.FromArray(part.axis),transform).normalize()),limitsDegrees:part.limitsDegrees}
    })
  }
}
