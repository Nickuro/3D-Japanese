import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { Vector3Data, WorldEntity, WorldManifest } from '@room/schemas'
import { palette } from './palette'

export type Transform = WorldEntity['transform']
export type Tool = 'Move' | 'Rotate' | 'Scale'
export type Space = 'Local' | 'World'
export type Grid = 'Off' | 'Coarse' | 'Fine'
export const axes = ['X', 'Y', 'Z'] as const
export const tuple = (v:Vector3):Vector3Data => [v.x,v.y,v.z]
const rad = Math.PI / 180
export const assetOf = (e:WorldEntity) => palette.find(p=>p.asset.id===e.asset.id && p.asset.version===e.asset.version)?.asset
export const dimensions = (e:WorldEntity) => Vector3.FromArray(assetOf(e)?.dimensions ?? [1,1,1])
export function matrix(t:Transform) {
  return Matrix.Compose(Vector3.FromArray(t.scale), Quaternion.FromArray(t.rotation), Vector3.FromArray(t.position))
}
// Entity scale is full asset size in metres. A parent's natural size has unit stretch.
export function parentFrame(scene:WorldManifest, e:WorldEntity):Matrix {
  const parent=scene.entities.find(p=>p.id===e.parentId)
  if (!parent) return Matrix.Identity()
  return Matrix.Scaling(...tuple(Vector3.One().divide(dimensions(parent))))
    .multiply(matrix(parent.transform)).multiply(parentFrame(scene,parent))
}
function decompose(m:Matrix):Transform {
  const s=new Vector3(), q=new Quaternion(), p=new Vector3()
  if (!m.decompose(s,q,p)) throw Error('Transform has a zero scale.')
  q.normalize()
  return {position:tuple(p),rotation:[q.x,q.y,q.z,q.w],scale:tuple(s)}
}
export function pose(scene:WorldManifest,e:WorldEntity,space:Space) {
  return space==='Local' ? e.transform : decompose(matrix(e.transform).multiply(parentFrame(scene,e)))
}
export function fields(t:Transform,tool:Tool):Vector3Data {
  if(tool==='Rotate') return tuple(Quaternion.FromArray(t.rotation).toEulerAngles().scale(1/rad))
  return [...(tool==='Move'?t.position:t.scale)]
}
export function increment(grid:Grid,tool:Tool) {
  if(grid==='Off') return 0
  return tool==='Rotate' ? (grid==='Fine'?5:45) : (grid==='Fine'?.01:.25)
}
export function edit(scene:WorldManifest,e:WorldEntity,space:Space,tool:Tool,values:Vector3Data):Transform {
  if(!values.every(Number.isFinite)) throw Error('Enter a finite value for each axis.')
  const inv=Matrix.Invert(parentFrame(scene,e))
  if(tool==='Move') return {...e.transform,position:space==='Local' ? values : tuple(Vector3.TransformCoordinates(Vector3.FromArray(values),inv))}
  const target={...pose(scene,e,space)}
  if(tool==='Scale'){
    if(values.some(v=>v<=0)) throw Error('Each dimension must be positive.')
    target.scale=values
  }else{
    const q=Quaternion.FromEulerAngles(...tuple(Vector3.FromArray(values).scale(rad)))
    target.rotation=[q.x,q.y,q.z,q.w]
  }
  if(space==='Local') return target
  const local=matrix(target).multiply(inv)
  const result=decompose(local)
  if(matrix(result).m.some((v,i)=>Math.abs(v-local.m[i]!)>0.00001))
    throw Error('This world edit requires shear. Edit in local space or use a uniformly scaled parent.')
  return result
}
