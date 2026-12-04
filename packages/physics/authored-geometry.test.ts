import {readFileSync} from 'node:fs'
import {expect,it} from 'vitest'
import HavokPhysics from '@babylonjs/havok'
import {Mesh,NullEngine,PhysicsRaycastResult,Quaternion,Scene,Vector3} from '@babylonjs/core'
import {worldSchema,type AssetBodyGeometry,type WorldEntity} from '@room/schemas'
import {buildSimulation} from './src/simulation'

it('uses a rotated body-local hinge and collider at the authored offset',async()=>{
  const wasm=readFileSync(new URL(import.meta.resolve('@babylonjs/havok/lib/esm/HavokPhysics.wasm')))
  const havok=await HavokPhysics({wasmBinary:wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength)})
  const engine=new NullEngine()
  const scene=new Scene(engine)
  scene.useRightHandedSystem=true
  const floor:WorldEntity={id:'floor',name:'floor',asset:{id:'box',version:1},tags:[],enabled:true,
    transform:{position:[0,-.1,0],rotation:[0,0,0,1],scale:[8,.2,8]},
    components:[{type:'rigidBody',motionType:'static',mass:0,friction:.5,restitution:0}]}
  const leaf:WorldEntity={...floor,id:'leaf',transform:{position:[1,1,0],rotation:[0,Math.SQRT1_2,0,Math.SQRT1_2],scale:[2,1,.1]},
    components:[{type:'rigidBody',motionType:'dynamic',mass:3,friction:.5,restitution:0},{type:'assetPhysics'},{type:'assetHinge',node:'PART_door'}]}
  const world=worldSchema.parse({schemaVersion:1,id:'probe',version:1,name:'probe',description:'',spawn:floor.transform,
    bounds:{minimum:[-9,-9,-9],maximum:[9,9,9]},environment:{lightingProfile:'day',gravity:[0,-9.81,0]},
    supportedLanguages:[],dependencies:[floor.asset],entities:[floor,leaf]})
  const meshes=new Map(world.entities.map(e=>{
    const mesh=new Mesh(e.id,scene)
    mesh.position=Vector3.FromArray(e.transform.position)
    mesh.rotationQuaternion=Quaternion.FromArray(e.transform.rotation)
    return [e.id,mesh]
  }))
  const pivot:[number,number,number]=[-.8,0,.2]
  const geometry:AssetBodyGeometry={colliders:[{node:'COL_door',center:[0,0,.2],size:[1.6,1,.1],shape:'box'}],
    hinges:[{node:'PART_door',pivot,axis:[0,1,0],limitsDegrees:[-90,0]}]}
  const sim=buildSimulation(scene,meshes,world,havok,()=>[],new Map([['leaf',geometry]]))
  try{
    const item=sim.items.get('leaf')!
    const anchor=()=>Vector3.TransformCoordinates(Vector3.FromArray(pivot),item.mesh.computeWorldMatrix(true))
    const initial=anchor()
    const hit=new PhysicsRaycastResult()
    sim.plugin.raycast(new Vector3(2,1,0),new Vector3(0,1,0),hit)
    expect(hit.body).toBe(item.body)
    expect(hit.hitPointWorld.x).toBeCloseTo(1.25,2)
    item.body.applyImpulse(new Vector3(-5,0,0),new Vector3(1.2,1,-.75))
    for(let i=0;i<45;i++)sim.step()
    expect(Vector3.Distance(initial,anchor())).toBeLessThan(.015)
    expect(Math.abs(Quaternion.Dot(item.mesh.rotationQuaternion!,Quaternion.FromArray(leaf.transform.rotation)))).toBeLessThan(.98)
  }finally{sim.dispose();scene.dispose();engine.dispose()}
})
