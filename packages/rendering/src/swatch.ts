import { Camera, Color3, Color4, FreeCamera, Mesh, MeshBuilder, Scene, StandardMaterial, Vector3, type Engine } from '@babylonjs/core'
import {kitchenLights,materialLibrary,profileNames} from './profiles'
import {ModelCache} from './models'
import type {AssetManifest} from '@room/schemas'
export function swatchScene(engine:Engine, asset:AssetManifest, read:(asset:AssetManifest)=>Promise<Uint8Array>){
 const scene=new Scene(engine)
 scene.useRightHandedSystem=true;scene.clearColor=new Color4(.86,.85,.78,1)
 const camera=new FreeCamera('swatch reference',new Vector3(0,2.6,7),scene)
 camera.setTarget(new Vector3(0,.58,0));camera.mode=Camera.ORTHOGRAPHIC_CAMERA
 const library=materialLibrary(scene);kitchenLights(scene)
 const trim=new StandardMaterial('grout',scene);trim.diffuseColor=Color3.FromHexString('#b0bbaa')
 function box(name:string,w:number,h:number,d:number,x:number,y:number,z:number){
   const m=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);m.position.set(x,y,z);return m
 }
 box('counter',14,.24,3,0,-.12,0).material=library('wood','#bd9a74')
 box('backsplash',14,4,.05,0,1.8,-1.4).material=library('ceramic','#c6d1c2')
 for(let i=-10;i<=10;i++)box('vertical joint',.014,4,.02,i*.75,1.8,-1.36).material=trim
 for(let i=0;i<6;i++)box('horizontal joint',14,.014,.02,0,i*.55,-1.35).material=trim
 profileNames.forEach((_,i)=>{
   const x=(i-2.5)*1.55
   const base=MeshBuilder.CreateCylinder('sample foot',{diameter:1.1,height:.08,tessellation:48},scene)
   base.position.set(x,.04,0);base.material=library('ceramic','#e1d7bd')
 })
 // The stripe and metal cylinder make transmission through the glass observable.
 const stripe=box('glass reference stripe',.2,1.05,.08,.775,.55,-.64);stripe.material=library('wood','#614738')
 const pot=MeshBuilder.CreateCylinder('cookware reference',{diameter:.43,height:.74,tessellation:32},scene)
 pot.position.set(1.1,.37,-.62);pot.material=library('metal')
 function resize(){engine.resize();const aspect=engine.getRenderWidth()/engine.getRenderHeight();camera.orthoLeft=-4.65;camera.orthoRight=4.65;camera.orthoTop=4.65/aspect;camera.orthoBottom=-4.65/aspect}
 resize()
 const cache=new ModelCache(scene,read,library)
 scene.onDisposeObservable.addOnce(()=>cache.dispose())
 const loaded=cache.attach(asset,{id:asset.id,transform:{scale:asset.dimensions}},new Mesh('swatch stand',scene))
 return {scene,resize,loaded}
}
